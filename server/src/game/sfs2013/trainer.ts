// 光翼联盟's 训练师公会 (December 2013; alliance/trainer/trainerproxy of 26 February 2014, its panels of December 2013 –
// March 2014, the room scene/alliance/trainerscene) for the 2013 server. A member of a 联盟 joins it after its 入职仪式
// (game/trainerjumpfirering, a run of 跳火圈 with 15 rings and three lives; LE_15 {type 0}, alliance.ts) and works there for 联盟币, 训练师勋章, 联盟贡献 and the 公会's
// 熟练度 (five levels). The 训练师攻略: "我要快速升级！" (训练师课程, 每日任务), "我要大量经验币、天赋币、学习力币！"
// (训练师课程, 每日任务, 基地特训), "我要大量联盟币、训练师勋章和联盟贡献！" ("接取训练师订单、去亚比训练乐园完成订单！").
// LeagueExtension:
//
// 体力 (100; "在线1分钟恢复1点"):
//   LeagueTOR_11 {} -> {power}                 the 体力 now (the panels ask it every minute)
//   LeagueTCommonR_1 {num} -> {res}            num points for num 星币 (StarBuyPanel, 1 each)
// 训练师课程 (训练师升级课程; once a day, 60 seconds: 经验币 from level 1, 天赋币 from 3, 学习力币 from 5):
//   LeagueTCR_1 {} -> {got}; _2 {} start; _3 {} give up; _4 {} -> {bonus}   the course done (its 60 seconds passed)
// 训练师日常任务 (nine, three pages: 经验任务, 天赋任务, 学习力任务; each 20 体力 for its reward):
//   LeagueTDTR_1 {} -> {power, task: [{state, cd, prog}]}   state 0 to do, 1 bought (done in 180 seconds), 2 rewarded
//   LeagueTDTR_2 {index}                       gone to do it (its count from now on)
//   LeagueTDTR_3 {index} -> {bonus}            its reward
//   LeagueTDTR_4 {index}                       done for 晶币 (3000 or 5000; from level 3 or 5): in 180 seconds
// 训练基地 (训练师基地: "进行基地特训", a match-three, game/matchthreeoftrainer; 10 体力 and a chance a game):
//   LeagueTXDR_1 {} -> {lt, lbt, power}        chances left today, chances that may still be bought, 体力
//   LeagueTXDR_2 {gain: [经验币, 天赋币, 学习力币]} -> {gain}   a game's coins (the game counts them)
//   LeagueTXDR_3 {num} -> {res, num}           chances for 5 星币 each
// 训练师悬赏订单 and 亚比训练乐园 (orders of others' 亚比: "请把我的滴滴练到100级"; done in the 乐园's dice game,
// alliance/trainer/richman):
//   LeagueTOR_1 {} -> {power, cd, tasks, mytasks}   the 5 orders offered ({tid, type, name, state}: 0 open, 1 taken, 3 given
//                                              up), the seconds to their change (every 30 minutes), one's own (up to 5)
//   LeagueTOR_4 {} -> {res, tasks}             new orders now for a 魔法棒 (941)
//   LeagueTOR_12 {num} -> {res, bn}            魔法棒 for 5 星币 each
//   LeagueTOR_6 {tid, name} -> {suc}; LeagueTOR_5 {tid} -> {suc}   take an order, give it up
//   LeagueTOR_10 {} -> {power, mytasks, first}  the 乐园 (first: its first visit, the coins' film)
//   LeagueTOR_2 {tid} -> {suc}                 into the dice game for an order (its 20 体力, 500 of the 乐园's coin)
//   LeagueTOR_3 {tid} -> {suc, bonus}          the order done (the game won)
// 我要下单 (any 亚比 of one's own made stronger for 晶币 or 星币; the panels' own prices):
//   LeagueTOR_7 {pid, level} -> {res}          its level (晶币 to 50, 星币 after)
//   LeagueTOR_8 {pid, level} -> {res}          its 天赋 (GeniusHelper's frame 2 十分常见 … 6 王者无敌)
//   LeagueTOR_9 {pid, indexs} -> {res}         those 学习力 to 255 (510 in all), 星币
// Rewards ({id, num}): 0 经验币 (936), 1 天赋币 (937), 2 学习力币 (938), 3 熟练度, 4 联盟币 (940), 5 联盟贡献, 6 训练师勋章 (939).
//
// The server is lost. RECONSTRUCTED: the 熟练度 of each level (alliance.ts GUILD_LEVEL_EXP) and of a course (100); the 体力
// counted by the clock, not by time online; the chances of the 训练基地 a day (3) and to buy (5); the coins a 训练基地 game may
// bring (300 each at most); the orders offered (of the styles open at one's level, 嘟噜's not); the 500 coins and 20 体力 a
// dice game takes, the coins the 乐园's first visit gives (500 of each open); a task's count from when it is taken (the 训练师 is not told at once: LeagueTDTR_n is not sent).

