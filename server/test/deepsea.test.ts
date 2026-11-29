import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { BBXH, bbxhPoints, BJ, installDeepSea, NM, type DeepSeaOwner, type NumberMazeRow } from "../src/game/sfs2013/deepsea.ts";
import { makePet, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

function setup(name = "小奥拉", rows: NumberMazeRow[] = []) {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world) } as unknown as World;
  const o: DeepSeaOwner = { id: 10001, name, items: {}, score: 0, xingbi: 10 } as DeepSeaOwner;
  o.pets = [makePet(tables, 3, 10, "d", 1)];
  const clock = { day: "2014-06-06", now: 1_000_000 };
  const board = { rows };
  installDeepSea(world, {
    load: async () => o,
    save: async () => {},
    today: () => clock.day,
    now: () => clock.now,
    tables: async () => tables,
    board: { get: async () => board.rows, update: async (f) => (board.rows = f(board.rows)) },
  });
  const call = async (cmd: string, params: Record<string, unknown> = {}) => {
    const out: [string, Record<string, any>][] = [];
    const ctx = { params, player: { name: o.name }, session: {}, reply: (b: Record<string, unknown>, c = cmd) => out.push([c, b]) } as unknown as XtContext;
    await handlers.get(`HolidayExtension.${cmd}`)!(ctx, cmd);
    return out;
  };
  const last = async (cmd: string, params: Record<string, unknown> = {}) => (await call(cmd, params)).at(-1)?.[1];
  return { o, clock, board, call, last };
}

test("小黑快跳: 25 彩贝 a game, 100 a day; 10, 30, 60 and 100 bring the panel's prizes", async () => {
  const s = setup();
  assert.deepEqual(await s.last("140606BJ_panel"), { t: BJ.games, s: 0 });
  // An end without a game begun counts nothing.
  assert.deepEqual(await s.last("140606BJ_end", { n: 25 }), { bn: [] });
  await s.call("140606BJ_start");
  assert.deepEqual(await s.last("140606BJ_end", { n: 99 }), {
    bn: [
      { type: 100, id: -1, num: BJ.coins },
    ],
  }, "25 at most: past 10");
  assert.equal(s.o.score, BJ.coins);
  await s.call("140606BJ_start");
  const second = (await s.last("140606BJ_end", { n: 25 }))!.bn;
  assert.deepEqual(second, [{ type: 101, id: -1, num: BJ.exp }], "past 30");
  await s.call("140606BJ_start");
  assert.deepEqual((await s.last("140606BJ_end", { n: 25 }))!.bn, [{ type: 1, id: BJ.figure, num: 1 }], "past 60");
  assert.equal(s.o.items!["1"][String(BJ.figure)], 1);
  // The rest bought: 25 星币 for 25 彩贝 (10 星币 is too few), then the egg.
  assert.deepEqual(await s.last("140606BJ_buyT", { n: 25 }), { r: 101, bn: [] });
  s.o.xingbi = 30;
  assert.deepEqual(await s.last("140606BJ_buyT", { n: 25 }), { r: 1, bn: [{ type: 5, id: BJ.egg, num: 1 }] });
  assert.equal(s.o.xingbi, 5);
  assert.equal(s.o.items!["5"][String(BJ.egg)], 1);
  assert.deepEqual(await s.last("140606BJ_panel"), { t: BJ.games - 3, s: 100 });
  // 100 a day: no game begins, nothing more.
  await s.call("140606BJ_start");
  assert.deepEqual(await s.last("140606BJ_end", { n: 5 }), { bn: [] });
  s.clock.day = "2014-06-07";
  assert.deepEqual(await s.last("140606BJ_panel"), { t: BJ.games, s: 0 });
});

