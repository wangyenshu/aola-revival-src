import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { installZodiacPark, ownsSuit, ZODIAC_CLOTHES_ROWS, ZODIAC_PET_LEVEL, ZODIAC_PETS } from "../src/game/sfs2013/zodiacpark.ts";
import { makePet, speciesOf, type PetOwner, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
};
const materials = JSON.parse(readFileSync(new URL("materials.json", revival), "utf8")) as Record<string, Record<string, unknown>>;

test("生肖乐园: the twelve 生肖亚比 and every piece of their suits are in the tables", () => {
  for (const [race, z] of Object.entries(ZODIAC_PETS)) {
    assert.ok(speciesOf(tables, Number(race)), `亚比 ${race}`);
    for (const id of z.pieces) assert.ok(materials["0"][String(id)] ?? ZODIAC_CLOTHES_ROWS[String(id)], `clothes ${id} of ${z.suit}`);
  }
});

async function start(pieces: number[]) {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers } as unknown as World;
  const o: PetOwner & { id: number; name: string; items: Record<string, Record<string, number>> } = { id: 1, name: "小奥拉", items: { "0": {} } };
  for (const id of pieces) o.items["0"][String(id)] = 1;
  o.pets = [makePet(tables, 7, 50, "d", 1)];
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => "2013-01-20", rng: () => 0.5, now: () => 0 });
  installZodiacPark(world);
  const out: Msg[] = [];
  const ctx = { params: { raceId: 956, level: -1 }, session: { id: 1 }, player: { name: o.name, room: { name: "constellationpark" } }, reply: (b: Record<string, unknown>, c = "54_2") => out.push([c, b]) } as unknown as XtContext;
  await handlers.get("PetExtension.54_2")!(ctx, "PetExtension.54_2");
  return { o, begin: out.find(([c]) => c === "2303")?.[1] as Record<string, any> | undefined };
}

test("生肖乐园: caught only by one who owns the whole suit", async () => {
  const part = await start(ZODIAC_PETS[956].pieces.slice(0, 3));
  assert.equal(ownsSuit(part.o, 956), false);
  assert.equal(part.begin?.ch, false);
  const whole = await start(ZODIAC_PETS[956].pieces);
  assert.equal(ownsSuit(whole.o, 956), true);
  assert.equal(whole.begin?.ch, true);
  assert.ok(JSON.stringify(whole.begin).includes(`"lv":${ZODIAC_PET_LEVEL}`), JSON.stringify(whole.begin).slice(0, 300));
});