import { addContribution, addGuildExp, guildPower, setGuildPower, stateOf, type AllianceDeps, type AllianceOwner, type GuildRec } from "./alliance.ts";
import { gainExp, type Msg } from "./battle.ts";
import { geniusFrame } from "./blackwing.ts";
import { speciesOf, statsOf, type PetTables } from "./pets.ts";
import type { World, XtContext } from "./server.ts";
import { tallyOf } from "./tally.ts";

const EXT = "LeagueExtension";
const ITEM = "2";
const TYPE = 0;

type Bonus = [number, number][];
type Deed = { game: string; points: number } | { beat: number } | { boss: string };

export const TR = {
  coins: [936, 937, 938],
  honor: 939,
  magic: 941,
  magicPrice: 5,
  /** Where each reward id goes: an item, or (−1) 熟练度, (−2) 联盟贡献. */
  bonusItems: [936, 937, 938, -1, 940, -2, 939],
  study: {
    seconds: 60,
    exp: 100,
    /** By level: [经验币, 天赋币, 学习力币] of the whole course (Trainer_StudyPanel's BONUS at its end). */
    bonus: { 1: [600, 0, 0], 2: [800, 0, 0], 3: [1000, 1000, 0], 4: [1200, 1200, 0], 5: [1500, 1500, 1500] } as Record<number, number[]>,
  },
  tasks: [
    { deed: { game: "gameNinjaRush", points: 1000 }, aim: 1, bonus: [[3, 100], [0, 200], [5, 5]], unlock: 1, buyLevel: 3, buyCost: 3000 },
    { deed: { game: "gameFlyingUnicorn", points: 800 }, aim: 1, bonus: [[3, 100], [0, 200], [5, 5]], unlock: 1, buyLevel: 3, buyCost: 3000 },
    { deed: { game: "gameLubiJump", points: 2000 }, aim: 1, bonus: [[3, 100], [0, 200], [5, 5]], unlock: 1, buyLevel: 3, buyCost: 3000 },
    // 半沙之子, 小冰犬, 小花苞 (suolide1, aixiscene1, siwude1).
    { deed: { beat: 19 }, aim: 10, bonus: [[3, 100], [1, 200], [5, 8]], unlock: 3, buyLevel: 5, buyCost: 5000 },
    { deed: { beat: 43 }, aim: 10, bonus: [[3, 100], [1, 200], [5, 8]], unlock: 3, buyLevel: 5, buyCost: 5000 },
    { deed: { beat: 22 }, aim: 10, bonus: [[3, 100], [1, 200], [5, 8]], unlock: 3, buyLevel: 5, buyCost: 5000 },
    // The 守护者 火花龙, 合金猛将, 金刚库巴 (feier2, bite2, woerte4).
    { deed: { boss: "火花龙" }, aim: 1, bonus: [[2, 200], [5, 10]], unlock: 5, buyLevel: 10, buyCost: 0 },
    { deed: { boss: "合金猛将" }, aim: 1, bonus: [[2, 200], [5, 10]], unlock: 5, buyLevel: 10, buyCost: 0 },
    { deed: { boss: "金刚库巴" }, aim: 1, bonus: [[2, 200], [5, 10]], unlock: 5, buyLevel: 10, buyCost: 0 },
  ] as { deed: Deed; aim: number; bonus: Bonus; unlock: number; buyLevel: number; buyCost: number }[],
  taskPower: 20,
  taskBuySeconds: 180,
  base: { chances: 3, buyMax: 5, price: 5, power: 10, gainMax: 300 },
  orders: {
    shown: 5,
    mine: 5,
    refreshSeconds: 1800,
    power: 20,
    needCoins: 500,
    /** Trainer_OrderConfig: [style (0 等级, 1 天赋, 2 学习力), 联盟币, 联盟贡献, 训练师勋章] of each type. */
    types: [
      [0, 20, 20, 1], [0, 15, 20, 0], [0, 8, 20, 0], [0, 20, 20, 0], [0, 18, 20, 0],
      [1, 20, 30, 0], [1, 15, 30, 0], [1, 25, 30, 1], [1, 15, 30, 0], [1, 20, 30, 0],
      [2, 30, 40, 1], [2, 20, 40, 0], [2, 30, 40, 1], [2, 25, 40, 0], [2, 20, 40, 0],
    ],
    /** The level each style opens at (Trainer_OrderStyle.OPEN_LEVELS). */
    openLevels: [1, 3, 5],
  },
  /** 我要下单's prices (Trainer_BuyLevelPanel, _BuyGeniusPanel, _BuyStudyPanel). */
  buy: {
    jZone: [0, 20000, 50000, 100000, 170000], jBase: [0, 10000, 20000, 30000], jPer: [2, 3, 5, 10],
    xZone: [0, 400000, 790000, 1270000, 1640000], xBase: [0, 80, 140, 200], xPer: [5000, 6000, 8000, 10000],
    /** By 天赋 frame 2–6: [晶币, 星币]. */
    genius: { 2: [500, 0], 3: [3000, 0], 4: [10000, 0], 5: [50000, 0], 6: [0, 180] } as Record<number, number[]>,
    /** The 个体值 a 天赋 frame is given (none lowered; blackwing.ts's for 3–6). */
    geniusIv: { 2: [15, 15, 15, 15, 15, 15], 3: [25, 25, 25, 25, 25, 25], 4: [35, 35, 35, 35, 35, 35], 5: [51, 51, 51, 51, 51, 35], 6: [62, 62, 62, 62, 62, 62] } as Record<number, number[]>,
    sZone: [0, 100, 200, 320, 425, 510], sBase: [0, 25, 45, 65, 80], sPer: [4, 5, 6, 7, 8],
  },
};

