import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { GUILD_LEVEL_EXP, installAlliance, type AllianceOwner, type AllianceRow } from "../src/game/sfs2013/alliance.ts";
import type { Msg } from "../src/game/sfs2013/battle.ts";
import { makePet, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";
import { tally } from "../src/game/sfs2013/tally.ts";
import { TR, installTrainer, type TrainerOwner } from "../src/game/sfs2013/trainer.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

function setup() {
  let day = "2014-01-06";
  let now = Date.parse("2014-01-06T08:00:00Z");
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers } as unknown as World;
  const o = { id: 10001, name: "小奥拉", xingbi: 1000, score: 100000, items: {}, pets: [makePet(tables, 7, 20, day, 1)] } as TrainerOwner;
  let board: AllianceRow[] = [];
  const deps = {
    load: async () => o as AllianceOwner,
    save: async () => {},
    today: () => day,
    now: () => now,
    tables: async () => tables,
    rng: () => 0,
    givePet: async (): Promise<Msg[]> => [],
    board: { get: async () => board, update: async (f: (r: AllianceRow[]) => AllianceRow[]) => (board = f(board)) },
  };
  installAlliance(world, deps);
  installTrainer(world, deps);
  const call = async (cmd: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, player: { name: o.name }, reply: (b: Record<string, unknown>, c = cmd) => out.push([c, b]) } as unknown as XtContext;
    await handlers.get(`LeagueExtension.${cmd}`)!(ctx, cmd);
    return out;
  };
  const le = async (cmd: string, params: Record<string, unknown> = {}) => (await call(cmd, params)).find(([c]) => c === cmd)![1] as Record<string, any>;
  const join = async () => {
    await le("LE_1", { c: 0 });
    return le("LE_15", { type: 0 });
  };
  return { o, le, call, join, board: () => board, tick: (ms: number) => (now += ms), next: (d: string) => (day = d) };
}

test("训练师公会: joined after a 联盟; its badge's level and 熟练度 in LE_13", async () => {
  const s = setup();
  assert.deepEqual(await s.le("LE_15", { type: 0 }), { suc: false });
  assert.deepEqual(await s.join(), { suc: true });
  const st = await s.le("LE_13");
  assert.deepEqual([st.ol, st.oe], [[1, -1], [0, 0]]);
  assert.deepEqual(await s.le("LeagueTOR_11"), { power: 100 });
});

test("训练师课程: once a day, its coins and 熟练度 after its 60 seconds", async () => {
  const s = setup();
  await s.join();
  assert.deepEqual(await s.le("LeagueTCR_1"), { got: false });
  await s.le("LeagueTCR_2");
  assert.deepEqual(await s.le("LeagueTCR_4"), { bonus: [] });
  s.tick(60_000);
  const out = await s.call("LeagueTCR_4");
  assert.deepEqual(out.find(([c]) => c === "LeagueTCR_4")![1], { bonus: [{ id: 0, num: 600 }, { id: 3, num: TR.study.exp }] });
  // LE_13 comes first, so the panel reads the new 熟练度 in its answer's handler.
  assert.ok(out.findIndex(([c]) => c === "LE_13") < out.findIndex(([c]) => c === "LeagueTCR_4"));
  assert.equal(s.o.items!["2"]["936"], 600);
  assert.deepEqual(await s.le("LeagueTCR_1"), { got: true });
  s.next("2014-01-07");
  assert.deepEqual(await s.le("LeagueTCR_1"), { got: false });
});

test("日常任务: counted from when taken; its reward for 20 体力; levels from 熟练度", async () => {
  const s = setup();
  await s.join();
  // 战胜10只半沙之子 opens at level 3.
  await s.le("LeagueTDTR_2", { index: 3 });
  // 玩斑比向前冲达到1000分: a game before it was taken does not count.
  tally(s.o, "game:gameNinjaRush:1000");
  await s.le("LeagueTDTR_2", { index: 0 });
  assert.deepEqual((await s.le("LeagueTDTR_1")).task[0], { state: 0, cd: 0, prog: 0 });
  tally(s.o, "game:gameNinjaRush:1000");
  assert.deepEqual((await s.le("LeagueTDTR_1")).task[0], { state: 0, cd: 0, prog: 1 });
  const got = await s.le("LeagueTDTR_3", { index: 0 });
  assert.deepEqual(got.bonus, [{ id: 3, num: 100 }, { id: 0, num: 200 }, { id: 5, num: 5 }]);
  const t = await s.le("LeagueTDTR_1");
  assert.equal(t.power, 80);
  assert.equal(t.task[0].state, 2);
  assert.deepEqual(await s.le("LeagueTDTR_3", { index: 0 }), { bonus: [] });
  // 体力 comes back a point a minute.
  s.tick(5 * 60_000);
  assert.deepEqual(await s.le("LeagueTOR_11"), { power: 85 });
  // A level from 1000 熟练度.
  s.o.alliance!.guilds!["0"].exp = GUILD_LEVEL_EXP[1] - 100;
  await s.le("LeagueTDTR_2", { index: 1 });
  tally(s.o, "game:gameFlyingUnicorn:800");
  await s.le("LeagueTDTR_3", { index: 1 });
  assert.deepEqual((await s.le("LE_13")).ol, [2, -1]);
});

