import assert from "node:assert/strict";
import { test } from "node:test";
import type { Msg } from "../src/game/sfs2013/battle.ts";
import { installKingEpic, KING_EGGS, KING_STATE, YEAR_EGG, YEAR_INDEX, YEAR_MONTHS, type KingEpicOwner } from "../src/game/sfs2013/kingepic.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

function harness(vip: boolean) {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), handlers } as unknown as World;
  const o: KingEpicOwner = { vip, items: {} };
  installKingEpic(world, { load: async () => o, save: async () => {} });
  const call = async (cmd: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, reply: (b: Record<string, unknown>, c = cmd) => out.push([c, b]) } as unknown as XtContext;
    await handlers.get(`MemberExtension.${cmd}`)!(ctx, cmd);
    return out;
  };
  const get = (out: Msg[], cmd: string) => out.find(([c]) => c === cmd)?.[1] as Record<string, any> | undefined;
  return { o, call, get };
}

test("万王史诗: a 蓝宝石 takes each month's 圣王 and the 万王之王 once, as eggs", async () => {
  const h = harness(true);
  const first = h.get(await h.call("KE11_12"), "KE11_12")!;
  assert.equal(first.res, Array(12).fill(KING_STATE.CAN_GET).join(","));
  assert.equal(first.need, 0);
  assert.equal(first.dragon, KING_STATE.CAN_GET);
  assert.equal(first.fop, 2);
  // 混沌巨龙, the panel's month (CURRENT_MONTH 11), then 天冲's from the months before.
  const out = await h.call("KE11_13", { id: 11 });
  assert.equal(h.get(out, "KE11_13")!.res, true);
  assert.equal(h.get(out, "onAmountUpdated")!.amount, `5_${KING_EGGS[11]}_0_1`);
  assert.equal(h.o.items!["5"]![String(KING_EGGS[11])], 1);
  assert.equal(h.get(await h.call("KE11_13", { id: 11 }), "KE11_13")!.res, false); // taken
  assert.equal(h.get(await h.call("KE11_13", { id: 0 }), "KE11_13")!.res, true);
  assert.equal(h.o.items!["5"]!["1870"], 1);
  assert.equal(h.get(await h.call("KE11_13", { id: YEAR_INDEX }), "KE11_13")!.res, true);
  assert.equal(h.o.items!["5"]![String(YEAR_EGG)], 1);
  assert.equal(h.get(await h.call("KE11_13", { id: 13 }), "KE11_13")!.res, false); // the ride: not given
  const after = h.get(await h.call("KE11_12"), "KE11_12")!;
  assert.equal(after.res.split(",")[0], String(KING_STATE.GOT));
  assert.equal(after.res.split(",")[11], String(KING_STATE.GOT));
  assert.equal(after.res.split(",")[5], String(KING_STATE.CAN_GET));
  assert.equal(after.dragon, KING_STATE.GOT);
});

test("万王史诗: none without 蓝宝石, a year of it asked", async () => {
  const h = harness(false);
  const st = h.get(await h.call("KE11_12"), "KE11_12")!;
  assert.equal(st.res, Array(12).fill(KING_STATE.CAN_NOT_GET).join(","));
  assert.equal(st.need, YEAR_MONTHS);
  assert.equal(st.dragon, KING_STATE.CAN_NOT_GET);
  assert.equal(h.get(await h.call("KE11_13", { id: 3 }), "KE11_13")!.res, false);
  assert.equal(h.o.items!["5"], undefined);
});
