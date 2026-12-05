// The 宇宙职业联盟's 亚比协会 (December 2012) for the 2013 server: membership, the 亚比训练师 ranks with
// their 晋升条件, 晋升考验 and 晋升奖励, the 每日训练任务, and the 亚比训练师排行榜. The client is the era
// occupation/occupation_service (OccupationService, YabiOccupationClient), its panel occupation/
// taskpanel3 (TaskPanel3, YabiDailyTaskContainer, YabiDailyTaskConfig) with the task cards of
// occupation/taskpanel3icon1–6 (later uploads of June 2013, the only ones kept), and occupation/
// yabiunionrankpanel. TrainingExtension:
//
//   cm1024_1 {}        -> {is}                  a member (the service asks it at the start)
//   cm1024_2 {}        -> {res, bn}             入职: a member as 训练师学徒 (the rebuilt occupation/
//                                               introducepanel3 asks it), with 训练师护额 ("入职成为训练师
//                                               学徒获得")
//   cm1024_3 {}        -> {lv, test, kind, degree, stars, daily}   the rank (1 训练师学徒 … 6 首席训练师),
//                         the 晋升考验 (0 not taken, 1 taken, 2 passed), 拥有亚比种类, 亚比最高等级,
//                         亚比最高天赋 (no rank asks it: 0), and the day's three tasks
//                         "i0:i1:i2:s0:s1:s2:all:level": each task's card (Icon<level>_<i>), its state
//                         (0 to take, 1 taken, 2 done, 3 its 奖励 taken), the 每日大奖 (3 taken), the
//                         rank the cards are of
//   cm1024_4 {index}   -> {res}                 a task (0–2) taken
//   cm1024_5 {}        -> {res}                 the 晋升考验 taken ("接受考验"), the 晋升条件 met
//   cm1024_6 {}        -> {res, bn}             晋升: the 条件 met and the 考验 passed; the 晋升奖励
//   cm1024_7 {index}   -> {bn}                  a done task's 奖励
//   cm1024_8 {}        -> {bn}                  the 每日大奖, the three tasks' 奖励 taken
//   cm1024_r1 … r6 {}  -> {rank, myRank, myNum} the 排行榜: r1 满级亚比 (Lv100), r2 亚比种类; r3/r4 their
//                         growth this week; r5/r6 the rows about one's own place. A row {dd, un, num,
//                         lv, other}: the name (for the 信息卡), the name shown, the count, the rank,
//                         and in the growth lists the whole count (拥有亚比总种类), else the change
//                         of place (none kept: 0)
//
// The other three 协会 (AvocationExtension, the 2013 OccupationClient), joined by their quests (动物协会 1909, 冒险协会
// 1980, 酷玩协会 2105: tools/task_supplement_2012.py), whose scripts end with 69_1:
//   69_1 {id}            -> {id, res}          joined (its quest begun or done)
//   69_2 {}              -> {idList}           "type=bonus#…": those joined (bonus 0: nothing waiting)
//   69_6 {id}            -> {score, gift}      the 职业积分 and each level's gift ("0#1#…": 1 taken)
//   69_9 {avId, level}   -> {bn}               a level's gift (level: 0 the first), its 积分 reached
//   69_3 {id}            -> {task}             the 悬赏 cards "state=taskId#…": -1 to take, 0 taken, -2 done
//                                              (its 奖励 waiting), -3 its 奖励 taken
//   69_4 {avId, taskId}  -> {res}              a card taken (1; 2 when already done)
//   69_5 {avId}          -> {state, bn}        the done cards' 奖励 and their 积分
//   69_10 {id}           -> {}                 the card taken given up
//   69_8 {id, num}       -> {suc, score}       动物协会: grown animals (race id) given away for 晶豆 (DonateMoneyHelper's
//                                              table), three a day ("每天最多只能捐献三只动物哦!": -1)
// 联盟建设 (the 职业 rooms 魔力工坊, 制衣间 and 科技厨房 of 2010: occupationwork/occupationworkservice and its three
// files, whose talks the later client keeps; DailyTaskExtension, the 2013 OccupationWorkClient):
//   67_7 {wid}           -> {wid, res}         that work may be done today (WORK_IDS; once a day each)
//   67_8 {wid}           -> {wid, state, bn}   its pay, after its 60 seconds (the client counts them), once
// The panels are their later copies: the 冒险协会's and 酷玩协会's (2016: 悬赏榜 and 等级成长), the 动物协会's (2018, rebuilt
// with the 悬赏榜 and 等级成长 it holds but no longer shows, beside its grown animals given away: rebuild/src/
// zoounionpanel). What the client fixes: the levels' 积分 (their LevelHelper), the gifts' pictures (their McLevel: each
// 协会's 套装, 仔仔, 皮皮 and 游游 and their 饼干, 汽水 and 糖果, 晶币 and 经验), the one 悬赏 card kept (酷玩协会's 27: 路比跳音符 5000分, 700 晶币, 1000 经验, 3 积分).
// RECONSTRUCTED: the 晶币 and 经验 of the gifts that show no figure, which of the 冒险协会's 套装 each
// picture is, that a card may be done once a day, that the gifts' 亚比 come at Lv1 into the bag (else the 仓库).
//
// What the client fixes: the six ranks and their 晋升条件 (TaskPanel3.conditionArr: 拥有亚比种类 5, 10,
// 15 + Lv40, 20 + Lv60, 30 + Lv100), the 晋升考验 of each (the panel's mcDetail: 去艾夕区冰河瀑布捕捉1只
// 库多兽; 去艾夕区冰雕广场捕捉1只绅士企鹅; 去星光游乐场战胜守护者星光角斗士1次, twice; SSS评价通过简单难度
// 幻影冰宫副本; 首席训练师's "暂未开放"), the 晋升奖励 (mcBonus, and UpgradeBonusPanel's 亚比协会套装),
// the cards' tasks and 奖励 (100 晶币 and 200 经验 a task at the first rank, 100 more of each a rank),
// the 每日大奖 (mcPicture). The 2012 server is lost. RECONSTRUCTED: which three tasks a day (at random,
// among those this world has: 家里挑战, 擂台 and 天赋重组 are not in it), that a task is done
// once its count grows after it is taken (tally.ts; a catch anywhere, a 副本 by any rating), that
// 家园修炼 and 亚比提高班 are both the HELLO's 亚比训练 (RobotExtension 2-15: the 亚比训练室 shows the 亚比
// in it), that 游戏王亚比特训 is any mini game played to its end, the items' counts (1), 经验 to the
// first 亚比 (as the other 奖励 of 经验), the 排行榜's week (from Monday). The 每日大奖 of 首席训练师
// also shows 88 of a red crystal no table names: left out.

