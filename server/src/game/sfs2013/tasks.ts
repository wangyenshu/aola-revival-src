// Tasks for the rebuilt 2013 task/taskservice (TaskExtension) and the
// HELLO the newbie quest hands out (RobotExtension).
//
// The 2013 server is lost. The commands are those of the client's TaskClient
// (the later copy of task/taskservice keeps the same ones):
//   10-0 initTasks  {}            -> {t: [{s: "taskId,state,extData", a, f}], ou}
//   10-1 onTaskUpdate (pushed)    <- {t: {ti, st, ex, ad, fd}, ty}
//   10-2 clientStep {ti, ty}      a step the client has seen done
//   10-3 clientStart {ti, ty}     the client asks to start a task
//   10-4 dropTask {ti}
//   10-5 clientSetData {ti, ed}   a number the task keeps (UserTask.extData)
// UserTask.state: 0 doing, 1 finished, 2 dropped (the 2013 UserTask).
//
// Which tasks exist and what they give is in task/taskdefines on the client.
// The newbie quest is RECONSTRUCTED (TASK_DEFS); the 2012 story quests whose
// scripts survive come from revival/tasks.json (tools/gen_tasks.py, the
// later client's tables), added with registerTaskTables().

import { chinaDay } from "../../core/clock.ts";
import type { World, XtContext } from "./server.ts";

export interface UserTaskRec {
  st: number;
  ex: number;
  ad: number;
  fd: number;
}

export interface TaskDef {
  /** Steps in order; each is a client step (TaskStepType.CLIENT, 11). */
  steps: number[];
  /** Tasks that must be finished first. */
  pre?: number[];
  /** Started by the server as soon as its pre-tasks are finished (TaskStarter type 12). */
  auto?: boolean;
  /** Given when the task is finished. */
  bonus?: { score?: number; robotExp?: number };
}

/**
 * The newbie quest of January 2013, RECONSTRUCTED from what survives: the
 * task panels taskpanel/tp135, tp140, tp150 (one picture per step: 136; 142
 * 贝鲁特, 143 米娜, 144 贝鲁特, 145 朵朵兔, 146 and 147 普伦博士; 152 麦哲伦;
 * reward of 150: 3000 HELLO experience and 2000 晶币), the era task
 * resources named after steps 136–139, 145–147, 150 and 152, the copy
 * scenes that point the way while 142–147 are being done, and the official
 * walkthrough of 19 December 2011 (renwugonglue/3073). Steps 137–139 (the
 * first 亚比, the fight against the 达斯特, the story of the 奥拉之辉) have
 * no panel of their own; their numbers come from the resources.
 */
export const TASK_DEFS: Record<number, TaskDef> = {
  135: { steps: [136, 137, 138, 139] },
  140: { steps: [142, 143, 144, 145, 146, 147], pre: [135], auto: true },
  150: { steps: [152], pre: [140], auto: true, bonus: { score: 2000, robotExp: 3000 } },
};

/** revival/tasks.json: the later client's TaskDefine and TaskStarter rows of the story quests. */
export interface TaskTables {
  defines: Record<string, [number, string]>;
  starters: Record<string, { type: number; pre: number[]; name: string }>;
}

/**
 * Add the story quests: steps of every task (TaskDefine type 0), its
 * pre-tasks, and whether the server starts it itself (TaskStarter type 12,
 * TASK_FINISH) or the client asks (11, CLIENT). The newbie quest keeps its
 * own definitions.
 */
export function registerTaskTables(t: TaskTables): void {
  for (const [id, d] of Object.entries(t.defines ?? {})) {
    if (d[0] === STEP_ITEMS || d[0] === STEP_BEAT_PET) STEP_RULES[Number(id)] = { type: d[0], param: d[1] };
  }
  for (const [id, st] of Object.entries(t.starters ?? {})) {
    const ti = Number(id);
    if (TASK_DEFS[ti]) continue;
    const d = t.defines[id];
    if (!d || d[0] !== 0) continue;
    TASK_DEFS[ti] = { steps: d[1].split(",").filter(Boolean).map(Number), pre: st.pre, auto: st.type === 12 };
  }
}

/**
 * Steps the server finishes itself (TaskDefine types of the later tables):
 * 14 "c|item:n,item:n": once the player has those items (道具, material type
 * 2), which the quest's script hands out with GatherClient.collectItem; with
 * c 1 the items are taken back then. 101 "pet,n": once the player has beaten
 * that task 亚比 n times (IPetFight.fightWithTaskPet). The 2013 server is
 * lost: both rules are RECONSTRUCTED from the tables and the scripts, which
 * wait for the step to finish after giving the item or winning the fight.
 */
export const STEP_ITEMS = 14;
export const STEP_BEAT_PET = 101;
export const STEP_RULES: Record<number, { type: number; param: string }> = {};

/** Is this a 道具 some quest step waits for (what a quest's script may hand out: 14_8, 14_6)? */
/**
 * 道具 a quest's script hands out (GatherClient.collectItem) for a later script to look for, with no step waiting
 * for it: 再遇菲莉's 夜光镜 (293), picked up in 菲莉基地 (aolafight5), which 拯救机械八爪鱼 (970) asks for at the 宝箱;
 * 摩格的三个愿望's 火炉零件 (118), picked up in the 火山山脚, whose script then says its step (291) is done;
 * 手绘礼物's paper and pen (392, 393), which 多克特 gives back (taskext/task1335).
 */
export const QUEST_PICKUPS = new Set([293, 118, 392, 393]);

export function isQuestItem(id: number): boolean {
  if (QUEST_PICKUPS.has(id)) return true;
  for (const rule of Object.values(STEP_RULES)) {
    if (rule.type !== STEP_ITEMS) continue;
    for (const x of (rule.param.split("|")[1] ?? "").split(",")) if (Number(x.split(":")[0]) === id) return true;
  }
  return false;
}

/** Owners whose items the item steps look at (material type -> id -> count). */
export interface ItemOwner extends TaskOwner {
  items?: Record<string, Record<string, number>>;
}

