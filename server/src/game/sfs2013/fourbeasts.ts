// 四大灵兽 (四圣兽: 青龙, 朱雀, 白虎, 玄武) of the 上古神殿 for the 2013 server. The 2012 run's code is lost; what
// survives is the re-run of September 2013 ("四大灵兽回归！灵兽守卫获得难度大大下降！"): its code, the copy of 2017
// of activityres/activity120906/fourmonsterchallenge (ChallengeClient's CMDHEAD "20130906"), on the panels and
// films of 2012–13 (activity120906/greendragonres, phoenixres, whitetigerres, xuanwures, …movie1/2). Each 灵兽 has
// a panel (ChallengePanelBaseEntrance0–3): 开始挑战 (a win: its 亚比蛋), the 星币购买 of its 宝玉 (or, for 玄武, of the
// 灵兽 itself) and 终极试炼 (its 专属装备).
//
//   PetExtension2 54e_29 {race}  -> 54e_29 {get}   the 灵兽 had (its first form or the 灵兽 in the bag or the
//        仓库) or beaten: "已获得青龙或者已战胜青龙！"
//   startFight(99, {handler: "FourEgg", i})   i 0 青龙灵兽, 1 朱雀灵兽, 2 玄武灵兽, 3 白虎灵兽 (ChallengeConfig.idArr);
//        won: "战胜青龙就可以获得1级青龙灵兽了！": its 亚比蛋 (青龙幼灵 214, 朱雀幼灵 740, 玄武幼灵 387, 白虎幼灵 623),
//        the first time
//   MaterialExtension.buyMaterial: 龙族宝玉 (410), 朱雀火羽 (481), 白虎宝玉 (442), 29 星币 each, as the re-run's
//        panels say ("购买龙族宝玉需要花费29星币"; the 2013 table's 200 are the 2012 run's: game.ts)
//   SynthesizeExtension 57_12 {}        -> 57_12 {res}   "放入龙族宝玉就能召唤出青龙，获得青龙亚比蛋！"
//   SynthesizeExtension 57_13 {}        -> 57_13 {res}   朱雀火羽 "可以点燃通天鼎，召唤出朱雀并获得它哦！"
//   PeriodicActiveExtension 91_28 {}    -> 91_28 {res}   白虎宝玉: 白虎's 亚比蛋
//   HolidayExtension 20130906_buyxw {}  -> {r, bn}        "购买玄武灵兽需要花费29星币" (r 1, 101 too few, 6 had)
//   startFight(99, {handler: "20130906FourShou", id}), HolidayExtension 20130906_FL2 {index}: the 终极试炼, whose
//        专属装备 (青龙宝刀, 朱雀之羽, 白虎灵靴, 玄武护符) are not in the 2013 items: "这个奖励还在修复中哦！" (900)
//
// The 灵兽 as the panels' 挑战要点 tell them: 青龙 "会在15回合后能力大增，秒杀一切对手" (its 亚比 down after round
// 15), 朱雀 "每回合会回复体力值"; 白虎's copying of stages, 玄武's 玄冥护甲 and 朱雀's burns that kill are not
// reproduced. RECONSTRUCTED: their level (80), 朱雀's 体力 back (a tenth), any number of fights a day. The 灵兽
// stand in their rooms (青龙堂, 烈焰宝塔, 寒冰王座, 玄武堂: the rooms 雪人村落's 挑战攻略 of 2012,
// challengeroute/fourpetpanel, and the re-run's hub send one to), as the rooms' openers are lost.

import { addHandlerFight, type Msg } from "./battle.ts";
import type { PetOwner } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";
const C = "20130906";
const ITEM = "2";

export interface Beast {
  /** The 灵兽 fought (its boss form the client asks the picture of). */
  race: number;
  boss: number;
  /** Its 亚比蛋 (the first form). */
  egg: number;
  /** The 宝玉 used for the egg, and the command that uses it. */
  item?: { id: number; ext: string; cmd: string };
}

/** By the fight's i (ChallengeConfig.idArr: 青龙 0, 朱雀 1, 玄武 2, 白虎 3). */
export const BEASTS: Beast[] = [
  { race: 215, boss: 10215, egg: 214, item: { id: 410, ext: "SynthesizeExtension", cmd: "57_12" } },
  { race: 741, boss: 10741, egg: 740, item: { id: 481, ext: "SynthesizeExtension", cmd: "57_13" } },
  { race: 388, boss: 10388, egg: 387 },
  { race: 624, boss: 10624, egg: 623, item: { id: 442, ext: "PeriodicActiveExtension", cmd: "91_28" } },
];
export const FOUR = { level: 80, price: 29, dragonDeadline: 15, phoenixHeal: 0.1 };

