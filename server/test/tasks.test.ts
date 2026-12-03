import assert from "node:assert/strict";
import { test } from "node:test";
import { TaskUpdate, finishStep, installTasks, isNewPlayer, startTask, taskList, type TaskOwner } from "../src/game/sfs2013/tasks.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

type Msg = [string, Record<string, unknown>];

function harness(owner: TaskOwner) {
  const handlers = new Map<string, XtHandler>();
  const vars: Record<string, unknown>[] = [];
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: (_s: unknown, v: Record<string, unknown>) => vars.push(v) } as unknown as World;
  let now = 1000;
  installTasks(world, { load: async () => owner, save: async () => {}, now: () => now++ });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, reply: (o: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, o]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  return { call, vars };
}

test("a new player starts the newbie quest at login", async () => {
  const owner: TaskOwner = { score: 2000 };
  assert.equal(isNewPlayer(owner), true);
  const { call } = harness(owner);
  const [[cmd, reply]] = await call("TaskExtension.10-0");
  assert.equal(cmd, "10-0");
  assert.deepEqual((reply.t as { s: string }[]).map((e) => e.s), ["135,0,0", "136,0,0"]);
  assert.equal(isNewPlayer(owner), false);
});

test("a player who already has 亚比 is not given the quest", async () => {
  const owner: TaskOwner = { pets: [{}] };
  const { call } = harness(owner);
  const [[, reply]] = await call("TaskExtension.10-0");
  assert.deepEqual(reply.t, []);
});

test("steps go in order; a step not being done is ignored", () => {
  const rec: TaskOwner = {};
  startTask(rec, 135, 1);
  assert.deepEqual(finishStep(rec, 138, 2).changes, []);
  const r = finishStep(rec, 136, 3);
  assert.deepEqual(
    r.changes.map((c) => [c.t.ti, c.t.st, c.ty]),
    [
      [136, 1, TaskUpdate.FINISH],
      [137, 0, TaskUpdate.ADD],
    ],
  );
});

test("finishing 135 starts 140, finishing 140 starts 150, 150 pays 晶币 and HELLO experience", () => {
  const rec: TaskOwner = { score: 1000, robot: { name: "HELLO", exp: 0, follow: true } };
  startTask(rec, 135, 1);
  for (const s of [136, 137, 138]) finishStep(rec, s, 2);
  const end135 = finishStep(rec, 139, 3);
  assert.deepEqual(
    end135.changes.map((c) => [c.t.ti, c.ty]),
    [
      [139, TaskUpdate.FINISH],
      [135, TaskUpdate.FINISH],
      [140, TaskUpdate.ADD],
      [142, TaskUpdate.ADD],
    ],
  );
  for (const s of [142, 143, 144, 145, 146]) finishStep(rec, s, 4);
  const end140 = finishStep(rec, 147, 5);
  assert.deepEqual(end140.changes.slice(-2).map((c) => c.t.ti), [150, 152]);
  const end150 = finishStep(rec, 152, 6);
  assert.equal(end150.score, 3000);
  assert.equal(rec.robot!.exp, 3000);
  assert.ok(taskList(rec).every((e) => e.s.split(",")[1] === "1"));
});

test("clientStep pushes onTaskUpdate (10-1) and the new 晶币, then answers 10-2", async () => {
  const owner: TaskOwner = { score: 0, robot: { name: "HELLO", exp: 0, follow: true }, tasks: { 150: { st: 0, ex: 0, ad: 1, fd: 0 }, 152: { st: 0, ex: 0, ad: 1, fd: 0 } } };
  const { call } = harness(owner);
  const out = await call("TaskExtension.10-2", { ti: 152, ty: 11 });
  // The last reply is for the later ActClientSender, which locks the screen until it comes.
  assert.deepEqual(out.map(([c]) => c), ["10-1", "10-1", "onScoreUpdated", "10-2"]);
  assert.deepEqual(out[2][1], { score: 2000 });
  assert.equal(out[3][1].ti, 152);
});

test("the HELLO is added once", async () => {
  const owner: TaskOwner = {};
  const { call } = harness(owner);
  const [[, a]] = await call("RobotExtension.2-11");
  assert.equal(a.has, 1);
  owner.robot!.exp = 5;
  const [[, b]] = await call("RobotExtension.2-11");
  assert.equal(b.exp, 5);
});

test("the HELLO follows: the user variable r, gone when it stops", async () => {
  const owner: TaskOwner = { robot: { name: "HELLO", exp: 0, follow: false } };
  const { call, vars } = harness(owner);
  const [[, r]] = await call("RobotExtension.2-1");
  assert.equal(r.res, 1);
  assert.equal(owner.robot!.follow, true);
  assert.deepEqual(vars.at(-1), { r: "0,1,," });
  await call("RobotExtension.2-2");
  assert.equal(owner.robot!.follow, false);
  assert.deepEqual(vars.at(-1), { r: null });
  const [[, none]] = await harness({}).call("RobotExtension.2-1");
  assert.equal(none.res, 0);
});