/** Item steps being done whose items the player now has: they finish (the items taken when the step says so). */
export function stepsByItems(rec: ItemOwner, now: number): TaskResult & { taken: [number, number][] } {
  const out: TaskResult & { taken: [number, number][] } = { changes: [], taken: [] };
  for (const [id, rule] of Object.entries(STEP_RULES)) {
    if (rule.type !== STEP_ITEMS || !isDoing(rec, Number(id))) continue;
    const [take, list] = rule.param.split("|");
    const need = (list ?? "").split(",").filter(Boolean).map((x) => x.split(":").map(Number) as [number, number]);
    const bag = rec.items?.["2"] ?? {};
    if (!need.length || need.some(([ii, n]) => (bag[ii] ?? 0) < n)) continue;
    if (take === "1") {
      for (const [ii, n] of need) {
        bag[ii] -= n;
        if (bag[ii] <= 0) delete bag[ii];
        out.taken.push([ii, n]);
      }
    }
    const r = finishStep(rec, Number(id), now);
    out.changes.push(...r.changes);
    if (r.score !== undefined) out.score = r.score;
    if (r.finished) (out.finished ??= []).push(...r.finished);
    if (r.items) (out.items ??= []).push(...r.items);
  }
  return out;
}

export type TaskReply = [cmd: string, body: Record<string, unknown>];
const REWARDERS = new WeakMap<World, NonNullable<TaskDeps["onFinish"]>>();

/**
 * After a change to the steps (a step started or finished by the client, a hand-out, a win): the
 * item steps being done whose items the player has finish too (by the time a step starts he may
 * have them already: what a quest hands out once and does not take back stays from an attempt
 * dropped, and handing it out again changes nothing), and every task finished, however, gives its
 * reward (questReward, by the deps' onFinish). The replies in order: items taken back, task
 * updates, 晶币, the rewards.
 */
export function settleTasks(world: World | undefined, rec: TaskOwner, r: TaskResult, now: number): TaskReply[] {
  const changes = [...r.changes];
  const taken: [number, number][] = [];
  const handed: [number, number][] = [...(r.items ?? [])];
  const finished = [...(r.finished ?? [])];
  let score = r.score;
  for (let i = 0; i < 8; i++) {
    const more = stepsByItems(rec as ItemOwner, now);
    if (!more.changes.length) break;
    changes.push(...more.changes);
    taken.push(...more.taken);
    handed.push(...(more.items ?? []));
    finished.push(...(more.finished ?? []));
    if (more.score !== undefined) score = more.score;
  }
  const out: TaskReply[] = [];
  for (const [ii, n] of taken) out.push(["onAmountUpdated", { amount: `2_${ii}_0_${-n}` }]);
  for (const [ii, n] of handed) out.push(["onAmountUpdated", { amount: `2_${ii}_0_${n}` }]);
  for (const c of changes) out.push(["10-1", { t: c.t, ty: c.ty }]);
  if (score !== undefined) out.push(["onScoreUpdated", { score }]);
  const give = world ? REWARDERS.get(world) : undefined;
  if (give) for (const t of finished) out.push(...give(rec, t));
  return out;
}

/** A task 亚比 beaten: the steps that ask for it count the win, and finish when there are enough. */
export function stepsByPetWin(rec: TaskOwner, pet: number, now: number): TaskResult {
  const out: TaskResult = { changes: [] };
  for (const [id, rule] of Object.entries(STEP_RULES)) {
    const step = Number(id);
    if (rule.type !== STEP_BEAT_PET || !isDoing(rec, step)) continue;
    const [want, times] = rule.param.split(",").map(Number);
    if (want !== pet) continue;
    const r = book(rec)[step];
    r.ex = (r.ex | 0) + 1;
    if (r.ex < (times || 1)) {
      out.changes.push({ t: view(step, r), ty: TaskUpdate.UPDATE });
      continue;
    }
    const f = finishStep(rec, step, now);
    out.changes.push(...f.changes);
    if (f.score !== undefined) out.score = f.score;
    if (f.finished) (out.finished ??= []).push(...f.finished);
    if (f.items) (out.items ??= []).push(...f.items);
  }
  return out;
}

/** The first task of a new player. */
export const NEWBIE_TASK = 135;

/** onTaskUpdate types. The 2013 values are lost; the rebuilt client uses these. */
export const TaskUpdate = { UPDATE: 0, ADD: 1, FINISH: 2, ADD_FINISH: 3, RESET: 4, DROP: 5 } as const;

export interface TaskOwner {
  tasks?: Record<string, UserTaskRec>;
  pets?: unknown[];
  score?: number;
  robot?: RobotRecord;
  /** The 功能 of the places (areafuncs.ts); only the HELLO's woken skills are read here. */
  area?: { hello?: { woken?: number[] } };
}

export interface RobotRecord {
  name: string;
  /** Experience the HELLO keeps for handing out to 亚比 (RobotClient 2-12 / 2-13). */
  exp: number;
  /** Whether it walks behind the player (RobotClient 2-1 follow / 2-2 unfollow). */
  follow: boolean;
  /** The day it came, "yyyy-mm-dd" (its star sign on its card). */
  born?: string;
  /** Its clothes (a robot clothes id; "" for the default look). */
  avatar?: string;
  /** Its energy, 0–100 (its 营养饼干 and 能量晶石 fill it; the card shows it). */
  energy?: number;
}

/**
 * The user variable "r" of a player whose HELLO follows him, as the HELLO
 * code reads it: "type,level,avatar,hellobaby" (type 0, the HELLO).
 */
export function robotVar(r: RobotRecord): string {
  return `0,1,${r.avatar ?? ""},`;
}

export interface TaskChange {
  t: { ti: number; st: number; ex: number; ad: number; fd: number };
  ty: number;
}

export interface TaskResult {
  changes: TaskChange[];
  score?: number;
  robotExp?: number;
  /** Tasks this finished (for rewards beside the score: TaskDeps.onFinish). */
  finished?: number[];
  /** 道具 a finished step handed out (+) or took back (-): STEP_GIFTS. */
  items?: [number, number][];
}

