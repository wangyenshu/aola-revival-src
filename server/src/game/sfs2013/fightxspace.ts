// 大战！星空间 (试炼平台, April 2014; its code fightxspace/fightxspace the copy of November 2014) for the 2013 server.
// HolidayExtension:
//
//   140404XSpace_panel {} -> {cur, t}            the run's floor (0: none), the tries left today ("今天你的进入次数已经用完了哦！")
//   140404XSpace_start {} -> {cur, star, add}    a new run from floor 1, a try (开始 or 重新开始); cur 0 refused ("进入星空间失败!")
//   140404XSpace_go {} -> {cur, star, add}       on with the run (继续): its floor (the next once this one is won), its 星能 and
//                                                its 强化 [攻击, 防御, 体力]
//   fight 99, handler 140404XSpace {i}           the floor's 亚比 behind door i (the floor's picture: 0 ★, 1 ★★, 2 ★★★)
//   140404XSpace_win (with a win) -> {now, cur, sum, rec, bn}   the 星能 got, the floor, and on every fifth floor the 星能
//                                                of its five floors, the day's record for them before, and the box's 奖励
//                                                (when the record is beaten: "当天重复挑战若刷新纪录可再次获得奖励")
//   140404XSpace_rand {} -> {add}                the 强化 offered once every third floor is won: one of 攻击, 防御, 体力 each
//   140404XSpace_up {t, i} -> {r}                强化 i for 星能 (t 0), 星币 (2), or the 指定强化's 星币 (1)
//   140404XSpace_top {} -> {r, top: [{r, dd, nn, f, s, e}]}   the 排行榜: one's place, the floor, 星能 and 战斗力 of each
//
// FightXSpaceConfig gives the floors' 亚比 (30), the 强化 (value, 星能, 星币 and 指定 星币 of each grade) and the boxes:
// a box by the 星能 of its five floors (below 15, 30, 40, and more), with "晶币*…,经验*…" and the 2014 things (X星体, X晶体,
// 特性, 装备, 星钻) the 2013 game has not. The IntroducePanel's rules: "难度越高胜利后获得星能越多", "回合数越短胜利后获得
// 星能越多", "每过 3 关，可以强化背包亚比 1 次", "每过 5 关，根据该 5 关获得星能数发放奖励", "第二天记录刷新".
//
// The server is lost. RECONSTRUCTED: the 亚比's levels (by floor and door), the 星能 a win brings (2 a ★, 2 more in three
// rounds or fewer, 1 in six), the tries a day (3), the 强化's grades offered (one 60 in 100 the first, 30 the second, 10
// the third), 强化 as points on each of the bag's 亚比 that comes out in the 星空间's battles, the box's 晶币 and its 经验
// (for HELLO's 经验分配器) given and nothing else, the 排行榜 (the day's best floor, then 星能; 战斗力 as the best 亚比's six
// numbers). Not given: the 排行榜's prizes of the next day (称号 and 晶币 and 经验 "通过邮件发放": the 2013 game has no mail).

import { type Battle, type Msg } from "./battle.ts";
import { addHandlerFight } from "./battle.ts";
import { statsOf, type PetOwner, type PetTables } from "./pets.ts";
import type { World, XtContext } from "./server.ts";

const EXT = "HolidayExtension";
const H = "140404XSpace";

export const FX = {
  floors: 30,
  tries: 3,
  /** FightXSpaceConfig.PetViewInfos: each floor's 亚比. */
  pets: [1381, 174, 781, 1647, 903, 180, 905, 1432, 1736, 946, 207, 1605, 819, 1440, 1680, 505, 1309, 1697, 1450, 1530, 105, 1714, 1426, 1350, 1964, 388, 1963, 1861, 2010, 1639],
  /** The doors' stars (the floor's picture). */
  stars: [1, 2, 3],
  /** BoxNeedPower: the box by the five floors' 星能. */
  boxPower: [15, 30, 40],
  /** BoxTipsArr's 晶币 and 经验: [box][floor / 5 - 1]. */
  boxes: [
    [[1000, 1000], [2000, 4000], [3000, 10000], [4000, 20000], [10000, 30000], [30000, 50000]],
    [[2000, 2000], [3000, 6000], [4000, 15000], [5000, 30000], [16000, 50000], [36000, 80000]],
    [[3000, 4000], [4000, 10000], [5000, 20000], [8000, 40000], [20000, 70000], [40000, 100000]],
    [[7000, 10000], [9000, 20000], [12000, 50000], [10000, 80000], [30000, 100000], [50000, 200000]],
  ] as [number, number][][],
  /** StrengthenInfos by kind (攻击, 防御, 体力) and grade: the points; and by grade the 星能, 星币 and 指定 星币. */
  upValues: [[24, 120, 240], [18, 90, 180], [30, 150, 300]],
  upPower: [3, 15, 30],
  upXingbi: [5, 16, 30],
  upAppoint: [6, 18, 35],
  /** RECONSTRUCTED: the grade offered (of 100). */
  upChances: [60, 30, 10],
  topSize: 100,
};

