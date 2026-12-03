import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Battle, type Msg } from "../src/game/sfs2013/battle.ts";
import { KAPITE, installKapite, kapiteBless, type KapiteOwner } from "../src/game/sfs2013/kapite.ts";
import { makePet, statsOf, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

function setup() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers, online: () => undefined, player: () => undefined } as unknown as World;
  const o: KapiteOwner = { id: 10001, name: "小奥拉", xingbi: 1000, items: {} } as KapiteOwner;
  // 奥天 (a type that beats 卡皮特 and 帝卡).
  const p = makePet(tables, 1716, 100, "d", 1, "坦率");
  p.iv = [31, 31, 31, 31, 31, 31];
  p.hp = statsOf(p, tables)[0];
  o.pets = [p];
  let clock = 1_000_000;
  let day = "2013-10-18";
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => day, rng: () => 0.5, now: () => clock });
  installKapite(world, { load: async () => o, save: async () => {}, today: () => day, now: () => clock });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, player: { name: o.name, room: { name: "newheroking0" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const last = async (cmd: string, params: Record<string, unknown> = {}) => (await call(`HolidayExtension.${cmd}`, params)).at(-1)![1] as Record<string, any>;
  /** A battle by its handler, fought to its end (heal: the player's 亚比 healed each round). */
  const fight = async (handler: string, heal = true) => {
    const begin = await call("PetExtension.54_22", { type: 99, handler });
    if (!begin.find(([c]) => c === "54_22")![1].res) return { ok: false, level: 0, rounds: 0, end: undefined as Record<string, any> | undefined };
    const foe = (begin.find(([c, b]) => c === "2303" && (b as { pmmList?: unknown }).pmmList)?.[1].pmmList as any[])[1].battleView.pmList[0];
    const all: Msg[] = [];
    let rounds = 0;
    for (; rounds < 400 && !all.some(([c]) => c === "2403"); rounds++) {
      const sk = o.pets![0].skills.filter((k) => k.pp > 0).sort((a, b) => (tables.pm.skills[String(b.id)]?.p ?? 0) - (tables.pm.skills[String(a.id)]?.p ?? 0))[0];
      all.push(...(await call("PocketMonsterExtension.1401", { skillId: sk.id })));
      for (const q of o.pets!) {
        if (heal && q.hp > 0) q.hp = 99999;
        for (const k of q.skills) k.pp = k.max;
      }
    }
    return { ok: true, level: foe.pmSView.lv as number, rounds, end: all.find(([c]) => c === "2403")?.[1] as Record<string, any> | undefined };
  };
  return { o, call, last, fight, tick: (ms: number) => (clock += ms), nextDay: () => (day = "2013-10-19") };
}

test("帝卡: 卡皮特's 伤害挑战 (秒杀 after 20 rounds), then 帝卡's two 影子, then 影龙之身 for 卡皮特's egg", async () => {
  const s = setup();
  assert.deepEqual(await s.last("131018SD_panel"), { seal: 0, bl: 0, bn: 0, cd: 0, g: false });
  assert.equal((await s.fight("131018SD_f2")).ok, false, "in turn");
  const lost = await s.fight("131018SD_f1", false);
  assert.equal(lost.end?.isWin, false, "50000 体力 is too much: 秒杀 after round 20");
  assert.ok(lost.rounds <= KAPITE.kapite.rounds + 2);
  assert.ok((lost.end?.hurt ?? 0) > 0, "the damage done goes out");
  for (const q of s.o.pets!) q.hp = statsOf(q, tables)[0];
  const hp = KAPITE.kapite.hp;
  KAPITE.kapite.hp = 600;
  try {
    const won = await s.fight("131018SD_f1");
    assert.equal(won.end?.isWin, true);
  } finally {
    KAPITE.kapite.hp = hp;
  }
  assert.equal((await s.last("131018SD_panel")).seal, 1);
  const two = await s.fight("131018SD_f2");
  assert.equal(two.level, KAPITE.shadows.level);
  assert.equal(two.end?.isWin, true);
  assert.equal((await s.last("131018SD_panel")).seal, 3);
  assert.equal((await s.last("131018SD_lefttime")).lt, KAPITE.dragon.tries);
  const three = await s.fight("131018SD_f3");
  assert.equal(three.level, KAPITE.dragon.level);
  assert.equal(three.end?.isWin, true);
  assert.equal(s.o.items!["5"][String(KAPITE.egg)], 1);
  assert.equal((await s.last("131018SD_panel")).seal, 7);
  assert.equal((await s.last("131018SD_lefttime")).lt, KAPITE.dragon.tries - 1);
});

test("帝卡: each 考验 for 星币 in turn (60, 120, 160); 影龙之身's tries a day", async () => {
  const s = setup();
  assert.equal((await s.last("131018SD_buy2")).r, 0, "in turn");
  for (let i = 0; i < 3; i++) {
    const out = await s.call(`HolidayExtension.131018SD_buy${i + 1}`);
    assert.equal(out.at(-1)![1].r, 1);
    assert.ok(out.some(([c]) => c === "onXingBiUpdate"));
  }
  assert.equal(s.o.xingbi, 1000 - 60 - 120 - 160);
  assert.equal(s.o.items!["5"][String(KAPITE.egg)], 1);
  const t = setup();
  t.o.kapite = { seal: 3, day: "2013-10-18", tries: KAPITE.dragon.tries };
  assert.equal((await t.last("131018SD_lefttime")).lt, 0);
  assert.equal((await t.fight("131018SD_f3")).ok, false, "今天的挑战次数已经用完了");
  t.nextDay();
  assert.equal((await t.last("131018SD_lefttime")).lt, KAPITE.dragon.tries);
});

test("帝卡: the 祝福 (three right answers each, a wait after a wrong one) and their blessing", async () => {
  const s = setup();
  assert.deepEqual(await s.last("131018SD_quiz", { pass: true }), { bl: 1, cd: 0 });
  assert.deepEqual(await s.last("131018SD_quiz", { pass: false }), { bl: 1, cd: KAPITE.wait });
  assert.deepEqual(await s.last("131018SD_quiz", { pass: true }), { bl: 1, cd: KAPITE.wait }, "waiting");
  s.tick(KAPITE.wait * 1000);
  assert.deepEqual(await s.last("131018SD_quiz", { pass: true }), { bl: 2, cd: 0 });
  assert.deepEqual(await s.last("131018SD_buff"), { bn: 2 });
  assert.deepEqual(await s.last("131018SD_quiz", { pass: true }), { bl: 2, cd: 0 }, "taken: no more");
  const b = { mine: { stages: { crit: 0 }, stats: [300, 50, 50, 50, 50, 50] } } as unknown as Battle;
  kapiteBless(2, b);
  assert.equal(b.mine.stages.crit, 2);
  assert.deepEqual(b.mine.stats, [300, 150, 50, 150, 50, 50]);
  kapiteBless(3, b);
  assert.equal(b.mine.stages.crit, 6);
});

test("帝卡: after the first 影子 falls, three rounds to beat the second", async () => {
  const s = setup();
  s.o.kapite = { seal: 1 };
  const begin = await s.call("PetExtension.54_22", { type: 99, handler: "131018SD_f2" });
  assert.equal(begin.find(([c]) => c === "54_22")![1].res, true);
  const power = (id: number) => tables.pm.skills[String(id)]?.p ?? 0;
  let fell = -1;
  let end: Record<string, any> | undefined;
  for (let round = 1; round < 60 && !end; round++) {
    // The strongest skill until the first falls, then the weakest (no power) to let the second stand.
    const skills = s.o.pets![0].skills.filter((k) => k.pp > 0).sort((a, b) => power(b.id) - power(a.id));
    const sk = fell < 0 ? skills[0] : skills.at(-1)!;
    const out = await s.call("PocketMonsterExtension.1401", { skillId: sk.id });
    if (fell < 0 && out.some(([c, b]) => c === "2413" && (b as any).extInfo?.foe)) fell = round;
    end = out.find(([c]) => c === "2403")?.[1] as Record<string, any> | undefined;
    for (const q of s.o.pets!) {
      if (q.hp > 0) q.hp = 99999;
      for (const k of q.skills) k.pp = k.max;
    }
  }
  assert.ok(fell > 0, "the first 影子 fell");
  assert.equal(end?.isWin, false);
  assert.equal((await s.last("131018SD_panel")).seal, 1);
});