test("the HELLO's record carries the skills woken at the HELLO学院 (f), with or without a HELLO", async () => {
  const owner: TaskOwner = { robot: { name: "HELLO", exp: 0, follow: false }, area: { hello: { woken: [1, 4] } } };
  const [[, r]] = await harness(owner).call("RobotExtension.2-0");
  assert.equal(r.f, "01001");
  const [[, none]] = await harness({}).call("RobotExtension.2-0");
  assert.deepEqual(none, { has: 0, f: "00000" });
});

test("test runs can skip to a step", async () => {
  const { skipTo } = await import("../src/game/sfs2013/tasks.ts");
  const rec: TaskOwner = {};
  skipTo(rec, 145, 7);
  assert.equal(rec.tasks![135].st, 1);
  assert.equal(rec.tasks![139].st, 1);
  assert.equal(rec.tasks![140].st, 0);
  assert.equal(rec.tasks![144].st, 1);
  assert.equal(rec.tasks![145].st, 0);
  assert.equal(rec.tasks![146], undefined);
  assert.equal(rec.tasks![150], undefined);
});

test("the story quests come from revival/tasks.json; a type 12 starter follows its pre-task", async () => {
  const { registerTaskTables, TASK_DEFS, skipTo } = await import("../src/game/sfs2013/tasks.ts");
  registerTaskTables({
    defines: { "1214": [0, "1215,1216"], "1215": [11, ""], "1216": [11, ""], "1219": [0, "1220"], "1220": [11, ""] },
    starters: { "1214": { type: 11, pre: [150], name: "传说中的美丽山脉" }, "1219": { type: 12, pre: [1214], name: "奇怪的山脉" } },
  });
  assert.deepEqual(TASK_DEFS[1214].steps, [1215, 1216]);
  const rec: TaskOwner = {};
  assert.deepEqual(startTask(rec, 1214, 1).changes, [], "not before the newbie quest");
  skipTo(rec, 1214, 2);
  assert.equal(rec.tasks![150].st, 1);
  assert.equal(rec.tasks![1214], undefined, "can start, not started");
  assert.deepEqual(startTask(rec, 1214, 3).changes.map((c) => c.t.ti), [1214, 1215]);
  finishStep(rec, 1215, 4);
  const end = finishStep(rec, 1216, 5);
  assert.deepEqual(end.changes.slice(-3).map((c) => [c.t.ti, c.ty]), [[1214, TaskUpdate.FINISH], [1219, TaskUpdate.ADD], [1220, TaskUpdate.ADD]]);
});

test("an item step finishes once the script has handed out its items; a fight step once its task 亚比 is beaten", async () => {
  const { registerTaskTables, skipTo, stepsByItems, stepsByPetWin, isQuestItem } = await import("../src/game/sfs2013/tasks.ts");
  registerTaskTables({
    defines: {
      "228": [0, "229,230"], "229": [14, "1|108:1"], "230": [11, ""],
      "59": [0, "61,62,63"], "61": [11, ""], "62": [101, "10322,2"], "63": [11, ""],
    },
    starters: { "228": { type: 11, pre: [], name: "可恶的达斯特黑市" }, "59": { type: 11, pre: [], name: "干涸的河床" } },
  });
  // What a quest's script may hand out (14_8): the items its steps wait for, nothing else.
  assert.equal(isQuestItem(108), true);
  assert.equal(isQuestItem(64), false, "百分百亚比球 is no quest item");
  const rec: TaskOwner & { items?: Record<string, Record<string, number>> } = {};
  skipTo(rec, 229, 1);
  assert.deepEqual(stepsByItems(rec, 2).changes, [], "no 人鱼鳞片 yet");
  rec.items = { "2": { "108": 1 } };
  const got = stepsByItems(rec, 3);
  assert.deepEqual(got.changes.map((c) => [c.t.ti, c.ty]), [[229, TaskUpdate.FINISH], [230, TaskUpdate.ADD]]);
  assert.deepEqual(got.taken, [[108, 1]], "c 1: the scale is taken back");
  assert.equal(rec.items["2"]["108"], undefined);

  skipTo(rec, 62, 4);
  assert.deepEqual(stepsByPetWin(rec, 322, 5).changes, [], "another 亚比 does not count");
  assert.deepEqual(stepsByPetWin(rec, 10322, 6).changes.map((c) => [c.t.ti, c.ty, c.t.ex]), [[62, TaskUpdate.UPDATE, 1]]);
  assert.deepEqual(stepsByPetWin(rec, 10322, 7).changes.map((c) => [c.t.ti, c.ty]), [[62, TaskUpdate.FINISH], [63, TaskUpdate.ADD]]);
});

