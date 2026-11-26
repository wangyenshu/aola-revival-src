import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles } from "../src/game/sfs2013/battle.ts";
import { M7, installMSeven, type M7Owner } from "../src/game/sfs2013/mseven.ts";
import { makePet, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

test("唤醒传说斗士: 光之能量 put in ten times, the 冷却 and its 星币; a 小黑侠 becomes the 宇宙侠; 黑化星宇侠's 封印", async () => {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers } as unknown as World;
  const o: M7Owner = { id: 10001, name: "小奥拉", xingbi: 20, items: {} } as M7Owner;
  o.pets = [makePet(tables, M7.from, 30, "d", 1)];
  const clock = { day: "2012-12-28", now: 1_000_000 };
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => clock.day, rng: () => 0.5, now: () => clock.now });
  installMSeven(world, { load: async () => o, save: async () => {}, tables: async () => tables, today: () => clock.day, now: () => clock.now });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: [string, Record<string, any>][] = [];
    const ctx = { params, player: { name: o.name, room: { name: "msevenstar1" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const last = async (key: string, params: Record<string, unknown> = {}) => (await call(key, params)).at(-1)![1];
  const P = "PeriodicActiveExtension.";
  assert.deepEqual(await last(P + "m7sc_2"), { lt: 0, ei: [0, 1, 2, 3].map((Type) => ({ Type, Count: 0 })), doo: 0 });
  assert.equal((await last(P + "m7sc_3", { t: 0 })).res, 2, "no 光之能量");
  assert.equal((await last(P + "m7sc_6")).r, true);
  assert.equal((await last(P + "m7sc_6")).r, false, "once a day");
  assert.equal(o.items!["2"]["489"], 10);
  assert.deepEqual(await last(P + "m7sc_3", { t: 0 }), { res: 0, nx: 10 });
  assert.equal((await last(P + "m7sc_3", { t: 1 })).res, 1, "in the 冷却");
  assert.equal((await last(P + "m7sc_1")).lt1, 600);
  assert.equal((await last(P + "m7sc_4")).res, 1, "11 星币");
  assert.equal(o.xingbi, 9);
  assert.equal((await last(P + "m7sc_3", { t: 3 })).res, 1, "天辉侠's: a 蓝宝骑士's");
  // Fill 怒风侠's to ten.
  o.items!["2"]["489"] = 100;
  for (let i = 1; i < 10; i++) {
    clock.now += 11 * 60_000;
    assert.equal((await last(P + "m7sc_3", { t: 0 })).res, 0);
  }
  assert.equal((await last(P + "m7sc_2")).ei[0].Count, 10);
  assert.equal((await last(P + "m7sc_2")).lt, 0, "full: no 冷却");
  assert.equal((await last(P + "m7sc_5", { t: 0, pi: 1 })).res, 1);
  assert.equal(o.pets[0].race, 782);
  assert.equal(o.pets[0].level, 1);
  assert.equal((await last(P + "m7sc_2")).ei[0].Count, 0);
  // 黑化星宇侠: three tries a day, 5 光之能量 each; or 150 星币.
  assert.equal((await last(P + "m7sc_11")).res, 3);
  const start = await call("PetExtension.54_22", { type: 30 });
  assert.equal(start.find(([c]) => c === "54_22")![1].res, true);
  assert.equal(o.items!["2"]["489"], 55 - 5);
  assert.equal((await last(P + "m7sc_11")).res, 2);
  assert.equal((await last(P + "m7sc_13")).res, false, "150 星币");
  o.xingbi = 150;
  assert.equal((await last(P + "m7sc_13")).res, true);
  assert.equal(o.items!["5"]?.["900"], 1);
  clock.day = "2012-12-29";
  assert.equal((await last(P + "m7sc_11")).res, 3);
});
