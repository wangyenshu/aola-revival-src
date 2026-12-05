import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { makePet, speciesOf, statsOf, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";
import { WOW, installWayOfWarrior, wowKeys, type WayOfWarriorOwner } from "../src/game/sfs2013/wayofwarrior.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;
const pm = tables.pm as { species: Record<string, { s: number[] }> };
pm.species["6"] = { ...pm.species["6"], s: [999, 999, 999, 999, 999, 999] };

function setup() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers } as unknown as World;
  const o = { id: 10001, name: "小奥拉", items: {}, xingbi: 100, score: 0 } as unknown as WayOfWarriorOwner;
  const p = makePet(tables, 6, 100, "d", 1);
  p.hp = statsOf(p, tables)[0];
  o.pets = [p];
  const given: [number, number][] = [];
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => "2014-03-14", rng: () => 0.5, now: () => 0 });
  installWayOfWarrior(world, { load: async () => o, save: async () => {}, givePet: async (_w, race, level) => (given.push([race, level]), [["2201", { pm: { race } }]]) });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, player: { name: o.name, room: { name: "wayofwarrior0" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const get = (out: Msg[], cmd: string) => out.find(([c]) => c === cmd)?.[1] as Record<string, any> | undefined;
  const h = async (n: string, params: Record<string, unknown> = {}) => get(await call(`HolidayExtension.heroRoad0314-${n}`, params), `heroRoad0314-${n}`) as Record<string, any>;
  /** A 领主's battle, fought with the strongest blow. */
  const fight = async (id: number, t = 0) => {
    o.pets![0].hp = statsOf(o.pets![0], tables)[0];
    const start = await call("PetExtension.54_22", { type: 99, handler: "hld.roadofhero", ci: 0, id, t });
    if (get(start, "54_22")?.res === false) return { refused: get(start, "2303")?.msg as string, all: start };
    const all: Msg[] = [...start];
    for (let n = 0; n < 80 && !get(all, "2403"); n++) {
      const sk = o.pets![0].skills.reduce((a, k) => ((tables.pm.skills[String(k.id)]?.p ?? 0) > (tables.pm.skills[String(a.id)]?.p ?? 0) ? k : a));
      all.push(...(await call("PocketMonsterExtension.1401", { skillId: sk.id })));
      o.pets![0].hp = statsOf(o.pets![0], tables)[0];
      for (const k of o.pets![0].skills) k.pp = k.max;
    }
    return { refused: undefined as string | undefined, all };
  };
  return { o, h, fight, get, given };
}

test("勇者之路's tables: seven 领主 of known species, their eggs and 推荐BOSS克星", () => {
  assert.equal(WOW.lords.length, 7);
  assert.deepEqual(WOW.lords.map((l) => l.level), [20, 30, 40, 50, 60, 70, 80]);
  for (const l of WOW.lords) {
    assert.ok(speciesOf(tables, l.race), l.name);
    assert.ok(speciesOf(tables, l.egg), `${l.name}'s egg`);
    assert.equal((tables.pm.species as Record<string, { n: string }>)[String(l.race)].n, l.name);
  }
  for (const row of WOW.pets) for (const [race] of row) assert.ok(speciesOf(tables, race));
});

test("勇者之路: 领主 one after another, the 亚比蛋 of a first win, 勇者之匙, the 宝藏 and 勇者宝箱", async () => {
  const s = setup();
  assert.deepEqual(await s.h("0", { ci: 0 }), { keyc: 0, fBoss: false, cgn: false, nfl: false, cgh: false, hfl: false });
  assert.equal((await s.h("1", { ci: 0 })).cch, false);
  assert.equal((await s.fight(1)).refused, "先战胜前一个领主才能开启哦！");
  assert.equal((await s.fight(0, 1)).refused, "英雄模式即将开放，敬请期待！");
  // Not yet beaten: no 宝藏.
  assert.deepEqual(await s.h("4", { ci: 0, id: 0, type: 0 }), { bn: [] });
  const f = await s.fight(0);
  assert.equal(s.get(f.all, "2403")?.isWin, true);
  assert.deepEqual(s.get(f.all, "heroRoad0314-egg"), { bn: [{ type: 5, id: 37, num: 1 }] });
  assert.equal(s.o.items!["5"]["37"], 1);
  assert.deepEqual(await s.h("2", { ci: 0, id: 0 }), { cgn: true, nfl: false, cgh: false, hfl: false });
  assert.equal((await s.h("0", { ci: 0 })).keyc, 1);
  // Again: no egg.
  const again = await s.fight(0);
  assert.equal(s.get(again.all, "heroRoad0314-egg"), undefined);
  // The 宝藏, once: 经验 (the 经验分配器), 晶币 and the items.
  const box = await s.h("4", { ci: 0, id: 0, type: 0 });
  assert.equal(box.bn.length, 5);
  assert.equal(s.o.helloExp, 1000);
  assert.equal(s.o.score, 1000);
  assert.equal(s.o.items!["2"]["419"], 1);
  assert.deepEqual(await s.h("4", { ci: 0, id: 0, type: 0 }), { bn: [] });
  // The 勇者神殿 after six 勇者之匙; its 领主, then 勇者宝箱.
  s.o.wayOfWarrior!.beaten = [0, 1, 2, 3, 4];
  assert.equal((await s.fight(6)).refused, "先战胜前一个领主才能开启哦！");
  s.o.wayOfWarrior!.beaten.push(5);
  assert.deepEqual(wowKeys(s.o.wayOfWarrior!), { keyc: 6, fBoss: false });
  assert.deepEqual(await s.h("5", { ci: 0, type: 0 }), { bn: [] });
  const last = await s.fight(6);
  assert.equal(s.get(last.all, "2403")?.isWin, true);
  const ch = await s.h("0", { ci: 0 });
  assert.deepEqual([ch.keyc, ch.fBoss, ch.cgn, ch.nfl], [6, true, true, false]);
  const chest = await s.h("5", { ci: 0, type: 0 });
  assert.equal(chest.bn.length, 5);
  assert.equal(s.o.items!["2"]["162"], 288);
  assert.equal(s.o.items!["8"]["33"], 1);
  assert.equal((await s.h("0", { ci: 0 })).nfl, true);
  // The second chapter is not here.
  assert.equal((await s.h("0", { ci: 1 })).keyc, 0);
});

test("勇者之路's 推荐BOSS克星: bought for 星币 at its level", async () => {
  const s = setup();
  assert.deepEqual(await s.h("3", { ci: 0, id: 0, type: 1 }), { br: 1 });
  assert.deepEqual(s.given, [[77, 25]]);
  assert.equal(s.o.xingbi, 75);
  s.o.xingbi = 10;
  assert.deepEqual(await s.h("3", { ci: 0, id: 6, type: 0 }), { br: 0 });
  assert.equal(s.given.length, 1);
});
