import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { HT, installHeroTower, sealsFor, type HeroTowerOwner, type HeroTowerRow } from "../src/game/sfs2013/herotower.ts";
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
  let day = "2013-07-26";
  let now = 0;
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers } as unknown as World;
  const o: HeroTowerOwner = { id: 10001, name: "小奥拉", xingbi: 1000, items: {} } as HeroTowerOwner;
  const lead = makePet(tables, 3, 100, "d", 1);
  lead.hp = statsOf(lead, tables)[0];
  o.pets = [lead];
  let board: HeroTowerRow[] = [];
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => day, rng: () => 0.5, now: () => 0 });
  installHeroTower(world, {
    load: async () => o,
    save: async () => {},
    today: () => day,
    now: () => now,
    tables: async () => tables,
    rng: () => 0.5,
    givePet: async (x, race, level) => {
      x.pets!.push(makePet(tables, race, level, day, 99));
      return [];
    },
    board: { get: async () => board, update: async (f) => (board = f(board)) },
  });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, player: { name: o.name, room: { name: "fbfiretower" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const get = (out: Msg[], cmd: string) => out.find(([c]) => c === cmd)?.[1] as Record<string, any> | undefined;
  const h = async (cmd: string, params: Record<string, unknown> = {}) => get(await call(`HolidayExtension.${cmd}`, params), cmd)!;
  // skills: the fighting 亚比's own, when it is not the bag's first (a lent one).
  const fight = async (handler: string, skills = o.pets![0].skills.map((k) => k.id)) => {
    const start = await call("PetExtension.54_22", { type: 99, handler });
    if (get(start, "54_22")?.res === false) return { refused: get(start, "2303")?.msg as string };
    let end: Record<string, any> | undefined;
    for (let n = 0; n < 60 && !end; n++) {
      const sk = skills.find((k) => (tables.pm.skills[String(k)]?.p ?? 0) > 0)!;
      end = get(await call("PocketMonsterExtension.1401", { skillId: sk }), "2403");
    }
    return end!;
  };
  return { o, h, get, call, fight, board: () => board, tick: (ms: number) => (now += ms), next: () => (day = "2013-07-27") };
}

test("火焰漩涡: a floor won with the bag lent 100 levels higher, its 积分, 强化, the next floor; leaving gives 火之印", async () => {
  const s = setup();
  assert.deepEqual(await s.h("20130712_FT1"), { lefttimes: HT.tries, todayhighest: 0 });
  const join = await s.h("20130712_FT2");
  assert.equal(join.res, 1);
  assert.equal(join.raceid, HT.fire.pool[0]);
  assert.equal(join.racelevel, HT.fire.level(1));
  const end = await s.fight("130712firetower");
  assert.equal(end.isWin, true);
  // The bag itself is untouched: the battle had copies.
  assert.equal(s.o.pets![0].level, 100);
  const up = await s.h("20130712_FT4", { type: 0, category: 0 });
  assert.deepEqual(up, { res: 1, score: HT.fire.startScore + HT.fire.score(1) - HT.fire.upScore(200) });
  const next = await s.h("20130712_FT3");
  assert.equal(next.floor, 2);
  assert.equal(next.raceid, HT.fire.pool[1]);
  const leave = await s.h("20130712_FT6");
  assert.deepEqual(leave, { limit: false, total: sealsFor(1) });
  assert.equal(s.o.items!["2"]["817"], sealsFor(1));
  assert.equal((await s.h("20130712_FT1")).todayhighest, 1);
  assert.equal(s.board()[0].value, 1);
});

test("兰丁的试炼 opens at 火焰漩涡's 35th floor; 奖励兑换: 摇摇果 for 1 火之印, 萨特 once for 50", async () => {
  const s = setup();
  assert.equal((await s.h("20130712_FH1")).canfight, false);
  assert.match((await s.fight("130712firehero")).refused, /35层/);
  s.o.heroTower!.best = { fire: 35 };
  assert.equal((await s.h("20130712_FH1")).canfight, true);
  const end = await s.fight("130712firehero");
  assert.equal(end.isWin, true);
  assert.ok((s.o.heroTower!.hero?.fire ?? 0) >= 1);
  s.o.items!["2"] = { "817": 60 };
  assert.equal(s.get(await s.call("SynthesizeExtension.57_8", { id: 418, num: 3 }), "57_8")?.res, 1);
  assert.equal(s.o.items!["2"]["419"], 3);
  assert.equal(s.get(await s.call("SynthesizeExtension.57_10", { ids: "415" }), "57_10")?.lts, "415:1");
  assert.equal(s.get(await s.call("SynthesizeExtension.57_8", { id: 415, num: 1 }), "57_8")?.res, 1);
  assert.ok(s.o.pets!.some((p) => p.race === 1646));
  assert.equal(s.o.items!["2"]["817"], 7);
  assert.equal(s.get(await s.call("SynthesizeExtension.57_10", { ids: "415" }), "57_10")?.lts, "415:0");
});

test("冰晶巨塔: three of the tower's 亚比 chosen, the trainer's three beaten, one of them taken free", async (tc) => {
  // The tower draws both sides' 亚比 with Math.random: a fixed sequence here, so the battle is the
  // same every run (with some draws the trainer's three outlast the lent one's PP).
  let seed = 7;
  tc.mock.method(Math, "random", () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646);
  const s = setup();
  const join = await s.h("20130726_WAT2");
  assert.equal(join.res, 1);
  assert.equal(join.pms.length, HT.water.offer);
  assert.equal(join.npcpms.length, 3);
  assert.match(join.pms[0].ba, /^\d+(#\d+){5}$/);
  // Both sides come from one pool: the three chosen are races the trainer has not, so making
  // them strong for the test leaves the trainer's three as they are.
  const npcRaces = new Set(join.npcpms.map((p: { raceId: number }) => p.raceId));
  // The first of them leads, so one with a damaging skill.
  const hits = (p: { skill: string }) => p.skill.split("#").some((k) => (tables.pm.skills[k]?.p ?? 0) > 0);
  const mine = join.pms
    .filter((p: { raceId: number }) => !npcRaces.has(p.raceId))
    .sort((a: { skill: string }, b: { skill: string }) => Number(hits(b)) - Number(hits(a)))
    .slice(0, 3);
  assert.equal(mine.length, 3);
  const ids = mine.map((p: { id: number }) => p.id);
  assert.equal((await s.h("20130726_WAT3", { pets: ids })).res, 1);
  for (const p of mine) pm.species[String(p.raceId)] = { ...pm.species[String(p.raceId)], s: [999, 999, 999, 999, 999, 999] };
  const end = await s.fight("130726watertower", mine[0].skill.split("#").map(Number));
  assert.equal(end.isWin, true);
  const swap = await s.h("20130726_WAT5", { myid: ids[2], mypos: 2, type: 0, npcid: join.npcpms[0].id, npcpos: 0 });
  assert.deepEqual(swap, { res: 1, newid: join.npcpms[0].id });
  assert.equal((await s.h("20130726_WAT5", { myid: ids[1], mypos: 1, type: 0, npcid: join.npcpms[1].id, npcpos: 1 })).res, 0);
  const next = await s.h("20130726_WAT4");
  assert.equal(next.floor, 2);
  assert.ok(next.mypms.some((p: { id: number }) => p.id === join.npcpms[0].id));
  assert.deepEqual(await s.h("20130726_WAT7"), { limit: false, total: sealsFor(1), changes: 1 });
  assert.equal(s.o.items!["2"]["835"], sealsFor(1));
});

test("幻木迷宫: a 祝福 for 星币, the floor won, the doors open; all ten in time, the time's bonus", async () => {
  const s = setup();
  assert.equal((await s.h("20130719_WT2")).res, 1);
  assert.equal((await s.h("20130719_WT3")).res, 0);
  assert.equal((await s.h("20130719_WT4", { index: 3 })).res, 1);
  assert.equal(s.o.xingbi, 1000 - HT.wood.buffs[3]);
  assert.equal((await s.fight("130719woodtower")).isWin, true);
  for (let f = 2; f <= HT.wood.floors; f++) {
    s.tick(60_000);
    assert.equal((await s.h("20130719_WT3")).floor, f);
    if (f % 2) assert.equal((await s.fight("130719woodtower")).isWin, true);
    else assert.equal((await s.h("20130719_WT5")).res, 1);
  }
  const leave = await s.h("20130719_WT7");
  assert.equal(leave.total, HT.wood.floors + 30);
  assert.equal(leave.passtime, 540);
  assert.equal((await s.h("20130719_WH1")).canfight, true);
});
