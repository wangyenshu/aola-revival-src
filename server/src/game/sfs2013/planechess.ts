// QQ星酸牛奶飞行棋 (星光游乐场's QQ星酸牛奶乐园, April–July 2011) for the 2013 server: the room scene/milkpark (its 12
// seats, the planes plane04, plane14 (four seats each), plane22 and plane32 (two): "plane<table><players><seat>"),
// multiplayergame/multiplayergameservice (MultiplayerGameService: the tables, its waiting frame) and game/planechess
// (May 2012: the board, PlaneChess). PlaneChessGameManager (MultiplayerGameClient):
//   getGameTableList {} -> onGameTableList {tableList}   "<tables><t n s><pl><p>name</p>…</pl><sl/></t>…</tables>",
//                                                       s 0 waiting, 1 full, 2 playing
//   joinGameTable {table, index}     everyone in the room: onGameTableUpdated {table, user, index, action: "join"}
//                                    (a seat taken: onJoinGameTable {result: table, index} to the asker)
//   exitGameTable {}                 onGameTableUpdated {…, action: "exit"}
//   gameReady {}                     the board is up (after plane_0); all ready: onGameAllReady {table, playerInfos:
//                                    "name|color,…" in seat order, nextTurnPlayer}
//   gameTalk {msg}, gameTimeOut {}   onGameTalk {table, msg, sender}; nothing
//   plane_0 {} -> plane_0 {}         the board loaded (the client then sends gameReady)
//   plane_1 {}                       a roll: plane_10 {nowPlayer, rollNum} to the table
//   plane_2 {index}                  the plane moved (-1: none can): plane_11 {nowPlayer, nextTurnPlayer, action,
//                                    winMsg}; action "i<plane>,t" (takes off), "i<plane>,m<dice>" (moves), then ",w" (the
//                                    player's fourth plane home: won), ",a<grid>_<type>|…" (酸奶 put on those squares)
//   plane_13 {index, msg}            plane_13 {index, msg} to the table
//   (plane_12 {leftUser, nextTurnPlayer[, winMsg]} to the table when a player leaves the game)
// winMsg: five fields a seat, "name,w|l|n,score,酸奶,0" (w the winner, l left); EndPanel shows the scores, and
// GiftPanel "恭喜你获得了N瓶QQ星酸奶": the 酸奶 one's planes picked up, one more for the winner (QQ星米奇酸牛奶 354 for
// a 米奇 bottle, Milk0; QQ星米妮酸牛奶 355 for a 米妮 one, Milk1).
//
// The board's rules are the client's (Chessman, ChessboardItem, ChessmanManager), which plays every move itself from
// the action: a 5 or 6 takes a plane off; a square of one's own color jumps four on (but the 49th); the 13th flies to
// the 29th by the 17th, the 17th to the 33rd by the 29th, and the flight kills the planes of the color across on its
// home way's third square (52); landing alone on another color's plane sends it home, on two or more of one color sends
// them and the lander home; the home way's end (55) is reached exactly, the rest walked back.
//
// The 2011 server is lost (RECONSTRUCTED): a 6 rolls again; the first player drawn; the 酸奶's squares and when they
// come (MILK_ON_BOARD, after every MILK_EVERY moves); the score; and the 电脑 players: a table with someone waiting
// has its free seats taken by them after AI_FILL_MS (the revival has few players), each choosing its plane by a simple
// reckoning (aiPick). The confirm, help, prize and 排行榜 panels of the room (game/planechesspanel of its first
// weeks) are lost: the room's seats go straight to the table, 玩法 and 排行榜 say 这个功能还在修复中.

import type { Session } from "../../core/emulator.ts";
import { sceneOfRoom, type Room, type World, type XtContext } from "./server.ts";

