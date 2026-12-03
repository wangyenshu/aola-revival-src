// 永夜三巨头 (February 2013; its panel the copy of its re-run, 永夜三将！绝版来袭！, November 2013:
// activityres/activity130221/yongyethreetycoon) for the 2013 server, HolidayExtension:
//   "战胜三大将即可获得紫渊之石、红魔之石、绿焰之石，它们可以兑换三大将亚比蛋哦！" — 紫渊, 红魔 and 绿焰 together, a
//   team's battle ("一定要集合团队的力量": the panel's 开始挑战 asks a team of two or more);
//   紫渊之石 ×5, 红魔之石 ×5, 绿焰之石 ×5 each for its 亚比蛋, once ("紫渊、红魔和绿焰最多只能兑换1次哦！");
//   each egg for 120 星币 (星币力量), once.
//   Challenge3Pet_1 {} -> {arr: [exchanged, 紫渊之石, 红魔之石, 绿焰之石, won]}   exchanged bit by bit (紫渊 1,
//        红魔 2, 绿焰 4); won > 0 shows 已战胜
//   Challenge3Pet_2 {id} -> {res}   5 of its 之石 for the egg: 1, -1 had, -2 too few
//   Challenge3Pet_3 {id} -> {res}   the egg for 120 星币: 1, -1 bought, 101 星币不足
//   Challenge3Pet_4 {} -> {flag}    the eggs bought, bit by bit
//   startFight(99, {handler: "yongye"})   the three 大将 (a team's battle)
// The eggs: 紫小渊 (945), 小红魔 (972), 小绿焰 (1085).
// The 2013 server is lost. RECONSTRUCTED: the 大将's levels (100), a 之石 of each for each win (no limit a
// day), 已战胜 once won.

import { addTeamFight, type Msg } from "./battle.ts";
import type { PetOwner } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";
import type { TeamSpec } from "./teambattle.ts";

const H = "HolidayExtension";
const C = "Challenge3Pet";

export const YONGYE = {
  /** 紫渊, 红魔, 绿焰: the 大将 and their eggs, in the panel's order. */
  foes: [
    { race: 946, level: 100, egg: 945 },
    { race: 973, level: 100, egg: 972 },
    { race: 1086, level: 100, egg: 1085 },
  ],
  need: 5,
  price: 120,
};

export interface YongYeRec {
  stones?: number[];
  exchanged?: number;
  bought?: number;
  won?: number;
}
export interface YongYeOwner extends PetOwner {
  items?: Record<string, Record<string, number>>;
  xingbi?: number;
  yongye?: YongYeRec;
}
export interface YongYeDeps {
  load(ctx: XtContext): Promise<YongYeOwner>;
  save(o: PetOwner): Promise<void>;
}

const rec = (o: YongYeOwner) => (o.yongye ??= {});
const stones = (r: YongYeRec) => (r.stones ??= [0, 0, 0]);

/** A win: a 之石 of each. */
function win(o: YongYeOwner): Msg[] {
  const r = rec(o);
  const s = stones(r);
  for (let i = 0; i < 3; i++) s[i] = Math.min(9999, s[i] + 1);
  r.won = (r.won ?? 0) + 1;
  return [];
}

export function installYongYe(world: World, deps: YongYeDeps): void {
  world.xt(`${H}.${C}_1`, async (ctx) => {
    const r = rec(await deps.load(ctx));
    const s = stones(r);
    ctx.reply({ arr: [r.exchanged ?? 0, s[0], s[1], s[2], r.won ?? 0] }, `${C}_1`);
  });
  world.xt(`${H}.${C}_2`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const id = Number(ctx.params.id) | 0;
    const foe = YONGYE.foes[id];
    if (!foe) return ctx.reply({ res: 0 }, `${C}_2`);
    if (((r.exchanged ?? 0) >> id) & 1) return ctx.reply({ res: -1 }, `${C}_2`);
    const s = stones(r);
    if (s[id] < YONGYE.need) return ctx.reply({ res: -2 }, `${C}_2`);
    s[id] -= YONGYE.need;
    r.exchanged = (r.exchanged ?? 0) | (1 << id);
    const msgs = eggNow(o, foe.egg);
    await deps.save(o);
    for (const [c, b] of msgs) ctx.reply(b, c);
    ctx.reply({ res: 1 }, `${C}_2`);
  });
  world.xt(`${H}.${C}_3`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const id = Number(ctx.params.id) | 0;
    const foe = YONGYE.foes[id];
    if (!foe) return ctx.reply({ res: 0 }, `${C}_3`);
    if (((r.bought ?? 0) >> id) & 1) return ctx.reply({ res: -1 }, `${C}_3`);
    if ((o.xingbi ?? 0) < YONGYE.price) return ctx.reply({ res: 101 }, `${C}_3`);
    o.xingbi = (o.xingbi ?? 0) - YONGYE.price;
    r.bought = (r.bought ?? 0) | (1 << id);
    const msgs = eggNow(o, foe.egg);
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    for (const [c, b] of msgs) ctx.reply(b, c);
    ctx.reply({ res: 1 }, `${C}_3`);
  });
  world.xt(`${H}.${C}_4`, async (ctx) => {
    ctx.reply({ flag: rec(await deps.load(ctx)).bought ?? 0 }, `${C}_4`);
  });

  // The three 大将 together: a team's battle (the panel starts it for a team of two or more; alone, as
  // teamFight does, the first of them).
  addTeamFight(world, "handler:yongye", (): TeamSpec => ({
    foes: YONGYE.foes.map((f) => ({ race: f.race, level: f.level })),
    asked: YONGYE.foes[1].race,
    onWin: (w) => win(w as YongYeOwner),
  }));
}
