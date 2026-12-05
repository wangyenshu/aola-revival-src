import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { Emulator } from "../src/core/emulator.ts";
import { MemoryRecorder } from "../src/core/recorder.ts";
import { installSfs2013 } from "../src/game/sfs2013/game.ts";
import { SFS2013_FRAMING, sfs2013Codec, type XtContext, type XtHandler } from "../src/game/sfs2013/server.ts";
import { YABI, goalCount, weekOf } from "../src/game/sfs2013/unions.ts";

const site = new URL("../../rebuild/static/www.9aola.com/", import.meta.url);

type Rec = Record<string, any>;

async function setup() {
  const emu = new Emulator({ framing: SFS2013_FRAMING, codec: sfs2013Codec, recorder: new MemoryRecorder(), answerPolicy: false });
  const world = installSfs2013(emu, { dev: true, loadJson: async (p) => JSON.parse(await readFile(new URL(p, site), "utf8")) }) as unknown as { handlers: Map<string, XtHandler> };
  const name = "小奥拉";
  const key = `user/${encodeURIComponent(name)}`;
  const pet = (id: number, race: number, level: number) => ({ id, race, level, hp: 10, exp: 0, skills: [], ev: [0, 0, 0, 0, 0, 0], iv: [0, 0, 0, 0, 0, 0] });
  await emu.store.set(key, { id: 10001, name, pets: [pet(1, 1, 10)], storage: [], nextPetId: 1, score: 0, tasks: {} });
  const call = async (cmd: string, params: Record<string, unknown> = {}, ext = "TrainingExtension") => {
    const out: [string, Rec][] = [];
    const ctx = { params, player: { name, room: { name: "yabiunion" } }, session: { data: {} }, reply: (b: Rec, c = cmd) => out.push([c, b]) } as unknown as XtContext;
    await world.handlers.get(`${ext}.${cmd}`)!(ctx, cmd);
    return out;
  };
  const last = async (cmd: string, params: Record<string, unknown> = {}) => (await call(cmd, params)).filter(([c]) => c === cmd).at(-1)![1];
  const get = async () => (await emu.store.get<Rec>(key))!;
  const put = async (f: (r: Rec) => void) => {
    const r = await get();
    f(r);
    await emu.store.set(key, r);
  };
  return { emu, call, last, get, put, pet };
}

test("亚比协会: 入职 as 训练师学徒 with 训练师护额, once", async () => {
  const s = await setup();
  assert.deepEqual(await s.last("cm1024_1"), { is: false });
  const joined = await s.last("cm1024_2");
  assert.equal(joined.res, 1);
  assert.deepEqual(joined.bn, [{ type: 0, id: 1845, num: 1 }]);
  assert.equal((await s.get()).items["0"]["1845"], 1);
  assert.deepEqual(await s.last("cm1024_1"), { is: true });
  assert.equal((await s.last("cm1024_2")).res, 0, "a member already");
  const data = await s.last("cm1024_3");
  assert.equal(data.lv, 1);
  assert.equal(data.test, 0);
  const parts = String(data.daily).split(":").map(Number);
  assert.equal(parts.length, 8);
  assert.equal(new Set(parts.slice(0, 3)).size, 3, "three different tasks");
  for (const i of parts.slice(0, 3)) assert.notEqual(YABI.daily[0][i].k, "lost");
  assert.deepEqual(parts.slice(3), [0, 0, 0, 0, 1]);
});

