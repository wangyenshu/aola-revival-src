// 黑翼社's 轰鸣道馆 (xielunyan2) of November 2013 for the 2013 server: 雷霆挑战, 万钧挑战, 莫奈向前冲 and
// 莫奈的强者之路, on their panels (activityres/activity131128, every file of theirs the CDN still serves)
// and HolidayExtension.
//
// 雷霆挑战 (activity131128/leiting, the room's btnleiting): "战胜雷霆获得雷霆亚比蛋！战胜图腾，封印雷霆
// 绝技！带上祝福，挑战更轻松哦！":
//   131129LTC_1 {}         -> {seal, win, buy, tbuff}   the 图腾 sealed (bit 0 猎神图腾, 1 雷劫图腾), 雷霆
//        beaten, its egg bought, 轰鸣之力 had
//   131129LTC_2 {num}      -> {res, bn}   鸣之封印 (924) for 1 星币 each (万钧挑战's panel asks it too)
//   131129LTC_3 {}         -> {res, bn}   "星币力量可以帮你直接战胜雷霆哦！": 雷霆亚比蛋 (1829) for 200 星币, once
//   131129LTC_4 {index}    -> {res}   "星币力量可以帮你直接封印猎神图腾哦！你要使用50星币封印它吗？"
//   startFight(99, {handler: "131129LTC_f", buff}): 雷霆; a 图腾 sealed takes its 绝技 away (猎神图腾:
//        猎神之镰, 雷劫图腾: 雷劫界离); a win brings its egg
//   startFight(99, {handler: "131129LTC_fs", buff, index}): the 图腾; won, it is sealed
//   startFight(99, {handler: "131129LTC_ft"}): "组队战胜雷霆和万钧！" a team of two or three (its leader
//        asks) against both; each player won gets 轰鸣之力 ("获得后，无场次限制！")
//   The 对战祝福 (buff, bit by bit): 1 万钧之力 ("防御和特防提升200点"), 2 雷霆之力 ("攻击和特攻提升200
//        点"), 8 鸣之封印 each, for that fight ("限 1 场"); 轰鸣之力 ("出战亚比增加全属性1级") the server
//        knows.
// 万钧挑战 (activity131128/wanjun, btnwanjun): "单独战胜万钧即可获得万钧亚比蛋":
//   131129WJC_1 {}         -> {win, buy, tbuff}
//   131129WJC_2 {}         -> {res, bn}   万钧亚比蛋 (1831) for 199 星币, once
//   startFight(99, {handler: "131129WJC_f", buff}): 万钧 with the same 祝福; a win brings its egg
// 莫奈向前冲 (activity131128/monaigo; its game activityres/activity131128/monaigame/monaigo, the later
// GameTable's GAME_MonaiRush 70): "在这里可以获得大量鸣之封印！用鸣之封印，挑战雷霆、万钧更轻松！":
//   131129MNR_1 {}         -> {cd}   the wait (seconds) till the next run ("距下次开战还有 03:00")
//   131129MNR_3 {}         -> {res, num, cd}   the wait ended for 1 星币 a minute ("花费…星币可消除等待
//        时间")
//   131129MNR_2 {score, money} -> {m, i, st}   a run's end: 晶币 (the coins it picked up), 鸣之封印,
//        the end panel's state (1)
// 莫奈的强者之路 (activity131128/molaistrongerroad): "与我们中任何一个的60级分身对战" (雷霆's or 万钧's),
// then 莫奈 made stronger by 试炼 ("通过下面经验、天赋的试炼，让莫奈变得更强吧！") and taken, one a day:
//   131129MNC_1 {}         -> {genius, level, got, win, tasks}   the 天赋 stage (0–4, MSRConfig.
//        Genius_config: 一无是处 … 万众瞩目), the level, 莫奈 taken today, the 分身 beaten, the three 试炼
//        (the panel's frames: 经验 1–7, 经验 from LV10 1–4, 天赋 from LV20 1–3)
//   131129MNC_2 {index, task}   a 试炼 the panel plays itself done (击碎冰块, 快速捡树叶, 消灭鲁多)
//   131129MNC_3 {index}    -> {res, task}   another 试炼 for 1 星币 ("更换任务，需要花费1星币哦！")
//   131129MNC_4 {}         -> {suc}   莫仔 (1827; 莫奈 1828 from LV40) at the level and 天赋 reached
//   startFight(99, {handler: "131129MNC_f"}): the 分身
//   The 试炼: "经验升5级" 1 击碎冰块 (寒冰洞), 2 快速捡树叶, 3–7 列卡捕鸟 400分, 宇宙神射手 200, 大战TT兔
//        300, 星星能量 600, 飞跃巨石阵 2000 (a game of that many points, game.ts hongMingGame); "经验升10级"
//        from LV10: 1 勇士之塔 第5层 (a layer from the 5th on passed, tally btower:0:<layer>), 2 时空隧道 第5层 (a win
//        there), 3 模拟对战 第1层 (a floor won, tally vfight:<floor>), 4 消灭鲁多; "天赋升1级"
//        from LV20: 1 冰拳艾司, 2 星光角斗士, 3 沙麒麟 beaten (守护者, battle.ts bossWins).
//
// The 2013 server is lost. RECONSTRUCTED: the levels (雷霆 and 万钧 Lv100, the 图腾 Lv80 with 雷霆's
// own stats, their base being none), the 图腾's 绝技 as the panel names them (the later data swaps
// them), no tries a day (the panels show none), 莫奈向前冲's wait from a run's end, its 鸣之封印 (one each
// HM.game.pointsPerSeal points, at most HM.game.maxSeals a run) and 晶币 (those picked up, as 斑比向前冲's),
// the 强者之路's first level (LV1 after the 分身), progress kept until 莫奈 is taken. 鲁多's 临时 island is not in this world:
// that 试炼 is not drawn.