/**
 * 道具 a step hands out or takes back when it finishes (RECONSTRUCTED): the 2010–12 quests' things the
 * scripts only show ("1 个 白银圣杯 已经放入你的个人信息卡"), their server being lost. 海文花园: 安吉儿的信 (140)
 * from 安吉儿 to 帕丁, 白银圣杯 (141) until the 天空指针 is made, 帕丁的手帕 (142) for 安吉儿, the two halves
 * of the 古书 (150, 151) put together (149) until the key mends it, the 流星雨地图 (163) until the 流星雨.
 */
export const STEP_GIFTS: Record<number, [number, number][]> = {
  443: [[140, 1]], 444: [[140, -1]],
  457: [[141, 1]], 465: [[141, -1]],
  462: [[142, 1]], 463: [[142, -1]],
  467: [[150, 1]], 493: [[151, 1]], 494: [[150, -1], [151, -1], [149, 1]], 518: [[149, -1]],
  510: [[163, 1]], 516: [[163, -1]],
  // 雷鸣大陆: the three 磁力数码版 (183–185) until they open the 雷霆光罩; the detector's 小齿轮, 火线 and 螺母
  // (186–188), picked up in their rooms (step 642 keeps them), go into it at 643.
  623: [[183, 1]], 627: [[184, 1]], 633: [[185, 1]], 634: [[183, -1], [184, -1], [185, -1]],
  643: [[186, -1], [187, -1], [188, -1]],
  // 艺术之都: the WELCOME横幅, 神奇摄像机 and 电子屏风 (201–203), found in the 家具店 (step 745 keeps them), set up in
  // the 艺术馆 at 733; the 螺丝起 (208) from the toolbox opens the wall's little door at 764.
  733: [[201, -1], [202, -1], [203, -1]], 764: [[208, -1]],
  // 沃尔特的水怪！闪光的真相: three 光片鱼 (59) handed to 雷米 for his 望远镜 (110), which the script wants at 247 (its
  // panel there shows "1 个 望远镜").
  264: [[59, -3], [110, 1]],
  // 理想职业-星际艺人: the 舞衣 (129) made in 制衣间 ("removeMess" shows it given), which 奥斯卡 sees at 330.
  329: [[129, 1]],
  // 新春越野: the 彩虹颜料 put into the 欢乐红包 beside 猫王艾维斯 (its panel: "把一个彩虹颜料放到…里去").
  1017: [[200, -1]],
  // 布拉德的求知欲: the three 冰封植物 (8-10) given to 布拉德.
  43: [[8, -1], [9, -1], [10, -1]],
};

/**
 * What a step gives when it finishes, as its script shows it (the 2011–12 server is lost): 欢乐越野's 欢乐袜子
 * (taskext/task840: the 道具 of each panel, its 经验 for the first 亚比, 晶币, the 乐字帽子 once, five 雪花射击卡,
 * and 贝鲁特's question a day of 坐骑体验).
 */
export const STEP_REWARDS: Record<number, QuestReward> = {
  // 加入动物协会's quiz passed: "来，奖你一只小狗狗！" (咪卡, taskext/task1909): a 小狗 for the 动物仓库 (zoo animal 1, a
  // baby: type 12, 10000 + 1), which its next step puts into one's 动物园 (RECONSTRUCTED: which animal and that it is given).
  1911: { items: { "12": { 10001: 1 } } },
  841: { items: { "2": { 30: 1 } } },
  842: { petExp: 100, items: { "2": { 222: 1 } } },
  843: { items: { "2": { 31: 1, 223: 3 } } },
  845: { petExp: 1000, items: { "2": { 225: 2 } } },
  846: { items: { "2": { 112: 1 } } },
  847: { items: { "2": { 162: 10 } } },
  848: { items: { "2": { 88: 5, 222: 1 } } },
  849: { items: { "2": { 67: 1 } } },
  850: { petExp: 2000, items: { "2": { 224: 5 } } },
  851: { items: { "2": { 61: 2 } } },
  852: { items: { "2": { 222: 3 } } },
  853: { items: { "2": { 68: 1 } } },
  854: { items: { "4": { 22: 5 } } },
  855: { petExp: 3000, items: { "2": { 225: 5 } } },
  856: { score: 2000, items: { "0": { 468: 1 } } },
  857: { items: { "2": { 222: 5 } } },
  858: { items: { "2": { 178: 2 } } },
  859: { items: { "2": { 224: 4, 225: 4 } } },
  860: { rideDays: 1 },
  // 初识异空间: 米娜's 脉冲光刃 (147, the tool for 炎冰), as her script shows it given.
  107: { items: { "0": { 147: 1 } } },
  // 勇士羽翼: the 黄金羽翼 (clothes 97) as the wing is found, to be worn for 215.
  213: { items: { "0": { 97: 1 } } },
  // 愚人派对: the 捣蛋鬼's 奇怪的发型, 脸型, 左耳 and 右耳, as 依依, 米娜 and 安娜 show them (taskext/task1174).
  1176: { items: { "2": { 347: 1 } } },
  1179: { items: { "2": { 348: 1 } } },
  1181: { items: { "2": { 349: 1, 350: 1 } } },
  // 新春越野 (taskext/task1000): its 欢乐红包; the 一星龙珠 of its first panel only to one who has none, the 乐字灯笼 once,
  // a 福字挂饰 for the 剪纸, and at the end the 蓝宝石坐骑卡 with a day of 坐骑体验.
  1001: { items: { "2": { 280: 1 } }, unique: true },
  1002: { items: { "2": { 30: 1 } } },
  1003: { petExp: 100, items: { "2": { 315: 1 } } },
  1004: { items: { "2": { 32: 1, 317: 1 } } },
  1005: { petExp: 500, items: { "2": { 316: 1 } } },
  1006: { score: 200, items: { "2": { 318: 3, 331: 1 } } },
  1007: { items: { "2": { 162: 10 } } },
  1008: { items: { "2": { 32: 3, 314: 1 } } },
  1009: { items: { "2": { 60: 2 } } },
  1010: { petExp: 1000, items: { "2": { 315: 3 } } },
  1011: { items: { "2": { 67: 3, 314: 3, 318: 5, 331: 1 } } },
  1012: { items: { "2": { 317: 1, 61: 1 } } },
  1013: { items: { "2": { 68: 1 } } },
  1014: { items: { "4": { 33: 5 } } },
  1015: { petExp: 2000, items: { "2": { 316: 5 } } },
  1016: { score: 2000, items: { "0": { 561: 1 }, "2": { 318: 8, 331: 2 } } },
  1017: { items: { "2": { 317: 5 } } },
  1018: { items: { "2": { 68: 3 } } },
  1019: { petExp: 1000, items: { "2": { 315: 3 } } },
  1020: { score: 1500, items: { "2": { 314: 3 } } },
  1021: { items: { "2": { 317: 3, 318: 10, 61: 5, 331: 2 } } },
  1022: { score: 2000 },
  1023: { items: { "1": { 153: 1 } } },
  1024: { items: { "2": { 178: 3 } } },
  1025: { score: 2000, petExp: 1000 },
  1026: { petExp: 10000, score: 3000, rideDays: 1, items: { "2": { 176: 1, 318: 15, 331: 1, 330: 2 } } },
};

