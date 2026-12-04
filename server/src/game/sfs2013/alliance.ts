// 光翼联盟's 光翼大联盟 (December 2013; alliance/alliancepanel: its code of 27 February 2014, its pictures of 27 March
// 2014, the room's 光翼大联盟, 光翼神兽兑换 and 排行榜) for the 2013 server: the two 联盟 (光联盟 of 苍耀光圣, 翼联盟 of
// 断空翼皇), the 联盟贡献 of their members, the 联盟奖池 (抽奖 and 兑奖, paid in 联盟币) and the 排行榜. LeagueExtension
// (no number in the 2013 ExtMap: play.swf's LaterAlliance gives it LEAGUE_EXT; the client sent it as 0 before):
//
//   LE_0 {} -> {cs: [光联盟's 贡献, 翼联盟's], rk}        the 联盟's 贡献 (the VS bar) and one's 今日联盟排名 in one's
//                                                       联盟 (-1: "万名以后")
//   LE_3 {} -> {lp, l1, l2, cs, n}   the 奖池: 幸运值, 转盘 tries left today (of 5), 彩球 tries left (of 5), the 彩球 of each
//                                    层, how often each 兑换 was had (by its number − 1: this week, or ever)
//   LE_4 {} -> {r, i, bn, si}        the 转盘 (20 联盟币): r 1, 2 no tries left, 3 联盟币不足; the place it stops at (0
//                                    一等奖 … 7 八等奖), what it gave, the 一等奖 now (its number in the 一等奖奖励 list)
//   LE_5 {l} -> {r, gb, bn, i}       the 彩球抽奖 of a 层 (35 联盟币; the 层's 彩球, 层 0 none): r 4 彩球不足; gb, the next 层's
//                                    彩球 won (2, 3, 4, 5); the place
//   LE_6 {i} -> {r, n}               the 彩球 a 层 lacks bought (4, 5, 8, 15 星币 each for 层 1–4); r 101 星币不足
//   LE_7 {} -> {r}                   5 more 彩球抽奖 today for 3 星币
//   LE_8 {i} -> {r, bn}              兑换 number i + 1: r −1 no 联盟, −2 short, −4 its limit (每周, or 只能兑换1件)
//   LE_9 {LId, TId} -> {t1, c1, rk1, t2, c2, rk2}   the 排行榜 of 联盟 LId (0 光, 1 翼) of TId (0 总贡献, 1 训练师公会,
//                                    2 炼金师公会): today's and this month's ([{dd, nn, c}], the best 100), one's own and one's rank
//   LE_10 {} -> {jt}                 when one joined (转换联盟's question)
//   LE_11 {} -> {rk0, rk1, f}        the 排名奖励: one's rank of yesterday and of this month in each 公会, those taken today
//   LE_12 {TId} -> {r, bn}           yesterday's rank's reward in that 公会 (经验 and 晶币; after 10000, a 摇摇果实)
//   LE_18 {} -> {oc}                 one's 贡献 in each 公会
//   SurveyExtension addFeedback {content, where} -> {dataObj: {success}}   the 公会 建议 (game.ts)
// and the later IAllianceService's own (the 2013 client has none; play.swf's LaterAlliance sends them):
//   LE_13 {} -> {c, ct, jt, ol}      one's 联盟 (−1 none), 贡献, when joined, the 公会 joined (their levels, −1 not)
//   LE_1 {c} -> {r}                  join 联盟 c
//   LE_2 {c} -> {r}                  转换联盟 ("公会等级、头衔保留，但联盟贡献就清空了")
//
// 联盟币 and 联盟贡献 are earned in the two 公会 ("如何获得联盟币？亚比训练乐园, 魔法炼金炉"), which are not rebuilt yet: the
// 公会's modules add them (addContribution, the 联盟币 as an item).
//
// The 2013 (and 2014) server is lost. RECONSTRUCTED: the commands LE_1, LE_2 and LE_13 (the service's, numbers of the gaps); the
// 转盘's and the 彩球's chances; the 一等奖 going up the 一等奖奖励 list each time it is won ("一等奖被抽中会换上更好的奖励哦！"),
// from 超级摇摇果 to 时间之神 (the 亚比 itself, at level 1), the top 层's "?" being it; the 兑换's 加比亚比蛋 given as 加比 at
// level 1; the 排名奖励 by one's rank in one's own 联盟. Not there: the 幸运值 ("满值必中三等奖": the 三等奖, 四等奖 and 五等奖 are
// 亚比 in their pictures, named nowhere that survives) and the places of the 彩球抽奖 drawn as "?" or dark; the 一等奖's
// 超级学习力果 (no item of that name) and the 特性 狂斗志, 圣怒吼, 上古之印, 迷你能量果 (the revival has no 特性卡: "这个奖励
// 还在修复中哦！"); the month's 称号 (达人训练师 …) and its 邮件.

