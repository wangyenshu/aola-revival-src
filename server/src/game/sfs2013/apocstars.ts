// 天启神界's 天启七星 (天启七星 room, apocsevenstar: its seven stars' button, July to September 2014) for the 2013
// server: each star (贪狼, 巨门, 禄存, 文曲, 廉贞, 武曲, 瑶光) a 亚比 raised in its 星阵, on its panels (activityres/
// activity140704/greedwolfstar … activity140926/sevenstar6, every file of theirs the CDN still serves) and
// HolidayExtension, the commands prefixed with the star's key (140704Wolf, 140711TX, 140718TJ, 140808WQ,
// LZ140822, 140912WQ, 140930YG):
//
//   <key>_panel {}      -> {suc, p, e, o, i, b}   the star's 亚比 (PetDetailedInfo), its 战斗力, o 0 while it is
//        in the 星阵 (1 taken to the 亚比仓库), i the 星图's next node, b the 境界 broken (the last four stars)
//   <key>_up1 {i}       -> {r, p}   能量强化 with the 星之力: i 0 its level (+10), 1 its 天赋 (one grade), 2 its
//        学习力 (+102); the 星之力 each takes by where it is (the panel's LEVEL_NEED, GENIUS_NEED, STUDY_NEED)
//   <key>_up2 {i}       -> {r, p}   the same for as many 星币 (星币强化: ITEM_SINGLE_PRICE 1)
//   <key>_buy {}        -> {r, bn}   星币战胜: the next node for its 星币 (STAR_CHALLENGE_PRICE)
//   startFight(99, {handler: <key>}): the next node's fight; won, the node is passed
//   <key>_take {}       -> {suc}   领取: the 亚比 into the 亚比仓库 (the first three stars: the 5th node passed;
//        the others: the first 境界 broken)
//   <key>_put {}        -> {suc}   the 亚比 back into the 星阵, from the 亚比仓库 only
//   <key>_gp {}         -> {cd}    能量收集: the seconds before the next game
//   <key>_gs {}         -> {suc}   a game begun (none while the wait lasts)
//   <key>_ge {t}        -> {suc, bn}   a game's 星之力 (the first three: t, at most 10); the others' t is
//        [魂晶, 星之力], at most [3, 15]
//   <key>_buyCD {num}   -> {res, num}   the wait ended for 1 星币 a minute
//   <key>_breach {}     -> {r}   (the last four) 境界突破: the stage's nodes passed and its 魂晶 (2, 5, 10, 20)
//        used; the first brings the 亚比, the others its 技能石
//   <key>_fullB {}      -> {r}   the 魂晶 the stage lacks for 星币 (3 each; the panel buys them with
//        MaterialClient instead)
//
// The nodes' fights (CHALLENGE_TYPE): 0 the star's 灵 with the star's own gift (TYPE_0_NEED_DAMAGE: the
// panel's number), 1 the star's 灵 against the player and the star's 亚比 beside him ("与你培养的巨门组队",
// a team's battle, teambattle.ts), 2 the star's 亚比 alone against its two 魂 in turn ("使用巨门，轮番挑战
// 巨门之魂"). The 2014 server is lost. RECONSTRUCTED: the star's 亚比 from Lv1 with 天赋 一无是处; the level
// +10, the 天赋 one grade and the 学习力 +102 (to its two highest 基础数值) a 强化, as the panels' tables
// step; the foes' levels by node; the gifts as the panels say them (贪狼: 只有伤害超过X的普通攻击才能造成伤害;
// 巨门: X%概率免疫特殊攻击; 禄存: 每回合结束X%提升速度和闪避1级; 廉贞: X%概率将伤害反弹; 武曲: 每回合X%概率
// 回复一半体力; 瑶光: 每4回合附加不良状态, on the player's 亚比 only; 文曲 none); the wait after a game (5
// minutes); the 战斗力 (the six numbers added). Not kept: that the 亚比 beside the player must not fall.

