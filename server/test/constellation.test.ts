import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { CONSTELLATION, installConstellation, LIHONGWANG, type ConstellationOwner } from "../src/game/sfs2013/constellation.ts";
import { makePet, speciesOf, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
};

function harness() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers } as unknown as World;
  const o: ConstellationOwner & { id: number; name: string } = { id: 1, name: "小奥拉", xingbi: 300, items: {} };
  o.pets = [makePet(tables, 7, 100, "d", 1)];
  let now = 1_000_000;
  const clock = { tick: (ms: number) => (now += ms) };
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => "2013-09-06", rng: () => 0.5, now: () => now });
  installConstellation(world, { load: async () => o, save: async () => {}, tables: async () => tables, today: () => "2013-09-06", now: () => now });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, session: { id: 1 }, player: { name: o.name, room: { name: "spacetimechallenge5" } }, reply: (b: Record<string, unknown>, c = key.split(".")[1]) => out.push([c, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const get = (out: Msg[], cmd: string) => out.find(([c]) => c === cmd)?.[1] as Record<string, any> | undefined;
  return { o, call, get, clock };
}

test("十二星座 and 厉轰王: the 亚比, skills and egg are in the tables", () => {
  for (const r of [...CONSTELLATION.races, LIHONGWANG.race, LIHONGWANG.egg]) assert.ok(speciesOf(tables, r), `亚比 ${r}`);
  for (const s of LIHONGWANG.skills) assert.ok(tables.pm.skills[String(s)], `skill ${s}`);
  assert.deepEqual([...LIHONGWANG.order].sort(), [...CONSTELLATION.races].sort());
});

test("十二星座绝版回归: 星光 come back a minute each, light the ten stars, one catch chance", async () => {
  const h = harness();
  let info = h.get(await h.call("HolidayExtension.130906Constellation_interactive"), "130906Constellation_interactive")!;
  assert.deepEqual(info, { time: 45 * 60, left: 45 });
  // No 星光 yet.
  assert.equal(h.get(await h.call("HolidayExtension.130906Constellation_light", { id: 3 }), "130906Constellation_light")!.res, false);
  h.clock.tick(4 * 60_000 + 30_000);
  info = h.get(await h.call("HolidayExtension.130906Constellation_interactive"), "130906Constellation_interactive")!;
  assert.deepEqual(info, { time: 41 * 60 - 30, left: 41 });
  // 6 more for 6 星币 (no more than the bar holds).
  const bought = h.get(await h.call("HolidayExtension.130906Constellation_buy", { num: 6 }), "130906Constellation_buy")!;
  assert.deepEqual(bought, { res: 1, realNum: 6, star: 6 });
  assert.equal(h.o.xingbi, 294);
  for (let i = 0; i < 10; i++) assert.equal(h.get(await h.call("HolidayExtension.130906Constellation_light", { id: 3 }), "130906Constellation_light")!.res, true);
  assert.equal(h.get(await h.call("HolidayExtension.130906Constellation_light", { id: 3 }), "130906Constellation_light")!.res, false, "ten at most");
  let panel = h.get(await h.call("HolidayExtension.130906Constellation_panelInfo"), "130906Constellation_panelInfo")!;
  assert.equal(panel.stars[3], 10);
  assert.equal(panel.gain, 0);
  // Not lit: refused.
  const no = await h.call("PetExtension.54_22", { type: 99, handler: "130906Constellation_f", index: 4 });
  assert.match(String(h.get(no, "2303")?.msg), /没点亮/);
  // 白羊座's 花羊羊, to catch; the chance spent as it begins.
  const start = await h.call("PetExtension.54_22", { type: 99, handler: "130906Constellation_f", index: 3 });
  assert.equal(h.get(start, "54_22")?.res, true);
  assert.ok(JSON.stringify(start).includes('"r":866'), "花羊羊");
  assert.equal(h.o.constellation!.stars![3], 0);
  // A 星座亚比 of the line owned (the third form in the 仓库): its bit.
  h.o.storage = [makePet(tables, 868, 50, "d", 9)];
  panel = h.get(await h.call("HolidayExtension.130906Constellation_panelInfo"), "130906Constellation_panelInfo")!;
  assert.equal(panel.gain, 1 << 3);
  // Its 服装 owned: lit for good.
  h.o.items!["0"] = Object.fromEntries(CONSTELLATION.clothes[0].map((c) => [String(c), 1]));
  panel = h.get(await h.call("HolidayExtension.130906Constellation_panelInfo"), "130906Constellation_panelInfo")!;
  assert.equal(panel.cloth, 1);
});

test("星座之王——厉轰王: the 祝福 by the 星座亚比 owned, its win's egg once, bought once", async () => {
  const h = harness();
  assert.deepEqual(h.get(await h.call("HolidayExtension.lhk-0"), "lhk-0"), { bt: false, buy: false, st: "0,0,0,0,0,0,0,0,0,0,0,0" });
  // 火力全开 asked without its three: none; the battle begins all the same.
  let start = await h.call("PetExtension.54_22", { type: 99, handler: "holiday.lhk", id: 0 });
  assert.ok(JSON.stringify(start).includes("10317"), "唯一");
  // Its three owned (花羊羊, 火火狮, 冰封小射手): the panel's first three.
  h.o.storage = [866, 581, 703].map((r, i) => makePet(tables, r, 30, "d", 10 + i));
  assert.equal(h.get(await h.call("HolidayExtension.lhk-0"), "lhk-0")!.st, "1,1,1,0,0,0,0,0,0,0,0,0");
  // Fought out with the 亚比 kept standing: the egg, once.
  let end: Record<string, any> | undefined;
  for (let n = 0; n < 300 && !end; n++) {
    const pet = h.o.pets![0];
    pet.hp = 99999;
    for (const s of pet.skills) s.pp = s.max;
    const sk = pet.skills.slice().sort((a, b) => (tables.pm.skills[String(b.id)]?.p ?? 0) - (tables.pm.skills[String(a.id)]?.p ?? 0))[0];
    end = h.get(await h.call("PocketMonsterExtension.1401", { skillId: sk.id }), "2403");
  }
  assert.equal(end?.isWin, true);
  assert.equal(h.o.items!["5"][String(LIHONGWANG.egg)], 1);
  start = await h.call("PetExtension.54_22", { type: 99, handler: "holiday.lhk", id: 0 });
  assert.match(String(h.get(start, "2303")?.msg), /已经战胜/);
  // 200 星币, once.
  assert.equal(h.get(await h.call("HolidayExtension.lhk-1"), "lhk-1")!.buyR, 1);
  assert.equal(h.o.xingbi, 100);
  assert.equal(h.o.items!["5"][String(LIHONGWANG.egg)], 2);
  assert.equal(h.get(await h.call("HolidayExtension.lhk-1"), "lhk-1")!.buyR, 0);
  assert.deepEqual(h.get(await h.call("HolidayExtension.lhk-0"), "lhk-0"), { bt: true, buy: true, st: "1,1,1,0,0,0,0,0,0,0,0,0" });
});

test("星座之王——厉轰王: 晕敌 with all twelve raises the 亚比's levels as it comes out", async () => {
  const h = harness();
  h.o.storage = CONSTELLATION.races.map((r, i) => makePet(tables, r, 10, "d", 20 + i));
  assert.equal(h.get(await h.call("HolidayExtension.lhk-0"), "lhk-0")!.st, "1,1,1,1,1,1,1,1,1,1,1,1");
  const start = await h.call("PetExtension.54_22", { type: 99, handler: "holiday.lhk", id: 4 });
  const words = start.filter(([c]) => c === "2421").map(([, b]) => String(b.desc)).join("\n");
  assert.match(words, /全属性提升了/);
});