import { gainExp, type Msg } from "./battle.ts";
import { MONEY_MAX } from "./money.ts";
import type { PetOwner, PetTables } from "./pets.ts";
import type { World, XtContext } from "./server.ts";
import { tallyFrom, tallyOf } from "./tally.ts";

const T = "TrainingExtension";
const AV = "AvocationExtension";
const DT = "DailyTaskExtension";
const RANK_KEY = "yabiunion/rank";

export type Goal =
  | { k: "catch"; race: number }
  | { k: "exp"; least: number }
  | { k: "train" }
  | { k: "surf" }
  | { k: "game" }
  | { k: "evfruit" }
  | { k: "boss"; name: string }
  | { k: "tower"; floor: number; team?: boolean }
  | { k: "fb"; id: number; mode: number; sss?: boolean }
  /** 模拟对战第N层训练官: that floor's 选手 beaten (virtualfight.ts). */
  | { k: "vfight"; floor: number }
  | { k: "gamescore"; game: string; mark: number }
  /** Not in this world: never drawn. */
  | { k: "lost"; what: string };

type Prize = { exp?: number; coins?: number; items?: [type: number, id: number, num: number][] };

const C = (race: number): Goal => ({ k: "catch", race });
const B = (name: string): Goal => ({ k: "boss", name });
const SURF: Goal = { k: "surf" };
const GAME: Goal = { k: "game" };
const TRAIN: Goal = { k: "train" };
const FB = (id: number, mode: number): Goal => ({ k: "fb", id, mode });
const LOST = (what: string): Goal => ({ k: "lost", what });
const VF = (floor: number): Goal => ({ k: "vfight", floor });