import { addHandlerFight, addTeamFight, type Battle, type Msg } from "./battle.ts";
import { NINJA_PAY_CAP, NINJA_PAY_DAY } from "./minigames.ts";
import { MONEY_MAX } from "./money.ts";
import { nameOf, skillOf, speciesOf, statsOf, type PetOwner, type PetRecord, type PetTables } from "./pets.ts";
import { allSkillsAt } from "./pmdata.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";
import { tallyFrom } from "./tally.ts";
import { ALL_STATS, type StatKey } from "./skilltext.ts";
import type { TeamSpec } from "./teambattle.ts";

const H = "HolidayExtension";
const LT = "131129LTC";
const WJ = "131129WJC";
const MNR = "131129MNR";
const MNC = "131129MNC";

export const HM = {
  /** 鸣之封印 and its price; a 祝福's cost; a 祝福's points. */
  seal: 924,
  sealPrice: 1,
  buffCost: 8,
  flat: 200,
  lei: {
    race: 1830, level: 100, egg: 1829, eggPrice: 200, sealPrice: 50,
    /** 猎神图腾 and 雷劫图腾: the 绝技 of 雷霆's each takes away, the one each fights with. */
    totems: [
      { race: 1835, level: 80, skill: 1311 },
      { race: 1836, level: 80, skill: 13297 },
    ],
    /** 横行霸道, the 图腾's other skill. */
    totemSkill: 1201,
  },
  jun: { race: 1832, level: 100, egg: 1831, eggPrice: 199 },
  game: { waitSec: 180, pointsPerSeal: 100, maxSeals: 30 },
  road: {
    clones: [1830, 1832],
    cloneLevel: 60,
    pets: { young: 1827, grown: 1828, at: 40 },
    startLevel: 1,
    maxLevel: 100,
    /** The levels an 经验 试炼 brings ("经验升5级", "经验升10级"), the level each 试炼 opens at. */
    ups: [5, 10],
    opens: [0, 10, 20],
    changePrice: 1,
    /** MSRConfig.Genius_config: the 天赋 of each stage (0 一无是处 … 4 万众瞩目). */
    genius: [
      [10, 10, 10, 10, 10, 10],
      [20, 20, 20, 20, 20, 20],
      [30, 30, 30, 30, 30, 30],
      [40, 40, 40, 40, 40, 40],
      [45, 51, 45, 45, 45, 45],
    ],
    /** The 试炼 drawn for each place (the others are not in this world). */
    tasks: [[1, 2, 3, 4, 5, 6, 7], [1, 2, 3], [1, 2, 3]],
    /** The 试炼 the panel plays itself (place:task), told by 131129MNC_2. */
    played: ["0:1", "0:2", "1:4"],
    /** The games of the first place's 试炼 3–7 and their points. */
    games: { 3: ["gameEatBird", 400], 4: ["gameShootGame", 200], 5: ["gameChocolateRabbit", 300], 6: ["gameZuMa", 600], 7: ["gameFlyStone", 2000] } as Record<number, [string, number]>,
    /** 时空隧道 第5层: a win from this floor on. */
    tunnelFloor: 5,
    /** 勇士之塔 第5层: a layer passed from this one on. */
    warriorLayer: 5,
    /** 模拟对战 第1层: a floor won from this one on. */
    virtualFloor: 1,
    /** The 守护者 of the 天赋 试炼 1–3 (冰拳艾司, 星光角斗士, 沙麒麟). */
    bosses: { 1: 87, 2: 427, 3: 90 } as Record<number, number>,
  },
};

