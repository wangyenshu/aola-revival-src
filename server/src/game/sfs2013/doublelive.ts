// 双生王国's 双生进化 (January 2014: activityres/activity140123/doublelive) for the 2013 server: the two sons of
// 双生机甲 (twinmecha.ts), 擎空 and 炽天, fused into one, each way round. HolidayExtension.
//
// 双生觉醒 (skyoverlord/skyoverlordmainpanel, SO_MainPanel: "依次挑战焰之觉醒、疾之觉醒、霸之觉醒、源之觉醒。完成4大觉醒，
// 开启双生进化"), 擎空 the master, for 擎霸空 (1912):
//   140124FatherSky_panel {} -> {p, t, b}   the 觉醒 reached (0–3; 4 all four, 5 fused), the tries left today of
//        疾, 霸 and 源 (焰's any: SO_MainPanel puts 999 before them; MAX_CHALLENGE_TIMES 5), the 祝福 open (0: below)
//   startFight(99, {handler: "140124FatherSky_f"}): the 觉醒 reached, as its panels say them:
//        焰 "控制炽天与擎空战斗，战斗胜利，完成焰之觉醒" (a 炽天 lent against 擎空);
//        疾 "与擎空一起战胜炽天，完成疾之觉醒。15回合内未能击败炽天，源之力就会暴走秒杀在场亚比" (a 擎空 lent; its
//            title counts the rounds, LIMIT_TURNS 15);
//        霸 "战胜擎霸空，完成霸之觉醒。每5回合，擎霸空会释放一次BOSS绝杀";
//        源 "与擎空、炽天共同挑战源。若10回合后擎空、炽天均存活，则会合体为擎霸空协助战斗！每隔15回合，源会完全恢复自己
//            的体力1次！" (both lent)
//   140124FatherSky_buy {} -> {r}   "星币进入挑战需要消耗15星币" (no tries left): the next fight paid
//   140124FatherSky_buyWin {} -> {r}   "消耗星币可以直接开启X之觉醒": 50, 100, 150, 240
//   140124FatherSky_buySon {i} -> {r}   "花费星币就可以购买1只": 60级擎空 200 (i 1), 40级炽天 180 (i 0)
//   140124FatherSky_fuse {m, s} -> {r}   擎空 (Lv60 or more) and 炽天 (Lv40 or more) into 擎霸空: "本次合体将消耗
//        刚刚选定的擎空和炽天。合体产生的擎霸空拥有原擎空的性格和天赋，为1级，0学习力且固化有效。原来炽天的装备和特性会
//        被清除。合体产生的擎霸空将继承原擎空的所有装备和特性。"
//
// 双生合体 (burnsky/burnsky_main, BS_Main: "依次挑战空之精魄、炽之精魄、源之精魄，集齐3颗精魄即可开启双生融合！"), 炽天
// the master (赤天 or 炽天 of Lv60, BurnSkyConfig), 晴空 or 擎空 of Lv40 the other, for 炽燎天 (1911):
//   140124NakedChat_panel {} -> {p, t, f, b}   the 精魄 had (0–2; 3 all three), the tries left today of 炽 and
//        源 (空's any: ServerData.getRemainFC), the 简单 fights of 空 and 炽 that dropped nothing today, the 祝福 (0)
//   startFight(99, {handler: "140124NakedChat_f", n}): the 精魄 to get, n its 困难: "挑战简单模式有几率获得空之
//        精魄。未获得精魄则提高获得几率，每天都会重新计算几率。挑战困难模式必定获得空之精魄。" (the chances
//        BurnSkyConfig.probability: 20, 25 … 50 for 空, 10, 15 … 30 for 炽, by the fights that dropped none);
//        空 against 擎空 and 炽天 ("炽天会提升自己特攻和速度同时将造成伤害转化为体力值，擎空会给对方暴击同时麻痹对方"),
//        炽 against 炽燎天, 源 "与擎空、炽天共同挑战源。若10回合后擎空、炽天均存活，则会合体为炽燎天协助战斗！每隔15
//        回合，源会完全恢复自己的体力和属性！"; a win's 140124NakedChat_end {p} (1 the 精魄 dropped)
//   140124NakedChat_buy {} -> {r}   15 星币 for a fight of 炽 or 源 (none left today)
//   140124NakedChat_buyWin {} -> {r}   "消耗星币可以直接获得X之精魄": 80, 160, 240
//   140124NakedChat_buySon {i} (60级炽天 200 i 0, 40级擎空 180 i 1), _fuse {m, s}: as above
//
// Both panels hold a 祝福 panel (SO_ExchangeBuffPanel, ExchangeBuffPanel: 攻击+100 特攻+100, 防御+100 特防+100,
// 体力+150 for 10 双生能量 each, 2 星币 a 双生能量: _buff {i}, _buyToken {n}), but the copies that survive (of
// September 2014) have no button that opens it (SO_MainPanel's btnEnergy is not in its art): not served.
//
// PetClient3.checkHavePets (PetExtension2 54e_6, pets.ts) tells both panels which of the 亚比 the player has.
//
// The 2014 server is lost. RECONSTRUCTED: the levels of the foes and of the 亚比 lent (100; 空 and 炽 简单 70 and
// 80), 双生合体's tries a day (5, as 双生觉醒's), the 星币 fight answered by its next fight. 源 is the 亚比 of that name (1977): the January form the activity named (源BOSS, 1930) has no
// stats in the tables. 擎霸空 and 炽燎天 of the 合体 in a fight are Lv100. The films of the 合体 and the 挑战秘籍
// (skyoverlordcombinesucmovie, skyoverlordchallengesecret_N, burnsky_mix) are lost: their buttons go on without
// them. The panels' note of a 亚比 bought or fused passes "the bag is full" where the 2013 MaterialGetPanel takes
// "it went into the bag": it says 亚比仓库 when the 亚比 is in the bag.