/** NumsZone_Helper.getZone − 1, as the panels price with it: the zone a value falls in. */
function zoneOf(v: number, zones: number[]): number {
  let i = zones.findIndex((z) => v <= z);
  if (i < 0) i = zones.length - 1;
  return i - 1;
}
function zonePrice(v: number, zones: number[], base: number[], per: number[]): number {
  if (v <= 0) return 0;
  const z = Math.max(0, zoneOf(v, zones));
  return base[z] + Math.ceil((v - zones[z]) / per[z]);
}

export interface TrainerTask {
  state: number;
  /** The count it was taken at (−1 not taken). */
  from: number;
  /** Bought: done at (ms). */
  doneAt?: number;
}
export interface TrainerOrder {
  tid: number;
  type: number;
  name: string;
  state: number;
}
export interface TrainerRec {
  day?: string;
  studied?: boolean;
  studyAt?: number;
  tasks?: TrainerTask[];
  basePlayed?: number;
  baseBought?: number;
  offered?: TrainerOrder[];
  offeredAt?: number;
  mine?: TrainerOrder[];
  nextTid?: number;
  /** The order whose dice game is on. */
  playing?: number;
  edenSeen?: boolean;
}

export interface TrainerOwner extends AllianceOwner {
  trainer?: TrainerRec;
  bossWins?: Record<string, number>;
}

export type TrainerDeps = Pick<AllianceDeps, "load" | "save" | "today" | "now" | "tables" | "board"> & { rng?: () => number };

/** A task's count so far: a game's mark reached, a wild 亚比 beaten, a 守护者 beaten. */
function deedCount(o: TrainerOwner, d: Deed): number {
  if ("game" in d) return tallyOf(o, `game:${d.game}:${d.points}`);
  if ("beat" in d) return tallyOf(o, `beat:${d.beat}`);
  return o.bossWins?.[d.boss] ?? 0;
}

