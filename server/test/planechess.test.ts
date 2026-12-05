import assert from "node:assert/strict";
import { test } from "node:test";
import {
  AIRPORT,
  AI_FILL_MS,
  MILK_ITEMS,
  TAKE_OFF,
  WIN_POS,
  aiPick,
  gridOf,
  installPlaneChess,
  moveChess,
  newBoard,
  type PlaneChessOwner,
} from "../src/game/sfs2013/planechess.ts";
import { fakeWorld } from "./fakeworld.ts";

/** A seeded generator (mulberry32), so a whole game plays the same each time. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

test("飞行棋's board as the page plays it: take-off, jumps, flights, kills, the home way", () => {
  const b = newBoard([0, 1, 2, 3]);
  const red = b.chess[0];
  assert.equal(moveChess(b, 0, 0, 4).action, "none", "a 5 or 6 to take off");
  assert.equal(moveChess(b, 0, 0, 5).action, "takeoff");
  assert.equal(red[0].pos, TAKE_OFF);
  // From the take-off square two on is the first own square (1): four on, to 5.
  assert.equal(moveChess(b, 0, 0, 2).jump, "jump");
  assert.equal(red[0].pos, 5);
  // The 13th flies to the 29th; the 17th to the 33rd.
  red[1].pos = 10;
  assert.equal(moveChess(b, 0, 1, 3).jump, "jumpfly");
  assert.equal(red[1].pos, 29);
  red[2].pos = 15;
  assert.equal(moveChess(b, 0, 2, 2).jump, "flyjump");
  assert.equal(red[2].pos, 33);
  // The flight kills the color across (2) on its home way's third square.
  const across = b.chess[2][0];
  across.pos = 52;
  red[3].pos = 11;
  assert.deepEqual(moveChess(b, 0, 3, 2).killed, [[2, 0]]);
  assert.equal(across.pos, AIRPORT);
  // Landing alone on another color's plane sends it home (color 1's 7th is the ring's 20th).
  const d = newBoard([0, 1]);
  d.chess[1][0].pos = 3;
  moveChess(d, 1, 0, 4); // 7: not its own square
  assert.equal(gridOf(1, d.chess[1][0].pos), 20);
  d.chess[0][0].pos = 18;
  const hit = moveChess(d, 0, 0, 2);
  assert.deepEqual(hit.killed, [[1, 0]]);
  assert.equal(d.chess[1][0].pos, AIRPORT);
  assert.deepEqual(d.grids[20], [[0, 0]]);
  // On two of one color: they and the lander go home.
  const e = newBoard([0, 1]);
  for (const i of [0, 1]) {
    e.chess[1][i].pos = 3;
    moveChess(e, 1, i, 4);
  }
  assert.equal(e.grids[20].length, 2);
  e.chess[0][0].pos = 18;
  const both = moveChess(e, 0, 0, 2);
  assert.equal(both.died, true);
  assert.deepEqual(both.killed, [[1, 0], [1, 1]]);
  assert.equal(e.chess[0][0].pos, AIRPORT);
  assert.equal(e.grids[20].length, 0);
  // The home way's end reached exactly; the rest walked back.
  const f = newBoard([0]);
  f.chess[0][0].pos = 52;
  moveChess(f, 0, 0, 5);
  assert.equal(f.chess[0][0].pos, 53);
  f.chess[0][1].pos = 50;
  assert.equal(moveChess(f, 0, 1, 5).arrived, true);
  assert.equal(f.chess[0][1].pos, WIN_POS);
  assert.equal(moveChess(f, 0, 1, 6).action, "none", "home: it moves no more");
  // An 酸奶 is picked up where the plane stops.
  const g = newBoard([0]);
  g.chess[0][0].pos = 20;
  g.milks.push([22, 1]);
  assert.equal(moveChess(g, 0, 0, 2).milk, 1);
  assert.equal(g.milks.length, 0);
  // The 电脑 takes a plane home rather than walking another.
  const h = newBoard([0, 2]);
  h.chess[0][0].pos = 51;
  h.chess[0][1].pos = 20;
  assert.equal(aiPick(h, 0, 4, () => 0), 0);
});

function setup(seed = 7) {
  const w = fakeWorld();
  const recs = new Map<string, PlaneChessOwner>();
  installPlaneChess(w.world, { find: async (n) => recs.get(n), save: async () => {}, rng: seeded(seed), later: w.later });
  const park = w.room("milkpark");
  const join = (name: string) => {
    recs.set(name, { name, items: {} });
    return w.login(name, park);
  };
  const pc = (who: ReturnType<typeof join>, cmd: string, params: Record<string, unknown> = {}) => w.call(who, `PlaneChessGameManager.${cmd}`, params);
  return { ...w, recs, park, join, pc };
}

/** The player's page: it rolls on its turn and moves the plane the 电脑 would, until the game is won. */
async function play(t: ReturnType<typeof setup>, who: ReturnType<ReturnType<typeof setup>["join"]>, seat: number, color: number) {
  // The board as this page sees it (a two-seat table: the other is the color across).
  const seen = newBoard([0, 1, 2, 3]);
  const other = (color + 2) % 4;
  let turn = -1;
  const log: { cmd: string; body: Record<string, any> }[] = [];
  let end: Record<string, any> | undefined;
  for (let n = 0; n < 5000; n++) {
    for (const m of t.take(who.p.name)) {
      log.push(m);
      if (end) continue;
      if (m.cmd === "onGameAllReady") turn = m.body.nextTurnPlayer;
      if (m.cmd === "plane_10" && m.body.nowPlayer === seat) await t.pc(who, "plane_2", { index: aiPick(seen, color, m.body.rollNum, () => 0) });
      if (m.cmd === "plane_11") {
        const parts = String(m.body.action).split(",");
        const c = m.body.nowPlayer === seat ? color : other;
        if (parts[0].startsWith("i")) {
          const i = Number(parts[0].slice(1));
          if (parts[1] === "t") seen.chess[c][i].pos = TAKE_OFF;
          else moveChess(seen, c, i, Number(parts[1].slice(1)));
        }
        for (const part of parts) if (part.startsWith("a")) for (const x of part.slice(1).split("|")) seen.milks.push(x.split("_").map(Number) as [number, number]);
        turn = m.body.nextTurnPlayer;
        if (parts.includes("w")) end = m.body;
      }
    }
    if (end) return { end, log };
    if (turn === seat) {
      turn = -1;
      await t.pc(who, "plane_1");
      continue;
    }
    await t.advance(500);
  }
  throw new Error("the game did not end");
}