import { addHandlerFight, addTeamFight, fighter, type Battle, type Live, type Msg } from "./battle.ts";
import { detailOf, learntFor, makePet, speciesOf, statsOf, type PetOwner, type PetRecord, type PetTables } from "./pets.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";

export interface ApocStar {
  /** The commands' prefix and the fight's handler. */
  key: string;
  name: string;
  small: number;
  big: number;
  /** Its 星之力. */
  item: number;
  /** Its 魂晶 (the last four). */
  breakItem?: number;
  /** Its 技能石 (2 of the first three, 3 of the others). */
  stones: number[];
  /** The node fights' kinds (CHALLENGE_TYPE). */
  types: number[];
  /** 星币战胜 (STAR_CHALLENGE_PRICE). */
  prices: number[];
  /** The panel's number of a 灵's gift at each node (TYPE_0_NEED_DAMAGE). */
  pct: number[];
  /** The 灵's gift: what it has the whole battle. */
  gift: "under" | "dodge" | "speed" | "none" | "reflect" | "regen" | "status";
}

const A_TYPES = [0, 2, 0, 1, 2, 0, 1, 0, 2, 1];
const A_PRICES = [5, 10, 15, 20, 20, 25, 25, 30, 35, 40];
const A_PCT = [10, 0, 15, 0, 0, 20, 0, 25, 0, 0];
const B_TYPES = [0, 2, 0, 0, 2, 0, 2, 1, 2, 0, 2, 0, 1];
const B_PRICES = [2, 3, 5, 8, 10, 12, 15, 18, 20, 22, 25, 30, 35];
const B_PCT = [10, 0, 15, 0, 0, 20, 0, 25, 0, 0, 0, 0, 0];

export const APOC_STARS: ApocStar[] = [
  { key: "140704Wolf", name: "贪狼", small: 2155, big: 2156, item: 1400, stones: [1401, 1402], types: A_TYPES, prices: A_PRICES, pct: A_PCT, gift: "under" },
  { key: "140711TX", name: "巨门", small: 2172, big: 2173, item: 1412, stones: [1413, 1414], types: A_TYPES, prices: A_PRICES, pct: A_PCT, gift: "dodge" },
  { key: "140718TJ", name: "禄存", small: 2183, big: 2184, item: 1421, stones: [1422, 1423], types: A_TYPES, prices: A_PRICES, pct: A_PCT, gift: "speed" },
  { key: "140808WQ", name: "文曲", small: 2212, big: 2213, item: 1521, breakItem: 1522, stones: [1523, 1524, 1525], types: B_TYPES, prices: B_PRICES, pct: B_PCT, gift: "none" },
  { key: "LZ140822", name: "廉贞", small: 2235, big: 2236, item: 1553, breakItem: 1554, stones: [1555, 1556, 1557], types: B_TYPES, prices: B_PRICES, pct: B_PCT, gift: "reflect" },
  { key: "140912WQ", name: "武曲", small: 2261, big: 2262, item: 1624, breakItem: 1607, stones: [1604, 1605, 1606], types: B_TYPES, prices: B_PRICES, pct: B_PCT, gift: "regen" },
  { key: "140930YG", name: "瑶光", small: 2277, big: 2278, item: 1635, breakItem: 1636, stones: [1637, 1638, 1639], types: B_TYPES, prices: B_PRICES, pct: B_PCT, gift: "status" },
];

