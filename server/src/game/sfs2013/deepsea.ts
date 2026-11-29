// 深海秘境's activities of June 2014 for the 2013 server, on their panels and HolidayExtension:
//
// 小黑快跳 (诺亚酷化城, deepsea0: activityres/activity140606/blackjump): 小黑 jumps up the floors and
// gathers 深海彩贝, 25 a game at most, 100 a day; 10, 30, 60 and 100 of a day bring the panel's prizes
// (500 晶币, 2000 经验, a 酷小黑手办, a 小黑亚比蛋).
//   140606BJ_panel {}    -> {t, s}   games left today, 彩贝 today
//   140606BJ_start {}    -> nothing (the game does not wait)   a game begun
//   140606BJ_end {n}     -> {bn}     n 彩贝 gathered: the prizes they reach
//   140606BJ_buyT {n}    -> {r, bn}  n 彩贝 for 1 星币 each (r 1; 101 星币不足)
//
// 球球小黑奇妙冒险 (镜像世界, deepsea1: activity140613/ballballxiaohei): 60 seconds of finding the 哈哈镜 that
// shows 球球小黑; a game brings 5, 10 or 15 球球能量 (BBXH_GameResultPanel: 11 found or more, 6 or more,
// fewer), 30 a day bring the day's prize: the first time 球球小黑进化石 (小黑 into 球球小黑), a
// 球球小黑手办, two 高级体力糖, 3000 经验 and 1000 晶币; after it a 球球小黑射击卡, two 高级体力糖 and
// two 高级活力豆 with the 经验 and 晶币 (the two frames of the panel's mcbonus).
//   140613BBB_panel {}     -> {lt, f, p}   games left today, the first prize taken, 能量 today
//   140613BBB_submit {n}   -> {bn}         n mirrors found
//
// 骇客小黑数字迷阵 (黑客空间, deepsea2: activity140620/numbermaze), 2048 on the arrow keys:
// 限时模式, 200 seconds, the greater the number made the more 经验 ("每天最多800万经验"), a wait after
// each that 1 星币 ends; 2048模式, the time it took to make 2048 on a list for everyone.
//   140620HackerBlack_panel {}       -> {lt, rank, ri, cd}   ri [{r, dd, nn, s}] the list (s seconds)
//   140620HackerBlack_startn {}      -> nothing      a 限时 game begun
//   140620HackerBlack_submitn {step, s}  -> {bn}     s the greatest number made: its 经验 (bn[0].num)
//   140620HackerBlack_cdStartn {}    -> {r}          the wait ended for 1 星币 (r 1; -1 no game left; 101)
//   140620HackerBlack_starte {}      -> nothing      a 2048 game begun
//   140620HackerBlack_submite {step, t}  -> {}       2048 made in t seconds
//
// 夏洛克自我突破 (树灵圣域, deepsea3, activity140627) trains 夏洛克 in a game of its own (gameJumpJumpJump) that
// no copy keeps: not rebuilt.
//
// The 2014 server is lost. RECONSTRUCTED: the games a day, 2048's wait and its 经验 (1000 for each
// point of the greatest number, to the first 亚比), the checks of what a game sends.

import { gainExp, type Msg } from "./battle.ts";
import type { PetOwner, PetTables } from "./pets.ts";
import { MONEY_MAX } from "./money.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";

export const BJ = {
  /** RECONSTRUCTED: games a day. */
  games: 5,
  perGame: 25,
  daily: 100,
  /** 彩贝 bought: 星币 each (BJBuyItemPanel: "need > UserInfo.xingbi"). */
  price: 1,
  /** The panel's prizes (spGet0–3: mTips_100, mTips_101, mTips_1_739, mTips_102_2105). */
  coins: 500,
  exp: 2000,
  figure: 739,
  egg: 2105,
  marks: [10, 30, 60, 100],
};

export const BBXH = {
  /** RECONSTRUCTED: games a day. */
  games: 10,
  full: 30,
  stone: 1342,
  figure: 740,
  card: 117,
  exp: 3000,
  coins: 1000,
};

