// 光翼联盟's 炼金师公会 (December 2013; alliance/alchemist/alchemistproxy of 22 March 2014, its panels of January – March 2014,
// the room scene/alliance/alchemistscene) for the 2013 server. A member of a 联盟 joins it after its 入职 game (alchemistpitman,
// the 魔法材料屋's game: every kind of 材料 brought up once; LE_15 {type 1}, alliance.ts) and works there for 联盟币,
// 炼金师勋章, 联盟贡献 and the 公会's 熟练度 (five levels): it gathers 1星材料 and makes the 2星 and 3星 ones of them in its
// 熔炉, and the cards that become 道具. LeagueExtension:
//
// 体力 (100, a point a minute, as the 训练师公会's):
//   LeagueAOR_7 {} -> {power}; LeagueACommonR_1 {num} -> {res}   num points for num 星币
// 炼金师课程 (once a day, 60 seconds; its bonus by level as the panel draws it: 熟练度, 联盟贡献, 1星材料 and at 5级 2星材料):
//   LeagueACR_1 {} -> {got}; _2 {} start; _3 {} give up; _4 {} -> {bonus: [{type, id, num}]}
// 炼金师材料任务 (nine over three pages, each for 20 体力; counted from the day's first, LeagueADTR_n {index, prog} told at once):
//   LeagueADTR_1 {} -> {power, task: [{state, cd, prog}]}; _2 {index} -> {bonus}; _3 {index} done for 晶币 in 180 seconds
// 材料大收集 (魔法材料屋: the pitman game, its 1星材料 brought up):
//   LeagueAGMR_1 {} -> {times}; LeagueAGMR_2 {gain: [白色绒羽, 白色玄铁, 白色雨花石, 白色数码芯片, 白色魔法药剂]}
// 材料大抽奖 (a free draw a task done; or one for 2 星币): three reels, 材料, 数量 and 神秘奖励:
//   LeagueARBR_1 {} -> {times}; _2 {} -> {index0, index1, index2, bn}; _3 {} -> {res, index0, index1, index2, bn}
// 炼金师熔炉 (six places, two more at 3级 and at 5级; a 配方's 材料 in, the 材料 or card out after its time):
//   LeagueAFR_1 {} -> {targets, cds}; _2 {id, index} -> {res}; _3 {index} taken out; _4 {index} -> {res} done for ⌈minutes⌉ 星币
//   LeagueAFR_5 {id, num} -> {res, bn}   cards into their 道具 (材料宝箱)
// 炼金师订单 (others' 材料 to make: "我想要1个蓝色绒羽，请帮我炼制出来吧！"):
//   LeagueAOR_1 {} -> {cd, tasks, mytasks, power}   the 5 offered ({tid, type, name, state}: 0 open, 1 taken, 2 done, 3 given
//                                                    up), the seconds to their change (every 30 minutes), one's own (up to 5)
//   LeagueAOR_5 {tid, name} -> {suc}; _4 {tid} -> {suc}; _6 {} -> {mytasks}; _3 {} -> {res, tasks} new for a 魔法棒 (941)
//   LeagueAOR_2 {tid} -> {suc, bonus}   the 材料 handed over (20 体力): 联盟币, 联盟贡献, 炼金师勋章; 咕仔 for types 17 and 18
//   LeagueAOR_8 {num} -> {res, bn}      魔法棒 for 5 星币; LeagueAOR_9 {id, num} -> {res, bn} 材料 and 道具 bought (the panel's prices)
// Bonus types ({type, id, num}): 0 熟练度, 1 联盟贡献, 2 炼金师勋章 (987), 3 材料 (its id), 4 联盟币 (940).
//
// The server is lost. RECONSTRUCTED: which 1星材料 a course and the 课程's and 抽奖's counts bring (each at random); the 抽奖's
// chances and its rainbow star (1000 经验 to the first 亚比) and "?" chip (a 2星材料 at random); the 收集's times a day (3)
// and the most of each 材料 a game brings (20); the 熔炉 giving no 熟练度; the orders offered (types 17 and 18, 咕仔's, now and
// then until 咕仔 is had; 咕仔 given at level 1); the tasks' deeds: 饲养 a baby animal put into one's 动物园, 采集 a thing
// gathered at a gather point. Not there: 欢乐岛's 打火锅 and 银河商会's 星际航线 (tasks 4 and 7; the first may be bought at 5级).

import { addContribution, addGuildExp, guildPower, setGuildPower, stateOf, type AllianceDeps, type AllianceOwner, type GuildRec } from "./alliance.ts";
import { gainExp, type Msg } from "./battle.ts";
import type { World, XtContext } from "./server.ts";
import { watchTally } from "./tally.ts";

const EXT = "LeagueExtension";
const ITEM = "2";
const TYPE = 1;