/** Quests to be done once a day: finished on an earlier day (China time), they can start again (欢乐越野). */
export const DAILY_QUESTS = new Set([840, 1000]);

/** The daily quests finished before today start afresh (their steps forgotten). */
export function renewDaily(rec: TaskOwner, now: number): boolean {
  const b = rec.tasks;
  if (!b) return false;
  let changed = false;
  for (const q of DAILY_QUESTS) {
    const r = b[q];
    if (r?.st !== 1 || chinaDay(r.fd) === chinaDay(now)) continue;
    delete b[q];
    for (const s of TASK_DEFS[q]?.steps ?? []) delete b[s];
    changed = true;
  }
  return changed;
}

export interface QuestReward {
  /** 晶币. */
  score?: number;
  /** Experience for the first 亚比 of the bag. */
  petExp?: number;
  /** 晶豆. */
  jingdou?: number;
  items?: Record<string, Record<string, number>>;
  /** A 亚比 for a 蓝宝骑士. */
  vipPet?: number;
  /** A 亚比 for everyone (the end panel's 亚比 ×1), at Lv1. */
  pet?: number;
  /** Days of riding for one who is no 蓝宝骑士 (坐骑体验). */
  rideDays?: number;
  /** Its items only to one who has none of them (新春越野's 一星龙珠). */
  unique?: boolean;
}

/** 流星碎片, the third thing of every 任务奖励. */
const METEOR = 162;
const reward = (petExp: number, score: number, meteor: number, jingdou = 0): QuestReward => ({
  petExp,
  ...(jingdou ? { jingdou } : { score }),
  items: { "2": { [METEOR]: meteor } },
});

/**
 * What a story quest gives when finished: its end panel's 任务奖励 (taskpanel/tp<id>, the class
 * TaskData.panels names fincn: 亚比 experience, 晶币 and 流星碎片), read from the 177 panels there
 * are. Most show 5000, 3000 and 80 (STORY_REWARD); these show others: 1068 and the three after it
 * 晶豆 (the orange bean) instead of 晶币; 赤火剑的力量 艾尔利克的亚比蛋, given as 艾尔 (228) for a
 * 蓝宝骑士 (the 2013 egg data has no 艾尔 egg; 纯白之翼's 修普, 190, is SundriesExtension 70_52).
 * 大地迷城 (3148) and 海洋幻境 (3252) show a 徽章 too, which the 2013 items lack.
 */
