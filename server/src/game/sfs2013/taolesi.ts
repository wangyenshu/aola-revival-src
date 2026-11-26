// 小心！桃乐丝！ (April 2013; the panels are the February 2014 re-run's) for the 2013 server: 炫光森林's
// 炫光萌主, the 魔法阵 to cross for 桃乐丝 (activityres/activity130418/bewaretaolesi: tlsres, tlspanel,
// tlsgame), HolidayExtension:
//
//   130419peach_panel {}      -> {game, daily, times}   营救 played today (20 a day: Act130418_Config),
//        the day's gift taken; 托托's 特训 today (its game, of 2014, is not in this world)
//   130419peach_daily {}      -> {bn}   the day's gift
//   130419peach_start {}      -> {result}   a 营救 for 5 魔法币 (item 760): 2, or 0 short
//   130419peach_treasure {}   -> {suc, bn}   a 宝箱 of the 魔法阵 opened (6 on each of its maps:
//        TLSGameConfig)
//   130419peach_buy {index}   -> {result}   0: 探路狗狗 for 2 星币, 1: 复活 for 5 星币 (1, or 101 short)
//   130419peach_end {}        the game left
//   54_2 {raceId: 1535}       桃乐丝 at the 魔法阵's end (fightWithPetByRaceId), to be caught; it runs
//        away after 5 rounds ("桃乐丝战斗5回合就会逃走哦！")
//
// 魔法币 come from 幻虫 (751, 炫光森林's and 冰雪星's: "与幻虫战斗有机会获得", planetacts.ts WILD_DROPS) and for
// 1 星币 each (MaterialExtension.buyMaterial: Act130418_BuyItemPanel).
//
// The 2013 server is lost. RECONSTRUCTED: the day's gift (5 魔法币, a 营救's), a 宝箱's prize (100
// 经验 for the first 亚比 or 100 晶币, by chance), 桃乐丝 at Lv20 and once a 营救 (the server cannot
// tell the 魔法阵 crossed), one 魔法币 a 幻虫 beaten. Lost: the other prizes of the 宝箱 (桃桃蝴蝶,
// 皮鞋, 小狗, 安睡车 and 学习力果实, of no table of 2013).

import { addRobotCatch, gainExp, type Msg } from "./battle.ts";
import type { PetOwner, PetTables } from "./pets.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";

export const TAOLESI = {
  coin: 760,
  cost: 5,
  daily: 20,
  gift: 5,
  treasures: 6,
  /** A 宝箱's 经验 or 晶币. */
  prize: 100,
  dogPrice: 2,
  revivePrice: 5,
  pet: { race: 1535, level: 20, flee: 5 },
};
/** 魔法币: 1 星币 in the shop, the row as the server's table has it (the April 2013 one is lost). */
export const TAOLESI_ITEM_ROWS: Record<string, [number, number, number, number, number, string]> = {
  "760": [0, 0, 1, 9999, 0, "魔法币"],
};

export interface TaolesiRec {
  day?: string;
  games?: number;
  gift?: boolean;
  /** The 营救 begun: its 宝箱 opened, and whether 桃乐丝 may still be fought. */
  run?: { open: number; pet: boolean; over?: boolean };
}
export interface TaolesiOwner extends PetOwner {
  items?: Record<string, Record<string, number>>;
  xingbi?: number;
  score?: number;
  taolesi?: TaolesiRec;
}
export interface TaolesiDeps {
  load(ctx: XtContext): Promise<TaolesiOwner>;
  save(o: TaolesiOwner): Promise<void>;
  today(): string;
  tables?(): Promise<PetTables>;
  rng?: () => number;
}

const bag = (o: TaolesiOwner) => ((o.items ??= {})["2"] ??= {});
function addItem(o: TaolesiOwner, id: number, n: number): Msg {
  const b = bag(o);
  b[String(id)] = Math.max(0, (b[String(id)] ?? 0) + n);
  if (!b[String(id)]) delete b[String(id)];
  return ["onAmountUpdated", { amount: `2_${id}_0_${n}` }];
}