/** The panels' tables (SS_Config): the 星之力 a 强化 takes, by zone. */
export const APOC = {
  levelZone: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100],
  levelNeed: [5, 5, 6, 6, 6, 7, 7, 8, 8, 10],
  geniusNeed: [5, 5, 6, 6],
  studyZone: [100, 200, 300, 400, 510],
  studyNeed: [5, 5, 6, 6, 8],
  /** The first three stars: the 亚比 taken from the 5th node passed; 技能石 at the 7th and the 10th. */
  canGet: 5,
  bonusNodes: [7, 10],
  /** The last four: the 境界 end at these nodes, each broken with this many 魂晶. */
  breakNodes: [4, 8, 12, 13],
  breakNeed: [2, 5, 10, 20],
  breakPrice: 3,
  /** A game's most (the first three; the others' [魂晶, 星之力]). */
  gameMax: 10,
  gameMaxB: [3, 15],
  /** RECONSTRUCTED: the wait after a game. */
  waitMs: 5 * 60_000,
  /** RECONSTRUCTED: the level gained a 强化, the 学习力. */
  levelStep: 10,
  studyStep: 102,
  /** RECONSTRUCTED: the foes' levels by node (10 and 13 nodes). */
  foeLevelsA: [15, 20, 25, 30, 40, 50, 60, 70, 80, 90],
  foeLevelsB: [15, 20, 25, 30, 40, 45, 50, 60, 65, 70, 80, 90, 100],
  /**
   * The 天赋 grades (GeniusHelper of 2013: 一无是处, 十分常见, 百里挑一, 千载难逢, 万众瞩目): a grade's 个体值,
   * their stars adding up to it (≤10 one star … >50 five; 10–14 stars 十分常见, 15–19, 20–24, 25–29).
   */
  grades: [
    [5, 5, 5, 5, 5, 5],
    [15, 15, 15, 15, 15, 15],
    [25, 25, 25, 25, 25, 25],
    [40, 40, 40, 40, 40, 40],
    [55, 55, 55, 55, 40, 40],
  ],
};

export interface ApocStarRec {
  /** The 亚比 in the 星阵; absent once taken. */
  pet?: PetRecord;
  /** Its id (in the 亚比仓库 or the bag once taken). */
  petId?: number;
  node?: number;
  /** 境界 broken (the last four). */
  b?: number;
  /** When the next game may begin (ms), and a game begun. */
  waitTo?: number;
  game?: boolean;
}

export interface ApocStarsOwner extends PetOwner {
  items?: Record<string, Record<string, number>>;
  xingbi?: number;
  apocStars?: Record<string, ApocStarRec>;
}

export interface ApocStarsDeps {
  load(ctx: XtContext): Promise<ApocStarsOwner>;
  save(o: PetOwner): Promise<void>;
  today(): string;
  tables(): Promise<PetTables>;
  now(): number;
}

/** 天启七星's items (the January 2013 tables lack them; the client's rows: LaterItems): [price, buyback, 星币, most, vip, name]. */
export const APOC_ITEM_ROWS: Record<string, [number, number, number, number, number, string]> = {
  "1400": [0, 0, 1, 999, 0, "贪狼星之力"],
  "1401": [0, 0, 40, 999, 0, "破釜沉舟"],
  "1402": [0, 0, 40, 999, 0, "启•天枢"],
  "1412": [0, 0, 1, 999, 0, "巨门星之力"],
  "1413": [0, 0, 40, 999, 0, "万物皆空"],
  "1414": [0, 0, 40, 999, 0, "启•天璇"],
  "1421": [0, 0, 1, 999, 0, "禄存星之力"],
  "1422": [0, 0, 40, 999, 0, "风驰电掣"],
  "1423": [0, 0, 40, 999, 0, "启·天玑"],
  "1521": [0, 0, 1, 999, 0, "文曲星之力"],
  "1522": [0, 0, 3, 999, 0, "潜能魂晶"],
  "1523": [0, 0, 30, 999, 0, "北斗之法"],
  "1524": [0, 0, 40, 999, 0, "启·天权"],
  "1525": [0, 0, 40, 999, 0, "暗度陈仓"],
  "1553": [0, 0, 1, 999, 0, "廉贞星之力"],
  "1554": [0, 0, 3, 999, 0, "特防魂晶"],
  "1555": [0, 0, 30, 999, 0, "北斗之芒"],
  "1556": [0, 0, 40, 999, 0, "启·玉衡"],
  "1557": [0, 0, 40, 999, 0, "厚积薄发"],
  "1604": [0, 0, 0, 999, 0, "北斗之雷"],
  "1605": [0, 0, 0, 999, 0, "捕风捉影"],
  "1606": [0, 0, 0, 999, 0, "启·开阳"],
  "1607": [0, 0, 3, 999, 0, "体力魂晶"],
  "1624": [0, 0, 0, 999, 0, "武曲星之力"],
  "1635": [0, 0, 1, 999, 0, "瑶光星之力"],
  "1636": [0, 0, 3, 999, 0, "神机魂晶"],
  "1637": [0, 0, 30, 999, 0, "北斗之皇"],
  "1638": [0, 0, 40, 999, 0, "一骑当千"],
  "1639": [0, 0, 40, 999, 0, "启·无极"],
};