/** The 亚比协会's tables (TaskPanel3, taskpanel3icon<rank>'s cards Icon<rank>_<i>, in their order). */
export const YABI = {
  titles: ["训练师学徒", "见习训练师", "先锋训练师", "精英训练师", "训练师队长", "首席训练师"],
  top: 6,
  /** TaskPanel3.conditionArr: 拥有亚比种类 (kind), 亚比最高等级 (degree); 首席训练师 none (not open). */
  conditions: [{ kind: 5 }, { kind: 10 }, { kind: 15, degree: 40 }, { kind: 20, degree: 60 }, { kind: 30, degree: 100 }] as { kind: number; degree?: number }[],
  /** The 晋升考验 of each rank (mcCondition.mcDetail). */
  tests: [C(61), C(253), B("星光角斗士"), B("星光角斗士"), { k: "fb", id: 0, mode: 0, sss: true }] as Goal[],
  /** 入职成为训练师学徒: 训练师护额. */
  join: [[0, 1845, 1]] as [number, number, number][],
  /** The 晋升奖励 from each rank to the next (mcBonus; UpgradeBonusPanel: 靴, 裤, 头发, 铠甲). */
  promote: [
    { exp: 2000, coins: 2000, items: [[0, 1848, 1]] },
    { exp: 3500, coins: 3000, items: [[0, 1847, 1]] },
    { exp: 5000, coins: 4000, items: [[2, 68, 1], [2, 506, 1]] },
    { exp: 7000, coins: 6000, items: [[0, 1844, 1]] },
    { exp: 9000, coins: 8000, items: [[0, 1846, 1]] },
  ] as Prize[],
  /** The 每日大奖 by the cards' rank (mcPicture). */
  allDaily: [
    { exp: 4000, coins: 500 },
    { exp: 4500, items: [[2, 506, 1]] },
    { exp: 5000, coins: 1500 },
    { exp: 5500, items: [[2, 68, 1]] },
    { exp: 6000, coins: 2500 },
    { coins: 3000 },
  ] as Prize[],
  /** A task's 奖励 at a rank: 晶币 and 经验 (the cards: 100 and 200 at 训练师学徒, 100 more of each a rank). */
  taskPrize: (lv: number): Prize => ({ coins: 100 * lv, exp: 100 * (lv + 1) }),
  /** The cards of each rank, Icon<rank>_<i> (VF(n): 模拟对战第n层训练官, the card's words). */
  daily: [
    // 小冰犬, 小花苞, 半沙之子, 火丁, 乌拉; 分配1次经验, 冲浪, 游戏王亚比特训, 亚比提高班, 家园修炼
    [C(43), C(22), C(19), C(46), C(67), { k: "exp", least: 1 }, SURF, GAME, TRAIN, TRAIN],
    // 炎蘑菇, 小冰犬, 小花苞, 半沙之子, 毛毛球, 乌羽, 大眼仔, 闪光河豚, 克林; 2000以上经验 …
    [C(13), C(43), C(22), C(19), C(52), C(166), C(157), C(16), C(49), { k: "exp", least: 2000 }, SURF, GAME, TRAIN, TRAIN],
    // 依灵, 毛毛球, 乌羽, 闪光河豚, 嘟嘟, 小木龙, 七彩小丑, 绅士企鹅, 沙克; 5000以上经验 …
    [C(25), C(52), C(166), C(16), C(151), C(172), C(175), C(253), C(282), { k: "exp", least: 5000 }, SURF, GAME, TRAIN, TRAIN],
    [B("冰拳艾司"), B("星光角斗士"), B("伊莎女王"), B("蓝鹰斗士"), B("歌拉迪"), VF(3), { k: "exp", least: 8000 },
      C(25), C(151), C(172), C(253), C(282), LOST("家里挑战"), LOST("天赋重组"), { k: "evfruit" }, SURF],
    [B("冰拳艾司"), B("星光角斗士"), B("木面侠"), B("沙麒麟"), B("火花龙"), B("摩格"), B("法拉帝"), B("夜眼风魔"), VF(8),
      { k: "tower", floor: 10 }, { k: "tower", floor: 15 }, { k: "tower", floor: 10, team: true }, FB(0, 0), FB(1, 0), FB(2, 0), FB(3, 0), LOST("天赋重组"), SURF],
    [B("木面侠"), B("沙麒麟"), B("火花龙"), B("神罗麦提"), B("金刚库巴"), B("合金猛将"), B("利刺大黄蜂"), B("远古灵龟"), B("岩波斗魂者"),
      VF(15), { k: "tower", floor: 20 }, { k: "tower", floor: 10, team: true }, LOST("擂台"), FB(0, 1), FB(1, 1), FB(2, 1), FB(3, 1),
      LOST("天赋重组"), SURF],
  ] as Goal[][],
  /** The day's tasks. */
  perDay: 3,
  /** The 排行榜's rows shown (the whole lists). */
  rankRows: 100,
};

/** The 协会 joined by quests: their quests (OccupationType 0 动物, 1 冒险, 2 酷玩). */
export const UNION_QUESTS: Record<number, number> = { 0: 1909, 1: 1980, 2: 2105 };
const S = (id: number): [number, number, number] => [0, id, 1];
const I = (id: number): [number, number, number] => [2, id, 1];
/** The 等级成长 of the 动物协会 (0), the 冒险协会 (1) and the 酷玩协会 (2): each level's 积分 (LevelHelper) and gift
 * (McLevel). The 动物协会's are in its 2018 panel's code and art, which no longer show them (taskpanel0: LevelHelper,
 * McLevel; the tutorial film of 加入动物协会 pictures the same); its 套装 are the six pieces of 1026–1031, whose
 * icons (skinicon) are the pictures, and its sweets those that make 仔仔 霹雳仔仔 and 雷霆仔仔 (areafuncs.ts). */
