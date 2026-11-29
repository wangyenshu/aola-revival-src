// 黑翼社's 道馆 of November 2013 for the 2013 server: the trials of 瞳术道馆 (xielunyan) and 纵星道馆
// (xielunyan1), on their panels (activityres/activity131031 … 131121, every file of theirs the CDN still
// serves) and HolidayExtension:
//
// 瞳术道馆 (xielunyan):
// 挑战瞳灵 (activity131107/fightkakaxi, btnFightKK): "瞳灵会先派出天怒和天煞参与战斗", 瞳术封印 (905) seal them
// for one fight or bless the bag ("瞳术封印效果只能作用于1次挑战"):
//   131108EDC_1 {}        -> {buy, win}   瞳灵亚比蛋 bought, 瞳灵 beaten
//   131108EDC_2 {}        -> {seals, lt}   the three 封印 (0 unused; the first's 1–3 战斗祝福 背包亚比攻击和特攻 /
//        防御和特防 / 全属性等级+1, 4 天怒 and 5 天煞 封印; the second's 1 天怒, 2 天煞; the third's 1 both), the day's tries
//   131108EDC_3 {index}   -> {state}   a 封印 used: 10, 30 or 50 瞳术封印 ("需要x10个" …)
//   131108EDC_4 {}        -> {res, bn}   瞳灵亚比蛋 (1802) for 200 星币, once
//   131108EDC_5 {num}     -> {res, bn}   瞳术封印 for 1 星币 each
//   131108EDC_6 {}        -> {state}   the 黑翼勋章 (fightkakaxi_assn): 瞳灵, 星皇, 雷霆, 万钧 (轰鸣道馆,
//        hongming.ts), 光暗弑神 beaten (1)
//   startFight(99, {handler: "131108EDC_f"}): 天怒 and 天煞 (those not sealed), then 瞳灵; a win brings its egg
// 灵兽保卫战 (activity131107/actkakaxi, btnFightAct; game/linthrowball): "在这里可以获得大量瞳灵封印":
//   131108EDG_1 {}        -> {cd, lt}   the wait (seconds) and the day's games
//   131108EDG_2 {gain}    -> {res, bn, gain, limit}   a game's [晶币, 经验, 瞳术封印] (one 封印 a catch)
//   131108EDG_3 {}        -> {res}   the wait ended for 1 星币 a minute ("花费…星币可消除等待时间")
// 天怒挑战 (activity131031/skyangrychallenge, from skychallenge's 挑战它): "抽取回合数与挑战方式！天怒将在抽取的
// 回合，爆发出真正的实力！", 6 星焱碎片 (899) a win, 1 a loss; 30 for 天怒亚比蛋 (1791), one only:
//   131101RS_p {}         -> {l, n, e}   the day's tries, the 星焱碎片, the egg taken
//   131101RS_r {}         -> {r, d}   a try spent: the round (0–3: 5, 10, 15, 20) and the 法杖 (0 天空之杖: 速度,
//        100 体力 a round; 1 明火之杖: 双攻大幅提升; 2 星焱神杖: both, 200 体力)
//   131101RS_bc {}        -> {r, ri, d}   a try for 10 星币, drawn at once
//   131101RS_br {}        -> {r}   the 法杖 taken away for 10 星币 ("已消除效果")
//   131101RS_bt {n}       -> {r, bn}   星焱碎片 for 5 星币 each
//   131101RS_e {}         -> {r, bn}   30 星焱碎片 for 天怒亚比蛋
//   startFight(99, {handler: "131101RS_f"}): 天怒 with what was drawn ("放弃挑战会扣除1次挑战次数": the try is
//        spent when drawn)
// 天煞挑战 (activity131031/skybreakchallenge): "天煞会带着疾风终结者与幻象格杀者一起来接受挑战! 逐个击破它们然后再
// 获得支援能让挑战更轻松": each helper beaten once (击破: it leaves 天煞) and again (支援: it fights beside the
// player), each fight one of the day's tries:
//   131101SHC_p {}        -> {l, h, j, w, b}   the tries, 幻象格杀者's and 疾风终结者's state (0, 1 击破, 2 支援),
//        天煞 beaten, its egg bought
//   131101SHC_b {h}       -> {r}   the next state for 星币 (h true: 幻象格杀者; 20 星币 击破, 40 支援)
//   131101SHC_be {}       -> {r}   天煞亚比蛋 (1793) for 160 星币, once
//   startFight(99, {handler: "131101SHC_f", i}): i 0 幻象格杀者, 1 疾风终结者, 2 天煞 with the helpers not yet
//        beaten; those of 支援 beside the player (a team's battle, teambattle.ts); a win over 天煞 brings its egg
//
// 纵星道馆 (xielunyan1):
// 疾星特训 (activity131114/fightfaststar, btnffs): "战胜疾星即可获得疾星亚比，获得疾星后即可对其进行等级，学习力
// 和天赋特训":
//   131115Star_panel {}   -> {bag, win, fightT, trainT, max, fr, info}   win 0, 1 beaten, 2 taken; the 疾星's level,
//        天赋 and 学习力 ("i#i#i#i#i#i") when it is in the bag; fr the 特训 done to the full, bit by bit
//   131115Star_get {}     -> {suc}   星仔 (1811, Lv1) once beaten
//   131115Star_buy {index} -> {r}   a 特训 for 星币 (0 等级, 1 天赋, 2 学习力; by its stage 10–100), 3 the win (120)
//   startFight(99, {handler}): 131115Star_fight 疾星; _level, _genius, _effort a 特训 (疾星 of Lv40, 60, 100, 120
//        by the stage): won, 等级 to 40, 60, 80, 100; 天赋 reset to 百里挑一 … 王者无敌; 学习力 reset to 攻击 and
//        速度 +50, +110, +180, +255 (the panel's +50, +60, +70, +75)
//   131115Star_level / _genius / _effort {}   asked after a won 特训 (answered with nothing)
// 开启六芒星阵 (activity131121/opensixstar, btnsixstar): "点击和六芒星阵上的亚比战斗，将6只亚比换成对应位置的系别，
// 就可以开启六芒星阵，获得奖励", five rounds a day:
//   131122SAS_1 {}  -> {tstate, pstate, round, rtime, first}   0 not begun, 1 on, 2 left on the way
//   131122SAS_2 {}  -> {pstate}   begun: the six 亚比's 系 (1 木 2 火 3 电 4 土 5 水 6 冰; position i wants i + 1)
//   startFight(99, {handler: "131122SAS_f", index}): that 亚比; won, its 系 changes
//   131122SAS_3 {}  left on the way (the time stops);  131122SAS_6 {}  on again
//   131122SAS_5 {}  -> {suc, time, bn}   the round's 奖励 (星之水晶 909 x5, 8, 12, 15, 20 and as much 经验 x1000,
//        16000 the fourth), the next round
//   131122SAS_7 {}  -> {res}   the round begun again for 5 星币
//   131122SAS_4 {}  -> {rank, round, time, top}   the day's 排行 (rounds, then time)
// 挑战星皇 (activity131121/starking, btnstarking): "星皇能够操控各项星神增强实力击败对手，先用星之水晶封印住星神":
//   131122SOC_1 {}        -> {buff, hasbuy, win}   the 星神 sealed, bit by bit (日 8, 月 10, 夜 12, 力 15 星之水晶)
//   131122SOC_2 {index}   -> {suc}   one sealed for good ("就可永久解除此星神效果")
//   131122SOC_3 {}        -> {res, bn}   星皇亚比蛋 (1822) for 200 星币
//   131122SOC_4 {num}     -> {res, bn}   星之水晶 for 3 星币 each
//   startFight(99, {handler: "131122SOC_f"}): 星皇 with its 星神 not sealed (移星换日: 每8回合偷取对手1级双防;
//        占星卜月: 30%概率闪避; 繁星噬夜: 技能威力增加60%; 全星之力: 每5回合令对手害怕); a win brings its egg
//
// The 2013 server is lost. RECONSTRUCTED: the levels (the bosses Lv100, their helpers Lv80, the 六芒星阵's 亚比
// Lv50), the day's tries (5 for each fight, 10 games, 疾星's 5 fights and 10 特训; the panels show none), the
// 灵兽保卫战 wait (its panel's 03:00) and its 奖励 as the game counts them (at most 50 封印 a game), 支援's price
// (40), the 六芒星阵's 系 after a win (the right one half the time), the 战斗祝福 drawn evenly.

