import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { FLY_GAME, ZEFEN, ZEFEN_SCORE, ZEFEN_WAIT, ZEMIAO, ZESHI, installClockStar, zefenScore, type ClockOwner } from "../src/game/sfs2013/clockstar.ts";
import { makePet, type PetTables } from "../src/game/sfs2013/pets.ts";
import { recordWin } from "../src/game/sfs2013/wins.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
};

test("时钟大殿: the clocks say which are fixed (zb-1), a clock is fixed after its 通灵巫师 is beaten, then 泽秒 becomes 泽时", async () => {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVarOnce: () => {}, fights: new Map() } as unknown as World;
  const o: ClockOwner = { id: 1, name: "小奥拉" } as never;
  o.pets = [makePet(tables, 913, 50, "d", 1)];
  installClockStar(world, { load: async () => o, save: async () => {}, tables: async () => tables });
  const session = { data: {} } as never;
  const call = async (cmd: string, params: Record<string, unknown> = {}) => {
    const out: [string, Record<string, unknown>][] = [];
    const ctx = { params, session, reply: (b: Record<string, unknown>, c = cmd) => out.push([c, b]) } as unknown as XtContext;
    await handlers.get(`PeriodicActiveExtension.${cmd}`)!(ctx, cmd);
    return out;
  };
  assert.deepEqual(await call("zb-1"), [["zb-1", { fl: 0 }]], "none fixed: all three clickable");
  assert.equal((await call("zb-2", { id: 0 }))[0][1].res, 0, "no win, no fix");
  for (const id of [0, 1, 2]) {
    recordWin(session, 30869, "clockstar3");
    assert.equal((await call("zb-2", { id }))[0][1].res, 1);
  }
  assert.deepEqual(await call("zb-1"), [["zb-1", { fl: 7 }]]);
  o.pets!.unshift(makePet(tables, 1, 10, "d", 2));
  assert.deepEqual((await call("zb-3")).at(-1), ["zb-3", { res: 1 }], "only a 泽秒 first");
  o.pets!.shift();
  const out = await call("zb-3");
  assert.deepEqual(out.at(-1), ["zb-3", { res: 0, pid: o.pets![0].id, raceId: 915 }]);
  assert.equal(out[0][0], "2211", "the bag's 亚比 changes");
  assert.equal(o.pets![0].level, 1);
  assert.deepEqual(o.pets![0].ev, [0, 0, 0, 0, 0, 0]);
  assert.deepEqual(await call("zb-1"), [["zb-1", { fl: 0 }]], "the clocks start again");
});

test("泽分: 飞越时间海's 54e_1 for a first 亚比 泽秒 is noted; the game's score (1000 or more, in time) makes it 泽分 Lv1, 学习力 cleared", async () => {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), handlers, setUserVarOnce: () => {}, fights: new Map() } as unknown as World;
  // Another 54e_1 installed before (超进化, 尤亚 …): what is not 泽分's goes on to it.
  handlers.set("PetExtension2.54e_1", async (ctx) => ctx.reply({ before: true }, "54e_1"));
  const o: ClockOwner = { id: 1, name: "小奥拉" } as never;
  o.pets = [makePet(tables, 913, 40, "d", 1), makePet(tables, 1, 10, "d", 2)];
  o.pets[0].ev = [10, 10, 10, 10, 10, 10];
  let now = 1_000_000;
  installClockStar(world, { load: async () => o, save: async () => {}, tables: async () => tables, now: () => now });
  const out: [string, Record<string, unknown>][] = [];
  const ctx = (params: Record<string, unknown>) => ({ params, session: { data: {} }, reply: (b: Record<string, unknown>, c = "54e_1") => out.push([c, b]) }) as unknown as XtContext;
  const ask = async (pid: number, t = 1) => {
    out.length = 0;
    await handlers.get("PetExtension2.54e_1")!(ctx({ pid, t }), "54e_1");
    return out.at(-1);
  };
  const score = (game: string, points: number) => {
    out.length = 0;
    return zefenScore(world, ctx({}), o, tables, game, points, now);
  };
  assert.deepEqual(await ask(2), ["54e_1", { before: true }], "not the first 亚比: the one before");
  assert.deepEqual(await ask(1, 0), ["54e_1", { before: true }], "another kind: the one before");
  // Asked, then a score under 1000: nothing; the ask is spent.
  assert.deepEqual(await ask(1), ["54e_1", { res: 0, pid: 1, raceId: ZEMIAO }]);
  assert.equal(score(FLY_GAME, ZEFEN_SCORE - 1), true);
  assert.equal(o.pets[0].race, ZEMIAO);
  assert.equal(o.zefenAsk, undefined);
  assert.equal(score(FLY_GAME, 3000), false, "no ask, nothing");
  // Another game's score does not spend it; too late, nothing.
  await ask(1);
  assert.equal(score("gameZuMa", 3000), false);
  now += ZEFEN_WAIT + 1;
  score(FLY_GAME, 3000);
  assert.equal(o.pets[0].race, ZEMIAO, "too late");
  // In time, 1000 or more: 泽分 at Lv1, its 学习力 cleared, the client told.
  await ask(1);
  now += 10_000;
  assert.equal(score(FLY_GAME, ZEFEN_SCORE), true);
  assert.equal(o.pets[0].race, ZEFEN);
  assert.equal(o.pets[0].level, 1);
  assert.deepEqual(o.pets[0].ev, [0, 0, 0, 0, 0, 0]);
  assert.equal(out[0][0], "2211");
  // 泽分 is no 泽秒: its 54e_1 goes on.
  assert.deepEqual(await ask(1), ["54e_1", { before: true }]);
});

test("泽家三兄弟 in the wild: 泽秒 a rare of 雕刻时光沙滩; 泽分 and 泽时 are not met wild", () => {
  const wild = JSON.parse(readFileSync(new URL("../../rebuild/static/www.9aola.com/revival/wildpets.json", import.meta.url), "utf8")) as Record<string, { raceId: number; common: number }[]>;
  for (const [room, list] of Object.entries(wild)) {
    for (const race of [ZEFEN, ZESHI]) assert.ok(!list.some((w) => w.raceId === race), `${race} wild in ${room}`);
  }
  assert.deepEqual(wild.clockstar1.find((w) => w.raceId === ZEMIAO)?.common, 0);
});

