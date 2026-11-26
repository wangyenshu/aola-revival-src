// 云空之国's activities of May 2014 (scene/holyarea, 数码迷城 and on). HolidayExtension:
//
// 盼达博士的心愿 (activityres/activity140509/pandadrpray, 数码迷城's btnPanda): the city rebuilt with 数码能源石,
// 10 a day, in four areas (信息塔 30 能源, 供电站 45, 净水站 75, 研究中心 100), each with four 奖品 on the
// way; the rest of an area for 2 星币 each 能源; all 250, 盼达博士's egg; three of its 专属紫装 for 星币 (the
// fourth is 研究中心's last 奖品). PDDPrayClient's commands:
//   PandaDoc_1 {}          -> {prg, f, flag}   each area's 能源, the egg taken, the 紫装 bought (bit i); the
//                                             day's 数码能源石 given first
//   PandaDoc_2 {id}        -> {c, bn}   a 数码能源石 used on area id: the 能源 it brought, the 奖品 reached
//   PandaDoc_3 {id, num}   -> {res, bn}   the rest of area id for 星币 (101 too few)
//   PandaDoc_4 {}          -> {bn}   盼达博士's egg, the city rebuilt
//   PandaDoc_5 {id}        -> {res, bn}   紫装 id (0–2: 盼达钢盾 90, 盼达护符 100, 盼达战靴 90 星币)
//
// 斗士豪达 (activityres/activity140509/haoda, btnhaoda): four 历险 in turn, 奥拉奇遇 (three questions, the
// client's), 圣光血脉 (盼达博士), 迷城之战 (暗影军团: 魔小兵, then 魔大将) and 热血乾坤 (斗士豪达), five tries a
// day at the fights; each passed for 星币 (28, 48, 88, 198); the last won, 斗士豪达's egg (the client shows it):
//   140509FighterHaoDa_panel {}    -> {p, lt}   the 历险 now (4: all), the day's tries left
//   140509FighterHaoDa_answer {}   -> {suc}     奥拉奇遇's questions answered
//   140509FighterHaoDa_buypass {}  -> {r}       the 历险 now passed for 星币 (101 too few)
//   startFight(99, {handler: "140509FighterHaoDa_f"})
//
// The 2014 server is lost. RECONSTRUCTED: 1 to 3 能源 a 数码能源石, the day's stones made up to 10 when the
// panel opens (每天登陆都能获得10个), 盼达博士 as its egg; 斗士豪达's levels (盼达博士 Lv80, two 魔小兵 Lv70
// then 魔大将 Lv80, 斗士豪达 Lv100) and its five tries a day; 圣光血脉 and 迷城之战 fought by the player's own
// 亚比, a win passing (the 斗士豪达 lent there, its 体力 to fill and its ten rounds, are not kept). Not kept:
// 供电站's 小能量果 and 光之印 (this server keeps no 印).

import { addHandlerFight, type Msg } from "./battle.ts";
import type { PetOwner } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";

type Prize = { item?: number; n?: number; coins?: number; card?: number } | null;
export const HOLYAREA = {
  panda: {
    stone: 1276,
    daily: 10,
    perStone: [1, 3],
    price: 2,
    egg: 2065,
    /** Each area's 能源 and its 奖品 at so many (null: not kept). */
    areas: [
      { total: 30, prizes: [[5, { item: 419, n: 2 }], [10, { item: 528, n: 3 }], [20, { coins: 20000 }], [30, { item: 416, n: 1 }]] },
      { total: 45, prizes: [[10, { item: 419, n: 3 }], [20, { item: 526, n: 3 }], [30, null], [45, null]] },
      { total: 75, prizes: [[15, { item: 419, n: 4 }], [30, { item: 524, n: 4 }], [50, { item: 506, n: 5 }], [75, { item: 681, n: 1 }]] },
      { total: 100, prizes: [[20, { item: 664, n: 2 }], [40, { item: 527, n: 5 }], [70, { item: 43, n: 1 }], [100, { card: 449 }]] },
    ] as { total: number; prizes: [number, Prize][] }[],
    purple: [
      { card: 450, price: 90 },
      { card: 451, price: 100 },
      { card: 452, price: 90 },
    ],
  },
  haoda: {
    daily: 5,
    prices: [28, 48, 88, 198],
    egg: 2063,
    fights: [
      null,
      { race: 2066, level: 80 },
      { race: 2061, level: 70, team: [{ race: 2061, level: 70 }, { race: 2062, level: 80 }] },
      { race: 2064, level: 100 },
    ] as ({ race: number; level: number; team?: { race: number; level: number }[] } | null)[],
  },
};

