import assert from "node:assert/strict";
import { test } from "node:test";
import { FIRE, GAME_DAILY, NUO, WATER, installStarshine, type StarshineOwner } from "../src/game/sfs2013/starshine.ts";
import type { PetRecord, PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

function setup() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVarOnce: () => {} } as unknown as World;
  const nuo = (id: number, level: number) => ({ id, race: 1465, level, exp: 0 }) as unknown as PetRecord;
  const o: StarshineOwner = { id: 1, name: "小奥拉", xingbi: 200, items: {}, pets: [nuo(7, 32), nuo(8, 45), nuo(9, 20)] } as StarshineOwner;
  const day = { v: "2013-03-01" };
  installStarshine(world, { load: async () => o, save: async () => {}, tables: async () => ({}) as PetTables, today: () => day.v });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const replies: [string | undefined, Record<string, any>][] = [];
    const ctx = { params, session: {}, reply: (b: Record<string, unknown>, c?: string) => replies.push([c, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return replies;
  };
  return { o, call, day };
}

test("火星诺: the day's 火纹徽章 once, 星币 for a 大师, evolution when all five are beaten, a second round", async () => {
  const { o, call, day } = setup();
  assert.deepEqual((await call("HolidayExtension.20130301_FN1")).at(-1)![1], { wininfo: 0, rt: 0, hasevo: false, hasget: false });
  assert.deepEqual((await call("HolidayExtension.20130301_FN5")).at(-1)![1].bn, [{ type: 2, id: FIRE.item, num: FIRE.daily }]);
  assert.equal(o.items!["2"][String(FIRE.item)], FIRE.daily);
  assert.deepEqual((await call("HolidayExtension.20130301_FN5")).at(-1)![1].bn, [], "once a day");
  day.v = "2013-03-02";
  assert.equal((await call("HolidayExtension.20130301_FN1")).at(-1)![1].hasget, false);
  // The 特训 game, up to its day's limit.
  await call("HolidayExtension.20130301_FN2", { num: GAME_DAILY + 5 });
  assert.equal(o.items!["2"][String(FIRE.item)], FIRE.daily + GAME_DAILY);
  assert.deepEqual((await call("HolidayExtension.20130301_FN2", { num: 3 })).at(-1)![1].bn, []);
  // 星币: 5 for the first 大师.
  assert.equal((await call("HolidayExtension.20130301_FN3", { index: 0 })).at(-1)![1].res, 1);
  assert.equal(o.xingbi, 200 - FIRE.price[0]);
  assert.equal((await call("HolidayExtension.20130301_FN3", { index: 0 })).at(-1)![1].res, 0, "beaten already");
  assert.equal((await call("HolidayExtension.20130301_FN4", { pmid: 7 })).at(-1)![1].res, false, "four left");
  o.starshine!.fire!.won = 0b11111;
  assert.equal((await call("HolidayExtension.20130301_FN4", { pmid: 9 })).at(-1)![1].res, false, "under Lv30");
  assert.equal((await call("HolidayExtension.20130301_FN4", { pmid: 7 })).at(-1)![1].res, true);
  assert.equal(o.pets![0].race, NUO.fire);
  assert.equal((await call("HolidayExtension.20130301_FN4", { pmid: 8 })).at(-1)![1].res, false, "one a round");
  await call("HolidayExtension.20130301_FN6");
  assert.deepEqual((await call("HolidayExtension.20130301_FN1")).at(-1)![1], { wininfo: 0, rt: 1, hasevo: false, hasget: false });
  o.starshine!.fire!.won = 0b11111;
  assert.equal((await call("HolidayExtension.20130301_FN4", { pmid: 8 })).at(-1)![1].res, true);
  assert.equal(o.pets![1].race, NUO.fire);
  await call("HolidayExtension.20130301_FN6");
  assert.equal((await call("HolidayExtension.20130301_FN1")).at(-1)![1].hasevo, true, "two rounds only");
});

test("水星诺: 6 水纹徽章 a day, one a game, 星币 refused when short", async () => {
  const { o, call } = setup();
  assert.equal((await call("HolidayExtension.ShuiXingNuo_5")).at(-1)![1].suc, true);
  assert.equal((await call("HolidayExtension.ShuiXingNuo_5")).at(-1)![1].suc, false);
  assert.equal((await call("HolidayExtension.ShuiXingNuo_3")).at(-1)![1].suc, true);
  assert.equal(o.items!["2"][String(WATER.item)], WATER.daily + 1);
  o.xingbi = 30;
  assert.equal((await call("HolidayExtension.ShuiXingNuo_4", { id: 4 })).at(-1)![1].res, 101);
  assert.equal((await call("HolidayExtension.ShuiXingNuo_4", { id: 3 })).at(-1)![1].res, 1);
  assert.equal((await call("HolidayExtension.ShuiXingNuo_4", { id: 3 })).at(-1)![1].res, -1);
  assert.equal((await call("HolidayExtension.ShuiXingNuo_1")).at(-1)![1].flag, 0b1000);
  o.starshine!.water!.won = 0b11111;
  assert.equal((await call("HolidayExtension.ShuiXingNuo_2", { petId: 7 })).at(-1)![1].suc, true);
  assert.equal(o.pets![0].race, NUO.water);
  assert.equal((await call("HolidayExtension.ShuiXingNuo_1")).at(-1)![1].done, true);
});

test("数码星诺: evolution at 32 数码点, then one more round", async () => {
  const { o, call } = setup();
  assert.deepEqual((await call("HolidayExtension.20130308_SMN1")).at(-1)![1], { buff: [0, 0, 0, 0], scl: 0, evo: false, rt: 0, hgn: 0 });
  assert.equal((await call("HolidayExtension.20130308_SMN3")).at(-1)![1].suc, false, "nothing to start again");
  o.starshine!.digital!.won = 31;
  assert.equal((await call("HolidayExtension.20130308_SMN2", { pmid: 7 })).at(-1)![1].res, false);
  o.starshine!.digital!.won = 32;
  assert.equal((await call("HolidayExtension.20130308_SMN2", { pmid: 7 })).at(-1)![1].res, true);
  assert.equal(o.pets![0].race, NUO.digital);
  assert.equal((await call("HolidayExtension.20130308_SMN1")).at(-1)![1].hgn, 1);
  assert.equal((await call("HolidayExtension.20130308_SMN3")).at(-1)![1].suc, true);
  assert.deepEqual((await call("HolidayExtension.20130308_SMN1")).at(-1)![1], { buff: [0, 0, 0, 0], scl: 0, evo: false, rt: 1, hgn: 1 });
});

test("天启之心's quests keep their 光明 / 黑暗 scale; the later clothes are not given", async () => {
  const { installLaterQuests } = await import("../src/game/sfs2013/laterquests.ts");
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world) } as unknown as World;
  const o: { apocScale?: number } = {};
  installLaterQuests(world, { load: async () => o, save: async () => {} });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const replies: Record<string, unknown>[] = [];
    await handlers.get(key)!({ params, reply: (b: Record<string, unknown>) => replies.push(b) } as unknown as XtContext, key);
    return replies.at(-1)!;
  };
  assert.deepEqual(await call("HolidayExtension.141010Task_get"), { v: 0 });
  await call("HolidayExtension.141010Task_set", { v: 3 });
  assert.deepEqual(await call("HolidayExtension.141010Task_get"), { v: 3 });
  await call("HolidayExtension.141010Task_set", { v: 40 });
  assert.equal(o.apocScale, 3, "off the scale: kept as it was");
  assert.equal((await call("HolidayExtension.141024MLT_getcloth")).suc, false);
});