import { addHandlerFight, type Battle, type Msg } from "./battle.ts";
import { evolveAtLevel1 } from "./exchanges.ts";
import { NO_FOLLOW, detailOf, followVar, makePet, newPet, statsOf, type PetOwner, type PetRecord, type PetTables } from "./pets.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";

export const TWIN = {
  price: 15,
  tries: 5,
  /** The 亚比 lent, the 源 and the 合体 of a fight (RECONSTRUCTED levels). */
  level: 100,
  qk: 1893,
  ct: 1902,
  source: 1977,
  merge: 10,
  heal: 15,
};

/** 双生觉醒. */
export const FS = {
  cmd: "140124FatherSky",
  final: 1912,
  master: { races: [1893], level: 60 },
  slave: { races: [1902], level: 40 },
  awake: [50, 100, 150, 240],
  /** 购买 by i: 0 炽天 Lv40 180, 1 擎空 Lv60 200. */
  sons: [
    { race: 1902, level: 40, price: 180 },
    { race: 1893, level: 60, price: 200 },
  ],
  /** 疾: "15回合内未能击败炽天，源之力就会暴走秒杀" (Battle.deadline: the 亚比 out falls at the end of round 15 on). */
  deadline: 14,
  killEvery: 5,
};

/** 双生合体. */
export const NC = {
  cmd: "140124NakedChat",
  final: 1911,
  master: { races: [1901, 1902], level: 60 },
  slave: { races: [1892, 1893], level: 40 },
  pro: [80, 160, 240],
  sons: [
    { race: 1902, level: 60, price: 200 },
    { race: 1893, level: 40, price: 180 },
  ],
  /** BurnSkyConfig.probability: 空's and 炽's chances (percent) by the 简单 fights that dropped none today. */
  chance: [
    [20, 25, 30, 35, 40, 50, 50, 50, 50, 50],
    [10, 15, 20, 25, 30, 30, 30, 30, 30, 30],
  ],
  /** RECONSTRUCTED: 空's and 炽's levels at 简单 and 困难. */
  levels: [
    [70, 100],
    [80, 100],
  ],
};

