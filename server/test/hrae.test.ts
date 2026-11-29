import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles } from "../src/game/sfs2013/battle.ts";
import { HRAE, installHrae, type HraeOwner } from "../src/game/sfs2013/hrae.ts";
import { makePet, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

function setup() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers, online: () => undefined } as unknown as World;
  const o: HraeOwner = { id: 10001, name: "小奥拉", xingbi: 1000, items: {}, nextPetId: 5 } as HraeOwner;
  o.pets = [makePet(tables, 3, 100, "d", 1)];
  const clock = { day: "2014-05-23" };
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => clock.day, rng: () => 0.5, now: () => 0 });
  installHrae(world, { load: async () => o, save: async () => {}, today: () => clock.day, tables: async () => tables });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: [string, Record<string, any>][] = [];
    const ctx = { params, player: { name: o.name, room: { name: "holyarea4" } }, session: {}, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const last = async (cmd: string, params: Record<string, unknown> = {}) => (await call(`HolidayExtension.140523HuiRenAyn_${cmd}`, params)).at(-1)![1];
  const fight = async () => {
    const out = await call("PetExtension.54_22", { type: 99, handler: "140523HuiRenAyn_f" });
    return { boss: out.find(([c]) => c === "2401")?.[1].boss, msg: out.find(([c]) => c === "2303")?.[1].msg };
  };
  return { o, clock, call, last, fight };
}

test("辉刃艾恩: three 试炼 in turn (or 星币), the last five tries a day", async () => {
  const s = setup();
  assert.deepEqual(await s.last("panel"), { p: 0, hae: false, hlp: false, lt: HRAE.tries });
  assert.equal((await s.fight()).boss, HRAE.trials[0].race);
  await s.call("PocketMonsterExtension.1404");
  assert.deepEqual(await s.last("buypass"), { r: 1 });
  assert.equal(s.o.xingbi, 1000 - HRAE.trials[0].price);
  assert.equal((await s.fight()).boss, HRAE.trials[1].race);
  await s.call("PocketMonsterExtension.1404");
  assert.deepEqual(await s.last("buypass"), { r: 1 });
  for (let i = 0; i < HRAE.tries; i++) {
    assert.equal((await s.fight()).boss, HRAE.fused);
    await s.call("PocketMonsterExtension.1404");
  }
  assert.match((await s.fight()).msg!, /次数已经用完/);
  assert.equal((await s.last("panel")).lt, 0);
  s.clock.day = "2014-05-24";
  assert.equal((await s.last("panel")).lt, HRAE.tries);
  s.o.xingbi = 100;
  assert.deepEqual(await s.last("buypass"), { r: 101 }, "168 星币");
});

test("辉刃艾恩's 神兵合体: an 艾恩 and a 烈魄 of the bag become 辉刃艾恩, Lv1, 0 学习力, the 艾恩's 性格", async () => {
  const s = setup();
  const aien = makePet(tables, 2049, 60, "d", 2, "勇敢");
  aien.ev = [10, 10, 10, 10, 10, 10];
  const liepo = makePet(tables, 2085, 60, "d", 3);
  s.o.pets!.push(aien, liepo);
  assert.deepEqual(await s.last("panel"), { p: 0, hae: true, hlp: true, lt: HRAE.tries });
  assert.deepEqual(await s.last("fuse", { ae: 2, lp: 3 }), { r: 0 }, "the 试炼 first");
  s.o.hrae!.p = 3;
  assert.deepEqual(await s.last("fuse", { ae: 3, lp: 2 }), { r: 0 }, "the wrong way round");
  const out = await s.call("HolidayExtension.140523HuiRenAyn_fuse", { ae: 2, lp: 3 });
  assert.deepEqual(out.at(-1)![1], { r: 1 });
  assert.ok(out.some(([c]) => c === "2201"));
  assert.deepEqual(s.o.pets!.map((p) => [p.id, p.race]), [[1, 3], [2, HRAE.fused]]);
  assert.equal(aien.level, 1);
  assert.equal(aien.character, "勇敢");
  assert.deepEqual(aien.ev, [0, 0, 0, 0, 0, 0]);
  assert.equal((await s.last("panel")).p, 4);
});
