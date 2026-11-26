import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles } from "../src/game/sfs2013/battle.ts";
import { makePet, type PetTables } from "../src/game/sfs2013/pets.ts";
import { POWER, installPowerFight, type PowerOwner } from "../src/game/sfs2013/powerfight.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

test("最强力量PK战: 力量祝福 for 星币, 幻炎's 伤害挑战 counted by the server, the 奖励 once a day", async () => {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, handlers } as unknown as World;
  const o: PowerOwner = { id: 10001, name: "小奥拉", xingbi: 10, score: 0, items: {} } as PowerOwner;
  o.pets = [makePet(tables, 9, 100, "d", 1)];
  const shared: Record<string, unknown> = { "powerfight/best": { 别人: 999999 } };
  let day = "2012-12-06";
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => day, rng: () => 0, now: () => 1 });
  installPowerFight(world, {
    load: async () => o, save: async () => {}, today: () => day, tables: async () => tables,
    get: async <T,>(k: string) => shared[k] as T, update: async <T,>(k: string, f: (v: T | undefined) => T) => (shared[k] = f(shared[k] as T)),
  });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: [string, Record<string, any>][] = [];
    const ctx = { params, player: { name: o.name, room: { name: "huanyan" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const last = async (key: string, params: Record<string, unknown> = {}) => (await call(key, params)).at(-1)![1];
  const P = "PeriodicActiveExtension.";
  assert.deepEqual(await last(P + "Fire_1"), { acc: 0, highest: 0, rank: 0, flag: 0 });
  assert.equal((await last(P + "Fire_9", { num: 4 })).res, 101, "12 星币");
  assert.equal((await last(P + "Fire_9", { num: 3 })).res, 1);
  assert.deepEqual(await last(P + "Fire_2"), { num: 3 });
  const start = await call("PetExtension.54_22", { type: 99, handler: "121115Fire_power", wish: 1 });
  assert.equal(start.find(([c]) => c === "54_22")![1].res, true);
  assert.equal(o.power!.wish, 2, "a 力量祝福 used");
  let end: Record<string, any> | undefined;
  for (let n = 0; n < 40 && !end; n++) {
    o.pets![0].hp = 9999;
    const sk = o.pets![0].skills.filter((s) => s.pp > 0).sort((a, b) => (tables.pm.skills[String(b.id)]?.p ?? 0) - (tables.pm.skills[String(a.id)]?.p ?? 0))[0];
    end = (await call("PocketMonsterExtension.1401", { skillId: sk.id })).find(([c]) => c === "2403")?.[1];
  }
  assert.ok(end && end.hurt > 0, "the damage at the end");
  const r = await last(P + "Fire_3", { hurt: 9999999 });
  assert.deepEqual(r, { rank: 2, max: end!.hurt }, "the server's count; second to the other player");
  assert.equal((await last(P + "Fire_11", { id: 3 })).bn.length, end!.hurt >= 100000 ? 1 : 0);
  o.power!.acc = 100000;
  assert.deepEqual((await last(P + "Fire_11", { id: 0 })).bn, [{ type: 2, id: 419, num: 2 }]);
  assert.deepEqual((await last(P + "Fire_11", { id: 0 })).bn, [], "once a day");
  day = "2012-12-07";
  assert.equal((await last(P + "Fire_1")).acc, 0, "counted again each day");
  assert.equal((await last(P + "Fire_1")).highest, end!.hurt);
  assert.equal(POWER.rewards.length, 4);
});
