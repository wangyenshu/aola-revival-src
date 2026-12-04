// 星座之王——厉轰王 and 十二星座绝版回归 (September 2013: activityres/activity130905/lihongwang and starsback; their copies
// are of the re-run of January 2014, whose panels lead to 神宠殿堂) for the 2013 server.
//
// 十二星座绝版回归: "超珍贵！绝版十二星座全回归！用星光点亮星座，即可获得1次捕捉机会！" Each 星座 has ten stars; one 星光
// lights one. With the ten lit, its 星座亚比 can be fought and caught, once ("点亮后获得一次珍贵的捕捉机会"). With
// its 星座服装 the 星座 stays lit ("拥有星座服装，可以永久点亮星座、无限捕捉哦！"). The 星光 bar holds 45. It
// comes back one a minute ("在线1分钟恢复一点"), so many a day ("你今天的星光数用完咯！明天再来吧！"), or for
// 星币 ("1星币1点").
//   HolidayExtension 130906Constellation_panelInfo {} -> {stars, cloth, gain}  the stars lit of each 星座 (12),
//        the 星座服装 owned (bit by 星座), the 星座亚比 owned (bit by 星座; any of its line, bag or 仓库)
//   HolidayExtension 130906Constellation_interactive {} -> {time, left}  seconds till the bar is full, the
//        星光 still to come back today
//   HolidayExtension 130906Constellation_light {id} -> {res, time}  a star lit
//   HolidayExtension 130906Constellation_buy {num} -> {res, realNum, star}  星光 for 星币 (1 each, to full)
//   54_22 {type: 99, handler "130906Constellation_f", index}  its 星座亚比, to catch
// The 星座 (lightupsucceed's order): 摩羯, 水瓶, 双鱼, 白羊, 金牛, 双子, 天秤, 处女, 巨蟹, 射手, 狮子, 天蝎; their
// 亚比 the panel's 摩羯小宝, 水瓶小娃, 小双鱼, 花羊羊, 小金牛, 黑白小兵, 雷亚, 小蘑菇头, 棒球小蟹, 冰封小射手, 火火狮,
// 水晶小蝎. The 星座服装 are SBConfig's (the January 2013 table's, which sells none of them).
//
// 星座之王——厉轰王: "战胜获得厉轰王亚比蛋", or "星币力量可以帮你快速获得星座之王——厉轰王哦！… 200星币" (once). Three
// 星座亚比 bring a 祝福 ("集齐相应的星座亚比，获得不同祝福，每次对战限用一个。集齐12只还能获得晕敌祝福"):
//   火力全开 (花羊羊, 火火狮, 冰封小射手): "我方亚比技能威力上升50%"
//   日月星空 (黑白小兵, 雷亚, 水瓶小娃): "每次受到伤害减少60点"
//   落叶归根 (小金牛, 小蘑菇头, 摩羯小宝): "防御和特防+200"
//   高山流水 (水晶小蝎, 小双鱼, 棒球小蟹): "每回合回复100点体力值"
//   晕敌 (all twelve): "全属性等级+1，每回合恢复100点体力值，厉轰王可陷入混乱状态"
//   HolidayExtension lhk-0 {} -> {bt, buy, st}   beaten, bought, the twelve 星座亚比 owned ("1,0,…", the panel's order)
//   HolidayExtension lhk-1 {} -> {buyR}          bought (200 星币): 1, 101 星币不足; its egg (轰迪, 1727)
//   54_22 {type: 99, handler "holiday.lhk", id}  厉轰王 (1728) with the 祝福 id (0–3, 4 晕敌, -1 none): its win, the egg
// 厉轰王's skills are the later table's battle rows' (11728, 21728): "厉轰王会提升自己的攻击，暴击和速度，还会使用水、
// 火、木、龙、神秘五系大招".
//
// The 2013 server is lost. RECONSTRUCTED: the 星光 (a day's 45 to come back, none to begin with), the 星座亚比's level
// (10, their first form), 厉轰王's level (100) and that only 晕敌 lets it be confused; 日月星空 as 60 a round (the
// engine's 抵抗, one blow a round from 厉轰王); the win's egg once.

import { addHandlerFight, type Battle, type Live, type Msg, type StatKey } from "./battle.ts";
import type { Timed } from "./skilltext.ts";
import { skillOf, speciesOf, type PetOwner, type PetTables } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";

export const CONSTELLATION = {
  /** The 星座 by panel index: the first form of its 亚比. */
  races: [758, 797, 829, 866, 908, 428, 660, 613, 572, 702, 581, 676],
  /** SBConfig.clothesInfoArr: each 星座's 服装. */
  clothes: [
    [1224, 1225, 1226, 1227, 1228, 1229, 1230], [1296, 1297, 1298, 1299], [1333, 1334, 1335, 1336], [1385, 1386, 1387, 1388],
    [1445, 1446, 1447, 1448, 1449], [743, 744, 745, 746, 747, 748, 749], [1021, 1022, 1023, 1024, 1025], [998, 999, 1000, 1001, 1002],
    [791, 792, 793, 794, 795], [1181, 1182, 1183, 1184, 1185], [875, 876, 877, 878, 879, 880], [1097, 1098, 1099, 1100, 1101],
  ],
  stars: 10,
  bar: 45,
  minute: 60_000,
  daily: 45,
  petLevel: 10,
};