test("an item step finishes when it starts or on a hand-out that changes nothing, if the items are had (an attempt dropped)", async () => {
  const { registerTaskTables, skipTo, dropTask, settleTasks } = await import("../src/game/sfs2013/tasks.ts");
  registerTaskTables({
    defines: { "88": [0, "89,90,91"], "89": [11, ""], "90": [14, "0|181:1,182:1"], "91": [11, ""] },
    starters: { "88": { type: 11, pre: [], name: "种植的秘密" } },
  });
  const rec: TaskOwner & { items?: Record<string, Record<string, number>> } = {};
  skipTo(rec, 90, 1);
  rec.items = { "2": { "181": 1, "182": 1 } }; // handed out, kept (c 0)
  dropTask(rec, 88);
  startTask(rec, 88, 2);
  const step = finishStep(rec, 89, 3);
  // The client's step done starts 90, whose items the player still has: it finishes at once.
  const out = settleTasks(undefined, rec, step, 4);
  assert.deepEqual(out.filter(([c]) => c === "10-1").map(([, b]) => [(b.t as { ti: number }).ti, b.ty]), [[89, TaskUpdate.FINISH], [90, TaskUpdate.ADD], [90, TaskUpdate.FINISH], [91, TaskUpdate.ADD]]);
  assert.deepEqual(rec.items["2"], { "181": 1, "182": 1 }, "c 0: kept");
  // A save stuck at such a step: any settle (a hand-out that changes nothing) finishes it.
  skipTo(rec, 90, 5);
  assert.equal(settleTasks(undefined, rec, { changes: [] }, 6).some(([c, b]) => c === "10-1" && (b.t as { ti: number }).ti === 90), true);
});

test("every story quest with an end panel gives its 任务奖励, however its last step finishes", async () => {
  const { registerTaskTables, skipTo, questReward, settleTasks, stepsByPetWin, STORY_REWARD } = await import("../src/game/sfs2013/tasks.ts");
  registerTaskTables({
    defines: { "1843": [0, "1844,1845"], "1844": [11, ""], "1845": [101, "10093,1"], "1068": [0, "1069"], "1069": [11, ""], "3330": [0, "3331"], "3331": [11, ""] },
    starters: { "1843": { type: 11, pre: [], name: "木面仔的烦恼" }, "1068": { type: 11, pre: [], name: "x" }, "3330": { type: 11, pre: [], name: "y" } },
  });
  assert.deepEqual(questReward(1843), STORY_REWARD);
  assert.deepEqual(STORY_REWARD, { petExp: 5000, score: 3000, items: { "2": { "162": 80 } } });
  assert.deepEqual(questReward(1068), { petExp: 10000, jingdou: 100, items: { "2": { "162": 50 } } }, "晶豆, not 晶币");
  assert.equal(questReward(3330), undefined, "no end panel");
  assert.equal(questReward(150), undefined, "the newbie quest's bonus is its own");
  // Finished by a won fight (not 10-2): the reward is given all the same.
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world) } as unknown as World;
  const given: number[] = [];
  installTasks(world, { load: async () => ({}), save: async () => {}, now: () => 1, onFinish: (_r, t) => (given.push(t), [["gift", { t }]]) });
  const rec: TaskOwner = {};
  skipTo(rec, 1845, 1);
  const out = settleTasks(world, rec, stepsByPetWin(rec, 10093, 2), 3);
  assert.deepEqual(given, [1843]);
  assert.deepEqual(out.at(-1), ["gift", { t: 1843 }]);
});

test("a quest's team fight (54_22 type 17): only while its quest is being done, at the player's level", async () => {
  const { teamFight, NPC_TEAMS, TYPE_48_TEAMS, teamLevel } = await import("../src/game/sfs2013/questfights.ts");
  const { registerTaskTables, skipTo } = await import("../src/game/sfs2013/tasks.ts");
  registerTaskTables({ defines: { "1606": [0, "1610,1613"], "1610": [11, ""], "1613": [11, ""] }, starters: { "1606": { type: 11, pre: [], name: "月亮之殿" } } });
  const o = { pets: [{ level: 41 }, { level: 30 }] } as never as TaskOwner & { pets: { level: number }[] };
  assert.equal(teamFight(o as never, NPC_TEAMS[6]), "这个挑战现在还不能进行哦！", "not before its quest");
  skipTo(o, 1610, 1);
  assert.deepEqual(teamFight(o as never, NPC_TEAMS[6]), { race: 87, level: 41, team: [{ race: 96, level: 41 }] }, "冰拳艾司 then 金刚库巴");
  assert.deepEqual(teamFight(o as never, NPC_TEAMS[7]), { race: 327, level: 43, team: [] }, "月魔, two more");
  assert.equal(teamFight(o as never, NPC_TEAMS[99]), "这个挑战现在还不能进行哦！");
  assert.equal(teamLevel({ pets: [] } as never), 5);
  // Every team named by a surviving script, and 大地迷城's type 48.
  for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 29, 30, 31, 33, 34, 35, 38, 39, 42]) assert.ok(NPC_TEAMS[n], `team ${n}`);
  assert.equal(TYPE_48_TEAMS[2].team[0], 1426);
});

