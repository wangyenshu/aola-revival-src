// 七星神龙 (神龙重现, August 2013: activityres/activity130801/sevendragon; the 经典回归 of the activity of July 2012) for the
// 2013 server. "点击龙珠开始挑战！得到全部的龙珠，就可以召唤并获得七星神龙！召唤神龙，完成终极挑战，可赢得神龙专属装备——
// 龙之秘藏。"
//   HolidayExtension 130802Recurrence_4 {} -> {state}   0 the 龙珠 to gather, 1 七星神龙 called (its egg had), 2 the 终极挑战 won
//   54_22 {type: 99, handler "130802Recurrence_f2", index}   0–6: the N星分身 ("战胜后可以获得N星龙珠"); 7: 七星神龙's 真身
//        (once called; "战胜后可以获得龙之秘藏（装备）": 战术卡 51)
//   SynthesizeExtension 57_8 {id: 111} -> {res, id}   召唤神龙: the seven 龙珠 (280–286) into its egg (小神龙, 288)
// The 龙珠 are sold too (龙珠购买: the 2012 商品册 catalog201201, 10 to 130 星币, the material table's).
// "挑战要点：神龙能快速提升自己全属性，还能闪避对手的攻击…随着龙珠星数的提高，神龙会越来越强大噢！"
//
// The 2013 server is lost. RECONSTRUCTED: the 分身's levels (N星 at 30 + 10N), the 真身's (100), a 龙珠 had once.

import { addHandlerFight, type Msg } from "./battle.ts";
import { addItem } from "./planetacts.ts";
import type { PetOwner } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";

export const SEVEN_DRAGON = {
  race: 290,
  egg: 288,
  balls: [280, 281, 282, 283, 284, 285, 286],
  exchange: 111,
  card: 51,
  level: (n: number) => 30 + 10 * n,
  trueLevel: 100,
};

export interface SevenDragonOwner extends PetOwner {
  items?: Record<string, Record<string, number>>;
  /** 神龙重现: 1 called, 2 the 终极挑战 won. */
  sevenDragon?: number;
}

export interface SevenDragonDeps {
  load(ctx: XtContext): Promise<SevenDragonOwner>;
  save(o: PetOwner): Promise<void>;
}

const have = (o: SevenDragonOwner, id: number) => o.items?.["2"]?.[String(id)] ?? 0;
const send = (ctx: XtContext, msgs: Msg[]) => {
  for (const [c, b] of msgs) ctx.reply(b, c);
};

export function installSevenDragon(world: World, deps: SevenDragonDeps): void {
  const S = SEVEN_DRAGON;
  world.xt(`${H}.130802Recurrence_4`, async (ctx) => {
    ctx.reply({ state: (await deps.load(ctx)).sevenDragon ?? 0 }, "130802Recurrence_4");
  });
  addHandlerFight(world, "130802Recurrence_f2", async (ctx, owner) => {
    const o = owner as SevenDragonOwner;
    const i = Number(ctx.params.index) | 0;
    const state = o.sevenDragon ?? 0;
    if (i === 7) {
      if (state === 0) return "先集齐七颗龙珠，召唤七星神龙吧！";
      if (state === 2) return "你已经获得了七星神龙和神龙专属装备，不能再次挑战！";
      return {
        race: S.race,
        level: S.trueLevel,
        onWin: (w: PetOwner) => {
          const k = w as SevenDragonOwner;
          if ((k.sevenDragon ?? 0) !== 1) return [];
          k.sevenDragon = 2;
          const cards = ((k.items ??= {})["8"] ??= {});
          cards[String(S.card)] = (cards[String(S.card)] ?? 0) + 1;
          return [["onAmountUpdated", { amount: `8_${S.card}_0_1` }]];
        },
      };
    }
    const ball = S.balls[i];
    if (ball === undefined) return "这个挑战现在还不能进行哦！";
    if (state > 0) return "你已经召唤过七星神龙并获得了它的亚比蛋！";
    return {
      race: S.race,
      level: S.level(i + 1),
      onWin: (w: PetOwner) => (have(w as SevenDragonOwner, ball) > 0 ? [] : addItem(w as SevenDragonOwner, ball, 1)),
    };
  });
  const before = world.handlers?.get("SynthesizeExtension.57_8");
  world.xt("SynthesizeExtension.57_8", async (ctx, cmd) => {
    const id = Number(ctx.params.id) | 0;
    if (id !== S.exchange) return before ? before(ctx, cmd) : ctx.reply({ res: 0, id }, "57_8");
    const o = await deps.load(ctx);
    if ((o.sevenDragon ?? 0) > 0 || !S.balls.every((b) => have(o, b) > 0)) return ctx.reply({ res: 0, id }, "57_8");
    const msgs: Msg[] = [];
    for (const b of S.balls) msgs.push(...addItem(o, b, -1));
    msgs.push(...eggNow(o, S.egg));
    o.sevenDragon = 1;
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 1, id }, "57_8");
  });
}