const EXT = "PlaneChessGameManager";
export const MILK_PARK = "milkpark";
/** The room's tables: name, seats. */
export const PLANE_TABLES: [string, number][] = [
  ["plane04", 4],
  ["plane14", 4],
  ["plane22", 2],
  ["plane32", 2],
];
export const AIRPORT = -2;
export const TAKE_OFF = -1;
export const MAX_OUTSIDE = 49;
export const WIN_POS = 55;
export const FLY_KILL_POS = 52;
export const OTHER_SIDE = [2, 3, 0, 1];
/** PlaneChess.colorConfig: the colors of a two-seat table's seats. */
export const TWO_COLORS = [0, 2];
export const AI_NAMES = ["#pc1", "#pc2", "#pc3"];
export const AI_NICK = (name: string) => `电脑${name.slice(3)}`;
export const AI_FILL_MS = 6_000;
export const READY_MS = 60_000;
/** A player whose page neither rolls nor moves this long is taken off (the page does both itself after 10 s). */
export const WATCH_MS = 45_000;
export const MILK_ON_BOARD = 3;
export const MILK_EVERY = 4;
/** QQ星米奇酸牛奶, QQ星米妮酸牛奶 (Milk0, Milk1). */
export const MILK_ITEMS = [354, 355];
/** The page's times (ms): a step (MOVE_TIME), a flight (MOVE_FAR_TIME), a take-off, a fall and the way home, a roll. */
const STEP_MS = 400;
const FAR_MS = 1000;
const TAKE_OFF_MS = 2000;
const KILL_MS = 2000;
const ROLL_MS = 1900;
const START_MS = 3500;

export interface Chess {
  pos: number;
  arrived: boolean;
}

export interface Board {
  /** [color][plane]. */
  chess: Chess[][];
  /** The colors in the game (Chessman.playerIsHere). */
  here: boolean[];
  /** The ring's 52 squares: who stands on each, [color, plane] in the order they came (ChessboardItem). */
  grids: [number, number][][];
  /** The 酸奶 on the ring: [square, type]. */
  milks: [number, number][];
}

export interface MoveResult {
  action: "none" | "takeoff" | "move";
  killed: [number, number][];
  died: boolean;
  milk: number;
  arrived: boolean;
  jump: "" | "jump" | "jumpfly" | "flyjump";
  steps: number;
}

export function newBoard(colors: number[]): Board {
  return {
    chess: [0, 1, 2, 3].map(() => [0, 1, 2, 3].map(() => ({ pos: AIRPORT, arrived: false }))),
    here: [0, 1, 2, 3].map((c) => colors.includes(c)),
    grids: Array.from({ length: 52 }, () => []),
    milks: [],
  };
}

/** The ring's square of a plane of that color at pos (-1 off the ring). */
export const gridOf = (color: number, pos: number) => (pos < 0 || pos > MAX_OUTSIDE ? -1 : (pos + color * 13) % 52);

export function canMove(c: Chess, dice: number): boolean {
  if (c.arrived) return false;
  if (c.pos === AIRPORT) return dice === 5 || dice === 6;
  return true;
}

const leaveGrid = (b: Board, color: number, i: number) => {
  const g = gridOf(color, b.chess[color][i].pos);
  if (g >= 0) b.grids[g] = b.grids[g].filter(([c, j]) => c !== color || j !== i);
};

/** A plane of the color moved (or taken off) with the dice, as the page plays it. */
export function moveChess(b: Board, color: number, i: number, dice: number): MoveResult {
  const c = b.chess[color][i];
  const r: MoveResult = { action: "none", killed: [], died: false, milk: -1, arrived: false, jump: "", steps: 0 };
  if (!canMove(c, dice)) return r;
  if (c.pos === AIRPORT) {
    c.pos = TAKE_OFF;
    r.action = "takeoff";
    return r;
  }
  r.action = "move";
  r.steps = dice;
  leaveGrid(b, color, i);
  // PlaneAction.pushMoveAction: on to 55, and back from there.
  const from = c.pos;
  let p = from;
  let reached = false;
  for (let k = 1; k <= dice; k++) {
    p = from + k;
    if (p === WIN_POS) reached = true;
    else if (reached) p = WIN_POS - (p - WIN_POS);
  }
  c.pos = p;
  const kill = (oc: number, oi: number) => {
    b.chess[oc][oi].pos = AIRPORT;
    r.killed.push([oc, oi]);
  };
  const flyKill = () => {
    const oc = OTHER_SIDE[color];
    if (!b.here[oc]) return;
    b.chess[oc].forEach((o, oi) => {
      if (o.pos === FLY_KILL_POS) kill(oc, oi);
    });
  };
  if (p === WIN_POS) {
    c.arrived = true;
    r.arrived = true;
  } else if (p <= MAX_OUTSIDE) {
    // Chessman.jumpOrFly.
    if (p === 17) {
      flyKill();
      c.pos = 33;
      r.jump = "flyjump";
    } else if (p === 13) {
      flyKill();
      c.pos = 29;
      r.jump = "jumpfly";
    } else if ((p - 1) % 4 === 0 && p !== MAX_OUTSIDE) {
      c.pos = p + 4;
      r.jump = "jump";
    }
  }
  const g = gridOf(color, c.pos);
  if (g < 0) return r;
  // MilkManager.checkAndEatMilk, then ChessboardItem.checkAndAddChessman.
  const m = b.milks.findIndex(([sq]) => sq === g);
  if (m >= 0) r.milk = b.milks.splice(m, 1)[0][1];
  const on = b.grids[g];
  if (on.length === 1 && on[0][0] !== color) {
    kill(on[0][0], on[0][1]);
    on.pop();
    on.push([color, i]);
  } else if (on.length >= 2 && on[0][0] !== color) {
    for (const [oc, oi] of on) kill(oc, oi);
    on.length = 0;
    c.pos = AIRPORT;
    r.died = true;
  } else on.push([color, i]);
  return r;
}