test("海文花园's quests: rewards, the things steps hand out and take back, 绒羽 for the pointer, the material step", async () => {
  const { questReward, registerTaskTables, skipTo, stepsByItems, finishStep, settleTasks, STEP_GIFTS, QUEST_EGG_BAGS } = await import("../src/game/sfs2013/tasks.ts");
  const fs = await import("node:fs");
  const sup = JSON.parse(fs.readFileSync(new URL("../../tools/data/task-supplement-2012.json", import.meta.url), "utf8"));
  registerTaskTables({ defines: sup.defines, starters: sup.starters });
  assert.deepEqual([437, 450, 486, 499].map((q) => questReward(q)?.petExp), [2000, 2000, 2000, 2000]);
  assert.deepEqual(questReward(507), { petExp: 2000, score: 1000, items: { "2": { "162": 160 } } });
  assert.deepEqual([questReward(469)?.petExp, questReward(480)?.petExp], [1000, 1500]);
  assert.deepEqual([sup.starters["469"].line, sup.starters["480"].line], [2, 2]);
  assert.equal(sup.starters["437"].area, 7);
  // 安吉儿的信: handed out when 443 finishes, taken back when 帕丁 has it (444).
  const rec = { items: {} } as TaskOwner & { items: Record<string, Record<string, number>> };
  skipTo(rec, 443, 1);
  const r443 = finishStep(rec, 443, 2);
  assert.deepEqual(r443.items, [[140, 1]]);
  assert.ok(settleTasks(undefined, rec, r443, 2).some(([c, b]) => c === "onAmountUpdated" && (b as { amount: string }).amount === "2_140_0_1"));
  assert.deepEqual(finishStep(rec, 444, 3).items, [[140, -1]]);
  assert.equal(rec.items["2"]["140"], undefined);
  // The two halves of the 古书 become the 古书.
  assert.deepEqual(STEP_GIFTS[494], [[150, -1], [151, -1], [149, 1]]);
  // 天空指针 waits for three 绒羽; 许愿星's 帕丁 for 30 电火石, 30 炎冰 and 3 流星雨蔓藤.
  const b = { items: { "2": { "134": 3, "40": 30, "38": 30, "161": 2 } } } as TaskOwner & { items: Record<string, Record<string, number>> };
  skipTo(b, 460, 1);
  assert.deepEqual(stepsByItems(b, 2).taken, [[134, 3]]);
  skipTo(b, 514, 3);
  assert.deepEqual(stepsByItems(b, 4).taken, [], "two 蔓藤 are not enough");
  b.items["2"]["161"] = 3;
  assert.equal(stepsByItems(b, 5).taken.length, 3);
  assert.deepEqual(QUEST_EGG_BAGS[63], { step: 519, egg: 127 });
  for (const k of [...Object.keys(sup.talk), ...Object.keys(sup.start)]) assert.match(k, /^\d+_(-?\d+_\w+|[a-z]\w*)$/); // a HELLO talk by its number: 1_-370_hello; a free talk by its name: 71_clothesshop_talk
});

test("雷鸣大陆's quests: rewards (托雷 for the missing egg), the 磁力数码版 and the detector's parts, the item steps", async () => {
  const { questReward, registerTaskTables, skipTo, stepsByItems, finishStep, STEP_GIFTS } = await import("../src/game/sfs2013/tasks.ts");
  const fs = await import("node:fs");
  const sup = JSON.parse(fs.readFileSync(new URL("../../tools/data/task-supplement-2012.json", import.meta.url), "utf8"));
  registerTaskTables({ defines: sup.defines, starters: sup.starters });
  assert.deepEqual([590, 598, 615, 625].map((q) => questReward(q)?.petExp), [3000, 3000, 3000, 3000]);
  assert.deepEqual(questReward(640), { petExp: 3000, score: 1000 });
  assert.equal(questReward(650)?.pet, 163);
  assert.equal(sup.starters["590"].area, 8);
  assert.deepEqual(STEP_GIFTS[634], [[183, -1], [184, -1], [185, -1]]);
  // 研究员ET's materials, 贝鲁特's medicine, the mirror's stones (the video's 20 电磁石, 8 电离粒子 and 1 雷磁石); the
  // detector's parts stay until 643 puts them in.
  const r = { items: { "2": { "122": 20, "124": 1, "125": 3, "83": 3, "133": 1, "42": 3, "186": 1, "187": 1, "188": 1, "165": 20, "166": 8, "167": 1 } } } as TaskOwner & {
    items: Record<string, Record<string, number>>;
  };
  skipTo(r, 593, 1);
  assert.equal(stepsByItems(r, 2).taken.length, 3);
  skipTo(r, 606, 3);
  assert.equal(stepsByItems(r, 4).taken.length, 3);
  skipTo(r, 642, 5);
  assert.deepEqual(stepsByItems(r, 6).taken, [], "642 keeps the parts");
  assert.equal(r.items["2"]["188"], 1);
  assert.deepEqual(finishStep(r, 643, 7).items, [[186, -1], [187, -1], [188, -1]]);
  skipTo(r, 648, 8);
  assert.equal(stepsByItems(r, 9).taken.length, 3);
  assert.deepEqual(r.items["2"]["165"] ?? 0, 0);
});

