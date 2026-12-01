import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { dicMarks, dicTop, markDic, type DicOwner } from "../src/game/sfs2013/petdic.ts";
import { makePet, speciesOf, statsOf, type PetOwner, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

test("黑化之魂 (10418) is a species of its own: 山脉之魂's numbers and skills, not to be caught", () => {
  const sp = speciesOf(tables, 10418)!;
  const base = speciesOf(tables, 418)!;
  assert.equal(tables.pm.species["10418"].n, "黑化之魂");
  assert.equal(tables.species["10418"].n, "黑化之魂");
  assert.deepEqual(tables.pm.species["10418"].s, tables.pm.species["418"].s);
  assert.deepEqual(sp.learn, base.learn);
  assert.deepEqual(tables.pm.species["10418"].c, ["NA", "NA"]);
  // A player's (the 工具箱): fights and grows as any other.
  const pet = makePet(tables, 10418, 60, "d", 1);
  assert.equal(pet.hp, statsOf(pet, tables)[0]);
  assert.ok(pet.skills.length > 0);
});

test("黑化之魂 in quest 1294's step 1302 (fightWithTaskPet 10418) is fought as itself; 30418 as 山脉之魂", async () => {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {} } as unknown as World;
  const o: PetOwner = { id: 10001, name: "小奥拉" } as PetOwner;
  o.pets = [makePet(tables, 3, 60, "d", 1)];
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => "2013-01-04", rng: () => 0.5, now: () => 1 });
  const call = async (key: string, params: Record<string, unknown>) => {
    const out: Msg[] = [];
    const ctx = { params, player: { name: o.name, room: { name: "giantcordillera6" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const foe = (out: Msg[]) => {
    const start = out.find(([c, b]) => c === "2303" && (b as { pmmList?: unknown[] }).pmmList)!;
    const side = (start[1] as { pmmList: { battleView: { pmList: { pmSView: { r: number; nm: string } }[] } }[] }).pmmList[1];
    return side.battleView.pmList[0].pmSView;
  };
  const dark = foe(await call("PetExtension.54_2", { raceId: 10418, level: -1 }));
  assert.deepEqual([dark.r, dark.nm], [10418, "黑化之魂"], "its own battle sprite (fightassets/pet10418)");
  await call("PocketMonsterExtension.1404", {});
  const soul = foe(await call("PetExtension.54_2", { raceId: 30418, level: -1 }));
  assert.deepEqual([soul.r, soul.nm], [418, "山脉之魂"]);
});

test("the 图鉴's marks reach 黑化之魂's number (the panel reads a mark at the 亚比's number)", () => {
  assert.equal(dicTop(tables), 10418);
  const o: DicOwner = { id: 1, name: "a", pets: [makePet(tables, 10418, 5, "d", 1)] } as DicOwner;
  const marks = dicMarks(o, tables);
  assert.equal(marks.length, 10 + 10418);
  assert.equal(marks.charAt(10 + 10417), "2", "owned");
  assert.equal(markDic(o, tables, 10418, 2), false, "owned already");
});