export const QUEST_REWARDS: Record<number, QuestReward> = {
  // The 职业考验 of 2010 (理想职业-机工魔导师, 太空料理师: tools/task_supplement_2012.py): their end panels are lost. The
  // 职业's 套装, which 联盟建设 asks to be worn ("为了你的工作安全，请穿好机工魔导师套装再开始工作吧！", the work files'
  // clothesArr), RECONSTRUCTED as what they give.
  300: { items: { "0": { 266: 1, 267: 1, 268: 1, 269: 1, 285: 1 } } },
  315: { items: { "0": { 262: 1, 263: 1, 264: 1, 265: 1, 286: 1 } } },
  // 星际艺人's two 套装 (the work file checks either: menclothesArr, womenclothesArr; the 2013 奥拉 is dressed freely).
  326: { items: { "0": { 253: 1, 254: 1, 255: 1, 256: 1, 257: 1, 258: 1, 259: 1, 260: 1, 261: 1 } } },
  160: reward(6000, 500, 40),
  166: reward(6000, 500, 50),
  1411: reward(1500, 500, 30),
  1652: reward(1500, 500, 30),
  1416: { vipPet: 228 },
  // 比特区 (tools/data/task-supplement-2012.json): their end panels' 任务奖励; 混乱的数码城 also the 数码机械套装
  // (ClothesSuit 37, 270–274), the 数码塔's 工作服 its walkthrough finds in the box behind the 数码塔守卫 (given
  // with the quest's end: RECONSTRUCTED); 神奇的霹雳's 数码徽章 is not in the 2013 tables.
  372: reward(2000, 1000, 40),
  382: { ...reward(2000, 1000, 40), items: { "2": { [METEOR]: 40 }, "0": { 270: 1, 271: 1, 272: 1, 273: 1, 274: 1 } } },
  401: reward(2000, 1000, 50),
  418: reward(2000, 1000, 160),
  // 比特区's side quests: 机甲勇士 gives 机甲勇士 (its end panel's 亚比 ×1).
  392: { ...reward(1500, 3000, 100), pet: 123 },
  412: reward(1500, 2000, 80),
  // 海文花园: their end panels' 任务奖励 (许愿星's 天空徽章, of its walkthrough, is not in the 2013 tables).
  437: reward(2000, 1000, 40),
  450: reward(2000, 1000, 40),
  486: reward(2000, 1000, 50),
  499: reward(2000, 1000, 50),
  507: reward(2000, 1000, 160),
  469: reward(1000, 1500, 80),
  480: reward(1500, 1000, 80),
  // 雷鸣大陆: their end panels' 任务奖励 (执着的托尔索's shows no 流星碎片). 终结雷霆光罩 shows 雷鸣托尔索的亚比蛋,
  // which the 2013 egg data lacks: its line's first form, 托雷 (163), comes at Lv1 (RECONSTRUCTED); its 雷鸣徽章 is
  // not in the 2013 tables.
  590: reward(3000, 1000, 40),
  598: reward(3000, 1000, 40),
  615: reward(3000, 1000, 40),
  625: reward(3000, 1000, 40),
  640: { petExp: 3000, score: 1000 },
  650: { ...reward(4000, 2000, 60), pet: 163 },
  // 艺术之都: their end panels' 任务奖励 (斗智斗勇保名画's 艺术徽章, of its walkthrough, is not in the 2013 tables).
  729: reward(3000, 1000, 40),
  737: reward(3000, 1000, 40),
  759: reward(3000, 1000, 40),
  769: reward(3000, 1000, 40),
  775: reward(3000, 1000, 40),
  794: reward(4000, 2000, 60),
  // 发明岛: their end panels' 任务奖励 (寻找武器基地's 发明徽章, of its walkthrough, is not in the 2013 tables).
  811: reward(3000, 1000, 40),
  820: reward(3000, 1000, 40),
  827: reward(3000, 1000, 40),
  861: reward(3000, 1000, 40),
  868: reward(4000, 2000, 40),
  893: reward(3000, 2000, 60),
  // 奥拉大战 (no walkthrough): their end panels' 任务奖励 (奥拉星反击战's 神秘礼品 is not named: not given).
  911: reward(3000, 1000, 40),
  922: reward(3000, 1000, 40),
  928: reward(3000, 1000, 40),
  938: reward(3000, 1000, 40),
  948: reward(4000, 2000, 40),
  961: reward(3000, 1000, 40),
  967: reward(3000, 1000, 40),
  973: reward(3000, 1000, 40),
  977: reward(4000, 2000, 60),
  // 思伍德's side quest 傀儡之线.
  906: reward(2000, 1000, 40),
  // 异空间's side quests of 2011 (tools/data/task-supplement-2012.json): 摩格的三个愿望 shows 摩格的亚比蛋, given as
  // 摩格 (66) at Lv1 as 终结雷霆光罩's egg is.
  287: { ...reward(2000, 800, 100), pet: 66 },
  338: reward(2000, 800, 80),
  // 索里德's and 沃尔特's: 夜眼风魔的亚比蛋 and 可拉蟹的亚比蛋, given as the 亚比 at Lv1 too.
  153: { ...reward(2000, 500, 100), pet: 81 },
  237: { ...reward(2000, 800, 100), pet: 73 },
  // 沃尔特的水怪！闪光的真相.
  243: reward(2000, 800, 80),
  // 艾夕区's 变异库斯特, in 幻影冰宫.
  368: reward(3000, 800, 50),
  // 星光游乐园's 寻找音符 (卡卡鸭).
  1140: reward(1500, 1000, 30),
  // 艾夕区's 神秘的水晶矿洞.
  582: reward(3000, 500, 40),
  // 雷鸣大陆's 电击小拳仔历险记, 闷闷不乐的法拉帝 (its 法拉帝亚比蛋, the video's 扁扁亚比蛋: the line's first form,
  // 扁扁 (160), at Lv1 as 摩格's is) and 谁动了法拉帝的电池装置.
  608: reward(1000, 1500, 30),
  637: { ...reward(3000, 1500, 40), pet: 160 },
  665: reward(2000, 1500, 30),
  // 费尔区's 我的伙伴烈焰鸟.
  687: reward(1500, 2000, 40),
  // 初识异空间 (2011): its panel's 800 / 800 / 60 (the 脉冲光刃 of it comes from 米娜: STEP_REWARDS).
  105: reward(800, 800, 60),
  // The quests no video shows (tools/task_supplement_2012.py): their end panels' 任务奖励 (亚比经验 and 晶币 for
  // 贝鲁特's lessons and 亚比收集计划; 亚比精英赛's panel shows none, its prizes being the 精英赛's own).
  696: { petExp: 800, score: 800 },
  718: { petExp: 800, score: 800 },
  720: { petExp: 800, score: 800 },
  1351: { petExp: 800, score: 800 },
  433: { petExp: 800, score: 800 },
  204: reward(800, 800, 60),
  1279: {},
  // 勇士羽翼: 800 / 800 / 60 (its 黄金羽翼 comes at 213: STEP_REWARDS).
  211: reward(800, 800, 60),
  // 绯雪's 绯雪的烦恼 and 爱心天使协会 (经验 1000, 流星碎片 30) and 受伤的小亚比.
  1047: reward(1000, 0, 30),
  1072: reward(1000, 0, 30),
  1052: reward(1500, 1000, 30),
  // 库多兽抓鱼 and 沙克种树 (its end panel's first 任务奖励).
  882: reward(2000, 1000, 40),
  886: reward(1500, 2500, 40),
  // 马赫的战备材料: 1500 / 1000 and a 先锋小子 (139).
  710: { ...reward(1500, 1000, 0), pet: 139 },
  // 海底世界.
  902: reward(2000, 1000, 40),
  // 愚人派对.
  1174: reward(1500, 1000, 30),
  // 咪卡's 失踪的小动物, 危险动物入侵？ and 神奇的小动物 (its 小猫幼仔: zoo animal 5, a baby: type 12, 10000 + race).
  1648: reward(1000, 700, 30),
  1684: reward(2000, 1000, 40),
  1691: { ...reward(2500, 1500, 40), items: { ...reward(2500, 1500, 40).items, "12": { 10005: 1 } } },
  // 依依的时装梦想.
  1698: reward(1500, 1000, 30),
  // 手绘礼物 and 冰拳之王.
  1335: reward(1500, 500, 30),
  1659: reward(2500, 1500, 40),
  // 猫王子哈里失踪.
  95: reward(1500, 300, 80),
  // 传说中的卧底: and ten 端午节粽子 (397).
  1405: { ...reward(2500, 1500, 40), items: { "2": { 162: 40, 397: 10 } } },
  // 萨鲁奇的心意: its panel's 神秘大礼物 is the script's own wheel (game.ts 91_15).
  1619: {},
  356: reward(5000, 1000, 150),
  // 布拉德的求知欲 (2011): its panel's 1000 / 300 / 60; its 植物挂画 is not in the 2013 tables.
  41: reward(1000, 300, 60),
  // 艺术之都's 浮云兄弟的往事.
  1183: reward(1500, 1000, 30),
  // 哈米乐园's 欢乐越野: its end panel shows no 任务奖励 (its 欢乐袜子 give theirs: STEP_REWARDS).
  840: {},
  1000: {},
  ...Object.fromEntries([1068, 1434, 1446, 1477].map((q) => [q, reward(10000, 0, 50, 100)])),
  ...Object.fromEntries([1986, 3022, 3049, 3062, 3079, 3091].map((q) => [q, reward(2500, 1500, 40)])),
  ...Object.fromEntries([3108, 3121, 3132, 3148, 3174].map((q) => [q, reward(3000, 2000, 50)])),
  ...Object.fromEntries([3191, 3208, 3232, 3252].map((q) => [q, reward(5000, 3000, 50)])),
};
/** The 任务奖励 of the other story quests' end panels. */
export const STORY_REWARD = reward(5000, 3000, 80);
/** Story quests without an end panel (it is lost): nothing shown, nothing given. */
const NO_END_PANEL = new Set([1321, 3330, 3332, 3336, 3338]);