export function installTrainer(world: World, deps: TrainerDeps): void {
  const rng = deps.rng ?? Math.random;
  const guild = (o: TrainerOwner): GuildRec | undefined => o.alliance?.guilds?.[String(TYPE)];
  const rec = (o: TrainerOwner): TrainerRec => {
    const r = (o.trainer ??= {});
    if (r.day !== deps.today()) {
      r.day = deps.today();
      r.studied = false;
      r.studyAt = undefined;
      r.tasks = TR.tasks.map(() => ({ state: 0, from: -1 }));
      r.basePlayed = 0;
      r.baseBought = 0;
    }
    return r;
  };
  const bag = (o: TrainerOwner) => ((o.items ??= {})[ITEM] ??= {});
  const have = (o: TrainerOwner, id: number) => bag(o)[String(id)] ?? 0;
  const change = (o: TrainerOwner, id: number, n: number): Msg => {
    const b = bag(o);
    const v = (b[String(id)] ?? 0) + n;
    if (v > 0) b[String(id)] = v;
    else delete b[String(id)];
    return ["onAmountUpdated", { amount: `${ITEM}_${id}_0_${n}` }];
  };
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [c, b] of msgs) ctx.reply(b, c);
  };
  const payXingbi = (ctx: XtContext, o: TrainerOwner, n: number): boolean => {
    if ((o.xingbi ?? 0) < n) return false;
    o.xingbi = (o.xingbi ?? 0) - n;
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    return true;
  };
  const payScore = (ctx: XtContext, o: TrainerOwner, n: number): boolean => {
    if ((o.score ?? 0) < n) return false;
    o.score = (o.score ?? 0) - n;
    ctx.reply({ score: o.score }, "onScoreUpdated");
    return true;
  };
  /** Give rewards [id, num]: items, 熟练度, 联盟贡献; the messages and the panel's list ([{id, num}]). */
  const reward = async (o: TrainerOwner, g: GuildRec, bonus: Bonus): Promise<{ msgs: Msg[]; list: { id: number; num: number }[] }> => {
    const msgs: Msg[] = [];
    const list: { id: number; num: number }[] = [];
    for (const [id, num] of bonus) {
      if (num <= 0) continue;
      const to = TR.bonusItems[id];
      if (to === -1) addGuildExp(g, num);
      else if (to === -2) await addContribution(deps, o, TYPE, num);
      else msgs.push(change(o, to, num));
      list.push({ id, num });
    }
    msgs.push(["LE_13", stateOf(o)]);
    return { msgs, list };
  };
  const powerReply = (o: TrainerOwner, g: GuildRec) => guildPower(g, deps.now());
  const H = (cmd: string, f: (ctx: XtContext, o: TrainerOwner, g: GuildRec) => Promise<void>) => {
    const run = async (ctx: XtContext) => {
      const o = (await deps.load(ctx)) as TrainerOwner;
      const g = guild(o);
      if (!g) return ctx.reply({ suc: false, res: 0 }, cmd);
      await f(ctx, o, g);
    };
    world.xt(`${EXT}.${cmd}`, run);
    world.xt(`StartupExtension.${cmd}`, run);
  };

  // 体力
  H("LeagueTOR_11", async (ctx, o, g) => ctx.reply({ power: powerReply(o, g) }, "LeagueTOR_11"));
  H("LeagueTCommonR_1", async (ctx, o, g) => {
    const now = deps.now();
    const num = Math.max(0, Math.min(Number(ctx.params.num) | 0, 100 - guildPower(g, now)));
    if (num <= 0) return ctx.reply({ res: 0 }, "LeagueTCommonR_1");
    if (!payXingbi(ctx, o, num)) return ctx.reply({ res: 101 }, "LeagueTCommonR_1");
    setGuildPower(g, guildPower(g, now) + num, now);
    await deps.save(o);
    ctx.reply({ res: 1, power: guildPower(g, now) }, "LeagueTCommonR_1");
  });

  // 训练师课程
  H("LeagueTCR_1", async (ctx, o) => ctx.reply({ got: !!rec(o).studied }, "LeagueTCR_1"));
  H("LeagueTCR_2", async (ctx, o) => {
    const r = rec(o);
    if (!r.studied) r.studyAt = deps.now();
    await deps.save(o);
    ctx.reply({ suc: !r.studied }, "LeagueTCR_2");
  });
  H("LeagueTCR_3", async (ctx, o) => {
    rec(o).studyAt = undefined;
    await deps.save(o);
    ctx.reply({ suc: true }, "LeagueTCR_3");
  });
  H("LeagueTCR_4", async (ctx, o, g) => {
    const r = rec(o);
    // The panel counts its 60 seconds; a second or two of the network forgiven.
    if (r.studied || r.studyAt === undefined || deps.now() - r.studyAt < (TR.study.seconds - 3) * 1000) return ctx.reply({ bonus: [] }, "LeagueTCR_4");
    r.studied = true;
    r.studyAt = undefined;
    const [e, ge, st] = TR.study.bonus[g.level] ?? TR.study.bonus[1];
    const got = await reward(o, g, [[0, e], [1, ge], [2, st], [3, TR.study.exp]]);
    await deps.save(o);
    send(ctx, got.msgs);
    ctx.reply({ bonus: got.list }, "LeagueTCR_4");
  });

  // 训练师日常任务
  const taskView = (o: TrainerOwner, t: TrainerTask, i: number) => {
    const def = TR.tasks[i];
    const prog = t.from < 0 ? 0 : Math.min(def.aim, deedCount(o, def.deed) - t.from);
    const cd = t.state === 1 && t.doneAt ? Math.max(0, Math.ceil((t.doneAt - deps.now()) / 1000)) : 0;
    return { state: t.state, cd, prog };
  };
  H("LeagueTDTR_1", async (ctx, o, g) => {
    const r = rec(o);
    await deps.save(o);
    ctx.reply({ power: powerReply(o, g), task: r.tasks!.map((t, i) => taskView(o, t, i)) }, "LeagueTDTR_1");
  });
  H("LeagueTDTR_2", async (ctx, o, g) => {
    const i = Number(ctx.params.index) | 0;
    const t = rec(o).tasks![i];
    if (t && t.from < 0 && g.level >= TR.tasks[i].unlock) t.from = deedCount(o, TR.tasks[i].deed);
    await deps.save(o);
    ctx.reply({ suc: !!t }, "LeagueTDTR_2");
  });
  H("LeagueTDTR_4", async (ctx, o, g) => {
    const i = Number(ctx.params.index) | 0;
    const t = rec(o).tasks![i];
    const def = TR.tasks[i];
    if (!t || t.state !== 0 || g.level < def.buyLevel) return ctx.reply({ res: 0 }, "LeagueTDTR_4");
    if (!payScore(ctx, o, def.buyCost)) return ctx.reply({ res: 101 }, "LeagueTDTR_4");
    t.state = 1;
    t.doneAt = deps.now() + TR.taskBuySeconds * 1000;
    await deps.save(o);
    ctx.reply({ res: 1 }, "LeagueTDTR_4");
  });
  H("LeagueTDTR_3", async (ctx, o, g) => {
    const i = Number(ctx.params.index) | 0;
    const t = rec(o).tasks![i];
    const def = TR.tasks[i];
    if (!t || t.state === 2 || g.level < def.unlock) return ctx.reply({ bonus: [] }, "LeagueTDTR_3");
    const v = taskView(o, t, i);
    const done = (t.state === 0 && v.prog >= def.aim) || (t.state === 1 && v.cd <= 0);
    const now = deps.now();
    if (!done || guildPower(g, now) < TR.taskPower) return ctx.reply({ bonus: [] }, "LeagueTDTR_3");
    setGuildPower(g, guildPower(g, now) - TR.taskPower, now);
    t.state = 2;
    const got = await reward(o, g, def.bonus);
    await deps.save(o);
    send(ctx, got.msgs);
    ctx.reply({ bonus: got.list }, "LeagueTDTR_3");
  });

  // 训练基地
  H("LeagueTXDR_1", async (ctx, o, g) => {
    const r = rec(o);
    ctx.reply({
      lt: TR.base.chances + (r.baseBought ?? 0) - (r.basePlayed ?? 0),
      lbt: TR.base.buyMax - (r.baseBought ?? 0),
      power: powerReply(o, g),
    }, "LeagueTXDR_1");
  });
  H("LeagueTXDR_3", async (ctx, o) => {
    const r = rec(o);
    const num = Math.max(0, Math.min(Number(ctx.params.num) | 0, TR.base.buyMax - (r.baseBought ?? 0)));
    if (num <= 0) return ctx.reply({ res: 0, num: 0 }, "LeagueTXDR_3");
    if (!payXingbi(ctx, o, num * TR.base.price)) return ctx.reply({ res: 101, num: 0 }, "LeagueTXDR_3");
    r.baseBought = (r.baseBought ?? 0) + num;
    await deps.save(o);
    ctx.reply({ res: 1, num }, "LeagueTXDR_3");
  });
  H("LeagueTXDR_2", async (ctx, o, g) => {
    const r = rec(o);
    const now = deps.now();
    const left = TR.base.chances + (r.baseBought ?? 0) - (r.basePlayed ?? 0);
    const asked = Array.isArray(ctx.params.gain) ? (ctx.params.gain as unknown[]) : [];
    if (left <= 0 || guildPower(g, now) < TR.base.power) return ctx.reply({ gain: [0, 0, 0] }, "LeagueTXDR_2");
    r.basePlayed = (r.basePlayed ?? 0) + 1;
    setGuildPower(g, guildPower(g, now) - TR.base.power, now);
    const gain = [0, 1, 2].map((k) => Math.max(0, Math.min(TR.base.gainMax, Number(asked[k]) | 0)));
    const got = await reward(o, g, gain.map((n, k) => [k, n]));
    await deps.save(o);
    send(ctx, got.msgs);
    ctx.reply({ gain }, "LeagueTXDR_2");
  });

  // 训练师订单
  const styleOf = (type: number) => TR.orders.types[type]?.[0] ?? 0;
  const newOrders = (o: TrainerOwner, g: GuildRec): TrainerOrder[] => {
    const r = rec(o);
    const open = TR.orders.types.map((_, t) => t).filter((t) => TR.orders.openLevels[styleOf(t)] <= g.level);
    return Array.from({ length: TR.orders.shown }, () => ({
      tid: (r.nextTid = (r.nextTid ?? 0) + 1),
      type: open[Math.floor(rng() * open.length)],
      name: "",
      state: 0,
    }));
  };
  const offered = (o: TrainerOwner, g: GuildRec, force = false) => {
    const r = rec(o);
    const now = deps.now();
    if (force || !r.offered || !r.offeredAt || now - r.offeredAt >= TR.orders.refreshSeconds * 1000) {
      r.offered = newOrders(o, g);
      r.offeredAt = now;
    }
    return r.offered;
  };
  const cdOf = (o: TrainerOwner) => Math.max(0, TR.orders.refreshSeconds - Math.floor((deps.now() - (rec(o).offeredAt ?? 0)) / 1000));
  H("LeagueTOR_1", async (ctx, o, g) => {
    const tasks = offered(o, g);
    await deps.save(o);
    ctx.reply({ power: powerReply(o, g), cd: cdOf(o), tasks, mytasks: rec(o).mine ?? [] }, "LeagueTOR_1");
  });
  H("LeagueTOR_4", async (ctx, o, g) => {
    if (have(o, TR.magic) < 1) return ctx.reply({ res: 0, tasks: [] }, "LeagueTOR_4");
    const msgs = [change(o, TR.magic, -1)];
    const tasks = offered(o, g, true);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 1, tasks }, "LeagueTOR_4");
  });
  H("LeagueTOR_12", async (ctx, o) => {
    const num = Math.max(0, Math.min(99, Number(ctx.params.num) | 0));
    if (num <= 0) return ctx.reply({ res: 0, bn: [] }, "LeagueTOR_12");
    if (!payXingbi(ctx, o, num * TR.magicPrice)) return ctx.reply({ res: 101, bn: [] }, "LeagueTOR_12");
    const msg = change(o, TR.magic, num);
    await deps.save(o);
    send(ctx, [msg]);
    ctx.reply({ res: 1, bn: [{ type: 2, id: TR.magic, num }] }, "LeagueTOR_12");
  });
  H("LeagueTOR_6", async (ctx, o, g) => {
    const r = rec(o);
    const tid = Number(ctx.params.tid) | 0;
    const x = offered(o, g).find((t) => t.tid === tid);
    const mine = (r.mine ??= []);
    if (!x || x.state !== 0 || mine.length >= TR.orders.mine || TR.orders.openLevels[styleOf(x.type)] > g.level) return ctx.reply({ suc: false }, "LeagueTOR_6");
    x.state = 1;
    const name = String(ctx.params.name ?? "").slice(0, 20);
    x.name = name;
    mine.push({ tid: x.tid, type: x.type, name, state: 0 });
    await deps.save(o);
    ctx.reply({ suc: true }, "LeagueTOR_6");
  });
  H("LeagueTOR_5", async (ctx, o) => {
    const r = rec(o);
    const tid = Number(ctx.params.tid) | 0;
    const i = (r.mine ?? []).findIndex((t) => t.tid === tid);
    if (i < 0) return ctx.reply({ suc: false }, "LeagueTOR_5");
    r.mine!.splice(i, 1);
    const x = (r.offered ?? []).find((t) => t.tid === tid);
    if (x) x.state = 3;
    if (r.playing === tid) r.playing = undefined;
    await deps.save(o);
    ctx.reply({ suc: true }, "LeagueTOR_5");
  });
  H("LeagueTOR_10", async (ctx, o, g) => {
    const r = rec(o);
    const first = !r.edenSeen;
    r.edenSeen = true;
    // The first visit's film of coins (Trainer_GetMoneyMovie, by level): the coins of the 乐园 open, one game's each.
    const msgs = first ? TR.orders.openLevels.map((lv, k) => (lv <= g.level ? change(o, TR.coins[k], TR.orders.needCoins) : null)).filter((m): m is Msg => !!m) : [];
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ power: powerReply(o, g), mytasks: r.mine ?? [], first }, "LeagueTOR_10");
  });
  H("LeagueTOR_2", async (ctx, o, g) => {
    const r = rec(o);
    const tid = Number(ctx.params.tid) | 0;
    const x = (r.mine ?? []).find((t) => t.tid === tid);
    const now = deps.now();
    if (!x) return ctx.reply({ suc: false }, "LeagueTOR_2");
    const coin = TR.coins[styleOf(x.type)];
    if (have(o, coin) < TR.orders.needCoins || guildPower(g, now) < TR.orders.power) return ctx.reply({ suc: false }, "LeagueTOR_2");
    setGuildPower(g, guildPower(g, now) - TR.orders.power, now);
    const msgs = [change(o, coin, -TR.orders.needCoins)];
    r.playing = tid;
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ suc: true }, "LeagueTOR_2");
  });
  H("LeagueTOR_3", async (ctx, o, g) => {
    const r = rec(o);
    const tid = Number(ctx.params.tid) | 0;
    const i = (r.mine ?? []).findIndex((t) => t.tid === tid);
    if (i < 0 || r.playing !== tid) return ctx.reply({ suc: false, bonus: [] }, "LeagueTOR_3");
    const x = r.mine![i];
    r.mine!.splice(i, 1);
    r.playing = undefined;
    const off = (r.offered ?? []).find((t) => t.tid === tid);
    if (off) off.state = 2;
    const [, coin, contribute, honor] = TR.orders.types[x.type];
    const got = await reward(o, g, [[4, coin], [5, contribute], [6, honor]]);
    await deps.save(o);
    send(ctx, got.msgs);
    ctx.reply({ suc: true, bonus: got.list }, "LeagueTOR_3");
  });

  // 我要下单
  const petOf = (o: TrainerOwner, pid: unknown) => (o.pets ?? []).find((p) => p.id === (Number(pid) | 0));
  /** The total experience of a level (the 2013 PMExpMap's, pmdata exp curves). */
  const totalAt = (t: PetTables, race: number, level: number) => {
    const c = t.pm.exp[speciesOf(t, race)?.xt ?? "0"] ?? t.pm.exp["0"] ?? [];
    return c[Math.max(0, Math.min(c.length - 1, level - 1))] ?? 0;
  };
  H("LeagueTOR_7", async (ctx, o) => {
    const t = await deps.tables();
    const pet = petOf(o, ctx.params.pid);
    const target = Math.min(100, Number(ctx.params.level) | 0);
    if (!pet || target <= pet.level) return ctx.reply({ res: 0 }, "LeagueTOR_7");
    const now = totalAt(t, pet.race, pet.level) + pet.exp;
    const at50 = totalAt(t, pet.race, 50);
    const want = totalAt(t, pet.race, target);
    let j = 0;
    let x = 0;
    if (target <= 50) j = Math.max(0, want - now);
    else if (pet.level <= 50) {
      j = Math.max(0, at50 - now);
      x = Math.max(0, want - at50);
    } else x = Math.max(0, want - now);
    const jPrice = zonePrice(j, TR.buy.jZone, TR.buy.jBase, TR.buy.jPer);
    const xPrice = zonePrice(x, TR.buy.xZone, TR.buy.xBase, TR.buy.xPer);
    if ((o.score ?? 0) < jPrice || (o.xingbi ?? 0) < xPrice) return ctx.reply({ res: 101 }, "LeagueTOR_7");
    if (jPrice) payScore(ctx, o, jPrice);
    if (xPrice) payXingbi(ctx, o, xPrice);
    const r = gainExp(t, pet, Math.max(1, want - now));
    await deps.save(o);
    send(ctx, r.msgs);
    ctx.reply({ res: 1 }, "LeagueTOR_7");
  });
  H("LeagueTOR_8", async (ctx, o) => {
    const t = await deps.tables();
    const pet = petOf(o, ctx.params.pid);
    const frame = Number(ctx.params.level) | 0;
    const price = TR.buy.genius[frame];
    if (!pet || !price || geniusFrame(pet.iv ?? []) >= frame) return ctx.reply({ res: 0 }, "LeagueTOR_8");
    if ((o.score ?? 0) < price[0] || (o.xingbi ?? 0) < price[1]) return ctx.reply({ res: 101 }, "LeagueTOR_8");
    if (price[0]) payScore(ctx, o, price[0]);
    if (price[1]) payXingbi(ctx, o, price[1]);
    const now = pet.iv ?? [0, 0, 0, 0, 0, 0];
    pet.iv = TR.buy.geniusIv[frame].map((v, i) => Math.max(v, now[i] ?? 0));
    pet.hp = Math.min(statsOf(pet, t)[0], pet.hp);
    await deps.save(o);
    ctx.reply({ res: 1 }, "LeagueTOR_8");
  });
  H("LeagueTOR_9", async (ctx, o) => {
    const t = await deps.tables();
    const pet = petOf(o, ctx.params.pid);
    const picks = (Array.isArray(ctx.params.indexs) ? (ctx.params.indexs as unknown[]) : []).map((x) => Number(x) | 0).filter((i, k, a) => i >= 0 && i < 6 && a.indexOf(i) === k);
    if (!pet || !picks.length) return ctx.reply({ res: 0 }, "LeagueTOR_9");
    const ev = (pet.ev ?? [0, 0, 0, 0, 0, 0]).slice();
    const before = ev.reduce((a, b) => a + b, 0);
    for (const i of picks) {
      const total = ev.reduce((a, b) => a + b, 0);
      ev[i] += Math.max(0, Math.min(255 - ev[i], 510 - total));
    }
    const delta = ev.reduce((a, b) => a + b, 0) - before;
    if (delta <= 0) return ctx.reply({ res: 0 }, "LeagueTOR_9");
    const price = zonePrice(delta, TR.buy.sZone, TR.buy.sBase, TR.buy.sPer);
    if (!payXingbi(ctx, o, price)) return ctx.reply({ res: 101 }, "LeagueTOR_9");
    pet.ev = ev;
    pet.hp = Math.min(statsOf(pet, t)[0], pet.hp);
    await deps.save(o);
    ctx.reply({ res: 1 }, "LeagueTOR_9");
  });
}
