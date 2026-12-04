import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { Msg } from "../src/game/sfs2013/battle.ts";
import { installOutOfPrint, OUT_OF_PRINT, type OutOfPrintOwner } from "../src/game/sfs2013/outofprintpet.ts";
import { speciesOf, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
};

function harness() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), handlers } as unknown as World;
  const o: OutOfPrintOwner & { id: number; name: string } = { id: 1, name: "小奥拉", xingbi: 100, items: {} };
  const clock = { t: Date.UTC(2013, 6, 5, 4), day: "2013-07-05" };
  installOutOfPrint(world, { load: async () => o, save: async () => {}, today: () => clock.day, now: () => clock.t });
  const call = async (cmd: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, session: { id: 1 }, player: { name: o.name }, reply: (b: Record<string, unknown>, c = cmd) => out.push([c, b]) } as unknown as XtContext;
    await handlers.get(`HolidayExtension.20130705_${cmd}`)!(ctx, cmd);
    return out;
  };
  const get = (out: Msg[], cmd: string) => out.find(([c]) => c === cmd)?.[1] as Record<string, any> | undefined;
  const panel = async () => get(await call("JB1"), "20130705_JB1")!;
  const caught = async (index: number) => get(await call("JB3", { index }), "20130705_JB3")!;
  return { o, clock, call, get, panel, caught };
}

test("绝版狂欢: the six eggs are of the 2013 tables, 飞飞龙's line ending in 飞羽龙", () => {
  for (const e of OUT_OF_PRINT.eggs) assert.ok(speciesOf(tables, e), `亚比 ${e}`);
  assert.match(String(tables.pm.species["1355"].evo), /40-1356/);
  assert.equal(tables.pm.species["1356"].n, "飞羽龙");
});

test("绝版狂欢: foods only in a game, a full bar's egg, the rest and the games for 星币", async () => {
  const h = harness();
  assert.deepEqual(await h.panel(), { cd: 0, times: 5, scls: [0, 0, 0, 0, 0, 0] });
  // No game begun: nothing counted.
  assert.equal((await h.caught(3)).res, false);
  await h.call("JB7");
  for (let n = 1; n < 15; n++) assert.deepEqual(await h.caught(3), { res: true, newscl: n, eggres: false, bn: [] });
  const out = await h.call("JB3", { index: 3 });
  assert.deepEqual(h.get(out, "20130705_JB3"), { res: true, newscl: 15, eggres: true, bn: [{ type: 5, id: 1355, num: 1 }] });
  assert.ok(h.get(out, "onAmountUpdated"), "the egg told");
  assert.equal(h.o.items!["5"]["1355"], 1);
  assert.equal((await h.caught(4)).newscl, 1);
  assert.equal((await h.caught(9)).res, false, "no seventh bar");
  // Its end: three minutes' rest, then no game; the rest bought (2 星币 for 180 seconds), then one.
  h.clock.t += 61_000;
  await h.call("JB2");
  assert.deepEqual(await h.panel(), { cd: 180, times: 4, scls: [0, 0, 0, 0, 1, 0] });
  await h.call("JB7");
  assert.equal((await h.caught(0)).res, false, "resting");
  assert.equal(h.get(await h.call("JB4"), "20130705_JB4")!.buyres, 1);
  assert.equal(h.o.xingbi, 98);
  assert.equal((await h.panel()).cd, 0);
  assert.equal(h.get(await h.call("JB4"), "20130705_JB4")!.buyres, 0, "no rest to buy");
  // A game's foods: 40 at most, and none past its time.
  await h.call("JB7");
  for (let n = 0; n < 40; n++) assert.equal((await h.caught(n % 4)).res, true);
  assert.equal((await h.caught(0)).res, false);
  h.clock.t += 61_000;
  await h.call("JB2");
  h.clock.t += 181_000;
  await h.call("JB7");
  h.clock.t += 601_000;
  assert.equal((await h.caught(0)).res, false, "too late");
  // Today's games spent (5), one bought for 5 星币; tomorrow, five again.
  h.clock.t += 181_000;
  for (let k = 0; k < 3; k++) {
    await h.call("JB7");
    await h.call("JB2");
    h.clock.t += 181_000;
  }
  assert.equal((await h.panel()).times, 0);
  await h.call("JB7");
  assert.equal((await h.caught(0)).res, false, "no games left");
  assert.equal(h.get(await h.call("JB5"), "20130705_JB5")!.buyres, 1);
  assert.equal(h.o.xingbi, 93);
  assert.equal((await h.panel()).times, 1);
  h.clock.day = "2013-07-06";
  assert.equal((await h.panel()).times, 5);
});