/** The items the January 2013 table lacks (the client's rows are in LaterItems). */
export const HONGMING_ITEM_ROWS: Record<string, [number, number, number, number, number, string]> = {
  "924": [0, 0, 0, 9999, 0, "莫奈向前冲-鸣之封印"],
};

export interface HongMingRec {
  lei?: { seal?: number; win?: boolean; buy?: boolean };
  jun?: { win?: boolean; buy?: boolean };
  /** 轰鸣之力. */
  tbuff?: boolean;
  /** 莫奈向前冲's last run's end (ms). */
  ran?: number;
  road?: {
    level?: number;
    genius?: number;
    win?: boolean;
    tasks?: number[];
    /** Each place's count when its 试炼 was drawn (时空隧道's wins, the 守护者's). */
    base?: number[];
    /** The day 莫奈 was taken. */
    got?: string;
  };
}
export interface HongMingOwner extends PetOwner {
  items?: Record<string, Record<string, number>>;
  xingbi?: number;
  score?: number;
  gameCoins?: { day: string; n: number };
  hongming?: HongMingRec;
  bossWins?: Record<string, number>;
  towerWins?: Record<string, number>;
}
export interface HongMingDeps {
  load(ctx: XtContext): Promise<HongMingOwner>;
  save(o: PetOwner): Promise<void>;
  tables(): Promise<PetTables>;
  today(): string;
  now(): number;
  rng?: () => number;
  /** The player's team (social.ts): its members. */
  teamOf?(name: string): { members: string[] } | undefined;
  /** A 亚比 given (the bag, else the 仓库): its replies (game.ts givePetTo). */
  givePet?(o: PetOwner, race: number, level: number, adjust?: (p: PetRecord) => void): Promise<Msg[]>;
}

type Bonus = { type: number; id: number; num: number };
type Road = NonNullable<HongMingRec["road"]>;
const int = (v: unknown) => Math.trunc(Number(v) || 0);
const bag = (o: HongMingOwner) => ((o.items ??= {})["2"] ??= {});
const have = (o: HongMingOwner, id: number) => bag(o)[String(id)] ?? 0;
function addItem(o: HongMingOwner, id: number, n: number): Msg {
  const b = bag(o);
  b[String(id)] = Math.max(0, (b[String(id)] ?? 0) + n);
  if (!b[String(id)]) delete b[String(id)];
  return ["onAmountUpdated", { amount: `2_${id}_0_${n}` }];
}
const rec = (o: HongMingOwner): HongMingRec => (o.hongming ??= {});

// ------------------------------------------------------------------ 莫奈的强者之路's 试炼
/** The 试炼 done when a count grows (the others the panel plays itself, or a game's points tell). */
function counted(place: number, task: number): boolean {
  return (place === 1 && task >= 1 && task <= 3) || (place === 2 && !!HM.road.bosses[task]);
}
/**
 * The count a counted 试炼 waits to see grow: 勇士之塔's layers passed from 第5层 on, 时空隧道's wins from 第5层 on,
 * 模拟对战's floors won, the 守护者's wins.
 */