type Item = [number, number];
export const AC = {
  honor: 987,
  coin: 940,
  magic: 941,
  magicPrice: 5,
  /** The 1星材料: 白色绒羽, 白色玄铁, 白色雨花石, 白色数码芯片, 白色魔法药剂 (the 收集's and the 抽奖's order). */
  star1: [961, 964, 967, 970, 973],
  star2: [962, 965, 968, 971, 974],
  study: {
    seconds: 60,
    /** By level (the panel's mcBonus frames): [熟练度, 联盟贡献, 1星材料, 2星材料]. */
    bonus: { 1: [500, 10, 5, 0], 2: [500, 10, 5, 0], 3: [800, 10, 5, 0], 4: [800, 10, 10, 0], 5: [0, 10, 10, 5] } as Record<number, number[]>,
  },
  tasks: {
    /** What each counts (tally.ts keys): 动物园, 雪盐 (aixiscene1), 乌羽飞雀 (yishuzhidu1), 阳光果 (siwude2), 打火锅, 铁甲盼盼 (bite3),
     *  金块 (suolide4), 星际航线, 白古丁 (haiwen5). */
    deeds: ["zooput", "gather:83", "beat:167", "gather:42", "", "beat:77", "gather:87", "", "beat:54"],
    aims: [3, 1, 3, 1, 1, 3, 1, 1, 3],
    unlock: [1, 1, 1, 3, 3, 3, 5, 5, 5],
    buyLevel: [3, 3, 3, 5, 5, 5, 10, 10, 10],
    buyCost: [3000, 3000, 3000, 5000, 5000, 5000, 0, 0, 0],
    /** The cards' rewards: [熟练度, 联盟贡献] and a free 抽奖. */
    bonus: [[100, 5], [100, 5], [100, 5], [100, 8], [100, 8], [100, 8], [0, 10], [0, 10], [0, 10]],
    power: 20,
    buySeconds: 180,
  },
  collect: { times: 3, most: 20 },
  lottery: {
    starPrice: 2,
    /** The 数量 reel's frames (index 0 … 5) and their chances. */
    nums: [10, 5, 4, 3, 2, 1],
    numWeights: [2, 8, 12, 18, 25, 35],
    /** The 神秘奖励 reel: 联盟币 ×15, 炼金师勋章 ×10, a 2星材料, 晶币 ×500, 经验 ×1000; their chances. */
    secretWeights: [25, 15, 20, 25, 15],
  },
  forge: { unlock: [1, 1, 3, 3, 5, 5] },
  orders: {
    shown: 5,
    mine: 5,
    refreshSeconds: 1800,
    power: 20,
    /** Alchemist_OrderConfig: [材料 wanted, 联盟币, 联盟贡献, 炼金师勋章] of each type. */
    types: [
      [962, 10, 20, 1], [968, 10, 20, 1], [965, 10, 20, 1], [978, 10, 20, 1], [976, 10, 20, 1], [977, 10, 20, 1], [979, 10, 20, 1],
      [963, 15, 25, 2], [969, 15, 25, 2], [966, 15, 25, 2], [982, 20, 30, 3], [980, 20, 30, 3], [981, 20, 30, 3], [986, 20, 30, 3],
      [984, 25, 40, 5], [985, 25, 40, 5], [983, 25, 40, 5], [977, 0, 0, 0], [979, 0, 0, 0],
    ],
    /** Alchemist_OrderStyle: the types of 1, 2 and 3 星 and the level each opens at. */
    styles: [[0, 1, 2, 3, 4, 5, 6], [7, 8, 9, 10, 11, 12, 13], [14, 15, 16]],
    openLevels: [1, 3, 5],
    /** 咕仔's orders ("只要你炼制给我我就成为你的伙伴哦！"), of 1 星: now and then (RECONSTRUCTED). */
    partner: { types: [17, 18], chance: 0.05, race: 1862 },
  },
};

/** The 炼金 materials and cards (Alchemist_FodderConfig): [stars (0 a card), recipe, seconds, level to make it, 道具 it becomes]. */
export const FODDERS: Record<number, { star: number; recipe: Item[]; seconds: number; level: number; becomes: number }> = {};
const F = (id: number, star: number, recipe: Item[], minutes: number, level: number, becomes = id) =>
  (FODDERS[id] = { star, recipe, seconds: minutes * 60, level, becomes });