export const LIHONGWANG = {
  race: 1728,
  egg: 1727,
  level: 100,
  price: 200,
  skills: [10317, 20058, 12287, 11219, 14236, 14337],
  /** The panel's twelve (LiHongWang.tipsArr): 花羊羊 … 棒球小蟹; three by three, a 祝福 each. */
  order: [866, 581, 702, 428, 660, 797, 908, 613, 758, 676, 829, 572],
};

export interface ConstellationRec {
  /** Stars lit by 星座. */
  stars?: number[];
  /** 星光 kept at `at` (ms), come back today `back`, the day. */
  light?: number;
  at?: number;
  back?: number;
  day?: string;
  /** 厉轰王 beaten (its egg given), bought. */
  lhkWon?: boolean;
  lhkBought?: boolean;
}

export interface ConstellationOwner extends PetOwner {
  xingbi?: number;
  items?: Record<string, Record<string, number>>;
  constellation?: ConstellationRec;
}

export interface ConstellationDeps {
  load(ctx: XtContext): Promise<ConstellationOwner>;
  save(o: PetOwner): Promise<void>;
  tables(): Promise<PetTables>;
  today(): string;
  now(): number;
}

const rec = (o: ConstellationOwner) => (o.constellation ??= {});
const send = (ctx: XtContext, msgs: Msg[]) => {
  for (const [c, b] of msgs) ctx.reply(b, c);
};

/** The species of a line from its first form ("0-428#20-429#40-430"). */
function lineOf(t: PetTables, race: number): number[] {
  const evo = speciesOf(t, race)?.evo ?? "";
  const all = evo.split("#").map((x) => Number(x.split("-")[1])).filter((n) => n > 0);
  return all.length ? all : [race];
}

/** Has the player a 亚比 of the line (bag or 仓库)? */
export function ownsLine(t: PetTables, o: ConstellationOwner, race: number): boolean {
  const line = lineOf(t, race);
  return [...(o.pets ?? []), ...(o.storage ?? [])].some((p) => line.includes(p.race));
}

/** Has the player every piece of the 星座's 服装? */
const suited = (o: ConstellationOwner, i: number) => CONSTELLATION.clothes[i].every((c) => (o.items?.["0"]?.[String(c)] ?? 0) > 0);