import { gainExp, type Msg } from "./battle.ts";
import type { PetOwner, PetTables } from "./pets.ts";
import type { World, XtContext } from "./server.ts";

export const LEAGUE = "LeagueExtension";
/** The ExtMap number play.swf gives LeagueExtension (the 2013 and later maps have none; 80 is free in both). */
export const LEAGUE_EXT = 80;

const ITEM = "2";
const CLOTHES = "0";
const CARD = "8";

export type Prize =
  | { kind: "item"; id: number; n: number }
  | { kind: "clothes"; id: number }
  | { kind: "card"; id: number }
  | { kind: "pet"; race: number }
  | { kind: "money"; n: number }
  | { kind: "balls"; n: number }
  | { kind: "first" }
  | { kind: "later" };

const item = (id: number, n = 1): Prize => ({ kind: "item", id, n });

export const AL = {
  token: 940,
  /** The 公会's 勋章 (AllianceOccupationType 0 训练师, 1 炼金术士) and the 魔力炼金瓶. */
  occupationTokens: [939, 987],
  bottle: 991,
  camps: 2,
  turn: { price: 20, tries: 5 },
  layer: {
    price: 35,
    tries: 5,
    buy: { tries: 5, price: 3 },
    /** 彩球 a 层 takes, those of the next 层 its 彩球 place gives, a 彩球's price in 星币 (层 0–4). */
    need: [0, 2, 3, 5, 7],
    gives: [2, 3, 4, 5, 0],
    ballPrice: [0, 4, 5, 8, 15],
  },
  /** 一等奖奖励, in order: 超级摇摇果, 王者无敌果, 超级学习力果, LV.1狂斗志, LV.1圣怒吼, 黄金许愿盒, 时间之神. */
  firstPrizes: [item(665), item(1070), { kind: "later" }, { kind: "later" }, { kind: "later" }, item(257), { kind: "pet", race: 114 }] as Prize[],
  /** The 转盘's places (mcReard_0 一等奖 … 7 八等奖) and the weight each is drawn with (0: not drawn). */
  turnSlots: [
    [{ kind: "first" }, 2],
    [item(681), 8],
    [null, 0],
    [null, 0],
    [null, 0],
    [item(664), 20],
    [{ kind: "money", n: 888 }, 30],
    [item(419), 40],
  ] as [Prize | null, number][],
  /** Each 层's places, left to right (the pictures' mTips; null: "?" or dark, not drawn). */
  layerSlots: [
    [item(419), { kind: "balls", n: 2 }, item(61), item(104), item(68), null],
    [null, item(258), item(419, 3), { kind: "balls", n: 3 }, item(506)],
    [item(265), item(261), item(419, 5), { kind: "balls", n: 4 }],
    [null, null, { kind: "balls", n: 5 }],
    [{ kind: "first" }, null],
  ] as (Prize | null)[][],
  /** 兑奖 (AlliancePanelExchangeConfig): number -> what, price [item, n][], limit (week 1, ever 3, none 0), how many. */
  exchanges: {
    1: { give: item(958), price: [[940, 50], [939, 5]], limit: 1, max: 1 },
    2: { give: { kind: "clothes", id: 2775 }, price: [[940, 60], [939, 10]], limit: 3, max: 1 },
    3: { give: { kind: "card", id: 40 }, price: [[940, 500]], limit: 1, max: 1 },
    4: { give: { kind: "later" }, price: [[940, 250]], limit: 1, max: 5 },
    5: { give: { kind: "card", id: 36 }, price: [[940, 180]], limit: 1, max: 5 },
    6: { give: { kind: "card", id: 29 }, price: [[940, 180]], limit: 1, max: 5 },
    7: { give: { kind: "later" }, price: [[940, 10]], limit: 1, max: 5 },
    8: { give: item(529), price: [[940, 10]], limit: 1, max: 5 },
    9: { give: item(991), price: [[940, 60], [987, 10]], limit: 3, max: 1 },
    10: { give: { kind: "clothes", id: 2811 }, price: [[991, 1]], limit: 3, max: 1 },
    11: { give: { kind: "pet", race: 1826 }, price: [[940, 30]], limit: 0, max: 1 },
    12: { give: item(996), price: [[940, 50], [987, 5]], limit: 1, max: 1 },
    13: { give: item(1127), price: [[940, 40]], limit: 1, max: 1 },
    14: { give: item(1128), price: [[940, 40]], limit: 1, max: 1 },
    15: { give: item(934), price: [[940, 40]], limit: 1, max: 1 },
    16: { give: item(1130), price: [[940, 60]], limit: 1, max: 1 },
    17: { give: item(1131), price: [[940, 60]], limit: 1, max: 1 },
    18: { give: item(1129), price: [[940, 60]], limit: 1, max: 1 },
  } as Record<number, { give: Prize; price: [number, number][]; limit: 0 | 1 | 3; max: number }>,
  /** 昨日排行奖励 (the same in both 公会): to rank, 经验 and 晶币; after the last, a 摇摇果实. */
  rankRewards: [
    [1, 80000, 8000],
    [2, 60000, 6000],
    [3, 50000, 5000],
    [10, 40000, 4000],
    [100, 30000, 3000],
    [10000, 10000, 1000],
  ],
  rankShown: 100,
};

