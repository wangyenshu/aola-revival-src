// 天界十二宫 (December 2012 – December 2013) for the 2013 server: the twelve palaces' 天神 of each
// month and their 试炼. The panels (activityres/zodiac/*train, bariconpanels/zodiacpanel; the copy of
// each palace's month, thortrain of December 2012) send:
//
// The 天神 of the month, MemberExtension (the month index: 0 托尔 of 响雷神殿 … 11 苏恩克):
//   11_12 {}     -> {res, need}   res: a state a month, "s0,…,s11,s12,s13" (12 the year's boss, 13 the
//        ride: not given), 0 not to be got (a 蓝宝石's), 1 got, 2 to be got; need the months of 蓝宝石
//        asked ("充值1个月蓝宝石或者蓝宝圣骑士才能领取哦！")
//   11_13 {id}   -> {res}   the 天神's 亚比蛋 (thortrain 0: 托尔亚比蛋 1363; zodiacpanel 11, its own
//        month: 苏恩克亚比蛋 1813), once, for a 蓝宝石
// 雷神的试炼 (thortrain, thortraininteraction: catch 托尔's 雷光球), HolidayExtension:
//   MA-1228-5 {}           -> {res}   the week's games played (3 a week)
//   MA-1228-4 {pId, exp}   -> {res}   the game's 经验 for the first 亚比 (250 a 雷光球, 10000 at most)
// The 试炼 of the palaces 2–8 (firetrain … lighttrain), HolidayExtension, X_1 {} -> {ct, cd}: the
// week's 试炼 (3 a week) and the seconds before the next ("每10分钟可以参加1次"); 54_22 {type: 99,
// handler}: the 天神 against the first 亚比 alone ("试炼为单亚比对战"); a win raises its 天赋 and
// pushes X_2 {oldValue, newValue} (the panel's AttackPanel, after the fight):
//   火神•洛基      FGT0201-1 / -2       holiday.FireGodTest     攻击
//   怒涛之神•欧比  SGT0201-1 / -2       holiday.SeaGodTest      特防
//   森罗之神•维达尔 ForestGodTest_1 / _2  ForestGodTest          体力
//   数码之神•玛尔斯 GhostGodTest_1 / _2   holiday.GhostGodTest   速度
//   格斗之神•伊格斯 FightGodTest_1 / _2   holiday.FightGodTest   体力
//   毁灭之神•霍尔德 DestroyGodTest_1 / _2 holiday.DestroyGodTest 攻击
//   光明之神•巴尔德 LightGodTest_1 / _2   holiday.LightGodTest   体力
//
// The palaces 9–12 (secrettrain, emptytrain, freezetrain, ancienttrain: sgp-*, 10thPalace-*,
// 11thPalace-*, 12thPalace-*) are 蓝宝石's weekly gift boxes of the 天神's 装备 (奥秘神之锋刃 …), of the
// 亚比装备 of mid-2013 the January 2013 client does not have: not here.
//
// The 2013 server is lost. RECONSTRUCTED: the 天神's level in the 试炼 (Lv60, the 天神 as the month's
// egg grows into); what a win raises (1–3, as the 天赋启迪's common one, up to 62); that a 试炼 is
// counted (and the 10 minutes start) when it starts; the week (Monday to Sunday, China time); that
// a 蓝宝石 may take each month's 天神 (the copies' panels ask for one month at a time), the eggs of
// the months between 托尔 and 苏恩克 (those the 天神 grow from, as theirs).

import { addHandlerFight, gainExp, type Msg } from "./battle.ts";
import { weekOf } from "./areafuncs.ts";
import { MAX_IV } from "./pmdata.ts";
import { nameOf, type PetOwner, type PetTables } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";

