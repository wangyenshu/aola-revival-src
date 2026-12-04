import assert from "node:assert/strict";
import { test } from "node:test";
import type { Msg } from "../src/game/sfs2013/battle.ts";
import { installVipDragons, VIP_DRAGON_EGGS, VIP_DRAGON_GIFTS, type VipDragonOwner } from "../src/game/sfs2013/vipdragons.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

function harness(vip: boolean) {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), handlers } as unknown as World;
  const o: VipDragonOwner = { vip, items: {} };
  installVipDragons(world, { load: async () => o, save: async () => {} });
  const call = async (cmd: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, reply: (b: Record<string, unknown>, c = cmd) => out.push([c, b]) } as unknown as XtContext;
    await handlers.get(`MemberExtension.${cmd}`)!(ctx, cmd);
    return out;
  };
  const get = (out: Msg[], cmd: string) => out.find(([c]) => c === cmd)?.[1] as Record<string, any> | undefined;
  return { o, call, get };
}

test("神龙使领取: a 蓝宝石's three gifts, each the egg of the 神龙使 chosen, once", async () => {
  const h = harness(true);
  assert.deepEqual(h.get(await h.call("11_22"), "11_22"), { num: VIP_DRAGON_GIFTS, st: 0 });
  const out = await h.call("11_23", { id: 1, gi: 0 });
  assert.equal(h.get(out, "11_23")!.res, true);
  assert.equal(h.get(out, "onAmountUpdated")!.amount, `5_${VIP_DRAGON_EGGS[0]}_0_1`);
  assert.equal(h.o.items!["5"]![String(VIP_DRAGON_EGGS[0])], 1);
  assert.equal(h.get(await h.call("11_23", { id: 1, gi: 3 }), "11_23")!.res, false); // taken
  assert.equal(h.get(await h.call("11_23", { id: 3, gi: 3 }), "11_23")!.res, false); // no fourth
  assert.equal(h.get(await h.call("11_23", { id: 2, gi: 10 }), "11_23")!.res, true);
  assert.equal(h.o.items!["5"]![String(VIP_DRAGON_EGGS[10])], 1);
  assert.deepEqual(h.get(await h.call("11_22"), "11_22"), { num: VIP_DRAGON_GIFTS, st: 0b110 });
});

test("神龙使领取: none without 蓝宝石", async () => {
  const h = harness(false);
  assert.deepEqual(h.get(await h.call("11_22"), "11_22"), { num: 0, st: 0 });
  assert.equal(h.get(await h.call("11_23", { id: 0, gi: 0 }), "11_23")!.res, false);
});
