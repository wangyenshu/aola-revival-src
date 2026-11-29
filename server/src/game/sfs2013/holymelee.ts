// 圣域大乱斗 (May–June 2014, 天极之岛's btnmelee: activityres/activity140530/holymelee) for the 2013 server:
// 剑芒家族's board of five 关 (赤红山谷, 沧之深海, 翠风树林, 幻灵宫殿, 王之领域), walked with a die; its cells
// (HMRichConfig.MapConfig) bring a 圣域 wheel (1), a fight (2 one 亚比, 3 three), the 能量卡 game (4), a
// chance (5) and the 关's last three (6); 圣域奖章 for 君芒艾恩 and its three 装扮. HolidayExtension:
//
//   140530HF_panel {}        -> {m, r, t}   my score (the best of each 关, added), my place (-1 未进排名), the list
//        [{dd, nn, m}] for everyone
//   140530HF_stage {}        -> {s: [{max, t}]}   each 关's best and its entries left today (5)
//   140530HF_buyT {i}        -> {r}   one more entry of 关 i (10, 15, 20, 25, 30 星币; 101 too few)
//   140530HF_start {i}       -> {f}   关 i begun: the 圣域 it starts in (f, -1 refused)
//   140530HF_roll {}         -> {d}   the die (1–6)
//   140530HF_dice {d}        -> {suc} 遥控骰子 (1323): d steps
//   140530HF_e1 {}           -> {f}   the 圣域 wheel: the 关's 圣域 drawn
//   140530HF_e4 {s}          -> {suc} the 能量卡 game's 积分
//   140530HF_e5 {}           -> {i, n}   a chance: 0 积分, 1 圣域奖章, 2 晶币, 3 经验, 4 nothing, 5 积分 lost,
//        6 back n cells, 7 on n cells
//   140530HF_cf {f}          -> {suc} 圣域宝石 (1324): the 圣域 f, one of the 关's
//   140530HF_cb {b}          -> {suc} 神圣祝福 (1325): the next fight's 攻击, 特攻, 防御, 特防 +200 or 体力 +300
//   140530HF_ep {}           -> {arr}  the 兑换 left: 君芒艾恩 (130 奖章), 光之虎魂, 光之迷阵 (60), 艾恩披风 (70),
//        once each, 20000 经验 (15) five a day
//   140530HF_e {i}           -> {r, bn}   兑换 i (5: too few 奖章)
//   startFight(99, {handler: "140530HF_f1" | "_f2" | "_f3", i})   the cell's fight in the 圣域 now: one of the
//        关's three (i), its three, or its last three; won, 积分 and 圣域奖章 (HMRichConfig.FightAddScore). The
//        last ends the run either way (its 积分 the 关's best if better).
//
// The board's cells, foes and their levels, 积分, 圣域 of each 关, prices and the 兑换 are the client's
// (HMRichConfig, the panels). The 2014 server is lost. RECONSTRUCTED: the chances' kinds and amounts, the
// foes' 圣域 traits (HMRichConfig.PetDecs: in the 关's own 圣域; 灵木's drain of the damage dealt), the
// checks of what the game sends.

import { addHandlerFight, gainExp, type Battle, type Fighter, type Msg } from "./battle.ts";
import type { PetOwner, PetTables } from "./pets.ts";
import { MONEY_MAX } from "./money.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";
const K = "140530HF";

const P = (id: number, level: number) => ({ race: id % 10000, level });

