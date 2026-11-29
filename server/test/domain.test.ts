import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { DOMAIN, installDomain, type DomainOwner } from "../src/game/sfs2013/domain.ts";
import { makePet, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

function setup(rolls: number[]) {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers } as unknown as World;
  const o: DomainOwner = { id: 10001, name: "小奥拉", xingbi: 10, items: { "2": { "64": 1 } } } as DomainOwner;
  o.pets = [makePet(tables, 3, 100, "d", 1)];
  const clock = { day: "2013-01-04", now: 1_000_000 };
  let k = 0;
  const rng = () => rolls[k++ % rolls.length];
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => clock.day, rng: () => 0.5, now: () => clock.now });
  installDomain(world, { load: async () => o, save: async () => {}, today: () => clock.day, now: () => clock.now, rng });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, player: { name: o.name, room: { name: "gameZillionaire2" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const last = async (cmd: string, params: Record<string, unknown> = {}) => (await call(`HolidayExtension.${cmd}`, params)).at(-1)![1] as Record<string, any>;
  return { o, clock, call, last };
}

test("地盘争夺赛: 道具 for 星币, a won game's 宝箱 (a game long enough, ten a day)", async () => {
  const s = setup([0.5, 0.1]);
  assert.deepEqual(await s.last("0104domain_buy", { index: 1, num: 3 }), { res: 1 });
  assert.equal(s.o.xingbi, 7);
  assert.deepEqual(await s.last("0104domain_buy", { index: 0, num: 30 }), { res: 101 });
  assert.deepEqual(await s.last("0104domain_win"), { catch: 0, bn: [], res: "" }, "no game begun");
  await s.call("HolidayExtension.0104domain_start");
  s.clock.now += 10_000;
  assert.deepEqual(await s.last("0104domain_win"), { catch: 0, bn: [], res: "" }, "too short");
  await s.call("HolidayExtension.0104domain_start");
  s.clock.now += 120_000;
  const w = await s.last("0104domain_win");
  assert.deepEqual(w, { catch: 0, bn: [{ type: 2, id: 32, num: 5 }], res: "" }, "rolls 0.5 then 0.1: 普通亚比球");
  assert.equal(s.o.items!["2"]["32"], 5);
});

test("地盘争夺赛's 超级奖励: 雷克 to be caught, once", async () => {
  const s = setup([0.01]);
  assert.equal((await s.call("PetExtension.54_22", { type: 99, handler: "domainBattle", index: 1 })).find(([c]) => c === "54_22")![1].res, false, "not won");
  await s.call("HolidayExtension.0104domain_start");
  s.clock.now += 120_000;
  assert.equal((await s.last("0104domain_win")).catch, 1);
  // The game's BeforeCatchPanel names its fight domainBattle; no other handler starts it.
  assert.equal((await s.call("PetExtension.54_22", { type: 99, index: 1 })).find(([c]) => c === "54_22")![1].res, false, "no handler");
  const start = await s.call("PetExtension.54_22", { type: 99, handler: "domainBattle", index: 1 });
  assert.equal(start.find(([c]) => c === "54_22")![1].res, true);
  assert.ok(start.some(([c, b]) => c === "2401" && (b as { boss?: number }).boss === DOMAIN.catches[0].race));
  assert.ok(start.some(([c, b]) => c === "2303" && (b as { ch?: boolean }).ch === true), "catchable");
  const caught = await s.call("PocketMonsterExtension.1405", { itemId: 64 });
  assert.ok(caught.some(([c, b]) => c === "2415" && !(b as { refused?: boolean }).refused));
  assert.ok([...(s.o.pets ?? []), ...(s.o.storage ?? [])].some((p) => p.race === DOMAIN.catches[0].race));
  assert.equal((await s.call("PetExtension.54_22", { type: 99, handler: "domainBattle", index: 1 })).find(([c]) => c === "54_22")![1].res, false, "once");
});