import { addHandlerFight, addTeamFight, gainExp, type Battle, type Live, type Msg } from "./battle.ts";
import { expToNext, type PetOwner, type PetRecord, type PetTables } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";
import type { StatKey } from "./skilltext.ts";
import type { TeamSpec } from "./teambattle.ts";

const H = "HolidayExtension";

export const BW = {
  seal: 905,
  shard: 899,
  crystal: 909,
  daily: 5,
  tong: {
    race: 1803, level: 100, egg: 1802, eggPrice: 200, sealPrice: 1,
    needs: [10, 30, 50],
    angry: { race: 1792, level: 80 },
    sha: { race: 1794, level: 80 },
  },
  game: { daily: 10, waitMin: 3, maxSeal: 50, maxCoins: 1000, maxExp: 1000 },
  angry: {
    race: 1792, level: 100, egg: 1791, buyTry: 10, removePrice: 10, shardPrice: 5, need: 30, win: 6, lose: 1,
    rounds: [5, 10, 15, 20],
    /** The 法杖: what 天怒 does from the round drawn. */
    staves: [
      { burst: { stats: ["spd"] as StatKey[], delta: 2 }, heal: 100 },
      { burst: { stats: ["atk", "satk"] as StatKey[], delta: 2 } },
      { burst: { stats: ["atk", "satk"] as StatKey[], delta: 2 }, heal: 200 },
    ],
  },
  sha: {
    race: 1794, level: 100, egg: 1793, eggPrice: 160, prices: [20, 40],
    /** 幻象格杀者 (0) and 疾风终结者 (1), as the panel numbers them. */
    helpers: [{ name: "幻象格杀者", race: 1736, level: 80 }, { name: "疾风终结者", race: 1705, level: 80 }],
  },
  star: {
    race: 1812, level: 60, pet: 1811, buyWin: 120, fights: 5, trains: 10,
    /** The 特训 疾星's level by the stage (FFSFightConfirm _lvConfig). */
    foeLevels: [40, 60, 100, 120],
    levels: [40, 60, 80, 100],
    efforts: [100, 220, 360, 510],
    costs: [[10, 20, 50, 100], [10, 20, 50, 100], [10, 20, 30, 40]],
  },
  six: {
    rounds: 5, level: 50, resetPrice: 5,
    /** A 亚比 of each 系 (1 木 大师兔, 2 火 爆焰吉拉, 3 电 雷云狮, 4 土 地刺龙, 5 水 露西亚, 6 冰 寒冰玉兔). */
    foes: [3, 6, 153, 0, 9, 12],
    crystals: [5, 8, 12, 15, 20],
    exp: [5000, 8000, 12000, 16000, 20000],
    rightChance: 0.5,
    topKey: "blackwing/sixstar",
  },
  king: { race: 1823, level: 100, egg: 1822, eggPrice: 200, crystalPrice: 3, seals: [8, 10, 12, 15] },
};

/** The items the January 2013 table lacks (the client's rows are in LaterItems). */
export const BLACKWING_ITEM_ROWS: Record<string, [number, number, number, number, number, string]> = {
  "899": [0, 0, 0, 9999, 0, "星焱碎片"],
  "905": [0, 0, 0, 9999, 0, "瞳术封印"],
  "909": [0, 0, 0, 9999, 0, "星之水晶"],
};