test("亚比协会: 晋升条件, 晋升考验 (a 库多兽 caught after it is taken), 晋升 and its 奖励", async () => {
  const s = await setup();
  await s.last("cm1024_2");
  assert.equal((await s.last("cm1024_5")).res, 0, "拥有亚比种类 5 not met");
  await s.put((r) => (r.storage = [2, 3, 4, 5].map((race, i) => s.pet(10 + i, race, 5))));
  assert.equal((await s.last("cm1024_3")).kind, 5);
  assert.equal((await s.last("cm1024_6")).res, 0, "the 考验 not passed");
  // A 库多兽 caught before the 考验 is taken does not count; one after it does.
  await s.put((r) => (r.tally = { "catch:61": 1 }));
  assert.equal((await s.last("cm1024_5")).res, 1);
  assert.equal((await s.last("cm1024_3")).test, 1);
  await s.put((r) => (r.tally = { "catch:61": 2 }));
  assert.equal((await s.last("cm1024_3")).test, 2);
  const up = await s.last("cm1024_6");
  assert.equal(up.res, 1);
  assert.deepEqual(up.bn, [{ type: 100, id: -1, num: 2000 }, { type: 101, id: -1, num: 2000 }, { type: 0, id: 1848, num: 1 }]);
  const r = await s.get();
  assert.equal(r.score, 2000);
  assert.equal(r.items["0"]["1848"], 1);
  const after = await s.last("cm1024_3");
  assert.equal(after.lv, 2);
  assert.equal(after.test, 0);
});

test("亚比协会: a day's task taken, done once its count grows, its 奖励, then the 每日大奖", async () => {
  const s = await setup();
  await s.last("cm1024_2");
  // The day's tasks: three catches of 训练师学徒's cards.
  await s.put((r) => (r.unions.yabi = { ...r.unions.yabi, idx: [0, 3, 4], st: [0, 0, 0], at: [0, 0, 0], all: 0, dlv: 1 }));
  await s.last("cm1024_3");
  assert.equal((await s.last("cm1024_7", { index: 0 })).bn.length, 0, "not done");
  for (const i of [0, 1, 2]) assert.equal((await s.last("cm1024_4", { index: i })).res, 1);
  assert.equal((await s.last("cm1024_4", { index: 0 })).res, 0, "taken already");
  // 小冰犬 (43), 火丁 (46), 乌拉 (67) caught.
  await s.put((r) => (r.tally = { "catch:43": 1, "catch:46": 1, "catch:67": 1 }));
  assert.equal(String((await s.last("cm1024_3")).daily), "0:3:4:2:2:2:0:1");
  assert.deepEqual((await s.last("cm1024_8")).bn, [], "the tasks' 奖励 not taken");
  for (const i of [0, 1, 2]) assert.deepEqual((await s.last("cm1024_7", { index: i })).bn, [{ type: 100, id: -1, num: 100 }, { type: 101, id: -1, num: 200 }]);
  assert.deepEqual((await s.last("cm1024_8")).bn, [{ type: 100, id: -1, num: 500 }, { type: 101, id: -1, num: 4000 }]);
  assert.deepEqual((await s.last("cm1024_8")).bn, [], "once a day");
  assert.equal(String((await s.last("cm1024_3")).daily), "0:3:4:3:3:3:3:1");
  assert.equal((await s.get()).score, 800);
});

test("亚比协会: the 排行榜 counts species and 满级亚比, and the growth this week", async () => {
  const s = await setup();
  await s.last("cm1024_2");
  await s.put((r) => (r.storage = [s.pet(5, 2, 100), s.pet(6, 3, 100)]));
  const kinds = await s.last("cm1024_r2");
  assert.deepEqual(kinds.rank, [{ dd: "小奥拉", un: "小奥拉", num: 3, lv: 1, other: 0 }]);
  assert.equal(kinds.myRank, 1);
  assert.equal(kinds.myNum, 3);
  assert.equal((await s.last("cm1024_r1")).myNum, 2);
  // First seen this week when joining (one species then): two more since.
  assert.equal((await s.last("cm1024_r4")).myNum, 2);
  await s.put((r) => r.storage.push(s.pet(7, 4, 1)));
  const grew = await s.last("cm1024_r4");
  assert.equal(grew.myNum, 3);
  assert.equal(grew.rank[0].other, 4, "the whole count beside the growth");
  assert.equal((await s.last("cm1024_r6")).rank.length, 1);
  assert.equal(weekOf("2013-01-24"), "2013-01-21");
  assert.equal(weekOf("2013-01-21"), "2013-01-21");
  assert.equal(weekOf("2013-01-27"), "2013-01-21");
});