/** RECONSTRUCTED: the level of a floor's 亚比 behind a door. */
export const levelOf = (floor: number, door: number): number => Math.min(100, 30 + 2 * floor + 10 * door);
/** RECONSTRUCTED: the 星能 a win brings, by the door and the rounds it took. */
export const powerOf = (door: number, rounds: number): number => 2 * FX.stars[door] + (rounds <= 3 ? 2 : rounds <= 6 ? 1 : 0);
/** FightXSpaceConfig.getBoxTypeByGettedPower. */
export const boxOf = (power: number): number => {
  const i = FX.boxPower.findIndex((p) => power < p);
  return i < 0 ? FX.boxPower.length : i;
};
/** The 强化 of a socket (FightXSpaceStrengthenInfo's socketId: kind × 3 + grade). */
export const upOf = (socket: number): { kind: number; grade: number } => ({ kind: Math.floor(socket / 3), grade: socket % 3 });

export interface XSpaceRun {
  floor: number;
  /** This floor won (its door open). */
  won?: boolean;
  /** This floor's 强化 used. */
  up?: boolean;
  /** 星能 now (spent on 强化), and got in all. */
  star: number;
  got: number;
  /** 强化's points: 攻击, 防御, 体力. */
  add: [number, number, number];
  /** The 星能 got on each floor of the five now. */
  five: number[];
  /** The last floor won: over. */
  over?: boolean;
}

export interface XSpaceRec {
  day?: string;
  tries?: number;
  /** The day's records of each five floors' 星能 ("1".."6"). */
  records?: Record<string, number>;
  run?: XSpaceRun;
  /** Today's best: the floor, then 星能 (the 排行榜). */
  best?: { f: number; s: number };
}

export interface XSpaceOwner extends PetOwner {
  name: string;
  score?: number;
  xingbi?: number;
  robot?: { exp: number };
  helloExp?: number;
  xspace?: XSpaceRec;
}

export interface XSpaceRow {
  /** The day of the list ("排行奖励第二天开服通过邮件发放": a list a day). */
  day: string;
  dd: string;
  nn: string;
  f: number;
  s: number;
  e: number;
}

export interface XSpaceDeps {
  load(ctx: XtContext): Promise<XSpaceOwner>;
  save(o: PetOwner): Promise<void>;
  today(): string;
  tables(): Promise<PetTables>;
  rng?: () => number;
  top: {
    get(): Promise<XSpaceRow[]>;
    update(f: (rows: XSpaceRow[]) => XSpaceRow[]): Promise<unknown>;
  };
}

