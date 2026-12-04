// 光翼联盟's 战斗力号 (combat/mainpanel, March 2014; December 2013 – March 2014) for the 2013 server: its 经验舱 and 天赋舱.
// HolidayExtension:
//
// The panel:
//   131220Combat_p {} -> {o, e, r, i}   the 经验舱 open now ("开放时间 周五至周日 18:00-21:00 每天可完成一次"), the 经验 kept to
//                                       absorb, the 关 passed today (0 to 5), the 冷却弹 (959) and 重磅炸弹 (960) one has
//   140103SpecialityCombat_ei {} -> {f}  the 超级舱's flags (the March copy keeps that door closed; nothing set)
//
// 经验舱 (经验根本停不下来, combat/expcannotstop: its game combat/expcannotstop/inter, five 关 a day, one a game; "击败越多怪物，
// 经验越多哦！", the fifth's big one "10W 经验"):
//   131220Combat_e {} -> {r}             into the game (open, 关 left)
//   131220Combat_s {e, p} -> {}          a game's 经验 kept (at most what its 关 holds), p: its 关 passed
//   131220Combat_c {i} -> {r, it}        a 冷却弹 (0) or 重磅炸弹 (1) used in the game
//   131220Combat_ex {i, n} -> {r}        bought for 联盟币 (5 and 8 each; from 职业等级 2 and 5: either 公会's level)
//   131220Combat_b {i, n} -> {r}         bought for 星币 (3 and 5 each)
//   131220Combat_a {a, p} -> {e, l}      the 经验 kept (a false), or all of it into 亚比 p (a true): its level after
//
// 天赋舱 (贝鲁特博士的天赋改造机: 130906G, the 天赋培养 of September 2013; activityres/activity131219/geniusedify/gemainpanel):
//   130906G_panel {pId} -> {ba: "hp#atk#def#spa#spd#spe", power, times}   能量 (30, a point a minute) and the free tries left
//   130906G_power {pId} -> {result: 2, index, diff}   a free one: 10 能量, 20 a day, only below 万众瞩目
//   130906G_buy {pId} -> {r, result, index, diff}     星币天赋UP: 10 星币, "最高可提升至天下无双" (62 each)
//   130906G_bu {pId, i} -> {r}           one 天赋 to 62 (星币: a point to 20, 40, 50 one each, then four)
//   130906G_bfu {pId} -> {r}             all to 62 (four 星币 a point)
//   130906G_bwd {pId} -> {r}             all to 52, 王者无敌 (the single one's prices)
//   130906G_top {} -> {top, top2}        who brought a 亚比 to 王者无敌 and to 天下无双 ("name:nick:race;…", the latest first)
//
// The server is lost. RECONSTRUCTED: the 经验 a 关 may bring (its monsters' at most, 19,000, and the fifth's 100,000), the
// 经验 kept until absorbed; the 天赋舱's rises (a free one 1 to 3 points, a 星币 one 2 to 6, on a 天赋 not yet full), 天下无双 as
// every 天赋 62, the lists' ten names. Hours are China time.

import { gainExp, type Msg } from "./battle.ts";
import { geniusFrame } from "./blackwing.ts";
import type { AllianceOwner } from "./alliance.ts";
import { statsOf, type PetTables } from "./pets.ts";
import type { World, XtContext } from "./server.ts";

const EXT = "HolidayExtension";
const ITEM = "2";

export const CB = {
  hours: { days: [5, 6, 0], from: 18, to: 21 },
  gates: 5,
  /** What one 关's monsters hold at most (EnemyAdderConfig: 100, 200 and 500 each), and the fifth's big one. */
  gateExp: 19_000,
  bossExp: 100_000,
  items: [959, 960],
  coinPrices: [5, 8],
  coinLevels: [2, 5],
  xingbiPrices: [3, 5],
  coin: 940,
};
export const GE = {
  powerMax: 30,
  powerCost: 10,
  freeTimes: 20,
  moneyPrice: 10,
  free: [1, 3],
  money: [2, 6],
  /** GEMainPanel's abilityArr and priceArr: 星币 a point up to each mark. */
  marks: [0, 20, 40, 50, 62],
  prices: [0, 1, 1, 1, 4],
  topSize: 10,
};

