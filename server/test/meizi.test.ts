import assert from "node:assert/strict";
import { test } from "node:test";
import { MEIZI, installMeiZi, type MeiZiOwner } from "../src/game/sfs2013/meizi.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

function setup() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world) } as unknown as World;
  const o: MeiZiOwner = { id: 10001, name: "小奥拉", xingbi: 12, items: {} } as MeiZiOwner;
  const clock = { day: "2014-07-18" };
  installMeiZi(world, { load: async () => o, save: async () => {}, today: () => clock.day });
  const last = async (cmd: string, params: Record<string, unknown> = {}) => {
    const out: [string, Record<string, any>][] = [];
    const ctx = { params, reply: (b: Record<string, unknown>, c = cmd) => out.push([c, b]) } as unknown as XtContext;
    await handlers.get(`HolidayExtension.MGF-140718_${cmd}`)!(ctx, cmd);
    return out.at(-1)![1];
  };
  return { o, clock, last };
}

test("莓子的机关大作战: free games, then 5 星币; the 5 waves' 高级摇摇果实 and the 15 waves' egg, once each", async () => {
  const s = setup();
  assert.deepEqual(await s.last("p"), { l: MEIZI.free, c: 0, fp: false });
  assert.deepEqual(await s.last("s", { c: 9 }), { bn: [] }, "no game begun");
  assert.equal((await s.last("e")).r, true);
  assert.deepEqual((await s.last("s", { c: 6 })).bn, [{ type: 2, id: 664, num: 1 }]);
  assert.equal((await s.last("e")).r, true);
  assert.deepEqual((await s.last("s", { c: 99 })).bn, [{ type: 5, id: 2181, num: 1 }]);
  assert.deepEqual(await s.last("p"), { l: MEIZI.free - 2, c: 15, fp: true });
  assert.equal((await s.last("e")).r, true);
  assert.deepEqual((await s.last("s", { c: 15 })).bn, [], "once");
  assert.equal((await s.last("e")).r, false, "none left today");
  assert.equal((await s.last("be")).r, 1);
  assert.equal(s.o.xingbi, 12 - MEIZI.price);
  assert.equal((await s.last("be")).r, 1);
  assert.equal((await s.last("be")).r, 101);
  s.clock.day = "2014-07-19";
  assert.equal((await s.last("p")).l, MEIZI.free);
  assert.equal(s.o.items!["2"]["664"], 1);
  assert.equal(s.o.items!["5"]["2181"], 1);
});