function roadCount(o: HongMingOwner, t: PetTables | undefined, place: number, task: number): number {
  if (place === 1 && task === 1) return tallyFrom(o, "btower:0:", HM.road.warriorLayer);
  if (place === 1 && task === 3) return tallyFrom(o, "vfight:", HM.road.virtualFloor);
  if (place === 1 && task === 2) {
    let n = 0;
    for (const [f, k] of Object.entries(o.towerWins ?? {})) if (Number(f) >= HM.road.tunnelFloor) n += k;
    return n;
  }
  const boss = place === 2 ? HM.road.bosses[task] : undefined;
  return boss && t ? (o.bossWins?.[nameOf(t, boss)] ?? 0) : 0;
}
function drawTask(place: number, not: number | undefined, rng: () => number): number {
  const pool = HM.road.tasks[place];
  const others = pool.length > 1 && not !== undefined ? pool.filter((k) => k !== not) : pool;
  return others[Math.floor(rng() * others.length)];
}
function roadOf(o: HongMingOwner, t: PetTables | undefined, rng: () => number): Road {
  const r = (rec(o).road ??= {});
  r.level ??= HM.road.startLevel;
  r.genius ??= 0;
  if (!r.tasks || r.tasks.length !== 3) r.tasks = [0, 1, 2].map((i) => drawTask(i, undefined, rng));
  if (!r.base || r.base.length !== 3) r.base = [0, 1, 2].map((i) => roadCount(o, t, i, r.tasks![i]));
  return r;
}
/** May the 试炼 of a place be done now (the panel's go buttons: by the level, the 天赋 not full). */
function placeOpen(r: Road, place: number): boolean {
  if ((r.level ?? 0) < HM.road.opens[place]) return false;
  if (place < 2) return (r.level ?? 0) < HM.road.maxLevel;
  return (r.genius ?? 0) < HM.road.genius.length - 1;
}
/** A place's 试炼 done: the level or the 天赋 up, another 试炼 drawn. */
function finish(o: HongMingOwner, t: PetTables | undefined, r: Road, place: number, rng: () => number): void {
  if (place < 2) r.level = Math.min(HM.road.maxLevel, (r.level ?? 0) + HM.road.ups[place]);
  else r.genius = Math.min(HM.road.genius.length - 1, (r.genius ?? 0) + 1);
  r.tasks![place] = drawTask(place, r.tasks![place], rng);
  r.base![place] = roadCount(o, t, place, r.tasks![place]);
}

/**
 * A mini game's end (ScoreManager.increaseScore, game.ts): the 强者之路's 经验 试炼 of that game done
 * when the points reach its mark. True when one was.
 */
export function hongMingGame(o: HongMingOwner, game: string, points: number, today: string, rng: () => number = Math.random): boolean {
  const r = rec(o).road;
  if (!r?.tasks || r.got === today || !placeOpen(r, 0)) return false;
  const want = HM.road.games[r.tasks[0]];
  if (!want || want[0] !== game || points < want[1]) return false;
  finish(o, undefined, r, 0, rng);
  return true;
}