export function installFightXSpace(world: World, deps: XSpaceDeps): void {
  const rng = deps.rng ?? Math.random;
  const rec = (o: XSpaceOwner): XSpaceRec => {
    const r = (o.xspace ??= {});
    if (r.day !== deps.today()) {
      r.day = deps.today();
      r.tries = FX.tries;
      r.records = {};
      r.best = undefined;
    }
    return r;
  };
  /** The run's floor now: the next once this one is won (none after the last). */
  const step = (run: XSpaceRun): void => {
    if (!run.won || run.over) return;
    run.floor += 1;
    run.won = false;
    run.up = false;
    if (run.floor % 5 === 1) run.five = [];
  };
  const enter = (run: XSpaceRun) => ({ cur: run.floor, star: run.star, add: run.add });
  const H_ = (cmd: string, f: (ctx: XtContext, o: XSpaceOwner, r: XSpaceRec) => Promise<void> | void) =>
    world.xt(`${EXT}.${H}_${cmd}`, async (ctx) => {
      const o = await deps.load(ctx);
      await f(ctx, o, rec(o));
    });
  const battleEff = (o: XSpaceOwner, t: PetTables): number =>
    Math.max(0, ...(o.pets ?? []).map((p) => statsOf(p, t).reduce((a, v) => a + v, 0)));

  H_("panel", (ctx, o, r) => {
    const run = r.run && !r.run.over ? r.run : undefined;
    ctx.reply({ cur: run ? (run.won ? Math.min(FX.floors, run.floor + 1) : run.floor) : 0, t: r.tries ?? 0 }, `${H}_panel`);
  });

  H_("start", async (ctx, o, r) => {
    if ((r.tries ?? 0) <= 0) return ctx.reply({ cur: 0, star: 0, add: [0, 0, 0] }, `${H}_start`);
    r.tries = (r.tries ?? 0) - 1;
    r.run = { floor: 1, star: 0, got: 0, add: [0, 0, 0], five: [] };
    await deps.save(o);
    ctx.reply(enter(r.run), `${H}_start`);
  });

  H_("go", async (ctx, o, r) => {
    const run = r.run;
    if (!run || run.over) return ctx.reply({ cur: 0, star: 0, add: [0, 0, 0] }, `${H}_go`);
    step(run);
    await deps.save(o);
    ctx.reply(enter(run), `${H}_go`);
  });

  H_("rand", (ctx, o, r) => {
    const roll = () => {
      let x = rng() * 100;
      for (let g = 0; g < FX.upChances.length; g++) if ((x -= FX.upChances[g]) < 0) return g;
      return 0;
    };
    ctx.reply({ add: [0, 1, 2].map((kind) => kind * 3 + roll()) }, `${H}_rand`);
  });

  H_("up", async (ctx, o, r) => {
    const run = r.run;
    const socket = Number(ctx.params.i) | 0;
    const t = Number(ctx.params.t) | 0;
    const { kind, grade } = upOf(socket);
    if (!run || !run.won || run.floor % 3 !== 0 || run.up || socket < 0 || socket > 8) return ctx.reply({ r: 0 }, `${H}_up`);
    if (t === 0) {
      if (run.star < FX.upPower[grade]) return ctx.reply({ r: 101 }, `${H}_up`);
      run.star -= FX.upPower[grade];
    } else {
      const price = t === 1 ? FX.upAppoint[grade] : FX.upXingbi[grade];
      if ((o.xingbi ?? 0) < price) return ctx.reply({ r: 101 }, `${H}_up`);
      o.xingbi = (o.xingbi ?? 0) - price;
      ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    }
    run.add[kind] += FX.upValues[kind][grade];
    run.up = true;
    await deps.save(o);
    ctx.reply({ r: 1 }, `${H}_up`);
  });

  H_("top", async (ctx, o) => {
    const rows = (await deps.top.get()).filter((x) => x.day === deps.today());
    const mine = rows.findIndex((x) => x.dd === o.name);
    ctx.reply({ r: mine + 1, top: rows.map((x, i) => ({ r: i + 1, dd: x.dd, nn: x.nn, f: x.f, s: x.s, e: x.e })) }, `${H}_top`);
  });

  addHandlerFight(world, H, async (ctx, owner) => {
    const o = owner as XSpaceOwner;
    const r = rec(o);
    const run = r.run;
    if (!run || run.over) return "你不在大战星空间中哦！";
    // Through the door of the floor won: the next floor (the client tells the server nothing of it).
    if (run.won) {
      step(run);
      await deps.save(o);
    }
    const door = Number(ctx.params.i) | 0;
    if (door < 0 || door > 2) return "这扇门后面没有亚比哦！";
    const race = FX.pets[run.floor - 1];
    let battle: Battle | undefined;
    const add = run.add.slice();
    return {
      race,
      level: levelOf(run.floor, door),
      asked: race,
      adjust: (b: Battle) => {
        battle = b;
        // 强化: 双攻 (攻击, 特攻), 双防 (防御, 特防) and 体力 (the floor's bar) on each of the bag's 亚比 that comes out;
        // the first one's 体力 now too.
        if (add.some(Boolean)) {
          b.mineAdd = [add[2], add[0], add[1], add[0], add[1], 0];
          b.mine.stats = b.mine.stats.map((v, i) => v + (b.mineAdd![i] ?? 0));
          b.mine.pet.hp += add[2];
        }
      },
      onWin: (x, t) => {
        const y = x as XSpaceOwner;
        const now = rec(y).run;
        if (!now || now.won || now.floor !== run.floor) return [];
        const got = powerOf(door, (battle?.turn ?? 0) + 1);
        now.won = true;
        now.star += got;
        now.got += got;
        now.five.push(got);
        const body: Record<string, unknown> = { now: got, cur: now.floor, sum: 0, rec: 0, bn: [] };
        const msgs: Msg[] = [];
        if (now.floor % 5 === 0) {
          const block = now.floor / 5;
          const sum = now.five.reduce((a, v) => a + v, 0);
          const before = rec(y).records![String(block)] ?? 0;
          body.sum = sum;
          body.rec = before;
          if (sum > before) {
            rec(y).records![String(block)] = sum;
            const [coins, exp] = FX.boxes[boxOf(sum)][block - 1];
            y.score = (y.score ?? 0) + coins;
            if (y.robot) y.robot.exp += exp;
            else y.helloExp = (y.helloExp ?? 0) + exp;
            body.bn = [{ type: 100, id: 0, num: coins }, { type: 101, id: 0, num: exp }];
            msgs.push(["onScoreUpdated", { score: y.score }]);
          }
        }
        if (now.floor >= FX.floors) now.over = true;
        // The 排行榜: the best floor reached, then 星能 (kept when beaten).
        const best = rec(y).best;
        if (!best || now.floor > best.f || (now.floor === best.f && now.got > best.s)) {
          rec(y).best = { f: now.floor, s: now.got };
          const row = { f: now.floor, s: now.got };
          const e = battleEff(y, t);
          const day = deps.today();
          void deps.top.update((rows) =>
            [...rows.filter((z) => z.day === day && z.dd !== y.name), { day, dd: y.name, nn: y.name, ...row, e }]
              .sort((a, b) => b.f - a.f || b.s - a.s)
              .slice(0, FX.topSize),
          );
        }
        return [[`${H}_win`, body], ...msgs];
      },
    };
  });
}
