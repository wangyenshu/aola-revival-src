import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles } from "../src/game/sfs2013/battle.ts";
import { CHILDSDAY, installChildsDay, type ChildsDayOwner } from "../src/game/sfs2013/childsday.ts";
import { makePet, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

function harness() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, handlers } as unknown as World;
  const o: ChildsDayOwner = { id: 10001, name: "小奥拉" } as ChildsDayOwner;
  o.pets = [makePet(tables, 9, 20, "d", 1)];
  const clock = { day: "2011-06-01" };
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => clock.day, rng: () => 0.99, now: () => 1 });
  installChildsDay(world, { load: async () => o, save: async () => {}, today: () => clock.day });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: [string, Record<string, any>][] = [];
    const ctx = { params, player: { name: o.name, room: { name: "hubblebubblestreet2" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const get = (out: [string, Record<string, any>][], cmd: string) => out.find(([c]) => c === cmd)?.[1];
  return { o, call, get, clock };
}

test("缤纷泡泡节: five hide games a day, 小飞象 Lv16 caught once a game; no 六一礼物", async () => {
  const h = harness();
  const H = "HolidayExtension.74_7_";
  assert.deepEqual(h.get(await h.call(`${H}11`), "74_7_11"), { res: 0 });
  assert.deepEqual(h.get(await h.call(`${H}13`), "74_7_13"), { res: false }, "its panel (childsres) is lost");
  // Not after a game: fought, not caught.
  const before = h.get(await h.call("PetExtension.54_2", { raceId: CHILDSDAY.pet.race, level: 16 }), "2303")!;
  assert.equal(before.ch, false);
  await h.call("PocketMonsterExtension.1404");
  await h.call(`${H}12`);
  const found = h.get(await h.call("PetExtension.54_2", { raceId: CHILDSDAY.pet.race, level: 16 }), "2303")!;
  assert.equal(found.ch, true, "catchable");
  await h.call("PocketMonsterExtension.1404");
  assert.equal(h.get(await h.call(`${H}11`), "74_7_11")!.res, 1);
  const again = h.get(await h.call("PetExtension.54_2", { raceId: CHILDSDAY.pet.race, level: 16 }), "2303")!;
  assert.equal(again.ch, false, "once a game");
  for (let i = 0; i < 6; i++) await h.call(`${H}12`);
  assert.equal(h.get(await h.call(`${H}11`), "74_7_11")!.res, CHILDSDAY.daily);
  h.clock.day = "2011-06-02";
  assert.equal(h.get(await h.call(`${H}11`), "74_7_11")!.res, 0);
});