test("飞行棋: a seat, the 电脑 in the free one when nobody comes, the board when everyone is ready", async () => {
  const t = setup();
  const a = t.join("奥拉A");
  await t.pc(a, "getGameTableList");
  const list = String(t.take("奥拉A", "onGameTableList")[0].body.tableList);
  assert.match(list, /<t n="plane22" s="0"><pl><p><\/p><p><\/p><\/pl><sl><\/sl><\/t>/);
  await t.pc(a, "joinGameTable", { table: "plane22", index: 0 });
  assert.deepEqual(t.take("奥拉A", "onGameTableUpdated")[0].body, { table: "plane22", user: "奥拉A", index: 0, action: "join" });
  const b = t.join("奥拉B");
  await t.pc(b, "joinGameTable", { table: "plane22", index: 0 });
  assert.deepEqual(t.take("奥拉B", "onJoinGameTable")[0].body, { result: "plane22", index: 0 }, "taken");
  await t.advance(AI_FILL_MS);
  assert.deepEqual(t.take("奥拉A", "onGameTableUpdated")[0].body, { table: "plane22", user: "#pc1", index: 1, action: "join", nick: "电脑1" });
  assert.equal(t.take("奥拉B", "onGameTableUpdated").length, 1, "the room sees the table fill");
  await t.pc(a, "plane_0");
  assert.equal(t.take("奥拉A", "plane_0").length, 1);
  await t.pc(a, "gameReady");
  assert.equal(t.take("奥拉A", "onGameAllReady")[0].body.playerInfos, "奥拉A|0,#pc1|2");
  // Leaving before the first move: the game is over, the table free.
  await t.pc(a, "exitGameTable");
  assert.deepEqual(t.take("奥拉B", "onGameOver")[0].body, { table: "plane22" });
  assert.equal(t.pending(), 0);
});

test("飞行棋: a whole game against the 电脑", async () => {
  for (const seed of [1, 2, 3]) {
    const t = setup(seed);
    const a = t.join("奥拉A");
    await t.pc(a, "joinGameTable", { table: "plane32", index: 1 });
    await t.advance(AI_FILL_MS);
    await t.pc(a, "plane_0");
    await t.pc(a, "gameReady");
    const { end, log } = await play(t, a, 1, 2);
    const fields = String(end.winMsg).split(",");
    assert.equal(fields.length, 10, "five fields a seat");
    assert.deepEqual([fields[0], fields[5]], ["#pc1", "奥拉A"]);
    assert.ok(["w", "n"].includes(fields[6]));
    await t.advance(10);
    assert.deepEqual(log.filter((m) => m.cmd === "onGameOver").map((m) => m.body), [{ table: "plane32" }]);
    // The 酸奶 the player's planes picked up, and one more if he won.
    const milk = Number(fields[8]) + (fields[6] === "w" ? 1 : 0);
    const items = t.recs.get("奥拉A")!.items!["2"] ?? {};
    assert.equal((items[MILK_ITEMS[0]] ?? 0) + (items[MILK_ITEMS[1]] ?? 0), milk);
    assert.equal(t.pending(), 0, "no timer left");
    await t.pc(a, "getGameTableList");
    assert.match(String(t.take("奥拉A", "onGameTableList")[0].body.tableList), /<t n="plane32" s="0"><pl><p><\/p><p><\/p><\/pl>/);
  }
});

test("飞行棋: two players; one leaves the game, the other wins it; the only player leaving ends it", async () => {
  const t = setup();
  const a = t.join("奥拉A");
  const b = t.join("奥拉B");
  await t.pc(a, "joinGameTable", { table: "plane22", index: 0 });
  await t.pc(b, "joinGameTable", { table: "plane22", index: 1 });
  await t.pc(a, "gameReady");
  assert.equal(t.take("奥拉A", "onGameAllReady").length, 0, "waits for both");
  await t.pc(b, "gameReady");
  assert.equal(t.take("奥拉A", "onGameAllReady")[0].body.playerInfos, "奥拉A|0,奥拉B|2");
  t.take();
  t.move(b, t.room("amusementpark"));
  const left = t.take("奥拉A", "plane_12")[0].body;
  assert.equal(left.leftUser, "奥拉B");
  assert.match(String(left.winMsg), /^奥拉A,w,\d+,0,0,奥拉B,l,/);
  assert.deepEqual(t.take("奥拉A", "onGameOver")[0].body, { table: "plane22" });
  // Alone with the 电脑: gone from the game, the table is free and no timer is left.
  await t.pc(a, "joinGameTable", { table: "plane04", index: 2 });
  await t.advance(AI_FILL_MS);
  await t.pc(a, "gameReady");
  assert.equal(t.take("奥拉A", "onGameAllReady")[0].body.playerInfos, "#pc1|0,#pc2|1,奥拉A|2,#pc3|3");
  await t.advance(20_000);
  t.quit(a);
  assert.equal(t.pending(), 0);
});