export const UNION_LEVELS: Record<number, { at: number; prize: Prize & { pet?: number } }[]> = {
  0: [
    { at: 0, prize: { items: [S(1026)] } }, // 脚印羽毛帽
    { at: 3, prize: { items: [S(1031)] } }, // 金色脚印腰带
    { at: 6, prize: { items: [S(1030)] } }, // 七彩羽毛
    { at: 9, prize: { items: [S(1027), S(1029)] } }, // 天蓝小皮衣, 脚印暖棉鞋
    { at: 13, prize: { pet: 679 } }, // 仔仔
    { at: 16, prize: { coins: 2000, exp: 2000 } },
    { at: 19, prize: { coins: 2000, exp: 2000, items: [S(1028)] } }, // 蓝色小皮裤
    { at: 22, prize: { items: [I(475)] } }, // 霹雳饼干
    { at: 27, prize: { coins: 3000, exp: 3000 } },
    { at: 32, prize: { coins: 4000, exp: 4000 } },
    { at: 36, prize: { items: [I(490)] } }, // 雷霆饼干
    { at: 88, prize: { coins: 5000, exp: 5000 } },
  ],
  1: [
    { at: 0, prize: { items: [S(1075)] } }, // 皮革飞行眼镜
    { at: 4, prize: { items: [S(1080)] } }, // 冒险家勋章
    { at: 8, prize: { items: [S(1076)] } }, // 黄金爆炸头
    { at: 14, prize: { items: [S(1077), S(1079)] } }, // 异星冒险外套, 复古登山长靴
    { at: 18, prize: { pet: 694 } }, // 皮皮
    { at: 28, prize: { coins: 2000, exp: 2000 } },
    { at: 32, prize: { coins: 2000, exp: 2000, items: [S(1078)] } }, // 酷酷冒险裤
    { at: 36, prize: { items: [I(477)] } }, // 旋风汽水
    { at: 44, prize: { coins: 3000, exp: 3000 } },
    { at: 50, prize: { coins: 4000, exp: 4000 } },
    { at: 68, prize: { items: [I(491)] } }, // 铁拳汽水
    { at: 136, prize: { coins: 5000, exp: 5000 } },
  ],
  2: [
    { at: 0, prize: { items: [S(1136)] } }, // 酷玩数码镜
    { at: 3, prize: { items: [S(1137)] } }, // 酷玩律动蓝发
    { at: 6, prize: { items: [S(1141)] } }, // 酷玩数码手柄
    { at: 9, prize: { items: [S(1138), S(1140)] } }, // 酷玩电动上衣, 酷玩游戏鞋
    { at: 12, prize: { pet: 754 } }, // 游游
    { at: 15, prize: { coins: 2000, exp: 2000 } },
    { at: 18, prize: { coins: 2000, exp: 2000, items: [S(1139)] } }, // 酷玩电动裤
    { at: 23, prize: { items: [I(492)] } }, // 摩托糖果
    { at: 56, prize: { coins: 3000, exp: 3000 } },
    { at: 60, prize: { coins: 4000, exp: 4000 } },
    { at: 66, prize: { items: [I(514)] } }, // 利尾糖果
  ],
};
/** The 悬赏 cards kept (taskpanel<n>res<card>), by 协会: the deed, the 奖励, the 积分. */
export const UNION_BOUNTY: Record<number, { id: number; goal: Goal; prize: Prize; points: number }[]> = {
  2: [{ id: 27, goal: { k: "gamescore", game: "gameLubiJump", mark: 5000 }, prize: { coins: 700, exp: 1000 }, points: 3 }],
};
/** 联盟建设's work (the rooms' OccupationWorkType): 机工魔导师 11 高能发动机, 12 机械零件; 星际艺人 13 彩旗, 14 服饰;
 * 太空料理师 15 烤肉, 16 蔬菜沙拉. Each once a day (their talks: "今天已经不用再做高能发动机了！你明天再来帮忙吧。"). */
export const WORK_IDS = [11, 12, 13, 14, 15, 16];
/** What a work pays ("这是联盟对你的奖励。": no figure survives). RECONSTRUCTED. */
export const WORK_PRIZE: Prize = { coins: 200, exp: 200 };
/** 动物协会's 捐献: 晶豆 for a grown animal (DonateMoneyHelper: ids, jingdous), three a day. */
const DONATE_IDS = [1, 11, 22, 3, 2, 12, 14, 15, 17, 18, 21, 28, 44, 6, 16, 20, 23, 25, 26, 27, 29, 33, 34, 37, 39, 4, 8, 7, 45, 9, 13, 24, 30, 40, 10, 19, 35, 36, 38, 41, 42, 43, 5, 31, 32, 46, 47];
const DONATE_JINGDOU = [30, 30, 30, 150, 30, 30, 30, 30, 30, 30, 30, 30, 30, 60, 60, 60, 60, 60, 60, 60, 60, 60, 60, 60, 60, 150, 150, 60, 60, 100, 100, 100, 100, 100, 150, 150, 150, 150, 150, 150, 150, 150, 300, 200, 200, 200, 200];
export const DONATE_VALUE: Record<number, number> = Object.fromEntries(DONATE_IDS.map((id, i) => [id, DONATE_JINGDOU[i]]));
export const DONATE_PER_DAY = 3;
/** A grown animal of the 动物仓库 (zoo.ts MATURE_BASE + race, type 12). */
const MATURE = 20000;

