// 神龙使领取 (November 2012, activityres/threemonthsvip/threemonthsvippanel, the left-top icon
// threeMonthsVipIcon): "需要充值N个月蓝宝石，才能领取第N只绝版神龙使奖励哦！" Three gifts, one for each month of
// 蓝宝石 bought; each is the 亚比蛋 of one 神龙使 the player chooses (ChooseDragonPanel: 红莲, 苍蓝, 碎风, 凌云,
// 寒霜, 巨岩, 斗神, 幻灵, 零宇, 雷泽, 地裂; the panel's BONUSES, PET_BOSSEGG of the first form: 炎 776 …).
//   MemberExtension 11_22 {}       -> 11_22 {num, st}   num the months bought (0–3), st the gifts taken (bits)
//   MemberExtension 11_23 {id, gi} -> 11_23 {res}       gift id (0–2) as 神龙使 gi (0–10): its egg
// The panel shows the egg whatever the answer, and marks the gift taken.
//
// The 2012 server is lost, and the revival sells no 蓝宝石: RECONSTRUCTED that a 蓝宝石 counts as having
// bought the three months (as 天界十二宫's 天神 take a 蓝宝石 for "充值1个月蓝宝石").

import type { Msg } from "./battle.ts";
import { eggNow } from "./sevenstar.ts";
import type { World } from "./server.ts";

const M = "MemberExtension";

/** The 神龙使's eggs, in the panel's order (BONUSES: the first form of each). */
export const VIP_DRAGON_EGGS = [776, 805, 850, 885, 920, 965, 1091, 1140, 1191, 1228, 1270];
/** The gifts: one for each month (MAX_NUM). */
export const VIP_DRAGON_GIFTS = 3;

export interface VipDragonOwner {
  vip?: boolean;
  items?: Record<string, Record<string, number>>;
  /** 神龙使: the gifts taken (bit n: gift n). */
  vipDragons?: number;
}

export interface VipDragonDeps<O extends VipDragonOwner> {
  load: (ctx: import("./server.ts").XtContext) => Promise<O>;
  save: (o: O) => Promise<void>;
}

export function installVipDragons<O extends VipDragonOwner>(world: World, deps: VipDragonDeps<O>): void {
  const months = (o: O) => (o.vip ? VIP_DRAGON_GIFTS : 0);

  world.xt(`${M}.11_22`, async (ctx) => {
    const o = await deps.load(ctx);
    ctx.reply({ num: months(o), st: o.vipDragons ?? 0 }, "11_22");
  });

  world.xt(`${M}.11_23`, async (ctx) => {
    const o = await deps.load(ctx);
    const id = Number(ctx.params.id) | 0;
    const gi = Number(ctx.params.gi) | 0;
    const taken = o.vipDragons ?? 0;
    const egg = VIP_DRAGON_EGGS[gi];
    if (id < 0 || id >= months(o) || taken & (1 << id) || egg === undefined) return ctx.reply({ res: false }, "11_23");
    o.vipDragons = taken | (1 << id);
    const msgs: Msg[] = eggNow(o, egg);
    await deps.save(o);
    for (const [cmd, body] of msgs) ctx.reply(body, cmd);
    ctx.reply({ res: true }, "11_23");
  });
}