/**
 * The 联盟's items the January 2013 table lacks (the later table's rows; the client's: LaterItems): 联盟币, the 公会's 勋章,
 * the 魔力炼金瓶, 加比's 进化石, the 万众天赋果 and 王者无敌果 of the 一等奖 and 二等奖 (petitems.ts uses them).
 */
export const ALLIANCE_ITEM_ROWS: Record<string, [number, number, number, number, number, string]> = {
  "940": [0, 0, 0, 65535, 0, "联盟币"],
  "939": [0, 0, 0, 9999, 0, "训练师勋章"],
  "987": [0, 0, 0, 9999, 0, "炼金师勋章"],
  "991": [0, 0, 0, 9999, 0, "光翼联盟兑奖-魔力炼金瓶"],
  "934": [0, 0, 0, 9999, 0, "使者加比进化石"],
  "958": [0, 0, 0, 9999, 0, "训练师加比进化石"],
  "996": [0, 0, 0, 9999, 0, "炼金师加比进化石"],
  "1127": [0, 0, 0, 9999, 0, "光加比进化石"],
  "1128": [0, 0, 0, 9999, 0, "翼加比进化石"],
  "1129": [0, 0, 0, 9999, 0, "梦想加比进化石"],
  "1130": [0, 0, 0, 9999, 0, "勇气加比进化石"],
  "1131": [0, 0, 0, 9999, 0, "智慧加比进化石"],
  "681": [0, 0, 0, 999, 0, "万众天赋果"],
  "1070": [0, 0, 0, 9999, 0, "王者无敌果"],
  // 训练师公会's (trainer.ts): 经验币, 天赋币, 学习力币, 魔法棒.
  "936": [0, 0, 0, 65535, 0, "经验币"],
  "937": [0, 0, 0, 65535, 0, "天赋币"],
  "938": [0, 0, 0, 65535, 0, "学习力币"],
  "941": [0, 0, 0, 9999, 0, "魔法棒"],
};
/** 加比's 进化石 (the later PetStoneData's EvolutionStone: 加比 into …); 使者加比进化石's "进化后的亚比学习力清零，等级为1级". */
export const ALLIANCE_EVO_STONES: Record<number, [number, number]> = {
  958: [1826, 1858], 996: [1826, 1876], 1127: [1826, 1842], 1128: [1826, 1843], 1129: [1826, 1937], 1130: [1826, 1908], 1131: [1826, 1899],
};
export const ALLIANCE_REBIRTH_STONES: Record<number, [number, number]> = { 934: [1826, 1837] };

/** One's place in a 公会 (AllianceOccupationType 0 训练师, 1 炼金师): its level (1–5) and 熟练度, its 体力. */
export interface GuildRec {
  level: number;
  exp: number;
  power: number;
  /** When power was last counted (ms): a point a minute comes back ("在线1分钟恢复1点"). */
  powerAt: number;
}

