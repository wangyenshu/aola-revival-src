// 冰龙之子——冰罗皇 (December 2013, 六龙 of 新英雄王大赛; its panel the copy of June 2016,
// activityres/activity131226/duoduoluochallenge) for the 2013 server, HolidayExtension: three challenges in turn,
// each passed by a win or for 星币 (50, 120, 180), the third bringing 多多罗亚比蛋 (1872):
//   多多罗: "多多罗每5回合会得到影的指示聚集冰之力量提升全属性等级。使用10个冰印可令影无法指挥多多罗，不再提升全属性。"
//   冰罗皇: "冰罗皇不断凝聚冰之力量，每5回合回复1/5最大体力值并令对方停止行动1回合。使用25个冰印阻止冰罗皇恢复体力值。"
//   冰罗皇·冰龙态: "会释放防御冰晶和特防冰晶抵御一切攻击。使用40个冰印可令背包亚比+200攻击和特攻。" Its tries a day
//        ("今天剩余挑战次数").
// 冰印 (994) come from 收集冰印, the panel's little game (drag the 冰印 into the circle: 60 seconds, 13 at most), with a
// rest after each ("能量还没有恢复哦", or 1 星币 a minute), or for 1 星币 each.
//   131227MML_panel {} -> {p, b, f, cd, g, m}   the challenges passed (0–3), the 冰印 used bit by bit, the 冰龙态's tries
//        left today, the game's rest (seconds), the games played, the second egg taken (0, 1)
//   131227MML_seal {} -> {r}   the 冰印 of the challenge in turn used: 1, or 0 too few
//   131227MML_buy {} -> {r}   the challenge in turn passed for 星币: 1, 101 星币不足
//   131227MML_buyCD {num} -> {res}   num minutes of the rest for num 星币
//   131227MML_buyToken {num} -> {r, bn}   num 冰印 for num 星币
//   131227MML_game {num} -> {suc}   a game's 冰印 (then 54_14 {bn}, which the panel shows)
//   131227MML_more {} -> {suc, bn}   once the three are passed, a second 多多罗亚比蛋, once (btngetsecondicedragon)
//   startFight(99, {handler: "131227MML_f"})   the challenge in turn
// The 2013 server is lost. RECONSTRUCTED: the levels (80, 100, 120), 冰龙态's 冰晶 (防御 and 特防 +2 as it comes out),
// its eight tries a day (as 帝卡's 影龙之身), the game's rest (five minutes).

import { addHandlerFight, type Battle, type Msg } from "./battle.ts";
import type { PetOwner } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";
const C = "131227MML";

export const DUODUOLUO = {
  foes: [
    { race: 1872, level: 80 },
    { race: 1873, level: 100 },
    { race: 1873, level: 120 },
  ],
  prices: [50, 120, 180],
  seals: [10, 25, 40],
  seal: 994,
  egg: 1872,
  tries: 8,
  gameMax: 13,
  rest: 5 * 60,
};

/** 冰印 (the January 2013 table lacks it; the client's row: LaterItems). */
export const DUODUOLUO_ITEM_ROWS: Record<string, [number, number, number, number, number, string]> = {
  "994": [0, 0, 0, 9999, 0, "冰印"],
};

export interface DuoduoluoRec {
  p?: number;
  b?: number;
  day?: string;
  tries?: number;
  restUntil?: number;
  g?: number;
  m?: boolean;
}
export interface DuoduoluoOwner extends PetOwner {
  items?: Record<string, Record<string, number>>;
  xingbi?: number;
  duoduoluo?: DuoduoluoRec;
}
export interface DuoduoluoDeps {
  load(ctx: XtContext): Promise<DuoduoluoOwner>;
  save(o: PetOwner): Promise<void>;
  today(): string;
  now(): number;
}

const rec = (o: DuoduoluoOwner) => (o.duoduoluo ??= {});
const bag = (o: DuoduoluoOwner) => ((o.items ??= {})["2"] ??= {});

/** The challenge in turn passed: the third brings the egg. */
function passed(o: DuoduoluoOwner): Msg[] {
  const r = rec(o);
  r.p = Math.min(3, (r.p ?? 0) + 1);
  return r.p === 3 ? eggNow(o, DUODUOLUO.egg) : [];
}

/** A challenge's traits, its 冰印 used or not. */
export function duoduoluoTraits(index: number, sealed: boolean, b: Battle): void {
  if (index === 0 && !sealed) {
    b.boss = { ...(b.boss ?? {}), upEvery: { every: 5, stats: ["atk", "def", "satk", "sdef", "spd"], delta: 1, words: "得到影的指示，聚集冰之力量！" } };
  }
  if (index === 1) b.boss = { ...(b.boss ?? {}), healEvery: { every: 5, frac: 0.2, rest: true, heal: !sealed } };
  if (index === 2) {
    // 防御冰晶 and 特防冰晶.
    b.wild.stages.def = Math.min(6, (b.wild.stages.def ?? 0) + 2);
    b.wild.stages.sdef = Math.min(6, (b.wild.stages.sdef ?? 0) + 2);
    if (sealed) b.bagUp = [[{ stats: ["atk", "satk"], delta: 200, flat: true }], []];
  }
}