/** Each month's 天神: the name the panels give, its egg, and the 天神 it grows into. */
export const GODS = [
  { name: "雷神•托尔", egg: 1363, race: 1365 },
  { name: "火神•洛基", egg: 1427, race: 1429 },
  { name: "怒涛之神•欧比", egg: 1462, race: 1464 },
  { name: "森罗之神•维达尔", egg: 1497, race: 1499 },
  { name: "数码之神•玛尔斯", egg: 1542, race: 1544 },
  { name: "格斗之神•伊格斯", egg: 1595, race: 1597 },
  { name: "毁灭之神•霍尔德", egg: 1628, race: 1630 },
  { name: "光明之神•巴尔德", egg: 1658, race: 1660 },
  { name: "奥秘之神•瑞里格", egg: 1717, race: 1719 },
  { name: "极空之神•费尔顿", egg: 1757, race: 1759 },
  { name: "冰封之神•艾思诺", egg: 1795, race: 1797 },
  { name: "圣古之神•苏恩克", egg: 1813, race: 1815 },
] as const;
export const STATE = { CAN_NOT_GET: 0, GOT: 1, CAN_GET: 2 } as const;

/** The 试炼 of the palaces 2–8: the month, its commands, the fight's handler, the 天赋 (hp first). */
export const TRAINS = [
  { month: 1, cmd: "FGT0201-", handler: "holiday.FireGodTest", stat: 1, word: "攻击" },
  { month: 2, cmd: "SGT0201-", handler: "holiday.SeaGodTest", stat: 4, word: "特防" },
  { month: 3, cmd: "ForestGodTest_", handler: "ForestGodTest", stat: 0, word: "体力" },
  { month: 4, cmd: "GhostGodTest_", handler: "holiday.GhostGodTest", stat: 5, word: "速度" },
  { month: 5, cmd: "FightGodTest_", handler: "holiday.FightGodTest", stat: 0, word: "体力" },
  { month: 6, cmd: "DestroyGodTest_", handler: "holiday.DestroyGodTest", stat: 1, word: "攻击" },
  { month: 7, cmd: "LightGodTest_", handler: "holiday.LightGodTest", stat: 0, word: "体力" },
] as const;
export const WEEKLY = 3;
export const COOLDOWN_S = 600;
export const GOD_LEVEL = 60;
export const RAISE: [number, number] = [1, 3];
/** 雷神的试炼: 250 经验 a 雷光球, the bar full at 10000. */
export const THOR_EXP = { each: 250, most: 10000 };

export interface ZodiacRec {
  /** The months whose 天神 was taken, bit by bit. */
  got?: number;
  /** The week (areafuncs.weekOf) and each 试炼's count in it, by month ("0" 雷神's game). */
  week?: number;
  n?: Record<string, number>;
  /** When each 试炼 last started (ms), by month. */
  at?: Record<string, number>;
}
export interface ZodiacOwner extends PetOwner {
  vip?: boolean;
  items?: Record<string, Record<string, number>>;
  zodiac?: ZodiacRec;
}
export interface ZodiacDeps {
  load(ctx: XtContext): Promise<ZodiacOwner>;
  save(o: ZodiacOwner): Promise<void>;
  tables(): Promise<PetTables>;
  today(): string;
  now(): number;
  rng?: () => number;
}

const H = "HolidayExtension";
const M = "MemberExtension";