export const HM = {
  map: [
    [0, 2, 4, 5, 2, 5, 2, 2, 5, 1, 5, 3, 2, 3, 4, 1, 3, 2, 5, 2, 6],
    [0, 5, 2, 2, 5, 1, 4, 3, 2, 5, 3, 1, 4, 2, 5, 2, 3, 2, 2, 1, 5, 3, 4, 2, 5, 6],
    [0, 5, 2, 2, 5, 2, 1, 4, 3, 2, 2, 5, 3, 4, 2, 5, 5, 2, 3, 1, 2, 3, 2, 5, 2, 4, 1, 3, 2, 5, 6],
    [0, 3, 2, 5, 2, 3, 1, 5, 2, 4, 3, 3, 5, 2, 3, 1, 5, 2, 2, 4, 3, 2, 5, 2, 5, 1, 3, 4, 2, 2, 4, 1, 5, 5, 2, 6],
    [0, 5, 2, 2, 5, 3, 1, 4, 2, 5, 3, 1, 5, 2, 4, 2, 3, 5, 2, 1, 4, 2, 2, 3, 5, 2, 1, 3, 2, 4, 3, 2, 5, 5, 5, 1, 3, 2, 4, 3, 6],
  ],
  /** Each 关's foes: one 亚比 (one of three), three, the last three (HMRichConfig.PetRaceIds: race id % 10000). */
  foes: [
    [[P(800207, 20), P(800048, 30), P(800069, 40)], [P(800048, 30), P(800048, 30), P(800069, 40)], [P(800069, 30), P(810066, 40), P(800601, 50)]],
    [[P(800033, 40), P(801195, 50), P(801722, 60)], [P(801195, 50), P(801195, 50), P(801722, 60)], [P(801722, 50), P(811163, 60), P(811213, 70)]],
    [[P(801516, 60), P(800382, 70), P(801603, 80)], [P(800382, 70), P(800382, 70), P(801603, 80)], [P(801603, 70), P(801220, 80), P(800209, 90)]],
    [[P(802091, 80), P(802092, 90), P(802090, 100)], [P(802091, 90), P(802092, 90), P(802090, 100)], [P(802090, 90), P(802097, 100), P(802096, 110)]],
    [[P(802070, 100), P(802079, 110), P(802086, 110)], [P(802070, 100), P(802079, 100), P(802086, 110)], [P(802070, 100), P(812079, 110), P(802099, 120)]],
  ],
  /** A fight won: [圣域奖章, 积分] (HMRichConfig.FightAddScore). */
  add: [
    [[1, 200], [3, 500], [5, 2000]],
    [[1, 200], [3, 500], [5, 2500]],
    [[2, 250], [6, 600], [8, 3000]],
    [[2, 250], [6, 600], [8, 3500]],
    [[3, 300], [9, 700], [13, 4000]],
  ],
  /** The 圣域 of each 关's wheel (HolyConfig) and the one it is at home in (DoubleHoly). */
  holies: [[0, 2, 1], [0, 2, 1], [0, 2, 1], [5, 4, 3], [6, 4, 3]],
  home: [2, 1, 0, 3, 4],
  /** 圣域 0–6 (the wheel's pictures: 灵木, 漩水, 炎火, 幻灵, 君芒, 阳炎, 月华): their PMWeather rows. */
  fields: ["1004", "1006", "1005", "1023", "1033", "1001", "1002"],
  /** 能量卡: 积分 a card (HMEnergy.EachCan), twice in the 关's home 圣域; cards a game at most (8 every 5 seconds, 30). */
  energy: [10, 15, 20, 25, 30],
  energyCards: 48,
  entries: 5,
  prices: [10, 15, 20, 25, 30],
  medal: 1322,
  items: { dice: 1323, holy: 1324, wish: 1325 },
  /** 兑换: [奖章, what, how many times (0: once ever)]. */
  exchange: [
    { cost: 130, egg: 2099 },
    { cost: 60, clothes: 3158 },
    { cost: 60, clothes: 3156 },
    { cost: 70, clothes: 3155 },
    { cost: 15, exp: 20000, daily: 5 },
  ],
  kept: 100,
};

/** The list for everyone: the sum of each one's bests. */
export interface HolyMeleeRow {
  dd: string;
  nn: string;
  m: number;
}