export interface YabiRec {
  /** 1 训练师学徒 … 6 首席训练师. */
  lv: number;
  /** The 晋升考验: 0 not taken, 1 taken, 2 passed; testAt the count it was taken at. */
  test: number;
  testAt?: number;
  /** The day's tasks: the day, their cards, states, counts when taken, the 每日大奖 (3 taken), the cards' rank. */
  day?: string;
  idx?: number[];
  st?: number[];
  at?: number[];
  all?: number;
  dlv?: number;
}
export interface UnionsRec {
  yabi?: YabiRec;
  /** The other 协会 joined (0 动物, 1 冒险, 2 酷玩). */
  joined?: number[];
  /** 职业积分 and the level gifts taken (bits), by 协会. */
  score?: Record<string, number>;
  gifts?: Record<string, number>;
  /** The 悬赏 card being done or done, by 协会: the card, its state (0 taken, -2 done, -3 奖励 taken), its count when taken, the day. */
  bounty?: Record<string, { id: number; st: number; at: number; day: string }>;
  /** 动物协会: animals given away today. */
  donated?: { day: string; n: number };
  /** 联盟建设: the day's work begun (67_7) and done (67_8), by work. */
  work?: { day: string; started: number[]; done: number[] };
}
export interface UnionOwner extends PetOwner {
  name: string;
  score?: number;
  jingdou?: number;
  tasks?: Record<string, { st: number }>;
  items?: Record<string, Record<string, number>>;
  unions?: UnionsRec;
  bossWins?: Record<string, number>;
  tally?: Record<string, number>;
}
export interface RankRow {
  lv: number;
  kinds: number;
  full: number;
  /** The week (its Monday) and the counts first seen in it. */
  wk: string;
  k0: number;
  f0: number;
}
export interface UnionDeps {
  load(ctx: XtContext): Promise<UnionOwner>;
  save(o: UnionOwner): Promise<void>;
  today(): string;
  tables(): Promise<PetTables>;
  rng?: () => number;
  /** The 排行榜 (a shared record). */
  get?<T>(key: string): Promise<T | undefined>;
  update?<T>(key: string, f: (v: T | undefined) => T): Promise<unknown>;
  /** A 亚比 given at Lv1, into the bag or the 仓库: its replies (game.ts givePetTo). */
  givePet?(o: UnionOwner, race: number): Promise<Msg[]>;
}

type Bonus = { type: number; id: number; num: number };
const int = (v: unknown) => Math.trunc(Number(v) || 0);

/** How many times the goal's deed has been done (the counts only grow). */
export function goalCount(o: UnionOwner, g: Goal): number {
  switch (g.k) {
    case "catch":
      return tallyOf(o, `catch:${g.race}`);
    case "exp":
      return tallyOf(o, `exp:${g.least}`);
    case "train":
    case "surf":
    case "game":
    case "evfruit":
      return tallyOf(o, g.k);
    case "boss":
      return o.bossWins?.[g.name] ?? 0;
    case "tower":
      return tallyFrom(o, g.team ? "ttower:" : "tower:", g.floor);
    case "fb":
      return tallyOf(o, `${g.sss ? "fbsss" : "fb"}:${g.id}:${g.mode}`);
    case "gamescore":
      return tallyOf(o, `game:${g.game}:${g.mark}`);
    case "vfight":
      return tallyOf(o, `vfight:${g.floor}`);
    default:
      return 0;
  }
}

/** 拥有亚比种类 (the species of the bag and the 仓库) and 亚比最高等级; 满级亚比 (Lv100) for the 排行榜. */
export function petCounts(o: UnionOwner): { kinds: number; degree: number; full: number } {
  const all = [...(o.pets ?? []), ...(o.storage ?? [])];
  return {
    kinds: new Set(all.map((p) => p.race)).size,
    degree: all.reduce((m, p) => Math.max(m, p.level), 0),
    full: all.filter((p) => p.level >= 100).length,
  };
}

/** The 晋升条件 of the rank met. */
export function conditionsMet(o: UnionOwner, lv: number): boolean {
  const c = YABI.conditions[lv - 1];
  if (!c) return false;
  const { kinds, degree } = petCounts(o);
  return kinds >= c.kind && (c.degree === undefined || degree >= c.degree);
}

/** The Monday of a day ("2013-01-24" -> "2013-01-21"). */
export function weekOf(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  const t = Date.UTC(y, (m || 1) - 1, d || 1);
  const back = (new Date(t).getUTCDay() + 6) % 7;
  return new Date(t - back * 86_400_000).toISOString().slice(0, 10);
}

function drawDaily(lv: number, rng: () => number): number[] {
  const pool = YABI.daily[lv - 1].map((g, i) => (g.k === "lost" ? -1 : i)).filter((i) => i >= 0);
  const out: number[] = [];
  while (out.length < YABI.perDay && pool.length) out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  return out;
}

/** The member's record, its day's tasks drawn and the tasks and 考验 done since checked. */
export function yabiOf(o: UnionOwner, today: string, rng: () => number): YabiRec | undefined {
  const y = o.unions?.yabi;
  if (!y) return undefined;
  y.lv = Math.max(1, Math.min(YABI.top, int(y.lv) || 1));
  y.test = int(y.test);
  if (y.day !== today || !y.idx || y.idx.length !== YABI.perDay) {
    y.day = today;
    y.dlv = y.lv;
    y.idx = drawDaily(y.lv, rng);
    while (y.idx.length < YABI.perDay) y.idx.push(0);
    y.st = [0, 0, 0];
    y.at = [0, 0, 0];
    y.all = 0;
  }
  const cards = YABI.daily[(y.dlv ?? y.lv) - 1];
  for (let i = 0; i < YABI.perDay; i++) {
    const g = cards[y.idx[i]];
    if (y.st![i] === 1 && g && goalCount(o, g) > (y.at![i] ?? 0)) y.st![i] = 2;
  }
  const test = YABI.tests[y.lv - 1];
  if (y.test === 1 && test && goalCount(o, test) > (y.testAt ?? 0)) y.test = 2;
  return y;
}

export const dailyString = (y: YabiRec) => [...y.idx!, ...y.st!, y.all ?? 0, y.dlv ?? y.lv].join(":");

