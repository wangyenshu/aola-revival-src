// M7星云's return (December 2012: "回归M7星云，战胜双侠，就可以获得它们的亚比蛋喽！", 奥拉周刊 124) for the 2013
// server: 唤醒传说斗士 and the 黑化星宇侠's 封印, the activities of 古代遗迹 of January 2012 put up again
// (the bar's M7 panel, bariconpanels/msevenactivitypanel, sends one to 古代遗迹 for them), on their
// panels (activityres/msevenactivitypanel, the copy of its June 2013 re-run; activityres/
// msevenchallenge of May 2012) and PeriodicActiveExtension:
//
// 唤醒传说斗士 ("注入10次能量就可以让小黑侠进化为传说斗士"): 光之能量 (489) put into one of the four 宇宙侠,
// 5 a time, ten times; then a 小黑侠 (779) of Lv30 or more, first in the bag, becomes it at Lv1:
//   m7sc_2 {}       -> {lt, ei, doo}   the 冷却 left (seconds), each 宇宙侠's energy [{Type, Count}]
//        (0 怒风侠, 1 爆裂侠, 2 霸气侠, 3 天辉侠: only a 蓝宝骑士 may fill 天辉侠's), doo 0 when the day's
//        光之能量 may be taken ("小奥拉每天都可以领取10个光之能量哦！")
//   m7sc_3 {t}      -> {res, nx}   5 光之能量 put in (res 0) and the 冷却 begun (nx: its minutes)
//   m7sc_1 {}       -> {lt1}   the 冷却 left
//   m7sc_4 {}       -> {res}   the 冷却 ended with 星币 ("星币加速"), one a minute left (1, 101 short)
//   m7sc_5 {t, pi}  -> {res}   the 小黑侠 pi becomes the 宇宙侠 t (its energy back to 0)
//   m7sc_6 {}       -> {r}     the day's 10 光之能量 (光之赠礼)
// More 光之能量: "想要更多的光之能量，就去击败小黑侠吧！" (one a win: planetacts.ts WILD_DROPS).
//
// 黑化星宇侠's 封印 ("只要战胜黑化星宇侠，就能解除封印，获得亚比蛋"):
//   m7sc_11 {}      -> {res}   the day's tries left (3)
//   startFight(30) (54_22 type 30): 黑化星宇侠 (901) for 5 光之能量, a try; a win brings 小星侠's egg (900)
//   m7sc_13 {}      -> {res}   the egg for 150 星币 ("星币强大的力量可以清除星宇侠的黑化封印")
//
// The 2012 server is lost. RECONSTRUCTED: the 冷却 (10 minutes), 黑化星宇侠's level (Lv50), the
// energy and tries counted by the day, one 光之能量 a 小黑侠 beaten.

import { addActFight, type Msg } from "./battle.ts";
import { evolveAtLevel1 } from "./exchanges.ts";
import { followVar, type PetOwner, type PetTables } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";

const PA = "PeriodicActiveExtension";

export const M7 = {
  energy: 489,
  perInject: 5,
  full: 10,
  cooldownMin: 10,
  dailyGift: 10,
  /** The four 宇宙侠 by the panel's index (OUT_MAN_NAME: 怒风侠, 爆裂侠, 霸气侠, 天辉侠). */
  forms: [782, 781, 783, 780],
  vipOnly: 3,
  from: 779,
  fromLevel: 30,
  star: { race: 901, level: 50, egg: 900, tries: 3, price: 150, fight: 30 },
};

export interface M7Rec {
  energy?: number[];
  /** The 冷却's end (ms on the game clock). */
  coolUntil?: number;
  day?: string;
  gift?: boolean;
  tries?: number;
}
export interface M7Owner extends PetOwner {
  items?: Record<string, Record<string, number>>;
  xingbi?: number;
  vip?: boolean;
  mseven?: M7Rec;
}
export interface M7Deps {
  load(ctx: XtContext): Promise<M7Owner>;
  save(o: PetOwner): Promise<void>;
  tables(): Promise<PetTables>;
  today(): string;
  now(): number;
}

