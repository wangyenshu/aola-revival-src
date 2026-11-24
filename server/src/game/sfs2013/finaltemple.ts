// 终极神殿 (huanfinal) of December 2012 for the 2013 server: 幻极 called by the five 道馆 masters and
// fought (activityres/activity121129/finalboss: summon and huanfinalchallenge; the scene's own
// button for them, btnfianlboss, is lost with the 2012 scene: the rebuilt ScenePatches puts a sign
// there), and 签到得小幻 (activityres/activity121115/xiaohuan). The commands are the panels':
//
// PeriodicActiveExtension:
//   20121130final_call1 {} -> {result, race, buy}   result 0 not called yet, 1 called, 3 幻极 beaten;
//        race the masters the player has ("1,3": 1 幻炎, 2 幻流, 3 幻雷, 4 幻光, 5 幻冥, either form of
//        each: 灵炎 or 幻炎 …); buy 幻极 got with 星币
//   20121130final_call2 {} -> {suc}   召唤 (“只有获得5只道馆馆主才可以召唤幻极哦！”); pushes
//        20121130final_inform {result}
//   20121130final_buy1 {} -> {res, bn}   星币的力量: 200 星币 for 幻极's first form 灵极 (1327), once
//   54_22 {type: 90}   幻极 (1328) once called; the first win brings 灵极 (the panel's “获得” 102 1327)
// HolidayExtension (签到得小幻: “累计签到2天、5天、7天就可以得到小幻”, 7 December 2012):
//   20121116_H2 {} -> {yure, scl, today}   the days signed (at most 7), signed today
//   20121116_H1 {} -> {res, bn}   today's sign: the 2nd, 5th and 7th bring a 小幻 亚比蛋 (1292)
//
// The 2012 server is lost: 幻极's level and the level of the 灵极 given are RECONSTRUCTED.

import { addActFight, type Msg } from "./battle.ts";
import type { PetOwner, PetTables } from "./pets.ts";
import type { World, XtContext } from "./server.ts";
import { eggNow } from "./sevenstar.ts";

export const FINAL_BOSS = { type: 90, race: 1328, level: 100, gift: 1327, price: 200 };
/** The masters of the panel's order (幻炎, 幻流, 幻雷, 幻光, 幻冥): each line's two forms. */
export const FINAL_MASTERS: number[][] = [[1295, 1296], [1297, 1298], [1299, 1300], [1306, 1307], [1308, 1309]];
/** 签到得小幻: the days whose sign brings the 小幻 亚比蛋. */
export const XIAOHUAN_DAYS = [2, 5, 7];
export const XIAOHUAN_EGG = 1292;

export interface FinalRec {
  /** 0 not called, 1 called, 3 beaten. */
  state?: number;
  bought?: boolean;
  /** 签到得小幻: days signed, the last day. */
  signed?: number;
  signDay?: string;
}

export interface FinalOwner extends PetOwner {
  xingbi?: number;
  items?: Record<string, Record<string, number>>;
  finalTemple?: FinalRec;
}

export interface FinalDeps {
  me(ctx: XtContext): Promise<FinalOwner>;
  save(o: FinalOwner): Promise<void>;
  today(): string;
  tables(): Promise<PetTables>;
  /** A 亚比 into the bag (or the 仓库 when the bag is full), and what tells the client. */
  petNow(o: FinalOwner, t: PetTables, race: number, level: number): Msg[];
}

/** The masters the player has, as the panel's "1,3" (1-based, its order). */
export function mastersHad(o: PetOwner): string {
  const races = new Set((o.pets ?? []).map((p) => p.race));
  return FINAL_MASTERS.map((line, i) => (line.some((r) => races.has(r)) ? String(i + 1) : "")).filter(Boolean).join(",");
}

export function installFinalTemple(world: World, deps: FinalDeps): void {
  const rec = (o: FinalOwner) => (o.finalTemple ??= {});
  const PA = "PeriodicActiveExtension";
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [c, body] of msgs) ctx.reply(body, c);
  };

  world.xt(`${PA}.20121130final_call1`, async (ctx) => {
    const o = await deps.me(ctx);
    const r = rec(o);
    ctx.reply({ result: r.state ?? 0, race: mastersHad(o), buy: !!r.bought }, "20121130final_call1");
  });
  world.xt(`${PA}.20121130final_call2`, async (ctx) => {
    const o = await deps.me(ctx);
    const r = rec(o);
    const all = mastersHad(o).split(",").filter(Boolean).length === FINAL_MASTERS.length;
    if (all && !r.state) {
      r.state = 1;
      await deps.save(o);
    }
    ctx.reply({ suc: all }, "20121130final_call2");
    ctx.reply({ result: r.state ?? 0 }, "20121130final_inform");
  });
  world.xt(`${PA}.20121130final_buy1`, async (ctx) => {
    const o = await deps.me(ctx);
    const r = rec(o);
    if (r.bought) return ctx.reply({ res: 0 }, "20121130final_buy1");
    if ((o.xingbi ?? 0) < FINAL_BOSS.price) return ctx.reply({ res: 101 }, "20121130final_buy1");
    o.xingbi = (o.xingbi ?? 0) - FINAL_BOSS.price;
    r.bought = true;
    r.state = 3;
    const msgs = deps.petNow(o, await deps.tables(), FINAL_BOSS.gift, 1);
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    send(ctx, msgs);
    ctx.reply({ res: 1, bn: [{ type: 102, id: FINAL_BOSS.gift, num: 1 }] }, "20121130final_buy1");
  });
  addActFight(world, FINAL_BOSS.type, async (_ctx, owner) => {
    const r = rec(owner as FinalOwner);
    if (!r.state) return "要先召唤幻极才能挑战哦！";
    return {
      race: FINAL_BOSS.race,
      level: FINAL_BOSS.level,
      onWin: (w, t) => {
        const wr = rec(w as FinalOwner);
        const first = wr.state !== 3;
        wr.state = 3;
        return first ? deps.petNow(w as FinalOwner, t, FINAL_BOSS.gift, 1) : [];
      },
    };
  });

  // ---------------------------------------------------------------- 签到得小幻
  const H = "HolidayExtension";
  world.xt(`${H}.20121116_H2`, async (ctx) => {
    const r = rec(await deps.me(ctx));
    ctx.reply({ yure: false, scl: r.signed ?? 0, today: r.signDay === deps.today() }, "20121116_H2");
  });
  world.xt(`${H}.20121116_H1`, async (ctx) => {
    const o = await deps.me(ctx);
    const r = rec(o);
    if (r.signDay === deps.today() || (r.signed ?? 0) >= 7) return ctx.reply({ res: false }, "20121116_H1");
    r.signed = (r.signed ?? 0) + 1;
    r.signDay = deps.today();
    const egg = XIAOHUAN_DAYS.includes(r.signed);
    const msgs = egg ? eggNow(o, XIAOHUAN_EGG) : [];
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: true, ...(egg ? { bn: [{ type: 5, id: XIAOHUAN_EGG, num: 1 }] } : {}) }, "20121116_H1");
  });
}