export function installZodiac(world: World, deps: ZodiacDeps): void {
  const rng = deps.rng ?? Math.random;
  const rec = (o: ZodiacOwner): ZodiacRec => {
    const r = (o.zodiac ??= {});
    const week = weekOf(deps.today());
    if (r.week !== week) {
      r.week = week;
      r.n = {};
    }
    return r;
  };
  const used = (o: ZodiacOwner, month: number) => rec(o).n?.[String(month)] ?? 0;
  const count = (o: ZodiacOwner, month: number) => {
    const r = rec(o);
    (r.n ??= {})[String(month)] = used(o, month) + 1;
  };
  const cooldown = (o: ZodiacOwner, month: number) => {
    const at = rec(o).at?.[String(month)];
    return at === undefined ? 0 : Math.max(0, Math.ceil((at + COOLDOWN_S * 1000 - deps.now()) / 1000));
  };
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [c, b] of msgs) ctx.reply(b, c);
  };

  // ------------------------------------------------------------ the 天神 of the month
  world.xt(`${M}.11_12`, async (ctx) => {
    const o = await deps.load(ctx);
    const got = rec(o).got ?? 0;
    const states = GODS.map((_, i) => ((got >> i) & 1 ? STATE.GOT : o.vip ? STATE.CAN_GET : STATE.CAN_NOT_GET));
    ctx.reply({ res: [...states, STATE.CAN_NOT_GET, STATE.CAN_NOT_GET].join(","), need: 1 }, "11_12");
  });
  world.xt(`${M}.11_13`, async (ctx) => {
    const o = await deps.load(ctx);
    const id = Number(ctx.params.id);
    const god = Number.isInteger(id) ? GODS[id] : undefined;
    const r = rec(o);
    if (!god || !o.vip || ((r.got ?? 0) >> id) & 1) return ctx.reply({ res: false }, "11_13");
    r.got = (r.got ?? 0) | (1 << id);
    const msgs = eggNow(o, god.egg);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: true }, "11_13");
  });

  // ------------------------------------------------------------ 雷神的试炼
  world.xt(`${H}.MA-1228-5`, async (ctx) => {
    const o = await deps.load(ctx);
    ctx.reply({ res: Math.min(WEEKLY, used(o, 0)) }, "MA-1228-5");
  });
  world.xt(`${H}.MA-1228-4`, async (ctx) => {
    const o = await deps.load(ctx);
    const pet = o.pets?.find((p) => p.id === Number(ctx.params.pId));
    const exp = Math.max(0, Math.min(THOR_EXP.most, Math.trunc(Number(ctx.params.exp) || 0)));
    if (!pet || used(o, 0) >= WEEKLY) return ctx.reply({ res: false }, "MA-1228-4");
    count(o, 0);
    const msgs = exp > 0 && pet.level < 100 ? gainExp(await deps.tables(), pet, exp - (exp % THOR_EXP.each)).msgs : [];
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: true }, "MA-1228-4");
  });

  // ------------------------------------------------------------ the 试炼 of the palaces 2–8
  for (const train of TRAINS) {
    const god = GODS[train.month];
    world.xt(`${H}.${train.cmd}1`, async (ctx) => {
      const o = await deps.load(ctx);
      ctx.reply({ ct: Math.min(WEEKLY, used(o, train.month)), cd: cooldown(o, train.month) }, `${train.cmd}1`);
    });
    addHandlerFight(world, train.handler, async (_ctx, owner, t) => {
      const o = owner as ZodiacOwner;
      const first = o.pets?.[0];
      if (!first) return "你的背包里没有亚比！";
      if (first.hp <= 0) return "你首亚比没有体力，不能进行试炼哦！";
      if ((first.iv?.[train.stat] ?? 31) >= MAX_IV) return `你的亚比${train.word}天赋已满，无法再进行提升了，换1只亚比吧！`;
      if (used(o, train.month) >= WEEKLY) return "本周的试炼次数已用完，下周再来吧！";
      if (cooldown(o, train.month) > 0) return `${god.name}的试炼冷却中`;
      count(o, train.month);
      (rec(o).at ??= {})[String(train.month)] = deps.now();
      await deps.save(o);
      const pmId = first.id;
      return {
        race: god.race,
        level: GOD_LEVEL,
        solo: `${first.nick || nameOf(t, first.race)}倒下了……试炼失败了！`,
        onWin: (w) => {
          const pet = (w as ZodiacOwner).pets?.find((p) => p.id === pmId);
          if (!pet) return [];
          const iv = (pet.iv ??= [31, 31, 31, 31, 31, 31]);
          const oldValue = iv[train.stat];
          const add = RAISE[0] + Math.floor(rng() * (RAISE[1] - RAISE[0] + 1));
          iv[train.stat] = Math.min(MAX_IV, oldValue + add);
          return [[`${train.cmd}2`, { oldValue, newValue: iv[train.stat] }]];
        },
      };
    });
  }
}