F(961, 1, [], 0, 1); F(964, 1, [], 0, 1); F(967, 1, [], 0, 1); F(970, 1, [], 0, 1); F(973, 1, [], 0, 1);
F(962, 2, [[961, 1], [973, 1]], 10, 1); F(965, 2, [[964, 1], [967, 1]], 10, 1); F(968, 2, [[961, 1], [967, 1]], 10, 1);
F(971, 2, [[964, 1], [970, 1]], 10, 1); F(974, 2, [[970, 1], [973, 1]], 10, 1);
F(963, 3, [[962, 1], [974, 1]], 30, 3); F(966, 3, [[965, 1], [968, 1]], 30, 3); F(969, 3, [[962, 1], [968, 1]], 30, 3);
F(972, 3, [[965, 1], [971, 1]], 30, 3); F(975, 3, [[971, 1], [974, 1]], 30, 3);
F(976, 0, [[961, 1], [964, 1]], 10, 1, 30); F(977, 0, [[961, 1], [964, 1], [967, 1]], 10, 1, 61);
F(978, 0, [[964, 1], [973, 1]], 10, 1, 31); F(979, 0, [[964, 1], [970, 1], [973, 1]], 10, 1, 104);
F(980, 0, [[962, 1], [965, 1]], 60, 3, 980); F(981, 0, [[963, 1], [969, 1]], 60, 3, 664); F(982, 0, [[966, 1], [972, 1]], 60, 3, 950);
F(986, 0, [[965, 1], [974, 1]], 60, 3, 941); F(983, 0, [[963, 1], [969, 1], [975, 1]], 300, 5, 681);
F(984, 0, [[963, 1], [966, 1]], 100, 5, 263); F(985, 0, [[966, 1], [972, 1], [975, 1]], 300, 5, 665);
/** Alchemist_FodderConfig.CAN_NOT_MAKE_IDS. */
const CANNOT_MAKE = [985];
/** 学习力果实卡's "随机学习力果实": 体力, 攻击, 防御, 特攻, 特防, 速度果实. */
const EV_FRUITS = [524, 525, 526, 527, 528, 529];

/** Alchemist_SaleFodderConfig.PRICES: [晶币, 星币] of what one may buy (材料 and the cards' 道具). */
export const AC_PRICES: Record<number, Item> = {
  961: [200, 0], 962: [0, 5], 963: [0, 10], 964: [200, 0], 965: [0, 5], 966: [0, 10], 967: [200, 0], 968: [0, 5], 969: [0, 10],
  970: [200, 0], 971: [0, 5], 972: [0, 10], 973: [200, 0], 974: [0, 5], 975: [0, 10],
  30: [20, 0], 61: [200, 0], 31: [30, 0], 104: [200, 0], 664: [0, 2], 524: [0, 1], 525: [0, 1], 526: [0, 1], 527: [0, 1], 528: [0, 1],
  529: [0, 1], 950: [0, 2], 681: [0, 99], 263: [0, 5], 665: [0, 99], 941: [0, 5],
};

/** The items of the 公会 the 2013 table lacks (the later ItemData's rows; the cards' type 14 is 9 here: LaterItems). */
export const ALCHEMIST_ITEM_ROWS: Record<string, [number, number, number, number, number, string]> = {
  "961": [0, 0, 0, 9999, 0, "白色绒羽"], "962": [0, 0, 0, 9999, 0, "蓝色绒羽"], "963": [0, 0, 0, 9999, 0, "紫色绒羽"],
  "964": [0, 0, 0, 9999, 0, "白色玄铁"], "965": [0, 0, 0, 9999, 0, "蓝色玄铁"], "966": [0, 0, 0, 9999, 0, "紫色玄铁"],
  "967": [0, 0, 0, 9999, 0, "白色雨花石"], "968": [0, 0, 0, 9999, 0, "蓝色雨花石"], "969": [0, 0, 0, 9999, 0, "紫色雨花石"],
  "970": [0, 0, 0, 9999, 0, "白色数码芯片"], "971": [0, 0, 0, 9999, 0, "蓝色数码芯片"], "972": [0, 0, 0, 9999, 0, "紫色数码芯片"],
  "973": [0, 0, 0, 9999, 0, "白色魔法药剂"], "974": [0, 0, 0, 9999, 0, "蓝色魔法药剂"], "975": [0, 0, 0, 9999, 0, "紫色魔法药剂"],
  "976": [0, 0, 0, 9999, 0, "初级体力糖卡"], "977": [0, 0, 0, 9999, 0, "高级体力糖卡"], "978": [0, 0, 0, 9999, 0, "初级活力豆卡"],
  "979": [0, 0, 0, 9999, 0, "高级活力豆卡"], "980": [0, 0, 0, 9999, 0, "学习力果实卡"], "981": [0, 0, 0, 9999, 0, "高级摇摇果卡"],
  "982": [0, 0, 0, 9999, 0, "迷你双倍经验器卡"], "983": [0, 0, 0, 9999, 0, "万众天赋果卡"], "984": [0, 0, 0, 9999, 0, "究极体力糖卡"],
  "985": [0, 0, 0, 9999, 0, "超级摇摇果卡"], "986": [0, 0, 0, 9999, 0, "刷新魔法棒卡"],
  "950": [0, 0, 2, 999, 0, "迷你双倍经验器"],
};

