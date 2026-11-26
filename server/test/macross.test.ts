import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { MACROSS, installMacross, type MacrossOwner } from "../src/game/sfs2013/macross.ts";
import { makePet, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

function setup() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {} } as unknown as World;
  const o: MacrossOwner = { id: 10001, name: "小奥拉", xingbi: 1000, score: 0, items: {} } as MacrossOwner;
  o.pets = [makePet(tables, 1300, 100, "d", 1), makePet(tables, 1300, 100, "d", 2)];
  const clock = { day: "2014-04-11", now: 1_000_000 };
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => clock.day, rng: () => 0.5, now: () => clock.now });
  installMacross(world, { load: async () => o, save: async () => {}, today: () => clock.day, now: () => clock.now, tables: async () => tables });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, player: { name: o.name, room: { name: "macross3" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const last = async (cmd: string, params: Record<string, unknown> = {}) => (await call(`HolidayExtension.${cmd}`, params)).at(-1)![1] as Record<string, any>;
  return { o, clock, call, last };
}

test("裂空菲洛: the 试炼 in turn (免战牌 or 星币 for each), the third won for 菲洛's egg; five tries a day at it", async () => {
  const s = setup();
  assert.deepEqual(await s.last("skysplitfl0411-0"), { fl: 0 });
  assert.deepEqual(await s.last("skysplitfl0411-1"), { cr: 5 }, "no 免战牌");
  s.o.items!["2"] = { "1206": 1 };
  assert.deepEqual(await s.last("skysplitfl0411-1"), { cr: 1 });
  assert.equal(s.o.items!["2"]["1206"], undefined);
  assert.deepEqual(await s.last("skysplitfl0411-2"), { br: 1 });
  assert.equal(s.o.xingbi, 1000 - MACROSS.fl.prices[1]);
  assert.deepEqual(await s.last("skysplitfl0411-3"), { lt: 5 });
  const start = await s.call("PetExtension.54_22", { type: 99, handler: "hld.skysplitfl" });
  assert.equal(start.find(([c]) => c === "54_22")![1].res, true);
  assert.deepEqual(await s.last("skysplitfl0411-3"), { lt: 4 }, "a try at 裂空菲洛");
  await s.call("PocketMonsterExtension.1404");
  assert.deepEqual(await s.last("skysplitfl0411-2"), { br: 1 });
  assert.equal(s.o.items!["5"]["2026"], 1);
  assert.deepEqual(await s.last("skysplitfl0411-0"), { fl: 3 });
});

test("菲洛的迷阵: 菲洛好感 from its 关; the 免战必过牌 once for 90", async () => {
  const s = setup();
  const M = "StrongerFeiluo140404_";
  assert.deepEqual(await s.last(M + "p"), { p: 5, s: 0, l: 10 });
  assert.equal((await s.last(M + "e")).res, true);
  assert.deepEqual(await s.last(M + "s", { a: [10, 400, 80], i: 0, e: true }), { t: [10, 400, 80] });
  assert.equal(s.o.items!["2"]["1207"], 10);
  assert.equal(s.o.score, 80);
  assert.deepEqual(await s.last(M + "s", { a: [99, 0, 0], i: 0, e: false }), { t: [10, 400, 80] }, "关 0 given");
  s.o.items!["2"]["1207"] = 200;
  assert.deepEqual(await s.last(M + "ex", { i: 0 }), { r: 1, bn: [{ type: 2, id: 1206, num: 1 }] });
  assert.equal((await s.last(M + "ex", { i: 0 })).r, -1, "once");
  assert.equal((await s.last(M + "ex", { i: 1 })).r, 900, "学习力果: lost");
  assert.equal((await s.last(M + "ex", { i: 3 })).r, 1);
  assert.equal(s.o.items!["2"]["1207"], 200 - 90 - 10);
});

test("乐酷乐酷: 方块能量 from its game or for 星币; six parts rebuilt, then its egg", async () => {
  const s = setup();
  assert.deepEqual(await s.last("140404Cool_panel"), { t: 5, body: 0 });
  assert.deepEqual(await s.last("140404Cool_end", { n: 9 }), { suc: false, bn: [] }, "no game begun");
  assert.equal((await s.last("140404Cool_start")).suc, true);
  assert.deepEqual(await s.last("140404Cool_end", { n: 9 }), { suc: true, bn: [{ type: 2, id: 1205, num: 9 }] });
  assert.equal((await s.last("140404Cool_buy", { n: 70 })).r, 70);
  assert.equal(s.o.xingbi, 1000 - 140);
  assert.equal((await s.last("140404Cool_combine", { body: 6 })).suc, false, "not all six");
  for (let i = 0; i < 6; i++) assert.equal((await s.last("140404Cool_combine", { body: i })).suc, true, `part ${i}`);
  assert.equal(s.o.items!["2"]["1205"] ?? 0, 0, "79 used");
  assert.deepEqual(await s.last("140404Cool_combine", { body: 6 }), { suc: true, bn: [{ type: 5, id: 2017, num: 1 }] });
  assert.equal((await s.last("140404Cool_panel")).body, 127);
});

test("暗影匣: a game's 流沙 (10 at most) or 1 星币 each fill the 沙漏; 100 for 小暗夜's egg", async () => {
  const s = setup();
  assert.deepEqual(await s.last("140425DarkSpirit_panel"), { lt: 5, p: 0 });
  assert.deepEqual(await s.last("140425DarkSpirit_submit", { num: 30 }), { bn: [] });
  assert.deepEqual(await s.last("140425DarkSpirit_panel"), { lt: 4, p: 10 });
  assert.deepEqual(await s.last("140425DarkSpirit_buy", { num: 200 }), { res: 1, num: 90, bn: [{ type: 5, id: 2040, num: 1 }] });
  assert.equal(s.o.xingbi, 1000 - 90);
  assert.equal((await s.last("140425DarkSpirit_buy", { num: 1 })).res, 0, "full");
});

test("帝夜奇纳: the three 幻境 in turn, five tries a day; 夺魂's 光明能量 (10 a loss, full a win or for 星币); passed, 奇纳's egg", async () => {
  const s = setup();
  assert.deepEqual(await s.last("KingNight140425_p"), { p: 0, l: 5, n: 0 });
  assert.equal((await s.last("KingNight140425_bp", { i: 1 })).r, 0, "not the 幻境 now");
  assert.equal((await s.last("KingNight140425_bp", { i: 0 })).r, 1);
  assert.equal(s.o.xingbi, 1000 - MACROSS.qina.prices[0]);
  s.o.macross!.qina!.n = 10; // 夺魂 (a team's battle, with 菲洛) lost once
  assert.deepEqual(await s.last("KingNight140425_p"), { p: 1, l: 5, n: 10 });
  assert.equal((await s.last("KingNight140425_bp", { i: 1 })).r, 1);
  assert.equal(s.o.xingbi, 1000 - MACROSS.qina.prices[0] - 90, "the 能量 left, 1 星币 each");
  assert.equal((await s.last("KingNight140425_bp", { i: 2 })).r, 1);
  assert.equal(s.o.items!["5"]["2016"], 1);
  assert.equal((await s.last("KingNight140425_p")).p, 3);
});
