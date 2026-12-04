import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { AL, addContribution, installAlliance, type AllianceOwner, type AllianceRow } from "../src/game/sfs2013/alliance.ts";
import type { Msg } from "../src/game/sfs2013/battle.ts";
import { makePet, type PetTables } from "../src/game/sfs2013/pets.ts";
import { applyPetItem } from "../src/game/sfs2013/petitems.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

function setup(rolls: number[] = []) {
  let day = "2014-01-06";
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers } as unknown as World;
  const users: Record<string, AllianceOwner> = {};
  const user = (name: string) =>
    (users[name] ??= { id: 10000 + Object.keys(users).length, name, xingbi: 100, score: 0, items: {}, pets: [makePet(tables, 3, 30, day, 1)] } as AllianceOwner);
  let board: AllianceRow[] = [];
  let i = 0;
  const deps = {
    load: async (ctx: XtContext) => user((ctx as unknown as { player: { name: string } }).player.name),
    save: async () => {},
    today: () => day,
    now: () => Date.parse(day + "T08:00:00Z"),
    tables: async () => tables,
    rng: () => rolls[i++ % Math.max(1, rolls.length)] ?? 0.5,
    givePet: async (o: AllianceOwner, race: number, level: number): Promise<Msg[]> => {
      o.pets!.push(makePet(tables, race, level, day, 9));
      return [];
    },
    board: { get: async () => board, update: async (f: (r: AllianceRow[]) => AllianceRow[]) => (board = f(board)) },
  };
  installAlliance(world, deps);
  const call = async (name: string, cmd: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, player: { name }, reply: (b: Record<string, unknown>, c = cmd) => out.push([c, b]) } as unknown as XtContext;
    await handlers.get(`LeagueExtension.${cmd}`)!(ctx, cmd);
    return out;
  };
  const le = async (name: string, cmd: string, params: Record<string, unknown> = {}) =>
    (await call(name, cmd, params)).find(([c]) => c === cmd)![1] as Record<string, any>;
  return { user, le, call, deps, board: () => board, next: (d: string) => (day = d) };
}

test("联盟: join, the VS bar and ranks by 贡献, 转换联盟 clears it", async () => {
  const s = setup();
  assert.deepEqual(await s.le("a", "LE_13"), { c: -1, ct: 0, jt: 0, ol: [-1, -1], oe: [0, 0] });
  assert.deepEqual(await s.le("a", "LE_1", { c: 0 }), { r: 1 });
  assert.deepEqual(await s.le("a", "LE_1", { c: 1 }), { r: 0 });
  assert.deepEqual(await s.le("b", "LE_1", { c: 0 }), { r: 1 });
  assert.deepEqual(await s.le("c", "LE_1", { c: 1 }), { r: 1 });
  await addContribution(s.deps, s.user("a"), 0, 30);
  await addContribution(s.deps, s.user("b"), 1, 50);
  await addContribution(s.deps, s.user("c"), 0, 10);
  assert.deepEqual(await s.le("a", "LE_0"), { cs: [80, 10], rk: 2 });
  const total = await s.le("a", "LE_9", { LId: 0, TId: 0 });
  assert.deepEqual(total.t1.map((r: { dd: string; c: number }) => [r.dd, r.c]), [["b", 50], ["a", 30]]);
  assert.equal(total.c1, 30);
  assert.equal(total.rk1, 2);
  const trainer = await s.le("a", "LE_9", { LId: 0, TId: 1 });
  assert.deepEqual(trainer.t1.map((r: { dd: string }) => r.dd), ["a"]);
  assert.equal(trainer.rk1, 1);
  // Another 联盟's list: one's own is not shown.
  assert.equal((await s.le("a", "LE_9", { LId: 1, TId: 0 })).rk1, -1);
  assert.deepEqual(await s.le("a", "LE_18"), { oc: [30, 0] });
  assert.deepEqual(await s.le("a", "LE_2", { c: 1 }), { r: 1 });
  assert.deepEqual(await s.le("a", "LE_13"), { c: 1, ct: 0, jt: Date.parse("2014-01-06T08:00:00Z"), ol: [-1, -1], oe: [0, 0] });
  assert.deepEqual((await s.le("a", "LE_0")).cs, [50, 10]);
});

test("排名奖励: yesterday's rank in a 公会, once a day; after the list, a 摇摇果实", async () => {
  const s = setup();
  await s.le("a", "LE_1", { c: 0 });
  await s.le("b", "LE_1", { c: 0 });
  await addContribution(s.deps, s.user("a"), 0, 20);
  await addContribution(s.deps, s.user("b"), 0, 40);
  s.next("2014-01-07");
  assert.deepEqual(await s.le("a", "LE_11"), { rk0: [2, -1], rk1: [2, -1], f: 0 });
  const got = await s.le("a", "LE_12", { TId: 0 });
  assert.deepEqual(got, { r: true, bn: [{ type: 101, id: 0, num: 60000 }, { type: 100, id: 0, num: 6000 }] });
  assert.equal(s.user("a").score, 6000);
  assert.equal((await s.le("a", "LE_12", { TId: 0 })).r, false);
  const none = await s.le("a", "LE_12", { TId: 1 });
  assert.deepEqual(none.bn, [{ type: 2, id: 419, num: 1 }]);
  assert.equal((await s.le("a", "LE_11")).f, 3);
});