/**
 * Quest 亚比蛋 a script asks for as a 礼包 (GiftBagClient 68_5 {id}) once its fight is won, while its step is
 * being done: 许愿星's choice (task507), 暗夜卡伦 beaten (bag 63) brings a 贝拉亚比蛋 (127), 彩羽贝拉 (64) a
 * 卡伦亚比蛋 (130), as its walkthrough shows. Each once.
 */
export const QUEST_EGG_BAGS: Record<number, { step: number; egg: number }> = { 63: { step: 519, egg: 127 }, 64: { step: 519, egg: 130 } };

/** What finishing quest `task` gives (the newbie quest's is its bonus, TASK_DEFS). */
export function questReward(task: number): QuestReward | undefined {
  if (QUEST_REWARDS[task]) return QUEST_REWARDS[task];
  if (STEP_REWARDS[task]) return STEP_REWARDS[task];
  if (!TASK_DEFS[task] || TASK_DEFS[task].bonus || [NEWBIE_TASK, 140, 150].includes(task) || NO_END_PANEL.has(task)) return undefined;
  return STORY_REWARD;
}

const parentOf = (step: number): number | undefined => {
  for (const [id, d] of Object.entries(TASK_DEFS)) if (d.steps.includes(step)) return Number(id);
  return undefined;
};

const view = (ti: number, r: UserTaskRec) => ({ ti, st: r.st, ex: r.ex, ad: r.ad, fd: r.fd });

function book(rec: TaskOwner): Record<string, UserTaskRec> {
  return (rec.tasks ??= {});
}

export function isFinished(rec: TaskOwner, ti: number): boolean {
  return rec.tasks?.[ti]?.st === 1;
}

export function isDoing(rec: TaskOwner, ti: number): boolean {
  return rec.tasks?.[ti]?.st === 0;
}

/** Start task `ti` (its first step with it). Nothing happens if it cannot start. */
export function startTask(rec: TaskOwner, ti: number, now: number): TaskResult {
  const def = TASK_DEFS[ti];
  const out: TaskResult = { changes: [] };
  if (!def) return out;
  const b = book(rec);
  if (b[ti] && b[ti].st !== 2) return out;
  if (def.pre?.some((p) => !isFinished(rec, p))) return out;
  b[ti] = { st: 0, ex: 0, ad: now, fd: 0 };
  out.changes.push({ t: view(ti, b[ti]), ty: TaskUpdate.ADD });
  const first = def.steps[0];
  if (first !== undefined) {
    b[first] = { st: 0, ex: 0, ad: now, fd: 0 };
    out.changes.push({ t: view(first, b[first]), ty: TaskUpdate.ADD });
  }
  return out;
}

/** Step `step` is done: the next step starts, or the task finishes (bonus, then the tasks it opens). */
export function finishStep(rec: TaskOwner, step: number, now: number): TaskResult {
  const out: TaskResult = { changes: [] };
  const parent = parentOf(step);
  if (parent === undefined || !isDoing(rec, step) || !isDoing(rec, parent)) return out;
  const b = book(rec);
  b[step] = { ...b[step], st: 1, fd: now };
  out.changes.push({ t: view(step, b[step]), ty: TaskUpdate.FINISH });
  if (STEP_REWARDS[step]) out.finished = [step];
  for (const [id, n] of STEP_GIFTS[step] ?? []) {
    const bag = (((rec as ItemOwner).items ??= {})["2"] ??= {});
    const before = bag[id] ?? 0;
    const after = Math.max(0, before + n);
    if (after) bag[id] = after;
    else delete bag[id];
    if (after !== before) (out.items ??= []).push([id, after - before]);
  }
  const def = TASK_DEFS[parent];
  const next = def.steps[def.steps.indexOf(step) + 1];
  if (next !== undefined) {
    b[next] = { st: 0, ex: 0, ad: now, fd: 0 };
    out.changes.push({ t: view(next, b[next]), ty: TaskUpdate.ADD });
    return out;
  }
  b[parent] = { ...b[parent], st: 1, fd: now };
  (out.finished ??= []).push(parent);
  if (def.bonus?.score) {
    rec.score = (rec.score ?? 0) + def.bonus.score;
    out.score = rec.score;
  }
  if (def.bonus?.robotExp) {
    if (rec.robot) rec.robot.exp += def.bonus.robotExp;
    out.robotExp = def.bonus.robotExp;
  }
  out.changes.push({ t: view(parent, b[parent]), ty: TaskUpdate.FINISH });
  for (const [id, d] of Object.entries(TASK_DEFS)) {
    if (d.auto && d.pre?.includes(parent)) {
      const started = startTask(rec, Number(id), now);
      out.changes.push(...started.changes);
    }
  }
  return out;
}