/** A prize given: 晶币, 经验 to the first 亚比 (below Lv100), items and clothes, a 亚比 (deps.givePet). */
async function give(o: UnionOwner, p: Prize & { pet?: number }, deps: UnionDeps, msgs: Msg[]): Promise<Bonus[]> {
  const bn: Bonus[] = [];
  if (p.coins) {
    o.score = Math.min(MONEY_MAX, (o.score ?? 0) + p.coins);
    msgs.push(["onScoreUpdated", { score: o.score }]);
    bn.push({ type: 100, id: -1, num: p.coins });
  }
  const pet = o.pets?.[0];
  if (p.exp && pet && pet.level < 100) {
    msgs.push(...gainExp(await deps.tables(), pet, p.exp).msgs);
    bn.push({ type: 101, id: -1, num: p.exp });
  }
  for (const [type, id, num] of p.items ?? []) {
    const box = ((o.items ??= {})[String(type)] ??= {});
    // Clothes are had once.
    if (type === 0 && box[String(id)]) continue;
    box[String(id)] = type === 0 ? 1 : (box[String(id)] ?? 0) + num;
    msgs.push(["onAmountUpdated", { amount: `${type}_${id}_0_${num}` }]);
    bn.push({ type, id, num });
  }
  if (p.pet && deps.givePet) {
    msgs.push(...(await deps.givePet(o, p.pet)));
    bn.push({ type: 5, id: p.pet, num: 1 });
  }
  return bn;
}