export function installTaolesi(world: World, deps: TaolesiDeps): void {
  const rng = deps.rng ?? Math.random;
  const rec = (o: TaolesiOwner) => {
    const r = (o.taolesi ??= {});
    if (r.day !== deps.today()) {
      r.day = deps.today();
      r.games = 0;
      r.gift = false;
    }
    return r;
  };
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [c, b] of msgs) ctx.reply(b, c);
  };

  world.xt(`${H}.130419peach_panel`, async (ctx) => {
    const r = rec(await deps.load(ctx));
    ctx.reply({ game: r.games ?? 0, daily: !!r.gift, times: 0 }, "130419peach_panel");
  });
  world.xt(`${H}.130419peach_daily`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if (r.gift) return ctx.reply({ bn: [] }, "130419peach_daily");
    r.gift = true;
    const msg = addItem(o, TAOLESI.coin, TAOLESI.gift);
    await deps.save(o);
    send(ctx, [msg]);
    ctx.reply({ bn: [{ type: 2, id: TAOLESI.coin, num: TAOLESI.gift }] }, "130419peach_daily");
  });
  world.xt(`${H}.130419peach_start`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if ((r.games ?? 0) >= TAOLESI.daily || (bag(o)[String(TAOLESI.coin)] ?? 0) < TAOLESI.cost) return ctx.reply({ result: 0 }, "130419peach_start");
    r.games = (r.games ?? 0) + 1;
    r.run = { open: 0, pet: true };
    const msg = addItem(o, TAOLESI.coin, -TAOLESI.cost);
    await deps.save(o);
    send(ctx, [msg]);
    ctx.reply({ result: 2 }, "130419peach_start");
  });
  world.xt(`${H}.130419peach_treasure`, async (ctx) => {
    const o = await deps.load(ctx);
    const run = rec(o).run;
    if (!run || run.over || run.open >= TAOLESI.treasures) return ctx.reply({ suc: false }, "130419peach_treasure");
    run.open += 1;
    const msgs: Msg[] = [];
    const bn: { type: number; id: number; num: number }[] = [];
    const pet = o.pets?.[0];
    // 经验 for the first 亚比 or 晶币, by chance (晶币 when the 亚比 is at Lv100).
    if (rng() < 0.5 && pet && pet.level < 100 && deps.tables) {
      msgs.push(...gainExp(await deps.tables(), pet, TAOLESI.prize).msgs);
      bn.push({ type: 101, id: -1, num: TAOLESI.prize });
    } else {
      o.score = (o.score ?? 0) + TAOLESI.prize;
      msgs.push(["onScoreUpdated", { score: o.score }]);
      bn.push({ type: 100, id: -1, num: TAOLESI.prize });
    }
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ suc: true, bn }, "130419peach_treasure");
  });
  world.xt(`${H}.130419peach_buy`, async (ctx) => {
    const o = await deps.load(ctx);
    const run = rec(o).run;
    const price = Number(ctx.params.index) === 0 ? TAOLESI.dogPrice : TAOLESI.revivePrice;
    if (!run || run.over) return ctx.reply({ result: 0 }, "130419peach_buy");
    if ((o.xingbi ?? 0) < price) return ctx.reply({ result: 101 }, "130419peach_buy");
    o.xingbi = (o.xingbi ?? 0) - price;
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    ctx.reply({ result: 1 }, "130419peach_buy");
  });
  world.xt(`${H}.130419peach_end`, async (ctx) => {
    const o = await deps.load(ctx);
    const run = rec(o).run;
    if (run) {
      run.over = true;
      await deps.save(o);
    }
    ctx.reply({}, "130419peach_end");
  });
  addRobotCatch(world, TAOLESI.pet.race, async (_ctx, owner) => {
    const o = owner as TaolesiOwner;
    const run = rec(o).run;
    if (!run?.pet) return undefined;
    run.pet = false;
    await deps.save(o);
    return { level: TAOLESI.pet.level, flee: TAOLESI.pet.flee };
  });
}
