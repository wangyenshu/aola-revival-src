import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Battle, type Msg } from "../src/game/sfs2013/battle.ts";
import { DUODUOLUO, duoduoluoTraits, installDuoduoluo, type DuoduoluoOwner } from "../src/game/sfs2013/duoduoluo.ts";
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
  const o: DuoduoluoOwner = { id: 10001, name: "小奥拉", xingbi: 1000, items: {} } as DuoduoluoOwner;
  // 魔焰吉拉 (火) against the ice of 多多罗 and 冰罗皇.
  const p = makePet(tables, 501, 100, "d", 1, "坦率");
  p.iv = [31, 31, 31, 31, 31, 31];
  p.hp = statsOf(p, tables)[0];
  o.pets = [p];
  let clock = 1_000_000;
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => "2013-12-27", rng: () => 0.5, now: () => clock });
  installDuoduoluo(world, { load: async () => o, save: async () => {}, today: () => "2013-12-27", now: () => clock });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, player: { name: o.name, room: { name: "newheroking1" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const last = async (cmd: string, params: Record<string, unknown> = {}) => (await call(`HolidayExtension.${cmd}`, params)).at(-1)![1] as Record<string, any>;
  const fight = async () => {
    const begin = await call("PetExtension.54_22", { type: 99, handler: "131227MML_f" });
    if (!begin.find(([c]) => c === "54_22")![1].res) return { ok: false, level: 0, win: false };
    const foe = (begin.find(([c, b]) => c === "2303" && (b as { pmmList?: unknown }).pmmList)?.[1].pmmList as any[])[1].battleView.pmList[0];
    const all: Msg[] = [];
    for (let i = 0; i < 400 && !all.some(([c]) => c === "2403"); i++) {
      const sk = o.pets![0].skills.filter((k) => k.pp > 0).sort((a, b) => (tables.pm.skills[String(b.id)]?.p ?? 0) - (tables.pm.skills[String(a.id)]?.p ?? 0))[0];
      all.push(...(await call("PocketMonsterExtension.1401", { skillId: sk.id })));
      for (const q of o.pets!) {
        q.hp = 99999;
        for (const k of q.skills) k.pp = k.max;
      }
    }
    return { ok: true, level: foe.pmSView.lv as number, win: all.find(([c]) => c === "2403")?.[1].isWin === true };
  };
  return { o, call, last, fight, tick: (ms: number) => (clock += ms) };
}

test("冰罗皇: 多多罗, 冰罗皇 and 冰龙态 in turn (each once), the third for 多多罗's egg; then a second egg, once", async () => {
  const s = setup();
  assert.deepEqual(await s.last("131227MML_panel"), { p: 0, b: 0, f: DUODUOLUO.tries, cd: 0, g: 0, m: 0 });
  for (let i = 0; i < 3; i++) {
    for (const q of s.o.pets!) q.hp = statsOf(q, tables)[0];
    const f = await s.fight();
    assert.equal(f.level, DUODUOLUO.foes[i].level);
    assert.equal(f.win, true, `challenge ${i + 1}`);
    assert.equal((await s.last("131227MML_panel")).p, i + 1);
  }
  assert.equal(s.o.items!["5"][String(DUODUOLUO.egg)], 1);
  assert.equal((await s.last("131227MML_panel")).f, DUODUOLUO.tries - 1, "冰龙态's try counted");
  assert.equal((await s.fight()).ok, false);
  const more = await s.call("HolidayExtension.131227MML_more");
  assert.equal(more.at(-1)![1].suc, true);
  assert.equal(s.o.items!["5"][String(DUODUOLUO.egg)], 2);
  assert.equal((await s.last("131227MML_more")).suc, false, "once");
});

test("冰罗皇: 冰印 from its game (then a rest, or 1 星币 a minute) or 1 星币 each; used for the challenge in turn; each passed for 星币", async () => {
  const s = setup();
  const game = await s.call("HolidayExtension.131227MML_game", { num: 20 });
  assert.equal(game.find(([c]) => c === "131227MML_game")![1].suc, true);
  assert.deepEqual(game.find(([c]) => c === "54_14")![1], { bn: [{ type: 2, id: DUODUOLUO.seal, num: DUODUOLUO.gameMax }] });
  assert.equal(s.o.items!["2"][String(DUODUOLUO.seal)], DUODUOLUO.gameMax);
  assert.equal((await s.last("131227MML_panel")).cd, DUODUOLUO.rest);
  assert.equal((await s.last("131227MML_game", { num: 5 })).suc, false, "resting");
  s.tick(60_000);
  assert.equal((await s.last("131227MML_buyCD", { num: 9 })).res, 1);
  assert.equal(s.o.xingbi, 1000 - 4, "the four minutes left");
  assert.equal((await s.last("131227MML_panel")).cd, 0);
  assert.equal((await s.last("131227MML_seal")).r, 1, "10 for 多多罗");
  assert.equal((await s.last("131227MML_panel")).b, 1);
  assert.equal((await s.last("131227MML_seal")).r, 0, "used");
  assert.equal((await s.last("131227MML_buy")).r, 1);
  assert.equal(s.o.xingbi, 996 - 50);
  assert.equal((await s.last("131227MML_seal")).r, 0, "25 for 冰罗皇: too few");
  assert.equal((await s.last("131227MML_buyToken", { num: 22 })).r, 1);
  assert.equal((await s.last("131227MML_seal")).r, 1);
  assert.equal((await s.last("131227MML_panel")).b, 3);
  assert.equal((await s.last("131227MML_buy")).r, 1);
  s.o.xingbi = 100;
  assert.equal((await s.last("131227MML_buy")).r, 101);
  s.o.xingbi = 180;
  assert.equal((await s.last("131227MML_buy")).r, 1);
  assert.equal(s.o.items!["5"][String(DUODUOLUO.egg)], 1);
});

test("冰罗皇: the challenges' traits, and their 冰印", () => {
  const mk = () => ({ boss: undefined, wild: { stages: { def: 0, sdef: 0 } } }) as unknown as Battle;
  let b = mk();
  duoduoluoTraits(0, false, b);
  assert.equal(b.boss?.upEvery?.every, 5);
  b = mk();
  duoduoluoTraits(0, true, b);
  assert.equal(b.boss?.upEvery, undefined, "影无法指挥多多罗");
  b = mk();
  duoduoluoTraits(1, false, b);
  assert.deepEqual(b.boss?.healEvery, { every: 5, frac: 0.2, rest: true, heal: true });
  b = mk();
  duoduoluoTraits(1, true, b);
  assert.equal(b.boss?.healEvery?.heal, false, "阻止冰罗皇恢复体力值, the stop stays");
  b = mk();
  duoduoluoTraits(2, true, b);
  assert.deepEqual(b.wild.stages, { def: 2, sdef: 2 });
  assert.deepEqual(b.bagUp, [[{ stats: ["atk", "satk"], delta: 200, flat: true }], []]);
});

test("冰罗皇: every five rounds it gets 1/5 of its 体力 back and the player's 亚比 stops a round", async () => {
  const s = setup();
  s.o.duoduoluo = { p: 1 };
  // A weak 亚比 (Lv10), so 冰罗皇 stands five rounds.
  const weak = makePet(tables, 6, 10, "d", 1, "坦率");
  weak.hp = statsOf(weak, tables)[0];
  s.o.pets = [weak];
  const begin = await s.call("PetExtension.54_22", { type: 99, handler: "131227MML_f" });
  assert.equal(begin.find(([c]) => c === "54_22")![1].res, true);
  const power = (id: number) => tables.pm.skills[String(id)]?.p ?? 0;
  const text: string[] = [];
  for (let round = 1; round <= 6; round++) {
    const weakest = s.o.pets![0].skills.filter((k) => k.pp > 0 && power(k.id) > 0).sort((a, b) => power(a.id) - power(b.id))[0];
    const out = await s.call("PocketMonsterExtension.1401", { skillId: weakest.id });
    text.push(JSON.stringify(out));
    for (const q of s.o.pets!) {
      q.hp = 99999;
      for (const k of q.skills) k.pp = k.max;
    }
  }
  assert.ok(text[4].includes("凝聚冰之力量"), "round 5: 体力 back");
  assert.ok(text[4].includes("下回合停止行动"), "round 5: the stop");
  assert.ok(!text.slice(0, 4).some((t) => t.includes("凝聚冰之力量")));
});
