import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { CB, geniusPrice, installCombat, type CombatOwner } from "../src/game/sfs2013/combat.ts";
import type { Msg } from "../src/game/sfs2013/battle.ts";
import { makePet, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

// 2014-01-03 is a Friday: 18:30 China time, the 经验舱 open.
function setup(at = "2014-01-03T10:30:00Z", rolls: number[] = []) {
  let now = Date.parse(at);
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world) } as unknown as World;
  const pet = makePet(tables, 7, 20, "2014-01-03", 1);
  pet.iv = [7, 23, 11, 55, 3, 23];
  const o = { id: 10001, name: "小奥拉", xingbi: 1000, score: 0, items: {}, pets: [pet] } as unknown as CombatOwner;
  let top = { top: [] as string[], top2: [] as string[] };
  let k = 0;
  installCombat(world, {
    load: async () => o,
    save: async () => {},
    today: () => new Date(now + 8 * 3600_000).toISOString().slice(0, 10),
    now: () => now,
    tables: async () => tables,
    rng: () => (k < rolls.length ? rolls[k++] : 0),
    top: { get: async () => top, update: async (f) => (top = f(top)) },
  });
  const call = async (cmd: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, player: { name: o.name }, reply: (b: Record<string, unknown>, c = cmd) => out.push([c, b]) } as unknown as XtContext;
    await handlers.get(`HolidayExtension.${cmd}`)!(ctx, cmd);
    return out.find(([c]) => c === cmd)![1] as Record<string, any>;
  };
  const items = () => ((o.items as Record<string, Record<string, number>>)["2"] ??= {});
  return { o, pet, call, items, top: () => top, tick: (ms: number) => (now += ms) };
}

test("经验舱: open Friday to Sunday 18–21 China time; five 关 a day, their 经验 kept and absorbed", async () => {
  const closed = setup("2014-01-03T02:00:00Z");
  assert.equal((await closed.call("131220Combat_p")).o, false);
  assert.deepEqual(await closed.call("131220Combat_e"), { r: false });
  const s = setup();
  assert.deepEqual(await s.call("131220Combat_p"), { o: true, e: 0, r: 0, i: [0, 0] });
  assert.deepEqual(await s.call("131220Combat_e"), { r: true });
  // A 关 passed with more 经验 than its monsters hold: kept at its most.
  assert.deepEqual(await s.call("131220Combat_s", { e: 50_000, p: true }), { e: CB.gateExp, r: 1 });
  // Lost: its 经验 kept, the 关 not passed.
  assert.deepEqual(await s.call("131220Combat_s", { e: 1200, p: false }), { e: CB.gateExp + 1200, r: 1 });
  for (let g = 2; g <= 4; g++) await s.call("131220Combat_s", { e: 0, p: true });
  // The fifth holds the big one's 100,000.
  assert.deepEqual(await s.call("131220Combat_s", { e: 110_000, p: true }), { e: CB.gateExp + 1200 + 110_000, r: 5 });
  assert.deepEqual(await s.call("131220Combat_e"), { r: false });
  assert.deepEqual(await s.call("131220Combat_a", { a: false, p: 0 }), { e: 130_200, l: 0 });
  const got = await s.call("131220Combat_a", { a: true, p: s.pet.id });
  assert.equal(got.e, 0);
  assert.ok(got.l > 20);
  assert.equal(got.l, s.pet.level);
});

test("经验舱's 道具: 冷却弹 and 重磅炸弹 for 星币, or for 联盟币 from 职业等级 2 and 5; used in the game", async () => {
  const s = setup();
  assert.deepEqual(await s.call("131220Combat_b", { i: 0, n: 2 }), { r: 1 });
  assert.equal(s.o.xingbi, 994);
  assert.deepEqual(await s.call("131220Combat_ex", { i: 1, n: 1 }), { r: 0 });
  s.o.alliance = { camp: 0, guilds: { "0": { level: 5, exp: 0, power: 100, powerAt: 0 } } } as CombatOwner["alliance"];
  s.items()["940"] = 10;
  assert.deepEqual(await s.call("131220Combat_ex", { i: 1, n: 1 }), { r: 1 });
  assert.deepEqual(await s.call("131220Combat_ex", { i: 1, n: 1 }), { r: 101 });
  assert.deepEqual((await s.call("131220Combat_p")).i, [2, 1]);
  assert.deepEqual(await s.call("131220Combat_c", { i: 0 }), { r: true, it: [1, 1] });
});

test("天赋舱: 能量 and 20 free tries a day below 万众瞩目; 星币 ones; full and 王者无敌 at the panel's prices; the lists", async () => {
  // rng 0: the first 天赋 not yet full (体力), the least rise.
  const s = setup();
  assert.deepEqual(await s.call("130906G_panel", { pId: s.pet.id }), { ba: "7#23#11#55#3#23", power: 30, times: 20 });
  assert.deepEqual(await s.call("130906G_power", { pId: s.pet.id }), { result: 2, index: 0, diff: 1 });
  assert.deepEqual((await s.call("130906G_panel", { pId: s.pet.id })).power, 20);
  s.tick(5 * 60_000);
  assert.deepEqual(await s.call("130906G_panel", { pId: s.pet.id }), { ba: "8#23#11#55#3#23", power: 25, times: 19 });
  assert.deepEqual(await s.call("130906G_buy", { pId: s.pet.id }), { r: 1, result: 2, index: 0, diff: 2 });
  assert.equal(s.o.xingbi, 990);
  // 速度 23 to 62: 17 + 10 + 12×4.
  assert.equal(geniusPrice(23, 62), 75);
  assert.deepEqual(await s.call("130906G_bu", { pId: s.pet.id, i: 5 }), { r: 1 });
  assert.equal(s.o.xingbi, 915);
  // 王者无敌: every 天赋 to 52 (10, 23, 11, 55, 3, 62).
  const price = [10, 23, 11, 3].reduce((a, v) => a + geniusPrice(v, 52), 0);
  assert.deepEqual(await s.call("130906G_bwd", { pId: s.pet.id }), { r: 1 });
  assert.equal(s.o.xingbi, 915 - price);
  assert.deepEqual(s.pet.iv, [52, 52, 52, 55, 52, 62]);
  assert.deepEqual(s.top().top, [`小奥拉:小奥拉:${s.pet.race}`]);
  // 万众瞩目 and above: no free tries.
  assert.deepEqual(await s.call("130906G_power", { pId: s.pet.id }), { result: 0 });
  // All to 62, four 星币 a point: 天下无双.
  s.o.xingbi = 1000;
  assert.deepEqual(await s.call("130906G_bfu", { pId: s.pet.id }), { r: 1 });
  assert.equal(s.o.xingbi, 1000 - (10 + 10 + 10 + 7 + 10) * 4);
  assert.deepEqual(s.top().top2, [`小奥拉:小奥拉:${s.pet.race}`]);
  assert.deepEqual(await s.call("130906G_top"), { top: `小奥拉:小奥拉:${s.pet.race}`, top2: `小奥拉:小奥拉:${s.pet.race}` });
});