test("艺术之都's quests: rewards, the 家具店's three things and the 螺丝起, the 普鲁士蓝 and S金属 steps", async () => {
  const { questReward, registerTaskTables, skipTo, stepsByItems, finishStep, isQuestItem } = await import("../src/game/sfs2013/tasks.ts");
  const fs = await import("node:fs");
  const sup = JSON.parse(fs.readFileSync(new URL("../../tools/data/task-supplement-2012.json", import.meta.url), "utf8"));
  registerTaskTables({ defines: sup.defines, starters: sup.starters });
  assert.deepEqual([729, 737, 759, 769, 775].map((q) => questReward(q)?.petExp), [3000, 3000, 3000, 3000, 3000]);
  assert.equal(questReward(794)?.petExp, 4000);
  assert.equal(sup.starters["729"].area, 9);
  assert.deepEqual(sup.starters["794"].pre, [775]);
  assert.ok([201, 202, 203, 208].every((i) => isQuestItem(i)), "the scripts' pick-ups are quest items");
  const r = { items: { "2": { "201": 1, "202": 1, "203": 1, "208": 1, "198": 5, "122": 5 } } } as TaskOwner & {
    items: Record<string, Record<string, number>>;
  };
  // The WELCOME横幅, 神奇摄像机 and 电子屏风 stay until 733 sets them up in the 艺术馆.
  skipTo(r, 745, 1);
  assert.deepEqual(stepsByItems(r, 2).taken, [], "745 keeps them");
  assert.deepEqual(finishStep(r, 733, 3).items, [[201, -1], [202, -1], [203, -1]]);
  // The 螺丝起 stays until it opens the wall's little door.
  skipTo(r, 763, 4);
  assert.deepEqual(stepsByItems(r, 5).taken, []);
  assert.deepEqual(finishStep(r, 764, 6).items, [[208, -1]]);
  // 巴斯's 5 普鲁士蓝, the 合金空管's 5 S金属.
  skipTo(r, 779, 7);
  assert.equal(stepsByItems(r, 8).taken.length, 1);
  skipTo(r, 781, 9);
  assert.equal(stepsByItems(r, 10).taken.length, 1);
});

test("发明岛's quests: rewards, one after another, 研究员ET's materials for the 零件", async () => {
  const { questReward, registerTaskTables, skipTo, stepsByItems } = await import("../src/game/sfs2013/tasks.ts");
  const fs = await import("node:fs");
  const sup = JSON.parse(fs.readFileSync(new URL("../../tools/data/task-supplement-2012.json", import.meta.url), "utf8"));
  registerTaskTables({ defines: sup.defines, starters: sup.starters });
  assert.deepEqual([811, 820, 827, 861].map((q) => questReward(q)?.petExp), [3000, 3000, 3000, 3000]);
  assert.deepEqual([868, 893].map((q) => questReward(q)?.petExp), [4000, 3000]);
  assert.deepEqual(["820", "827", "861", "868", "893"].map((q) => sup.starters[q].pre[0]), [811, 820, 827, 861, 868]);
  assert.equal(sup.starters["811"].area, 10);
  // 8 电离粒子, 1 雷磁石 and 4 数据流 (雷鸣大陆's and 比特区's) go into the 零件.
  const r = { items: { "2": { "166": 8, "167": 1, "123": 4 } } } as TaskOwner & { items: Record<string, Record<string, number>> };
  skipTo(r, 837, 1);
  assert.equal(stepsByItems(r, 2).taken.length, 3);
});

