import assert from "node:assert/strict";
import { test } from "node:test";
import type { Msg } from "../src/game/sfs2013/battle.ts";
import { installSnowVillage, SNOW, type SnowOwner } from "../src/game/sfs2013/snowvillage.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

function setup(rolls: number[] = [0.5]) {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), handlers } as unknown as World;
  const o: SnowOwner = { id: 1, name: "小奥拉", score: 1000, xingbi: 10, items: {} } as SnowOwner;
  const given: number[] = [];
  let i = 0;
  installSnowVillage(world, {
    load: async () => o,
    save: async () => {},
    rng: () => rolls[i++ % rolls.length],
    givePet: async (_o, race) => (given.push(race), [["2201", { pm: { r: race } }]]),
  });
  const call = async (cmd: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, reply: (b: Record<string, unknown>, c = cmd) => out.push([c, b]) } as unknown as XtContext;
    await handlers.get(`PeriodicActiveExtension.${cmd}`)!(ctx, cmd);
    return out;
  };
  const get = (out: Msg[], cmd: string) => out.find(([c]) => c === cmd)?.[1] as Record<string, any>;
  return { o, call, get, given };
}

test("雪地探宝: a 铲子 for 晶币 or 星币 digs 碎片 and 灵石 at once", async () => {
  // Colour roll 0.5 (红), whole roll 0.5: the 铁铲子 (a sixth whole) finds 碎片, the 金铲子 (half) 灵石.
  const s = setup([0.5, 0.5]);
  const iron = await s.call("91_24", { t: 1 });
  assert.equal(s.get(iron, "91_24").res, "0:439;1:439;2:439");
  assert.deepEqual([s.o.score, s.o.items!["2"]["439"]], [700, 3]);
  const gold = await s.call("91_24", { t: 3 });
  assert.equal(s.get(gold, "91_24").res.split(";").length, SNOW.shovels[3].digs);
  assert.equal(s.o.xingbi, 7);
  s.o.score = 100;
  assert.equal(s.get(await s.call("91_24", { t: 2 }), "91_24").res, "");
});

test("熔铸灵石: three 碎片 for one; 雪人跳舞: two 魔力星星", async () => {
  const s = setup();
  s.o.items!["2"] = { "438": 7 };
  assert.equal(s.get(await s.call("91_26", { st: 1, num: 3 }), "91_26").res, false);
  assert.equal(s.get(await s.call("91_26", { st: 1, num: 2 }), "91_26").res, true);
  assert.deepEqual([s.o.items!["2"]["438"], s.o.items!["2"]["435"]], [1, 2]);
  await s.call("91_29", { num: 99 });
  assert.equal(s.o.items!["2"]["441"], SNOW.starsPerDance);
});

test("召唤英雄亚比: its 召唤条件 taken for the 亚比", async () => {
  const s = setup();
  s.o.items!["2"] = { "441": 6, "435": 5 };
  assert.equal(s.get(await s.call("91_27", { t: 3 }), "91_27").res, false);
  assert.equal(s.get(await s.call("91_27", { t: 1 }), "91_27").res, true);
  assert.deepEqual([s.given, s.o.items!["2"]["441"], s.o.items!["2"]["435"]], [[619], 1, undefined]);
});
