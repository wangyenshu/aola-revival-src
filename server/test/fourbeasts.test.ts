import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { BEASTS, FOUR, installFourBeasts, type FourBeastsOwner } from "../src/game/sfs2013/fourbeasts.ts";
import { makePet, statsOf, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;
const pm = tables.pm as { species: Record<string, { s: number[] }> };
pm.species["3"] = { ...pm.species["3"], s: [999, 999, 999, 999, 999, 999] };

function setup() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers } as unknown as World;
  const o: FourBeastsOwner = { id: 10001, name: "小奥拉", xingbi: 100, items: {} } as FourBeastsOwner;
  const lead = makePet(tables, 3, 100, "d", 1);
  lead.hp = statsOf(lead, tables)[0];
  o.pets = [lead];
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => "2013-09-06", rng: () => 0.5, now: () => 0 });
  installFourBeasts(world, { load: async () => o, save: async () => {} });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, player: { name: o.name, room: { name: "temple10" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const get = (out: Msg[], cmd: string) => out.find(([c]) => c === cmd)?.[1] as Record<string, any> | undefined;
  const has = async (race: number) => get(await call("PetExtension2.54e_29", { race }), "54e_29")?.get;
  return { o, call, get, has };
}

test("四大灵兽: 青龙 beaten, its egg (青龙幼灵) once; 54e_29 knows it", async () => {
  const s = setup();
  assert.equal(await s.has(214), false);
  const start = await s.call("PetExtension.54_22", { type: 99, handler: "FourEgg", i: 0 });
  const foe = (s.get(start, "2303")?.pmmList as any[])[1].battleView.pmList[0].pmSView;
  assert.deepEqual([foe.lv], [FOUR.level]);
  let end: Record<string, any> | undefined;
  for (let n = 0; n < 30 && !end; n++) {
    const sk = s.o.pets![0].skills.find((k) => (tables.pm.skills[String(k.id)]?.p ?? 0) > 0)!;
    end = s.get(await s.call("PocketMonsterExtension.1401", { skillId: sk.id }), "2403");
  }
  assert.equal(end?.isWin, true);
  assert.equal(s.o.items!["5"]["214"], 1);
  assert.equal(await s.has(214), true);
  assert.equal(await s.has(740), false);
});

test("四大灵兽: a 宝玉 used for its 灵兽's egg; none, nothing", async () => {
  const s = setup();
  assert.deepEqual(s.get(await s.call("SynthesizeExtension.57_13"), "57_13"), { res: false });
  s.o.items!["2"] = { "481": 1 };
  const out = await s.call("SynthesizeExtension.57_13");
  assert.deepEqual(s.get(out, "57_13"), { res: true });
  assert.deepEqual(s.get(out, "onAmountUpdated"), { amount: "2_481_0_-1" });
  assert.equal(s.o.items!["2"]["481"], undefined);
  assert.equal(s.o.items!["5"]["740"], 1);
  s.o.items!["2"]["442"] = 2;
  assert.deepEqual(s.get(await s.call("PeriodicActiveExtension.91_28"), "91_28"), { res: true });
  assert.deepEqual([s.o.items!["2"]["442"], s.o.items!["5"]["623"]], [1, 1]);
  // The egg once: the second 宝玉 is kept.
  assert.deepEqual(s.get(await s.call("PeriodicActiveExtension.91_28"), "91_28"), { res: false });
  assert.equal(s.o.items!["2"]["442"], 1);
});

test("四大灵兽: 玄武 for 29 星币; the 终极试炼's 装备 not given", async () => {
  const s = setup();
  s.o.xingbi = 20;
  assert.deepEqual(s.get(await s.call("HolidayExtension.20130906_buyxw"), "20130906_buyxw"), { r: 101, bn: [] });
  s.o.xingbi = 100;
  assert.deepEqual(s.get(await s.call("HolidayExtension.20130906_buyxw"), "20130906_buyxw"), { r: 1, bn: [{ type: 5, id: BEASTS[2].egg, num: 1 }] });
  assert.equal(s.o.xingbi, 100 - FOUR.price);
  assert.equal((await s.call("HolidayExtension.20130906_buyxw")).at(-1)![1].r, 6);
  assert.deepEqual(s.get(await s.call("HolidayExtension.20130906_FL2", { index: 0 }), "20130906_FL2"), { res: 900 });
  const fight = await s.call("PetExtension.54_22", { type: 99, handler: "20130906FourShou", id: 0 });
  assert.equal(s.get(fight, "54_22")?.res, false);
});