/** 球球能量 for n mirrors found (BBXH_GameResultPanel.getP). */
export function bbxhPoints(n: number): number {
  return n >= 11 ? 15 : n >= 6 ? 10 : 5;
}

export const NM = {
  /** RECONSTRUCTED: 限时 games a day (the panel's mcLeftTime shows 0–9), the wait after one. */
  games: 5,
  waitSec: 300,
  /** "每天最多800万经验"; RECONSTRUCTED: 1000 for each point of the greatest number. */
  dailyExp: 8_000_000,
  expPer: 1000,
  /** The 2048 list: rows kept (ten a page). */
  kept: 100,
  /** RECONSTRUCTED: the least a 2048 game takes (steps, seconds) to be believed. */
  minSteps: 500,
  minSec: 25,
};

/** 2048模式's list: the best time of each. */
export interface NumberMazeRow {
  dd: string;
  nn: string;
  s: number;
}

export const DEEPSEA_ITEM_ROWS: Record<string, [number, number, number, number, number, string]> = {
  "1342": [0, 0, 0, 999, 0, "球球小黑进化石"],
};

export interface DeepSeaRec {
  day?: string;
  bjGames?: number;
  bjShells?: number;
  bjPlaying?: boolean;
  bbGames?: number;
  bbPoints?: number;
  bbFirst?: boolean;
  bbPlaying?: boolean;
  nmGames?: number;
  nmExp?: number;
  nmWaitUntil?: number;
  nmPlaying?: boolean;
  nmChallenge?: boolean;
}
export interface DeepSeaOwner extends PetOwner {
  name: string;
  score?: number;
  xingbi?: number;
  items?: Record<string, Record<string, number>>;
  deepSea?: DeepSeaRec;
}
export interface DeepSeaDeps {
  load(ctx: XtContext): Promise<DeepSeaOwner>;
  save(o: DeepSeaOwner): Promise<void>;
  today(): string;
  now(): number;
  tables(): Promise<PetTables>;
  /** 2048模式's list, kept for everyone. */
  board?: { get(): Promise<NumberMazeRow[]>; update(f: (rows: NumberMazeRow[]) => NumberMazeRow[]): Promise<unknown> };
}

type Bonus = { type: number; id: number; num: number };

