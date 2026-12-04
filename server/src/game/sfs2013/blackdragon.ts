// 黑炎龙 (January 2013, 夜影之渊) for the 2013 server. The panel of 2013 is lost, and 夜影之渊's button for it;
// the copy that survives is of January 2015 (activityres/activity150123/blackdragonchallenge, BDChallengeMainPanel:
// "击败黑炎龙，就能拿到它的亚比蛋！", "一键获得黑炎龙只需要198星币"; its 觉醒 leads to an activity of the 超系 era,
// not here). HolidayExtension:
//
//   BFJ150123_m {} -> {w}   1 once 黑炎龙 is beaten (its egg had)
//   BFJ150123_w {} -> {r, bn}   198 星币 for the egg (101 too few)
//   startFight(99, {handler: "BFJ150123"}): 黑炎龙 ("黑炎龙会提升自己的攻击，还会吸取对方生命值，并能复制对方提升的属性
//        能力等级"); won, its egg (小黑龙, 1424), once
//
// RECONSTRUCTED: 黑炎龙's level (70), the fights a day (any).

import { addHandlerFight, type Msg } from "./battle.ts";
import type { PetOwner } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";
const C = "BFJ150123";

export const BLACK_DRAGON = { race: 1426, level: 70, egg: 1424, price: 198 };

export interface BlackDragonOwner extends PetOwner {
  items?: Record<string, Record<string, number>>;
  xingbi?: number;
  /** 黑炎龙 beaten (or bought): its egg had. */
  blackDragon?: boolean;
}
export interface BlackDragonDeps {
  load(ctx: XtContext): Promise<BlackDragonOwner>;
  save(o: PetOwner): Promise<void>;
}

export function installBlackDragon(world: World, deps: BlackDragonDeps): void {
  const B = BLACK_DRAGON;
  /** The egg, once. */
  const won = (o: BlackDragonOwner): Msg[] => {
    if (o.blackDragon) return [];
    o.blackDragon = true;
    return eggNow(o, B.egg);
  };
  world.xt(`${H}.${C}_m`, async (ctx) => {
    const o = await deps.load(ctx);
    ctx.reply({ w: o.blackDragon ? 1 : 0 }, `${C}_m`);
  });
  world.xt(`${H}.${C}_w`, async (ctx) => {
    const o = await deps.load(ctx);
    if (o.blackDragon) return ctx.reply({ r: 0, bn: [] }, `${C}_w`);
    if ((o.xingbi ?? 0) < B.price) return ctx.reply({ r: 101, bn: [] }, `${C}_w`);
    o.xingbi = (o.xingbi ?? 0) - B.price;
    const msgs = won(o);
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    for (const [c, b] of msgs) ctx.reply(b, c);
    ctx.reply({ r: 1, bn: [{ type: 5, id: B.egg, num: 1 }] }, `${C}_w`);
  });
  addHandlerFight(world, C, (_ctx, owner) => {
    if ((owner as BlackDragonOwner).blackDragon) return "你已经获得黑炎龙的亚比蛋了！";
    return { race: B.race, level: B.level, onWin: (w) => won(w as BlackDragonOwner) };
  });
}