test("奥拉大战's quests: rewards, the mission panel's two quests and the 反击战 after both", async () => {
  const { questReward, registerTaskTables, skipTo, finishStep } = await import("../src/game/sfs2013/tasks.ts");
  const fs = await import("node:fs");
  const sup = JSON.parse(fs.readFileSync(new URL("../../tools/data/task-supplement-2012.json", import.meta.url), "utf8"));
  registerTaskTables({ defines: sup.defines, starters: sup.starters });
  assert.deepEqual([911, 922, 928, 938].map((q) => questReward(q)?.petExp), [3000, 3000, 3000, 3000]);
  assert.equal(questReward(948)?.petExp, 4000);
  assert.deepEqual(sup.starters["938"].pre, [922, 928]);
  assert.equal(sup.starters["911"].area, 12);
  // 奥拉星反击战 waits for both 特别行动队 quests.
  const r = { items: {} } as TaskOwner & { items: Record<string, Record<string, number>> };
  skipTo(r, 927, 1);
  assert.ok(!finishStep(r, 927, 2).changes.some((c) => c.t.ti === 938), "938 waits for 928");
  skipTo(r, 932, 3);
  assert.ok(finishStep(r, 932, 4).changes.some((c) => c.t.ti === 938), "938 starts after both");
});

test("达斯特要塞 to 奥拉大决战 and 傀儡之线: rewards, one after another, the 夜光镜 handed out", async () => {
  const { questReward, registerTaskTables, skipTo, finishStep, isQuestItem } = await import("../src/game/sfs2013/tasks.ts");
  const fs = await import("node:fs");
  const sup = JSON.parse(fs.readFileSync(new URL("../../tools/data/task-supplement-2012.json", import.meta.url), "utf8"));
  registerTaskTables({ defines: sup.defines, starters: sup.starters });
  assert.deepEqual([961, 967, 973, 977, 906].map((q) => questReward(q)?.petExp), [3000, 3000, 3000, 4000, 2000]);
  assert.deepEqual(sup.defines["977"][1], "978,987,988,989,990,991,992,993,994,995");
  assert.deepEqual([sup.starters["906"].area, sup.starters["906"].line, sup.starters["906"].type], [3, 2, 11], "思伍德, a side quest");
  assert.ok(isQuestItem(293), "the 夜光镜 the script picks up, which 970 looks for");
  // Each starts by itself after the one before.
  const r = { items: {} } as TaskOwner & { items: Record<string, Record<string, number>> };
  skipTo(r, 959, 1);
  assert.ok(finishStep(r, 959, 2).changes.some((c) => c.t.ti === 961), "再遇菲莉 after 潜入达斯特要塞");
  skipTo(r, 976, 3);
  assert.ok(finishStep(r, 976, 4).changes.some((c) => c.t.ti === 977), "奥拉大决战 after 扑朔迷离的地图");
});

test("the task panel's 任务奖励 (QuestBook.reward) shows what the server gives", async () => {
  const { questReward, registerTaskTables, QUEST_REWARDS } = await import("../src/game/sfs2013/tasks.ts");
  const fs = await import("node:fs");
  const sup = JSON.parse(fs.readFileSync(new URL("../../tools/data/task-supplement-2012.json", import.meta.url), "utf8"));
  registerTaskTables({ defines: sup.defines, starters: sup.starters });
  const src = fs.readFileSync(new URL("../../rebuild/src/taskpanelnew/mmo/taskpanelnew/QuestBook.as", import.meta.url), "utf8");
  const body = src.slice(src.indexOf("public static function reward"));
  const shown = new Map<number, number[] | null>();
  for (const m of body.matchAll(/((?:case \d+:\s*)+)\s*return (null|\[[^\]]*\]);/g)) {
    for (const c of m[1].matchAll(/case (\d+):/g)) shown.set(Number(c[1]), m[2] === "null" ? null : JSON.parse(m[2]).slice(0, 4));
  }
  const def = JSON.parse(body.match(/\n\s*return (\[[^\]]*\]);\s*\n\s*\}/)![1]);
  for (const q of [...Object.keys(QUEST_REWARDS).map(Number), ...Object.keys(sup.starters).map(Number)]) {
    const r = questReward(q);
    if (!r || r.vipPet) continue;
    // A quest whose end panel shows no 任务奖励 (欢乐越野): none shown.
    if (!Object.keys(r).length) {
      assert.equal(shown.get(q), null, `quest ${q}`);
      continue;
    }
    const want = [r.petExp ?? 0, r.score ?? 0, r.items?.["2"]?.["162"] ?? 0, r.jingdou ?? 0];
    assert.deepEqual(shown.has(q) ? shown.get(q) : def, want, `quest ${q}`);
  }
});