export function installDeepSea(world: World, deps: DeepSeaDeps): void {
  const rec = (o: DeepSeaOwner) => {
    const r = (o.deepSea ??= {});
    if (r.day !== deps.today()) {
      Object.assign(r, { day: deps.today(), bjGames: BJ.games, bjShells: 0, bjPlaying: false, bbGames: BBXH.games, bbPoints: 0, bbPlaying: false, nmGames: NM.games, nmExp: 0, nmPlaying: false });
    }
    return r;
  };
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [c, b] of msgs) ctx.reply(b, c);
  };
  const give = (o: DeepSeaOwner, type: string, id: number, n: number): Msg => {
    const bag = ((o.items ??= {})[type] ??= {});
    bag[String(id)] = (bag[String(id)] ?? 0) + n;
    return ["onAmountUpdated", { amount: `${type}_${id}_0_${n}` }];
  };
  const coins = (o: DeepSeaOwner, n: number, msgs: Msg[], bn: Bonus[]) => {
    o.score = Math.min(MONEY_MAX, (o.score ?? 0) + n);
    msgs.push(["onScoreUpdated", { score: o.score }]);
    bn.push({ type: 100, id: -1, num: n });
  };
  /** 经验 to the first 亚比 (to Lv100): what it took. */
  const exp = async (o: DeepSeaOwner, n: number, msgs: Msg[], bn: Bonus[]) => {
    const pet = o.pets?.[0];
    if (!n || !pet || pet.level >= 100) return 0;
    msgs.push(...gainExp(await deps.tables(), pet, n).msgs);
    bn.push({ type: 101, id: -1, num: n });
    return n;
  };

  // 小黑快跳.
  /** The prizes of 彩贝 from `from` to `to` (each mark passed). */
  const bjPrizes = async (o: DeepSeaOwner, from: number, to: number, msgs: Msg[], bn: Bonus[]) => {
    const [m0, m1, m2, m3] = BJ.marks;
    if (from < m0 && to >= m0) coins(o, BJ.coins, msgs, bn);
    if (from < m1 && to >= m1) await exp(o, BJ.exp, msgs, bn);
    if (from < m2 && to >= m2) {
      msgs.push(give(o, "1", BJ.figure, 1));
      bn.push({ type: 1, id: BJ.figure, num: 1 });
    }
    if (from < m3 && to >= m3) {
      msgs.push(...eggNow(o, BJ.egg));
      bn.push({ type: 5, id: BJ.egg, num: 1 });
    }
  };
  world.xt(`${H}.140606BJ_panel`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    await deps.save(o);
    ctx.reply({ t: r.bjGames ?? 0, s: r.bjShells ?? 0 }, "140606BJ_panel");
  });
  world.xt(`${H}.140606BJ_start`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if ((r.bjGames ?? 0) <= 0 || (r.bjShells ?? 0) >= BJ.daily) return;
    r.bjGames = (r.bjGames ?? 0) - 1;
    r.bjPlaying = true;
    await deps.save(o);
  });
  world.xt(`${H}.140606BJ_end`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const msgs: Msg[] = [];
    const bn: Bonus[] = [];
    if (r.bjPlaying) {
      r.bjPlaying = false;
      const before = r.bjShells ?? 0;
      const n = Math.max(0, Math.min(Number(ctx.params.n) | 0, BJ.perGame, BJ.daily - before));
      r.bjShells = before + n;
      await bjPrizes(o, before, r.bjShells, msgs, bn);
      await deps.save(o);
    }
    send(ctx, msgs);
    ctx.reply({ bn }, "140606BJ_end");
  });
  world.xt(`${H}.140606BJ_buyT`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const before = r.bjShells ?? 0;
    const n = Math.max(0, Math.min(Number(ctx.params.n) | 0, BJ.daily - before));
    if (!n) return ctx.reply({ r: 0, bn: [] }, "140606BJ_buyT");
    if ((o.xingbi ?? 0) < n * BJ.price) return ctx.reply({ r: 101, bn: [] }, "140606BJ_buyT");
    o.xingbi = (o.xingbi ?? 0) - n * BJ.price;
    r.bjShells = before + n;
    const msgs: Msg[] = [];
    const bn: Bonus[] = [];
    await bjPrizes(o, before, r.bjShells, msgs, bn);
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    send(ctx, msgs);
    ctx.reply({ r: 1, bn }, "140606BJ_buyT");
  });

  // 球球小黑奇妙冒险.
  world.xt(`${H}.140613BBB_panel`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    // The game is begun on the panel (BBXH_Main.onClickStart): a game counts from there.
    await deps.save(o);
    ctx.reply({ lt: r.bbGames ?? 0, f: !!r.bbFirst, p: r.bbPoints ?? 0 }, "140613BBB_panel");
  });
  world.xt(`${H}.140613BBB_submit`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const msgs: Msg[] = [];
    const bn: Bonus[] = [];
    if ((r.bbGames ?? 0) > 0 && (r.bbPoints ?? 0) < BBXH.full) {
      r.bbGames = (r.bbGames ?? 0) - 1;
      const n = Math.max(0, Number(ctx.params.n) | 0);
      r.bbPoints = Math.min(BBXH.full, (r.bbPoints ?? 0) + bbxhPoints(n));
      if (r.bbPoints >= BBXH.full) {
        if (!r.bbFirst) {
          r.bbFirst = true;
          msgs.push(give(o, "2", BBXH.stone, 1));
          bn.push({ type: 2, id: BBXH.stone, num: 1 });
          msgs.push(give(o, "1", BBXH.figure, 1));
          bn.push({ type: 1, id: BBXH.figure, num: 1 });
        } else {
          msgs.push(give(o, "4", BBXH.card, 1));
          bn.push({ type: 4, id: BBXH.card, num: 1 });
          msgs.push(give(o, "2", 104, 2));
          bn.push({ type: 2, id: 104, num: 2 });
        }
        msgs.push(give(o, "2", 61, 2));
        bn.push({ type: 2, id: 61, num: 2 });
        await exp(o, BBXH.exp, msgs, bn);
        coins(o, BBXH.coins, msgs, bn);
      }
      await deps.save(o);
    }
    send(ctx, msgs);
    ctx.reply({ bn }, "140613BBB_submit");
  });

  // 骇客小黑数字迷阵.
  const nmPanel = async (o: DeepSeaOwner) => {
    const r = rec(o);
    const rows = (await deps.board?.get()) ?? [];
    const mine = rows.findIndex((x) => x.dd === o.name);
    return {
      lt: r.nmGames ?? 0,
      rank: mine < 0 ? -1 : mine + 1,
      ri: rows.map((x, i) => ({ r: i + 1, dd: x.dd, nn: x.nn, s: x.s })),
      cd: Math.max(0, Math.ceil(((r.nmWaitUntil ?? 0) - deps.now()) / 1000)),
    };
  };
  world.xt(`${H}.140620HackerBlack_panel`, async (ctx) => {
    const o = await deps.load(ctx);
    const reply = await nmPanel(o);
    await deps.save(o);
    ctx.reply(reply, "140620HackerBlack_panel");
  });
  world.xt(`${H}.140620HackerBlack_startn`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    // From the panel after the wait, or "再来一次" at a game's end (the game asks nothing of the wait).
    // Not within the wait after a game (cdStartn ends it, for 1 星币).
    if ((r.nmGames ?? 0) <= 0 || (r.nmWaitUntil ?? 0) > deps.now()) return;
    r.nmGames = (r.nmGames ?? 0) - 1;
    r.nmPlaying = true;
    await deps.save(o);
  });
  world.xt(`${H}.140620HackerBlack_submitn`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const msgs: Msg[] = [];
    const bn: Bonus[] = [];
    const s = Number(ctx.params.s) | 0;
    // The greatest number made: a power of 2 (a 200-second game makes 4096 at the very most).
    if (r.nmPlaying && s >= 2 && s <= 8192 && (s & (s - 1)) === 0) {
      r.nmPlaying = false;
      r.nmWaitUntil = deps.now() + NM.waitSec * 1000;
      const n = Math.min(s * NM.expPer, NM.dailyExp - (r.nmExp ?? 0));
      r.nmExp = (r.nmExp ?? 0) + (await exp(o, n, msgs, bn));
      await deps.save(o);
    } else if (r.nmPlaying) {
      r.nmPlaying = false;
      await deps.save(o);
    }
    send(ctx, msgs);
    ctx.reply({ bn }, "140620HackerBlack_submitn");
  });
  world.xt(`${H}.140620HackerBlack_cdStartn`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if ((r.nmGames ?? 0) <= 0) return ctx.reply({ r: -1 }, "140620HackerBlack_cdStartn");
    if ((r.nmWaitUntil ?? 0) > deps.now()) {
      if ((o.xingbi ?? 0) < 1) return ctx.reply({ r: 101 }, "140620HackerBlack_cdStartn");
      o.xingbi = (o.xingbi ?? 0) - 1;
      r.nmWaitUntil = 0;
      ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    }
    await deps.save(o);
    ctx.reply({ r: 1 }, "140620HackerBlack_cdStartn");
  });
  world.xt(`${H}.140620HackerBlack_starte`, async (ctx) => {
    const o = await deps.load(ctx);
    rec(o).nmChallenge = true;
    await deps.save(o);
  });
  world.xt(`${H}.140620HackerBlack_submite`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const step = Number(ctx.params.step) | 0;
    const t = Number(ctx.params.t) | 0;
    if (r.nmChallenge && step >= NM.minSteps && t >= NM.minSec && deps.board) {
      const me = { dd: o.name, nn: o.name, s: t };
      await deps.board.update((rows) => {
        const was = rows.find((x) => x.dd === me.dd);
        if (was && was.s <= t) return rows;
        const next = rows.filter((x) => x.dd !== me.dd);
        next.push(me);
        next.sort((a, b) => a.s - b.s);
        return next.slice(0, NM.kept);
      });
    }
    r.nmChallenge = false;
    await deps.save(o);
    ctx.reply({}, "140620HackerBlack_submite");
  });
}