/** 熟练度 from each level to the next (RECONSTRUCTED; the 公会 have five levels). */
export const GUILD_LEVEL_EXP = [0, 1000, 2000, 3000, 4000];
export const GUILD_MAX_LEVEL = 5;
export const GUILD_MAX_POWER = 100;

/** The 体力 now. */
export function guildPower(g: GuildRec, now: number): number {
  return Math.min(GUILD_MAX_POWER, g.power + Math.max(0, Math.floor((now - g.powerAt) / 60000)));
}
/** Set the 体力 (its minute counted from now). */
export function setGuildPower(g: GuildRec, power: number, now: number): void {
  g.power = Math.max(0, Math.min(GUILD_MAX_POWER, power));
  g.powerAt = now;
}
/** 熟练度 gained, and the levels it brings. */
export function addGuildExp(g: GuildRec, n: number): void {
  g.exp += n;
  while (g.level < GUILD_MAX_LEVEL && g.exp >= GUILD_LEVEL_EXP[g.level]) {
    g.exp -= GUILD_LEVEL_EXP[g.level];
    g.level++;
  }
  if (g.level >= GUILD_MAX_LEVEL) g.exp = Math.min(g.exp, 9999);
}

export interface AllianceRec {
  /** 0 光联盟, 1 翼联盟. */
  camp?: number;
  joined?: number;
  /** 联盟贡献 (cleared by 转换联盟) and that of each 公会. */
  contribute?: number;
  occ?: number[];
  day?: string;
  turnUsed?: number;
  layerUsed?: number;
  layerBought?: number;
  /** 排名奖励 taken today (a bit for each 公会). */
  rankTaken?: number;
  /** 彩球 of each 层. */
  balls?: number[];
  /** The 一等奖 now (AL.firstPrizes' number). */
  first?: number;
  /** 兑换 had: number -> [count, week]. */
  ex?: Record<string, [number, number]>;
  /** The 公会 joined (by AllianceOccupationType); kept through 转换联盟 ("公会等级、头衔保留"). */
  guilds?: Record<string, GuildRec>;
}

export interface AllianceOwner extends PetOwner {
  name: string;
  alliance?: AllianceRec;
  items?: Record<string, Record<string, number>>;
  score?: number;
  xingbi?: number;
}

/** A member's 贡献 on the 排行榜: by day and month, [总, 训练师, 炼金师]. */
export interface AllianceRow {
  user: string;
  camp: number;
  total: number;
  days: Record<string, number[]>;
  months: Record<string, number[]>;
}

export interface AllianceDeps {
  load(ctx: XtContext): Promise<AllianceOwner>;
  save(o: AllianceOwner): Promise<void>;
  today(): string;
  now(): number;
  tables(): Promise<PetTables>;
  givePet(o: AllianceOwner, race: number, level: number): Promise<Msg[]>;
  rng?: () => number;
  board: {
    get(): Promise<AllianceRow[]>;
    update(f: (rows: AllianceRow[]) => AllianceRow[]): Promise<unknown>;
  };
}

/** Monday-based week number of a day ("YYYY-MM-DD"). */
const weekOf = (day: string) => Math.floor((Date.parse(day + "T00:00:00Z") / 86400000 - 4) / 7);
const monthOf = (day: string) => day.slice(0, 7);
const dayBefore = (day: string) => new Date(Date.parse(day + "T00:00:00Z") - 86400000).toISOString().slice(0, 10);

/** A member's 贡献 of kind k (0 总, 1 训练师, 2 炼金师) on a day or in a month. */
const valueOf = (rows: Record<string, number[]> | undefined, key: string, k: number) => rows?.[key]?.[k] ?? 0;

/** The members of a 联盟 with any of that 贡献, the most first. */
function ranking(rows: AllianceRow[], camp: number, pick: (r: AllianceRow) => number): { user: string; c: number }[] {
  return rows
    .filter((r) => r.camp === camp)
    .map((r) => ({ user: r.user, c: pick(r) }))
    .filter((r) => r.c > 0)
    .sort((a, b) => b.c - a.c || (a.user < b.user ? -1 : 1));
}
const rankIn = (list: { user: string }[], user: string) => {
  const i = list.findIndex((r) => r.user === user);
  return i < 0 ? -1 : i + 1;
};

