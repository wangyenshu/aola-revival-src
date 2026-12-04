import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { LD_HELPERS, LIGHTDRAGON, dragonSkills, installLightDragon, type LightDragonOwner } from "../src/game/sfs2013/lightdragon.ts";
import { installPetItems } from "../src/game/sfs2013/petitems.ts";
import { makePet, statsOf, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

function setup(seq: number[] = [0.5]) {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers, online: () => undefined, player: () => undefined } as unknown as World;
  const o: LightDragonOwner = { id: 10001, name: "小奥拉", xingbi: 1000, items: {} } as LightDragonOwner;
  // 魔焰吉拉 against 圣·天伊 (光 and 神秘).
  const p = makePet(tables, 501, 100, "d", 1, "坦率");
  p.iv = [31, 31, 31, 31, 31, 31];
  p.hp = statsOf(p, tables)[0];
  o.pets = [p];
  let clock = 1_000_000;
  let i = 0;
  const rng = () => seq[i++ % seq.length];
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => "2014-01-10", rng: () => 0.5, now: () => clock });
  installLightDragon(world, { load: async () => o, save: async () => {}, today: () => "2014-01-10", now: () => clock, rng });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, player: { name: o.name, room: { name: "newheroking12" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const last = async (cmd: string, params: Record<string, unknown> = {}) => (await call(`HolidayExtension.${cmd}`, params)).at(-1)![1] as Record<string, any>;
  const fight = async (handler: string) => {
    for (const q of o.pets!) q.hp = statsOf(q, tables)[0];
    const begin = await call("PetExtension.54_22", { type: 99, handler });
    if (!begin.find(([c]) => c === "54_22")![1].res) return { ok: false, win: false, text: "" };
    const all: Msg[] = [...begin];
    for (let n = 0; n < 400 && !all.some(([c]) => c === "2403"); n++) {
      const sk = o.pets![0].skills.filter((k) => k.pp > 0).sort((a, b) => (tables.pm.skills[String(b.id)]?.p ?? 0) - (tables.pm.skills[String(a.id)]?.p ?? 0))[0];
      all.push(...(await call("PocketMonsterExtension.1401", { skillId: sk.id })));
      for (const q of o.pets!) {
        q.hp = 99999;
        for (const k of q.skills) k.pp = k.max;
      }
    }
    return { ok: true, win: all.find(([c]) => c === "2403")?.[1].isWin === true, text: JSON.stringify(all) };
  };
  return { o, call, last, fight, tick: (ms: number) => (clock += ms), handlers };
}

test("圣·天伊: 伊乐亚比蛋 for 80 星币 once; 召唤小伙伴 (then the rest, or 1 星币 a minute); 指定召唤", async () => {
  const s = setup([0.0, 0.99]);
  assert.deepEqual(await s.last("rayDragonS-0"), { buy: false });
  assert.equal((await s.last("rayDragonS-1")).br, 1);
  assert.equal(s.o.items!["5"][String(LIGHTDRAGON.egg)], 1);
  assert.equal((await s.last("rayDragonS-1")).br, 0, "once");
  assert.deepEqual(await s.last("rayDragonS-0"), { buy: true });
  assert.equal((await s.last("rayDragonS-6", { id: 5 })).br, 0, "call first");
  assert.deepEqual(await s.last("rayDragonS-5"), { en: 12, bn: 1 });
  assert.deepEqual(await s.last("rayDragonS-3"), { bn: 1, en: 12, lt: LIGHTDRAGON.rest, phase: 0 });
  assert.deepEqual(await s.last("rayDragonS-5"), { en: 12, bn: 1 }, "resting: the same");
  s.tick(150_000);
  assert.deepEqual(await s.last("rayDragonS-4"), { br: 1, n: 3 });
  assert.equal(s.o.xingbi, 1000 - 80 - 3);
  assert.equal((await s.last("rayDragonS-3")).lt, 0);
  assert.equal((await s.last("rayDragonS-6", { id: 9 })).br, 1);
  assert.equal(s.o.xingbi, 917 - 35);
  assert.equal((await s.last("rayDragonS-3")).bn, 9);
  assert.equal((await s.last("rayDragonS-6", { id: 5 })).br, 1);
  assert.equal(s.o.xingbi, 882 - 20);
});

test("圣·天伊: with partners, then its 分身 (the 本体's fall wins), then 光龙态 for 伊乐进化石; 伊乐 becomes 圣·天伊 at level 1", async () => {
  const s = setup([0.0, 0.0, 0.0, 0.0, 0.0]);
  assert.equal((await s.fight("hld.rayDragon1")).ok, false, "partners first");
  await s.last("rayDragonS-5");
  const one = await s.fight("hld.rayDragon1");
  assert.equal(one.ok, true);
  assert.equal(one.win, true);
  assert.equal((await s.last("rayDragonS-2")).phase, 1);
  const two = await s.fight("hld.rayDragon2");
  assert.equal(two.win, true);
  assert.ok(two.text.includes("找到了圣·天伊的本体"));
  assert.equal((await s.last("rayDragonS-2")).phase, 2);
  // 终结兔 (a type that beats 圣·天伊) against the 光龙态 of Lv120.
  const rabbit = makePet(tables, 500, 100, "d", 1, "坦率");
  rabbit.iv = [31, 31, 31, 31, 31, 31];
  s.o.pets = [rabbit];
  const three = await s.fight("hld.rayDragon3");
  assert.equal(three.win, true);
  assert.equal((await s.last("rayDragonS-8")).cnt, 1);
  assert.equal(s.o.items!["2"][String(LIGHTDRAGON.stone)], 1);
  assert.equal((await s.fight("hld.rayDragon3")).ok, false);
  assert.equal(dragonSkills(tables).length, 4);
  assert.equal(LD_HELPERS.length, 13);
});

test("圣·天伊: each challenge for 星币 in turn (100, 120, 180); 光龙态's five tries a day", async () => {
  const s = setup();
  for (const price of LIGHTDRAGON.prices) {
    const before = s.o.xingbi!;
    assert.equal((await s.last("rayDragonS-7")).br, 1);
    assert.equal(s.o.xingbi, before - price);
  }
  assert.equal(s.o.items!["2"][String(LIGHTDRAGON.stone)], 1);
  assert.equal((await s.last("rayDragonS-7")).br, 0);
  const t = setup();
  t.o.lightdragon = { phase: 2, day: "2014-01-10", cnt: 5 };
  assert.equal((await t.fight("hld.rayDragon3")).ok, false, "当天的挑战次数已经用完了");
});

test("伊乐进化石: 伊乐 becomes 圣·天伊 at level 1, 学习力 cleared", async () => {
  const s = setup();
  const yile = makePet(tables, 1884, 50, "d", 7, "坦率");
  yile.ev = [10, 10, 0, 0, 0, 0];
  const iv = [...(yile.iv ?? [])];
  s.o.pets!.push(yile);
  s.o.items = { "2": { "1039": 1 } };
  installPetItems({ xt: (k: string, h: XtHandler) => s.handlers.set(k, h), setUserVars: () => {}, setUserVarOnce: () => {}, handlers: s.handlers, online: () => undefined } as unknown as World, { load: async () => s.o, save: async () => {}, tables: async () => tables } as never);
  const out = await s.call("MaterialExtension.14_12", { ii: 1039, pi: 7 });
  assert.equal(out.find(([c]) => c === "14_12")?.[1].res, 1, JSON.stringify(out).slice(0, 300));
  assert.equal(yile.race, 1896);
  assert.equal(yile.level, 1);
  assert.deepEqual(yile.ev, [0, 0, 0, 0, 0, 0]);
  assert.deepEqual(yile.iv, iv);
  const wrong = await s.call("MaterialExtension.14_12", { ii: 1039, pi: 1 });
  assert.equal(wrong.find(([c]) => c === "14_12")?.[1].res, 0);
});