export interface FourBeastsOwner extends PetOwner {
  items?: Record<string, Record<string, number>>;
  xingbi?: number;
  /** The 灵兽 whose egg was had, by i (bits). */
  fourBeasts?: number;
}
export interface FourBeastsDeps {
  load(ctx: XtContext): Promise<FourBeastsOwner>;
  save(o: PetOwner): Promise<void>;
}

const bit = (i: number) => 1 << i;

export function installFourBeasts(world: World, deps: FourBeastsDeps): void {
  /** The egg of beast i into the 孵化器, once (by any way). */
  const egg = (o: FourBeastsOwner, i: number): Msg[] => {
    if ((o.fourBeasts ?? 0) & bit(i)) return [];
    o.fourBeasts = (o.fourBeasts ?? 0) | bit(i);
    return eggNow(o, BEASTS[i].egg);
  };
  const owns = (o: FourBeastsOwner, races: number[]) =>
    [...(o.pets ?? []), ...(o.storage ?? [])].some((p) => races.includes(p.race));

  world.xt("PetExtension2.54e_29", async (ctx) => {
    const o = await deps.load(ctx);
    const race = Number(ctx.params.race) | 0;
    const i = BEASTS.findIndex((b) => b.egg === race || b.race === race);
    const get = i >= 0 ? !!((o.fourBeasts ?? 0) & bit(i)) || owns(o, [BEASTS[i].egg, BEASTS[i].race]) : owns(o, [race]);
    ctx.reply({ get }, "54e_29");
  });

  addHandlerFight(world, "FourEgg", (ctx) => {
    const i = Number(ctx.params.i);
    const b = BEASTS[i];
    if (!Number.isInteger(i) || !b) return "这个挑战现在还不能进行哦！";
    return {
      race: b.race,
      asked: b.boss,
      level: FOUR.level,
      ...(i === 0 ? { deadline: FOUR.dragonDeadline } : {}),
      ...(i === 1 ? { boss: { healFrac: FOUR.phoenixHeal } } : {}),
      onWin: (w) => egg(w as FourBeastsOwner, i),
    };
  });

  for (const [i, b] of BEASTS.entries()) {
    if (!b.item) continue;
    const { id, ext, cmd } = b.item;
    world.xt(`${ext}.${cmd}`, async (ctx) => {
      const o = await deps.load(ctx);
      const bag = ((o.items ??= {})[ITEM] ??= {});
      if ((bag[String(id)] ?? 0) <= 0 || (o.fourBeasts ?? 0) & bit(i)) return ctx.reply({ res: false }, cmd);
      if (--bag[String(id)] <= 0) delete bag[String(id)];
      const msgs = egg(o, i);
      await deps.save(o);
      ctx.reply({ amount: `${ITEM}_${id}_0_-1` }, "onAmountUpdated");
      for (const [c, body] of msgs) ctx.reply(body, c);
      ctx.reply({ res: true }, cmd);
    });
  }

  world.xt(`${H}.${C}_buyxw`, async (ctx) => {
    const o = await deps.load(ctx);
    const i = 2;
    if ((o.fourBeasts ?? 0) & bit(i)) return ctx.reply({ r: 6, bn: [] }, `${C}_buyxw`);
    if ((o.xingbi ?? 0) < FOUR.price) return ctx.reply({ r: 101, bn: [] }, `${C}_buyxw`);
    o.xingbi = (o.xingbi ?? 0) - FOUR.price;
    const msgs = egg(o, i);
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    for (const [c, body] of msgs) ctx.reply(body, c);
    ctx.reply({ r: 1, bn: [{ type: 5, id: BEASTS[i].egg, num: 1 }] }, `${C}_buyxw`);
  });

  // The 终极试炼: its 专属装备 are of no 2013 table.
  addHandlerFight(world, `${C}FourShou`, () => "这个奖励还在修复中哦！");
  world.xt(`${H}.${C}_FL2`, (ctx) => ctx.reply({ res: 900 }, `${C}_FL2`));
}
