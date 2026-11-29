import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { DSM, installDragonMaze, rightHand, type DragonMazeOwner } from "../src/game/sfs2013/dragonmaze.ts";
import { makePet, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

function setup(rolls: number[]) {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world) } as unknown as World;
  const o: DragonMazeOwner = { id: 10001, name: "小奥拉", items: {} } as DragonMazeOwner;
  o.pets = [makePet(tables, 3, 10, "d", 1), makePet(tables, 43, 10, "d", 2)];
  const clock = { day: "2014-08-15" };
  let k = 0;
  installDragonMaze(world, { load: async () => o, save: async () => {}, today: () => clock.day, tables: async () => tables, rng: () => rolls[k++ % rolls.length] });
  const call = async (cmd: string, params: Record<string, unknown> = {}) => {
    const out: [string, Record<string, any>][] = [];
    const ctx = { params, player: { name: o.name }, session: {}, reply: (b: Record<string, unknown>, c = cmd) => out.push([c, b]) } as unknown as XtContext;
    await handlers.get(`HolidayExtension.DSM-140815_${cmd}`)!(ctx, cmd);
    return out;
  };
  const last = async (cmd: string, params: Record<string, unknown> = {}) => (await call(cmd, params)).at(-1)![1];
  return { o, clock, call, last };
}

test("龙魂经验迷宫's 猜拳: 石头 剪刀 布, as the panel's hands and buttons", () => {
  // Against 石头 (0): 布 wins, 石头 draws, 剪刀 loses.
  assert.deepEqual([0, 1, 2].map((task) => rightHand(0, task)), [2, 0, 1]);
  assert.deepEqual([0, 1, 2].map((task) => rightHand(1, task)), [0, 1, 2]);
  assert.deepEqual([0, 1, 2].map((task) => rightHand(2, task)), [1, 2, 0]);
});

test("龙魂经验迷宫: 3 探索 a day; a 宝箱's 谜题 answered right brings 经验, wrong none; 10 宝箱 at most", async () => {
  // Rolls: a 谜题 (≥ 40), which (猜拳), its hand (剪刀) and task (要赢).
  const s = setup([0.9, 0.1, 0.5, 0.1]);
  assert.deepEqual(await s.last("p"), { lt: DSM.tries, cd: 0, le: 0, g: false });
  await s.last("e");
  const box = await s.last("ob");
  assert.deepEqual(box, { t: 1, c: 1, i: 0, bn: [] });
  assert.deepEqual(await s.last("s", { t: 1, i: rightHand(1, 0) }), { r: 1, e: DSM.exp });
  await s.last("ob");
  assert.deepEqual(await s.last("s", { t: 1, i: (rightHand(1, 0) + 1) % 3 }), { r: 0, e: 0 });
  for (let n = 2; n < DSM.boxes; n++) await s.last("ob");
  assert.deepEqual(await s.last("ob"), { t: 0, c: 0, i: 0, bn: [] }, "all 10 opened");
  await s.last("end");
  assert.deepEqual(await s.last("p"), { lt: DSM.tries - 1, cd: 0, le: DSM.exp, g: false });
  // The next day the 经验 is gone.
  s.clock.day = "2014-08-16";
  assert.deepEqual(await s.last("p"), { lt: DSM.tries, cd: 0, le: 0, g: false });
});

test("龙魂经验迷宫: the 经验 into a 亚比 (the 三主宠 twice); 升级果 on 周六日, once", async () => {
  const s = setup([0.9, 0.4, 0.1]);
  s.o.dragonMaze = { day: s.clock.day, left: 3, exp: 1000 };
  const starter = s.o.pets![0];
  const other = s.o.pets![1];
  const e0 = other.exp;
  assert.deepEqual(await s.last("ae", { p: other.id }), { le: 0 });
  assert.ok(other.level > 10 || other.exp === e0 + 1000);
  s.o.dragonMaze.exp = 1000;
  const lv = starter.level;
  const before = starter.exp;
  await s.last("ae", { p: starter.id });
  assert.ok(starter.level > lv || starter.exp === before + 2000, "twice");
  // 2014-08-15 is a Friday.
  assert.equal((await s.last("gf")).bn, null);
  s.clock.day = "2014-08-16";
  assert.deepEqual(await s.last("gf"), { bn: [{ type: 2, id: DSM.levelFruit, num: 1 }] });
  assert.equal(s.o.items!["2"][String(DSM.levelFruit)], 1);
  assert.equal((await s.last("gf")).bn, null, "once a day");
  assert.equal((await s.last("p")).g, true);
});