/** 星币 to bring a 天赋 from v to `to` (GEMainPanel.calculatePrice). */
export function geniusPrice(v: number, to: number): number {
  let n = 0;
  for (let k = 1; k < GE.marks.length; k++) {
    const hi = Math.min(GE.marks[k], to);
    const lo = Math.max(GE.marks[k - 1], v);
    if (hi > lo) n += (hi - lo) * GE.prices[k];
  }
  return n;
}

export interface CombatRec {
  day?: string;
  /** 关 passed today. */
  gates?: number;
  /** 经验 kept to absorb. */
  exp?: number;
  /** 天赋舱: 能量 and its minute, free tries used today. */
  power?: number;
  powerAt?: number;
  freeUsed?: number;
}
export interface CombatOwner extends AllianceOwner {
  combat?: CombatRec;
}
export type TopRow = string;
export interface CombatDeps {
  load(ctx: XtContext): Promise<CombatOwner>;
  save(o: CombatOwner): Promise<void>;
  today(): string;
  now(): number;
  tables(): Promise<PetTables>;
  rng?: () => number;
  top: {
    get(): Promise<{ top: TopRow[]; top2: TopRow[] }>;
    update(f: (t: { top: TopRow[]; top2: TopRow[] }) => { top: TopRow[]; top2: TopRow[] }): Promise<unknown>;
  };
}

