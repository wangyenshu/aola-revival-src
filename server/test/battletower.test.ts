import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { BT, TOWER_LAYERS, TOWER_PETS, installBattleTower, maxLayer, towerBuild, type BattleTowerOwner } from "../src/game/sfs2013/battletower.ts";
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
  let day = "2013-08-16";
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers } as unknown as World;
  const o = { id: 10001, name: "小奥拉", score: 0, items: {} } as unknown as BattleTowerOwner;
  const lead = makePet(tables, 3, 100, "d", 1);
  lead.hp = statsOf(lead, tables)[0];
  o.pets = [lead];
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => day, rng: () => 0.5, now: () => 0 });
  installBattleTower(world, {
    load: async () => o,
    save: async () => {},
    today: () => day,
    tables: async () => tables,
    givePet: async (x, race, level) => {
      x.pets!.push(makePet(tables, race, level, day, 99));
      return [];
    },
  });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, player: { name: o.name, room: { name: "fbbraverytower" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const get = (out: Msg[], cmd: string) => out.find(([c]) => c === cmd)?.[1] as Record<string, any> | undefined;
  const h = async (cmd: string, params: Record<string, unknown> = {}) => get(await call(`HolidayExtension.${cmd}`, params), cmd) as Record<string, any>;
  const fight = async (index: number) => {
    o.pets![0].hp = statsOf(o.pets![0], tables)[0];
    const start = await call("PetExtension.54_22", { type: 99, handler: "holiday.WarriorTower", index });
    if (get(start, "54_22")?.res === false) return { refused: get(start, "2303")?.msg as string };
    let end: Record<string, any> | undefined;
    for (let n = 0; n < 80 && !end; n++) {
      const sk = o.pets![0].skills.find((k) => (tables.pm.skills[String(k.id)]?.p ?? 0) > 0)!;
      end = get(await call("PocketMonsterExtension.1401", { skillId: sk.id }), "2403");
    }
    return end!;
  };
  /** A layer passed: as many of its 亚比 beaten as it asks. */
  const pass = async (tp: number, layer: number) => {
    for (let i = 0; i < TOWER_LAYERS[tp][layer - 1][1]; i++) assert.equal((await fight(i)).isWin, true);
  };
  return { o, h, call, fight, pass, next: () => (day = "2013-08-17") };
}

test("the towers' tables: 勇士之塔 10 layers, 英雄之塔 20, every 亚比 a known species", () => {
  assert.equal(maxLayer(0), 10);
  assert.equal(maxLayer(1), 20);
  for (const [form, level] of Object.values(TOWER_PETS)) {
    assert.ok(tables.species[String(form % 10000)], String(form));
    assert.ok(level >= 10 && level <= 100);
  }
  for (const layers of TOWER_LAYERS) for (const [ids, cond] of layers) assert.ok(cond >= 1 && cond <= ids.length);
});

test("勇士之塔: in at layer 1, its 亚比 beaten, the door to the next; 继续 from the layer after the best", async () => {
  const s = setup();
  assert.deepEqual(await s.h("warriorT-1", { tp: 0 }), { mf: 0, cf: 0, fg: false, ps: false });
  // A layer not reached yet: in at the first.
  assert.deepEqual(await s.h("warriorT-3", { tp: 0, fr: 4 }), { cf: 1, gt: false, mf: 0 });
  // Not passed: no next layer.
  assert.equal(await s.h("warriorT-4"), undefined);
  assert.equal((await s.fight(0)).isWin, true);
  assert.match((await s.fight(0)).refused, /打败|通过/);
  assert.equal(s.o.battleTower!.top![0], 1);
  // Counted (莫奈的强者之路's 勇士之塔 第5层).
  assert.equal((s.o as { tally?: Record<string, number> }).tally?.["btower:0:1"], 1);
  assert.deepEqual(await s.h("warriorT-4"), { cf: 2, gt: false, mf: 1 });
  await s.pass(0, 2);
  assert.deepEqual(await s.h("warriorT-4"), { cf: 3, gt: false, mf: 2 });
  assert.equal((await s.h("warriorT-1", { tp: 0 })).cf, 3);
  // Leaving and 继续: the layer after the best passed.
  assert.deepEqual(await s.h("warriorT-2", { tp: 0 }), { cf: 3, gt: false, mf: 2 });
});

test("a bonus layer's gift once a day: 经验 for the 经验分配器 and 晶币", async () => {
  const s = setup();
  s.o.battleTower = { top: [2, 0] };
  await s.h("warriorT-2", { tp: 0 });
  assert.deepEqual(await s.h("warriorT-5"), { bn: [] });
  await s.pass(0, 3);
  const exp = BT.giftExp[0] * 3;
  const coins = BT.giftCoins[0] * 3;
  assert.deepEqual(await s.h("warriorT-5"), { bn: [{ type: 101, id: 0, num: exp }, { type: 100, id: 0, num: coins }] });
  assert.equal(s.o.helloExp, exp);
  assert.equal(s.o.score, coins);
  assert.deepEqual(await s.h("warriorT-5"), { bn: [] });
  // At layer 3 again today: the gift taken (gt); tomorrow it is there again.
  assert.equal((await s.h("warriorT-3", { tp: 0, fr: 1 })).gt, false);
  s.o.battleTower!.top![0] = 2;
  assert.equal((await s.h("warriorT-2", { tp: 0 })).gt, true);
  s.next();
  assert.equal((await s.h("warriorT-2", { tp: 0 })).gt, false);
});

test("the last layer passes the tower: Lv60 魔剑守卫 once; 英雄之塔 opens (ps) and starts at its reached layers", async () => {
  const s = setup();
  s.o.battleTower = { top: [9, 0] };
  assert.deepEqual(await s.h("warriorT-6", { tp: 0 }), {});
  assert.equal(s.o.pets!.length, 1);
  assert.equal((await s.h("warriorT-2", { tp: 0 })).cf, 10);
  await s.pass(0, 10);
  assert.deepEqual(await s.h("warriorT-1", { tp: 0 }), { mf: 10, cf: 10, fg: false, ps: true });
  // No layer after the last.
  assert.equal(await s.h("warriorT-4"), undefined);
  await s.h("warriorT-6", { tp: 0 });
  assert.equal(s.o.pets![1].race, BT.pets[0]);
  assert.equal(s.o.pets![1].level, 60);
  await s.h("warriorT-6", { tp: 0 });
  assert.equal(s.o.pets!.length, 2);
  assert.equal((await s.h("warriorT-1", { tp: 0 })).fg, true);
  assert.equal((await s.h("warriorT-1", { tp: 1 })).ps, true);
  s.o.battleTower!.top![1] = 9;
  assert.equal((await s.h("warriorT-3", { tp: 1, fr: 9 })).cf, 9);
  assert.equal((await s.h("warriorT-3", { tp: 1, fr: 13 })).cf, 1);
});

test("英雄之塔's lessons: 天赋 rising along a layer's 亚比, 学习力 in the stat its words name", () => {
  assert.deepEqual(towerBuild(0, 5, 0), {});
  assert.deepEqual(towerBuild(1, 11, 0).iv, [15, 15, 15, 15, 15, 15]);
  assert.deepEqual(towerBuild(1, 11, 4).iv, [62, 62, 62, 62, 62, 62]);
  assert.deepEqual(towerBuild(1, 12, 1).ev, [85, 85, 85, 85, 85, 85]);
  assert.deepEqual(towerBuild(1, 15, 0).ev, [0, 0, 0, 0, 0, 255]);
  assert.deepEqual(towerBuild(1, 20, 0).iv, [62, 62, 62, 62, 62, 62]);
  assert.deepEqual(towerBuild(1, 1, 0), {});
});