export const HOLYMELEE_ITEM_ROWS: Record<string, [number, number, number, number, number, string]> = {
  "1322": [0, 2, 0, 999, 0, "圣域奖章"],
  "1323": [0, 5, 0, 999, 0, "遥控骰子"],
  "1324": [0, 5, 0, 999, 0, "圣域宝石"],
  "1325": [0, 5, 0, 999, 0, "神圣祝福"],
};

export interface HolyMeleeRun {
  lv: number;
  holy: number;
  pos: number;
  score: number;
  /** The 神圣祝福 for the next fight (0–4). */
  wish?: number;
  /** A cell's event waiting: the cell type its command may answer (once). */
  at?: number;
}
export interface HolyMeleeRec {
  best?: number[];
  day?: string;
  used?: number[];
  bought?: number[];
  run?: HolyMeleeRun;
  /** 兑换: those once ever taken (bit i), the 经验 ones today. */
  took?: number;
  expToday?: number;
}
export interface HolyMeleeOwner extends PetOwner {
  name: string;
  score?: number;
  xingbi?: number;
  items?: Record<string, Record<string, number>>;
  holyMelee?: HolyMeleeRec;
}
export interface HolyMeleeDeps {
  load(ctx: XtContext): Promise<HolyMeleeOwner>;
  save(o: HolyMeleeOwner): Promise<void>;
  today(): string;
  tables(): Promise<PetTables>;
  rng?: () => number;
  board?: { get(): Promise<HolyMeleeRow[]>; update(f: (rows: HolyMeleeRow[]) => HolyMeleeRow[]): Promise<unknown> };
}

type Bonus = { type: number; id: number; num: number };

/** The foe's 圣域 trait (PetDecs: the third of a group the stronger), in its 关's own 圣域. */
export function foeTrait(lv: number, strong: boolean): ((f: Fighter) => string[]) | undefined {
  const timed = (x: Record<string, unknown>) => (f: Fighter) => {
    f.timed.push({ who: "self", turns: 999, left: 999, from: "圣域大乱斗", ...x } as unknown as Fighter["timed"][number]);
    return [];
  };
  if (lv === 0) return timed({ kind: "power", attr: 9, mult: strong ? 1.6 : 1.3 });
  if (lv === 1) return timed({ kind: "screen", phys: strong ? 0.5 : 0.7, spec: strong ? 0.5 : 0.7 });
  if (lv === 2) return timed({ kind: "drain", f: strong ? 0.25 : 0.15 });
  if (lv === 3) return timed({ kind: "dodge", phys: strong ? 35 : 25, spec: strong ? 35 : 25 });
  return undefined;
}

