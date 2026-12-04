import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { makePet, statsOf, type PetTables } from "../src/game/sfs2013/pets.ts";
import { GENIUS_IV, REBORN, SOUL, installRebornStar, rebornOf, zoneOf, type RebornOwner } from "../src/game/sfs2013/rebornstar.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

function setup() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers, online: () => undefined, player: () => undefined } as unknown as World;
  const o: RebornOwner = { id: 10001, name: "小奥拉", xingbi: 1000, items: {}, nextPetId: 5 } as RebornOwner;
  const lead = makePet(tables, 6, 100, "d", 1, "坦率");
  lead.iv = [62, 62, 62, 62, 62, 62];
  lead.hp = statsOf(lead, tables)[0];
  o.pets = [lead];
  const clock = { day: "2014-10-24" };
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => clock.day, rng: () => 0.5, now: () => 1_000_000 });
  installRebornStar(world, {
    load: async () => o, save: async () => {}, tables: async () => tables, today: () => clock.day,
    givePet: async (w, race, level, adjust) => {
      const p = makePet(tables, race, level, clock.day, (w.nextPetId = (w.nextPetId ?? 0) + 1));
      adjust?.(p);
      (w.pets ??= []).push(p);
      return [["2201", { pm: { id: p.id } }]];
    },
  });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, player: { name: o.name, room: { name: "apocalypse5" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const last = async (k: string, params: Record<string, unknown> = {}) => (await call(`HolidayExtension.${k}`, params)).at(-1)![1] as Record<string, any>;
  return { o, clock, call, last };
}

test("重生的星瞬: 星之魂 from the games and 星币, the 星瞬 taken at 100 and put back from the 仓库", async () => {
  const s = setup();
  const p = await s.last("Renascence_panel");
  assert.equal(p.suc, true);
  assert.deepEqual([p.o, p.i, p.t, p.b], [0, 0, REBORN.daily, REBORN.fights]);
  assert.equal(p.p.pmPView.r, REBORN.young);
  assert.equal(p.p.pmPView.lv, 10);
  assert.deepEqual(await s.last("Renascence_ge", { t: 99 }), { res: 1 });
  assert.equal(rebornOf(s.o).i, REBORN.gameMax, "a game's 星之魂 at most 30");
  for (let k = 1; k < REBORN.daily; k++) await s.call("HolidayExtension.Renascence_ge", { t: 1 });
  assert.deepEqual(await s.last("Renascence_ge", { t: 10 }), { res: 0 }, "five a day");
  assert.equal(rebornOf(s.o).i, 34);
  assert.deepEqual(await s.last("Renascence_take"), { suc: false }, "not yet 100");
  assert.deepEqual(await s.last("Renascence_buy", { num: 200 }), { r: 1 });
  assert.equal(rebornOf(s.o).i, 100);
  assert.equal(s.o.xingbi, 1000 - 66 * 4);
  const take = await s.call("HolidayExtension.Renascence_take");
  assert.deepEqual(take.at(-1)![1], { suc: true });
  const star = s.o.pets!.find((x) => x.race === REBORN.young)!;
  assert.equal(star.level, 10);
  assert.deepEqual((await s.last("Renascence_up1", { i: 0 })).r, 0, "not while it is out");
  assert.deepEqual(await s.last("Renascence_put"), { suc: false }, "from the 仓库 only");
  s.o.pets = s.o.pets!.filter((x) => x !== star);
  star.level = 12;
  s.o.storage = [star];
  assert.deepEqual(await s.last("Renascence_put"), { suc: true });
  assert.equal(rebornOf(s.o).level, 12);
  assert.equal(s.o.storage.length, 0);
});

test("重生的星瞬: 强化 with 瞬之魄 or 星币; the fight beside 白皇星焰 brings 瞬之魄 by its 评价", async () => {
  const s = setup();
  assert.equal(zoneOf(10, REBORN.zones[0]), 1);
  assert.equal(zoneOf(100, REBORN.zones[0]), 9);
  assert.deepEqual(await s.last("Renascence_up1", { i: 0 }), { r: 0 }, "no 瞬之魄");
  s.o.items!["2"] = { [String(SOUL)]: 30 };
  const up = await s.last("Renascence_up1", { i: 0 });
  assert.equal(up.r, 1);
  assert.equal(up.p.pmPView.lv, 20);
  assert.equal(s.o.items!["2"][String(SOUL)], 30 - REBORN.needs[0][1]);
  const g = await s.last("Renascence_up2", { i: 1 });
  assert.equal(g.r, 1);
  assert.equal(s.o.xingbi, 1000 - REBORN.needs[1][0]);
  assert.deepEqual(rebornOf(s.o).genius, 1);
  assert.deepEqual(g.p.pmPView.i0 ?? GENIUS_IV[1][0], GENIUS_IV[1][0]);
  for (let k = 0; k < 5; k++) await s.call("HolidayExtension.Renascence_up2", { i: 2 });
  assert.equal(rebornOf(s.o).ev.reduce((a, b) => a + b, 0), 510);
  assert.equal(Math.max(...rebornOf(s.o).ev), 255);
  assert.equal((await s.last("Renascence_up2", { i: 2 })).r, 0, "学习力 full");
  // At Lv40 it is 幻尊星瞬.
  rebornOf(s.o).level = 40;
  assert.equal((await s.last("Renascence_panel")).p.pmPView.r, 2215);
  // The fight: 白皇星焰 beside the player (a team's battle).
  const begin = await s.call("PetExtension.54_22", { type: 99, handler: "Renascence" });
  assert.equal(begin.find(([c]) => c === "54_22")![1].res, true);
  assert.equal(rebornOf(s.o).b, 1);
});