test("异空间's side quests of 2011: rewards with their 亚比, 埃拉多夫 beaten for 摩格, the 火炉零件 handed out", async () => {
  const { questReward, registerTaskTables, skipTo, stepsByPetWin, isQuestItem, isDoing } = await import("../src/game/sfs2013/tasks.ts");
  const fs = await import("node:fs");
  const sup = JSON.parse(fs.readFileSync(new URL("../../tools/data/task-supplement-2012.json", import.meta.url), "utf8"));
  registerTaskTables({ defines: sup.defines, starters: sup.starters });
  assert.deepEqual([287, 338, 153, 237, 243].map((q) => questReward(q)?.petExp), [2000, 2000, 2000, 2000, 2000]);
  assert.deepEqual([287, 153, 237].map((q) => questReward(q)?.pet), [66, 81, 73], "摩格, 夜眼风魔, 可拉蟹");
  assert.deepEqual([287, 338, 153, 237, 243, 368, 1140, 582, 608, 637, 665].map((q) => sup.starters[String(q)].line), [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2]);
  assert.equal(questReward(608)?.score, 1500, "电击小拳仔历险记's end panel");
  assert.equal(questReward(637)?.pet, 160, "闷闷不乐的法拉帝's 扁扁亚比蛋 (its video)");
  assert.equal(questReward(665)?.petExp, 2000, "谁动了法拉帝的电池装置's end panel");
  assert.deepEqual(sup.starters["665"].pre, [637], "谁动了法拉帝的电池装置 follows 闷闷不乐的法拉帝");
  assert.equal(questReward(687)?.score, 2000, "我的伙伴烈焰鸟's end panel (1500 / 2000 / 40)");
  assert.deepEqual(sup.starters["687"].pre, [346], "after 苏醒的千年传说 (its egg's script asks for it)");
  assert.equal(questReward(1183)?.petExp, 1500, "浮云兄弟的往事's end panel (1500 / 1000 / 30)");
  assert.equal(questReward(41)?.score, 300, "布拉德的求知欲's panel");
  assert.equal(questReward(105)?.score, 800, "初识异空间's panel");
  assert.deepEqual(questReward(107)?.items, { "0": { 147: 1 } }, "米娜's 脉冲光刃");
  assert.ok(isQuestItem(8) && isQuestItem(9) && isQuestItem(10), "the 冰封植物 its rebuilt script hands out");
  assert.equal(questReward(582)?.petExp, 3000, "神秘的水晶矿洞's end panel");
  assert.equal(questReward(1140)?.petExp, 1500, "寻找音符's end panel");
  assert.equal(questReward(368)?.petExp, 3000, "变异库斯特's end panel");
  assert.ok(isQuestItem(118), "the 火炉零件 the script picks up in the 火山山脚");
  // 摩格's first wish: a wild 埃拉多夫 (15) beaten.
  const r = {} as TaskOwner;
  skipTo(r, 289, 1);
  assert.ok(isDoing(r, 289));
  assert.ok(!stepsByPetWin(r, 16, 2).changes.length, "another 亚比 does not count");
  assert.ok(stepsByPetWin(r, 15, 3).changes.some((c) => c.t.ti === 289 && c.t.st === 1));
  assert.ok(isDoing(r, 290));
  // 沃尔特的水怪: three 光片鱼 handed to 雷米 for the 望远镜 (step 264), the 光片鱼 won from the 霹雳河豚.
  const { finishStep } = await import("../src/game/sfs2013/tasks.ts");
  const { wildDrop } = await import("../src/game/sfs2013/planetacts.ts");
  const w = { items: { "2": { 59: 3 } } } as unknown as TaskOwner & { items: Record<string, Record<string, number>> };
  skipTo(w, 264, 1);
  const done = finishStep(w, 264, 2);
  assert.deepEqual(done.items, [[59, -3], [110, 1]]);
  assert.equal(w.items["2"]["110"], 1);
  assert.ok(isDoing(w, 247));
  assert.ok(wildDrop({ items: {} } as never, "woerte4", 18).length, "a 霹雳河豚 beaten brings a 光片鱼");
});

test("比特区's quests: their end panels' 任务奖励, the 工作服 with 混乱的数码城, 磁铁块 for 普伦博士's step", async () => {
  const { questReward, registerTaskTables, skipTo, stepsByItems } = await import("../src/game/sfs2013/tasks.ts");
  const fs = await import("node:fs");
  const sup = JSON.parse(fs.readFileSync(new URL("../../tools/data/task-supplement-2012.json", import.meta.url), "utf8"));
  registerTaskTables({ defines: sup.defines, starters: sup.starters });
  assert.deepEqual(questReward(372), { petExp: 2000, score: 1000, items: { "2": { "162": 40 } } });
  assert.deepEqual(questReward(382)?.items?.["0"], { "270": 1, "271": 1, "272": 1, "273": 1, "274": 1 }, "数码机械套装");
  assert.deepEqual(questReward(418), { petExp: 2000, score: 1000, items: { "2": { "162": 160 } } });
  // Step 432 waits for three 磁铁块 and takes them.
  const rec = { items: { "2": { "125": 3 } } } as TaskOwner & { items: Record<string, Record<string, number>> };
  skipTo(rec, 432, 1);
  const r = stepsByItems(rec, 2);
  assert.deepEqual(r.taken, [[125, 3]]);
  assert.equal(rec.items["2"]["125"], undefined);
  // The side quests: 机甲勇士 comes along as a 亚比; 奥斯卡's step takes the six things only once all are there.
  assert.equal(questReward(392)?.pet, 123);
  assert.equal(questReward(412)?.pet, undefined);
  const six = { "55": 1, "78": 1, "79": 1, "87": 1, "88": 2, "123": 1 };
  const yiwu = { items: { "2": { ...six, "78": 0 } } } as TaskOwner & { items: Record<string, Record<string, number>> };
  skipTo(yiwu, 415, 1);
  assert.deepEqual(stepsByItems(yiwu, 2).taken, [], "no 微型火炉 yet");
  yiwu.items["2"]["78"] = 1;
  assert.equal(stepsByItems(yiwu, 3).taken.length, 6);
  assert.deepEqual(yiwu.items["2"], { "88": 1 });
  // Every conversation key is npc_step_key and every step of a quest is defined.
  for (const k of [...Object.keys(sup.talk), ...Object.keys(sup.start)]) assert.match(k, /^\d+_(-?\d+_\w+|[a-z]\w*)$/); // a HELLO talk by its number: 1_-370_hello; a free talk by its name: 71_clothesshop_talk
  for (const [, d] of Object.entries(sup.defines) as [string, [number, string]][]) for (const s of d[0] === 0 ? d[1].split(",") : []) assert.ok(sup.defines[s], `step ${s}`);
});