test("奖池: the 转盘 for 20 联盟币, 5 a day; the 一等奖 goes up its list", async () => {
  // rng 0: the first place drawn (一等奖).
  const s = setup([0]);
  const a = s.user("a");
  await s.le("a", "LE_1", { c: 0 });
  a.items!["2"] = { [AL.token]: 200 };
  const first = await s.le("a", "LE_4");
  assert.deepEqual(first, { r: 1, i: 0, bn: [{ type: 2, id: 665, num: 1 }], si: 1 });
  const second = await s.le("a", "LE_4");
  assert.deepEqual(second.bn, [{ type: 2, id: 1070, num: 1 }]);
  // 超级学习力果 and the two 特性 are skipped: 黄金许愿盒, then 时间之神 (the 亚比) for good.
  assert.deepEqual((await s.le("a", "LE_4")).bn, [{ type: 2, id: 257, num: 1 }]);
  assert.deepEqual((await s.le("a", "LE_4")).bn, []);
  assert.equal(a.pets!.at(-1)!.race, 114);
  assert.equal((await s.le("a", "LE_4")).r, 1);
  assert.equal((await s.le("a", "LE_4")).r, 2);
  assert.equal(a.items!["2"][String(AL.token)], 200 - 5 * AL.turn.price);
  const panel = await s.le("a", "LE_3");
  assert.equal(panel.l1, 0);
  assert.equal(panel.l2, AL.layer.tries);
});

test("奖池: 彩球 of the next 层, a 层 without its 彩球 refused, 彩球 and tries bought", async () => {
  // rng 0.3 on 层 0 (five places drawn): the second, 2 蓝球.
  const s = setup([0.3]);
  const a = s.user("a");
  await s.le("a", "LE_1", { c: 0 });
  a.items!["2"] = { [AL.token]: 100 };
  const got = await s.le("a", "LE_5", { l: 0 });
  assert.deepEqual(got, { r: 1, gb: true, bn: [], i: 1 });
  assert.deepEqual((await s.le("a", "LE_3")).cs, [0, 2, 0, 0, 0]);
  assert.equal((await s.le("a", "LE_5", { l: 2 })).r, 4);
  // 3 绿球 for 层 2 at 5 星币 each.
  assert.deepEqual(await s.le("a", "LE_6", { i: 2 }), { r: 1, n: 3 });
  assert.equal(a.xingbi, 85);
  assert.equal((await s.le("a", "LE_5", { l: 2 })).r, 1);
  assert.equal((await s.le("a", "LE_5", { l: 0 })).r, 3);
  assert.deepEqual(await s.le("a", "LE_7"), { r: 1 });
  assert.equal((await s.le("a", "LE_3")).l2, AL.layer.tries + 5 - 2);
});

test("兑奖: prices, the weekly and once-only limits, 加比 and its 进化石", async () => {
  const s = setup();
  const a = s.user("a");
  assert.equal((await s.le("a", "LE_8", { i: 12 })).r, -1);
  await s.le("a", "LE_1", { c: 1 });
  a.items!["2"] = { [AL.token]: 200, "939": 5 };
  // 11: 加比亚比蛋 for 30 (no limit).
  assert.equal((await s.le("a", "LE_8", { i: 10 })).r, 1);
  assert.equal(a.pets!.at(-1)!.race, 1826);
  // 13: 光加比进化石, once a week.
  assert.deepEqual(await s.le("a", "LE_8", { i: 12 }), { r: 1, bn: [{ type: 2, id: 1127, num: 1 }] });
  assert.equal((await s.le("a", "LE_8", { i: 12 })).r, -4);
  // 1: 训练师加比进化石, 50 联盟币 and 5 训练师勋章.
  assert.equal((await s.le("a", "LE_8", { i: 0 })).r, 1);
  assert.equal(a.items!["2"]["939"], undefined);
  // 4: LV.1上古之印 (a 特性: not in the revival).
  assert.equal((await s.le("a", "LE_8", { i: 3 })).r, 900);
  assert.equal((await s.le("a", "LE_8", { i: 2 })).r, -2);
  const n = (await s.le("a", "LE_3")).n;
  assert.equal(n[12], 1);
  assert.equal(n[10], 0);
  s.next("2014-01-13");
  assert.equal((await s.le("a", "LE_3")).n[12], 0);
  // The stone makes 加比 光·加比.
  const jiabi = a.pets!.find((p) => p.race === 1826)!;
  const used = applyPetItem(tables, a, 1127, jiabi);
  assert.equal(used.ok, true);
  assert.equal(jiabi.race, 1842);
});

test("万众天赋果 and 王者无敌果 raise the 天赋, not past what it is", () => {
  const o = { items: {} } as AllianceOwner;
  const p = makePet(tables, 3, 30, "2014-01-06", 1);
  p.iv = [10, 10, 10, 10, 10, 10];
  assert.equal(applyPetItem(tables, o, 681, p).ok, true);
  assert.deepEqual(p.iv, [51, 51, 51, 51, 51, 35]);
  assert.equal(applyPetItem(tables, o, 681, p).ok, false);
  assert.equal(applyPetItem(tables, o, 1070, p).ok, true);
  assert.deepEqual(p.iv, [62, 62, 62, 62, 62, 62]);
});
