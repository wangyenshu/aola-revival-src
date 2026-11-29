// 密语魔法教室's 魔法脆脆多 (July 2013, 卡夫's 王子密语学院: scene/kafu/magicclass and its game game/magicccd,
// the later GameTable's GAME_MAGICCCD 67) for the 2013 server: "盖起高高的魔法饼干，为王子收集密语魔法". Each
// 饼干 that stays on the tower is one 密语魔法 (the game's population: three levels of 10, 15 and 20, so
// 45 at most), and the 密语魔法 buy the 密语魔法换大礼 (its ChangePanel: 60 for 晶币 ×111, 100 for 摇摇果
// ×1, 120 for 小鹿 ×1). HolidayExtension:
//
//   130712kafu_game1 {}               -> {game}   games left today ("今天还能进入 N 次")
//   130712kafu_start1 {}              -> {suc}    a game begun (false: "你今天已经没有游戏次数了")
//   130712kafu_end1 {num}             -> {suc}    its 饼干 kept as 密语魔法 (false: "小朋友不要作弊")
//   130712kafu_token {}               -> {token}  the 密语魔法 one has
//   130712kafu_exchange1 {index}      -> {suc, bn}   a 大礼, for its 密语魔法
//   2013kafuka_KFSCENELOG {scene}     (no answer) 王子密语学院's room says it was entered: a count kept by
//                                      the 2013 server, nothing the game waits for
//
// 摇摇果 is item 419 (摇摇果实), 小鹿 the zoo's 小小鹿 (a baby of race 40: 10040), whose picture it is.
// The 2013 server is lost. RECONSTRUCTED: the games a day, a game's least length, the 密语魔法 spent by
// an exchange (the panel asks the count again after one).

import { MONEY_MAX } from "./money.ts";
import type { XtContext, World } from "./server.ts";
import { ANIMAL_TYPE, BABY_BASE, animalsOwned } from "./zoo.ts";

const H = "HolidayExtension";
const C = "130712kafu";

export const MAGICCCD = {
  daily: 5,
  /** The most 饼干 a game keeps (LevelConfig's floors 10, 15, 20), and a game's least length (s). */
  maxNum: 45,
  minSec: 10,
  /** The 大礼: its price in 密语魔法 and what it is. */
  gifts: [
    { cost: 60, type: 100, id: -1, num: 111 },
    { cost: 100, type: 2, id: 419, num: 1 },
    { cost: 120, type: 12, id: BABY_BASE + 40, num: 1 },
  ],
};

export interface MagicClassRec {
  day?: string;
  /** Games begun today. */
  played?: number;
  /** The game begun (ms). */
  started?: number;
  /** 密语魔法. */
  token?: number;
}
export interface MagicClassOwner {
  score?: number;
  items?: Record<string, Record<string, number>>;
  magicClass?: MagicClassRec;
}
export interface MagicClassDeps {
  load(ctx: XtContext): Promise<MagicClassOwner>;
  save(o: MagicClassOwner): Promise<void>;
  today(): string;
  now(): number;
}

const int = (v: unknown) => Math.trunc(Number(v) || 0);

export function installMagicClass(world: World, deps: MagicClassDeps): void {
  const rec = (o: MagicClassOwner): MagicClassRec => {
    const r = (o.magicClass ??= {});
    if (r.day !== deps.today()) Object.assign(r, { day: deps.today(), played: 0, started: undefined });
    return r;
  };
  const left = (r: MagicClassRec) => Math.max(0, MAGICCCD.daily - (r.played ?? 0));

  world.xt(`${H}.2013kafuka_KFSCENELOG`, () => {});
  world.xt(`${H}.${C}_game1`, async (ctx) => {
    const o = await deps.load(ctx);
    ctx.reply({ game: left(rec(o)) }, `${C}_game1`);
  });
  world.xt(`${H}.${C}_start1`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if (left(r) <= 0) return ctx.reply({ suc: false }, `${C}_start1`);
    r.played = (r.played ?? 0) + 1;
    r.started = deps.now();
    await deps.save(o);
    ctx.reply({ suc: true }, `${C}_start1`);
  });
  world.xt(`${H}.${C}_end1`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const num = int(ctx.params.num);
    const begun = r.started;
    // A game begun today, long enough ago, its count one the game can make.
    if (begun === undefined || deps.now() - begun < MAGICCCD.minSec * 1000 || num < 0 || num > MAGICCCD.maxNum) {
      return ctx.reply({ suc: false }, `${C}_end1`);
    }
    r.started = undefined;
    r.token = Math.min(9999, (r.token ?? 0) + num);
    await deps.save(o);
    ctx.reply({ suc: true }, `${C}_end1`);
  });
  world.xt(`${H}.${C}_token`, async (ctx) => {
    const o = await deps.load(ctx);
    ctx.reply({ token: rec(o).token ?? 0 }, `${C}_token`);
  });
  world.xt(`${H}.${C}_exchange1`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const g = MAGICCCD.gifts[int(ctx.params.index)];
    if (!g || (r.token ?? 0) < g.cost) return ctx.reply({ suc: false, bn: [] }, `${C}_exchange1`);
    r.token = (r.token ?? 0) - g.cost;
    if (g.type === 100) {
      o.score = Math.min(MONEY_MAX, (o.score ?? 0) + g.num);
      ctx.reply({ score: o.score }, "onScoreUpdated");
    } else {
      const bag = g.type === 12 ? animalsOwned(o as Parameters<typeof animalsOwned>[0]) : ((o.items ??= {})[String(g.type)] ??= {});
      bag[String(g.id)] = (bag[String(g.id)] ?? 0) + g.num;
      ctx.reply({ amount: `${g.type === 12 ? ANIMAL_TYPE : g.type}_${g.id}_0_${g.num}` }, "onAmountUpdated");
    }
    await deps.save(o);
    ctx.reply({ suc: true, bn: [{ type: g.type, id: g.id, num: g.num }] }, `${C}_exchange1`);
  });
}