export function dropTask(rec: TaskOwner, ti: number): TaskResult {
  const out: TaskResult = { changes: [] };
  const def = TASK_DEFS[ti];
  const b = book(rec);
  if (!def || !b[ti] || b[ti].st !== 0) return out;
  b[ti].st = 2;
  for (const s of def.steps) delete b[s];
  out.changes.push({ t: view(ti, b[ti]), ty: TaskUpdate.DROP });
  return out;
}

export function setTaskData(rec: TaskOwner, ti: number, ed: number): TaskResult {
  const out: TaskResult = { changes: [] };
  const r = rec.tasks?.[ti];
  if (!r || r.st !== 0) return out;
  r.ex = ed | 0;
  out.changes.push({ t: view(ti, r), ty: TaskUpdate.UPDATE });
  return out;
}

/** The task list as 10-0 sends it, one entry per task. */
export function taskList(rec: TaskOwner): { s: string; a: number; f: number }[] {
  return Object.entries(rec.tasks ?? {}).map(([ti, r]) => ({ s: `${ti},${r.st},${r.ex}`, a: r.ad, f: r.fd }));
}

/** The newbie quest done, every step of it, and the HELLO it gives (a mod played as a game of its own). */
export function finishNewbie(rec: TaskOwner, now: number): void {
  const b = book(rec);
  for (const t of [NEWBIE_TASK, 140, 150]) for (const s of [...(TASK_DEFS[t]?.steps ?? []), t]) b[s] = { st: 1, ex: 0, ad: now, fd: now };
  rec.robot ??= { name: "HELLO", exp: 0, follow: true, born: new Date(now).toISOString().slice(0, 10) };
}

/** A new player (no task, no 亚比) starts the newbie quest. */
export function isNewPlayer(rec: TaskOwner): boolean {
  return Object.keys(rec.tasks ?? {}).length === 0 && (rec.pets ?? []).length === 0;
}

export interface TaskDeps {
  load(ctx: XtContext): Promise<TaskOwner>;
  save(rec: TaskOwner): Promise<void>;
  now(): number;
  /** Resolves once the story quests' tables are in (registerTaskTables); a function is asked each time (game.ts siteTable). */
  ready?: Promise<unknown> | (() => Promise<unknown>);
  /** Answer the test command revival_task (web/?dev=1). */
  dev?: boolean;
  /** New players have the newbie quest done (a mod played as a game of its own: game.ts). */
  standalone?: boolean;
  /** A task finished: what it gives (questReward) given, as replies [cmd, body]; however it finished. */
  onFinish?: (rec: TaskOwner, task: number) => TaskReply[];
  /** Another player's record by user name (their HELLO's card, RobotClient.getOtherRobot). */
  byName?: (name: string) => Promise<TaskOwner | undefined>;
}

/**
 * Test runs: the tasks before (pre-tasks, and theirs) finished, and `step`
 * being done with the steps before it finished. Given a task instead of a
 * step, only its pre-tasks are finished, so it can start.
 */
export function skipTo(rec: TaskOwner, step: number, now: number): TaskResult {
  const out: TaskResult = { changes: [] };
  const b = book(rec);
  const parent = TASK_DEFS[step] ? step : parentOf(step);
  if (parent === undefined) return out;
  const chain: number[] = [];
  const visit = (t: number) => {
    for (const p of TASK_DEFS[t]?.pre ?? []) {
      if (chain.includes(p)) continue;
      visit(p);
      chain.push(p);
    }
  };
  visit(parent);
  for (const t of chain) {
    for (const s of [...(TASK_DEFS[t]?.steps ?? []), t]) {
      b[s] = { st: 1, ex: 0, ad: now, fd: now };
      out.changes.push({ t: view(s, b[s]), ty: TaskUpdate.ADD_FINISH });
    }
  }
  // Past step 146 a player has the HELLO 普伦博士 gives there.
  if (b[146]?.st === 1 && !rec.robot) rec.robot = { name: "HELLO", exp: 0, follow: true, born: new Date(now).toISOString().slice(0, 10) };
  if (parent === step) return out;
  const d = TASK_DEFS[parent];
  const at = d.steps.indexOf(step);
  b[parent] = { st: 0, ex: 0, ad: now, fd: 0 };
  out.changes.push({ t: view(parent, b[parent]), ty: TaskUpdate.ADD });
  d.steps.forEach((s, i) => {
    if (i > at) {
      delete b[s];
      return;
    }
    b[s] = { st: i < at ? 1 : 0, ex: 0, ad: now, fd: i < at ? now : 0 };
    out.changes.push({ t: view(s, b[s]), ty: i < at ? TaskUpdate.ADD_FINISH : TaskUpdate.ADD });
  });
  return out;
}

