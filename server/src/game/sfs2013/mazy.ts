// The 迷阵 of MazyPassPanel and CollectBubble (光石之阵's of November 2013, newheroking.ts; 菲洛's of
// April 2014, macross.ts): runs through a maze of bubbles, each 关 giving the activity's item, 经验
// and 晶币, on 生命能量 that come back one a minute; the item for prizes. HolidayExtension, <cmd>_:
//   p {}         -> {p, s, l}   生命能量 (5 at most), the seconds to the next, runs left today
//   e            a run begins (one of the day's)
//   c            a wall touched: a 生命能量 less
//   s {a: [item, 经验, 晶币(, 1)], i(, e)}   -> {t}   what a 关 (i, 0–3) gave, the run's totals; at
//        most its bubbles (10, 12, 15, 20 of the item; 4, 5, 5, 7 of 100 经验 and of 20 晶币); the run
//        over when a[3] is 1 (November 2013) or e is false (April 2014: e true while it goes on)
//   r {n}        -> {r, rn, p, s}   n 生命能量 for n 星币
//   ex {i}       -> {r, bn}   the item for a prize; r -1 when its limit is reached, 900 a lost one

import { type Msg } from "./battle.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";
/** The reply of a prize that is lost (play.swf's MaterialResultDialogHelper says so). */
export const LOST = 900;

export interface MazyPrize {
  cost: number;
  /** A day's limit (none: once a day when not `once`). */
  daily?: number;
  /** Once for good (每人限兑1个). */
  once?: boolean;
  egg?: number;
  coins?: number;
  exp?: number;
  item?: number;
}
export interface MazyConfig {
  cmd: string;
  item: number;
  maxEnergy: number;
  energyMs: number;
  daily: number;
  levels: number[][];
  prizes: MazyPrize[];
  /** How the client says the run is over: "a3" (a[3] === 1) or "e" (e false). */
  end: "a3" | "e";
}
export interface MazyRec {
  day?: string;
  runs?: number;
  energy?: number;
  at?: number;
  ex?: Record<string, number>;
  /** The prizes taken for good (once). */
  got?: Record<string, number>;
  run?: number[][];
}
type Bonus = { type: number; id: number; num: number };
export interface MazyDeps<O> {
  load(ctx: XtContext): Promise<O>;
  save(o: O): Promise<void>;
  today(): string;
  now(): number;
  rec(o: O): MazyRec;
  pay(ctx: XtContext, o: O, n: number): boolean;
  addItem(o: O, id: number, n: number): Msg;
  has(o: O, id: number): number;
  coins(o: O, n: number, msgs: Msg[], bn: Bonus[]): void;
  exp(o: O, n: number, msgs: Msg[], bn: Bonus[]): Promise<void>;
  egg(o: O, id: number, msgs: Msg[], bn: Bonus[]): void;
}

const int = (v: unknown) => Math.trunc(Number(v) || 0);