export function installDuoduoluo(world: World, deps: DuoduoluoDeps): void {
  const triesLeft = (r: DuoduoluoRec) => DUODUOLUO.tries - (r.day === deps.today() ? (r.tries ?? 0) : 0);
  const restLeft = (r: DuoduoluoRec) => Math.max(0, Math.ceil(((r.restUntil ?? 0) - deps.now()) / 1000));
  const pay = (ctx: XtContext, o: DuoduoluoOwner, price: number) => {
    if ((o.xingbi ?? 0) < price) return false;
    o.xingbi = (o.xingbi ?? 0) - price;
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    return true;
  };
  const addSeals = (o: DuoduoluoOwner, n: number) => {
    const items = bag(o);
    const have = items[String(DUODUOLUO.seal)] ?? 0;
    const add = Math.max(0, Math.min(n, 9999 - have));
    if (add) items[String(DUODUOLUO.seal)] = have + add;
    return add;
  };

  world.xt(`${H}.${C}_panel`, async (ctx) => {
    const r = rec(await deps.load(ctx));
    ctx.reply({ p: r.p ?? 0, b: r.b ?? 0, f: Math.max(0, triesLeft(r)), cd: restLeft(r), g: r.g ?? 0, m: r.m ? 1 : 0 }, `${C}_panel`);
  });
  world.xt(`${H}.${C}_seal`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const i = r.p ?? 0;
    const need = DUODUOLUO.seals[i];
    const items = bag(o);
    const have = items[String(DUODUOLUO.seal)] ?? 0;
    if (need === undefined || ((r.b ?? 0) >> i) & 1 || have < need) return ctx.reply({ r: 0 }, `${C}_seal`);
    if (have - need > 0) items[String(DUODUOLUO.seal)] = have - need;
    else delete items[String(DUODUOLUO.seal)];
    r.b = (r.b ?? 0) | (1 << i);
    await deps.save(o);
    ctx.reply({ amount: `2_${DUODUOLUO.seal}_0_${-need}` }, "onAmountUpdated");
    ctx.reply({ r: 1 }, `${C}_seal`);
  });
  world.xt(`${H}.${C}_buy`, async (ctx) => {
    const o = await deps.load(ctx);
    const i = rec(o).p ?? 0;
    if (i > 2) return ctx.reply({ r: 0 }, `${C}_buy`);
    if (!pay(ctx, o, DUODUOLUO.prices[i])) return ctx.reply({ r: 101 }, `${C}_buy`);
    const msgs = passed(o);
    await deps.save(o);
    for (const [c, b] of msgs) ctx.reply(b, c);
    ctx.reply({ r: 1 }, `${C}_buy`);
  });
  world.xt(`${H}.${C}_buyCD`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const num = Math.min(Number(ctx.params.num) | 0, Math.ceil(restLeft(r) / 60));
    if (num <= 0) return ctx.reply({ res: 0 }, `${C}_buyCD`);
    if (!pay(ctx, o, num)) return ctx.reply({ res: 101 }, `${C}_buyCD`);
    r.restUntil = (r.restUntil ?? 0) - num * 60 * 1000;
    await deps.save(o);
    ctx.reply({ res: 1 }, `${C}_buyCD`);
  });
  world.xt(`${H}.${C}_buyToken`, async (ctx) => {
    const o = await deps.load(ctx);
    const num = Math.min(Number(ctx.params.num) | 0, 9999 - (bag(o)[String(DUODUOLUO.seal)] ?? 0));
    if (num <= 0) return ctx.reply({ r: 0, bn: [] }, `${C}_buyToken`);
    if (!pay(ctx, o, num)) return ctx.reply({ r: 101, bn: [] }, `${C}_buyToken`);
    addSeals(o, num);
    await deps.save(o);
    ctx.reply({ amount: `2_${DUODUOLUO.seal}_0_${num}` }, "onAmountUpdated");
    ctx.reply({ r: 1, bn: [{ type: 2, id: DUODUOLUO.seal, num }] }, `${C}_buyToken`);
  });
  world.xt(`${H}.${C}_game`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if (restLeft(r) > 0) return ctx.reply({ suc: false }, `${C}_game`);
    const num = Math.max(0, Math.min(Number(ctx.params.num) | 0, DUODUOLUO.gameMax));
    const add = addSeals(o, num);
    r.g = (r.g ?? 0) + 1;
    r.restUntil = deps.now() + DUODUOLUO.rest * 1000;
    await deps.save(o);
    if (add) ctx.reply({ amount: `2_${DUODUOLUO.seal}_0_${add}` }, "onAmountUpdated");
    ctx.reply({ suc: true }, `${C}_game`);
    ctx.reply({ bn: add ? [{ type: 2, id: DUODUOLUO.seal, num: add }] : [] }, "54_14");
  });
  world.xt(`${H}.${C}_more`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if ((r.p ?? 0) < 3 || r.m) return ctx.reply({ suc: false }, `${C}_more`);
    r.m = true;
    const msgs = eggNow(o, DUODUOLUO.egg);
    await deps.save(o);
    for (const [c, b] of msgs) ctx.reply(b, c);
    ctx.reply({ suc: true, bn: [{ type: 102, id: DUODUOLUO.egg, num: 1 }] }, `${C}_more`);
  });

  addHandlerFight(world, `${C}_f`, async (_ctx, owner) => {
    const o = owner as DuoduoluoOwner;
    const r = rec(o);
    const i = r.p ?? 0;
    const foe = DUODUOLUO.foes[i];
    if (!foe) return "你已经战胜了冰罗皇·冰龙态哦！";
    if (i === 2) {
      if (triesLeft(r) <= 0) return "今天不能再挑战多多罗冰龙态了哦！";
      if (r.day !== deps.today()) {
        r.day = deps.today();
        r.tries = 0;
      }
      r.tries = (r.tries ?? 0) + 1;
      await deps.save(o);
    }
    const sealed = ((r.b ?? 0) >> i) & 1;
    return {
      race: foe.race,
      level: foe.level,
      adjust: (b: Battle) => duoduoluoTraits(i, !!sealed, b),
      onWin: (w: PetOwner) => ((rec(w as DuoduoluoOwner).p ?? 0) === i ? passed(w as DuoduoluoOwner) : []),
    };
  });
}
