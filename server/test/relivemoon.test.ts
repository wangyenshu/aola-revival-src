import assert from "node:assert/strict";
import { test } from "node:test";
import { KMR, installReliveMoon, type ReliveMoonOwner } from "../src/game/sfs2013/relivemoon.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

function setup() {
  const handlers = new Map<string, XtHandler>();
  const joins: ((s: unknown, p: unknown, room: { name: string }) => Promise<void> | void)[] = [];
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), onJoinRoom: (h: (typeof joins)[number]) => joins.push(h) } as unknown as World;
  const o: ReliveMoonOwner = { id: 10001, name: "小奥拉", items: {} } as ReliveMoonOwner;
  const clock = { day: "2014-08-29", now: 1_000_000 };
  installReliveMoon(world, { load: async () => o, save: async () => {}, today: () => clock.day, now: () => clock.now, rng: () => 0 });
  const last = async (cmd: string, params: Record<string, unknown> = {}) => {
    const out: [string, Record<string, any>][] = [];
    const ctx = { params, player: { name: o.name }, session: {}, reply: (b: Record<string, unknown>, c = cmd) => out.push([c, b]) } as unknown as XtContext;
    await handlers.get(`HolidayExtension.140829KMR_${cmd}`)!(ctx, cmd);
    return out.at(-1)![1];
  };
  const join = async (room: string) => {
    for (const h of joins) await h({}, { name: o.name }, { name: room });
  };
  return { o, clock, last, join };
}

test("复活神武月: four kinds of 任务 a day, each 贡献 once: a film, 神武月陨落 finished, a 祈福, a room come into", async () => {
  const s = setup();
  assert.deepEqual(await s.last("panel"), { b: 0, t: 0, c1: 0, c2: 0, cd: 0, top: [] });
  // A film.
  const { t: film } = await s.last("go", { i: 0 });
  assert.equal(film, KMR.kinds[0][0]);
  assert.notEqual((await s.last("ch", { i: 0 })).t, film, "another");
  const { t: film2 } = await s.last("go", { i: 0 });
  await s.last("fin", { i: film });
  assert.equal((await s.last("panel")).c1, 0, "not the one given");
  await s.last("fin", { i: film2 });
  assert.deepEqual(await s.last("panel"), { b: 0, t: 1, c1: KMR.points[0], c2: KMR.points[0], cd: 0, top: [] });
  await s.last("fin", { i: film2 });
  assert.equal((await s.last("panel")).c1, KMR.points[0], "once a day");
  // The quest: only once it is finished.
  await s.last("go", { i: 1 });
  await s.last("fin", { i: KMR.quest });
  assert.equal((await s.last("panel")).t, 1);
  s.o.tasks = { [KMR.questId]: { st: 1 } };
  await s.last("fin", { i: KMR.quest });
  assert.equal((await s.last("panel")).t, 3);
  // A 祈福, then 30 seconds before the next.
  await s.last("go", { i: 2 });
  assert.deepEqual(await s.last("pray", { i: 4 }), { suc: true });
  assert.deepEqual(await s.last("pray", { i: 4 }), { suc: false });
  const p = await s.last("panel");
  assert.equal(p.t, 7);
  assert.equal(p.cd, KMR.cooldown);
  assert.deepEqual(p.top, [{ d: "小奥拉", n: "小奥拉", i: 4 }]);
  // A room: done on coming into it.
  const { t: room } = await s.last("go", { i: 3 });
  await s.join("maintown1");
  assert.equal((await s.last("panel")).t, 7);
  await s.join(KMR.rooms[room]);
  assert.deepEqual(await s.last("panel"), { b: 0, t: 15, c1: 200, c2: 200, cd: KMR.cooldown, top: [{ d: "小奥拉", n: "小奥拉", i: 4 }] });
  // The next day: again.
  s.clock.day = "2014-08-30";
  assert.equal((await s.last("panel")).t, 0);
});

test("复活神武月: the 纪念翅膀 for 700 贡献, once; the 光环 and the third are not given", async () => {
  const s = setup();
  s.o.reliveMoon = { day: s.clock.day, c2: 699 };
  assert.deepEqual(await s.last("take", { i: 0 }), { suc: false, i: 0 });
  s.o.reliveMoon.c2 = 700;
  assert.deepEqual(await s.last("take", { i: 0 }), { suc: true, i: 0 });
  assert.equal(s.o.items!["0"][String(KMR.wings)], 1);
  assert.deepEqual(await s.last("take", { i: 0 }), { suc: false, i: 0 });
  assert.deepEqual(await s.last("take", { i: 1 }), { suc: false, i: 1 });
  assert.equal((await s.last("panel")).b, 1);
});
