import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles } from "../src/game/sfs2013/battle.ts";
import { HM, installHolyMelee, type HolyMeleeOwner, type HolyMeleeRow } from "../src/game/sfs2013/holymelee.ts";
import { makePet, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";
import { installShengYuJianDi, SYJD } from "../src/game/sfs2013/shengyujiandi.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

function setup(rolls: number[] = [0.5]) {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers, online: () => undefined } as unknown as World;
  const o = { id: 10001, name: "小奥拉", xingbi: 1000, score: 0, items: {}, nextPetId: 5 } as HolyMeleeOwner;
  o.pets = [makePet(tables, 3, 100, "d", 1)];
  const clock = { day: "2014-05-30" };
  const board = { rows: [] as HolyMeleeRow[] };
  let k = 0;
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => clock.day, rng: () => 0.5, now: () => 0 });
  installShengYuJianDi(world, { load: async () => o, save: async () => {}, today: () => clock.day });
  installHolyMelee(world, {
    load: async () => o,
    save: async () => {},
    today: () => clock.day,
    tables: async () => tables,
    rng: () => rolls[k++ % rolls.length],
    board: { get: async () => board.rows, update: async (f) => (board.rows = f(board.rows)) },
  });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: [string, Record<string, any>][] = [];
    const ctx = { params, player: { name: o.name, room: { name: "holyarea5" } }, session: {}, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const last = async (cmd: string, params: Record<string, unknown> = {}) => (await call(`HolidayExtension.${cmd}`, params)).at(-1)![1];
  const fight = async (handler: string, params: Record<string, unknown> = {}) => {
    const out = await call("PetExtension.54_22", { type: 99, handler, ...params });
    return { boss: out.find(([c]) => c === "2401")?.[1].boss, msg: out.find(([c]) => c === "2303")?.[1].msg };
  };
  return { o, clock, board, call, last, fight };
}

test("圣域剑地: the 领域 in turn (狂剑之域's three 批 in one entry), 剑心之域 last; 星币 passes; 修纳's egg", async () => {
  const s = setup();
  assert.deepEqual(await s.last("Act140523ShengYuJianDi_1"), { cs: 0, ts: "0,0,0,0" });
  assert.match((await s.fight("140523ShengYuJianDiFight", { t: 1, f: 0 })).msg!, /先完成/);
  assert.equal((await s.fight("140523ShengYuJianDiFight", { t: 0, f: 1 })).boss, SYJD.waves[0][0].race);
  await s.call("PocketMonsterExtension.1404");
  assert.equal((await s.last("Act140523ShengYuJianDi_1")).ts, "1,0,0,0");
  // A 批 not reached (the run lost) is a new entry from the first.
  assert.equal((await s.fight("140523ShengYuJianDiFight", { t: 0, f: 2 })).boss, SYJD.waves[0][0].race);
  await s.call("PocketMonsterExtension.1404");
  assert.equal((await s.last("Act140523ShengYuJianDi_1")).ts, "2,0,0,0");
  assert.deepEqual(await s.last("Act140523ShengYuJianDi_2", { t: 0 }), { res: 1 });
  assert.equal(s.o.xingbi, 1000 - SYJD.prices[0]);
  assert.equal((await s.fight("140523ShengYuJianDiFight", { t: 1 })).boss, SYJD.aien.race);
  await s.call("PocketMonsterExtension.1404");
  assert.deepEqual(await s.last("Act140523ShengYuJianDi_2", { t: 3 }), { res: 0 }, "剑心之域 not yet open");
  assert.equal((await s.last("Act140523ShengYuJianDi_2", { t: 1 })).res, 1);
  assert.equal((await s.last("Act140523ShengYuJianDi_2", { t: 2 })).res, 1);
  assert.equal((await s.fight("140523ShengYuJianDiFight", { t: 3 })).boss, SYJD.xiuna.race);
  await s.call("PocketMonsterExtension.1404");
  const out = await s.call("HolidayExtension.Act140523ShengYuJianDi_2", { t: 3 });
  assert.deepEqual(out.at(-1)![1], { res: 1 });
  assert.equal(s.o.items!["5"][String(SYJD.egg)], 1);
  assert.equal((await s.last("Act140523ShengYuJianDi_1")).cs, 15);
  assert.match((await s.fight("140523ShengYuJianDiFight", { t: 3 })).msg!, /已经通过/);
});