export function installHongMing(world: World, deps: HongMingDeps): void {
  const rng = deps.rng ?? Math.random;
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [c, b] of msgs) ctx.reply(b, c);
  };
  /** 星币 taken: false when there are not enough. */
  const pay = (ctx: XtContext, o: HongMingOwner, n: number) => {
    if ((o.xingbi ?? 0) < n) return false;
    o.xingbi = (o.xingbi ?? 0) - n;
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    return true;
  };
  const lei = (o: HongMingOwner) => (rec(o).lei ??= {});
  const jun = (o: HongMingOwner) => (rec(o).jun ??= {});
  /** An egg bought for 星币, once: {res, bn}. */
  const buyEgg = async (ctx: XtContext, cmd: string, which: (o: HongMingOwner) => { buy?: boolean }, egg: number, price: number) => {
    const o = await deps.load(ctx);
    const s = which(o);
    if (s.buy) return ctx.reply({ res: 0 }, cmd);
    if (!pay(ctx, o, price)) return ctx.reply({ res: 101 }, cmd);
    s.buy = true;
    const msgs = eggNow(o, egg);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 1, bn: [{ type: 5, id: egg, num: 1 }] as Bonus[] }, cmd);
  };
  /**
   * The 对战祝福 asked (bits 1 万钧之力, 2 雷霆之力) paid with 鸣之封印 (their messages, or a refusal), and
   * what they and 轰鸣之力 give: points to the 双防 and 双攻, every stat's level +1.
   */
  const blessings = (ctx: XtContext, o: HongMingOwner): { msgs: Msg[]; adjust: (b: Battle) => void } | string => {
    const bits = int(ctx.params.buff) & 3;
    const need = ((bits & 1) + ((bits >> 1) & 1)) * HM.buffCost;
    if (have(o, HM.seal) < need) return "你的鸣之封印不够哦！";
    const msgs: Msg[] = need ? [addItem(o, HM.seal, -need)] : [];
    const team = !!rec(o).tbuff;
    return {
      msgs,
      adjust: (b) => {
        const ups: { stats: StatKey[]; delta: number; flat?: boolean }[] = [];
        if (bits & 2) ups.push({ stats: ["atk", "satk"], delta: HM.flat, flat: true });
        if (bits & 1) ups.push({ stats: ["def", "sdef"], delta: HM.flat, flat: true });
        if (team) ups.push({ stats: ALL_STATS, delta: 1 });
        if (ups.length) (b.bagUp ??= [])[b.mine.slot] = ups;
      },
    };
  };
  /** 雷霆's skills at its level without the 绝技 of the 图腾 sealed. */
  const leiSkills = (t: PetTables, seal: number) => {
    const sp = speciesOf(t, HM.lei.race);
    const gone = new Set(HM.lei.totems.filter((_, i) => (seal >> i) & 1).map((x) => x.skill));
    const ids = sp ? allSkillsAt(sp, HM.lei.level).filter((id) => !gone.has(id)) : [];
    return ids.slice(-4).map((id) => skillOf(t, id));
  };

  // ================================================================== 雷霆挑战
  world.xt(`${H}.${LT}_1`, async (ctx) => {
    const o = await deps.load(ctx);
    const l = lei(o);
    ctx.reply({ seal: l.seal ?? 0, win: !!l.win, buy: !!l.buy, tbuff: !!rec(o).tbuff }, `${LT}_1`);
  });
  world.xt(`${H}.${LT}_2`, async (ctx) => {
    const o = await deps.load(ctx);
    const n = Math.min(Math.max(0, int(ctx.params.num)), 9999 - have(o, HM.seal));
    if (n <= 0) return ctx.reply({ res: 0 }, `${LT}_2`);
    if (!pay(ctx, o, n * HM.sealPrice)) return ctx.reply({ res: 101 }, `${LT}_2`);
    const msg = addItem(o, HM.seal, n);
    await deps.save(o);
    ctx.reply(msg[1], msg[0]);
    ctx.reply({ res: 1, bn: [{ type: 2, id: HM.seal, num: n }] }, `${LT}_2`);
  });
  world.xt(`${H}.${LT}_3`, (ctx) => buyEgg(ctx, `${LT}_3`, lei, HM.lei.egg, HM.lei.eggPrice));
  world.xt(`${H}.${LT}_4`, async (ctx) => {
    const o = await deps.load(ctx);
    const l = lei(o);
    const i = int(ctx.params.index);
    if (i < 0 || i >= HM.lei.totems.length || ((l.seal ?? 0) >> i) & 1 || l.win) return ctx.reply({ res: 0 }, `${LT}_4`);
    if (!pay(ctx, o, HM.lei.sealPrice)) return ctx.reply({ res: 101 }, `${LT}_4`);
    l.seal = (l.seal ?? 0) | (1 << i);
    await deps.save(o);
    ctx.reply({ res: 1 }, `${LT}_4`);
  });
  addHandlerFight(world, `${LT}_f`, async (ctx, owner, t) => {
    const o = owner as HongMingOwner;
    const l = lei(o);
    if (l.win) return "你已经成功击败了雷霆！";
    const b = blessings(ctx, o);
    if (typeof b === "string") return b;
    const seal = l.seal ?? 0;
    await deps.save(o);
    send(ctx, b.msgs);
    const skills = leiSkills(t, seal);
    return {
      race: HM.lei.race,
      level: HM.lei.level,
      adjust: (battle) => {
        if (skills.length) battle.wild.pet.skills = skills;
        b.adjust(battle);
      },
      onWin: (w) => {
        const lw = lei(w as HongMingOwner);
        if (lw.win) return [];
        lw.win = true;
        return eggNow(w as HongMingOwner, HM.lei.egg);
      },
    };
  });
  addHandlerFight(world, `${LT}_fs`, async (ctx, owner, t) => {
    const o = owner as HongMingOwner;
    const l = lei(o);
    const i = int(ctx.params.index);
    const totem = HM.lei.totems[i];
    if (!totem || ((l.seal ?? 0) >> i) & 1 || l.win) return "这个图腾已经封印了哦！";
    const b = blessings(ctx, o);
    if (typeof b === "string") return b;
    await deps.save(o);
    send(ctx, b.msgs);
    const stats = statsOf({ race: HM.lei.race, level: totem.level }, t);
    return {
      race: totem.race,
      level: totem.level,
      adjust: (battle) => {
        // Its stats made 雷霆's (by its multipliers: the battle's view reads the 亚比's own).
        const pet = battle.wild.pet;
        delete pet.mul;
        const own = statsOf(pet, t);
        pet.mul = stats.map((v, k) => v / Math.max(1, own[k]));
        battle.wild.stats = statsOf(pet, t);
        pet.hp = battle.wild.stats[0];
        battle.wild.pet.skills = [skillOf(t, totem.skill), skillOf(t, HM.lei.totemSkill)];
        b.adjust(battle);
      },
      onWin: (w) => {
        const lw = lei(w as HongMingOwner);
        lw.seal = (lw.seal ?? 0) | (1 << i);
        return [];
      },
    };
  });
  // 轰鸣之力: 雷霆 and 万钧 together against a team.
  const together = "只有组2人或以上的队伍才能进行挑战雷霆和万钧哦！";
  addTeamFight(world, `handler:${LT}_ft`, (ctx): TeamSpec | string => {
    // Two of the team here at least (else the battle would be the leader's alone).
    const room = ctx.player.room?.name;
    const here = (deps.teamOf?.(ctx.player.name)?.members ?? []).filter((name) => {
      const s = world.online(name);
      return !!s && world.player(s)?.room?.name === room;
    });
    if (here.length < 2) return together;
    return {
      foes: [{ race: HM.lei.race, level: HM.lei.level }, { race: HM.jun.race, level: HM.jun.level }],
      asked: HM.lei.race,
      onWin: (w) => {
        rec(w as HongMingOwner).tbuff = true;
        return [];
      },
    };
  });
  addHandlerFight(world, `${LT}_ft`, () => together);

  // ================================================================== 万钧挑战
  world.xt(`${H}.${WJ}_1`, async (ctx) => {
    const o = await deps.load(ctx);
    const j = jun(o);
    ctx.reply({ win: !!j.win, buy: !!j.buy, tbuff: !!rec(o).tbuff }, `${WJ}_1`);
  });
  world.xt(`${H}.${WJ}_2`, (ctx) => buyEgg(ctx, `${WJ}_2`, jun, HM.jun.egg, HM.jun.eggPrice));
  addHandlerFight(world, `${WJ}_f`, async (ctx, owner) => {
    const o = owner as HongMingOwner;
    if (jun(o).win) return "你已经成功击败了万钧！";
    const b = blessings(ctx, o);
    if (typeof b === "string") return b;
    await deps.save(o);
    send(ctx, b.msgs);
    return {
      race: HM.jun.race,
      level: HM.jun.level,
      adjust: b.adjust,
      onWin: (w) => {
        const jw = jun(w as HongMingOwner);
        if (jw.win) return [];
        jw.win = true;
        return eggNow(w as HongMingOwner, HM.jun.egg);
      },
    };
  });

  // ================================================================== 莫奈向前冲
  const waitLeft = (o: HongMingOwner) => {
    const ran = rec(o).ran ?? 0;
    return Math.max(0, Math.ceil((ran + HM.game.waitSec * 1000 - deps.now()) / 1000));
  };
  world.xt(`${H}.${MNR}_1`, async (ctx) => {
    ctx.reply({ cd: waitLeft(await deps.load(ctx)) }, `${MNR}_1`);
  });
  world.xt(`${H}.${MNR}_3`, async (ctx) => {
    const o = await deps.load(ctx);
    const cd = waitLeft(o);
    if (cd <= 0) return ctx.reply({ res: 1, num: 0, cd: 0 }, `${MNR}_3`);
    const min = Math.ceil(cd / 60);
    if (!pay(ctx, o, min)) return ctx.reply({ res: 101 }, `${MNR}_3`);
    rec(o).ran = 0;
    await deps.save(o);
    ctx.reply({ res: 1, num: min, cd: 0 }, `${MNR}_3`);
  });
  world.xt(`${H}.${MNR}_2`, async (ctx) => {
    const o = await deps.load(ctx);
    // A run that ends within the wait of the last one's end began before the wait was over: nothing.
    const early = waitLeft(o) > 0;
    rec(o).ran = deps.now();
    let pay = 0;
    let seals = 0;
    if (!early) {
      const score = Math.max(0, int(ctx.params.score));
      const day = deps.today();
      if (o.gameCoins?.day !== day) o.gameCoins = { day, n: 0 };
      pay = Math.min(NINJA_PAY_CAP, Math.max(0, int(ctx.params.money)), Math.max(0, NINJA_PAY_DAY - o.gameCoins.n));
      seals = Math.min(HM.game.maxSeals, Math.floor(score / HM.game.pointsPerSeal), 9999 - have(o, HM.seal));
      if (pay > 0) {
        o.gameCoins.n += pay;
        o.score = Math.min(MONEY_MAX, (o.score ?? 0) + pay);
      }
    }
    const msg = seals > 0 ? addItem(o, HM.seal, seals) : undefined;
    await deps.save(o);
    if (pay > 0) ctx.reply({ score: o.score }, "onScoreUpdated");
    if (msg) ctx.reply(msg[1], msg[0]);
    ctx.reply({ m: pay, i: seals, st: 1 }, `${MNR}_2`);
  });

  // ================================================================== 莫奈的强者之路
  /** The record, its counted 试炼 done since they were drawn (a place not open counts from when it opens). */
  const road = async (o: HongMingOwner) => {
    const t = await deps.tables();
    const r = roadOf(o, t, rng);
    for (let i = 0; i < 3; i++) {
      if (!counted(i, r.tasks![i])) continue;
      const now = roadCount(o, t, i, r.tasks![i]);
      if (r.got === deps.today() || !placeOpen(r, i)) r.base![i] = now;
      else if (now > r.base![i]) finish(o, t, r, i, rng);
    }
    return { r, t };
  };
  world.xt(`${H}.${MNC}_1`, async (ctx) => {
    const o = await deps.load(ctx);
    const { r } = await road(o);
    await deps.save(o);
    ctx.reply({ genius: r.genius, level: r.level, got: r.got === deps.today(), win: !!r.win, tasks: r.tasks!.slice() }, `${MNC}_1`);
  });
  world.xt(`${H}.${MNC}_2`, async (ctx) => {
    const o = await deps.load(ctx);
    const { r, t } = await road(o);
    const i = int(ctx.params.index);
    const task = int(ctx.params.task);
    if (r.got === deps.today() || r.tasks![i] !== task || !HM.road.played.includes(`${i}:${task}`) || !placeOpen(r, i)) return ctx.reply({ res: 0 }, `${MNC}_2`);
    finish(o, t, r, i, rng);
    await deps.save(o);
    ctx.reply({ res: 1 }, `${MNC}_2`);
  });
  world.xt(`${H}.${MNC}_3`, async (ctx) => {
    const o = await deps.load(ctx);
    const { r, t } = await road(o);
    const i = int(ctx.params.index);
    if (i < 0 || i > 2 || HM.road.tasks[i].length < 2 || !placeOpen(r, i) || r.got === deps.today()) return ctx.reply({ res: 0 }, `${MNC}_3`);
    if (!pay(ctx, o, HM.road.changePrice)) return ctx.reply({ res: 101 }, `${MNC}_3`);
    r.tasks![i] = drawTask(i, r.tasks![i], rng);
    r.base![i] = roadCount(o, t, i, r.tasks![i]);
    await deps.save(o);
    ctx.reply({ res: 1, task: r.tasks![i] }, `${MNC}_3`);
  });
  world.xt(`${H}.${MNC}_4`, async (ctx) => {
    const o = await deps.load(ctx);
    const { r } = await road(o);
    if (!r.win || r.got === deps.today() || !deps.givePet) return ctx.reply({ suc: false }, `${MNC}_4`);
    const level = r.level ?? HM.road.startLevel;
    const race = level < HM.road.pets.at ? HM.road.pets.young : HM.road.pets.grown;
    const iv = HM.road.genius[r.genius ?? 0].slice();
    const msgs = await deps.givePet(o, race, level, (p) => {
      p.iv = iv;
    });
    // Taken: the road begins again (the next one tomorrow).
    rec(o).road = { got: deps.today() };
    roadOf(o, await deps.tables(), rng);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ suc: true }, `${MNC}_4`);
  });
  addHandlerFight(world, `${MNC}_f`, async (_ctx, owner) => {
    const o = owner as HongMingOwner;
    const { r } = await road(o);
    if (r.win) return "你已经战胜分身了哦！";
    if (r.got === deps.today()) return "你今天已领取了莫仔/莫奈，明天再来玩吧！";
    await deps.save(o);
    return {
      race: HM.road.clones[Math.floor(rng() * HM.road.clones.length)],
      level: HM.road.cloneLevel,
      onWin: (w) => {
        const rw = rec(w as HongMingOwner).road;
        if (rw) rw.win = true;
        return [];
      },
    };
  });
}