test("亚比协会: the deeds counted where they are done (亚比训练, 冲浪, 经验分配器)", async () => {
  const s = await setup();
  await s.put((r) => {
    r.storage = [s.pet(5, 2, 10)];
    r.followPet = 1;
    r.robot = { exp: 9000 };
  });
  const train = await s.call("2-15", { pi: 5, c: 1 }, "RobotExtension");
  assert.equal(train.at(-1)![1].res, 1);
  assert.equal((await s.call("100_10", { id: 1 }, "HotSpringExtension")).at(-1)![1].res, 1);
  assert.equal((await s.call("2-13", { pi: 1, e: 6000 }, "RobotExtension")).at(-1)![1].res, 1);
  const t = (await s.get()).tally;
  assert.equal(t.train, 1);
  assert.equal(t.surf, 1);
  assert.deepEqual([t["exp:1"], t["exp:2000"], t["exp:5000"], t["exp:8000"]], [1, 1, 1, undefined]);
});

test("冒险协会, 酷玩协会, 动物协会: joined by their quests, the 等级成长's gifts, the 悬赏 card, 捐献", async () => {
  const s = await setup();
  const av = async (cmd: string, params: Record<string, unknown> = {}) => (await s.call(cmd, params, "AvocationExtension")).filter(([c]) => c === cmd).at(-1)![1];
  assert.equal((await av("69_1", { id: 2 })).res, 0, "its quest not begun");
  await s.put((r) => (r.tasks = { 2105: { st: 0, ex: 0, ad: 1, fd: 0 }, 1909: { st: 1, ex: 0, ad: 1, fd: 1 } }));
  assert.equal((await av("69_1", { id: 2 })).res, 1);
  assert.equal((await av("69_1", { id: 0 })).res, 1);
  assert.equal((await av("69_2")).idList, "2=0#0=0");
  // 酷玩协会's levels: the first gift at 0 积分, the next not yet.
  assert.deepEqual(await av("69_6", { id: 2 }), { score: 0, gift: "0#0#0#0#0#0#0#0#0#0#0" });
  assert.deepEqual((await av("69_9", { avId: 2, level: 0 })).bn, [{ type: 0, id: 1136, num: 1 }]);
  assert.deepEqual((await av("69_9", { avId: 2, level: 0 })).bn, [], "once");
  assert.deepEqual((await av("69_9", { avId: 2, level: 1 })).bn, [], "3 积分 not reached");
  // Its 悬赏 card 27: 路比跳音符 5000分.
  assert.equal((await av("69_3", { id: 2 })).task, "-1=27");
  assert.equal((await av("69_4", { avId: 2, taskId: 27 })).res, 1);
  assert.equal((await av("69_3", { id: 2 })).task, "0=27");
  await s.put((r) => (r.tally = { "game:gameLubiJump:5000": 1 }));
  assert.equal((await av("69_3", { id: 2 })).task, "-2=27");
  assert.deepEqual((await av("69_5", { avId: 2 })).bn, [{ type: 100, id: -1, num: 700 }, { type: 101, id: -1, num: 1000 }]);
  assert.equal((await av("69_3", { id: 2 })).task, "-3=27", "once a day");
  assert.equal((await av("69_6", { id: 2 })).score, 3);
  assert.deepEqual((await av("69_9", { avId: 2, level: 1 })).bn, [{ type: 0, id: 1137, num: 1 }]);
  // 动物协会's levels (its 2018 panel's LevelHelper and McLevel): twelve, the first gift 脚印羽毛帽.
  assert.deepEqual(await av("69_6", { id: 0 }), { score: 0, gift: "0#0#0#0#0#0#0#0#0#0#0#0" });
  assert.deepEqual((await av("69_9", { avId: 0, level: 0 })).bn, [{ type: 0, id: 1026, num: 1 }]);
  assert.deepEqual((await av("69_9", { avId: 0, level: 1 })).bn, [], "3 积分 not reached");
  // 动物协会: grown animals for 晶豆, three a day.
  await s.put((r) => (r.items = { ...r.items, "12": { 20001: 5 } }));
  assert.deepEqual(await av("69_8", { id: 1, num: 2 }), { suc: 1, score: 60 });
  assert.equal((await av("69_8", { id: 1, num: 2 })).suc, -1, "three a day");
  const r = await s.get();
  assert.equal(r.items["12"]["20001"], 3);
  assert.equal(r.jingdou, 60);
});

