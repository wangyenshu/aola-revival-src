// 地盘争夺赛 (January 2013: activityres/activity130103/zillionaire2panel and its game game/zillionaire2, the
// 2013 GameTable's GAME_ZILLIONAIRE2) for the 2013 server: "大名鼎鼎的雷克队长驾到！…想让它成为你的伙伴，
// 快来一场地盘争夺赛吧！" A board game against 雷克战队; won, a 宝箱 ("没想到你居然赢了！给你个机会开宝箱，让我成
// 为你的伙伴吧！"): a 亚比球, or the 超级奖励, 雷克 or 小海兽 to be caught ("哇噻！！开到超级奖励哦！快把TA抓住
// 吧！"). HolidayExtension:
//
//   0104domain_start {}          a game begun (nothing is answered)
//   0104domain_buy {index, num}  -> {res}   道具 for 1 星币 each (0 炸弹, 1 路障, 2 清除机器人; the game keeps them)
//   0104domain_win {}            -> {catch, bn, res}   the 宝箱: catch 1 雷克, 2 小海兽 (then a fight to catch it),
//        else bn its 亚比球; res the 战队's words (战队 is not in this world)
//   startFight(99, {handler: "domainBattle", index}): the 亚比 of the 超级奖励, to be caught (once for each 宝箱
//        that gave it)
//
// The 2013 server is lost. RECONSTRUCTED: what a 宝箱 holds and how often, the levels of 雷克 and 小海兽, a
// game's least length and the 宝箱 a day.

import { addHandlerFight, type Battle } from "./battle.ts";
import type { PetOwner } from "./pets.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";
const C = "0104domain";

export const DOMAIN = {
  toolPrice: 1,
  /** A game's least length (s) before its win counts, the 宝箱 a day. */
  minSec: 60,
  daily: 10,
  /** The 超级奖励: 雷克 (1) and 小海兽 (2), their chance and level. */
  catches: [
    { race: 1373, chance: 0.05, level: 20 },
    { race: 708, chance: 0.1, level: 20 },
  ],
  /** The 亚比球 otherwise: 普通 (32) ×5, 中级 (67) ×3, 高级 (68) ×2, 百分百 (64) ×1, by weight. */
  balls: [
    { id: 32, num: 5, weight: 50 },
    { id: 67, num: 3, weight: 30 },
    { id: 68, num: 2, weight: 15 },
    { id: 64, num: 1, weight: 5 },
  ],
};

export interface DomainRec {
  day?: string;
  /** 宝箱 opened today. */
  won?: number;
  /** The game begun (ms). */
  started?: number;
  /** A 超级奖励 to be caught (1 雷克, 2 小海兽). */
  catch?: number;
}
export interface DomainOwner extends PetOwner {
  items?: Record<string, Record<string, number>>;
  xingbi?: number;
  domain?: DomainRec;
}
export interface DomainDeps {
  load(ctx: XtContext): Promise<DomainOwner>;
  save(o: PetOwner): Promise<void>;
  today(): string;
  now(): number;
  rng?: () => number;
}

const int = (v: unknown) => Math.trunc(Number(v) || 0);

export function installDomain(world: World, deps: DomainDeps): void {
  const rng = deps.rng ?? Math.random;
  const rec = (o: DomainOwner): DomainRec => {
    const r = (o.domain ??= {});
    if (r.day !== deps.today()) Object.assign(r, { day: deps.today(), won: 0 });
    return r;
  };

  world.xt(`${H}.${C}_start`, async (ctx) => {
    const o = await deps.load(ctx);
    rec(o).started = deps.now();
    await deps.save(o);
  });
  world.xt(`${H}.${C}_buy`, async (ctx) => {
    const o = await deps.load(ctx);
    const i = int(ctx.params.index);
    const n = Math.min(99, Math.max(0, int(ctx.params.num)));
    if (i < 0 || i > 2 || n <= 0) return ctx.reply({ res: 0 }, `${C}_buy`);
    const cost = n * DOMAIN.toolPrice;
    if ((o.xingbi ?? 0) < cost) return ctx.reply({ res: 101 }, `${C}_buy`);
    o.xingbi = (o.xingbi ?? 0) - cost;
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    ctx.reply({ res: 1 }, `${C}_buy`);
  });
  world.xt(`${H}.${C}_win`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const begun = r.started;
    r.started = undefined;
    // A game won: begun long enough ago, within the day's 宝箱.
    if (begun === undefined || deps.now() - begun < DOMAIN.minSec * 1000 || (r.won ?? 0) >= DOMAIN.daily) {
      await deps.save(o);
      return ctx.reply({ catch: 0, bn: [], res: "" }, `${C}_win`);
    }
    r.won = (r.won ?? 0) + 1;
    let roll = rng();
    for (let k = 0; k < DOMAIN.catches.length; k++) {
      if (roll < DOMAIN.catches[k].chance) {
        r.catch = k + 1;
        await deps.save(o);
        return ctx.reply({ catch: k + 1, bn: [], res: "" }, `${C}_win`);
      }
      roll -= DOMAIN.catches[k].chance;
    }
    const total = DOMAIN.balls.reduce((a, b) => a + b.weight, 0);
    let w = rng() * total;
    const ball = DOMAIN.balls.find((b) => (w -= b.weight) < 0) ?? DOMAIN.balls[0];
    const items = ((o.items ??= {})["2"] ??= {});
    items[String(ball.id)] = Math.min(9999, (items[String(ball.id)] ?? 0) + ball.num);
    await deps.save(o);
    ctx.reply({ amount: `2_${ball.id}_0_${ball.num}` }, "onAmountUpdated");
    ctx.reply({ catch: 0, bn: [{ type: 2, id: ball.id, num: ball.num }], res: "" }, `${C}_win`);
  });
  // The 超级奖励's fight (BeforeCatchPanel: startFight 99, handler domainBattle): to be caught.
  addHandlerFight(world, "domainBattle", async (ctx, owner) => {
    const o = owner as DomainOwner;
    const r = rec(o);
    const k = int(ctx.params.index);
    const c = DOMAIN.catches[k - 1];
    if (!c || r.catch !== k) return "这个挑战现在还不能进行哦！";
    r.catch = undefined;
    await deps.save(o);
    return { race: c.race, level: c.level, adjust: (b: Battle) => void (b.canCatch = true) };
  });
}