export interface TwinRec {
  p?: number;
  day?: string;
  /** Tries used today, by fight (双生觉醒 1–3, 双生合体 1–2). */
  used?: number[];
  /** 双生合体: the 简单 fights of 空 and 炽 that dropped nothing today. */
  f?: number[];
  /** A fight paid in 星币, for the next one. */
  paid?: boolean;
}
export interface DoubleLiveOwner extends PetOwner {
  xingbi?: number;
  followPet?: number;
  showPet?: number;
  fatherSky?: TwinRec;
  nakedChat?: TwinRec;
}
export interface DoubleLiveDeps {
  load(ctx: XtContext): Promise<DoubleLiveOwner>;
  save(o: PetOwner): Promise<void>;
  today(): string;
  tables(): Promise<PetTables>;
  rng?: () => number;
}

const int = (v: unknown) => Math.trunc(Number(v) || 0);

/**
 * A 合体: the master becomes `final` at Lv1 (its 性格, 天赋, 固化 and 装备 kept: exchanges.ts evolveAtLevel1); the
 * others are gone, with what they wore (双生进化's, 奥天超合体's: aotiansuper.ts). The caller saves.
 */
export function fusePets(world: World, ctx: XtContext, o: DoubleLiveOwner, t: PetTables, master: PetRecord, others: PetRecord[], final: number): void {
  evolveAtLevel1(t, master, final);
  for (const s of others) {
    for (const list of [o.pets ?? [], o.storage ?? []]) {
      const i = list.indexOf(s);
      if (i >= 0) list.splice(i, 1);
    }
    if (o.showPet === s.id) o.showPet = 0;
    if (o.followPet === s.id) {
      o.followPet = -1;
      world.setUserVars(ctx.session, { p: NO_FOLLOW });
    }
  }
  if (o.followPet === master.id) world.setUserVarOnce(ctx.session, "p", followVar(master));
}

