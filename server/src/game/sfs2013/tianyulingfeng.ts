// 天羽凌风 (21 February 2014, 奥拉之树's "aolatree_tylf_0220"; activityres/activity140220/tianyulingfeng/
// tianyulingfengchallengepanel, the copy of 2016) for the 2013 server, HolidayExtension (the client's
// TianYuLingFengChallengeClient, CMD_HEAD "Act140221TianYuLingFengChallenge"):
//
//   _1 {}    -> {st, lc, g}   st "a,b,c": the three 挑战 (0 not open, 1 open, 2 passed: 凌风, 圣羽凌风, 凌风·翼龙态);
//                             lc: 凌风·翼龙态's tries left today (5); g: the second 凌风 taken
//   _2 {t}   -> {res}         星币通关 of a 挑战 (56, 128, 168 星币; the services 2221–2223)
//   _3 {}    -> {bn}          "领取第二只凌风" (its button the 2016 copy moved off the panel: "现在不要了")
//   startFight(99, {handler: "Fight140221TianYuLingFeng", t, i, ns})
//        t 0: "一场战斗战胜凌风3次即可通过挑战。凌风会愈战愈勇，越少回合战胜凌风，下次出场的凌风等级越低"
//             (LV50~; i the 凌风 of the three, the client starting the next at each win)
//        t 1: 圣羽凌风, "每回合会提升速度一级"
//        t 2: 凌风·翼龙态, "每回合会提升速度一级"; won: "完成三大挑战，即可获得圣羽凌风亚比蛋！" (the egg 1961)
//
// The 2014 server is lost. RECONSTRUCTED: the levels (凌风 Lv50 and two more for each round the chain has
// taken, at most 100; 圣羽凌风 Lv70; 凌风·翼龙态 圣羽凌风 at Lv100), the second 凌风 (its egg once, after the
// three). Not reproduced: 圣羽凌风's "每10回合，若速度比对方快，则会恢复属性" and 翼龙态's "速度到达极限（正6级），
// 每次攻击附带500点固定伤害"; its film of the last win (tianyulingfengfinalfightwinmc) is lost.

import { addHandlerFight, type Battle, type Msg } from "./battle.ts";
import type { PetOwner } from "./pets.ts";
import type { World, XtContext } from "./server.ts";
import { eggNow } from "./sevenstar.ts";

const H = "HolidayExtension";
const C = "Act140221TianYuLingFengChallenge";

export const TYLF: {
  egg: number; prices: number[]; tries: number; chain: number;
  lingfeng: { race: number; level: number; perRound: number };
  holy: { race: number; level: number }; dragon: { race: number; level: number };
  speedUp: NonNullable<NonNullable<Battle["boss"]>["upEvery"]>;
} = {
  egg: 1961,
  prices: [56, 128, 168],
  tries: 5,
  chain: 3,
  lingfeng: { race: 1961, level: 50, perRound: 2 },
  holy: { race: 1962, level: 70 },
  dragon: { race: 1962, level: 100 },
  /** "每回合会提升速度一级" (the stage's own line tells it). */
  speedUp: { every: 1, stats: ["spd"], delta: 1, words: "" },
};

export interface TYLFRec {
  st: number[];
  /** 凌风's chain: the next of the three to win, and the rounds it has taken. */
  next?: number;
  rounds?: number;
  day?: string;
  used?: number;
  g?: boolean;
}

export interface TYLFOwner extends PetOwner {
  tylf?: TYLFRec;
  xingbi?: number;
  items?: Record<string, Record<string, number>>;
}

export interface TYLFDeps {
  load(ctx: XtContext): Promise<TYLFOwner>;
  save(o: PetOwner): Promise<void>;
  today(): string;
}

export const tylfOf = (o: TYLFOwner): TYLFRec => (o.tylf ??= { st: [1, 0, 0] });