/** The 技能石 (the later PetStoneData's SkillStone: the 亚比, its skill, the level it needs). */
export const APOC_SKILL_STONES: Record<number, [number, number, number]> = {
  1401: [2156, 19152, 60], 1402: [2156, 19153, 60],
  1413: [2173, 6262, 60], 1414: [2173, 6263, 60],
  1422: [2184, 12302, 60], 1423: [2184, 12303, 60],
  1523: [2213, 14384, 60], 1524: [2213, 17332, 60], 1525: [2213, 17331, 60],
  1555: [2236, 14385, 60], 1556: [2236, 21082, 60], 1557: [2236, 21081, 60],
  1604: [2262, 14390, 60], 1605: [2262, 13320, 60], 1606: [2262, 13321, 60],
  1637: [2278, 14393, 60], 1638: [2278, 16373, 60], 1639: [2278, 16374, 60],
};

const isB = (s: ApocStar) => s.breakItem !== undefined;
const nodesOf = (s: ApocStar) => s.types.length;

/** The zone a number falls in (the later NumsZone_Helper.getZone: the first bound it does not pass). */
export function zoneOf(v: number, zones: number[]): number {
  const i = zones.findIndex((z) => v <= z);
  return i < 0 ? zones.length - 1 : i;
}

/** The 天赋 grade of 个体值 (GeniusHelper.getGeniusFrameIndex − 1: 0 一无是处 … 5 王者无敌). */
export function gradeOf(iv: number[]): number {
  const stars = iv.reduce((a, v) => a + (v <= 10 ? 1 : v <= 20 ? 2 : v <= 30 ? 3 : v <= 50 ? 4 : 5), 0);
  return stars <= 9 ? 0 : stars <= 14 ? 1 : stars <= 19 ? 2 : stars <= 24 ? 3 : stars <= 29 ? 4 : 5;
}

/** RECONSTRUCTED 战斗力: the six numbers added (the client's LaterPetBattleEff counts the same). */
export function battlePower(p: PetRecord, t: PetTables): number {
  return statsOf(p, t).reduce((a, b) => a + b, 0);
}

/** The 星之力 the 强化 of kind i takes now; 0 when it is full. */
export function needFor(p: PetRecord, i: number): number {
  if (i === 0) return p.level >= 100 ? 0 : APOC.levelNeed[zoneOf(p.level, APOC.levelZone)];
  if (i === 1) {
    const g = gradeOf(p.iv ?? []);
    return g >= 4 ? 0 : APOC.geniusNeed[g];
  }
  const all = (p.ev ?? []).reduce((a, b) => a + b, 0);
  return all >= 510 ? 0 : APOC.studyNeed[zoneOf(all, APOC.studyZone)];
}

