import assert from "node:assert/strict";
import { test } from "node:test";
import { AC, installAlchemist, type AlchemistOwner } from "../src/game/sfs2013/alchemist.ts";
import { installAlliance, type AllianceOwner, type AllianceRow } from "../src/game/sfs2013/alliance.ts";
import type { Msg } from "../src/game/sfs2013/battle.ts";
import type { PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";
import { tallyTold } from "../src/game/sfs2013/tally.ts";

function setup(rolls: number[] = []) {
  let day = "2014-01-06";
  let now = Date.parse("2014-01-06T08:00:00Z");
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers } as unknown as World;
  const o = { id: 10001, name: "小奥拉", xingbi: 1000, score: 100000, items: {}, pets: [] } as unknown as AlchemistOwner;
  let board: AllianceRow[] = [];
  const pets: number[] = [];
  let k = 0;
  const deps = {
    load: async () => o as AllianceOwner,
    save: async () => {},
    today: () => day,
    now: () => now,
    tables: async () => ({}) as PetTables,
    rng: () => (k < rolls.length ? rolls[k++] : 0),
    givePet: async (_o: AllianceOwner, race: number): Promise<Msg[]> => (pets.push(race), []),
    board: { get: async () => board, update: async (f: (r: AllianceRow[]) => AllianceRow[]) => (board = f(board)) },
  };
  installAlliance(world, deps);
  installAlchemist(world, deps);
  const call = async (cmd: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, player: { name: o.name }, reply: (b: Record<string, unknown>, c = cmd) => out.push([c, b]) } as unknown as XtContext;
    await handlers.get(`LeagueExtension.${cmd}`)!(ctx, cmd);
    return out;
  };
  const le = async (cmd: string, params: Record<string, unknown> = {}) => (await call(cmd, params)).find(([c]) => c === cmd)![1] as Record<string, any>;
  const join = async () => {
    await le("LE_1", { c: 1 });
    return le("LE_15", { type: 1 });
  };
  const items = () => ((o.items as Record<string, Record<string, number>>)["2"] ??= {});
  return { o, world, le, call, join, items, pets, board: () => board, tick: (ms: number) => (now += ms), next: (d: string) => (day = d) };
}

test("炼金师公会: joined after a 联盟; its level and 熟练度 in LE_13; its 体力", async () => {
  const s = setup();
  assert.deepEqual(await s.le("LE_15", { type: 1 }), { suc: false });
  assert.deepEqual(await s.join(), { suc: true });
  assert.deepEqual((await s.le("LE_13")).ol, [-1, 1]);
  assert.deepEqual(await s.le("LeagueAOR_7"), { power: 100 });
});

test("炼金师课程: once a day; 熟练度, 贡献 and 1星材料 by level, after its 60 seconds", async () => {
  const s = setup();
  await s.join();
  await s.le("LeagueACR_2");
  assert.deepEqual(await s.le("LeagueACR_4"), { bonus: [] });
  s.tick(60_000);
  const out = await s.call("LeagueACR_4");
  const bonus = out.find(([c]) => c === "LeagueACR_4")![1].bonus as { type: number; id: number; num: number }[];
  // rng 0: the five 1星材料 all 白色绒羽.
  assert.deepEqual(bonus, [{ type: 0, id: 0, num: 500 }, { type: 1, id: 0, num: 10 }, { type: 3, id: 961, num: 5 }]);
  assert.equal(s.items()["961"], 5);
  assert.deepEqual((await s.le("LE_13")).oe, [0, 500]);
  assert.equal(s.o.alliance!.contribute, 10);
  assert.equal(s.board()[0].days["2014-01-06"][2], 10);
  assert.deepEqual(await s.le("LeagueACR_1"), { got: true });
});