export function installMSeven(world: World, deps: M7Deps): void {
  const rec = (o: M7Owner) => {
    const r = (o.mseven ??= {});
    if (r.day !== deps.today()) {
      r.day = deps.today();
      r.gift = false;
      r.tries = 0;
    }
    r.energy ??= [0, 0, 0, 0];
    return r;
  };
  const bag = (o: M7Owner) => ((o.items ??= {})["2"] ??= {});
  const cool = (r: M7Rec) => Math.max(0, Math.ceil(((r.coolUntil ?? 0) - deps.now()) / 1000));
  const takeEnergy = (o: M7Owner, n: number): Msg | null => {
    const b = bag(o);
    if ((b[String(M7.energy)] ?? 0) < n) return null;
    b[String(M7.energy)] -= n;
    if (!b[String(M7.energy)]) delete b[String(M7.energy)];
    return ["onAmountUpdated", { amount: `2_${M7.energy}_0_${-n}` }];
  };

  world.xt(`${PA}.m7sc_2`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    ctx.reply({ lt: cool(r), ei: r.energy!.map((Count, Type) => ({ Type, Count })), doo: r.gift ? 1 : 0 }, "m7sc_2");
  });
  world.xt(`${PA}.m7sc_1`, async (ctx) => {
    const r = rec(await deps.load(ctx));
    ctx.reply({ lt1: cool(r) }, "m7sc_1");
  });
  world.xt(`${PA}.m7sc_3`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const t = Math.trunc(Number(ctx.params.t));
    if (!(t >= 0 && t < M7.forms.length) || r.energy![t] >= M7.full || cool(r) > 0 || (t === M7.vipOnly && !o.vip)) return ctx.reply({ res: 1 }, "m7sc_3");
    const msg = takeEnergy(o, M7.perInject);
    if (!msg) return ctx.reply({ res: 2 }, "m7sc_3");
    r.energy![t] += 1;
    r.coolUntil = r.energy![t] >= M7.full ? 0 : deps.now() + M7.cooldownMin * 60_000;
    await deps.save(o);
    ctx.reply(msg[1], msg[0]);
    ctx.reply({ res: 0, nx: r.coolUntil ? M7.cooldownMin : 0 }, "m7sc_3");
  });
  world.xt(`${PA}.m7sc_4`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const left = cool(r);
    if (left <= 0) return ctx.reply({ res: 1 }, "m7sc_4");
    const price = Math.floor(left / 60) + 1;
    if ((o.xingbi ?? 0) < price) return ctx.reply({ res: 101 }, "m7sc_4");
    o.xingbi = (o.xingbi ?? 0) - price;
    r.coolUntil = 0;
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    ctx.reply({ res: 1 }, "m7sc_4");
  });
  world.xt(`${PA}.m7sc_5`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const t = Math.trunc(Number(ctx.params.t));
    const pet = (o.pets ?? []).find((p) => p.id === Number(ctx.params.pi));
    if (!(t >= 0 && t < M7.forms.length) || r.energy![t] < M7.full || !pet || pet.race !== M7.from || pet.level < M7.fromLevel) return ctx.reply({}, "m7sc_5");
    const tables = await deps.tables();
    evolveAtLevel1(tables, pet, M7.forms[t]);
    r.energy![t] = 0;
    await deps.save(o);
    if ((o as { followPet?: number }).followPet === pet.id) world.setUserVarOnce(ctx.session, "p", followVar(pet));
    ctx.reply({ res: 1 }, "m7sc_5");
  });
  world.xt(`${PA}.m7sc_6`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if (r.gift) return ctx.reply({ r: false }, "m7sc_6");
    r.gift = true;
    const b = bag(o);
    b[String(M7.energy)] = (b[String(M7.energy)] ?? 0) + M7.dailyGift;
    await deps.save(o);
    ctx.reply({ amount: `2_${M7.energy}_0_${M7.dailyGift}` }, "onAmountUpdated");
    ctx.reply({ r: true }, "m7sc_6");
  });

  // ------------------------------------------------------------------ 黑化星宇侠
  world.xt(`${PA}.m7sc_11`, async (ctx) => {
    const r = rec(await deps.load(ctx));
    ctx.reply({ res: Math.max(0, M7.star.tries - (r.tries ?? 0)) }, "m7sc_11");
  });
  // (The panel names m7sc_12 for the energy, which the fight takes itself.)
  world.xt(`${PA}.m7sc_12`, (ctx) => ctx.reply({ res: true }, "m7sc_12"));
  addActFight(world, M7.star.fight, async (ctx, owner) => {
    const o = owner as M7Owner;
    const r = rec(o);
    if ((r.tries ?? 0) >= M7.star.tries) return "你今天已经挑战3次了，明天再来吧！";
    const msg = takeEnergy(o, M7.perInject);
    if (!msg) return "挑战黑化星宇侠需要消耗5个光之能量，再去消灭小黑侠，收集光之能量吧！";
    r.tries = (r.tries ?? 0) + 1;
    await deps.save(o);
    ctx.reply(msg[1], msg[0]);
    return { race: M7.star.race, level: M7.star.level, onWin: (w) => eggNow(w as M7Owner, M7.star.egg) };
  });
  world.xt(`${PA}.m7sc_13`, async (ctx) => {
    const o = await deps.load(ctx);
    if ((o.xingbi ?? 0) < M7.star.price) return ctx.reply({ res: false }, "m7sc_13");
    o.xingbi = (o.xingbi ?? 0) - M7.star.price;
    const msgs = eggNow(o, M7.star.egg);
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    for (const [c, b] of msgs) ctx.reply(b, c);
    ctx.reply({ res: true }, "m7sc_13");
  });
}