test("欢乐越野 (840): its 欢乐袜子 give their 礼物, the quest none, and it starts afresh the next day", async () => {
  const { questReward, registerTaskTables, skipTo, renewDaily, isFinished } = await import("../src/game/sfs2013/tasks.ts");
  const fs = await import("node:fs");
  const sup = JSON.parse(fs.readFileSync(new URL("../../tools/data/task-supplement-2012.json", import.meta.url), "utf8"));
  registerTaskTables({ defines: sup.defines, starters: sup.starters });
  const day = Date.UTC(2026, 11, 1, 4); // noon in China
  const rec = {} as TaskOwner;
  skipTo(rec, 840, day);
  startTask(rec, 840, day);
  const first = finishStep(rec, 841, day);
  assert.deepEqual(first.finished, [841], "the step's 礼物 are given (TaskDeps.onFinish)");
  assert.deepEqual(questReward(841)?.items, { "2": { 30: 1 } }, "初级体力糖");
  assert.deepEqual(questReward(854)?.items, { "4": { 22: 5 } }, "five 雪花射击卡");
  assert.equal(questReward(860)?.rideDays, 1, "贝鲁特's question: a day of 坐骑体验");
  assert.deepEqual(questReward(840), {}, "no 任务奖励 on its end panel");
  for (let s = 842; s <= 859; s++) {
    if (s === 844) {
      rec.tasks![844] = { ...rec.tasks![844], ex: 10 };
    }
    finishStep(rec, s, day);
  }
  const last = finishStep(rec, 860, day);
  assert.deepEqual(last.finished, [860, 840]);
  assert.ok(isFinished(rec, 840));
  assert.equal(renewDaily(rec, day + 3_600_000), false, "the same day: done");
  assert.equal(startTask(rec, 840, day + 3_600_000).changes.length, 0);
  assert.equal(renewDaily(rec, day + 86_400_000), true, "the next day");
  assert.equal(rec.tasks![840], undefined);
  assert.equal(rec.tasks![841], undefined);
  assert.deepEqual(startTask(rec, 840, day + 86_400_000).changes.map((c) => c.t.ti), [840, 841]);
});

test("新春越野 (1000): a daily quest of 欢乐红包; the 一星龙珠 is unique, the last 红包 a 坐骑体验", async () => {
  const { questReward, registerTaskTables, skipTo, renewDaily, isFinished, STEP_GIFTS } = await import("../src/game/sfs2013/tasks.ts");
  const fs = await import("node:fs");
  const sup = JSON.parse(fs.readFileSync(new URL("../../tools/data/task-supplement-2012.json", import.meta.url), "utf8"));
  registerTaskTables({ defines: sup.defines, starters: sup.starters });
  assert.equal(questReward(1001)?.unique, true);
  assert.equal(questReward(1026)?.rideDays, 1);
  assert.deepEqual(questReward(1000), {});
  assert.deepEqual(STEP_GIFTS[1017], [[200, -1]], "the 彩虹颜料 goes into the 红包");
  const day = Date.UTC(2026, 11, 1, 4);
  const rec = {} as TaskOwner;
  skipTo(rec, 1000, day);
  startTask(rec, 1000, day);
  for (let s = 1001; s <= 1026; s++) finishStep(rec, s, day);
  assert.ok(isFinished(rec, 1000));
  assert.equal(renewDaily(rec, day + 86_400_000), true);
  assert.deepEqual(startTask(rec, 1000, day + 86_400_000).changes.map((c) => c.t.ti), [1000, 1001]);
});