test("材料任务: counted from the day's deeds, told at once; its reward for 20 体力 gives a free 抽奖", async () => {
  const s = setup();
  await s.join();
  // 雪盐 gathered: task 1 (aim 1) told at once.
  assert.deepEqual(tallyTold(s.world, s.o, "gather:83"), [["LeagueADTR_n", { index: 1, prog: 1 }]]);
  assert.deepEqual(tallyTold(s.world, s.o, "gather:83"), []);
  // 乌羽飞雀 beaten: task 2 (aim 3).
  assert.deepEqual(tallyTold(s.world, s.o, "beat:167"), [["LeagueADTR_n", { index: 2, prog: 1 }]]);
  // 铁甲盼盼 (task 5) opens at 3级: counted, not told.
  assert.deepEqual(tallyTold(s.world, s.o, "beat:77"), []);
  const t = await s.le("LeagueADTR_1");
  assert.deepEqual(t.task.slice(0, 3), [{ state: 0, cd: 0, prog: 0 }, { state: 0, cd: 0, prog: 1 }, { state: 0, cd: 0, prog: 1 }]);
  assert.deepEqual((await s.le("LeagueADTR_2", { index: 2 })).bonus, []);
  assert.deepEqual((await s.le("LeagueADTR_2", { index: 1 })).bonus, [{ type: 0, id: 0, num: 100 }, { type: 1, id: 0, num: 5 }]);
  assert.equal((await s.le("LeagueADTR_1")).power, 80);
  assert.deepEqual(await s.le("LeagueARBR_1"), { times: 1 });
  // A new day: counted anew.
  s.next("2014-01-07");
  assert.equal((await s.le("LeagueADTR_1")).task[1].prog, 0);
});

test("材料大抽奖: three reels; a free draw a task, or one for 2 星币", async () => {
  // 材料 3 (白色数码芯片), 数量 index 1 (5), 神秘奖励 0 (联盟币 15).
  const s = setup([0.7, 0.05, 0.01]);
  await s.join();
  assert.deepEqual(await s.le("LeagueARBR_2"), { index0: 0, index1: 0, index2: 0, bn: [] });
  s.o.alchemist!.chances = 1;
  const d = await s.le("LeagueARBR_2");
  assert.deepEqual(d, { index0: 3, index1: 1, index2: 0, bn: [{ type: 2, id: 970, num: 5 }, { type: 2, id: 940, num: 15 }] });
  assert.equal(s.items()["970"], 5);
  assert.equal(s.items()["940"], 15);
  assert.equal((await s.le("LeagueARBR_3")).res, 1);
  assert.equal(s.o.xingbi, 998);
});

test("熔炉: a 配方's 材料 in, the 材料 out after its time or for 星币; cards into their 道具", async () => {
  const s = setup();
  await s.join();
  Object.assign(s.items(), { "961": 2, "973": 1 });
  // 蓝色绒羽: 白色绒羽 + 白色魔法药剂, 10 minutes. Places 2 and up open at 3级.
  assert.deepEqual(await s.le("LeagueAFR_2", { id: 962, index: 2 }), { res: 0 });
  assert.deepEqual(await s.le("LeagueAFR_2", { id: 963, index: 0 }), { res: 0 });
  assert.deepEqual(await s.le("LeagueAFR_2", { id: 962, index: 0 }), { res: 1 });
  assert.deepEqual(s.items(), { "961": 1 });
  assert.deepEqual(await s.le("LeagueAFR_1"), { targets: [962, 0, 0, 0, 0, 0], cds: [600, 0, 0, 0, 0, 0] });
  assert.deepEqual(await s.le("LeagueAFR_3", { index: 0 }), { res: 0 });
  s.tick(5 * 60_000);
  assert.deepEqual(await s.le("LeagueAFR_4", { index: 0 }), { res: 1 });
  assert.equal(s.o.xingbi, 995);
  assert.deepEqual(await s.le("LeagueAFR_3", { index: 0 }), { res: 1 });
  assert.equal(s.items()["962"], 1);
  // 学习力果实卡 into a 学习力果实 (rng 0: 体力果实), 初级体力糖卡 into 初级体力糖.
  Object.assign(s.items(), { "980": 1, "976": 2 });
  assert.deepEqual(await s.le("LeagueAFR_5", { id: 980, num: 1 }), { res: 1, bn: [{ type: 2, id: 524, num: 1 }] });
  assert.deepEqual(await s.le("LeagueAFR_5", { id: 976, num: 2 }), { res: 1, bn: [{ type: 2, id: 30, num: 2 }] });
  assert.deepEqual(await s.le("LeagueAFR_5", { id: 961, num: 1 }), { res: 0, bn: [] });
});