export function installMazy<O>(world: World, cfg: MazyConfig, deps: MazyDeps<O>): void {
  const C = cfg.cmd;
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [c, b] of msgs) ctx.reply(b, c);
  };
  const stone = (o: O) => {
    const s = deps.rec(o);
    if (s.day !== deps.today()) {
      s.day = deps.today();
      s.runs = 0;
      s.ex = {};
    }
    // 生命能量: one more each minute up to the most, counted from `at`.
    const t = deps.now();
    if (s.energy === undefined || s.at === undefined) {
      s.energy = cfg.maxEnergy;
      s.at = t;
    }
    if (s.energy >= cfg.maxEnergy) s.at = t;
    else {
      const gained = Math.floor((t - s.at) / cfg.energyMs);
      if (gained > 0) {
        s.energy = Math.min(cfg.maxEnergy, s.energy + gained);
        s.at = s.energy >= cfg.maxEnergy ? t : s.at + gained * cfg.energyMs;
      }
    }
    return s;
  };
  const energyIn = (s: MazyRec) =>
    (s.energy ?? 0) >= cfg.maxEnergy ? 0 : Math.max(1, Math.ceil(((s.at ?? deps.now()) + cfg.energyMs - deps.now()) / 1000));
  const totals = (s: MazyRec) => (s.run ?? []).reduce((t, l) => t.map((x, i) => x + (l?.[i] ?? 0)), [0, 0, 0]);
  world.xt(`${H}.${C}_p`, async (ctx) => {
    const o = await deps.load(ctx);
    const s = stone(o);
    await deps.save(o);
    ctx.reply({ p: s.energy, s: energyIn(s), l: Math.max(0, cfg.daily - (s.runs ?? 0)) }, `${C}_p`);
  });
  world.xt(`${H}.${C}_e`, async (ctx) => {
    const o = await deps.load(ctx);
    const s = stone(o);
    const ok = (s.runs ?? 0) < cfg.daily && (s.energy ?? 0) > 0;
    if (ok) {
      s.runs = (s.runs ?? 0) + 1;
      s.run = [];
    }
    await deps.save(o);
    ctx.reply({ res: ok }, `${C}_e`);
  });
  world.xt(`${H}.${C}_c`, async (ctx) => {
    const o = await deps.load(ctx);
    const s = stone(o);
    if ((s.energy ?? 0) > 0) {
      if (s.energy! >= cfg.maxEnergy) s.at = deps.now();
      s.energy! -= 1;
    }
    await deps.save(o);
    ctx.reply({ p: s.energy }, `${C}_c`);
  });
  world.xt(`${H}.${C}_s`, async (ctx) => {
    const o = await deps.load(ctx);
    const s = stone(o);
    const i = int(ctx.params.i);
    const a = Array.isArray(ctx.params.a) ? (ctx.params.a as unknown[]).map(int) : [];
    const msgs: Msg[] = [];
    const bn: Bonus[] = [];
    if (s.run && i >= 0 && i < cfg.levels.length) {
      const max = cfg.levels[i];
      const had = (s.run[i] ??= [0, 0, 0]);
      // The item one a bubble, 经验 100 and 晶币 20 a bubble: what the 关 has left.
      const add = [a[0] ?? 0, Math.floor((a[1] ?? 0) / 100) * 100, Math.floor((a[2] ?? 0) / 20) * 20].map((n, k) =>
        Math.max(0, Math.min(n, max[k] * [1, 100, 20][k] - had[k])),
      );
      for (let k = 0; k < 3; k++) had[k] += add[k];
      if (add[0]) msgs.push(deps.addItem(o, cfg.item, add[0]));
      if (add[1]) await deps.exp(o, add[1], msgs, bn);
      if (add[2]) deps.coins(o, add[2], msgs, bn);
    }
    const t = totals(s);
    const over = cfg.end === "a3" ? a[3] === 1 : ctx.params.e === false || ctx.params.e === 0 || ctx.params.e === "false";
    if (over) delete s.run;
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ t }, `${C}_s`);
  });
  world.xt(`${H}.${C}_r`, async (ctx) => {
    const o = await deps.load(ctx);
    const s = stone(o);
    const n = Math.min(int(ctx.params.n), cfg.maxEnergy - (s.energy ?? 0));
    if (n <= 0) return ctx.reply({ r: 0, rn: 0, p: s.energy, s: energyIn(s) }, `${C}_r`);
    if (!deps.pay(ctx, o, n)) return ctx.reply({ r: 101, rn: 0, p: s.energy, s: energyIn(s) }, `${C}_r`);
    s.energy = (s.energy ?? 0) + n;
    if (s.energy >= cfg.maxEnergy) s.at = deps.now();
    await deps.save(o);
    ctx.reply({ r: 1, rn: n, p: s.energy, s: energyIn(s) }, `${C}_r`);
  });
  world.xt(`${H}.${C}_ex`, async (ctx) => {
    const o = await deps.load(ctx);
    const s = stone(o);
    const i = int(ctx.params.i);
    const prize = cfg.prizes[i];
    if (!prize) return ctx.reply({ r: 0 }, `${C}_ex`);
    if (!prize.egg && !prize.coins && !prize.exp && !prize.item) return ctx.reply({ r: LOST }, `${C}_ex`);
    const ex = (s.ex ??= {});
    const got = (s.got ??= {});
    if (prize.once ? (got[String(i)] ?? 0) >= 1 : (ex[String(i)] ?? 0) >= (prize.daily ?? 1)) return ctx.reply({ r: -1 }, `${C}_ex`);
    if (deps.has(o, cfg.item) < prize.cost) return ctx.reply({ r: 0 }, `${C}_ex`);
    const msgs: Msg[] = [deps.addItem(o, cfg.item, -prize.cost)];
    const bn: Bonus[] = [];
    if (prize.egg) deps.egg(o, prize.egg, msgs, bn);
    if (prize.coins) deps.coins(o, prize.coins, msgs, bn);
    if (prize.exp) await deps.exp(o, prize.exp, msgs, bn);
    if (prize.item) {
      msgs.push(deps.addItem(o, prize.item, 1));
      bn.push({ type: 2, id: prize.item, num: 1 });
    }
    if (prize.once) got[String(i)] = 1;
    else ex[String(i)] = (ex[String(i)] ?? 0) + 1;
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ r: 1, bn }, `${C}_ex`);
  });
}