test("训练基地: 10 体力 and a chance a game, its coins at most 300 each; chances bought", async () => {
  const s = setup();
  await s.join();
  assert.deepEqual(await s.le("LeagueTXDR_1"), { lt: 3, lbt: 5, power: 100 });
  assert.deepEqual(await s.le("LeagueTXDR_2", { gain: [120, 999, 0] }), { gain: [120, 300, 0] });
  assert.equal(s.o.items!["2"]["937"], 300);
  assert.deepEqual(await s.le("LeagueTXDR_3", { num: 2 }), { res: 1, num: 2 });
  assert.equal(s.o.xingbi, 990);
  assert.deepEqual(await s.le("LeagueTXDR_1"), { lt: 4, lbt: 3, power: 90 });
});

test("订单: five offered, taken, played in the 乐园 for 20 体力 and 500 coins, done for 联盟币, 贡献 and 勋章", async () => {
  const s = setup();
  await s.join();
  const main = await s.le("LeagueTOR_1");
  assert.equal(main.tasks.length, 5);
  assert.equal(main.cd, TR.orders.refreshSeconds);
  // rng 0: the first open type (等级 orders only at level 1).
  assert.ok(main.tasks.every((t: { type: number }) => t.type === 0));
  const tid = main.tasks[0].tid;
  assert.deepEqual(await s.le("LeagueTOR_6", { tid, name: "芭芭拉" }), { suc: true });
  assert.deepEqual(await s.le("LeagueTOR_6", { tid, name: "芭芭拉" }), { suc: false });
  const eden = await s.le("LeagueTOR_10");
  assert.equal(eden.first, true);
  assert.equal(s.o.items!["2"]["936"], 500);
  assert.deepEqual(eden.mytasks, [{ tid, type: 0, name: "芭芭拉", state: 0 }]);
  assert.deepEqual(await s.le("LeagueTOR_3", { tid }), { suc: false, bonus: [] });
  assert.deepEqual(await s.le("LeagueTOR_2", { tid }), { suc: true });
  assert.equal(s.o.items!["2"]["936"], undefined);
  assert.deepEqual(await s.le("LeagueTOR_3", { tid }), { suc: true, bonus: [{ id: 4, num: 20 }, { id: 5, num: 20 }, { id: 6, num: 1 }] });
  assert.equal(s.o.items!["2"]["940"], 20);
  assert.equal(s.o.items!["2"]["939"], 1);
  assert.equal(s.o.alliance!.contribute, 20);
  assert.equal(s.board()[0].days["2014-01-06"][1], 20);
  // New orders: for a 魔法棒, bought for 5 星币.
  assert.deepEqual(await s.le("LeagueTOR_4"), { res: 0, tasks: [] });
  assert.deepEqual(await s.le("LeagueTOR_12", { num: 1 }), { res: 1, bn: [{ type: 2, id: 941, num: 1 }] });
  assert.equal((await s.le("LeagueTOR_4")).res, 1);
});

test("我要下单: one's own 亚比 raised for the panels' prices", async () => {
  const s = setup();
  await s.join();
  const pet = s.o.pets![0];
  // 学习力: 攻击 and 速度 to 255 each (510): 星币 by its zone (425–510: 80 + ⌈85/8⌉).
  assert.deepEqual(await s.le("LeagueTOR_9", { pid: pet.id, indexs: [1, 5] }), { res: 1 });
  assert.deepEqual(pet.ev, [0, 255, 0, 0, 0, 255]);
  assert.equal(s.o.xingbi, 1000 - (80 + Math.ceil(85 / 8)));
  // 天赋 to 千载难逢 (frame 4) for 10000 晶币.
  pet.iv = [5, 5, 5, 5, 5, 5];
  assert.deepEqual(await s.le("LeagueTOR_8", { pid: pet.id, level: 4 }), { res: 1 });
  assert.deepEqual(pet.iv, [35, 35, 35, 35, 35, 35]);
  assert.equal(s.o.score, 90000);
  // Its level to 30 for 晶币.
  assert.deepEqual(await s.le("LeagueTOR_7", { pid: pet.id, level: 30 }), { res: 1 });
  assert.equal(pet.level, 30);
  assert.ok(s.o.score! < 90000);
});