/** The planes of a player who left: off the ring (ChessmanManager.leavePlayer). */
export function leaveBoard(b: Board, color: number): void {
  b.here[color] = false;
  for (let i = 0; i < 4; i++) leaveGrid(b, color, i);
}

/** How long the page plays it (ms). */
export function moveTime(r: MoveResult): number {
  if (r.action === "none") return 600;
  if (r.action === "takeoff") return TAKE_OFF_MS;
  let t = r.steps * STEP_MS;
  if (r.jump === "jump") t += STEP_MS;
  else if (r.jump) t += STEP_MS + FAR_MS;
  if (r.arrived) t += FAR_MS;
  if (r.killed.length || r.died) t += KILL_MS;
  return t;
}

/** The 电脑's plane for the dice (-1: none can move): the move that reckons best. */
export function aiPick(b: Board, color: number, dice: number, rng: () => number): number {
  let best = -1;
  let bestScore = -Infinity;
  for (let i = 0; i < 4; i++) {
    const c = b.chess[color][i];
    if (!canMove(c, dice)) continue;
    const t = structuredClone(b);
    const before = c.pos;
    const r = moveChess(t, color, i, dice);
    const after = t.chess[color][i].pos;
    let s = rng() * 3;
    if (r.action === "takeoff") s += 30;
    else {
      s += after - before;
      if (r.arrived) s += 100;
      else if (after > MAX_OUTSIDE) s += 10;
      s += r.killed.filter(([oc]) => oc !== color).length * 45;
      if (r.died) s -= 50 + before;
      if (r.milk >= 0) s += 15;
    }
    if (s > bestScore) {
      bestScore = s;
      best = i;
    }
  }
  return best;
}

interface Seat {
  name: string;
  ai: boolean;
  session?: Session;
  ready: boolean;
  color: number;
  left: boolean;
  /** 酸奶 picked up, of each type. */
  milks: [number, number];
}

interface Game {
  board: Board;
  turn: number;
  phase: "roll" | "move";
  dice: number;
  moves: number;
  over: boolean;
}

interface Table {
  name: string;
  room: Room;
  seats: (Seat | null)[];
  state: 0 | 1 | 2;
  game?: Game;
  timer?: () => void;
}

export interface PlaneChessOwner {
  name: string;
  items?: Record<string, Record<string, number>>;
}

export interface PlaneChessDeps {
  find: (name: string) => Promise<PlaneChessOwner | undefined>;
  save: (o: PlaneChessOwner) => Promise<void>;
  rng?: () => number;
  /** Timers, so tests can run them; the function cancels. */
  later?: (ms: number, fn: () => void) => () => void;
}

/** A seat's score (RECONSTRUCTED): how far its planes went, ten a square, and 50 an 酸奶. */
export function planeScore(b: Board | undefined, s: Seat): number {
  if (!b) return 0;
  let n = 0;
  for (const c of b.chess[s.color]) n += c.arrived ? 57 : c.pos === AIRPORT ? 0 : c.pos + 2;
  return n * 10 + (s.milks[0] + s.milks[1]) * 50;
}

