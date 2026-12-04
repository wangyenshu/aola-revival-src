import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { installCreateWorld, CREATE_WORLD, type CreateWorldOwner } from "../src/game/sfs2013/createworld.ts";
import { makePet, speciesOf, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
};

function lcg(seed: number) {
  let x = seed;
  return () => ((x = (x * 1103515245 + 12345) % 2147483648) / 2147483648);
}

function harness() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers } as unknown as World;
  const o: CreateWorldOwner & { id: number; name: string } = { id: 1, name: "小奥拉", xingbi: 600, items: {} };
  o.pets = [makePet(tables, 7, 100, "d", 1)];
  let day = "2014-03-21";
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => day, rng: lcg(11), now: () => 0 });
  installCreateWorld(world, { load: async () => o, save: async () => {}, today: () => day });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, session: { id: 1 }, player: { name: o.name, room: { name: "jiabistar2" } }, reply: (b: Record<string, unknown>, c = key.split(".")[1]) => out.push([c, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const get = (out: Msg[], cmd: string) => out.find(([c]) => c === cmd)?.[1] as Record<string, any> | undefined;
  return { o, call, get, setDay: (d: string) => (day = d) };
}

test("创世星灵: the 亚比 and the battle rows' skills are in the tables", () => {
  const G = CREATE_WORLD;
  for (const f of [G.courage, G.wisdom, G.dream, G.light, G.wing, G.god, G.gabi]) {
    assert.ok(speciesOf(tables, f.race), `亚比 ${f.race}`);
    for (const s of f.skills) assert.ok(tables.pm.skills[String(s)], `skill ${s}`);
  }
  assert.ok(speciesOf(tables, G.egg));
});

test("创世星灵: 加比的考验 by three days' 签到, the others bought, 星灵's five battles a day, its egg", async () => {
  const h = harness();
  assert.deepEqual(h.get(await h.call("HolidayExtension.140321Original_panel"), "140321Original_panel"), { i: 0, d: 0, s: 0, a: [0, 0, 0, 0] });
  // 光与翼之力 is shut before 加比 and 创世.
  assert.match(String(h.get(await h.call("PetExtension.54_22", { type: 99, handler: "140321Original", i: 2 }), "2303")?.msg), /只有通过加比的考验和创世之战/);
  for (const d of ["2014-03-21", "2014-03-22", "2014-03-23"]) {
    h.setDay(d);
    assert.equal(h.get(await h.call("HolidayExtension.140321Original_sign"), "140321Original_sign")!.d, d.endsWith("21") ? 1 : d.endsWith("22") ? 2 : 3);
    assert.equal(h.get(await h.call("HolidayExtension.140321Original_sign"), "140321Original_sign")!.d, 0, "once a day");
  }
  assert.equal(h.o.createWorld!.i, 1);
  assert.equal(h.get(await h.call("HolidayExtension.140321Original_buy", { i: 1 }), "140321Original_buy")!.r, 1);
  assert.equal(h.o.xingbi, 600 - 99);
  assert.equal(h.o.createWorld!.i, 0b11);
  // 光与翼之力: 苍耀光圣, then 断空翼皇.
  const start = await h.call("PetExtension.54_22", { type: 99, handler: "140321Original", i: 2 });
  assert.ok(JSON.stringify(start).includes("21051"), "苍·镇世");
  assert.ok(JSON.stringify(await h.call("PocketMonsterExtension.1404", {})).includes("isEscape"));
  assert.equal(h.get(await h.call("HolidayExtension.140321Original_panel"), "140321Original_panel")!.a[2], 1);
  assert.equal(h.get(await h.call("HolidayExtension.140321Original_buy", { i: 2 }), "140321Original_buy")!.r, 1);
  assert.equal(h.o.createWorld!.i, 0b111);
  // 星灵: five a day; its win, the egg.
  for (let n = 0; n < 5; n++) {
    await h.call("PetExtension.54_22", { type: 99, handler: "140321Original", i: 3 });
    await h.call("PocketMonsterExtension.1404", {});
  }
  assert.equal(h.get(await h.call("HolidayExtension.140321Original_panel"), "140321Original_panel")!.a[3], 5);
  assert.match(String(h.get(await h.call("PetExtension.54_22", { type: 99, handler: "140321Original", i: 3 }), "2303")?.msg), /次数已经用完/);
  assert.equal(h.get(await h.call("HolidayExtension.140321Original_buy", { i: 3 }), "140321Original_buy")!.r, 1);
  assert.equal(h.o.items!["5"][String(CREATE_WORLD.egg)], 1);
  assert.equal(h.get(await h.call("HolidayExtension.140321Original_buy", { i: 3 }), "140321Original_buy")!.r, 0, "passed");
});