/** 数码能源石 and 万众天赋果 (the January 2013 tables lack them; the client's rows: LaterItems). */
export const HOLYAREA_ITEM_ROWS: Record<string, [number, number, number, number, number, string]> = {
  "1276": [0, 0, 0, 9999, 0, "数码能源石"],
  "681": [0, 0, 0, 999, 0, "万众天赋果"],
};

export interface HolyareaRec {
  panda?: { day?: string; prg?: number[]; got?: boolean; flag?: number };
  haoda?: { day?: string; used?: number; p?: number };
}
export interface HolyareaOwner extends PetOwner {
  items?: Record<string, Record<string, number>>;
  xingbi?: number;
  score?: number;
  holyarea?: HolyareaRec;
}
export interface HolyareaDeps {
  load(ctx: XtContext): Promise<HolyareaOwner>;
  save(o: PetOwner): Promise<void>;
  today(): string;
  rng?: () => number;
}

type Bonus = { type: number; id: number; num: number };
const int = (v: unknown) => Math.trunc(Number(v) || 0);
function add(o: HolyareaOwner, type: number, id: number, n: number): Msg {
  const b = ((o.items ??= {})[String(type)] ??= {});
  b[String(id)] = Math.max(0, Math.min(9999, (b[String(id)] ?? 0) + n));
  if (!b[String(id)]) delete b[String(id)];
  return ["onAmountUpdated", { amount: `${type}_${id}_0_${n}` }];
}