test("圣域大乱斗: a 关 walked with the die, its cells' events, the last fight ends it; the list for everyone", async () => {
  // The die: 0.0 → 1, so the walk goes cell by cell.
  const s = setup([0]);
  assert.deepEqual(await s.last("140530HF_stage"), { s: [0, 1, 2, 3, 4].map(() => ({ max: 0, t: HM.entries })) });
  assert.deepEqual(await s.last("140530HF_start", { i: 1 }), { f: -1 }, "关 2 not open");
  assert.deepEqual(await s.last("140530HF_start", { i: 0 }), { f: HM.holies[0][0] });
  // Cell 1 (a fight of one), at the start of the run.
  assert.match((await s.fight("140530HF_f1", { i: 0 })).msg!, /没有对手/);
  assert.deepEqual(await s.last("140530HF_roll"), { d: 1 });
  assert.equal((await s.fight("140530HF_f1", { i: 2 })).boss, HM.foes[0][0][2].race);
  await s.call("PocketMonsterExtension.1404");
  // Cell 2: 能量卡 (10 a card at 关 1, not its home 圣域).
  await s.last("140530HF_roll");
  assert.deepEqual(await s.last("140530HF_e4", { s: 15 }), { suc: false }, "not cards' 积分");
  assert.deepEqual(await s.last("140530HF_e4", { s: 120 }), { suc: true });
  assert.deepEqual(await s.last("140530HF_e4", { s: 120 }), { suc: false }, "once a cell");
  assert.equal(s.o.holyMelee!.run!.score, 120);
  // Cell 3: a chance (0 → 积分).
  await s.last("140530HF_roll");
  assert.deepEqual(await s.last("140530HF_e5"), { i: 0, n: 50 });
  assert.equal(s.o.holyMelee!.run!.score, 170);
  // 遥控骰子 to the end: none had, then one.
  assert.deepEqual(await s.last("140530HF_dice", { d: 6 }), { suc: false });
  s.o.items!["2"] = { "1323": 5 };
  for (let i = 0; i < 3; i++) await s.last("140530HF_dice", { d: 6 });
  assert.equal(s.o.holyMelee!.run!.pos, HM.map[0].length - 1);
  assert.equal((await s.fight("140530HF_f3")).boss, HM.foes[0][2][0].race);
  await s.call("PocketMonsterExtension.1404");
  assert.equal(s.o.holyMelee!.run, undefined, "the run is over");
  assert.equal(s.o.holyMelee!.best![0], 170);
  assert.deepEqual(await s.last("140530HF_panel"), { m: 170, r: 1, t: [{ dd: "小奥拉", nn: "小奥拉", m: 170 }] });
  assert.equal((await s.last("140530HF_stage")).s[0].t, HM.entries - 1);
  assert.equal((await s.last("140530HF_start", { i: 1 })).f >= 0, true, "关 2 open");
});

test("圣域大乱斗's 兑换: 圣域奖章 for 君芒艾恩's egg and 装扮 (once), 经验 five a day", async () => {
  const s = setup();
  assert.deepEqual(await s.last("140530HF_ep"), { arr: [1, 1, 1, 1, 5] });
  assert.deepEqual(await s.last("140530HF_e", { i: 0 }), { r: 5, bn: [] });
  s.o.items!["2"] = { "1322": 300 };
  assert.deepEqual(await s.last("140530HF_e", { i: 0 }), { r: 1, bn: [{ type: 5, id: 2099, num: 1 }] });
  assert.deepEqual(await s.last("140530HF_e", { i: 0 }), { r: 0, bn: [] });
  assert.deepEqual(await s.last("140530HF_e", { i: 3 }), { r: 1, bn: [{ type: 0, id: 3155, num: 1 }] });
  assert.equal(s.o.items!["0"]["3155"], 1);
  assert.equal((await s.last("140530HF_e", { i: 4 })).r, 1);
  assert.deepEqual(await s.last("140530HF_ep"), { arr: [0, 1, 1, 0, 4] });
  assert.equal(s.o.items!["2"]["1322"], 300 - 130 - 70 - 15);
});