/** The 联盟贡献 of the work of a 公会 (occupation 0 训练师, 1 炼金师): the member's own and the 排行榜's. */
export async function addContribution(deps: Pick<AllianceDeps, "board" | "today">, o: AllianceOwner, occupation: number, n: number): Promise<void> {
  const r = o.alliance;
  if (r?.camp === undefined || n <= 0) return;
  r.contribute = (r.contribute ?? 0) + n;
  (r.occ ??= [0, 0])[occupation] = (r.occ[occupation] ?? 0) + n;
  const day = deps.today();
  const month = monthOf(day);
  const keep = [day, dayBefore(day)];
  await deps.board.update((rows) => {
    let row = rows.find((x) => x.user === o.name);
    if (!row) rows.push((row = { user: o.name, camp: r.camp!, total: 0, days: {}, months: {} }));
    row.camp = r.camp!;
    row.total = r.contribute!;
    for (const k of Object.keys(row.days)) if (!keep.includes(k)) delete row.days[k];
    for (const k of Object.keys(row.months)) if (k !== month) delete row.months[k];
    const d = (row.days[day] ??= [0, 0, 0]);
    const m = (row.months[month] ??= [0, 0, 0]);
    d[0] += n;
    d[1 + occupation] += n;
    m[0] += n;
    m[1 + occupation] += n;
    return rows;
  });
}

/** LE_13's answer: one's 联盟, 贡献, when one joined, each 公会's level (−1 not joined) and 熟练度. */
export function stateOf(o: AllianceOwner): Record<string, unknown> {
  const r = o.alliance;
  const g = [0, 1].map((t) => r?.guilds?.[String(t)]);
  return { c: r?.camp ?? -1, ct: r?.contribute ?? 0, jt: r?.joined ?? 0, ol: g.map((x) => x?.level ?? -1), oe: g.map((x) => x?.exp ?? 0) };
}