test("加入动物协会: the quiz's 小狗 comes into the 动物仓库", async () => {
  const { STEP_REWARDS } = await import("../src/game/sfs2013/tasks.ts");
  assert.deepEqual(STEP_REWARDS[1911], { items: { "12": { 10001: 1 } } });
});

test("联盟建设: each work once a day, paid after it was begun", async () => {
  const s = await setup();
  const dt = async (cmd: string, params: Record<string, unknown>) => (await s.call(cmd, params, "DailyTaskExtension")).filter(([c]) => c === cmd).at(-1)![1];
  assert.deepEqual(await dt("67_8", { wid: 11 }), { wid: 11, state: 1, bn: [] }, "not begun");
  assert.deepEqual(await dt("67_7", { wid: 11 }), { wid: 11, res: true });
  assert.deepEqual((await dt("67_8", { wid: 11 })).bn, [{ type: 100, id: -1, num: 200 }, { type: 101, id: -1, num: 200 }]);
  assert.equal((await s.get()).score, 200);
  assert.deepEqual(await dt("67_7", { wid: 11 }), { wid: 11, res: false }, "done today");
  assert.deepEqual((await dt("67_8", { wid: 11 })).bn, [], "paid once");
  assert.equal((await dt("67_7", { wid: 12 })).res, true, "the other work of the room");
  assert.equal((await dt("67_7", { wid: 99 })).res, false);
});

test("理想职业: each gives its 职业's 套装, which 联盟建设 asks to be worn", async () => {
  const { questReward } = await import("../src/game/sfs2013/tasks.ts");
  assert.deepEqual(questReward(300), { items: { "0": { 266: 1, 267: 1, 268: 1, 269: 1, 285: 1 } } });
  assert.deepEqual(questReward(315), { items: { "0": { 262: 1, 263: 1, 264: 1, 265: 1, 286: 1 } } });
  assert.deepEqual(Object.keys(questReward(326)!.items!["0"]).map(Number), [253, 254, 255, 256, 257, 258, 259, 260, 261], "星际艺人's two 套装");
  const { STEP_GIFTS } = await import("../src/game/sfs2013/tasks.ts");
  assert.deepEqual(STEP_GIFTS[329], [[129, 1]], "the 舞衣 made in 制衣间");
  const { WILD_DROPS } = await import("../src/game/sfs2013/planetacts.ts");
  assert.deepEqual(WILD_DROPS.suolide2[34], [56, 1], "黑玄石 from 小石怪");
  assert.deepEqual(WILD_DROPS.siwude2[40], [58, 1], "常青藤 from 小角虫");
});

test("亚比协会: 模拟对战第N层训练官 is that floor's 选手 beaten (tally vfight:<floor>), drawn now", () => {
  const cards = YABI.daily.flat().filter((g) => g.k === "vfight");
  assert.deepEqual(cards.map((g) => (g as { floor: number }).floor), [3, 8, 15]);
  const o = { tally: { "vfight:3": 1, "vfight:4": 2 } };
  assert.equal(goalCount(o as never, { k: "vfight", floor: 3 }), 1);
  assert.equal(goalCount(o as never, { k: "vfight", floor: 8 }), 0);
});