export function installConstellation(world: World, deps: ConstellationDeps): void {
  const C = CONSTELLATION;

  /** The 星光 now: what came back since it was last counted, within the bar and the day's. */
  const settle = (r: ConstellationRec) => {
    const now = deps.now();
    if (r.day !== deps.today()) {
      r.day = deps.today();
      r.back = 0;
      r.at = now;
    }
    r.light ??= 0;
    r.at ??= now;
    r.back ??= 0;
    const room = Math.min(C.bar - r.light, C.daily - r.back);
    const ticks = Math.max(0, Math.floor((now - r.at) / C.minute));
    const g = Math.min(ticks, Math.max(0, room));
    r.light += g;
    r.back += g;
    r.at = g < ticks || room <= g ? now : r.at + g * C.minute;
  };
  const timeLeft = (r: ConstellationRec) => {
    if ((r.light ?? 0) >= C.bar) return 0;
    const into = Math.floor((deps.now() - (r.at ?? deps.now())) / 1000);
    return Math.max(0, (C.bar - (r.light ?? 0)) * 60 - into);
  };
  const starsOf = (r: ConstellationRec) => {
    const s = (r.stars ??= []);
    while (s.length < C.races.length) s.push(0);
    return s;
  };

  // ------------------------------------------------------------ 十二星座绝版回归
  world.xt(`${H}.130906Constellation_panelInfo`, async (ctx) => {
    const o = await deps.load(ctx);
    const t = await deps.tables();
    const stars = starsOf(rec(o)).slice();
    let cloth = 0;
    let gain = 0;
    C.races.forEach((race, i) => {
      if (suited(o, i)) cloth |= 1 << i;
      if (ownsLine(t, o, race)) gain |= 1 << i;
    });
    ctx.reply({ stars, cloth, gain }, "130906Constellation_panelInfo");
  });
  world.xt(`${H}.130906Constellation_interactive`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    settle(r);
    await deps.save(o);
    ctx.reply({ time: timeLeft(r), left: C.daily - (r.back ?? 0) }, "130906Constellation_interactive");
  });
  world.xt(`${H}.130906Constellation_light`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const id = Number(ctx.params.id) | 0;
    settle(r);
    const stars = starsOf(r);
    if (id < 0 || id >= C.races.length || stars[id] >= C.stars || suited(o, id) || (r.light ?? 0) < 1) {
      return ctx.reply({ res: false, time: timeLeft(r) }, "130906Constellation_light");
    }
    if ((r.light ?? 0) >= C.bar) r.at = deps.now();
    r.light = (r.light ?? 0) - 1;
    stars[id]++;
    await deps.save(o);
    ctx.reply({ res: true, time: timeLeft(r) }, "130906Constellation_light");
  });
  world.xt(`${H}.130906Constellation_buy`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    settle(r);
    const want = Math.max(0, Number(ctx.params.num) | 0);
    const n = Math.min(want, C.bar - (r.light ?? 0));
    if ((o.xingbi ?? 0) < n) return ctx.reply({ res: 101, realNum: 0, star: 0 }, "130906Constellation_buy");
    if (n > 0) {
      o.xingbi = (o.xingbi ?? 0) - n;
      r.light = (r.light ?? 0) + n;
      if (r.light >= C.bar) r.at = deps.now();
      await deps.save(o);
      ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    }
    ctx.reply({ res: 1, realNum: n, star: n }, "130906Constellation_buy");
  });
  addHandlerFight(world, "130906Constellation_f", async (ctx, owner) => {
    const o = owner as ConstellationOwner;
    const i = Number(ctx.params.index) | 0;
    const race = C.races[i];
    if (race === undefined) return "这个挑战现在还不能进行哦！";
    const stars = starsOf(rec(o));
    const suit = suited(o, i);
    if (!suit && stars[i] < C.stars) return "你还没点亮星座，不能捕捉哦！";
    // The chance taken as the battle begins ("点亮后获得一次珍贵的捕捉机会").
    if (!suit) {
      stars[i] = 0;
      await deps.save(o);
    }
    return { race, level: C.petLevel, catchable: true };
  });

  // ------------------------------------------------------------ 星座之王——厉轰王
  const L = LIHONGWANG;
  world.xt(`${H}.lhk-0`, async (ctx) => {
    const o = await deps.load(ctx);
    const t = await deps.tables();
    const r = rec(o);
    const st = L.order.map((race) => (ownsLine(t, o, race) ? 1 : 0)).join(",");
    ctx.reply({ bt: !!r.lhkWon, buy: !!r.lhkBought, st }, "lhk-0");
  });
  world.xt(`${H}.lhk-1`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if (r.lhkBought) return ctx.reply({ buyR: 0 }, "lhk-1");
    if ((o.xingbi ?? 0) < L.price) return ctx.reply({ buyR: 101 }, "lhk-1");
    o.xingbi = (o.xingbi ?? 0) - L.price;
    r.lhkBought = true;
    const msgs = eggNow(o, L.egg);
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    send(ctx, msgs);
    ctx.reply({ buyR: 1 }, "lhk-1");
  });
  addHandlerFight(world, "holiday.lhk", async (ctx, owner, t) => {
    const o = owner as ConstellationOwner;
    if (rec(o).lhkWon) return "你已经战胜了厉轰王哦！";
    const has = L.order.map((race) => ownsLine(t, o, race));
    const id = Number(ctx.params.id);
    // A 祝福 the player has the 星座亚比 for (晕敌: all twelve); else none.
    const bless = id === 4 ? has.every(Boolean) : id >= 0 && id < 4 ? has.slice(id * 3, id * 3 + 3).every(Boolean) : false;
    const which = bless ? id : -1;
    return {
      race: L.race,
      level: L.level,
      boss: which === 3 || which === 4 ? { mineHeal: 100 } : undefined,
      adjust: (b: Battle) => {
        b.wild.pet.skills = L.skills.map((s) => skillOf(t, s));
        // Only 晕敌 lets 厉轰王 be confused.
        if (which !== 4) b.wild.timed.push({ who: "self", kind: "nostatus", only: ["混乱"], turns: 999, left: 999, from: "厉轰王" } as Live);
        if (which === 0) b.mineTimed = [{ who: "self", kind: "power", mult: 1.5, turns: 999 } as Timed];
        if (which === 1) b.mineTimed = [{ who: "self", kind: "absorb", n: 60, turns: 999 } as Timed];
        if (which === 2) b.bagUp = [[{ stats: ["def", "sdef"] as StatKey[], delta: 200, flat: true }]];
        if (which === 4) b.bagUp = [[{ stats: ["atk", "def", "satk", "sdef", "spd", "acc", "eva", "crit"] as StatKey[], delta: 1 }]];
      },
      onWin: (w: PetOwner) => {
        const r = rec(w as ConstellationOwner);
        if (r.lhkWon) return [];
        r.lhkWon = true;
        return eggNow(w as ConstellationOwner, L.egg);
      },
    };
  });
}