/** A 强化 of kind i on the star's 亚比 (its race grows up at 40, as the 图鉴's line). */
export function strengthen(s: ApocStar, p: PetRecord, i: number, t: PetTables, today: string): void {
  if (i === 0) {
    const level = Math.min(100, p.level + APOC.levelStep);
    const race = level >= 40 ? s.big : s.small;
    const fresh = makePet(t, race, level, today, p.id, p.character);
    p.race = race;
    p.level = level;
    p.exp = 0;
    p.skills = fresh.skills;
    p.learned = learntFor(t, race, level, fresh.skills);
  } else if (i === 1) {
    const g = gradeOf(p.iv ?? []);
    if (g < 4) p.iv = APOC.grades[g + 1].slice();
  } else {
    // 学习力 to its two highest 基础数值 (the later IPMOperationData.getRecommendAbility: RECONSTRUCTED).
    // Half of the 102 to each (51: five 强化 bring both to 255), the rest where there is room.
    const ev = (p.ev ?? [0, 0, 0, 0, 0, 0]).slice();
    let left = Math.min(APOC.studyStep, 510 - ev.reduce((a, b) => a + b, 0));
    for (const k of bestStats(t, p.race)) {
      const add = Math.min(255 - ev[k], Math.ceil(APOC.studyStep / 2), left);
      ev[k] += add;
      left -= add;
    }
    for (let k = 0; k < 6 && left > 0; k++) {
      const add = Math.min(255 - ev[k], left);
      ev[k] += add;
      left -= add;
    }
    p.ev = ev;
  }
  p.hp = statsOf(p, t)[0];
}

/** Its two highest 基础数值 (0 体力 … 5 速度). */
export function bestStats(t: PetTables, race: number): number[] {
  const base = speciesOf(t, race)?.s ?? [1, 1, 1, 1, 1, 1];
  return [0, 1, 2, 3, 4, 5].sort((a, b) => base[b] - base[a] || a - b).slice(0, 2);
}

/** The 灵's gift as the battle keeps it (on the 灵, and 瑶光's on the player's 亚比). */
function giftOf(s: ApocStar, x: number, b: Battle): void {
  const lasting = (l: Partial<Live>): Live => ({ who: "self", turns: 999, left: 999, trait: true, kind: "dodge", ...l }) as Live;
  const w = b.wild.timed;
  switch (s.gift) {
    case "under":
      // "只有伤害超过X的普通攻击才能造成伤害": 特殊攻击 none, 普通攻击 of X or less none.
      w.push(lasting({ kind: "dodge", spec: 100 }), lasting({ kind: "under", n: x }));
      break;
    case "dodge":
      if (x > 0) w.push(lasting({ kind: "dodge", spec: x }));
      break;
    case "speed":
      if (x > 0) w.push(lasting({ kind: "stagesEachTurn", stats: ["spd"], delta: 1, chance: x }), lasting({ kind: "stagesEachTurn", stats: ["eva"], delta: 1, chance: x }));
      break;
    case "reflect":
      if (x > 0) w.push(lasting({ kind: "reflect", phys: 1, spec: 1, chance: x }));
      break;
    case "regen":
      if (x > 0) w.push(lasting({ kind: "regen", f: 0.5, chance: x }));
      break;
    case "status":
      b.boss = { ...(b.boss ?? {}), statusEvery: { every: 4, statuses: ["麻痹", "冰冻", "睡眠", "烧伤", "中毒"] } };
      break;
  }
}