export function installUnions(world: World, deps: UnionDeps): void {
  const rng = deps.rng ?? Math.random;
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [cmd, body] of msgs) ctx.reply(body, cmd);
  };
  const member = async (ctx: XtContext) => {
    const o = await deps.load(ctx);
    return { o, y: yabiOf(o, deps.today(), rng) };
  };
  /** The member's row of the 排行榜, kept up to date. */
  const ranked = async (o: UnionOwner, y: YabiRec | undefined) => {
    if (!y || !deps.update) return;
    const { kinds, full } = petCounts(o);
    const wk = weekOf(deps.today());
    await deps.update<Record<string, RankRow>>(RANK_KEY, (all) => {
      const rows = { ...(all ?? {}) };
      const was = rows[o.name];
      rows[o.name] = was && was.wk === wk ? { ...was, lv: y.lv, kinds, full } : { lv: y.lv, kinds, full, wk, k0: kinds, f0: full };
      return rows;
    });
  };

  world.xt(`${T}.cm1024_1`, async (ctx) => {
    const { o, y } = await member(ctx);
    if (y) await deps.save(o);
    ctx.reply({ is: !!y }, "cm1024_1");
  });
  world.xt(`${T}.cm1024_2`, async (ctx) => {
    const o = await deps.load(ctx);
    if (o.unions?.yabi) return ctx.reply({ res: 0 }, "cm1024_2");
    (o.unions ??= {}).yabi = { lv: 1, test: 0 };
    const msgs: Msg[] = [];
    const bn = await give(o, { items: YABI.join }, deps, msgs);
    const y = yabiOf(o, deps.today(), rng);
    await deps.save(o);
    await ranked(o, y);
    send(ctx, msgs);
    ctx.reply({ res: 1, bn }, "cm1024_2");
  });
  world.xt(`${T}.cm1024_3`, async (ctx) => {
    const { o, y } = await member(ctx);
    if (!y) return ctx.reply({ lv: 0, test: 0, kind: 0, degree: 0, stars: 0, daily: "0:0:0:0:0:0:0:1" }, "cm1024_3");
    await deps.save(o);
    await ranked(o, y);
    const { kinds, degree } = petCounts(o);
    ctx.reply({ lv: y.lv, test: y.test, kind: kinds, degree, stars: 0, daily: dailyString(y) }, "cm1024_3");
  });
  world.xt(`${T}.cm1024_4`, async (ctx) => {
    const { o, y } = await member(ctx);
    const i = int(ctx.params.index);
    if (!y || i < 0 || i >= YABI.perDay || y.st![i] !== 0) return ctx.reply({ res: 0 }, "cm1024_4");
    const g = YABI.daily[(y.dlv ?? y.lv) - 1][y.idx![i]];
    y.st![i] = 1;
    y.at![i] = g ? goalCount(o, g) : 0;
    await deps.save(o);
    ctx.reply({ res: 1 }, "cm1024_4");
  });
  world.xt(`${T}.cm1024_5`, async (ctx) => {
    const { o, y } = await member(ctx);
    const test = y ? YABI.tests[y.lv - 1] : undefined;
    if (!y || !test || y.test !== 0 || !conditionsMet(o, y.lv)) return ctx.reply({ res: 0 }, "cm1024_5");
    y.test = 1;
    y.testAt = goalCount(o, test);
    await deps.save(o);
    ctx.reply({ res: 1 }, "cm1024_5");
  });
  world.xt(`${T}.cm1024_6`, async (ctx) => {
    const { o, y } = await member(ctx);
    if (!y || y.lv >= YABI.top || y.test !== 2 || !conditionsMet(o, y.lv)) return ctx.reply({ res: 0 }, "cm1024_6");
    const prize = YABI.promote[y.lv - 1];
    y.lv += 1;
    y.test = 0;
    delete y.testAt;
    const msgs: Msg[] = [];
    const bn = await give(o, prize, deps, msgs);
    await deps.save(o);
    await ranked(o, y);
    send(ctx, msgs);
    ctx.reply({ res: 1, bn }, "cm1024_6");
  });
  world.xt(`${T}.cm1024_7`, async (ctx) => {
    const { o, y } = await member(ctx);
    const i = int(ctx.params.index);
    if (!y || i < 0 || i >= YABI.perDay || y.st![i] !== 2) return ctx.reply({ bn: [] }, "cm1024_7");
    y.st![i] = 3;
    const msgs: Msg[] = [];
    const bn = await give(o, YABI.taskPrize(y.dlv ?? y.lv), deps, msgs);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ bn }, "cm1024_7");
  });
  world.xt(`${T}.cm1024_8`, async (ctx) => {
    const { o, y } = await member(ctx);
    if (!y || y.all === 3 || y.st!.some((s) => s !== 3)) return ctx.reply({ bn: [] }, "cm1024_8");
    y.all = 3;
    const msgs: Msg[] = [];
    const bn = await give(o, YABI.allDaily[(y.dlv ?? y.lv) - 1], deps, msgs);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ bn }, "cm1024_8");
  });

  // 亚比训练师排行榜.
  const lists: Record<string, { by: "full" | "kinds"; growth?: boolean; mine?: boolean }> = {
    r1: { by: "full" },
    r2: { by: "kinds" },
    r3: { by: "full", growth: true },
    r4: { by: "kinds", growth: true },
    r5: { by: "full", mine: true },
    r6: { by: "kinds", mine: true },
  };
  for (const [cmd, how] of Object.entries(lists)) {
    world.xt(`${T}.cm1024_${cmd}`, async (ctx) => {
      const { o, y } = await member(ctx);
      if (y) await deps.save(o);
      await ranked(o, y);
      const all = (await deps.get?.<Record<string, RankRow>>(RANK_KEY)) ?? {};
      const wk = weekOf(deps.today());
      const total = (r: RankRow) => (how.by === "full" ? r.full : r.kinds);
      const num = (r: RankRow) => {
        if (!how.growth) return total(r);
        return r.wk === wk ? Math.max(0, total(r) - (how.by === "full" ? r.f0 : r.k0)) : 0;
      };
      // other: in the growth lists the whole count (拥有亚比总种类), else the change of place (none kept).
      const rows = Object.entries(all)
        .map(([name, r]) => ({ dd: name, un: name, num: num(r), lv: r.lv, other: how.growth ? total(r) : 0 }))
        .sort((a, b) => b.num - a.num || a.dd.localeCompare(b.dd));
      const at = rows.findIndex((r) => r.dd === o.name);
      if (how.mine) {
        // The rows about one's own place (the panel counts their places from the whole list's).
        const from = Math.max(0, at - 4);
        return ctx.reply({ rank: at < 0 ? [] : rows.slice(from, from + 10) }, `cm1024_${cmd}`);
      }
      const mine = at >= 0 ? rows[at] : undefined;
      ctx.reply({ rank: rows.slice(0, YABI.rankRows), myRank: at >= 0 ? at + 1 : 0, myNum: mine ? mine.num : 0 }, `cm1024_${cmd}`);
    });
  }

  // ---------------------------------------------------------------- 动物协会, 冒险协会, 酷玩协会
  const joined = (o: UnionOwner) => (o.unions?.joined ?? []).filter((t) => UNION_QUESTS[t] !== undefined);
  const isIn = (o: UnionOwner, t: number) => joined(o).includes(t);
  world.xt(`${AV}.69_2`, async (ctx) => {
    const o = await deps.load(ctx);
    ctx.reply({ idList: joined(o).map((t) => `${t}=0`).join("#") }, "69_2");
  });
  world.xt(`${AV}.69_1`, async (ctx) => {
    const o = await deps.load(ctx);
    const t = int(ctx.params.id);
    const q = UNION_QUESTS[t];
    // Its quest begun (its last talk sends this) or done.
    const st = q !== undefined ? o.tasks?.[q]?.st : undefined;
    if (q === undefined || (st !== 0 && st !== 1)) return ctx.reply({ id: t, res: 0 }, "69_1");
    if (!isIn(o, t)) {
      ((o.unions ??= {}).joined ??= []).push(t);
      await deps.save(o);
    }
    ctx.reply({ id: t, res: 1 }, "69_1");
  });
  const levels = (t: number) => UNION_LEVELS[t] ?? [];
  world.xt(`${AV}.69_6`, async (ctx) => {
    const o = await deps.load(ctx);
    const t = int(ctx.params.id);
    const taken = o.unions?.gifts?.[t] ?? 0;
    ctx.reply({ score: o.unions?.score?.[t] ?? 0, gift: levels(t).map((_, i) => (taken >> i) & 1).join("#") }, "69_6");
  });
  world.xt(`${AV}.69_9`, async (ctx) => {
    const o = await deps.load(ctx);
    const t = int(ctx.params.avId);
    const i = int(ctx.params.level);
    const lv = levels(t)[i];
    const u = (o.unions ??= {});
    const taken = u.gifts?.[t] ?? 0;
    if (!isIn(o, t) || !lv || (taken >> i) & 1 || (u.score?.[t] ?? 0) < lv.at) return ctx.reply({ bn: [] }, "69_9");
    (u.gifts ??= {})[t] = taken | (1 << i);
    const msgs: Msg[] = [];
    const bn = await give(o, lv.prize, deps, msgs);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ bn }, "69_9");
  });
  /** The card being done: its state brought up to date (a new day: none). */
  const bountyOf = (o: UnionOwner, t: number) => {
    const b = o.unions?.bounty?.[t];
    if (!b || b.day !== deps.today()) return undefined;
    const card = UNION_BOUNTY[t]?.find((c) => c.id === b.id);
    if (card && b.st === 0 && goalCount(o, card.goal) > b.at) b.st = -2;
    return b;
  };
  world.xt(`${AV}.69_3`, async (ctx) => {
    const o = await deps.load(ctx);
    const t = int(ctx.params.id);
    const b = bountyOf(o, t);
    await deps.save(o);
    const task = (UNION_BOUNTY[t] ?? []).map((c) => `${b && b.id === c.id ? b.st : b ? -3 : -1}=${c.id}`).join("#");
    ctx.reply({ task }, "69_3");
  });
  world.xt(`${AV}.69_4`, async (ctx) => {
    const o = await deps.load(ctx);
    const t = int(ctx.params.avId);
    const card = UNION_BOUNTY[t]?.find((c) => c.id === int(ctx.params.taskId));
    if (!isIn(o, t) || !card || bountyOf(o, t)) return ctx.reply({ res: 0 }, "69_4");
    ((o.unions ??= {}).bounty ??= {})[t] = { id: card.id, st: 0, at: goalCount(o, card.goal), day: deps.today() };
    await deps.save(o);
    ctx.reply({ res: 1 }, "69_4");
  });
  world.xt(`${AV}.69_10`, async (ctx) => {
    const o = await deps.load(ctx);
    const t = int(ctx.params.id);
    const b = bountyOf(o, t);
    if (b && b.st === 0) delete o.unions!.bounty![t];
    await deps.save(o);
    ctx.reply({}, "69_10");
  });
  world.xt(`${AV}.69_5`, async (ctx) => {
    const o = await deps.load(ctx);
    const t = int(ctx.params.avId);
    const b = bountyOf(o, t);
    const card = b ? UNION_BOUNTY[t]?.find((c) => c.id === b.id) : undefined;
    if (!b || !card || b.st !== -2) return ctx.reply({ state: 0, bn: [] }, "69_5");
    b.st = -3;
    const u = (o.unions ??= {});
    (u.score ??= {})[t] = (u.score[t] ?? 0) + card.points;
    const msgs: Msg[] = [];
    const bn = await give(o, card.prize, deps, msgs);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ state: 0, bn }, "69_5");
  });
  world.xt(`${AV}.69_8`, async (ctx) => {
    const o = await deps.load(ctx);
    const race = int(ctx.params.id);
    const num = Math.max(1, int(ctx.params.num));
    const zoo = ((o.items ??= {})["12"] ??= {});
    const have = zoo[String(MATURE + race)] ?? 0;
    const u = (o.unions ??= {});
    if (u.donated?.day !== deps.today()) u.donated = { day: deps.today(), n: 0 };
    if (!isIn(o, 0) || have < num || !DONATE_VALUE[race]) return ctx.reply({ suc: 0 }, "69_8");
    if (u.donated.n + num > DONATE_PER_DAY) return ctx.reply({ suc: -1 }, "69_8");
    u.donated.n += num;
    if (have - num > 0) zoo[String(MATURE + race)] = have - num;
    else delete zoo[String(MATURE + race)];
    const got = DONATE_VALUE[race] * num;
    o.jingdou = Math.min(MONEY_MAX, (o.jingdou ?? 0) + got);
    await deps.save(o);
    ctx.reply({ amount: `12_${MATURE + race}_0_-${num}` }, "onAmountUpdated");
    ctx.reply({ suc: 1, score: got }, "69_8");
  });

  // 联盟建设: the work of the 职业 rooms (OccupationWorkClient).
  const work = (o: UnionOwner) => {
    const u = (o.unions ??= {});
    if (u.work?.day !== deps.today()) u.work = { day: deps.today(), started: [], done: [] };
    return u.work;
  };
  world.xt(`${DT}.67_7`, async (ctx) => {
    const o = await deps.load(ctx);
    const wid = int(ctx.params.wid);
    const w = work(o);
    const res = WORK_IDS.includes(wid) && !w.done.includes(wid);
    if (res && !w.started.includes(wid)) w.started.push(wid);
    await deps.save(o);
    ctx.reply({ wid, res }, "67_7");
  });
  world.xt(`${DT}.67_8`, async (ctx) => {
    const o = await deps.load(ctx);
    const wid = int(ctx.params.wid);
    const w = work(o);
    if (!w.started.includes(wid) || w.done.includes(wid)) return ctx.reply({ wid, state: 1, bn: [] }, "67_8");
    w.done.push(wid);
    const msgs: Msg[] = [];
    const bn = await give(o, WORK_PRIZE, deps, msgs);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ wid, state: 1, bn }, "67_8");
  });
}
