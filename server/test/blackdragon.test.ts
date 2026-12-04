import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { BLACK_DRAGON, installBlackDragon, type BlackDragonOwner } from "../src/game/sfs2013/blackdragon.ts";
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
  const o: BlackDragonOwner = { id: 10001, name: "小奥拉", xingbi: 300, items: {} } as BlackDragonOwner;
  const lead = makePet(tables, 3, 100, "d", 1);
  lead.hp = statsOf(lead, tables)[0];
  o.pets = [lead];
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => "2013-01-25", rng: () => 0.5, now: () => 0 });
  installBlackDragon(world, { load: async () => o, save: async () => {} });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, player: { name: o.name, room: { name: "whitenight3" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const last = async (cmd: string) => (await call(`HolidayExtension.BFJ150123_${cmd}`)).at(-1)![1] as Record<string, any>;
  const get = (out: Msg[], cmd: string) => out.find(([c]) => c === cmd)?.[1] as Record<string, any> | undefined;
  return { o, call, last, get };
}

test("黑炎龙: beaten, its egg (小黑龙) once; then no more fights", async () => {
  const s = setup();
  assert.deepEqual(await s.last("m"), { w: 0 });
  const start = await s.call("PetExtension.54_22", { type: 99, handler: "BFJ150123" });
  const foe = (s.get(start, "2303")?.pmmList as any[])[1].battleView.pmList[0].pmSView;
  assert.deepEqual([foe.r, foe.lv], [BLACK_DRAGON.race, BLACK_DRAGON.level]);
  let end: Record<string, any> | undefined;
  for (let n = 0; n < 30 && !end; n++) {
    const sk = s.o.pets![0].skills.find((k) => (tables.pm.skills[String(k.id)]?.p ?? 0) > 0)!;
    end = s.get(await s.call("PocketMonsterExtension.1401", { skillId: sk.id }), "2403");
  }
  assert.equal(end?.isWin, true);
  assert.equal(s.o.items!["5"]["1424"], 1);
  assert.deepEqual(await s.last("m"), { w: 1 });
  const again = await s.call("PetExtension.54_22", { type: 99, handler: "BFJ150123" });
  assert.equal(s.get(again, "54_22")?.res, false);
  assert.deepEqual(await s.last("w"), { r: 0, bn: [] });
});

test("黑炎龙: its egg for 198 星币", async () => {
  const s = setup();
  s.o.xingbi = 100;
  assert.deepEqual(await s.last("w"), { r: 101, bn: [] });
  s.o.xingbi = 300;
  assert.deepEqual(await s.last("w"), { r: 1, bn: [{ type: 5, id: 1424, num: 1 }] });
  assert.deepEqual([s.o.xingbi, s.o.items!["5"]["1424"], s.o.blackDragon], [102, 1, true]);
});