export function installHolyMelee(world: World, deps: HolyMeleeDeps): void {
  const rng = deps.rng ?? Math.random;
  const pick = (n: number) => Math.floor(rng() * n);
  const rec = (o: HolyMeleeOwner) => {
    const r = (o.holyMelee ??= {});
    if (r.day !== deps.today()) Object.assign(r, { day: deps.today(), used: [0, 0, 0, 0, 0], bought: [0, 0, 0, 0, 0], expToday: 0 });
    r.best ??= [0, 0, 0, 0, 0];
    r.used ??= [0, 0, 0, 0, 0];
    r.bought ??= [0, 0, 0, 0, 0];
    return r;
  };
  const left = (r: HolyMeleeRec, i: number) => HM.entries + (r.bought![i] ?? 0) - (r.used![i] ?? 0);
  const total = (r: HolyMeleeRec) => r.best!.reduce((a, b) => a + b, 0);
  const bag = (o: HolyMeleeOwner, t: string) => ((o.items ??= {})[t] ??= {});
  const add = (o: HolyMeleeOwner, t: string, id: number, n: number): Msg => {
    const b = bag(o, t);
    b[String(id)] = Math.max(0, (b[String(id)] ?? 0) + n);
    if (!b[String(id)]) delete b[String(id)];
    return ["onAmountUpdated", { amount: `${t}_${id}_0_${n}` }];
  };
  const useItem = (o: HolyMeleeOwner, id: number, msgs: Msg[]) => {
    if ((bag(o, "2")[String(id)] ?? 0) <= 0) return false;
    msgs.push(add(o, "2", id, -1));
    return true;
  };
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [c, b] of msgs) ctx.reply(b, c);
  };
  /** The run moved d cells (back when negative), held to the board; the cell's event waits. */
  const move = (run: HolyMeleeRun, d: number) => {
    const max = HM.map[run.lv].length - 1;
    run.pos = Math.max(0, Math.min(max, run.pos + d));
    run.at = HM.map[run.lv][run.pos];
  };
  /** The run's 积分 changed (not below 0). */
  const score = (run: HolyMeleeRun, n: number) => void (run.score = Math.max(0, run.score + n));
  /** The run over: its 积分 the 关's best if better, the list for everyone. */
  const finish = async (o: HolyMeleeOwner) => {
    const r = rec(o);
    const run = r.run;
    if (!run) return;
    r.run = undefined;
    if (run.score > (r.best![run.lv] ?? 0)) r.best![run.lv] = run.score;
    const m = total(r);
    if (deps.board && m > 0) {
      await deps.board.update((rows) => {
        const next = rows.filter((x) => x.dd !== o.name);
        next.push({ dd: o.name, nn: o.name, m });
        next.sort((a, b) => b.m - a.m);
        return next.slice(0, HM.kept);
      });
    }
  };

  world.xt(`${H}.${K}_panel`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const rows = (await deps.board?.get()) ?? [];
    const mine = rows.findIndex((x) => x.dd === o.name);
    await deps.save(o);
    ctx.reply({ m: total(r), r: mine < 0 ? -1 : mine + 1, t: rows }, `${K}_panel`);
  });
  world.xt(`${H}.${K}_stage`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    await deps.save(o);
    ctx.reply({ s: r.best!.map((max, i) => ({ max, t: Math.max(0, left(r, i)) })) }, `${K}_stage`);
  });
  world.xt(`${H}.${K}_buyT`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const i = Number(ctx.params.i) | 0;
    const price = HM.prices[i];
    if (price === undefined) return ctx.reply({ r: 0 }, `${K}_buyT`);
    if ((o.xingbi ?? 0) < price) return ctx.reply({ r: 101 }, `${K}_buyT`);
    o.xingbi = (o.xingbi ?? 0) - price;
    r.bought![i] = (r.bought![i] ?? 0) + 1;
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    ctx.reply({ r: 1 }, `${K}_buyT`);
  });
  world.xt(`${H}.${K}_start`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const lv = Number(ctx.params.i) | 0;
    // A 关 open: the first, or the one after a 关 played to its end (HMeleeSelectLv: max > 0).
    if (!HM.map[lv] || left(r, lv) <= 0 || (lv > 0 && !(r.best![lv - 1] > 0))) return ctx.reply({ f: -1 }, `${K}_start`);
    r.used![lv] = (r.used![lv] ?? 0) + 1;
    const holy = HM.holies[lv][pick(HM.holies[lv].length)];
    r.run = { lv, holy, pos: 0, score: 0 };
    await deps.save(o);
    ctx.reply({ f: holy }, `${K}_start`);
  });
  world.xt(`${H}.${K}_roll`, async (ctx) => {
    const o = await deps.load(ctx);
    const run = rec(o).run;
    const d = 1 + pick(6);
    if (run) move(run, d);
    await deps.save(o);
    ctx.reply({ d: run ? d : 0 }, `${K}_roll`);
  });
  world.xt(`${H}.${K}_dice`, async (ctx) => {
    const o = await deps.load(ctx);
    const run = rec(o).run;
    const d = Number(ctx.params.d) | 0;
    const msgs: Msg[] = [];
    if (!run || d < 1 || d > 6 || !useItem(o, HM.items.dice, msgs)) return ctx.reply({ suc: false }, `${K}_dice`);
    move(run, d);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ suc: true }, `${K}_dice`);
  });
  world.xt(`${H}.${K}_e1`, async (ctx) => {
    const o = await deps.load(ctx);
    const run = rec(o).run;
    if (!run || run.at !== 1) return ctx.reply({ f: run?.holy ?? 0 }, `${K}_e1`);
    run.at = undefined;
    run.holy = HM.holies[run.lv][pick(HM.holies[run.lv].length)];
    await deps.save(o);
    ctx.reply({ f: run.holy }, `${K}_e1`);
  });
  world.xt(`${H}.${K}_e4`, async (ctx) => {
    const o = await deps.load(ctx);
    const run = rec(o).run;
    const s = Number(ctx.params.s) | 0;
    const each = run ? HM.energy[run.lv] * (HM.home[run.lv] === run.holy ? 2 : 1) : 1;
    if (!run || run.at !== 4 || s < 0 || s % each !== 0 || s / each > HM.energyCards) return ctx.reply({ suc: false }, `${K}_e4`);
    run.at = undefined;
    score(run, s);
    await deps.save(o);
    ctx.reply({ suc: true }, `${K}_e4`);
  });
  world.xt(`${H}.${K}_e5`, async (ctx) => {
    const o = await deps.load(ctx);
    const run = rec(o).run;
    if (!run || run.at !== 5) return ctx.reply({ i: 4, n: 0 }, `${K}_e5`);
    run.at = undefined;
    const i = pick(8);
    const lv = run.lv + 1;
    const msgs: Msg[] = [];
    let n = 0;
    if (i === 0) score(run, (n = 50 * lv));
    else if (i === 1) msgs.push(add(o, "2", HM.medal, (n = 1 + pick(2))));
    else if (i === 2) {
      o.score = Math.min(MONEY_MAX, (o.score ?? 0) + (n = 300 * lv));
      msgs.push(["onScoreUpdated", { score: o.score }]);
    } else if (i === 3) {
      const pet = o.pets?.[0];
      n = 1000 * lv;
      if (pet && pet.level < 100) msgs.push(...gainExp(await deps.tables(), pet, n).msgs);
    } else if (i === 5) score(run, -(n = 30 * lv));
    else if (i === 6 || i === 7) {
      n = 1 + pick(3);
      move(run, i === 6 ? -n : n);
      // Slid onto a cell: the client meets its event as a walk's end.
    }
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ i, n }, `${K}_e5`);
  });
  world.xt(`${H}.${K}_cf`, async (ctx) => {
    const o = await deps.load(ctx);
    const run = rec(o).run;
    const f = Number(ctx.params.f) | 0;
    const msgs: Msg[] = [];
    if (!run || !HM.holies[run.lv].includes(f) || !useItem(o, HM.items.holy, msgs)) return ctx.reply({ suc: false }, `${K}_cf`);
    run.holy = f;
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ suc: true }, `${K}_cf`);
  });
  world.xt(`${H}.${K}_cb`, async (ctx) => {
    const o = await deps.load(ctx);
    const run = rec(o).run;
    const b = Number(ctx.params.b) | 0;
    const msgs: Msg[] = [];
    if (!run || b < 0 || b > 4 || !useItem(o, HM.items.wish, msgs)) return ctx.reply({ suc: false }, `${K}_cb`);
    run.wish = b;
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ suc: true }, `${K}_cb`);
  });

  // The fights: 1 one of the 关's three, 2 its three, 3 its last three (the run's end).
  ["f1", "f2", "f3"].forEach((name, type) => {
    const cell = [2, 3, 6][type];
    addHandlerFight(world, `${K}_${name}`, async (ctx, owner) => {
      const o = owner as HolyMeleeOwner;
      const r = rec(o);
      const run = r.run;
      if (!run) return "圣域大乱斗还没有开始哦！";
      if (run.at !== cell) return "这里没有对手哦！";
      run.at = undefined;
      const group = HM.foes[run.lv][type];
      const i = Math.max(0, Math.min(group.length - 1, Number(ctx.params.i) | 0));
      const foes = type === 0 ? [group[i]] : group;
      const wish = run.wish;
      run.wish = undefined;
      await deps.save(o);
      const lv = run.lv;
      const home = HM.home[lv] === run.holy;
      const end = (w: PetOwner, won: boolean): Msg[] => {
        const x = rec(w as HolyMeleeOwner);
        const msgs: Msg[] = [];
        if (won && x.run) {
          const [medals, pts] = HM.add[lv][type];
          score(x.run, pts);
          msgs.push(add(w as HolyMeleeOwner, "2", HM.medal, medals));
        }
        return msgs;
      };
      return {
        race: foes[0].race,
        level: foes[0].level,
        team: foes.slice(1),
        adjust: (b: Battle) => {
          b.sy = { id: HM.fields[run.holy], slot: 1, at: 0 };
          // 神圣祝福: on each of the player's 亚比 (攻击, 特攻, 防御, 特防 +200; 体力 +300 not kept).
          const stat = (["atk", "satk", "def", "sdef"] as const)[wish ?? -1];
          if (stat) (b.bagUp ??= [[], []])[0].push({ stats: [stat], delta: 200, flat: true });
          // The foes' traits in the 关's own 圣域: the third of a group the stronger; 王之领域's 王气 (全属性 +1,
          // half the time; its third always).
          let n = type === 0 ? i : 0;
          b.foeEnter = (f: Fighter) => {
            const strong = n++ >= 2;
            if (!home) return [];
            if (lv === 4) {
              if (!strong && rng() >= 0.5) return [];
              for (const k of ["atk", "def", "satk", "sdef", "spd"] as const) f.stages[k] = Math.min(6, (f.stages[k] ?? 0) + 1);
              return ["王气爆发，全属性提升了1级！"];
            }
            return foeTrait(lv, strong)?.(f) ?? [];
          };
        },
        onWin: (w) => {
          const msgs = end(w, true);
          if (type === 2) void finish(w as HolyMeleeOwner);
          return msgs;
        },
        onLose: (w) => {
          if (type === 2) void finish(w as HolyMeleeOwner);
          return [];
        },
      };
    });
  });

  world.xt(`${H}.${K}_ep`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    await deps.save(o);
    ctx.reply({ arr: HM.exchange.map((x, i) => (x.daily ? x.daily - (r.expToday ?? 0) : ((r.took ?? 0) >> i) & 1 ? 0 : 1)) }, `${K}_ep`);
  });
  world.xt(`${H}.${K}_e`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const i = Number(ctx.params.i) | 0;
    const x = HM.exchange[i];
    if (!x) return ctx.reply({ r: 0, bn: [] }, `${K}_e`);
    if (x.daily ? (r.expToday ?? 0) >= x.daily : ((r.took ?? 0) >> i) & 1) return ctx.reply({ r: 0, bn: [] }, `${K}_e`);
    if ((bag(o, "2")[String(HM.medal)] ?? 0) < x.cost) return ctx.reply({ r: 5, bn: [] }, `${K}_e`);
    const msgs: Msg[] = [add(o, "2", HM.medal, -x.cost)];
    const bn: Bonus[] = [];
    if (x.egg) {
      msgs.push(...eggNow(o, x.egg));
      bn.push({ type: 5, id: x.egg, num: 1 });
    } else if (x.clothes) {
      msgs.push(add(o, "0", x.clothes, 1));
      bn.push({ type: 0, id: x.clothes, num: 1 });
    } else if (x.exp) {
      const pet = o.pets?.[0];
      if (pet && pet.level < 100) msgs.push(...gainExp(await deps.tables(), pet, x.exp).msgs);
      bn.push({ type: 101, id: -1, num: x.exp });
    }
    if (x.daily) r.expToday = (r.expToday ?? 0) + 1;
    else r.took = (r.took ?? 0) | (1 << i);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ r: 1, bn }, `${K}_e`);
  });
}
