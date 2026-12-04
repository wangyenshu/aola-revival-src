import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { FX, boxOf, installFightXSpace, levelOf, powerOf, type XSpaceOwner, type XSpaceRow } from "../src/game/sfs2013/fightxspace.ts";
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
  let day = "2014-04-04";
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers } as unknown as World;
  const o = { id: 10001, name: "小奥拉", score: 0, xingbi: 100, items: {} } as unknown as XSpaceOwner;
  const lead = makePet(tables, 3, 100, "d", 1);
  lead.hp = statsOf(lead, tables)[0];
  o.pets = [lead];
  let top: XSpaceRow[] = [];
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => day, rng: () => 0.5, now: () => 0 });
  installFightXSpace(world, {
    load: async () => o,
    save: async () => {},
    today: () => day,
    tables: async () => tables,
    rng: () => 0.1,
    top: { get: async () => top, update: async (f) => (top = f(top)) },
  });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, player: { name: o.name, room: { name: "fbfightxspace" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const get = (out: Msg[], cmd: string) => out.find(([c]) => c === cmd)?.[1] as Record<string, any>;
  const h = async (cmd: string, params: Record<string, unknown> = {}) => get(await call(`HolidayExtension.140404XSpace_${cmd}`, params), `140404XSpace_${cmd}`);
  /** A floor's door fought and won: the battle's end and the _win sent with it. */
  const fight = async (door: number): Promise<{ refused?: string; end?: Record<string, any>; win: Record<string, any> }> => {
    o.pets![0].hp = statsOf(o.pets![0], tables)[0];
    const start = await call("PetExtension.54_22", { type: 99, handler: "140404XSpace", i: door });
    if (get(start, "54_22")?.res === false) return { refused: get(start, "2303")?.msg as string, win: {} };
    let all: Msg[] = [];
    for (let n = 0; n < 80 && !all.some(([c]) => c === "2403"); n++) {
      const sk = o.pets![0].skills.find((k) => (tables.pm.skills[String(k.id)]?.p ?? 0) > 0)!;
      all = await call("PocketMonsterExtension.1401", { skillId: sk.id });
    }
    return { end: get(all, "2403"), win: get(all, "140404XSpace_win") };
  };
  return { o, h, fight, top: () => top, next: () => (day = "2014-04-05") };
}

test("大战星空间's tables: 30 floors' 亚比 known; boxes by 星能; levels and 星能 by door", () => {
  assert.equal(FX.pets.length, FX.floors);
  for (const r of FX.pets) assert.ok(tables.species[String(r)], String(r));
  assert.deepEqual([0, 14, 15, 29, 30, 39, 40, 99].map(boxOf), [0, 0, 1, 1, 2, 2, 3, 3]);
  assert.equal(levelOf(1, 0), 32);
  assert.equal(levelOf(30, 2), 100);
  assert.equal(powerOf(2, 1), 8);
  assert.equal(powerOf(0, 9), 2);
});

test("a run: tries a day, a floor won and its 星能, the next floor through the door, 继续", async () => {
  const s = setup();
  assert.deepEqual(await s.h("panel"), { cur: 0, t: FX.tries });
  assert.deepEqual(await s.h("go"), { cur: 0, star: 0, add: [0, 0, 0] });
  assert.deepEqual(await s.h("start"), { cur: 1, star: 0, add: [0, 0, 0] });
  assert.equal((await s.h("panel")).t, FX.tries - 1);
  const won = await s.fight(2);
  assert.equal(won.end!.isWin, true);
  assert.equal(won.win.cur, 1);
  assert.equal(won.win.now, powerOf(2, 1));
  assert.equal(s.o.xspace!.run!.star, won.win.now);
  // The floor won: 继续 starts at the next.
  assert.equal((await s.h("panel")).cur, 2);
  assert.deepEqual(await s.h("go"), { cur: 2, star: won.win.now, add: [0, 0, 0] });
  for (let i = 0; i < FX.tries - 1; i++) await s.h("start");
  assert.equal((await s.h("start")).cur, 0);
  s.next();
  assert.equal((await s.h("panel")).t, FX.tries);
});

test("强化 every third floor won: for 星能 or 星币, once; its points on the bag's 亚比 in the battles", async () => {
  const s = setup();
  await s.h("start");
  assert.deepEqual(await s.h("rand"), { add: [0, 3, 6] });
  await s.fight(0);
  assert.deepEqual(await s.h("up", { t: 0, i: 0 }), { r: 0 });
  await s.fight(0);
  await s.fight(2);
  const star = s.o.xspace!.run!.star;
  assert.ok(star >= FX.upPower[0]);
  assert.deepEqual(await s.h("up", { t: 0, i: 0 }), { r: 1 });
  assert.equal(s.o.xspace!.run!.star, star - FX.upPower[0]);
  assert.deepEqual(s.o.xspace!.run!.add, [FX.upValues[0][0], 0, 0]);
  assert.deepEqual(await s.h("up", { t: 2, i: 6 }), { r: 0 });
  // The next third floor: the 指定强化 for 星币.
  for (let f = 4; f <= 6; f++) await s.fight(1);
  assert.deepEqual(await s.h("up", { t: 1, i: 8 }), { r: 1 });
  assert.equal(s.o.xingbi, 100 - FX.upAppoint[2]);
  assert.deepEqual(s.o.xspace!.run!.add, [FX.upValues[0][0], 0, FX.upValues[2][2]]);
});

test("every fifth floor: the box by its five floors' 星能, again only when the day's record is beaten; the 排行榜", async () => {
  const s = setup();
  await s.h("start");
  let last: Record<string, any> = {};
  for (let f = 1; f <= 5; f++) last = (await s.fight(2)).win;
  const sum = 5 * powerOf(2, 1);
  const [coins, exp] = FX.boxes[boxOf(sum)][0];
  assert.deepEqual(last, { now: powerOf(2, 1), cur: 5, sum, rec: 0, bn: [{ type: 100, id: 0, num: coins }, { type: 101, id: 0, num: exp }] });
  assert.equal(s.o.score, coins);
  assert.equal(s.o.helloExp, exp);
  assert.deepEqual(s.top().map((x) => [x.dd, x.f, x.s]), [["小奥拉", 5, sum]]);
  assert.equal((await s.h("top")).r, 1);
  // Again today with less: no box.
  await s.h("start");
  for (let f = 1; f <= 5; f++) last = (await s.fight(0)).win;
  assert.equal(last.rec, sum);
  assert.deepEqual(last.bn, []);
  assert.equal(s.o.score, coins);
});