test("球球小黑奇妙冒险: 5, 10 or 15 球球能量 a game; 30 bring the first prize, then the day's", async () => {
  assert.deepEqual([0, 5, 6, 10, 11, 20].map(bbxhPoints), [5, 5, 10, 10, 15, 15]);
  const s = setup();
  assert.deepEqual(await s.last("140613BBB_panel"), { lt: BBXH.games, f: false, p: 0 });
  assert.deepEqual(await s.last("140613BBB_submit", { n: 12 }), { bn: [] });
  const first = (await s.last("140613BBB_submit", { n: 15 }))!.bn;
  assert.deepEqual(first.map((b: { type: number; id: number }) => `${b.type}_${b.id}`), [`2_${BBXH.stone}`, `1_${BBXH.figure}`, "2_61", "101_-1", "100_-1"]);
  assert.deepEqual(await s.last("140613BBB_panel"), { lt: BBXH.games - 2, f: true, p: 30 });
  // The day is done.
  assert.deepEqual(await s.last("140613BBB_submit", { n: 15 }), { bn: [] });
  s.clock.day = "2014-06-14";
  await s.call("140613BBB_submit", { n: 1 });
  const next = (await s.last("140613BBB_submit", { n: 20 }))!.bn;
  assert.deepEqual(next, [], "5 + 15 is 20");
  const then = (await s.last("140613BBB_submit", { n: 20 }))!.bn;
  assert.deepEqual(then.map((b: { type: number; id: number }) => `${b.type}_${b.id}`), [`4_${BBXH.card}`, "2_104", "2_61", "101_-1", "100_-1"]);
  assert.equal(s.o.items!["4"][String(BBXH.card)], 1);
  assert.equal(s.o.items!["2"]["61"], 4);
});

test("骇客小黑数字迷阵: 限时 games bring 经验 for the greatest number (to 800万 a day), then a wait 1 星币 ends", async () => {
  const s = setup();
  const p0 = await s.last("140620HackerBlack_panel");
  assert.deepEqual(p0, { lt: NM.games, rank: -1, ri: [], cd: 0 });
  // Not a number the game makes, or no game begun: nothing.
  assert.deepEqual(await s.last("140620HackerBlack_submitn", { step: 100, s: 512 }), { bn: [] });
  await s.call("140620HackerBlack_startn");
  assert.deepEqual(await s.last("140620HackerBlack_submitn", { step: 100, s: 500 }), { bn: [] });
  await s.call("140620HackerBlack_startn");
  const pet = s.o.pets![0];
  const lv = pet.level;
  assert.deepEqual(await s.last("140620HackerBlack_submitn", { step: 100, s: 256 }), { bn: [{ type: 101, id: -1, num: 256 * NM.expPer }] });
  assert.ok(pet.level > lv);
  const p1 = await s.last("140620HackerBlack_panel");
  assert.equal(p1!.lt, NM.games - 2);
  assert.equal(p1!.cd, NM.waitSec);
  assert.deepEqual(await s.last("140620HackerBlack_cdStartn"), { r: 1 });
  assert.equal(s.o.xingbi, 9);
  assert.equal((await s.last("140620HackerBlack_panel"))!.cd, 0);
  // The day's 经验 runs out.
  s.o.deepSea!.nmExp = NM.dailyExp - 1000;
  await s.call("140620HackerBlack_startn");
  assert.deepEqual(await s.last("140620HackerBlack_submitn", { step: 100, s: 2048 }), { bn: [{ type: 101, id: -1, num: 1000 }] });
  s.o.deepSea!.nmGames = 0;
  assert.deepEqual(await s.last("140620HackerBlack_cdStartn"), { r: -1 });
});

test("骇客小黑数字迷阵: 2048模式's list, the best time of each, the quickest first", async () => {
  const s = setup("小奥拉", [{ dd: "甲", nn: "甲", s: 300 }, { dd: "乙", nn: "乙", s: 500 }]);
  await s.call("140620HackerBlack_starte");
  await s.call("140620HackerBlack_submite", { step: 100, t: 400 });
  assert.equal(s.board.rows.length, 2, "too few steps to have made 2048");
  await s.call("140620HackerBlack_starte");
  await s.call("140620HackerBlack_submite", { step: 900, t: 400 });
  const p = await s.last("140620HackerBlack_panel");
  assert.equal(p!.rank, 2);
  assert.deepEqual(p!.ri, [
    { r: 1, dd: "甲", nn: "甲", s: 300 },
    { r: 2, dd: "小奥拉", nn: "小奥拉", s: 400 },
    { r: 3, dd: "乙", nn: "乙", s: 500 },
  ]);
  // A slower time keeps the best.
  await s.call("140620HackerBlack_starte");
  await s.call("140620HackerBlack_submite", { step: 900, t: 450 });
  assert.equal(s.board.rows.find((r) => r.dd === "小奥拉")!.s, 400);
  await s.call("140620HackerBlack_starte");
  await s.call("140620HackerBlack_submite", { step: 900, t: 200 });
  assert.equal((await s.last("140620HackerBlack_panel"))!.rank, 1);
});