export interface AlchemistTask {
  state: number;
  doneAt?: number;
}
export interface AlchemistOrder {
  tid: number;
  type: number;
  name: string;
  state: number;
}
export interface AlchemistRec {
  day?: string;
  studied?: boolean;
  studyAt?: number;
  /** Today's deeds (tally keys). */
  counts?: Record<string, number>;
  tasks?: AlchemistTask[];
  collected?: number;
  /** Free 抽奖 left. */
  chances?: number;
  /** The 熔炉's places: what each makes and when it is done. */
  slots?: ({ id: number; doneAt: number } | null)[];
  offered?: AlchemistOrder[];
  offeredAt?: number;
  mine?: AlchemistOrder[];
  nextTid?: number;
  /** 咕仔 had from an order. */
  partner?: boolean;
}

export interface AlchemistOwner extends AllianceOwner {
  alchemist?: AlchemistRec;
}

export type AlchemistDeps = Pick<AllianceDeps, "load" | "save" | "today" | "now" | "tables" | "board" | "givePet"> & { rng?: () => number };

type Bn = { type: number; id: number; num: number };

export function installAlchemist(world: World, deps: AlchemistDeps): void {
  const rng = deps.rng ?? Math.random;
  const pick = <T>(list: T[]): T => list[Math.floor(rng() * list.length)];
  const weighted = (w: number[]) => {
    let x = rng() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < w.length; i++) if ((x -= w[i]) < 0) return i;
    return w.length - 1;
  };
  const guild = (o: AlchemistOwner): GuildRec | undefined => o.alliance?.guilds?.[String(TYPE)];
  const rec = (o: AlchemistOwner): AlchemistRec => {
    const r = (o.alchemist ??= {});
    if (r.day !== deps.today()) {
      r.day = deps.today();
      r.studied = false;
      r.studyAt = undefined;
      r.counts = {};
      r.tasks = AC.tasks.aims.map(() => ({ state: 0 }));
      r.collected = 0;
    }
    return r;
  };
  const bag = (o: AlchemistOwner) => ((o.items ??= {})[ITEM] ??= {});
  const have = (o: AlchemistOwner, id: number) => bag(o)[String(id)] ?? 0;
  const change = (o: AlchemistOwner, id: number, n: number): Msg => {
    const b = bag(o);
    const v = (b[String(id)] ?? 0) + n;
    if (v > 0) b[String(id)] = v;
    else delete b[String(id)];
    return ["onAmountUpdated", { amount: `${ITEM}_${id}_0_${n}` }];
  };
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [c, b] of msgs) ctx.reply(b, c);
  };
  const payXingbi = (ctx: XtContext, o: AlchemistOwner, n: number): boolean => {
    if ((o.xingbi ?? 0) < n) return false;
    o.xingbi = (o.xingbi ?? 0) - n;
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    return true;
  };
  const payScore = (ctx: XtContext, o: AlchemistOwner, n: number): boolean => {
    if ((o.score ?? 0) < n) return false;
    o.score = (o.score ?? 0) - n;
    ctx.reply({ score: o.score }, "onScoreUpdated");
    return true;
  };
  /** Bonus entries ({type, id, num}) given: 熟练度, 联盟贡献, 勋章, 材料, 联盟币; LE_13 after them. */
  const reward = async (o: AlchemistOwner, g: GuildRec, bonus: Bn[]): Promise<{ msgs: Msg[]; list: Bn[] }> => {
    const msgs: Msg[] = [];
    const list: Bn[] = [];
    for (const b of bonus) {
      if (b.num <= 0) continue;
      if (b.type === 0) addGuildExp(g, b.num);
      else if (b.type === 1) await addContribution(deps, o, TYPE, b.num);
      else if (b.type === 2) msgs.push(change(o, AC.honor, b.num));
      else if (b.type === 3) msgs.push(change(o, b.id, b.num));
      else if (b.type === 4) msgs.push(change(o, AC.coin, b.num));
      list.push(b);
    }
    msgs.push(["LE_13", stateOf(o)]);
    return { msgs, list };
  };
  /** n 材料 of a list, each at random, as bonus entries of type 3 (one entry a 材料). */
  const randomFodders = (ids: number[], n: number): Bn[] => {
    const got: Record<number, number> = {};
    for (let i = 0; i < n; i++) {
      const id = pick(ids);
      got[id] = (got[id] ?? 0) + 1;
    }
    return ids.filter((id) => got[id]).map((id) => ({ type: 3, id, num: got[id] }));
  };
  const H = (cmd: string, f: (ctx: XtContext, o: AlchemistOwner, g: GuildRec) => Promise<void>) => {
    const run = async (ctx: XtContext) => {
      const o = (await deps.load(ctx)) as AlchemistOwner;
      const g = guild(o);
      if (!g) return ctx.reply({ suc: false, res: 0 }, cmd);
      await f(ctx, o, g);
    };
    world.xt(`${EXT}.${cmd}`, run);
    world.xt(`StartupExtension.${cmd}`, run);
  };
  const powerOf = (g: GuildRec) => guildPower(g, deps.now());

  // 体力
  H("LeagueAOR_7", async (ctx, o, g) => ctx.reply({ power: powerOf(g) }, "LeagueAOR_7"));
  H("LeagueACommonR_1", async (ctx, o, g) => {
    const now = deps.now();
    const num = Math.max(0, Math.min(Number(ctx.params.num) | 0, 100 - guildPower(g, now)));
    if (num <= 0) return ctx.reply({ res: 0 }, "LeagueACommonR_1");
    if (!payXingbi(ctx, o, num)) return ctx.reply({ res: 101 }, "LeagueACommonR_1");
    setGuildPower(g, guildPower(g, now) + num, now);
    await deps.save(o);
    ctx.reply({ res: 1, power: guildPower(g, now) }, "LeagueACommonR_1");
  });

  // 炼金师课程
  H("LeagueACR_1", async (ctx, o) => ctx.reply({ got: !!rec(o).studied }, "LeagueACR_1"));
  H("LeagueACR_2", async (ctx, o) => {
    const r = rec(o);
    if (!r.studied) r.studyAt = deps.now();
    await deps.save(o);
    ctx.reply({ suc: !r.studied }, "LeagueACR_2");
  });
  H("LeagueACR_3", async (ctx, o) => {
    rec(o).studyAt = undefined;
    await deps.save(o);
    ctx.reply({ suc: true }, "LeagueACR_3");
  });
  H("LeagueACR_4", async (ctx, o, g) => {
    const r = rec(o);
    // The panel counts its 60 seconds; a second or two of the network forgiven.
    if (r.studied || r.studyAt === undefined || deps.now() - r.studyAt < (AC.study.seconds - 3) * 1000) return ctx.reply({ bonus: [] }, "LeagueACR_4");
    r.studied = true;
    r.studyAt = undefined;
    const [exp, contribute, n1, n2] = AC.study.bonus[g.level] ?? AC.study.bonus[1];
    const bonus: Bn[] = [{ type: 0, id: 0, num: exp }, { type: 1, id: 0, num: contribute }, ...randomFodders(AC.star1, n1), ...randomFodders(AC.star2, n2)];
    const got = await reward(o, g, bonus);
    await deps.save(o);
    send(ctx, got.msgs);
    ctx.reply({ bonus: got.list }, "LeagueACR_4");
  });

  // 炼金师材料任务
  const taskView = (r: AlchemistRec, i: number) => {
    const t = r.tasks![i];
    const key = AC.tasks.deeds[i];
    const prog = Math.min(AC.tasks.aims[i], key ? (r.counts?.[key] ?? 0) : 0);
    const cd = t.state === 1 && t.doneAt ? Math.max(0, Math.ceil((t.doneAt - deps.now()) / 1000)) : 0;
    return { state: t.state, cd, prog };
  };
  // A deed done anywhere: counted for the day, and told at once to a 炼金师 whose task of it is open and not yet full.
  watchTally(world, (owner, key) => {
    const o = owner as AlchemistOwner;
    if (!AC.tasks.deeds.includes(key) || !o.alliance) return [];
    const r = rec(o);
    const before = r.counts![key] ?? 0;
    r.counts![key] = before + 1;
    const g = guild(o);
    if (!g) return [];
    const told: [string, Record<string, unknown>][] = [];
    AC.tasks.deeds.forEach((d, i) => {
      if (d !== key || g.level < AC.tasks.unlock[i] || r.tasks![i].state !== 0 || before >= AC.tasks.aims[i]) return;
      told.push(["LeagueADTR_n", { index: i, prog: before + 1 }]);
    });
    return told;
  });
  H("LeagueADTR_1", async (ctx, o, g) => {
    const r = rec(o);
    await deps.save(o);
    ctx.reply({ power: powerOf(g), task: r.tasks!.map((_, i) => taskView(r, i)) }, "LeagueADTR_1");
  });
  H("LeagueADTR_3", async (ctx, o, g) => {
    const i = Number(ctx.params.index) | 0;
    const r = rec(o);
    const t = r.tasks![i];
    if (!t || t.state !== 0 || g.level < AC.tasks.buyLevel[i]) return ctx.reply({ res: 0 }, "LeagueADTR_3");
    if (!payScore(ctx, o, AC.tasks.buyCost[i])) return ctx.reply({ res: 101 }, "LeagueADTR_3");
    t.state = 1;
    t.doneAt = deps.now() + AC.tasks.buySeconds * 1000;
    await deps.save(o);
    ctx.reply({ res: 1 }, "LeagueADTR_3");
  });
  H("LeagueADTR_2", async (ctx, o, g) => {
    const i = Number(ctx.params.index) | 0;
    const r = rec(o);
    const t = r.tasks![i];
    if (!t || t.state === 2 || g.level < AC.tasks.unlock[i]) return ctx.reply({ bonus: [] }, "LeagueADTR_2");
    const v = taskView(r, i);
    const done = (t.state === 0 && v.prog >= AC.tasks.aims[i]) || (t.state === 1 && v.cd <= 0);
    const now = deps.now();
    if (!done || guildPower(g, now) < AC.tasks.power) return ctx.reply({ bonus: [] }, "LeagueADTR_2");
    setGuildPower(g, guildPower(g, now) - AC.tasks.power, now);
    t.state = 2;
    r.chances = (r.chances ?? 0) + 1;
    const [exp, contribute] = AC.tasks.bonus[i];
    const got = await reward(o, g, [{ type: 0, id: 0, num: exp }, { type: 1, id: 0, num: contribute }]);
    await deps.save(o);
    send(ctx, got.msgs);
    ctx.reply({ bonus: got.list }, "LeagueADTR_2");
  });

  // 材料大收集
  H("LeagueAGMR_1", async (ctx, o) => {
    const r = rec(o);
    ctx.reply({ times: Math.max(0, AC.collect.times - (r.collected ?? 0)) }, "LeagueAGMR_1");
  });
  H("LeagueAGMR_2", async (ctx, o) => {
    const r = rec(o);
    const asked = Array.isArray(ctx.params.gain) ? (ctx.params.gain as unknown[]) : [];
    if ((r.collected ?? 0) >= AC.collect.times) return ctx.reply({ res: 0 }, "LeagueAGMR_2");
    r.collected = (r.collected ?? 0) + 1;
    const msgs = AC.star1.map((id, k) => [id, Math.max(0, Math.min(AC.collect.most, Number(asked[k]) | 0))] as Item)
      .filter(([, n]) => n > 0).map(([id, n]) => change(o, id, n));
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 1 }, "LeagueAGMR_2");
  });

  // 材料大抽奖
  const draw = async (o: AlchemistOwner, g: GuildRec) => {
    const i0 = Math.floor(rng() * AC.star1.length);
    const i1 = weighted(AC.lottery.numWeights);
    const i2 = weighted(AC.lottery.secretWeights);
    const bonus: Bn[] = [{ type: 3, id: AC.star1[i0], num: AC.lottery.nums[i1] }];
    const msgs: Msg[] = [];
    const bn: Bn[] = [{ type: 2, id: AC.star1[i0], num: AC.lottery.nums[i1] }];
    if (i2 === 0) bonus.push({ type: 4, id: AC.coin, num: 15 }), bn.push({ type: 2, id: AC.coin, num: 15 });
    else if (i2 === 1) bonus.push({ type: 2, id: AC.honor, num: 10 }), bn.push({ type: 2, id: AC.honor, num: 10 });
    else if (i2 === 2) {
      const id = pick(AC.star2);
      bonus.push({ type: 3, id, num: 1 });
      bn.push({ type: 2, id, num: 1 });
    } else if (i2 === 3) {
      o.score = (o.score ?? 0) + 500;
      msgs.push(["onScoreUpdated", { score: o.score }]);
      bn.push({ type: 100, id: 0, num: 500 });
    } else {
      const pet = o.pets?.[0];
      if (pet) msgs.push(...gainExp(await deps.tables(), pet, 1000).msgs);
      bn.push({ type: 101, id: 0, num: 1000 });
    }
    const got = await reward(o, g, bonus);
    return { msgs: [...msgs, ...got.msgs], body: { index0: i0, index1: i1, index2: i2, bn } };
  };
  H("LeagueARBR_1", async (ctx, o) => ctx.reply({ times: rec(o).chances ?? 0 }, "LeagueARBR_1"));
  H("LeagueARBR_2", async (ctx, o, g) => {
    const r = rec(o);
    if ((r.chances ?? 0) <= 0) return ctx.reply({ index0: 0, index1: 0, index2: 0, bn: [] }, "LeagueARBR_2");
    r.chances = (r.chances ?? 0) - 1;
    const d = await draw(o, g);
    await deps.save(o);
    send(ctx, d.msgs);
    ctx.reply(d.body, "LeagueARBR_2");
  });
  H("LeagueARBR_3", async (ctx, o, g) => {
    if (!payXingbi(ctx, o, AC.lottery.starPrice)) return ctx.reply({ res: 101 }, "LeagueARBR_3");
    const d = await draw(o, g);
    await deps.save(o);
    send(ctx, d.msgs);
    ctx.reply({ res: 1, ...d.body }, "LeagueARBR_3");
  });

  // 炼金师熔炉
  const slotsOf = (o: AlchemistOwner) => {
    const r = rec(o);
    const s = (r.slots ??= []);
    while (s.length < AC.forge.unlock.length) s.push(null);
    return s;
  };
  H("LeagueAFR_1", async (ctx, o) => {
    const s = slotsOf(o);
    const now = deps.now();
    ctx.reply({
      targets: s.map((x) => x?.id ?? 0),
      cds: s.map((x) => (x ? Math.max(0, Math.ceil((x.doneAt - now) / 1000)) : 0)),
    }, "LeagueAFR_1");
  });
  H("LeagueAFR_2", async (ctx, o, g) => {
    const id = Number(ctx.params.id) | 0;
    const i = Number(ctx.params.index) | 0;
    const s = slotsOf(o);
    const f = FODDERS[id];
    if (!f || f.star === 1 || CANNOT_MAKE.includes(id) || f.level > g.level || i < 0 || i >= s.length || s[i] || AC.forge.unlock[i] > g.level) return ctx.reply({ res: 0 }, "LeagueAFR_2");
    if (f.recipe.some(([m, n]) => have(o, m) < n)) return ctx.reply({ res: 0 }, "LeagueAFR_2");
    const msgs = f.recipe.map(([m, n]) => change(o, m, -n));
    s[i] = { id, doneAt: deps.now() + f.seconds * 1000 };
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 1 }, "LeagueAFR_2");
  });
  H("LeagueAFR_3", async (ctx, o) => {
    const i = Number(ctx.params.index) | 0;
    const s = slotsOf(o);
    const x = s[i];
    if (!x || x.doneAt > deps.now()) return ctx.reply({ res: 0 }, "LeagueAFR_3");
    s[i] = null;
    const msgs = [change(o, x.id, 1)];
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 1 }, "LeagueAFR_3");
  });
  H("LeagueAFR_4", async (ctx, o) => {
    const i = Number(ctx.params.index) | 0;
    const s = slotsOf(o);
    const x = s[i];
    const now = deps.now();
    if (!x || x.doneAt <= now) return ctx.reply({ res: 0 }, "LeagueAFR_4");
    // Alchemist_SureBuyCDPanel: a 星币 a minute left.
    if (!payXingbi(ctx, o, Math.ceil((x.doneAt - now) / 60000))) return ctx.reply({ res: 101 }, "LeagueAFR_4");
    x.doneAt = now;
    await deps.save(o);
    ctx.reply({ res: 1 }, "LeagueAFR_4");
  });
  H("LeagueAFR_5", async (ctx, o) => {
    const id = Number(ctx.params.id) | 0;
    const num = Math.max(0, Math.min(999, Number(ctx.params.num) | 0));
    const f = FODDERS[id];
    if (!f || f.star !== 0 || num <= 0 || have(o, id) < num) return ctx.reply({ res: 0, bn: [] }, "LeagueAFR_5");
    const msgs = [change(o, id, -num)];
    const got: Record<number, number> = {};
    for (let k = 0; k < num; k++) {
      const to = id === 980 ? pick(EV_FRUITS) : f.becomes;
      got[to] = (got[to] ?? 0) + 1;
    }
    const bn = Object.entries(got).map(([to, n]) => (msgs.push(change(o, Number(to), n)), { type: 2, id: Number(to), num: n }));
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 1, bn }, "LeagueAFR_5");
  });

  // 炼金师订单
  const styleOf = (type: number) => AC.orders.styles.findIndex((s) => s.includes(type));
  const newOrders = (o: AlchemistOwner, g: GuildRec): AlchemistOrder[] => {
    const r = rec(o);
    const open = AC.orders.styles.filter((_, k) => AC.orders.openLevels[k] <= g.level).flat();
    return Array.from({ length: AC.orders.shown }, () => ({
      tid: (r.nextTid = (r.nextTid ?? 0) + 1),
      type: !r.partner && rng() < AC.orders.partner.chance ? pick(AC.orders.partner.types) : pick(open),
      name: "",
      state: 0,
    }));
  };
  const offered = (o: AlchemistOwner, g: GuildRec, force = false) => {
    const r = rec(o);
    const now = deps.now();
    if (force || !r.offered || !r.offeredAt || now - r.offeredAt >= AC.orders.refreshSeconds * 1000) {
      r.offered = newOrders(o, g);
      r.offeredAt = now;
    }
    return r.offered;
  };
  const cdOf = (o: AlchemistOwner) => Math.max(0, AC.orders.refreshSeconds - Math.floor((deps.now() - (rec(o).offeredAt ?? 0)) / 1000));
  H("LeagueAOR_1", async (ctx, o, g) => {
    const tasks = offered(o, g);
    await deps.save(o);
    ctx.reply({ power: powerOf(g), cd: cdOf(o), tasks, mytasks: rec(o).mine ?? [] }, "LeagueAOR_1");
  });
  H("LeagueAOR_6", async (ctx, o) => ctx.reply({ mytasks: rec(o).mine ?? [] }, "LeagueAOR_6"));
  H("LeagueAOR_3", async (ctx, o, g) => {
    if (have(o, AC.magic) < 1) return ctx.reply({ res: 0, tasks: [] }, "LeagueAOR_3");
    const msgs = [change(o, AC.magic, -1)];
    const tasks = offered(o, g, true);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 1, tasks }, "LeagueAOR_3");
  });
  H("LeagueAOR_8", async (ctx, o) => {
    const num = Math.max(0, Math.min(99, Number(ctx.params.num) | 0));
    if (num <= 0) return ctx.reply({ res: 0, bn: [] }, "LeagueAOR_8");
    if (!payXingbi(ctx, o, num * AC.magicPrice)) return ctx.reply({ res: 101, bn: [] }, "LeagueAOR_8");
    const msg = change(o, AC.magic, num);
    await deps.save(o);
    send(ctx, [msg]);
    ctx.reply({ res: 1, bn: [{ type: 2, id: AC.magic, num }] }, "LeagueAOR_8");
  });
  H("LeagueAOR_5", async (ctx, o, g) => {
    const r = rec(o);
    const tid = Number(ctx.params.tid) | 0;
    const x = offered(o, g).find((t) => t.tid === tid);
    const mine = (r.mine ??= []);
    const style = x ? styleOf(x.type) : -1;
    if (!x || x.state !== 0 || mine.length >= AC.orders.mine || (style >= 0 && AC.orders.openLevels[style] > g.level)) return ctx.reply({ suc: false }, "LeagueAOR_5");
    x.state = 1;
    const name = String(ctx.params.name ?? "").slice(0, 20);
    x.name = name;
    mine.push({ tid: x.tid, type: x.type, name, state: 0 });
    await deps.save(o);
    ctx.reply({ suc: true }, "LeagueAOR_5");
  });
  H("LeagueAOR_4", async (ctx, o) => {
    const r = rec(o);
    const tid = Number(ctx.params.tid) | 0;
    const i = (r.mine ?? []).findIndex((t) => t.tid === tid);
    if (i < 0) return ctx.reply({ suc: false }, "LeagueAOR_4");
    r.mine!.splice(i, 1);
    const x = (r.offered ?? []).find((t) => t.tid === tid);
    if (x) x.state = 3;
    await deps.save(o);
    ctx.reply({ suc: true }, "LeagueAOR_4");
  });
  H("LeagueAOR_2", async (ctx, o, g) => {
    const r = rec(o);
    const tid = Number(ctx.params.tid) | 0;
    const i = (r.mine ?? []).findIndex((t) => t.tid === tid);
    const now = deps.now();
    if (i < 0) return ctx.reply({ suc: false, bonus: [] }, "LeagueAOR_2");
    const x = r.mine![i];
    const [want, coin, contribute, honor] = AC.orders.types[x.type];
    if (have(o, want) < 1 || guildPower(g, now) < AC.orders.power) return ctx.reply({ suc: false, bonus: [] }, "LeagueAOR_2");
    setGuildPower(g, guildPower(g, now) - AC.orders.power, now);
    r.mine!.splice(i, 1);
    const off = (r.offered ?? []).find((t) => t.tid === tid);
    if (off) off.state = 2;
    const msgs: Msg[] = [change(o, want, -1)];
    let list: Bn[] = [];
    if (AC.orders.partner.types.includes(x.type)) {
      r.partner = true;
      msgs.push(...(await deps.givePet(o, AC.orders.partner.race, 1)));
    } else {
      const got = await reward(o, g, [{ type: 4, id: AC.coin, num: coin }, { type: 1, id: 0, num: contribute }, { type: 2, id: AC.honor, num: honor }]);
      msgs.push(...got.msgs);
      list = got.list;
    }
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ suc: true, bonus: list }, "LeagueAOR_2");
  });
  // 购买材料 (Alchemist_BuyFodderPanel; open to all, the 公会's members or not).
  const buy = async (ctx: XtContext) => {
    const o = (await deps.load(ctx)) as AlchemistOwner;
    const id = Number(ctx.params.id) | 0;
    const num = Math.max(0, Math.min(100, Number(ctx.params.num) | 0));
    const price = AC_PRICES[id];
    if (!price || num <= 0) return ctx.reply({ res: 0, bn: [] }, "LeagueAOR_9");
    const [jing, xing] = price;
    const paid = jing > 0 ? payScore(ctx, o, jing * num) : payXingbi(ctx, o, xing * num);
    if (!paid) return ctx.reply({ res: 101, bn: [] }, "LeagueAOR_9");
    const msg = change(o, id, num);
    await deps.save(o);
    send(ctx, [msg]);
    ctx.reply({ res: 1, bn: [{ type: 2, id, num }] }, "LeagueAOR_9");
  };
  world.xt(`${EXT}.LeagueAOR_9`, buy);
  world.xt(`StartupExtension.LeagueAOR_9`, buy);
}
