// 炎龙之子——炎·阳！ (September 2013, 六龙 of 新英雄王大赛; its panel the copy of June 2016,
// activityres/activity130926/yanyang) for the 2013 server, HolidayExtension: "炎龙之子——炎·阳降临！战胜三态炎·阳，
// 就能获得炎·阳亚比蛋。" — 炎·阳 (难度 3), 炎王 (4), then 炎王's 炎龙之身 (5), each once beaten (or for 星币: 68, 108,
// 168: 星币战胜) opening the next; the third brings 炎·阳亚比蛋 (1753). Three 祝福 for 炎之能量 (859: "在“满级大抽奖”中
// 获得，可用于炎阳挑战", or 1 星币 each), on the player's 亚比 in each of these battles: 力量祝福 双攻等级+1 (8),
// 防御祝福 双防等级+1 (8), 生命祝福 体力值+300 (10).
//   130927FS_1 {} -> {prog, buff, bn}   the three beaten so far (0–3), the 祝福 had bit by bit, bn (an Array the panel
//        keeps and does not read: [])
//   130927FS_2 {index} -> {suc}   a 祝福 for its 炎之能量
//   130927FS_3 {index} -> {res}   the next of the three beaten for 星币: 1, 101 星币不足
//   130927FS_4 {num} -> {res}   num 炎之能量 for num 星币
//   startFight(99, {handler: "130927FS_f", index})   the next of the three
// The 2013 server is lost. RECONSTRUCTED: the three's levels (80, 100, 120, by their 难度), 炎龙之身 as 炎王 (its
// own species is not in the tables), the 祝福 kept for every battle of the three once had.

import { addHandlerFight, type Battle, type Msg } from "./battle.ts";
import type { PetOwner } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";
const C = "130927FS";

export const YANYANG = {
  /** 炎·阳, 炎王, 炎龙之身: species and level. */
  foes: [
    { race: 1753, level: 80 },
    { race: 1754, level: 100 },
    { race: 1754, level: 120 },
  ],
  prices: [68, 108, 168],
  egg: 1753,
  energy: 859,
  /** 炎之能量 for each 祝福: 力量, 防御, 生命. */
  costs: [8, 8, 10],
  hp: 300,
};

/** 炎之能量 (the January 2013 table lacks it; the client's row: LaterItems). */
export const YANYANG_ITEM_ROWS: Record<string, [number, number, number, number, number, string]> = {
  "859": [0, 0, 0, 9999, 0, "炎之能量"],
};

export interface YanYangRec {
  prog?: number;
  buff?: number;
}
export interface YanYangOwner extends PetOwner {
  items?: Record<string, Record<string, number>>;
  xingbi?: number;
  yanyang?: YanYangRec;
}
export interface YanYangDeps {
  load(ctx: XtContext): Promise<YanYangOwner>;
  save(o: PetOwner): Promise<void>;
}

const rec = (o: YanYangOwner) => (o.yanyang ??= {});
const bag = (o: YanYangOwner) => ((o.items ??= {})["2"] ??= {});

/** One of the three beaten (by a win or 星币): the third brings the egg. */
function beaten(o: YanYangOwner): Msg[] {
  const r = rec(o);
  r.prog = Math.min(3, (r.prog ?? 0) + 1);
  return r.prog === 3 ? eggNow(o, YANYANG.egg) : [];
}

/** The 祝福 had, on the player's 亚比 as the battle begins. */
export function bless(buff: number, b: Battle): void {
  if (buff & 1) for (const k of ["atk", "satk"] as const) b.mine.stages[k] = Math.min(6, (b.mine.stages[k] ?? 0) + 1);
  if (buff & 2) for (const k of ["def", "sdef"] as const) b.mine.stages[k] = Math.min(6, (b.mine.stages[k] ?? 0) + 1);
  if (buff & 4) {
    b.mine.stats = b.mine.stats.slice();
    b.mine.stats[0] += YANYANG.hp;
    b.mine.pet.hp += YANYANG.hp;
  }
}

export function installYanYang(world: World, deps: YanYangDeps): void {
  const pay = (ctx: XtContext, o: YanYangOwner, price: number) => {
    if ((o.xingbi ?? 0) < price) return false;
    o.xingbi = (o.xingbi ?? 0) - price;
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    return true;
  };

  world.xt(`${H}.${C}_1`, async (ctx) => {
    const r = rec(await deps.load(ctx));
    ctx.reply({ prog: r.prog ?? 0, buff: r.buff ?? 0, bn: [] }, `${C}_1`);
  });
  world.xt(`${H}.${C}_2`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const index = Number(ctx.params.index) | 0;
    const cost = YANYANG.costs[index];
    const items = bag(o);
    const have = items[String(YANYANG.energy)] ?? 0;
    if (cost === undefined || ((r.buff ?? 0) >> index) & 1 || have < cost) return ctx.reply({ suc: false }, `${C}_2`);
    if (have - cost > 0) items[String(YANYANG.energy)] = have - cost;
    else delete items[String(YANYANG.energy)];
    r.buff = (r.buff ?? 0) | (1 << index);
    await deps.save(o);
    ctx.reply({ amount: `2_${YANYANG.energy}_0_${-cost}` }, "onAmountUpdated");
    ctx.reply({ suc: true }, `${C}_2`);
  });
  world.xt(`${H}.${C}_3`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const index = Number(ctx.params.index) | 0;
    if (index !== (r.prog ?? 0) || index > 2) return ctx.reply({ res: 0 }, `${C}_3`);
    if (!pay(ctx, o, YANYANG.prices[index])) return ctx.reply({ res: 101 }, `${C}_3`);
    const msgs = beaten(o);
    await deps.save(o);
    for (const [c, b] of msgs) ctx.reply(b, c);
    ctx.reply({ res: 1 }, `${C}_3`);
  });
  world.xt(`${H}.${C}_4`, async (ctx) => {
    const o = await deps.load(ctx);
    const items = bag(o);
    const have = items[String(YANYANG.energy)] ?? 0;
    const num = Math.min(Number(ctx.params.num) | 0, 9999 - have);
    if (num <= 0) return ctx.reply({ res: 0 }, `${C}_4`);
    if (!pay(ctx, o, num)) return ctx.reply({ res: 101 }, `${C}_4`);
    items[String(YANYANG.energy)] = have + num;
    await deps.save(o);
    ctx.reply({ amount: `2_${YANYANG.energy}_0_${num}` }, "onAmountUpdated");
    ctx.reply({ res: 1 }, `${C}_4`);
  });

  addHandlerFight(world, `${C}_f`, async (_ctx, owner) => {
    const r = rec(owner as YanYangOwner);
    const foe = YANYANG.foes[r.prog ?? 0];
    if (!foe) return "你已经战胜了三态炎·阳哦！";
    const buff = r.buff ?? 0;
    return {
      race: foe.race,
      level: foe.level,
      adjust: (b: Battle) => bless(buff, b),
      onWin: (w: PetOwner) => ((rec(w as YanYangOwner).prog ?? 0) >= 3 ? [] : beaten(w as YanYangOwner)),
    };
  });
}
