import assert from "node:assert/strict";
import { test } from "node:test";
import type { Msg } from "../src/game/sfs2013/battle.ts";
import { MAGICCCD, installMagicClass, type MagicClassOwner } from "../src/game/sfs2013/magicclass.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

function setup() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), handlers } as unknown as World;
  const o: MagicClassOwner = { score: 100 };
  const clock = { day: "2013-07-12", now: 1_000_000 };
  installMagicClass(world, { load: async () => o, save: async () => {}, today: () => clock.day, now: () => clock.now });
  const call = async (cmd: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const key = `HolidayExtension.${cmd}`;
    const ctx = { params, reply: (b: Record<string, unknown>, c = cmd) => out.push([c, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const last = async (cmd: string, params: Record<string, unknown> = {}) => (await call(cmd, params)).at(-1)![1] as Record<string, any>;
  /** A game of n 饼干. */
  const play = async (n: number) => {
    assert.deepEqual(await last("130712kafu_start1"), { suc: true });
    clock.now += 60_000;
    return last("130712kafu_end1", { num: n });
  };
  return { o, clock, call, last, play };
}

test("魔法脆脆多: five games a day, their 饼干 kept as 密语魔法", async () => {
  const s = setup();
  assert.deepEqual(await s.call("2013kafuka_KFSCENELOG", { scene: "princecollege" }), [], "the room's log: nothing answered");
  assert.deepEqual(await s.last("130712kafu_game1"), { game: MAGICCCD.daily });
  assert.deepEqual(await s.last("130712kafu_end1", { num: 10 }), { suc: false }, "no game begun");
  assert.deepEqual(await s.play(30), { suc: true });
  assert.deepEqual(await s.last("130712kafu_token"), { token: 30 });
  assert.deepEqual(await s.play(46), { suc: false }, "more than the game's 45");
  assert.deepEqual(await s.last("130712kafu_start1"), { suc: true });
  assert.deepEqual(await s.last("130712kafu_end1", { num: 20 }), { suc: false }, "too short");
  assert.deepEqual(await s.play(45), { suc: true });
  assert.deepEqual(await s.play(45), { suc: true });
  assert.deepEqual(await s.last("130712kafu_game1"), { game: 0 });
  assert.deepEqual(await s.last("130712kafu_start1"), { suc: false }, "no game left today");
  assert.deepEqual(await s.last("130712kafu_token"), { token: 120 });
  s.clock.day = "2013-07-13";
  assert.deepEqual(await s.last("130712kafu_game1"), { game: MAGICCCD.daily }, "a new day");
  assert.deepEqual(await s.last("130712kafu_token"), { token: 120 }, "the 密语魔法 stay");
});

test("密语魔法换大礼: 晶币 at 60, 摇摇果 at 100, 小鹿 at 120, for their 密语魔法", async () => {
  const s = setup();
  s.o.magicClass = { day: "2013-07-12", token: 119 };
  assert.deepEqual(await s.last("130712kafu_exchange1", { index: 2 }), { suc: false, bn: [] });
  const coins = await s.call("130712kafu_exchange1", { index: 0 });
  assert.deepEqual(coins.at(-1)![1], { suc: true, bn: [{ type: 100, id: -1, num: 111 }] });
  assert.ok(coins.some(([c, b]) => c === "onScoreUpdated" && (b as { score: number }).score === 211));
  assert.equal(s.o.magicClass.token, 59);
  s.o.magicClass.token = 220;
  const fruit = await s.call("130712kafu_exchange1", { index: 1 });
  assert.deepEqual(fruit.at(-1)![1], { suc: true, bn: [{ type: 2, id: 419, num: 1 }] });
  assert.equal(s.o.items!["2"]["419"], 1);
  const deer = await s.call("130712kafu_exchange1", { index: 2 });
  assert.deepEqual(deer.at(-1)![1], { suc: true, bn: [{ type: 12, id: 10040, num: 1 }] });
  assert.ok(deer.some(([c, b]) => c === "onAmountUpdated" && (b as { amount: string }).amount === "12_10040_0_1"));
  assert.equal(s.o.items!["12"]["10040"], 1, "a baby 小小鹿 for the zoo");
  assert.equal(s.o.magicClass.token, 0);
  assert.deepEqual(await s.last("130712kafu_exchange1", { index: 3 }), { suc: false, bn: [] });
});