export function installCombat(world: World, deps: CombatDeps): void {
  const rng = deps.rng ?? Math.random;
  const between = ([lo, hi]: number[]) => lo + Math.floor(rng() * (hi - lo + 1));
  const rec = (o: CombatOwner): CombatRec => {
    const r = (o.combat ??= {});
    if (r.day !== deps.today()) {
      r.day = deps.today();
      r.gates = 0;
      r.freeUsed = 0;
    }
    return r;
  };
  const bag = (o: CombatOwner) => ((o.items ??= {})[ITEM] ??= {});
  const have = (o: CombatOwner, id: number) => bag(o)[String(id)] ?? 0;
  const change = (o: CombatOwner, id: number, n: number): Msg => {
    const b = bag(o);
    const v = (b[String(id)] ?? 0) + n;
    if (v > 0) b[String(id)] = v;
    else delete b[String(id)];
    return ["onAmountUpdated", { amount: `${ITEM}_${id}_0_${n}` }];
  };
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [c, b] of msgs) ctx.reply(b, c);
  };
  const payXingbi = (ctx: XtContext, o: CombatOwner, n: number): boolean => {
    if ((o.xingbi ?? 0) < n) return false;
    o.xingbi = (o.xingbi ?? 0) - n;
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    return true;
  };
  const H = (cmd: string, f: (ctx: XtContext, o: CombatOwner) => Promise<void>) =>
    world.xt(`${EXT}.${cmd}`, async (ctx) => f(ctx, await deps.load(ctx)));
  const open = () => {
    const d = new Date(deps.now() + 8 * 3600_000);
    const h = d.getUTCHours();
    return CB.hours.days.includes(d.getUTCDay()) && h >= CB.hours.from && h < CB.hours.to;
  };
  const counts = (o: CombatOwner) => CB.items.map((id) => have(o, id));
  /** The higher 公会 level (ECSItemExchangePl's 最高职业等级). */
  const topLevel = (o: CombatOwner) => Math.max(0, ...Object.values(o.alliance?.guilds ?? {}).map((g) => g.level));
  const petOf = (o: CombatOwner, pid: unknown) => (o.pets ?? []).find((p) => p.id === (Number(pid) | 0));

  // 战斗力号
  H("131220Combat_p", async (ctx, o) => {
    const r = rec(o);
    ctx.reply({ o: open(), e: r.exp ?? 0, r: r.gates ?? 0, i: counts(o) }, "131220Combat_p");
  });
  H("140103SpecialityCombat_ei", async (ctx) => ctx.reply({ f: 0 }, "140103SpecialityCombat_ei"));

  // 经验舱
  H("131220Combat_e", async (ctx, o) => {
    const r = rec(o);
    ctx.reply({ r: open() && (r.gates ?? 0) < CB.gates }, "131220Combat_e");
  });
  H("131220Combat_s", async (ctx, o) => {
    const r = rec(o);
    const gate = Math.min(CB.gates, (r.gates ?? 0) + 1);
    const most = CB.gateExp + (gate === CB.gates ? CB.bossExp : 0);
    const e = Math.max(0, Math.min(most, Number(ctx.params.e) | 0));
    if ((r.gates ?? 0) < CB.gates) {
      r.exp = (r.exp ?? 0) + e;
      if (ctx.params.p === true || ctx.params.p === "true" || ctx.params.p === 1) r.gates = gate;
    }
    await deps.save(o);
    ctx.reply({ e: r.exp ?? 0, r: r.gates ?? 0 }, "131220Combat_s");
  });
  H("131220Combat_c", async (ctx, o) => {
    const i = Number(ctx.params.i) | 0;
    const id = CB.items[i];
    if (id === undefined || have(o, id) < 1) return ctx.reply({ r: false, it: counts(o) }, "131220Combat_c");
    const msg = change(o, id, -1);
    await deps.save(o);
    send(ctx, [msg]);
    ctx.reply({ r: true, it: counts(o) }, "131220Combat_c");
  });
  H("131220Combat_ex", async (ctx, o) => {
    const i = Number(ctx.params.i) | 0;
    const n = Math.max(0, Math.min(99, Number(ctx.params.n) | 0));
    const id = CB.items[i];
    if (id === undefined || n <= 0 || topLevel(o) < CB.coinLevels[i]) return ctx.reply({ r: 0 }, "131220Combat_ex");
    const cost = CB.coinPrices[i] * n;
    if (have(o, CB.coin) < cost) return ctx.reply({ r: 101 }, "131220Combat_ex");
    const msgs = [change(o, CB.coin, -cost), change(o, id, n)];
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ r: 1 }, "131220Combat_ex");
  });
  H("131220Combat_b", async (ctx, o) => {
    const i = Number(ctx.params.i) | 0;
    const n = Math.max(0, Math.min(99, Number(ctx.params.n) | 0));
    const id = CB.items[i];
    if (id === undefined || n <= 0) return ctx.reply({ r: 0 }, "131220Combat_b");
    if (!payXingbi(ctx, o, CB.xingbiPrices[i] * n)) return ctx.reply({ r: 101 }, "131220Combat_b");
    const msg = change(o, id, n);
    await deps.save(o);
    send(ctx, [msg]);
    ctx.reply({ r: 1 }, "131220Combat_b");
  });
  H("131220Combat_a", async (ctx, o) => {
    const r = rec(o);
    const pet = petOf(o, ctx.params.p);
    const absorb = ctx.params.a === true || ctx.params.a === "true" || ctx.params.a === 1;
    if (!absorb || !pet || !(r.exp ?? 0)) return ctx.reply({ e: r.exp ?? 0, l: pet?.level ?? 0 }, "131220Combat_a");
    const got = gainExp(await deps.tables(), pet, r.exp ?? 0);
    r.exp = 0;
    await deps.save(o);
    send(ctx, got.msgs);
    ctx.reply({ e: 0, l: pet.level }, "131220Combat_a");
  });

  // 天赋舱
  const powerOf = (r: CombatRec) => Math.min(GE.powerMax, (r.power ?? GE.powerMax) + Math.max(0, Math.floor((deps.now() - (r.powerAt ?? 0)) / 60_000)));
  const ivOf = (pet: { iv?: number[] }) => (pet.iv ??= [0, 0, 0, 0, 0, 0]);
  /** The lists: who brought a 亚比 to 王者无敌 (frame 6) or to 天下无双 (every 天赋 62), the latest first. */
  const listed = async (o: CombatOwner, race: number, before: number[], after: number[]) => {
    const row = `${o.name}:${o.name}:${race}`;
    const king = geniusFrame(before) < 6 && geniusFrame(after) >= 6;
    const peerless = before.some((v) => v < 62) && after.every((v) => v >= 62);
    if (!king && !peerless) return;
    await deps.top.update((t) => ({
      top: king ? [row, ...t.top].slice(0, GE.topSize) : t.top,
      top2: peerless ? [row, ...t.top2].slice(0, GE.topSize) : t.top2,
    }));
  };
  /** Raise the pet's 天赋 and keep its HP within its new most. */
  const setIv = async (o: CombatOwner, pet: NonNullable<CombatOwner["pets"]>[number], iv: number[]) => {
    const before = ivOf(pet).slice();
    pet.iv = iv;
    pet.hp = Math.min(statsOf(pet, await deps.tables())[0], pet.hp);
    await listed(o, pet.race, before, iv);
  };
  /** A rise of a few points on a 天赋 not yet full (none if all are). */
  const rise = (iv: number[], span: number[]): [number, number] => {
    const open = iv.map((v, k) => (v < 62 ? k : -1)).filter((k) => k >= 0);
    if (!open.length) return [-1, 0];
    const k = open[Math.floor(rng() * open.length)];
    return [k, Math.min(62 - iv[k], between(span))];
  };
  H("130906G_panel", async (ctx, o) => {
    const r = rec(o);
    const pet = petOf(o, ctx.params.pId);
    ctx.reply({ ba: ivOf(pet ?? {}).join("#"), power: powerOf(r), times: GE.freeTimes - (r.freeUsed ?? 0) }, "130906G_panel");
  });
  H("130906G_power", async (ctx, o) => {
    const r = rec(o);
    const pet = petOf(o, ctx.params.pId);
    const now = deps.now();
    const power = powerOf(r);
    if (!pet || geniusFrame(ivOf(pet)) >= 5 || (r.freeUsed ?? 0) >= GE.freeTimes || power < GE.powerCost) return ctx.reply({ result: 0 }, "130906G_power");
    const iv = ivOf(pet).slice();
    const [index, diff] = rise(iv, GE.free);
    if (index < 0) return ctx.reply({ result: 0 }, "130906G_power");
    iv[index] += diff;
    r.power = power - GE.powerCost;
    r.powerAt = now;
    r.freeUsed = (r.freeUsed ?? 0) + 1;
    await setIv(o, pet, iv);
    await deps.save(o);
    ctx.reply({ result: 2, index, diff }, "130906G_power");
  });
  H("130906G_buy", async (ctx, o) => {
    const pet = petOf(o, ctx.params.pId);
    const iv = pet ? ivOf(pet).slice() : [];
    const [index, diff] = rise(iv, GE.money);
    if (!pet || index < 0) return ctx.reply({ r: 0, result: 0 }, "130906G_buy");
    if (!payXingbi(ctx, o, GE.moneyPrice)) return ctx.reply({ r: 101, result: 0 }, "130906G_buy");
    iv[index] += diff;
    await setIv(o, pet, iv);
    await deps.save(o);
    ctx.reply({ r: 1, result: 2, index, diff }, "130906G_buy");
  });
  /** A 星币 rise of the pet's 天赋 to `to` (those given, all if none). */
  const buyTo = async (ctx: XtContext, o: CombatOwner, cmd: string, to: number, which: number[] | null, price: (v: number) => number) => {
    const pet = petOf(o, ctx.params.pId);
    if (!pet) return ctx.reply({ r: 0 }, cmd);
    const iv = ivOf(pet).slice();
    const ks = which ?? [0, 1, 2, 3, 4, 5];
    const cost = ks.reduce((a, k) => a + (iv[k] < to ? price(iv[k]) : 0), 0);
    if (cost <= 0) return ctx.reply({ r: 0 }, cmd);
    if (!payXingbi(ctx, o, cost)) return ctx.reply({ r: 101 }, cmd);
    for (const k of ks) iv[k] = Math.max(iv[k], to);
    await setIv(o, pet, iv);
    await deps.save(o);
    ctx.reply({ r: 1 }, cmd);
  };
  H("130906G_bu", async (ctx, o) => {
    const i = Number(ctx.params.i) | 0;
    if (i < 0 || i > 5) return ctx.reply({ r: 0 }, "130906G_bu");
    await buyTo(ctx, o, "130906G_bu", 62, [i], (v) => geniusPrice(v, 62));
  });
  H("130906G_bfu", async (ctx, o) => buyTo(ctx, o, "130906G_bfu", 62, null, (v) => (62 - v) * 4));
  H("130906G_bwd", async (ctx, o) => buyTo(ctx, o, "130906G_bwd", 52, null, (v) => geniusPrice(v, 52)));
  world.xt(`${EXT}.130906G_top`, async (ctx) => {
    const t = await deps.top.get();
    ctx.reply({ top: t.top.join(";"), top2: t.top2.join(";") }, "130906G_top");
  });
}

/** The items of the 经验舱 the 2013 table lacks (the later ItemData's rows). */
export const COMBAT_ITEM_ROWS: Record<string, [number, number, number, number, number, string]> = {
  "959": [0, 0, 3, 99, 0, "冷却弹"],
  "960": [0, 0, 5, 99, 0, "重磅炸弹"],
};
