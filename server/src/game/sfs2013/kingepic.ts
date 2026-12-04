// 万王史诗 (January – December 2014, 蓝宝乐园 and 万王之殿): a 圣王 a month for 蓝宝石. Its panel
// (bariconpanels/kingepicpanel, the copy of December 2014: Config.ALL_MONTH_PET_EGG, CURRENT_MONTH 11, 混沌巨龙)
// gives each month's 圣王 亚比蛋, and after a year of 蓝宝石 the 万王之王 圣王麒麟's. GetPreMonthPetPl lists
// the twelve months, three a page, for a 年费 蓝宝石 to take the months before.
//
// The panel asks MemberExtension 11_12 and 11_13, as 天界十二宫's 天神 panels of 2013 did (zodiac.ts): the
// revival's copy has them renamed KE11_12 and KE11_13 (rebuild/build/all.sh, abc_rename) so the two
// activities keep their own states.
//   KE11_12 {}     -> {res, need, dragon, fop}  res: a state a month, "s0,…,s11" (0 not to be got, 1 got,
//        2 to be got); need: the months of 蓝宝石 still wanted for the 万王之王; dragon: its state; fop: the
//        首充礼包 of 2015 (2: taken, the panel's own words: "超值首充礼包仅能领取1次！")
//   KE11_13 {id}   -> {res}   id 0–11 the month's 圣王 egg; 12 the 万王之王's (圣王麒麟, 1868)
//
// The 2014 server is lost, and the revival sells no 蓝宝石. RECONSTRUCTED: a 蓝宝石 counts as the 年费
// 蓝宝石 of the whole year (as 神龙使's and the 天神's do: vipdragons.ts, zodiac.ts), so every month's 圣王
// and the 万王之王 are to be got, once each; another player is told how many months are wanted (12).

import type { World, XtContext } from "./server.ts";
import { eggNow } from "./sevenstar.ts";

/** The 圣王 of each month (Config.ALL_MONTH_PET_EGG): 小冲 … 小巨龙. */
export const KING_EGGS = [1870, 1923, 1973, 2014, 2053, 2100, 2138, 2208, 2247, 2281, 2310, 2338] as const;
/** The 万王之王 (KingEpicMainPanel.YERA_BOSS_BONUS_STATE): 圣麒, which grows into 圣王麒麟. */
export const YEAR_EGG = 1868;
export const YEAR_INDEX = 12;
export const YEAR_MONTHS = 12;
export const KING_STATE = { CAN_NOT_GET: 0, GOT: 1, CAN_GET: 2 } as const;

export interface KingEpicOwner {
  vip?: boolean;
  items?: Record<string, Record<string, number>>;
  /** 万王史诗: what was taken, bit n month n (bit 12 the 万王之王). */
  kingEpic?: number;
}

export interface KingEpicDeps<O extends KingEpicOwner> {
  load(ctx: XtContext): Promise<O>;
  save(o: O): Promise<void>;
}

const M = "MemberExtension";

export function installKingEpic<O extends KingEpicOwner>(world: World, deps: KingEpicDeps<O>): void {
  const state = (o: O, i: number) =>
    ((o.kingEpic ?? 0) >> i) & 1 ? KING_STATE.GOT : o.vip ? KING_STATE.CAN_GET : KING_STATE.CAN_NOT_GET;

  world.xt(`${M}.KE11_12`, async (ctx) => {
    const o = await deps.load(ctx);
    ctx.reply(
      {
        res: KING_EGGS.map((_, i) => state(o, i)).join(","),
        need: o.vip ? 0 : YEAR_MONTHS,
        dragon: state(o, YEAR_INDEX),
        fop: 2,
      },
      "KE11_12",
    );
  });

  world.xt(`${M}.KE11_13`, async (ctx) => {
    const o = await deps.load(ctx);
    const id = Number(ctx.params.id);
    const egg = id === YEAR_INDEX ? YEAR_EGG : Number.isInteger(id) ? KING_EGGS[id] : undefined;
    if (egg === undefined || state(o, id) !== KING_STATE.CAN_GET) return ctx.reply({ res: false }, "KE11_13");
    o.kingEpic = (o.kingEpic ?? 0) | (1 << id);
    const msgs = eggNow(o, egg);
    await deps.save(o);
    for (const [cmd, body] of msgs) ctx.reply(body, cmd);
    ctx.reply({ res: true }, "KE11_13");
  });
}