export function installPlaneChess(world: World, deps: PlaneChessDeps): void {
  const rng = deps.rng ?? Math.random;
  const later =
    deps.later ??
    ((ms: number, fn: () => void) => {
      const t = setTimeout(fn, ms);
      return () => clearTimeout(t);
    });
  const rooms = new Map<Room, Map<string, Table>>();

  const tablesOf = (room: Room): Map<string, Table> => {
    let m = rooms.get(room);
    if (!m) {
      m = new Map(PLANE_TABLES.map(([n, size]) => [n, { name: n, room, seats: Array<Seat | null>(size).fill(null), state: 0 } as Table]));
      rooms.set(room, m);
    }
    return m;
  };
  const toRoom = (room: Room, cmd: string, body: Record<string, unknown>) => {
    for (const m of room.members) world.push(m, cmd, body);
  };
  const humans = (t: Table) => t.seats.filter((s): s is Seat => !!s && !s.ai && !s.left);
  const toTable = (t: Table, cmd: string, body: Record<string, unknown>) => {
    for (const s of humans(t)) if (s.session) world.push(s.session, cmd, body);
  };
  const seatOf = (room: Room | undefined, name: string): [Table, number] | undefined => {
    if (!room) return undefined;
    for (const t of rooms.get(room)?.values() ?? []) {
      const i = t.seats.findIndex((s) => s?.name === name && !s.left);
      if (i >= 0) return [t, i];
    }
    return undefined;
  };
  const arm = (t: Table, ms: number, fn: () => void) => {
    t.timer?.();
    t.timer = later(ms, () => {
      t.timer = undefined;
      fn();
    });
  };
  const disarm = (t: Table) => {
    t.timer?.();
    t.timer = undefined;
  };
  const xml = (t: Table) =>
    `<t n="${t.name}" s="${t.state}"><pl>${t.seats.map((s) => `<p>${s && !s.left ? esc(s.name) : ""}</p>`).join("")}</pl><sl></sl></t>`;
  const update = (t: Table, user: string, index: number, action: "join" | "exit", ai: boolean) =>
    toRoom(t.room, "onGameTableUpdated", { table: t.name, user, index, action, ...(ai ? { nick: AI_NICK(user) } : {}) });

  world.xt(`${EXT}.getGameTableList`, (ctx) => {
    const room = ctx.player.room;
    const ts = room && sceneOfRoom(room) === MILK_PARK ? [...tablesOf(room).values()] : [];
    ctx.reply({ tableList: `<tables>${ts.map(xml).join("")}</tables>` }, "onGameTableList");
  });

  world.xt(`${EXT}.joinGameTable`, (ctx) => {
    const room = ctx.player.room;
    const name = String(ctx.params.table ?? "");
    const index = Number(ctx.params.index);
    const t = room && sceneOfRoom(room) === MILK_PARK ? tablesOf(room).get(name) : undefined;
    if (!t || !Number.isInteger(index) || index < 0 || index >= t.seats.length || t.state !== 0 || t.seats[index] || seatOf(room, ctx.player.name)) {
      return ctx.reply({ result: name, index }, "onJoinGameTable");
    }
    t.seats[index] = { name: ctx.player.name, ai: false, session: ctx.session, ready: false, color: 0, left: false, milks: [0, 0] };
    update(t, ctx.player.name, index, "join", false);
    if (t.seats.every(Boolean)) full(t);
    else arm(t, AI_FILL_MS, () => fill(t));
  });

  /** The free seats of a table with someone waiting: the 电脑 players. */
  const fill = (t: Table) => {
    if (t.state !== 0 || !humans(t).length) return;
    const taken = new Set(t.seats.map((s) => s?.name));
    const names = AI_NAMES.filter((n) => !taken.has(n));
    t.seats.forEach((s, i) => {
      if (s) return;
      const n = names.shift()!;
      t.seats[i] = { name: n, ai: true, ready: true, color: 0, left: false, milks: [0, 0] };
      update(t, n, i, "join", true);
    });
    full(t);
  };

  /** Every seat taken: the pages load the board and say they are ready. */
  const full = (t: Table) => {
    t.state = 1;
    if (humans(t).every((s) => s.ready)) return start(t);
    arm(t, READY_MS, () => {
      for (const s of humans(t)) if (!s.ready) leave(t, t.seats.indexOf(s));
    });
  };

  world.xt(`${EXT}.gameReady`, (ctx) => {
    const at = seatOf(ctx.player.room, ctx.player.name);
    if (!at) return;
    const [t, i] = at;
    t.seats[i]!.ready = true;
    if (t.state === 1 && humans(t).every((s) => s.ready)) start(t);
  });

  world.xt(`${EXT}.plane_0`, (ctx) => ctx.reply({}, "plane_0"));

  const start = (t: Table) => {
    disarm(t);
    t.state = 2;
    const seats = t.seats as Seat[];
    seats.forEach((s, i) => (s.color = seats.length === 2 ? TWO_COLORS[i] : i));
    const g: Game = { board: newBoard(seats.map((s) => s.color)), turn: Math.floor(rng() * seats.length), phase: "roll", dice: 0, moves: 0, over: false };
    t.game = g;
    toRoom(t.room, "onGameAllReady", { table: t.name, playerInfos: seats.map((s) => `${s.name}|${s.color}`).join(","), nextTurnPlayer: g.turn });
    next(t, START_MS);
  };

  /** The one whose turn it is: a 电脑 rolls after the page has played what came before; a player is waited for. */
  const next = (t: Table, wait: number) => {
    const g = t.game!;
    const s = t.seats[g.turn]!;
    if (s.ai) arm(t, wait + 600, () => roll(t));
    else arm(t, WATCH_MS + wait, () => leave(t, g.turn));
  };

  const roll = (t: Table) => {
    const g = t.game!;
    g.dice = 1 + Math.floor(rng() * 6);
    g.phase = "move";
    toTable(t, "plane_10", { nowPlayer: g.turn, rollNum: g.dice });
    const s = t.seats[g.turn]!;
    if (s.ai) arm(t, ROLL_MS + 600, () => move(t, aiPick(g.board, s.color, g.dice, rng)));
    else arm(t, WATCH_MS + ROLL_MS, () => leave(t, g.turn));
  };

  const move = (t: Table, index: number) => {
    const g = t.game!;
    const s = t.seats[g.turn]!;
    const r: MoveResult =
      index >= 0 && index < 4
        ? moveChess(g.board, s.color, index, g.dice)
        : { action: "none", killed: [], died: false, milk: -1, arrived: false, jump: "", steps: 0 };
    const parts: string[] = [];
    if (r.action === "takeoff") parts.push(`i${index}`, "t");
    else if (r.action === "move") parts.push(`i${index}`, `m${g.dice}`);
    if (r.milk >= 0) s.milks[r.milk]++;
    const won = g.board.chess[s.color].every((c) => c.arrived);
    let winMsg = "";
    if (won) {
      parts.push("w");
      winMsg = endMsg(t, g.turn);
    } else if (r.action !== "none" && ++g.moves % MILK_EVERY === 1) {
      const add = milks(g.board);
      if (add) parts.push(`a${add}`);
    }
    const now = g.turn;
    if (!won && g.dice !== 6) g.turn = after(t, g.turn);
    g.phase = "roll";
    toTable(t, "plane_11", { nowPlayer: now, nextTurnPlayer: g.turn, action: parts.join(","), winMsg });
    if (won) return void over(t, now);
    next(t, moveTime(r));
  };

  /** 酸奶 on free squares of the ring, up to MILK_ON_BOARD: "grid_type|…". */
  const milks = (b: Board): string => {
    const out: string[] = [];
    const free = Array.from({ length: 52 }, (_, i) => i).filter((g) => !b.grids[g].length && !b.milks.some(([sq]) => sq === g));
    while (b.milks.length < MILK_ON_BOARD && free.length) {
      const g = free.splice(Math.floor(rng() * free.length), 1)[0];
      const type = rng() < 0.5 ? 0 : 1;
      b.milks.push([g, type]);
      out.push(`${g}_${type}`);
    }
    return out.join("|");
  };

  /** The next seat still in the game. */
  const after = (t: Table, i: number): number => {
    for (let k = 1; k <= t.seats.length; k++) {
      const j = (i + k) % t.seats.length;
      if (!t.seats[j]!.left) return j;
    }
    return i;
  };

  const endMsg = (t: Table, winner: number) =>
    t.seats
      .map((s, i) => [s!.name, i === winner ? "w" : s!.left ? "l" : "n", planeScore(t.game?.board, s!), s!.milks[0] + s!.milks[1], 0].join(","))
      .join(",");

  world.xt(`${EXT}.plane_1`, (ctx) => {
    const at = seatOf(ctx.player.room, ctx.player.name);
    const g = at?.[0].game;
    if (!at || !g || g.over || g.turn !== at[1] || g.phase !== "roll") return;
    roll(at[0]);
  });

  world.xt(`${EXT}.plane_2`, (ctx) => {
    const at = seatOf(ctx.player.room, ctx.player.name);
    const g = at?.[0].game;
    if (!at || !g || g.over || g.turn !== at[1] || g.phase !== "move") return;
    move(at[0], Number(ctx.params.index) | 0);
  });

  world.limit(`${EXT}.plane_13`, 5, 1);
  world.xt(`${EXT}.plane_13`, (ctx) => {
    const at = seatOf(ctx.player.room, ctx.player.name);
    const msg = String(ctx.params.msg ?? "").slice(0, 40);
    if (at && msg) toTable(at[0], "plane_13", { index: at[1], msg });
  });

  world.limit(`${EXT}.gameTalk`, 5, 1);
  world.xt(`${EXT}.gameTalk`, (ctx) => {
    const at = seatOf(ctx.player.room, ctx.player.name);
    const msg = String(ctx.params.msg ?? "").slice(0, 40);
    if (at && msg) toTable(at[0], "onGameTalk", { table: at[0].name, msg, sender: ctx.player.name });
  });
  world.xt(`${EXT}.gameTimeOut`, () => {});
  world.xt(`${EXT}.plane_14`, () => {});

  world.xt(`${EXT}.exitGameTable`, (ctx) => {
    const at = seatOf(ctx.player.room, ctx.player.name);
    if (at) leave(at[0], at[1]);
  });

  /** One off the table: before the game, the seat is free again; in it, the game goes on without him. */
  const leave = (t: Table, i: number) => {
    const s = t.seats[i];
    if (!s || s.left) return;
    const g = t.game;
    if (!g) {
      t.seats[i] = null;
      update(t, s.name, i, "exit", s.ai);
      if (!humans(t).length) return clear(t);
      t.state = 0;
      arm(t, AI_FILL_MS, () => fill(t));
      return;
    }
    s.left = true;
    leaveBoard(g.board, s.color);
    update(t, s.name, i, "exit", s.ai);
    const still = t.seats.flatMap((x, j) => (x && !x.left ? [j] : []));
    if (!humans(t).length) return clear(t);
    if (still.length === 1) {
      toTable(t, "plane_12", { leftUser: s.name, nextTurnPlayer: still[0], winMsg: endMsg(t, still[0]) });
      return void over(t, still[0]);
    }
    const mine = g.turn === i;
    if (mine) {
      g.turn = after(t, i);
      g.phase = "roll";
    }
    toTable(t, "plane_12", { leftUser: s.name, nextTurnPlayer: g.turn });
    // Another's turn goes on as it was (a 电脑 between its roll and its move keeps its timer).
    if (mine) next(t, 1000);
  };

  /** The game won: the 酸奶 to the players still at the table (one more to the winner), and the table free. */
  const over = async (t: Table, winner: number) => {
    const g = t.game!;
    g.over = true;
    const paid = t.seats.flatMap((s, i) => (s && !s.ai && !s.left ? [[s, i] as const] : []));
    clear(t);
    for (const [s, i] of paid) {
      const got = [...s.milks];
      if (i === winner) got[rng() < 0.5 ? 0 : 1]++;
      if (!got[0] && !got[1]) continue;
      try {
        const o = await deps.find(s.name);
        if (!o) continue;
        const bag = ((o.items ??= {})["2"] ??= {});
        got.forEach((n, k) => {
          if (n) bag[String(MILK_ITEMS[k])] = (bag[String(MILK_ITEMS[k])] ?? 0) + n;
        });
        await deps.save(o);
        got.forEach((n, k) => {
          if (n && s.session) world.push(s.session, "onAmountUpdated", { amount: `2_${MILK_ITEMS[k]}_0_${n}` });
        });
      } catch {
        // One player's record failing keeps none of the others from theirs.
      }
    }
  };

  /** The table empty again: everyone's pages told (onGameOver clears it in MultiplayerGameService). */
  const clear = (t: Table) => {
    disarm(t);
    const played = !!t.game;
    if (t.game) t.game.over = true;
    t.game = undefined;
    const sat = t.seats.map((s, i) => [s, i] as const).filter(([s]) => s && !s.left);
    t.seats.fill(null);
    t.state = 0;
    if (played) toRoom(t.room, "onGameOver", { table: t.name });
    else for (const [s, i] of sat) update(t, s!.name, i, "exit", s!.ai);
  };

  /** Gone from the room (another room, the game left): off any table there. */
  const gone = (s: Session, name: string, now?: Room) => {
    for (const [room, m] of [...rooms]) {
      if (room === now) continue;
      for (const t of m.values()) {
        const i = t.seats.findIndex((x) => x?.session === s && x.name === name && !x.left);
        if (i >= 0) leave(t, i);
      }
      // Nobody else in the room: its tables go with it (a room emptied is made anew).
      if ([...room.members].every((m2) => m2 === s)) {
        for (const t of m.values()) disarm(t);
        rooms.delete(room);
      }
    }
  };
  world.onJoinRoom((s, p, room) => gone(s, p.name, room));
  world.onLeaveGame((s) => {
    const p = world.player(s);
    if (p) gone(s, p.name);
  });
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