export function installAlliance(world: World, deps: AllianceDeps): void {
  const rng = deps.rng ?? Math.random;
  const rec = (o: AllianceOwner): AllianceRec => {
    const r = (o.alliance ??= {});
    if (r.day !== deps.today()) {
      r.day = deps.today();
      r.turnUsed = 0;
      r.layerUsed = 0;
      r.layerBought = 0;
      r.rankTaken = 0;
    }
    return r;
  };
  const joined = (o: AllianceOwner) => o.alliance?.camp !== undefined;
  const bag = (o: AllianceOwner, t: string) => ((o.items ??= {})[t] ??= {});
  const have = (o: AllianceOwner, id: number) => bag(o, ITEM)[String(id)] ?? 0;
  const change = (o: AllianceOwner, t: string, id: number, n: number): Msg => {
    const b = bag(o, t);
    const v = (b[String(id)] ?? 0) + n;
    if (v > 0) b[String(id)] = v;
    else delete b[String(id)];
    return ["onAmountUpdated", { amount: `${t}_${id}_0_${n}` }];
  };
  const payXingbi = (ctx: XtContext, o: AllianceOwner, n: number): boolean => {
    if ((o.xingbi ?? 0) < n) return false;
    o.xingbi = (o.xingbi ?? 0) - n;
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    return true;
  };
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [c, b] of msgs) ctx.reply(b, c);
  };
  const exchangeCount = (r: AllianceRec, id: number): number => {
    const x = AL.exchanges[id];
    const had = r.ex?.[String(id)];
    if (!x || !had || x.limit === 0) return 0;
    return x.limit === 1 && had[1] !== weekOf(deps.today()) ? 0 : had[0];
  };
  /** The 一等奖 now: the first of the list from r.first that the revival can give. */
  const firstNow = (r: AllianceRec): number => {
    let i = Math.min(r.first ?? 0, AL.firstPrizes.length - 1);
    while (i < AL.firstPrizes.length - 1 && AL.firstPrizes[i].kind === "later") i++;
    return i;
  };
  /** Give a prize: the messages and the bonus list (bn) the panel shows. */
  const give = async (o: AllianceOwner, p: Prize): Promise<{ msgs: Msg[]; bn: { type: number; id: number; num: number }[] }> => {
    switch (p.kind) {
      case "item":
        return { msgs: [change(o, ITEM, p.id, p.n)], bn: [{ type: 2, id: p.id, num: p.n }] };
      case "clothes":
        return { msgs: [change(o, CLOTHES, p.id, 1)], bn: [{ type: 0, id: p.id, num: 1 }] };
      case "card":
        return { msgs: [change(o, CARD, p.id, 1)], bn: [{ type: 8, id: p.id, num: 1 }] };
      case "pet":
        return { msgs: await deps.givePet(o, p.race, 1), bn: [] };
      case "money":
        o.score = (o.score ?? 0) + p.n;
        return { msgs: [["onScoreUpdated", { score: o.score }]], bn: [{ type: 100, id: 0, num: p.n }] };
      case "first": {
        const r = rec(o);
        const i = firstNow(r);
        const out = await give(o, AL.firstPrizes[i]);
        r.first = Math.min(i + 1, AL.firstPrizes.length - 1);
        return out;
      }
      default:
        return { msgs: [], bn: [] };
    }
  };
  const draw = <T>(choices: [T, number][]): T => {
    const total = choices.reduce((a, [, w]) => a + w, 0);
    let x = rng() * total;
    for (const [c, w] of choices) {
      if ((x -= w) < 0) return c;
    }
    return choices[choices.length - 1][0];
  };

  const H = (cmd: string, f: (ctx: XtContext) => Promise<void>) => {
    world.xt(`${LEAGUE}.${cmd}`, f);
    // A client without LaterAlliance's ExtMap number sends it as StartupExtension (ExtMap 0).
    world.xt(`StartupExtension.${cmd}`, f);
  };

  H("LE_13", async (ctx) => {
    const o = await deps.load(ctx);
    const r = o.alliance;
    ctx.reply(stateOf(o), "LE_13");
  });
  H("LE_1", async (ctx) => {
    const o = await deps.load(ctx);
    const c = Number(ctx.params.c) | 0;
    if (joined(o) || c < 0 || c >= AL.camps) return ctx.reply({ r: 0 }, "LE_1");
    const r = rec(o);
    r.camp = c;
    r.joined = deps.now();
    r.contribute = 0;
    await deps.save(o);
    await deps.board.update((rows) => {
      if (!rows.some((x) => x.user === o.name)) rows.push({ user: o.name, camp: c, total: 0, days: {}, months: {} });
      return rows;
    });
    ctx.reply({ r: 1 }, "LE_1");
  });
  H("LE_2", async (ctx) => {
    const o = await deps.load(ctx);
    const c = Number(ctx.params.c) | 0;
    const r = rec(o);
    if (!joined(o) || c === r.camp || c < 0 || c >= AL.camps) return ctx.reply({ r: 0 }, "LE_2");
    r.camp = c;
    r.joined = deps.now();
    r.contribute = 0;
    r.occ = [0, 0];
    await deps.save(o);
    await deps.board.update((rows) => {
      const row = rows.find((x) => x.user === o.name);
      if (row) {
        row.camp = c;
        row.total = 0;
        row.days = {};
        row.months = {};
      }
      return rows;
    });
    ctx.reply({ r: 1 }, "LE_2");
  });
  // 加入公会 (Trainer_Joiner, Alchemist_Joiner: after the 公会's test game): {type} -> {suc}.
  H("LE_15", async (ctx) => {
    const o = await deps.load(ctx);
    const t = Number(ctx.params.type) | 0;
    if (!joined(o) || (t !== 0 && t !== 1)) return ctx.reply({ suc: false }, "LE_15");
    const guilds = (rec(o).guilds ??= {});
    guilds[String(t)] ??= { level: 1, exp: 0, power: GUILD_MAX_POWER, powerAt: deps.now() };
    await deps.save(o);
    ctx.reply(stateOf(o), "LE_13");
    ctx.reply({ suc: true }, "LE_15");
  });
  H("LE_0", async (ctx) => {
    const o = await deps.load(ctx);
    const rows = await deps.board.get();
    const cs = [0, 1].map((c) => rows.filter((r) => r.camp === c).reduce((a, r) => a + r.total, 0));
    const day = deps.today();
    const rk = joined(o) ? rankIn(ranking(rows, o.alliance!.camp!, (r) => valueOf(r.days, day, 0)), o.name) : -1;
    ctx.reply({ cs, rk }, "LE_0");
  });
  H("LE_10", async (ctx) => {
    const o = await deps.load(ctx);
    ctx.reply({ jt: o.alliance?.joined ?? deps.now() }, "LE_10");
  });
  H("LE_18", async (ctx) => {
    const o = await deps.load(ctx);
    ctx.reply({ oc: o.alliance?.occ ?? [0, 0] }, "LE_18");
  });

  // 排行榜
  H("LE_9", async (ctx) => {
    const o = await deps.load(ctx);
    const camp = Number(ctx.params.LId) | 0;
    const k = Math.max(0, Math.min(2, Number(ctx.params.TId) | 0));
    const day = deps.today();
    const month = monthOf(day);
    const rows = await deps.board.get();
    const mine = joined(o) && o.alliance!.camp === camp;
    const one = (pick: (r: AllianceRow) => number) => {
      const list = ranking(rows, camp, pick);
      const me = rows.find((r) => r.user === o.name);
      return {
        t: list.slice(0, AL.rankShown).map((r) => ({ dd: r.user, nn: r.user, c: r.c })),
        c: mine && me ? pick(me) : 0,
        rk: mine ? rankIn(list, o.name) : -1,
      };
    };
    const d = one((r) => valueOf(r.days, day, k));
    const m = one((r) => valueOf(r.months, month, k));
    ctx.reply({ t1: d.t, c1: d.c, rk1: d.rk, t2: m.t, c2: m.c, rk2: m.rk }, "LE_9");
  });
  const occRanks = async (o: AllianceOwner) => {
    const rows = await deps.board.get();
    const day = deps.today();
    const yday = dayBefore(day);
    const month = monthOf(day);
    const camp = o.alliance?.camp;
    if (camp === undefined) return { y: [-1, -1], m: [-1, -1] };
    return {
      y: [0, 1].map((t) => rankIn(ranking(rows, camp, (r) => valueOf(r.days, yday, 1 + t)), o.name)),
      m: [0, 1].map((t) => rankIn(ranking(rows, camp, (r) => valueOf(r.months, month, 1 + t)), o.name)),
    };
  };
  H("LE_11", async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const { y, m } = await occRanks(o);
    ctx.reply({ rk0: y, rk1: m, f: r.rankTaken ?? 0 }, "LE_11");
  });
  H("LE_12", async (ctx) => {
    const o = await deps.load(ctx);
    const t = Number(ctx.params.TId) | 0;
    const r = rec(o);
    if (!joined(o) || (t !== 0 && t !== 1) || (r.rankTaken ?? 0) & (1 << t)) return ctx.reply({ r: false, bn: [] }, "LE_12");
    const rank = (await occRanks(o)).y[t];
    const reward = rank > 0 ? AL.rankRewards.find(([to]) => rank <= to) : undefined;
    const msgs: Msg[] = [];
    const bn: { type: number; id: number; num: number }[] = [];
    if (reward) {
      const [, exp, money] = reward;
      const pet = o.pets?.[0];
      if (pet) msgs.push(...gainExp(await deps.tables(), pet, exp).msgs);
      o.score = (o.score ?? 0) + money;
      msgs.push(["onScoreUpdated", { score: o.score }]);
      bn.push({ type: 101, id: 0, num: exp }, { type: 100, id: 0, num: money });
    } else {
      const g = await give(o, item(419));
      msgs.push(...g.msgs);
      bn.push(...g.bn);
    }
    r.rankTaken = (r.rankTaken ?? 0) | (1 << t);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ r: true, bn }, "LE_12");
  });

  // 联盟奖池
  H("LE_3", async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const n = Array.from({ length: 18 }, (_, i) => exchangeCount(r, i + 1));
    ctx.reply({
      lp: 0,
      l1: AL.turn.tries - (r.turnUsed ?? 0),
      l2: AL.layer.tries + (r.layerBought ?? 0) - (r.layerUsed ?? 0),
      cs: r.balls ?? [0, 0, 0, 0, 0],
      n,
    }, "LE_3");
  });
  H("LE_4", async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if (!joined(o)) return ctx.reply({ r: 0 }, "LE_4");
    if ((r.turnUsed ?? 0) >= AL.turn.tries) return ctx.reply({ r: 2 }, "LE_4");
    if (have(o, AL.token) < AL.turn.price) return ctx.reply({ r: 3 }, "LE_4");
    const msgs: Msg[] = [change(o, ITEM, AL.token, -AL.turn.price)];
    r.turnUsed = (r.turnUsed ?? 0) + 1;
    const slots = AL.turnSlots.map((s, i) => [i, s[1]] as [number, number]).filter(([, w]) => w > 0);
    const i = draw(slots);
    const g = await give(o, AL.turnSlots[i][0]!);
    msgs.push(...g.msgs);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ r: 1, i, bn: g.bn, si: i === 0 ? firstNow(r) : 0 }, "LE_4");
  });
  H("LE_5", async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const l = Number(ctx.params.l) | 0;
    const places = AL.layerSlots[l];
    if (!joined(o) || !places) return ctx.reply({ r: 0 }, "LE_5");
    if ((r.layerUsed ?? 0) >= AL.layer.tries + (r.layerBought ?? 0)) return ctx.reply({ r: 2 }, "LE_5");
    if (have(o, AL.token) < AL.layer.price) return ctx.reply({ r: 3 }, "LE_5");
    const balls = (r.balls ??= [0, 0, 0, 0, 0]);
    if ((balls[l] ?? 0) < AL.layer.need[l]) return ctx.reply({ r: 4 }, "LE_5");
    const msgs: Msg[] = [change(o, ITEM, AL.token, -AL.layer.price)];
    balls[l] -= AL.layer.need[l];
    r.layerUsed = (r.layerUsed ?? 0) + 1;
    const i = draw(places.map((p, k) => [k, p ? 1 : 0] as [number, number]).filter(([, w]) => w > 0));
    const p = places[i]!;
    let gb = false;
    let bn: { type: number; id: number; num: number }[] = [];
    if (p.kind === "balls") {
      balls[l + 1] = (balls[l + 1] ?? 0) + p.n;
      gb = true;
    } else {
      const g = await give(o, p);
      msgs.push(...g.msgs);
      bn = g.bn;
    }
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ r: 1, gb, bn, i }, "LE_5");
  });
  H("LE_6", async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const l = Number(ctx.params.i) | 0;
    if (!joined(o) || l < 1 || l > 4) return ctx.reply({ r: 0, n: 0 }, "LE_6");
    const balls = (r.balls ??= [0, 0, 0, 0, 0]);
    const n = Math.max(0, AL.layer.need[l] - (balls[l] ?? 0));
    if (n === 0) return ctx.reply({ r: 0, n: 0 }, "LE_6");
    if (!payXingbi(ctx, o, n * AL.layer.ballPrice[l])) return ctx.reply({ r: 101, n: 0 }, "LE_6");
    balls[l] = (balls[l] ?? 0) + n;
    await deps.save(o);
    ctx.reply({ r: 1, n }, "LE_6");
  });
  H("LE_7", async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if (!joined(o)) return ctx.reply({ r: 0 }, "LE_7");
    if (!payXingbi(ctx, o, AL.layer.buy.price)) return ctx.reply({ r: 101 }, "LE_7");
    r.layerBought = (r.layerBought ?? 0) + AL.layer.buy.tries;
    await deps.save(o);
    ctx.reply({ r: 1 }, "LE_7");
  });
  H("LE_8", async (ctx) => {
    const o = await deps.load(ctx);
    const id = (Number(ctx.params.i) | 0) + 1;
    const x = AL.exchanges[id];
    if (!x) return ctx.reply({ r: 0, bn: [] }, "LE_8");
    if (!joined(o)) return ctx.reply({ r: -1, bn: [] }, "LE_8");
    const r = rec(o);
    if (x.limit !== 0 && exchangeCount(r, id) >= x.max) return ctx.reply({ r: -4, bn: [] }, "LE_8");
    if (x.give.kind === "later") return ctx.reply({ r: 900, bn: [] }, "LE_8");
    if (x.price.some(([mid, n]) => have(o, mid) < n)) return ctx.reply({ r: -2, bn: [] }, "LE_8");
    const msgs: Msg[] = x.price.map(([mid, n]) => change(o, ITEM, mid, -n));
    const g = await give(o, x.give);
    msgs.push(...g.msgs);
    const week = weekOf(deps.today());
    const count = exchangeCount(r, id);
    (r.ex ??= {})[String(id)] = [count + 1, week];
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ r: 1, bn: g.bn }, "LE_8");
  });
}
