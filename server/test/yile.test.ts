import assert from "node:assert/strict";
import { test } from "node:test";
import type { Msg } from "../src/game/sfs2013/battle.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";
import { YILE, installYile, type YileOwner } from "../src/game/sfs2013/yile.ts";

function setup() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), handlers } as unknown as World;
  const o: YileOwner = { id: 10001, name: "小奥拉", xingbi: 1000, items: {} } as YileOwner;
  const clock = { day: "2013-12-27" };
  installYile(world, { load: async () => o, save: async () => {}, today: () => clock.day, rng: () => 0 });
  const call = async (cmd: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const key = `HolidayExtension.${cmd}`;
    const ctx = { params, reply: (b: Record<string, unknown>, c = cmd) => out.push([c, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const last = async (cmd: string, params: Record<string, unknown> = {}) => (await call(`131227DemonTrial_${cmd}`, params)).at(-1)![1] as Record<string, any>;
  return { o, clock, call, last };
}

test("伊乐's 六龙试炼: 炎龙's 火种 for 星币, 影龙's three stages, each 奖励 once", async () => {
  const s = setup();
  assert.deepEqual(await s.last("p"), { f: 0 });
  assert.deepEqual(await s.last("p0"), { fn: 0, f: false });
  assert.deepEqual(await s.last("f", { f: true }), { r: 1, f: true });
  const b0 = await s.last("bp0");
  assert.deepEqual(b0, { r: 1, n: 10, bn: [{ type: 2, id: 419, num: 8 }, { type: 2, id: 524, num: 10 }] });
  assert.equal(s.o.xingbi, 1000 - 20);
  assert.deepEqual(await s.last("bp0"), { r: 0, n: 10, bn: [] });
  assert.deepEqual([(await s.last("a")).p, (await s.last("a")).p], [1, 2]);
  const a3 = await s.last("a");
  assert.equal(a3.p, 3);
  assert.equal(a3.bn.length, 2);
  assert.equal(s.o.items!["2"]["419"], 16);
  assert.deepEqual(await s.last("p"), { f: 0b11 });
});

test("伊乐's 冰龙: ten tries a day; S (no life bought) passes it; a life for 5 星币", async () => {
  const s = setup();
  assert.deepEqual(await s.last("p2"), { p: false, s: -1, l: 10 });
  await s.call("SeaIsland_1");
  assert.deepEqual((await s.call("SeaIsland_4")).at(-1)![1], { res: 1 });
  assert.equal(s.o.xingbi, 995);
  assert.deepEqual((await s.call("SeaIsland_2")).at(-1)![1], { type: 1, bn: [] }, "A");
  assert.deepEqual(await s.last("p2"), { p: false, s: 1, l: 9 });
  await s.call("SeaIsland_1");
  assert.deepEqual((await s.call("SeaIsland_2")).at(-1)![1], { type: 0, bn: [] }, "S");
  assert.deepEqual(await s.last("p2"), { p: true, s: 0, l: 8 });
  s.o.yile!.used2 = 10;
  assert.deepEqual((await s.call("SeaIsland_1")).at(-1)![1], { res: 0 });
  s.clock.day = "2013-12-28";
  assert.equal((await s.last("p2")).l, 10);
});

test("伊乐's 翼龙 (12 星币), 巨龙 (three wins), 光龙 (光之力 by score, 30 the egg)", async () => {
  const s = setup();
  assert.deepEqual((await s.last("bp3")).r, 1);
  assert.deepEqual(await s.last("p3"), { s: 2014, p: true });
  assert.equal((await s.last("e4", { i: 0 })).r, 1);
  assert.deepEqual(await s.last("s4", { r: false }), { r: 0, s: 0 });
  await s.last("s4", { r: true });
  await s.last("s4", { r: true });
  const w = await s.last("s4", { r: true });
  assert.equal(w.s, YILE.duel);
  assert.deepEqual(w.bn, [{ type: 2, id: 506, num: 2 }, { type: 2, id: 524, num: 10 }, { type: 2, id: 419, num: 10 }]);
  assert.equal((await s.last("e4", { i: 3 })).r, 0);
  assert.deepEqual(await s.last("s5", { s: 50 }), { p: 0, a: 0, bn: [] });
  assert.deepEqual(await s.last("s5", { s: 900 }), { p: 2, a: 2, bn: [] });
  assert.deepEqual(await s.last("s5", { s: 6000 }), { p: 8, a: 6, bn: [] });
  const buy = await s.last("bp5");
  assert.deepEqual(buy, { r: 1, n: 22, bn: [{ type: 5, id: YILE.egg, num: 1 }] });
  assert.equal(s.o.items!["5"][String(YILE.egg)], 1);
  assert.equal((await s.last("e5")).r, 0);
  assert.deepEqual(await s.last("p"), { f: 0b111000 });
});
