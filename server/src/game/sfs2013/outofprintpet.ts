// 绝版狂欢 (July 2013: activityres/activity130704/outofprintpet, its file of December 2016) for the 2013 server. "快来收集食物喂
// 绝版亚比吧！ 吃饱了，亚比就和你回家哦！": a 60-second game in the panel, a claw (空格) catching the food that lies about, each
// food the one of an 亚比; its bar full (15 foods, 50 for the fifth), the 亚比's egg:
//   0 小雪鹿 187, 1 蓬蓬松鼠 1174, 2 小铃铛 285, 3 飞飞龙 1355 (飞羽龙 at Lv40), 4 火云牛斗士's 圈圈牛 412, 5 哈根拳手 761.
// The fifth: the copy of 2016 shows and names there 圣诞迷猴 (a 亚比 of December 2016), but its 带回家 panel still names
// it 火云牛斗士 (OPPGetPetPanel's fifth frame), the 2013 one; the panel shows it again (PanelPatches), and gives its egg.
//   HolidayExtension 20130705_JB1 {} -> {cd, times, scls}      the rest left (seconds), today's games left, the six bars
//   HolidayExtension 20130705_JB7 {}                           a game begun (unanswered)
//   HolidayExtension 20130705_JB2 {}                           its end (unanswered): the rest, 180 seconds (CDDELAY)
//   HolidayExtension 20130705_JB3 {index} -> {res, newscl, eggres, bn}   a food caught; its bar full: the egg, the bar
//        emptied (the client shows newscl full, then empties it itself)
//   HolidayExtension 20130705_JB4 {} -> {buyres}               the rest for 星币: its minutes / 2 + 1 (OPPBuyCDPanel)
//   HolidayExtension 20130705_JB5 {} -> {buyres}               a game more for 5 星币 (OPPBuyGameTime)
//   HolidayExtension 20130705_JB6 {index} -> {eggres, bn}      the 带回家 of a full bar (its panel no longer sends it)
//
// The 2013 server is lost. RECONSTRUCTED: five games a day; a game's foods (40 at most) counted from its beginning for ten
// minutes: its 60 seconds start after its films (教学 the first time, then 开始), and it can be paused.

import type { Msg } from "./battle.ts";
import type { PetOwner } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";
const C = "20130705";

export const OUT_OF_PRINT = {
  eggs: [187, 1174, 285, 1355, 412, 761],
  need: [15, 15, 15, 15, 50, 15],
  games: 5,
  window: 600,
  catches: 40,
  rest: 180,
  gamePrice: 5,
};

export interface OutOfPrintRec {
  scls?: number[];
  day?: string;
  /** Today's games begun and bought. */
  played?: number;
  bought?: number;
  /** When the rest ends and when the game began (ms). */
  restUntil?: number;
  since?: number;
  caught?: number;
}

export interface OutOfPrintOwner extends PetOwner {
  xingbi?: number;
  items?: Record<string, Record<string, number>>;
  outOfPrint?: OutOfPrintRec;
}

export interface OutOfPrintDeps {
  load(ctx: XtContext): Promise<OutOfPrintOwner>;
  save(o: PetOwner): Promise<void>;
  today(): string;
  now(): number;
}

const send = (ctx: XtContext, msgs: Msg[]) => {
  for (const [c, b] of msgs) ctx.reply(b, c);
};

export function installOutOfPrint(world: World, deps: OutOfPrintDeps): void {
  const P = OUT_OF_PRINT;
  const rec = (o: OutOfPrintOwner): OutOfPrintRec => {
    const r = (o.outOfPrint ??= {});
    if (r.day !== deps.today()) {
      r.day = deps.today();
      r.played = 0;
      r.bought = 0;
    }
    return r;
  };
  const scls = (r: OutOfPrintRec) => P.need.map((_, i) => r.scls?.[i] ?? 0);
  const left = (r: OutOfPrintRec) => Math.max(0, P.games + (r.bought ?? 0) - (r.played ?? 0));
  const rest = (r: OutOfPrintRec) => Math.max(0, Math.ceil(((r.restUntil ?? 0) - deps.now()) / 1000));
  const playing = (r: OutOfPrintRec) => r.since !== undefined && deps.now() - r.since <= P.window * 1000;
  /** Bar i full: its egg, the bar emptied. */
  const full = (o: OutOfPrintOwner, r: OutOfPrintRec, i: number): { msgs: Msg[]; bn: { type: number; id: number; num: number }[] } => {
    (r.scls = scls(r))[i] = 0;
    return { msgs: eggNow(o, P.eggs[i]), bn: [{ type: 5, id: P.eggs[i], num: 1 }] };
  };
  const index = (ctx: XtContext) => {
    const i = Number(ctx.params.index);
    return Number.isInteger(i) && i >= 0 && i < P.eggs.length ? i : -1;
  };

  world.xt(`${H}.${C}_JB1`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    await deps.save(o);
    ctx.reply({ cd: rest(r), times: left(r), scls: scls(r) }, `${C}_JB1`);
  });

  world.xt(`${H}.${C}_JB7`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if (left(r) <= 0 || rest(r) > 0 || playing(r)) return;
    r.played = (r.played ?? 0) + 1;
    r.since = deps.now();
    r.caught = 0;
    await deps.save(o);
  });

  world.xt(`${H}.${C}_JB2`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if (r.since === undefined) return;
    delete r.since;
    r.restUntil = deps.now() + P.rest * 1000;
    await deps.save(o);
  });

  world.xt(`${H}.${C}_JB3`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const i = index(ctx);
    if (i < 0 || !playing(r) || (r.caught ?? 0) >= P.catches) return ctx.reply({ res: false }, `${C}_JB3`);
    r.caught = (r.caught ?? 0) + 1;
    const s = (r.scls = scls(r));
    s[i] = Math.min(P.need[i], s[i] + 1);
    if (s[i] < P.need[i]) {
      await deps.save(o);
      return ctx.reply({ res: true, newscl: s[i], eggres: false, bn: [] }, `${C}_JB3`);
    }
    const { msgs, bn } = full(o, r, i);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: true, newscl: P.need[i], eggres: true, bn }, `${C}_JB3`);
  });

  world.xt(`${H}.${C}_JB6`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const i = index(ctx);
    if (i < 0 || scls(r)[i] < P.need[i]) return ctx.reply({ eggres: false, bn: [] }, `${C}_JB6`);
    const { msgs, bn } = full(o, r, i);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ eggres: true, bn }, `${C}_JB6`);
  });

  /** 星币 spent: 1 bought, 0 not. */
  const buy = async (ctx: XtContext, cmd: string, price: (r: OutOfPrintRec) => number, then: (r: OutOfPrintRec) => void) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const p = price(r);
    if (p <= 0 || (o.xingbi ?? 0) < p) return ctx.reply({ buyres: 0 }, `${C}_${cmd}`);
    o.xingbi = (o.xingbi ?? 0) - p;
    then(r);
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    ctx.reply({ buyres: 1 }, `${C}_${cmd}`);
  };
  world.xt(`${H}.${C}_JB4`, (ctx) =>
    buy(ctx, "JB4", (r) => (rest(r) > 0 ? Math.floor(rest(r) / 120) + 1 : 0), (r) => void delete r.restUntil),
  );
  world.xt(`${H}.${C}_JB5`, (ctx) => buy(ctx, "JB5", () => P.gamePrice, (r) => void (r.bought = (r.bought ?? 0) + 1)));
}