/** A 挑战 passed: the next opens; the last gives the egg. */
export function pass(o: TYLFOwner, t: number): Msg[] {
  const r = tylfOf(o);
  if (r.st[t] === 2) return [];
  r.st[t] = 2;
  if (t + 1 < r.st.length && r.st[t + 1] === 0) r.st[t + 1] = 1;
  return t === 2 ? eggNow(o, TYLF.egg) : [];
}

export function installTianYuLingFeng(world: World, deps: TYLFDeps): void {
  const left = (r: TYLFRec) => {
    if (r.day !== deps.today()) {
      r.day = deps.today();
      r.used = 0;
    }
    return Math.max(0, TYLF.tries - (r.used ?? 0));
  };
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [c, b] of msgs) ctx.reply(b, c);
  };

  world.xt(`${H}.${C}_1`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = tylfOf(o);
    const lc = left(r);
    await deps.save(o);
    ctx.reply({ st: r.st.join(","), lc, g: !!r.g }, `${C}_1`);
  });

  world.xt(`${H}.${C}_2`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = tylfOf(o);
    const t = Number(ctx.params.t);
    if (!(t in TYLF.prices) || r.st[t] !== 1) return ctx.reply({ res: 0 }, `${C}_2`);
    if ((o.xingbi ?? 0) < TYLF.prices[t]) return ctx.reply({ res: 0 }, `${C}_2`);
    o.xingbi = (o.xingbi ?? 0) - TYLF.prices[t];
    const msgs: Msg[] = [["onXingBiUpdate", { xingbi: o.xingbi }], ...pass(o, t)];
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 1 }, `${C}_2`);
  });

  world.xt(`${H}.${C}_3`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = tylfOf(o);
    if (r.g || r.st[2] !== 2) return ctx.reply({ bn: [] }, `${C}_3`);
    r.g = true;
    const msgs = eggNow(o, TYLF.egg);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ bn: [{ type: 102, id: TYLF.egg, num: 1 }] }, `${C}_3`);
  });

  addHandlerFight(world, "Fight140221TianYuLingFeng", async (ctx, owner) => {
    const o = owner as TYLFOwner;
    const r = tylfOf(o);
    const t = Number(ctx.params.t);
    if (r.st[t] !== 1) return r.st[t] === 2 ? "你已经通过这个挑战了哦！" : "还没有开启这个挑战哦！";
    if (t === 0) {
      // The three 凌风 of one 挑战: the first starts the chain; each next is the one after the last won.
      const i = Number(ctx.params.i) | 0;
      if (i === 0) {
        r.next = 0;
        r.rounds = 0;
      } else if (i !== r.next) return "请重新开始凌风挑战吧！";
      let battle: Battle | undefined;
      const lf = TYLF.lingfeng;
      return {
        race: lf.race,
        level: Math.min(100, lf.level + lf.perRound * (r.rounds ?? 0)),
        adjust: (b: Battle) => void (battle = b),
        onWin: (w: PetOwner) => {
          const x = tylfOf(w as TYLFOwner);
          x.rounds = (x.rounds ?? 0) + (battle?.turn ?? 0) + 1;
          x.next = i + 1;
          if (x.next < TYLF.chain) return [];
          x.next = 0;
          x.rounds = 0;
          return pass(w as TYLFOwner, 0);
        },
        onLose: (w: PetOwner) => {
          const x = tylfOf(w as TYLFOwner);
          x.next = 0;
          x.rounds = 0;
          return [];
        },
      };
    }
    if (t === 1) {
      return {
        race: TYLF.holy.race,
        level: TYLF.holy.level,
        boss: { upEvery: TYLF.speedUp },
        onWin: (w: PetOwner) => pass(w as TYLFOwner, 1),
      };
    }
    if (t === 2) {
      if (left(r) <= 0) return "今天的挑战次数已经用完了，明天再来吧！";
      r.used = (r.used ?? 0) + 1;
      await deps.save(o);
      return {
        race: TYLF.dragon.race,
        level: TYLF.dragon.level,
        boss: { upEvery: TYLF.speedUp },
        onWin: (w: PetOwner) => pass(w as TYLFOwner, 2),
      };
    }
    return "没有这个挑战哦！";
  });
}