export function installDoubleLive(world: World, deps: DoubleLiveDeps): void {
  const rng = deps.rng ?? Math.random;
  const pay = (ctx: XtContext, o: DoubleLiveOwner, n: number) => {
    if ((o.xingbi ?? 0) < n) return false;
    o.xingbi = (o.xingbi ?? 0) - n;
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    return true;
  };
  const day = (r: TwinRec): TwinRec => {
    if (r.day !== deps.today()) {
      r.day = deps.today();
      r.used = [];
      r.f = [];
    }
    return r;
  };
  const leftOf = (r: TwinRec, i: number) => Math.max(0, TWIN.tries - (day(r).used?.[i] ?? 0));
  /** A 亚比 lent for a fight, full (ids below 0: not the player's). */
  const lend = (t: PetTables, race: number, id: number): PetRecord => {
    const p = makePet(t, race, TWIN.level, deps.today(), id);
    p.hp = statsOf(p, t)[0];
    return p;
  };

  // The commands both have.
  const common = (cmd: string, recOf: (o: DoubleLiveOwner) => TwinRec, A: typeof FS | typeof NC) => {
    world.xt(`${H}.${cmd}_buy`, async (ctx) => {
      const o = await deps.load(ctx);
      const r = recOf(o);
      if (r.paid) return ctx.reply({ r: 1 }, `${cmd}_buy`);
      if (!pay(ctx, o, TWIN.price)) return ctx.reply({ r: 101 }, `${cmd}_buy`);
      r.paid = true;
      await deps.save(o);
      ctx.reply({ r: 1 }, `${cmd}_buy`);
    });
    world.xt(`${H}.${cmd}_buySon`, async (ctx) => {
      const o = await deps.load(ctx);
      const son = A.sons[int(ctx.params.i)];
      if (!son) return ctx.reply({ r: 0 }, `${cmd}_buySon`);
      if (!pay(ctx, o, son.price)) return ctx.reply({ r: 101 }, `${cmd}_buySon`);
      const t = await deps.tables();
      const pet = newPet(o, t, son.race, son.level, deps.today());
      const inBag = (o.pets ??= []).length < 6;
      if (inBag) o.pets.push(pet);
      else (o.storage ??= []).push(pet);
      await deps.save(o);
      if (inBag) ctx.reply({ pm: detailOf(pet, o, t) }, "2201");
      ctx.reply({ r: 1 }, `${cmd}_buySon`);
    });
    world.xt(`${H}.${cmd}_fuse`, async (ctx) => {
      const o = await deps.load(ctx);
      const r = recOf(o);
      const done = A === FS ? 4 : 3;
      const all = [...(o.pets ?? []), ...(o.storage ?? [])];
      const m = all.find((p) => p.id === int(ctx.params.m));
      const s = all.find((p) => p.id === int(ctx.params.s));
      const fits = (p: PetRecord | undefined, k: { races: number[]; level: number }) => !!p && k.races.includes(p.race) && p.level >= k.level;
      if ((r.p ?? 0) < done || !m || !s || m === s || !fits(m, A.master) || !fits(s, A.slave)) return ctx.reply({ r: 0 }, `${cmd}_fuse`);
      fusePets(world, ctx, o, await deps.tables(), m, [s], A.final);
      if (A === FS) r.p = 5;
      await deps.save(o);
      ctx.reply({ r: 1 }, `${cmd}_fuse`);
    });
  };

  // 双生觉醒
  const fsRec = (o: DoubleLiveOwner) => (o.fatherSky ??= {});
  common(FS.cmd, fsRec, FS);
  world.xt(`${H}.${FS.cmd}_panel`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = fsRec(o);
    ctx.reply({ p: r.p ?? 0, t: [1, 2, 3].map((i) => leftOf(r, i)), b: 0 }, `${FS.cmd}_panel`);
  });
  world.xt(`${H}.${FS.cmd}_buyWin`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = fsRec(o);
    const p = r.p ?? 0;
    if (p >= FS.awake.length) return ctx.reply({ r: 0 }, `${FS.cmd}_buyWin`);
    if (!pay(ctx, o, FS.awake[p])) return ctx.reply({ r: 101 }, `${FS.cmd}_buyWin`);
    r.p = p + 1;
    await deps.save(o);
    ctx.reply({ r: 1 }, `${FS.cmd}_buyWin`);
  });
  addHandlerFight(world, `${FS.cmd}_f`, async (ctx, owner, t) => {
    const o = owner as DoubleLiveOwner;
    const r = day(fsRec(o));
    const p = r.p ?? 0;
    if (p >= FS.awake.length) return "恭喜你通过最终试炼，快去进行双生进化啦！";
    if (p > 0) {
      if (leftOf(r, p) > 0) (r.used ??= [])[p] = (r.used[p] ?? 0) + 1;
      else if (r.paid) r.paid = false;
      else return "今天的挑战次数已经用完了，明天再来吧。";
    }
    await deps.save(o);
    const won = (w: PetOwner): Msg[] => {
      const rr = fsRec(w as DoubleLiveOwner);
      if ((rr.p ?? 0) === p) rr.p = p + 1;
      return [];
    };
    const adjust = (b: Battle) => {
      if (p === 3) b.merge = { at: TWIN.merge, into: lend(t, FS.final, -3), words: "擎空、炽天合体为擎霸空！" };
    };
    const base = { level: TWIN.level, adjust, onWin: won };
    if (p === 0) return { ...base, race: TWIN.qk, lent: [lend(t, TWIN.ct, -1)] };
    if (p === 1) return { ...base, race: TWIN.ct, lent: [lend(t, TWIN.qk, -1)], deadline: FS.deadline };
    if (p === 2) return { ...base, race: FS.final, boss: { killEvery: FS.killEvery } };
    return {
      ...base,
      race: TWIN.source,
      lent: [lend(t, TWIN.qk, -1), lend(t, TWIN.ct, -2)],
      boss: { healEvery: { every: TWIN.heal, frac: 1, words: "完全恢复了自己的体力！" } },
    };
  });

  // 双生合体
  const ncRec = (o: DoubleLiveOwner) => (o.nakedChat ??= {});
  common(NC.cmd, ncRec, NC);
  world.xt(`${H}.${NC.cmd}_panel`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = day(ncRec(o));
    ctx.reply({ p: r.p ?? 0, t: [1, 2].map((i) => leftOf(r, i)), f: [0, 1].map((i) => r.f?.[i] ?? 0), b: 0 }, `${NC.cmd}_panel`);
  });
  world.xt(`${H}.${NC.cmd}_buyWin`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = ncRec(o);
    const p = r.p ?? 0;
    if (p >= NC.pro.length) return ctx.reply({ r: 0 }, `${NC.cmd}_buyWin`);
    if (!pay(ctx, o, NC.pro[p])) return ctx.reply({ r: 101 }, `${NC.cmd}_buyWin`);
    r.p = p + 1;
    await deps.save(o);
    ctx.reply({ r: 1 }, `${NC.cmd}_buyWin`);
  });
  /** The chance (percent) a 简单 fight of 空 or 炽 drops its 精魄 now. */
  const chanceOf = (r: TwinRec, p: number) => {
    const row = NC.chance[p];
    const n = day(r).f?.[p] ?? 0;
    return row[Math.min(n, row.length - 1)];
  };
  addHandlerFight(world, `${NC.cmd}_f`, async (ctx, owner, t) => {
    const o = owner as DoubleLiveOwner;
    const r = day(ncRec(o));
    const p = r.p ?? 0;
    if (p >= NC.pro.length) return "恭喜你挑战成功！赶快去双生合体吧！";
    const hard = ctx.params.n === true || ctx.params.n === "true" || ctx.params.n === 1 || ctx.params.n === "1";
    if (p > 0) {
      if (leftOf(r, p) > 0) (r.used ??= [])[p] = (r.used[p] ?? 0) + 1;
      else if (r.paid) r.paid = false;
      else return "今天的挑战次数已经用完了，明天再来吧。";
    }
    await deps.save(o);
    const won = (w: PetOwner): Msg[] => {
      const rr = day(ncRec(w as DoubleLiveOwner));
      if ((rr.p ?? 0) !== p) return [[`${NC.cmd}_end`, { p: 0 }]];
      const drop = p === 2 || hard || rng() * 100 < chanceOf(rr, p);
      if (drop) rr.p = p + 1;
      else (rr.f ??= [])[p] = (rr.f[p] ?? 0) + 1;
      return [[`${NC.cmd}_end`, { p: drop ? 1 : 0 }]];
    };
    const adjust = (b: Battle) => {
      if (p === 2) b.merge = { at: TWIN.merge, into: lend(t, NC.final, -3), words: "炽天、擎空合体为炽燎天！" };
    };
    if (p === 0) {
      const level = NC.levels[0][hard ? 1 : 0];
      return { race: TWIN.qk, level, team: [{ race: TWIN.ct, level }], adjust, onWin: won };
    }
    if (p === 1) return { race: NC.final, level: NC.levels[1][hard ? 1 : 0], adjust, onWin: won };
    return {
      race: TWIN.source,
      level: TWIN.level,
      lent: [lend(t, TWIN.ct, -1), lend(t, TWIN.qk, -2)],
      boss: { healEvery: { every: TWIN.heal, frac: 1, words: "完全恢复了自己的体力和属性！", stages: true } },
      adjust,
      onWin: won,
    };
  });
}
