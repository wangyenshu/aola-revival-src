import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { AOLAFIGHT, installAolaFight, type AolaFightOwner } from "../src/game/sfs2013/aolafight.ts";
import type { Msg } from "../src/game/sfs2013/battle.ts";
import { makePet, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

function setup() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world) } as unknown as World;
  const o: AolaFightOwner = { id: 10001, name: "小奥拉", score: 0 } as AolaFightOwner;
  o.pets = [makePet(tables, 3, 5, "d", 1)];
  const clock = { day: "2013-01-04" };
  installAolaFight(world, { load: async () => o, save: async () => {}, tables: async () => tables, today: () => clock.day });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get("SundriesExtension." + key)!(ctx, key);
    return out;
  };
  return { o, call, clock };
}

test("达斯特要塞: the entrance's film once, the games once a day for their experience, the 金块 each day", async () => {
  const { o, call, clock } = setup();
  assert.deepEqual(await call("70_15"), [["70_15", { res: false }]]);
  await call("70_16");
  assert.deepEqual(await call("70_15"), [["70_15", { res: true }]]);

  // 拼图游戏: 1000 经验 for the first 亚比, once a day.
  assert.deepEqual(await call("70_17", { id: 1 }), [["70_17", { res: false }]]);
  const before = o.pets![0].level;
  await call("70_18", { id: 1 });
  assert.ok(o.pets![0].level > before, "the first 亚比 gained the game's 经验");
  assert.deepEqual(await call("70_17", { id: 1 }), [["70_17", { res: true }]]);
  const level = o.pets![0].level;
  const exp = o.pets![0].exp;
  await call("70_18", { id: 1 });
  assert.deepEqual([o.pets![0].level, o.pets![0].exp], [level, exp], "not twice a day");
  assert.deepEqual(await call("70_17", { id: 2 }), [["70_17", { res: false }]], "the other room's game is its own");

  // 珠宝室遗址's 金块: 200 晶币 each, each once a day.
  assert.deepEqual(await call("70_19"), [["70_19", { st: "0,0,0,0,0" }]]);
  assert.deepEqual(await call("70_20", { pl: 2 }), [["onScoreUpdated", { score: AOLAFIGHT.goldMoney }]]);
  assert.deepEqual(await call("70_20", { pl: 2 }), [], "taken already");
  assert.deepEqual(await call("70_20", { pl: 7 }), [], "no such place");
  assert.deepEqual(await call("70_19"), [["70_19", { st: "0,0,1,0,0" }]]);
  clock.day = "2013-01-05";
  assert.deepEqual(await call("70_19"), [["70_19", { st: "0,0,0,0,0" }]]);
  assert.deepEqual(await call("70_17", { id: 1 }), [["70_17", { res: false }]]);
  assert.equal(o.score, AOLAFIGHT.goldMoney);
});

test("达斯特要塞: 实验室遗址's game stays shut while 扑朔迷离的地图 uses the cupboard", async () => {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world) } as unknown as World;
  const o = { id: 10001, name: "小奥拉", score: 0, busy: true } as AolaFightOwner & { busy: boolean };
  installAolaFight(world, {
    load: async () => o,
    save: async () => {},
    tables: async () => tables,
    today: () => "2013-01-04",
    questBusy: (x, id) => id === 2 && (x as typeof o).busy,
  });
  const call = async (params: Record<string, unknown>) => {
    const out: Msg[] = [];
    const ctx = { params, reply: (b: Record<string, unknown>, cmd = "70_17") => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get("SundriesExtension.70_17")!(ctx, "SundriesExtension.70_17");
    return out;
  };
  assert.deepEqual(await call({ id: 2 }), [], "no answer: the room's own panel does not open over the quest's");
  assert.deepEqual(await call({ id: 1 }), [["70_17", { res: false }]], "可帕斯基地遗址's game is not the quest's");
  o.busy = false;
  assert.deepEqual(await call({ id: 2 }), [["70_17", { res: false }]]);
});
