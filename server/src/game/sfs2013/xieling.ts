// 魔戒邪灵 (April 2013, again from September 2013: "挑战成功则获得魔戒邪灵的亚比蛋！") for the 2013
// server, on its panel (activityres/activity130425/xielingboss/xielingbosspanel, opened by 魔戒大殿's
// btnBoss) and HolidayExtension:
//   20130426_XL1 {} -> {time, win, istime}   the day's tries left, beaten already, the activity open
//   20130426_XL3 {} -> {buyR}   its egg for 200 星币 (1; 12 "你今天已经达到消费上限")
//   startFight(99, {handler: "holiday.xielingboss20130426"}): 魔戒邪灵 (1541); won, 魔戒幼灵's egg (1540)
// The panel's 千日券 (763, its April run's 20130426_XL2) is no longer shown by it.
// The 2013 server is lost. RECONSTRUCTED: 魔戒邪灵's level (Lv80), one egg (won or bought).

import { addHandlerFight } from "./battle.ts";
import type { PetOwner } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";

export const XIELING = { race: 1541, level: 80, egg: 1540, daily: 5, price: 200 };

export interface XieLingRec {
  day?: string;
  used?: number;
  win?: boolean;
  bought?: boolean;
}
export interface XieLingOwner extends PetOwner {
  items?: Record<string, Record<string, number>>;
  xingbi?: number;
  xieling?: XieLingRec;
}
export interface XieLingDeps {
  load(ctx: XtContext): Promise<XieLingOwner>;
  save(o: PetOwner): Promise<void>;
  today(): string;
}

export function installXieLing(world: World, deps: XieLingDeps): void {
  const rec = (o: XieLingOwner) => {
    const r = (o.xieling ??= {});
    if (r.day !== deps.today()) {
      r.day = deps.today();
      r.used = 0;
    }
    return r;
  };
  const done = (r: XieLingRec) => !!(r.win || r.bought);

  world.xt(`${H}.20130426_XL1`, async (ctx) => {
    const r = rec(await deps.load(ctx));
    ctx.reply({ time: Math.max(0, XIELING.daily - (r.used ?? 0)), win: done(r), istime: true }, "20130426_XL1");
  });
  world.xt(`${H}.20130426_XL3`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if (done(r)) return ctx.reply({ buyR: 12 }, "20130426_XL3");
    if ((o.xingbi ?? 0) < XIELING.price) return ctx.reply({ buyR: 0 }, "20130426_XL3");
    o.xingbi = (o.xingbi ?? 0) - XIELING.price;
    r.bought = true;
    const msgs = eggNow(o, XIELING.egg);
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    for (const [c, b] of msgs) ctx.reply(b, c);
    ctx.reply({ buyR: 1 }, "20130426_XL3");
  });

  addHandlerFight(world, "holiday.xielingboss20130426", async (_ctx, owner) => {
    const o = owner as XieLingOwner;
    const r = rec(o);
    if (done(r)) return "你已经战胜它了！";
    if ((r.used ?? 0) >= XIELING.daily) return "今天已经没有挑战次数了！";
    r.used = (r.used ?? 0) + 1;
    await deps.save(o);
    return {
      race: XIELING.race,
      level: XIELING.level,
      onWin: (w: PetOwner) => {
        const rw = rec(w as XieLingOwner);
        if (done(rw)) return [];
        rw.win = true;
        return eggNow(w as XieLingOwner, XIELING.egg);
      },
    };
  });
}