test("订单: five offered, taken, the 材料 handed over for 联盟币, 贡献 and 勋章; 咕仔's order gives 咕仔", async () => {
  const s = setup();
  await s.join();
  const main = await s.le("LeagueAOR_1");
  assert.equal(main.tasks.length, 5);
  assert.equal(main.cd, AC.orders.refreshSeconds);
  // rng 0: 咕仔's order (its chance passed), type 17 (高级体力糖卡).
  const tid = main.tasks[0].tid;
  assert.equal(main.tasks[0].type, 17);
  assert.deepEqual(await s.le("LeagueAOR_5", { tid, name: "芭芭拉" }), { suc: true });
  assert.deepEqual(await s.le("LeagueAOR_6"), { mytasks: [{ tid, type: 17, name: "芭芭拉", state: 0 }] });
  assert.deepEqual(await s.le("LeagueAOR_2", { tid }), { suc: false, bonus: [] });
  s.items()["977"] = 1;
  assert.deepEqual(await s.le("LeagueAOR_2", { tid }), { suc: true, bonus: [] });
  assert.deepEqual(s.pets, [1862]);
  // Then no more of 咕仔's: type 0 (蓝色绒羽) for rng 0.
  s.items()["941"] = 1;
  const fresh = await s.le("LeagueAOR_3");
  assert.equal(fresh.res, 1);
  assert.ok(fresh.tasks.every((t: { type: number }) => t.type === 0));
  const t0 = fresh.tasks[0].tid;
  await s.le("LeagueAOR_5", { tid: t0, name: "乐乐兔" });
  s.items()["962"] = 1;
  assert.deepEqual(await s.le("LeagueAOR_2", { tid: t0 }), { suc: true, bonus: [{ type: 4, id: 940, num: 10 }, { type: 1, id: 0, num: 20 }, { type: 2, id: 987, num: 1 }] });
  assert.equal(s.items()["987"], 1);
  assert.equal((await s.le("LeagueAOR_7")).power, 60);
});

test("我要下单: 材料 and 道具 bought at the panel's prices, by anyone", async () => {
  const s = setup();
  assert.deepEqual(await s.le("LeagueAOR_9", { id: 961, num: 3 }), { res: 1, bn: [{ type: 2, id: 961, num: 3 }] });
  assert.equal(s.o.score, 100000 - 600);
  assert.deepEqual(await s.le("LeagueAOR_9", { id: 962, num: 2 }), { res: 1, bn: [{ type: 2, id: 962, num: 2 }] });
  assert.equal(s.o.xingbi, 990);
  assert.deepEqual(await s.le("LeagueAOR_9", { id: 1, num: 1 }), { res: 0, bn: [] });
});

test("材料大收集: three times a day, each 材料 at most 20 a game", async () => {
  const s = setup();
  await s.join();
  assert.deepEqual(await s.le("LeagueAGMR_1"), { times: 3 });
  await s.le("LeagueAGMR_2", { gain: [3, 50, 0, 1, 2] });
  assert.deepEqual([961, 964, 967, 970, 973].map((id) => s.items()[String(id)]), [3, 20, undefined, 1, 2]);
  await s.le("LeagueAGMR_2", { gain: [1] });
  await s.le("LeagueAGMR_2", { gain: [1] });
  assert.deepEqual(await s.le("LeagueAGMR_2", { gain: [1] }), { res: 0 });
  assert.deepEqual(await s.le("LeagueAGMR_1"), { times: 0 });
});