export function installHolyarea(world: World, deps: HolyareaDeps): void {
  const rng = deps.rng ?? Math.random;
  const rec = (o: HolyareaOwner) => (o.holyarea ??= {});
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [c, b] of msgs) ctx.reply(b, c);
  };
  const pay = (ctx: XtContext, o: HolyareaOwner, n: number) => {
    if ((o.xingbi ?? 0) < n) return false;
    o.xingbi = (o.xingbi ?? 0) - n;
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    return true;
  };

  // ------------------------------------------------------------ 盼达博士的心愿
  const P = HOLYAREA.panda;
  const panda = (o: HolyareaOwner) => {
    const r = (rec(o).panda ??= {});
    r.prg = P.areas.map((_, i) => Math.max(0, Math.min(P.areas[i].total, int(r.prg?.[i]))));
    r.flag ??= 0;
    return r;
  };
  /** Area id's 能源 raised by n: the 奖品 passed on the way, given; their replies. */
  const build = (o: HolyareaOwner, id: number, n: number, msgs: Msg[]): Bonus[] => {
    const r = panda(o);
    const area = P.areas[id];
    const from = r.prg![id];
    const to = Math.min(area.total, from + n);
    r.prg![id] = to;
    const bn: Bonus[] = [];
    for (const [at, prize] of area.prizes) {
      if (at <= from || at > to || !prize) continue;
      if (prize.item) {
        msgs.push(add(o, 2, prize.item, prize.n ?? 1));
        bn.push({ type: 2, id: prize.item, num: prize.n ?? 1 });
      }
      if (prize.card) {
        msgs.push(add(o, 8, prize.card, 1));
        bn.push({ type: 8, id: prize.card, num: 1 });
      }
      if (prize.coins) {
        o.score = (o.score ?? 0) + prize.coins;
        msgs.push(["onScoreUpdated", { score: o.score }]);
        bn.push({ type: 100, id: -1, num: prize.coins });
      }
    }
    return bn;
  };
  world.xt(`${H}.PandaDoc_1`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = panda(o);
    const msgs: Msg[] = [];
    if (r.day !== deps.today()) {
      r.day = deps.today();
      const have = o.items?.["2"]?.[String(P.stone)] ?? 0;
      if (have < P.daily) msgs.push(add(o, 2, P.stone, P.daily - have));
    }
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ prg: r.prg, f: !!r.got, flag: r.flag }, "PandaDoc_1");
  });
  world.xt(`${H}.PandaDoc_2`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = panda(o);
    const id = int(ctx.params.id);
    const area = P.areas[id];
    if (!area || r.prg![id] >= area.total || (o.items?.["2"]?.[String(P.stone)] ?? 0) < 1) return ctx.reply({ c: 0, bn: [] }, "PandaDoc_2");
    const [lo, hi] = P.perStone;
    const c = Math.min(area.total - r.prg![id], lo + Math.floor(rng() * (hi - lo + 1)));
    const msgs: Msg[] = [add(o, 2, P.stone, -1)];
    const bn = build(o, id, c, msgs);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ c, bn }, "PandaDoc_2");
  });
  world.xt(`${H}.PandaDoc_3`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = panda(o);
    const id = int(ctx.params.id);
    const area = P.areas[id];
    const need = area ? area.total - r.prg![id] : 0;
    if (need <= 0) return ctx.reply({ res: 0, bn: [] }, "PandaDoc_3");
    if (!pay(ctx, o, need * P.price)) return ctx.reply({ res: 101, bn: [] }, "PandaDoc_3");
    const msgs: Msg[] = [];
    const bn = build(o, id, need, msgs);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 1, bn }, "PandaDoc_3");
  });
  world.xt(`${H}.PandaDoc_4`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = panda(o);
    const done = P.areas.every((a, i) => r.prg![i] >= a.total);
    if (!done || r.got) return ctx.reply({ bn: [] }, "PandaDoc_4");
    r.got = true;
    const msgs = eggNow(o, P.egg);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ bn: [{ type: 5, id: P.egg, num: 1 }] }, "PandaDoc_4");
  });
  world.xt(`${H}.PandaDoc_5`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = panda(o);
    const id = int(ctx.params.id);
    const it = P.purple[id];
    if (!it || (r.flag! >> id) & 1) return ctx.reply({ res: 0, bn: [] }, "PandaDoc_5");
    if (!pay(ctx, o, it.price)) return ctx.reply({ res: 101, bn: [] }, "PandaDoc_5");
    r.flag = r.flag! | (1 << id);
    const msgs = [add(o, 8, it.card, 1)];
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 1, bn: [{ type: 8, id: it.card, num: 1 }] }, "PandaDoc_5");
  });

  // ------------------------------------------------------------ 斗士豪达
  const D = HOLYAREA.haoda;
  const C = "140509FighterHaoDa";
  const haoda = (o: HolyareaOwner) => {
    const r = (rec(o).haoda ??= {});
    if (r.day !== deps.today()) {
      r.day = deps.today();
      r.used = 0;
    }
    r.p ??= 0;
    return r;
  };
  /** The 历险 now passed; the last brings 斗士豪达's egg. */
  const pass = (o: HolyareaOwner): Msg[] => {
    const r = haoda(o);
    if ((r.p ?? 0) >= 4) return [];
    r.p = (r.p ?? 0) + 1;
    return r.p === 4 ? eggNow(o, D.egg) : [];
  };
  world.xt(`${H}.${C}_panel`, async (ctx) => {
    const r = haoda(await deps.load(ctx));
    ctx.reply({ p: r.p, lt: Math.max(0, D.daily - (r.used ?? 0)) }, `${C}_panel`);
  });
  world.xt(`${H}.${C}_answer`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = haoda(o);
    if (r.p !== 0) return ctx.reply({ suc: false }, `${C}_answer`);
    pass(o);
    await deps.save(o);
    ctx.reply({ suc: true }, `${C}_answer`);
  });
  world.xt(`${H}.${C}_buypass`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = haoda(o);
    const price = D.prices[r.p ?? 0];
    if (price === undefined) return ctx.reply({ r: 0 }, `${C}_buypass`);
    if (!pay(ctx, o, price)) return ctx.reply({ r: 101 }, `${C}_buypass`);
    const msgs = pass(o);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ r: 1 }, `${C}_buypass`);
  });
  addHandlerFight(world, `${C}_f`, async (_ctx, owner) => {
    const o = owner as HolyareaOwner;
    const r = haoda(o);
    const i = r.p ?? 0;
    const f = D.fights[i];
    if (!f) return i >= 4 ? "你已经完成斗士豪达的冒险之旅啦！" : "你需要先完成奥拉奇遇";
    if ((r.used ?? 0) >= D.daily) return "你今天的挑战次数已经用完了哦！";
    r.used = (r.used ?? 0) + 1;
    await deps.save(o);
    return {
      race: f.race,
      level: f.level,
      team: f.team,
      onWin: (w: PetOwner) => (haoda(w as HolyareaOwner).p === i ? pass(w as HolyareaOwner) : []),
    };
  });
}