export interface BlackWingRec {
  day?: string;
  /** The day's tries and games used. */
  used?: { tong?: number; game?: number; angry?: number; sha?: number; starFight?: number; starTrain?: number };
  tong?: { seals?: number[]; buy?: boolean; win?: boolean };
  gameWait?: number;
  angry?: { pending?: { r: number; d: number } | null; ex?: boolean };
  sha?: { h?: number; j?: number; w?: boolean; b?: boolean };
  star?: { win?: number; pet?: number; fr?: number };
  six?: { day?: string; round?: number; tstate?: number; pstate?: number[]; start?: number; time?: number; seen?: boolean; total?: number };
  king?: { buff?: number; buy?: boolean; win?: boolean };
}
export interface BlackWingOwner extends PetOwner {
  items?: Record<string, Record<string, number>>;
  xingbi?: number;
  score?: number;
  storage?: PetRecord[];
  blackwing?: BlackWingRec;
  /** 轰鸣道馆's (hongming.ts): 雷霆 and 万钧 beaten, for the 黑翼勋章. */
  hongming?: { lei?: { win?: boolean }; jun?: { win?: boolean } };
}
export interface BlackWingDeps {
  load(ctx: XtContext): Promise<BlackWingOwner>;
  save(o: PetOwner): Promise<void>;
  tables(): Promise<PetTables>;
  today(): string;
  now(): number;
  rng?: () => number;
  get?<T>(key: string): Promise<T | undefined>;
  update?<T>(key: string, f: (v: T | undefined) => T): Promise<unknown>;
  /** A 亚比 given (the bag, else the 仓库): its replies (game.ts givePetTo). */
  givePet?(o: PetOwner, race: number, level: number): Promise<Msg[]>;
}

type Bonus = { type: number; id: number; num: number };
const int = (v: unknown) => Math.trunc(Number(v) || 0);
const bag = (o: BlackWingOwner) => ((o.items ??= {})["2"] ??= {});
const have = (o: BlackWingOwner, id: number) => bag(o)[String(id)] ?? 0;
function addItem(o: BlackWingOwner, id: number, n: number): Msg {
  const b = bag(o);
  b[String(id)] = Math.max(0, (b[String(id)] ?? 0) + n);
  if (!b[String(id)]) delete b[String(id)];
  return ["onAmountUpdated", { amount: `2_${id}_0_${n}` }];
}

/** The 天赋 (0–62) a 疾星 is set to for each 天赋 frame (GeniusHelper: 3 百里挑一 … 6 王者无敌). */
const GENIUS: Record<number, number[]> = { 3: [25, 25, 25, 25, 25, 25], 4: [35, 35, 35, 35, 35, 35], 5: [51, 51, 51, 51, 51, 35], 6: [62, 62, 62, 62, 62, 62] };
/** GeniusHelper.getGeniusFrameIndex. */
export function geniusFrame(iv: number[]): number {
  const stars = iv.reduce((a, v) => a + (v <= 10 ? 1 : v <= 20 ? 2 : v <= 30 ? 3 : v <= 50 ? 4 : 5), 0);
  return stars <= 9 ? 1 : stars <= 14 ? 2 : stars <= 19 ? 3 : stars <= 24 ? 4 : stars <= 29 ? 5 : 6;
}