export function installApocStars(world: World, deps: ApocStarsDeps): void {
  const rec = (o: ApocStarsOwner, s: ApocStar) => ((o.apocStars ??= {})[s.key] ??= { node: 0 });
  const bag = (o: ApocStarsOwner) => ((o.items ??= {})["2"] ??= {});
  const has = (o: ApocStarsOwner, id: number) => bag(o)[String(id)] ?? 0;
  const take = (o: ApocStarsOwner, id: number, n: number): Msg[] => {
    bag(o)[String(id)] = has(o, id) - n;
    return [["onAmountUpdated", { amount: `2_${id}_0_${-n}` }]];
  };
  const give = (o: ApocStarsOwner, id: number, n: number): Msg[] => {
    const got = Math.max(0, Math.min(n, 9999 - has(o, id)));
    if (!got) return [];
    bag(o)[String(id)] = has(o, id) + got;
    return [["onAmountUpdated", { amount: `2_${id}_0_${got}` }]];
  };
  const pay = (o: ApocStarsOwner, n: number): boolean => {
    if ((o.xingbi ?? 0) < n) return false;
    o.xingbi = (o.xingbi ?? 0) - n;
    return true;
  };
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [c, b] of msgs) ctx.reply(b, c);
  };
  /** The star's 亚比 where it is: the 星阵, the bag or the 亚比仓库. */
  const petOf = (o: ApocStarsOwner, r: ApocStarRec) => r.pet ?? [...(o.pets ?? []), ...(o.storage ?? [])].find((p) => p.id === r.petId);
  /** The 星阵's 亚比, made the first time (Lv1, 天赋 一无是处). */
  const born = async (o: ApocStarsOwner, s: ApocStar, r: ApocStarRec): Promise<PetRecord | undefined> => {
    if (r.pet || r.petId !== undefined) return petOf(o, r);
    const t = await deps.tables();
    if (!speciesOf(t, s.small)) return undefined;
    const id = (o.nextPetId = (o.nextPetId ?? 0) + 1);
    const p = makePet(t, s.small, 1, deps.today(), id);
    p.iv = APOC.grades[0].slice();
    p.hp = statsOf(p, t)[0];
    r.pet = p;
    r.petId = id;
    return p;
  };
  /** The next node may be fought or bought: not past the 星图, nor (the last four) past the 境界 not broken. */
  const nodeOpen = (s: ApocStar, r: ApocStarRec) => {
    const n = r.node ?? 0;
    if (n >= nodesOf(s)) return false;
    if (!isB(s)) return true;
    const b = r.b ?? 0;
    return b < APOC.breakNodes.length && n < APOC.breakNodes[b];
  };
  /** A node passed: the next; the first three's 技能石 at the 7th and the 10th. */
  const pass = (o: ApocStarsOwner, s: ApocStar, r: ApocStarRec): { msgs: Msg[]; bn: { type: number; id: number; num: number }[] } => {
    r.node = (r.node ?? 0) + 1;
    const at = isB(s) ? -1 : APOC.bonusNodes.indexOf(r.node);
    if (at < 0) return { msgs: [], bn: [] };
    const stone = s.stones[at];
    return { msgs: give(o, stone, 1), bn: [{ type: 2, id: stone, num: 1 }] };
  };

  for (const s of APOC_STARS) {
    const k = s.key;
    world.xt(`${H}.${k}_panel`, async (ctx) => {
      const o = await deps.load(ctx);
      const r = rec(o, s);
      const p = await born(o, s, r);
      if (!p) return ctx.reply({ suc: false }, `${k}_panel`);
      await deps.save(o);
      const t = await deps.tables();
      ctx.reply({ suc: true, p: detailOf(p, o, t), e: battlePower(p, t), o: r.pet ? 0 : 1, i: r.node ?? 0, b: r.b ?? 0 }, `${k}_panel`);
    });
    for (const star of [false, true]) {
      const cmd = star ? `${k}_up2` : `${k}_up1`;
      world.xt(`${H}.${cmd}`, async (ctx) => {
        const o = await deps.load(ctx);
        const r = rec(o, s);
        const i = Number(ctx.params.i) | 0;
        const p = r.pet;
        const need = p && i >= 0 && i <= 2 ? needFor(p, i) : 0;
        if (!p || !need) return ctx.reply({ r: 0 }, cmd);
        let msgs: Msg[] = [];
        if (star) {
          if (!pay(o, need)) return ctx.reply({ r: 101 }, cmd);
          msgs.push(["onXingBiUpdate", { xingbi: o.xingbi }]);
        } else {
          if (has(o, s.item) < need) return ctx.reply({ r: 0 }, cmd);
          msgs = take(o, s.item, need);
        }
        const t = await deps.tables();
        strengthen(s, p, i, t, deps.today());
        await deps.save(o);
        send(ctx, msgs);
        ctx.reply({ r: 1, p: detailOf(p, o, t) }, cmd);
      });
    }
    world.xt(`${H}.${k}_buy`, async (ctx) => {
      const o = await deps.load(ctx);
      const r = rec(o, s);
      if (!r.pet || !nodeOpen(s, r)) return ctx.reply({ r: 0 }, `${k}_buy`);
      if (!pay(o, s.prices[r.node ?? 0])) return ctx.reply({ r: 101 }, `${k}_buy`);
      const won = pass(o, s, r);
      await deps.save(o);
      ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
      send(ctx, won.msgs);
      ctx.reply({ r: 1, bn: won.bn }, `${k}_buy`);
    });
    world.xt(`${H}.${k}_take`, async (ctx) => {
      const o = await deps.load(ctx);
      const r = rec(o, s);
      const may = isB(s) ? (r.b ?? 0) >= 1 : (r.node ?? 0) >= APOC.canGet;
      if (!r.pet || !may) return ctx.reply({ suc: false }, `${k}_take`);
      (o.storage ??= []).push(r.pet);
      r.petId = r.pet.id;
      delete r.pet;
      await deps.save(o);
      ctx.reply({ suc: true }, `${k}_take`);
    });
    world.xt(`${H}.${k}_put`, async (ctx) => {
      const o = await deps.load(ctx);
      const r = rec(o, s);
      const at = (o.storage ?? []).findIndex((p) => p.id === r.petId);
      if (r.pet || at < 0) return ctx.reply({ suc: false }, `${k}_put`);
      r.pet = o.storage!.splice(at, 1)[0];
      if (o.showPet === r.pet.id) o.showPet = 0;
      await deps.save(o);
      ctx.reply({ suc: true }, `${k}_put`);
    });
    const waitLeft = (r: ApocStarRec) => Math.max(0, Math.ceil(((r.waitTo ?? 0) - deps.now()) / 1000));
    world.xt(`${H}.${k}_gp`, async (ctx) => {
      ctx.reply({ cd: waitLeft(rec(await deps.load(ctx), s)) }, `${k}_gp`);
    });
    world.xt(`${H}.${k}_gs`, async (ctx) => {
      const o = await deps.load(ctx);
      const r = rec(o, s);
      if (waitLeft(r) > 0) return ctx.reply({ suc: false }, `${k}_gs`);
      r.game = true;
      await deps.save(o);
      ctx.reply({ suc: true }, `${k}_gs`);
    });
    world.xt(`${H}.${k}_ge`, async (ctx) => {
      const o = await deps.load(ctx);
      const r = rec(o, s);
      if (!r.game) return ctx.reply({ suc: false, bn: [] }, `${k}_ge`);
      r.game = false;
      r.waitTo = deps.now() + APOC.waitMs;
      const got: [number, number][] = [];
      const t = ctx.params.t;
      if (isB(s)) {
        const a = Array.isArray(t) ? t : [];
        got.push([s.breakItem!, Math.max(0, Math.min(APOC.gameMaxB[0], Number(a[0]) | 0))], [s.item, Math.max(0, Math.min(APOC.gameMaxB[1], Number(a[1]) | 0))]);
      } else {
        got.push([s.item, Math.max(0, Math.min(APOC.gameMax, Number(t) | 0))]);
      }
      const msgs: Msg[] = [];
      const bn: { type: number; id: number; num: number }[] = [];
      for (const [id, n] of got) {
        if (n <= 0) continue;
        msgs.push(...give(o, id, n));
        bn.push({ type: 2, id, num: n });
      }
      await deps.save(o);
      send(ctx, msgs);
      ctx.reply({ suc: true, bn }, `${k}_ge`);
    });
    world.xt(`${H}.${k}_buyCD`, async (ctx) => {
      const o = await deps.load(ctx);
      const r = rec(o, s);
      const price = Math.ceil(waitLeft(r) / 60);
      if (price <= 0) return ctx.reply({ res: 1, num: 0 }, `${k}_buyCD`);
      if (!pay(o, price)) return ctx.reply({ res: 101, num: price }, `${k}_buyCD`);
      r.waitTo = 0;
      await deps.save(o);
      ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
      ctx.reply({ res: 1, num: price }, `${k}_buyCD`);
    });
    if (isB(s)) {
      const stageDone = (r: ApocStarRec) => (r.b ?? 0) < APOC.breakNodes.length && (r.node ?? 0) >= APOC.breakNodes[r.b ?? 0];
      world.xt(`${H}.${k}_breach`, async (ctx) => {
        const o = await deps.load(ctx);
        const r = rec(o, s);
        if (!stageDone(r)) return ctx.reply({ r: 0 }, `${k}_breach`);
        const need = APOC.breakNeed[r.b ?? 0];
        if (has(o, s.breakItem!) < need) return ctx.reply({ r: 0 }, `${k}_breach`);
        const msgs = take(o, s.breakItem!, need);
        r.b = (r.b ?? 0) + 1;
        // The first 境界 brings the 亚比 (领取), the others its 技能石.
        if (r.b >= 2) msgs.push(...give(o, s.stones[r.b - 2], 1));
        await deps.save(o);
        send(ctx, msgs);
        ctx.reply({ r: 1 }, `${k}_breach`);
      });
      world.xt(`${H}.${k}_fullB`, async (ctx) => {
        const o = await deps.load(ctx);
        const r = rec(o, s);
        const lack = stageDone(r) ? Math.max(0, APOC.breakNeed[r.b ?? 0] - has(o, s.breakItem!)) : 0;
        if (!lack) return ctx.reply({ r: 0 }, `${k}_fullB`);
        if (!pay(o, lack * APOC.breakPrice)) return ctx.reply({ r: 101 }, `${k}_fullB`);
        const msgs = give(o, s.breakItem!, lack);
        await deps.save(o);
        ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
        send(ctx, msgs);
        ctx.reply({ r: 1 }, `${k}_fullB`);
      });
    }

    // The node's fight. A win passes it (its 技能石 with it); the panel asks again after its film.
    const levelAt = (n: number) => (isB(s) ? APOC.foeLevelsB : APOC.foeLevelsA)[Math.min(n, nodesOf(s) - 1)];
    const onWin = (owner: PetOwner): Msg[] => {
      const o = owner as ApocStarsOwner;
      const r = rec(o, s);
      if (!nodeOpen(s, r)) return [];
      return pass(o, s, r).msgs;
    };
    addHandlerFight(world, k, async (_ctx, owner, t) => {
      const o = owner as ApocStarsOwner;
      const r = rec(o, s);
      if (!r.pet) return `要将${s.name}放回星阵，才能继续挑战星图哦！`;
      if (!nodeOpen(s, r)) return "这个挑战现在还不能进行哦！";
      const n = r.node ?? 0;
      const level = levelAt(n);
      const type = s.types[n];
      if (type === 2) {
        // "使用X，轮番挑战X之魂": the star's 亚比 alone (a copy, healed), its two 魂 in turn.
        const mine = structuredClone(r.pet);
        mine.hp = statsOf(mine, t)[0];
        for (const sk of mine.skills) sk.pp = sk.max;
        return {
          race: s.big,
          level,
          team: [{ race: s.big, level }],
          onWin,
          adjust: (b: Battle) => {
            b.mine = fighter(0, mine, o.id, t);
            b.solo = true;
            b.keep = mine.id;
            b.keepText = `${s.name}被击败了，挑战失败！`;
            b.noAward = true;
          },
        };
      }
      const x = s.pct[n] ?? 0;
      return { race: s.big, level, onWin, adjust: (b: Battle) => giftOf(s, x, b) };
    });
    // "与你培养的X组队": the star's 亚比 beside a player who comes alone (a team's battle).
    addTeamFight(world, `handler:${k}`, async (_ctx, owner) => {
      const o = owner as ApocStarsOwner;
      const r = rec(o, s);
      if (!r.pet || !nodeOpen(s, r) || s.types[r.node ?? 0] !== 1) return null;
      const p = r.pet;
      return {
        foes: [{ race: s.big, level: levelAt(r.node ?? 0) }],
        asked: s.big,
        onWin,
        partners: () => [{ name: s.name, pets: [{ race: p.race, level: p.level, iv: p.iv, ev: p.ev, character: p.character }] }],
      };
    });
  }
}