export function installTasks(world: World, deps: TaskDeps): void {
  if (deps.onFinish) REWARDERS.set(world, deps.onFinish);
  const load = async (ctx: XtContext) => {
    await (typeof deps.ready === "function" ? deps.ready() : deps.ready)?.catch(() => undefined);
    return deps.load(ctx);
  };
  const push = (ctx: XtContext, r: TaskResult) => {
    for (const c of r.changes) ctx.reply({ t: c.t, ty: c.ty }, "10-1");
    if (r.score !== undefined) ctx.reply({ score: r.score }, "onScoreUpdated");
  };

  world.xt("TaskExtension.10-0", async (ctx) => {
    const rec = await load(ctx);
    if (renewDaily(rec, deps.now())) await deps.save(rec);
    if (isNewPlayer(rec)) {
      if (deps.standalone) finishNewbie(rec, deps.now());
      else startTask(rec, NEWBIE_TASK, deps.now());
      await deps.save(rec);
    }
    ctx.reply({ t: taskList(rec), ou: false });
  });
  world.xt("TaskExtension.10-3", async (ctx) => {
    const rec = await load(ctx);
    renewDaily(rec, deps.now());
    const r = startTask(rec, Number(ctx.params.ti), deps.now());
    const out = settleTasks(world, rec, r, deps.now());
    if (out.length) await deps.save(rec);
    for (const [cmd, body] of out) ctx.reply(body, cmd);
  });
  // A step the client says is done. Those the server finishes itself (STEP_RULES: items had, a
  // task 亚比 beaten) are not the client's to say; the others' conditions are the scripts' (the
  // 2013 server's checks are lost), so the steps one after another, and not faster than a script.
  if (typeof world.limit === "function") world.limit("TaskExtension.10-2", 10, 2);
  world.xt("TaskExtension.10-2", async (ctx) => {
    const rec = await load(ctx);
    const step = Number(ctx.params.ti);
    const doing = isDoing(rec, step);
    const r = STEP_RULES[step] ? { changes: [] } as TaskResult : finishStep(rec, step, deps.now());
    // An item step the client names finishes here too when the player has its items.
    const out = settleTasks(world, rec, r, deps.now());
    if (out.length) await deps.save(rec);
    for (const [cmd, body] of out) ctx.reply(body, cmd);
    // Later scripts send it through ActClientSender.sendMessage, which waits (behind a loading
    // spinner) for a reply of the same command.
    ctx.reply({ ti: step, res: r.changes.length || (doing && isFinished(rec, step)) ? 1 : 0 }, "10-2");
  });
  world.xt("TaskExtension.10-4", async (ctx) => {
    const rec = await load(ctx);
    const r = dropTask(rec, Number(ctx.params.ti));
    if (r.changes.length) await deps.save(rec);
    push(ctx, r);
  });
  world.xt("TaskExtension.10-5", async (ctx) => {
    const rec = await load(ctx);
    const r = setTaskData(rec, Number(ctx.params.ti), Number(ctx.params.ed));
    if (r.changes.length) await deps.save(rec);
    push(ctx, r);
  });

  if (deps.dev) {
    world.xt("TaskExtension.revival_task", async (ctx) => {
      const rec = await load(ctx);
      const r = skipTo(rec, Number(ctx.params.ti), deps.now());
      // done: the task itself finished too, with its steps (a side quest nothing follows).
      const ti = Number(ctx.params.ti);
      if (ctx.params.done && TASK_DEFS[ti]) {
        const b = book(rec);
        for (const s of [...TASK_DEFS[ti].steps, ti]) {
          b[s] = { st: 1, ex: 0, ad: deps.now(), fd: deps.now() };
          r.changes.push({ t: view(s, b[s]), ty: TaskUpdate.ADD_FINISH });
        }
      }
      await deps.save(rec);
      push(ctx, r);
    });
  }

  // ---------------------------------------------------------------- HELLO
  // RobotClient (era library): 2-11 addRobot {}, 2-0 getRobot {un?}, 2-1
  // follow {}, 2-2 unfollow {}, 2-12 getExp {}. The replies' fields are those
  // the era HELLO cards read (robot/robotanothermes: n name, a clothes, b
  // birthday, e energy, f skills), the rest RECONSTRUCTED (init/robotmanager,
  // which shows the HELLO in scenes, survives only as a later copy): the
  // HELLO is called "HELLO" until renamed. A following HELLO is the user
  // variable "r", so everyone in the room sees it.
  // f: the skills woken at the HELLO学院 (areafuncs.ts), one character per skill id, "1" woken, as
  // robot/robotskillservice's SkillWakenTool reads it (also without a HELLO: it reads f regardless).
  const skillBits = (rec: TaskOwner) => {
    const woken: number[] = rec.area?.hello?.woken ?? [];
    return [0, 1, 2, 3, 4].map((i) => (woken.includes(i) ? "1" : "0")).join("");
  };
  const robotView = (rec: TaskOwner) => {
    const r = rec.robot;
    const f = skillBits(rec);
    return r ? { has: 1, n: r.name, a: r.avatar ?? "", b: r.born ?? "2012-08-15", e: r.energy ?? 100, f, t: 0, exp: r.exp, fl: r.follow ? 1 : 0 } : { has: 0, f };
  };
  const today = () => chinaDay(deps.now());
  world.xt("RobotExtension.2-11", async (ctx) => {
    const rec = await deps.load(ctx);
    if (!rec.robot) {
      rec.robot = { name: "HELLO", exp: 0, follow: true, born: today() };
      await deps.save(rec);
      world.setUserVars(ctx.session, { r: robotVar(rec.robot) });
    }
    ctx.reply({ res: 1, ...robotView(rec) });
  });
  // 2-0 {un}: another player's HELLO (the era card robot/robotanothermes asks so); {} one's own.
  world.xt("RobotExtension.2-0", async (ctx) => {
    const un = typeof ctx.params.un === "string" ? ctx.params.un : "";
    const rec = un && un !== ctx.player?.name && deps.byName ? await deps.byName(un) : await deps.load(ctx);
    const who = un || ctx.player?.name;
    ctx.reply(rec ? { ...robotView(rec), ...(who ? { un: who } : {}) } : { has: 0, f: "00000", ...(un ? { un } : {}) });
  });
  world.xt("RobotExtension.2-1", async (ctx) => {
    const rec = await deps.load(ctx);
    if (!rec.robot) return ctx.reply({ res: 0 });
    if (!rec.robot.follow) {
      rec.robot.follow = true;
      await deps.save(rec);
    }
    world.setUserVars(ctx.session, { r: robotVar(rec.robot) });
    ctx.reply({ res: 1, ...robotView(rec) });
  });
  world.xt("RobotExtension.2-2", async (ctx) => {
    const rec = await deps.load(ctx);
    if (rec.robot?.follow) {
      rec.robot.follow = false;
      await deps.save(rec);
    }
    world.setUserVars(ctx.session, { r: null });
    ctx.reply({ res: 1 });
  });
  world.xt("RobotExtension.2-12", async (ctx) => {
    const rec = await deps.load(ctx);
    ctx.reply({ exp: rec.robot?.exp ?? 0 });
  });
}