export function installBlackWing(world: World, deps: BlackWingDeps): void {
  const rng = deps.rng ?? Math.random;
  const rec = (o: BlackWingOwner): BlackWingRec => {
    const r = (o.blackwing ??= {});
    if (r.day !== deps.today()) {
      r.day = deps.today();
      r.used = {};
    }
    r.used ??= {};
    return r;
  };
  const left = (r: BlackWingRec, k: keyof NonNullable<BlackWingRec["used"]>, max: number) => Math.max(0, max - (r.used![k] ?? 0));
  const spend = (r: BlackWingRec, k: keyof NonNullable<BlackWingRec["used"]>) => void (r.used![k] = (r.used![k] ?? 0) + 1);
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [c, b] of msgs) ctx.reply(b, c);
  };
  /** 星币 taken: false when there are not enough. */
  const pay = (ctx: XtContext, o: BlackWingOwner, n: number) => {
    if ((o.xingbi ?? 0) < n) return false;
    o.xingbi = (o.xingbi ?? 0) - n;
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    return true;
  };
  const egg = (o: BlackWingOwner, id: number, msgs: Msg[], bn: Bonus[]) => {
    msgs.push(...eggNow(o, id));
    bn.push({ type: 5, id, num: 1 });
  };
  /** Items bought for 星币 each: {res|r, bn}. */
  const buyItems = async (ctx: XtContext, cmd: string, key: "res" | "r", id: number, price: number, n: number) => {
    const o = await deps.load(ctx);
    n = Math.min(Math.max(0, n), 9999 - have(o, id));
    if (n <= 0) return ctx.reply({ [key]: 0 }, cmd);
    if (!pay(ctx, o, n * price)) return ctx.reply({ [key]: 101 }, cmd);
    const msg = addItem(o, id, n);
    await deps.save(o);
    ctx.reply(msg[1], msg[0]);
    ctx.reply({ [key]: 1, bn: [{ type: 2, id, num: n }] }, cmd);
  };
  /** Stages for each 亚比 of the player's side, from its first coming out. */
  const bless = (stats: StatKey[]) => (b: Battle) => {
    (b.bagUp ??= [])[b.mine.slot] = [{ stats, delta: 1 }];
  };

  // ================================================================== 挑战瞳灵
  const tong = (r: BlackWingRec) => {
    const t = (r.tong ??= {});
    t.seals ??= [0, 0, 0];
    return t;
  };
  world.xt(`${H}.131108EDC_1`, async (ctx) => {
    const t = tong(rec(await deps.load(ctx)));
    ctx.reply({ buy: !!t.buy, win: !!t.win }, "131108EDC_1");
  });
  world.xt(`${H}.131108EDC_2`, async (ctx) => {
    const r = rec(await deps.load(ctx));
    ctx.reply({ seals: tong(r).seals, lt: left(r, "tong", BW.daily) }, "131108EDC_2");
  });
  world.xt(`${H}.131108EDC_3`, async (ctx) => {
    const o = await deps.load(ctx);
    const t = tong(rec(o));
    const i = int(ctx.params.index);
    const need = BW.tong.needs[i];
    const s = t.seals!;
    if (need === undefined || s[i] !== 0) return ctx.reply({ state: s[i] ?? 0 }, "131108EDC_3");
    if (i === 1 && (s[0] === 4 || s[0] === 5 || s[2] === 1)) return ctx.reply({ state: 0 }, "131108EDC_3");
    if (have(o, BW.seal) < need) return ctx.reply({ state: 0 }, "131108EDC_3");
    const msg = addItem(o, BW.seal, -need);
    s[i] = i === 0 ? 1 + Math.floor(rng() * 5) : i === 1 ? 1 + Math.floor(rng() * 2) : 1;
    await deps.save(o);
    ctx.reply(msg[1], msg[0]);
    ctx.reply({ state: s[i] }, "131108EDC_3");
  });
  world.xt(`${H}.131108EDC_4`, async (ctx) => {
    const o = await deps.load(ctx);
    const t = tong(rec(o));
    if (t.buy) return ctx.reply({ res: 0 }, "131108EDC_4");
    if (!pay(ctx, o, BW.tong.eggPrice)) return ctx.reply({ res: 101 }, "131108EDC_4");
    t.buy = true;
    const msgs: Msg[] = [];
    const bn: Bonus[] = [];
    egg(o, BW.tong.egg, msgs, bn);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 1, bn }, "131108EDC_4");
  });
  world.xt(`${H}.131108EDC_5`, (ctx) => buyItems(ctx, "131108EDC_5", "res", BW.seal, BW.tong.sealPrice, int(ctx.params.num)));
  world.xt(`${H}.131108EDC_6`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const hm = o.hongming;
    ctx.reply({ state: [r.tong?.win ? 1 : 0, r.king?.win ? 1 : 0, hm?.lei?.win ? 1 : 0, hm?.jun?.win ? 1 : 0, 0] }, "131108EDC_6");
  });
  addHandlerFight(world, "131108EDC_f", async (_ctx, owner) => {
    const o = owner as BlackWingOwner;
    const r = rec(o);
    const t = tong(r);
    if (left(r, "tong", BW.daily) <= 0) return "今天的挑战次数已经用完了，明天再来吧！";
    spend(r, "tong");
    const s = t.seals!;
    // The 封印 work for this one fight.
    t.seals = [0, 0, 0];
    await deps.save(o);
    const angrySealed = s[2] === 1 || s[1] === 1 || s[0] === 4;
    const shaSealed = s[2] === 1 || s[1] === 2 || s[0] === 5;
    const line = [...(angrySealed ? [] : [BW.tong.angry]), ...(shaSealed ? [] : [BW.tong.sha]), { race: BW.tong.race, level: BW.tong.level }];
    const blessing = s[0] === 1 ? (["atk", "satk"] as StatKey[]) : s[0] === 2 ? (["def", "sdef"] as StatKey[]) : s[0] === 3 ? (["atk", "def", "satk", "sdef", "spd", "acc", "eva", "crit"] as StatKey[]) : null;
    return {
      race: line[0].race,
      level: line[0].level,
      team: line.slice(1),
      adjust: blessing ? bless(blessing) : undefined,
      onWin: (w) => {
        const tw = tong(rec(w as BlackWingOwner));
        tw.win = true;
        return eggNow(w as BlackWingOwner, BW.tong.egg);
      },
    };
  });

  // ================================================================== 灵兽保卫战
  const waitLeft = (r: BlackWingRec) => Math.max(0, Math.ceil(((r.gameWait ?? 0) - deps.now()) / 1000));
  world.xt(`${H}.131108EDG_1`, async (ctx) => {
    const r = rec(await deps.load(ctx));
    ctx.reply({ cd: waitLeft(r), lt: left(r, "game", BW.game.daily) }, "131108EDG_1");
  });
  world.xt(`${H}.131108EDG_2`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const g = Array.isArray(ctx.params.gain) ? (ctx.params.gain as unknown[]).map(int) : [];
    if (left(r, "game", BW.game.daily) <= 0) return ctx.reply({ res: 0, bn: [], gain: [0, 0, 0], limit: false }, "131108EDG_2");
    spend(r, "game");
    r.gameWait = deps.now() + BW.game.waitMin * 60_000;
    const coins = Math.min(Math.max(0, g[0] ?? 0), BW.game.maxCoins);
    const exp = Math.min(Math.max(0, g[1] ?? 0), BW.game.maxExp);
    const seals = Math.min(Math.max(0, g[2] ?? 0), BW.game.maxSeal, 9999 - have(o, BW.seal));
    const msgs: Msg[] = [];
    const bn: Bonus[] = [];
    if (coins) {
      o.score = (o.score ?? 0) + coins;
      msgs.push(["onScoreUpdated", { score: o.score }]);
      bn.push({ type: 100, id: -1, num: coins });
    }
    const pet = o.pets?.[0];
    let gotExp = 0;
    if (exp && pet && pet.level < 100) {
      msgs.push(...gainExp(await deps.tables(), pet, exp).msgs);
      bn.push({ type: 101, id: -1, num: exp });
      gotExp = exp;
    }
    if (seals) {
      msgs.push(addItem(o, BW.seal, seals));
      bn.push({ type: 2, id: BW.seal, num: seals });
    }
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 1, bn, gain: [coins, gotExp, seals], limit: false }, "131108EDG_2");
  });
  world.xt(`${H}.131108EDG_3`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const w = waitLeft(r);
    if (w <= 0) return ctx.reply({ res: 1 }, "131108EDG_3");
    if (!pay(ctx, o, Math.ceil(w / 60))) return ctx.reply({ res: 101 }, "131108EDG_3");
    r.gameWait = 0;
    await deps.save(o);
    ctx.reply({ res: 1 }, "131108EDG_3");
  });

  // ================================================================== 天怒挑战
  const angry = (r: BlackWingRec) => (r.angry ??= {});
  const draw = () => ({ r: Math.floor(rng() * BW.angry.rounds.length), d: Math.floor(rng() * BW.angry.staves.length) });
  world.xt(`${H}.131101RS_p`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    ctx.reply({ l: left(r, "angry", BW.daily), n: have(o, BW.shard), e: !!angry(r).ex }, "131101RS_p");
  });
  world.xt(`${H}.131101RS_r`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if (left(r, "angry", BW.daily) <= 0) return ctx.reply({ r: 0, d: 3 }, "131101RS_r");
    spend(r, "angry");
    const p = (angry(r).pending = draw());
    await deps.save(o);
    ctx.reply({ r: p.r, d: p.d }, "131101RS_r");
  });
  world.xt(`${H}.131101RS_bc`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if (!pay(ctx, o, BW.angry.buyTry)) return ctx.reply({ r: 101 }, "131101RS_bc");
    const p = (angry(r).pending = draw());
    await deps.save(o);
    ctx.reply({ r: 1, ri: p.r, d: p.d }, "131101RS_bc");
  });
  world.xt(`${H}.131101RS_br`, async (ctx) => {
    const o = await deps.load(ctx);
    const a = angry(rec(o));
    if (!a.pending || a.pending.d >= BW.angry.staves.length) return ctx.reply({ r: 1 }, "131101RS_br");
    if (!pay(ctx, o, BW.angry.removePrice)) return ctx.reply({ r: 101 }, "131101RS_br");
    a.pending.d = BW.angry.staves.length;
    await deps.save(o);
    ctx.reply({ r: 1 }, "131101RS_br");
  });
  world.xt(`${H}.131101RS_bt`, async (ctx) => buyItems(ctx, "131101RS_bt", "r", BW.shard, BW.angry.shardPrice, int(ctx.params.n)));
  world.xt(`${H}.131101RS_e`, async (ctx) => {
    const o = await deps.load(ctx);
    const a = angry(rec(o));
    if (a.ex || have(o, BW.shard) < BW.angry.need) return ctx.reply({ r: false, bn: [] }, "131101RS_e");
    a.ex = true;
    const msgs: Msg[] = [addItem(o, BW.shard, -BW.angry.need)];
    const bn: Bonus[] = [];
    egg(o, BW.angry.egg, msgs, bn);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ r: true, bn }, "131101RS_e");
  });
  const shards = (o: PetOwner, n: number): Msg[] => {
    const w = o as BlackWingOwner;
    n = Math.min(n, 9999 - have(w, BW.shard));
    return n > 0 ? [addItem(w, BW.shard, n)] : [];
  };
  addHandlerFight(world, "131101RS_f", async (_ctx, owner) => {
    const o = owner as BlackWingOwner;
    const a = angry(rec(o));
    const p = a.pending;
    if (!p) return "先抽取回合数与挑战方式吧！";
    a.pending = null;
    await deps.save(o);
    const staff = BW.angry.staves[p.d];
    return {
      race: BW.angry.race,
      level: BW.angry.level,
      boss: staff ? { from: BW.angry.rounds[p.r] ?? 5, burst: staff.burst, heal: staff.heal } : undefined,
      onWin: (w) => shards(w, BW.angry.win),
      onLose: (w) => shards(w, BW.angry.lose),
    };
  });

  // ================================================================== 天煞挑战
  const sha = (r: BlackWingRec) => (r.sha ??= {});
  const helperState = (s: NonNullable<BlackWingRec["sha"]>, i: number) => (i === 0 ? s.h : s.j) ?? 0;
  const setHelper = (s: NonNullable<BlackWingRec["sha"]>, i: number, v: number) => void (i === 0 ? (s.h = v) : (s.j = v));
  world.xt(`${H}.131101SHC_p`, async (ctx) => {
    const r = rec(await deps.load(ctx));
    const s = sha(r);
    ctx.reply({ l: left(r, "sha", BW.daily), h: s.h ?? 0, j: s.j ?? 0, w: s.w ? 1 : 0, b: !!s.b }, "131101SHC_p");
  });
  world.xt(`${H}.131101SHC_b`, async (ctx) => {
    const o = await deps.load(ctx);
    const s = sha(rec(o));
    // SBC_BuyWinPanelBase sends h: true for 幻象格杀者.
    const i = ctx.params.h === true || ctx.params.h === "true" || ctx.params.h === 1 ? 0 : 1;
    const st = helperState(s, i);
    if (st >= 2) return ctx.reply({ r: 0 }, "131101SHC_b");
    if (!pay(ctx, o, BW.sha.prices[st])) return ctx.reply({ r: 101 }, "131101SHC_b");
    setHelper(s, i, st + 1);
    await deps.save(o);
    ctx.reply({ r: 1 }, "131101SHC_b");
  });
  world.xt(`${H}.131101SHC_be`, async (ctx) => {
    const o = await deps.load(ctx);
    const s = sha(rec(o));
    if (s.b) return ctx.reply({ r: 0 }, "131101SHC_be");
    if (!pay(ctx, o, BW.sha.eggPrice)) return ctx.reply({ r: 101 }, "131101SHC_be");
    s.b = true;
    const msgs = eggNow(o, BW.sha.egg);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ r: 1 }, "131101SHC_be");
  });
  const shaWin = (w: PetOwner) => {
    sha(rec(w as BlackWingOwner)).w = true;
    return eggNow(w as BlackWingOwner, BW.sha.egg);
  };
  /** Why 天煞 or a helper cannot be fought now, or the try spent. */
  const shaTry = async (o: BlackWingOwner, i: number): Promise<string | null> => {
    const r = rec(o);
    const s = sha(r);
    if (s.w) return "你已经战胜过天煞了";
    if (left(r, "sha", BW.daily) <= 0) return "今天的挑战次数已经用完啦";
    if (i < 2 && helperState(s, i) >= 2) return `${BW.sha.helpers[i].name}已经就位了！`;
    spend(r, "sha");
    await deps.save(o);
    return null;
  };
  // 天煞 with helpers of 支援 beside the player: a team's battle.
  addTeamFight(world, "handler:131101SHC_f", async (ctx, owner): Promise<TeamSpec | string | null> => {
    const o = owner as BlackWingOwner;
    const s = sha(rec(o));
    const helping = BW.sha.helpers.filter((_, i) => helperState(s, i) === 2);
    if (int(ctx.params.i) !== 2 || !helping.length || s.w) return null;
    const no = await shaTry(o, 2);
    if (no) return no;
    return {
      foes: [{ race: BW.sha.race, level: BW.sha.level }, ...BW.sha.helpers.filter((_, i) => helperState(s, i) === 0).map((h) => ({ race: h.race, level: h.level }))],
      asked: BW.sha.race,
      partners: () => helping.map((h) => ({ name: h.name, pets: [{ race: h.race, level: h.level }] })),
      onWin: (w) => shaWin(w),
    };
  });
  addHandlerFight(world, "131101SHC_f", async (ctx, owner) => {
    const o = owner as BlackWingOwner;
    const i = int(ctx.params.i);
    if (i < 0 || i > 2) return "这个挑战现在还不能进行哦！";
    const no = await shaTry(o, i);
    if (no) return no;
    const s = sha(rec(o));
    if (i < 2) {
      const h = BW.sha.helpers[i];
      return {
        race: h.race,
        level: h.level,
        onWin: (w) => {
          const sw = sha(rec(w as BlackWingOwner));
          setHelper(sw, i, Math.min(2, helperState(sw, i) + 1));
          return [];
        },
      };
    }
    return {
      race: BW.sha.race,
      level: BW.sha.level,
      team: BW.sha.helpers.filter((_, k) => helperState(s, k) === 0).map((h) => ({ race: h.race, level: h.level })),
      onWin: (w) => shaWin(w),
    };
  });

  // ================================================================== 疾星特训
  const star = (r: BlackWingRec) => (r.star ??= {});
  const starPet = (o: BlackWingOwner) => {
    const id = star(rec(o)).pet;
    return id ? (o.pets ?? []).find((p) => p.id === id) : undefined;
  };
  const effortOf = (p: PetRecord) => (p.ev?.[1] ?? 0) + (p.ev?.[5] ?? 0);
  /** The stage of a 特训 (0 等级, 1 天赋, 2 学习力): 0–3, or 4 when full. */
  const stageOf = (p: PetRecord, k: number) => {
    if (k === 0) return p.level < 40 ? 0 : p.level >= 100 ? 4 : Math.floor((p.level - 40) / 20) + 1;
    if (k === 1) {
      const f = geniusFrame(p.iv ?? [31, 31, 31, 31, 31, 31]);
      return f < 3 ? 0 : f - 2;
    }
    const e = effortOf(p);
    const i = BW.star.efforts.findIndex((n) => e < n);
    return i < 0 ? 4 : i;
  };
  /** A 特训 done: the 疾星 at the next stage; the replies. */
  const train = (t: PetTables, o: BlackWingOwner, p: PetRecord, k: number): Msg[] => {
    const st = stageOf(p, k);
    const msgs: Msg[] = [];
    const s = star(rec(o));
    if (st >= 4) return msgs;
    if (k === 0) {
      const to = BW.star.levels[st];
      while (p.level < to) msgs.push(...gainExp(t, p, Math.max(1, expToNext(p, t) - p.exp)).msgs);
      if (p.level >= 100) s.fr = (s.fr ?? 0) | 1;
    } else if (k === 1) {
      p.iv = GENIUS[st + 3].slice();
      if (st + 3 >= 6) s.fr = (s.fr ?? 0) | 2;
    } else {
      const a = [50, 110, 180, 255][st];
      p.ev = [0, a, 0, 0, 0, a];
      if (st >= 3) s.fr = (s.fr ?? 0) | 4;
    }
    return msgs;
  };
  world.xt(`${H}.131115Star_panel`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const s = star(r);
    const p = starPet(o);
    const out: Record<string, unknown> = {
      bag: !!p, win: s.win ?? 0, fightT: left(r, "starFight", BW.star.fights), trainT: left(r, "starTrain", BW.star.trains),
      max: 100, fr: s.fr ?? 0,
    };
    if (p) out.info = { level: p.level, genius: (p.iv ?? [31, 31, 31, 31, 31, 31]).join("#"), effort: (p.ev ?? [0, 0, 0, 0, 0, 0]).join("#") };
    ctx.reply(out, "131115Star_panel");
  });
  world.xt(`${H}.131115Star_get`, async (ctx) => {
    const o = await deps.load(ctx);
    const s = star(rec(o));
    if (s.win !== 1 || !deps.givePet) return ctx.reply({ suc: false }, "131115Star_get");
    const msgs = await deps.givePet(o, BW.star.pet, 1);
    const all = [...(o.pets ?? []), ...(o.storage ?? [])].filter((p) => p.race === BW.star.pet);
    if (!all.length) return ctx.reply({ suc: false }, "131115Star_get");
    s.win = 2;
    s.pet = Math.max(...all.map((p) => p.id));
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ suc: true }, "131115Star_get");
  });
  world.xt(`${H}.131115Star_buy`, async (ctx) => {
    const o = await deps.load(ctx);
    const s = star(rec(o));
    const k = int(ctx.params.index);
    if (k === 3) {
      if ((s.win ?? 0) > 0) return ctx.reply({ r: 0 }, "131115Star_buy");
      if (!pay(ctx, o, BW.star.buyWin)) return ctx.reply({ r: 101 }, "131115Star_buy");
      s.win = 1;
      await deps.save(o);
      return ctx.reply({ r: 1 }, "131115Star_buy");
    }
    const p = starPet(o);
    if (!p || k < 0 || k > 2 || ((s.fr ?? 0) >> k) & 1) return ctx.reply({ r: 0 }, "131115Star_buy");
    const st = stageOf(p, k);
    if (st >= 4) return ctx.reply({ r: 0 }, "131115Star_buy");
    if (!pay(ctx, o, BW.star.costs[k][st])) return ctx.reply({ r: 101 }, "131115Star_buy");
    const msgs = train(await deps.tables(), o, p, k);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ r: 1 }, "131115Star_buy");
  });
  for (const cmd of ["131115Star_level", "131115Star_genius", "131115Star_effort"]) world.xt(`${H}.${cmd}`, (ctx) => ctx.reply({}, cmd));
  addHandlerFight(world, "131115Star_fight", async (_ctx, owner) => {
    const o = owner as BlackWingOwner;
    const r = rec(o);
    const s = star(r);
    if ((s.win ?? 0) > 0) return "你已经战胜疾星了！";
    if (left(r, "starFight", BW.star.fights) <= 0) return "你今天的挑战次数已经用完了，明天再来吧！";
    spend(r, "starFight");
    await deps.save(o);
    return {
      race: BW.star.race,
      level: BW.star.level,
      onWin: (w) => {
        const sw = star(rec(w as BlackWingOwner));
        if (!sw.win) sw.win = 1;
        return [];
      },
    };
  });
  ["131115Star_level", "131115Star_genius", "131115Star_effort"].forEach((handler, k) =>
    addHandlerFight(world, handler, async (_ctx, owner) => {
      const o = owner as BlackWingOwner;
      const r = rec(o);
      const p = starPet(o);
      if (!p) return "你的背包里面还没有疾星喔！把疾星放入背包才能进行特训";
      if (((star(r).fr ?? 0) >> k) & 1 || stageOf(p, k) >= 4) return "你已经在这个活动里训练过这只疾星了，不能再次训练咯。";
      if (left(r, "starTrain", BW.star.trains) <= 0) return "你今天的特训次数已经用完了，明天再来吧！";
      spend(r, "starTrain");
      await deps.save(o);
      const id = p.id;
      return {
        race: BW.star.race,
        level: BW.star.foeLevels[Math.min(3, stageOf(p, k))],
        onWin: (w, t) => {
          const pw = (w.pets ?? []).find((x) => x.id === id);
          return pw ? train(t, w as BlackWingOwner, pw, k) : [];
        },
      };
    }),
  );

  // ================================================================== 开启六芒星阵
  const six = (r: BlackWingRec) => {
    const x = (r.six ??= {});
    if (x.day !== deps.today()) Object.assign(x, { day: deps.today(), round: 1, tstate: 0, pstate: [0, 0, 0, 0, 0, 0], time: 0, total: 0, start: 0 });
    x.pstate ??= [0, 0, 0, 0, 0, 0];
    x.round ??= 1;
    return x;
  };
  const elapsed = (x: NonNullable<BlackWingRec["six"]>) => (x.tstate === 1 ? Math.max(0, Math.floor((deps.now() - (x.start ?? 0)) / 1000)) : x.time ?? 0);
  const allRight = (p: number[]) => p.every((v, i) => v === i + 1);
  world.xt(`${H}.131122SAS_1`, async (ctx) => {
    const o = await deps.load(ctx);
    const x = six(rec(o));
    const first = !x.seen;
    if (first) {
      x.seen = true;
      await deps.save(o);
    }
    ctx.reply({ tstate: x.tstate ?? 0, pstate: x.pstate, round: x.round, rtime: elapsed(x), first }, "131122SAS_1");
  });
  world.xt(`${H}.131122SAS_2`, async (ctx) => {
    const o = await deps.load(ctx);
    const x = six(rec(o));
    if ((x.round ?? 1) <= BW.six.rounds && !x.tstate) {
      // Each 亚比 of a 系 other than its place's.
      x.pstate = x.pstate!.map((_, i) => {
        let v = 1 + Math.floor(rng() * 5);
        if (v >= i + 1) v++;
        return v;
      });
      x.tstate = 1;
      x.start = deps.now();
      x.time = 0;
      await deps.save(o);
    }
    ctx.reply({ pstate: x.pstate }, "131122SAS_2");
  });
  world.xt(`${H}.131122SAS_3`, async (ctx) => {
    const o = await deps.load(ctx);
    const x = six(rec(o));
    if (x.tstate === 1 && !allRight(x.pstate!)) {
      x.time = elapsed(x);
      x.tstate = 2;
      await deps.save(o);
    }
    ctx.reply({}, "131122SAS_3");
  });
  world.xt(`${H}.131122SAS_6`, async (ctx) => {
    const o = await deps.load(ctx);
    const x = six(rec(o));
    if (x.tstate === 2) {
      x.tstate = 1;
      x.start = deps.now() - (x.time ?? 0) * 1000;
      await deps.save(o);
    }
    ctx.reply({}, "131122SAS_6");
  });
  world.xt(`${H}.131122SAS_5`, async (ctx) => {
    const o = await deps.load(ctx);
    const x = six(rec(o));
    const round = x.round ?? 1;
    if (x.tstate !== 1 || !allRight(x.pstate!) || round > BW.six.rounds) return ctx.reply({ suc: false, time: 0, bn: [] }, "131122SAS_5");
    const time = elapsed(x);
    const msgs: Msg[] = [];
    const bn: Bonus[] = [];
    const n = Math.min(BW.six.crystals[round - 1], 9999 - have(o, BW.crystal));
    if (n > 0) {
      msgs.push(addItem(o, BW.crystal, n));
      bn.push({ type: 2, id: BW.crystal, num: n });
    }
    const pet = o.pets?.[0];
    if (pet && pet.level < 100) {
      msgs.push(...gainExp(await deps.tables(), pet, BW.six.exp[round - 1]).msgs);
      bn.push({ type: 101, id: -1, num: BW.six.exp[round - 1] });
    }
    x.total = (x.total ?? 0) + time;
    x.round = round + 1;
    x.tstate = 0;
    x.pstate = [0, 0, 0, 0, 0, 0];
    x.time = 0;
    await deps.save(o);
    const name = String((o as { name?: string }).name ?? ctx.player.name);
    const nick = String((o as { nick?: string }).nick ?? name);
    const row = { dd: name, nn: nick, r: round, t: x.total, day: deps.today() };
    await deps.update?.<(typeof row)[]>(BW.six.topKey, (all) =>
      [...(all ?? []).filter((e) => e.day === row.day && e.dd !== row.dd), row].sort((a, b) => b.r - a.r || a.t - b.t).slice(0, 1000),
    );
    send(ctx, msgs);
    ctx.reply({ suc: true, time, bn }, "131122SAS_5");
  });
  world.xt(`${H}.131122SAS_7`, async (ctx) => {
    const o = await deps.load(ctx);
    const x = six(rec(o));
    if (!pay(ctx, o, BW.six.resetPrice)) return ctx.reply({ res: 101 }, "131122SAS_7");
    Object.assign(x, { tstate: 0, pstate: [0, 0, 0, 0, 0, 0], time: 0, start: 0 });
    await deps.save(o);
    ctx.reply({ res: 1 }, "131122SAS_7");
  });
  world.xt(`${H}.131122SAS_4`, async (ctx) => {
    const o = await deps.load(ctx);
    const x = six(rec(o));
    const name = String((o as { name?: string }).name ?? ctx.player.name);
    const top = ((await deps.get?.<{ dd: string; nn: string; r: number; t: number; day: string }[]>(BW.six.topKey)) ?? []).filter((e) => e.day === deps.today());
    const i = top.findIndex((e) => e.dd === name);
    ctx.reply({ rank: i < 0 ? -1 : i + 1, round: Math.max(0, (x.round ?? 1) - 1), time: x.total ?? 0, top: top.map(({ dd, nn, r, t }) => ({ dd, nn, r, t })) }, "131122SAS_4");
  });
  addHandlerFight(world, "131122SAS_f", async (ctx, owner, t) => {
    const o = owner as BlackWingOwner;
    const x = six(rec(o));
    const i = int(ctx.params.index);
    const s = x.pstate![i];
    if (x.tstate !== 1 || s === undefined || s === i + 1 || s < 1) return "现在还不能和这只亚比战斗哦！";
    const race = BW.six.foes[s - 1] || earthFoe(t);
    return {
      race,
      level: BW.six.level,
      onWin: (w) => {
        const xw = six(rec(w as BlackWingOwner));
        if (xw.tstate !== 1) return [];
        let v = i + 1;
        if (rng() >= BW.six.rightChance) {
          v = 1 + Math.floor(rng() * 5);
          if (v >= i + 1) v++;
        }
        xw.pstate![i] = v;
        return [];
      },
    };
  });

  // ================================================================== 挑战星皇
  const king = (r: BlackWingRec) => (r.king ??= {});
  world.xt(`${H}.131122SOC_1`, async (ctx) => {
    const k = king(rec(await deps.load(ctx)));
    ctx.reply({ buff: k.buff ?? 0, hasbuy: !!k.buy, win: !!k.win }, "131122SOC_1");
  });
  world.xt(`${H}.131122SOC_2`, async (ctx) => {
    const o = await deps.load(ctx);
    const k = king(rec(o));
    const i = int(ctx.params.index);
    const need = BW.king.seals[i];
    if (need === undefined || ((k.buff ?? 0) >> i) & 1 || have(o, BW.crystal) < need) return ctx.reply({ suc: false }, "131122SOC_2");
    const msg = addItem(o, BW.crystal, -need);
    k.buff = (k.buff ?? 0) | (1 << i);
    await deps.save(o);
    ctx.reply(msg[1], msg[0]);
    ctx.reply({ suc: true }, "131122SOC_2");
  });
  world.xt(`${H}.131122SOC_3`, async (ctx) => {
    const o = await deps.load(ctx);
    const k = king(rec(o));
    if (k.buy) return ctx.reply({ res: 0 }, "131122SOC_3");
    if (!pay(ctx, o, BW.king.eggPrice)) return ctx.reply({ res: 101 }, "131122SOC_3");
    k.buy = true;
    const msgs: Msg[] = [];
    const bn: Bonus[] = [];
    egg(o, BW.king.egg, msgs, bn);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 1, bn }, "131122SOC_3");
  });
  world.xt(`${H}.131122SOC_4`, (ctx) => buyItems(ctx, "131122SOC_4", "res", BW.crystal, BW.king.crystalPrice, int(ctx.params.num)));
  addHandlerFight(world, "131122SOC_f", async (_ctx, owner) => {
    const o = owner as BlackWingOwner;
    const k = king(rec(o));
    if (k.win) return "你已经战胜星皇了！";
    const buff = k.buff ?? 0;
    const on = (i: number) => ((buff >> i) & 1) === 0;
    return {
      race: BW.king.race,
      level: BW.king.level,
      boss: on(0) || on(3) ? { stealEvery: on(0) ? 8 : undefined, fearEvery: on(3) ? 5 : undefined } : undefined,
      adjust: (b: Battle) => {
        if (on(1)) b.wild.timed.push({ who: "self", kind: "dodge", phys: 30, spec: 30, turns: 999, left: 999, from: "占星卜月" } as Live);
        if (on(2)) b.wild.timed.push({ who: "self", kind: "power", mult: 1.6, turns: 999, left: 999, from: "繁星噬夜" } as Live);
      },
      onWin: (w) => {
        king(rec(w as BlackWingOwner)).win = true;
        return eggNow(w as BlackWingOwner, BW.king.egg);
      },
    };
  });
}

/** A 土系 亚比 of the 2013 table for the 六芒星阵's 土 (BW.six.foes 0): the first of 系 5 with no next form. */
function earthFoe(t: PetTables): number {
  for (const [k, v] of Object.entries(t.species as Record<string, { a?: number; e?: number }>)) if (v.a === 5 && !v.e && Number(k) < 400) return Number(k);
  return 3;
}
