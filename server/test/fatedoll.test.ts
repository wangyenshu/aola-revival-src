import assert from "node:assert/strict";
import { test } from "node:test";
import {
  FATE_FACE,
  FATE_FIGHT,
  FATE_PET,
  FATE_PIECES,
  FATE_PRIZES,
  FATE_SECONDS,
  FATE_SHOOT,
  FATE_WALK,
  fateFightPay,
  fateOf,
  installFateDoll,
  turnPrize,
  type FateOwner,
} from "../src/game/sfs2013/fatedoll.ts";
import type { PetRecord, PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const PA = "PeriodicActiveExtension.";

function setup() {
  const handlers = new Map<string, XtHandler>();
  const chats: ((s: unknown, p: { name: string }, room: { name: string }, msg: string) => void)[] = [];
  const pushed: [string, Record<string, unknown>][] = [];
  const world = {
    xt: (k: string, h: XtHandler) => (handlers.set(k, h), world),
    onChat: (h: (typeof chats)[number]) => chats.push(h),
    online: () => ({}),
    push: (_s: unknown, c: string, b: Record<string, unknown>) => pushed.push([c, b]),
  } as unknown as World;
  const o: FateOwner & { name: string } = { name: "小奥拉", pets: [{ id: 1, race: 3, level: 10 } as PetRecord], items: {}, score: 0, xingbi: 0 };
  const clock = { ms: Date.UTC(2012, 10, 30, 8) };
  let roll = 0;
  const exp: number[] = [];
  const given: number[] = [];
  const hooks = installFateDoll(world, {
    load: async () => o,
    byName: async (n) => (n === o.name ? o : undefined),
    save: async () => {},
    tables: async () => ({}) as PetTables,
    now: () => clock.ms,
    rng: () => roll,
    givePet: async (_o, race) => (given.push(race), [["2201", { pm: { race } }]]),
    gainExp: (_t, _p, n) => (exp.push(n), []),
  });
  const call = async (cmd: string, params: Record<string, unknown> = {}, room = "huanming") => {
    const out: [string | undefined, Record<string, any>][] = [];
    const ctx = { params, player: { name: o.name, room: { name: room } }, reply: (b: Record<string, unknown>, c?: string) => out.push([c, b]) } as unknown as XtContext;
    await handlers.get(PA + cmd)!(ctx, cmd);
    return out;
  };
  const last = async (cmd: string, params: Record<string, unknown> = {}) => (await call(cmd, params)).find(([c]) => c === cmd)?.[1];
  /** The doll turned up 命运 k. */
  const turn = async (k: number) => {
    roll = (k + 0.5) / 9;
    return last("Dark_10");
  };
  const shotCtx = (room: string) => ({ player: { name: o.name, room: { name: room } }, reply: () => {} }) as unknown as XtContext;
  return { o, clock, call, last, turn, exp, given, pushed, chats, hooks, shotCtx };
}

test("命运玩偶: one 命运 at a time, three minutes; 消除命运 a minute for a 星币", async () => {
  const h = setup();
  assert.deepEqual(await h.last("Dark_4"), { status: -1, cd: 0 });
  assert.deepEqual(await h.last("Dark_3"), { turn: 0, pet: false });
  const r = await h.turn(6);
  assert.deepEqual(r, { suc: true, status: 6, bn: [], pet: false });
  assert.deepEqual(await h.last("Dark_4"), { status: 6, cd: FATE_SECONDS });
  assert.equal((await h.turn(2))!.suc, false, "not while a 命运 is on");
  assert.equal((await h.last("Dark_5", { num: 2 }))!.res, 101, "too few 星币");
  h.o.xingbi = 10;
  const bought = await h.call("Dark_5", { num: 2 });
  assert.deepEqual(bought.at(-1), ["Dark_5", { res: 1 }]);
  assert.deepEqual(bought[0], ["onXingBiUpdate", { xingbi: 8 }]);
  assert.deepEqual(await h.last("Dark_4"), { status: 6, cd: 60 });
  // More minutes than are left: only those left are paid.
  assert.equal((await h.last("Dark_5", { num: 5 }))!.res, 1);
  assert.equal(h.o.xingbi, 7);
  assert.deepEqual(await h.last("Dark_4"), { status: -1, cd: 0 });
  // A 命运 runs out by itself too.
  await h.turn(5);
  h.clock.ms += FATE_SECONDS * 1000;
  assert.deepEqual(await h.last("Dark_4"), { status: -1, cd: 0 });
  assert.deepEqual(await h.last("Dark_3"), { turn: 2, pet: false });
});

test("命运玩偶: a prize every three turns, 幻冥 on the 18th once", async () => {
  const h = setup();
  assert.deepEqual([3, 6, 9, 12, 15, 18, 21].map(turnPrize), [...FATE_PRIZES, FATE_PRIZES[0]]);
  assert.equal(turnPrize(4), 0);
  for (let n = 1; n <= 36; n++) {
    const r = (await h.turn(n % 9))!;
    assert.equal(r.suc, true);
    if (n === 3) assert.deepEqual(r.bn, [{ type: 1, id: FATE_PRIZES[0], num: 1 }]);
    if (n === 18) assert.deepEqual(r.bn, [{ type: 1, id: FATE_PRIZES[5], num: 1 }, { type: 102, id: FATE_PET.race, num: 1 }]);
    if (n === 36) assert.deepEqual(r.bn, [{ type: 1, id: FATE_PRIZES[5], num: 1 }]);
    assert.equal(r.pet, n >= 18);
    h.clock.ms += FATE_SECONDS * 1000;
  }
  assert.deepEqual(h.given, [FATE_PET.race]);
  assert.equal(h.o.items!["1"][String(FATE_PRIZES[0])], 2);
});

test("命运玩偶: the 好运 pay their fights, walks, shots and 表情 while they last", async () => {
  const h = setup();
  // 0 and 1: what a fight with the room's 亚比 brings.
  await h.turn(FATE_FIGHT);
  assert.deepEqual(fateFightPay(h.o, h.clock.ms), { coins: 99 });
  h.clock.ms += FATE_SECONDS * 1000;
  assert.equal(fateFightPay(h.o, h.clock.ms), undefined, "run out");
  await h.turn(FATE_PIECES);
  assert.deepEqual(fateFightPay(h.o, h.clock.ms), { item: [162, 9] });
  h.clock.ms += FATE_SECONDS * 1000;

  // 2: the walk's 经验 the client counted, no more than 10 a second of it.
  await h.turn(FATE_WALK);
  await h.call("Dark_11");
  h.clock.ms += 30_000;
  await h.call("Dark_12", { exp: 99999 });
  assert.deepEqual(h.exp, [300]);
  await h.call("Dark_12", { exp: 100 });
  assert.deepEqual(h.exp, [300], "a walk ends once");
  await h.call("Dark_11");
  h.clock.ms += FATE_SECONDS * 1000;
  await h.call("Dark_12", { exp: 99999 });
  assert.deepEqual(h.exp, [300, 1500], "to the 命运's end");

  // 3: a shot in the room, once in three seconds.
  await h.turn(FATE_SHOOT);
  assert.equal(await h.hooks.shot(h.shotCtx("huanming"), h.o), true);
  assert.equal(await h.hooks.shot(h.shotCtx("huanming"), h.o), false);
  h.clock.ms += 3000;
  assert.equal(await h.hooks.shot(h.shotCtx("starland"), h.o), false, "only in the 命运道馆");
  assert.equal(await h.hooks.shot(h.shotCtx("huanming"), h.o), true);
  assert.deepEqual(h.exp.slice(2), [10, 10]);
  h.clock.ms += FATE_SECONDS * 1000;

  // 4: a 表情 in the room.
  await h.turn(FATE_FACE);
  h.chats[0]({}, { name: h.o.name }, { name: "huanming" }, "你好");
  h.chats[0]({}, { name: h.o.name }, { name: "huanming" }, "[Emote]3");
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(h.o.score, 10);
  assert.deepEqual(h.pushed, [["onScoreUpdated", { score: 10 }]]);
  assert.equal(fateOf(h.o).turn, 5);
});
