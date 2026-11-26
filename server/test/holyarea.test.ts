import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { HOLYAREA, installHolyarea, type HolyareaOwner } from "../src/game/sfs2013/holyarea.ts";
import { makePet, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

function setup() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {} } as unknown as World;
  const o: HolyareaOwner = { id: 10001, name: "小奥拉", xingbi: 1000, score: 0, items: {} } as HolyareaOwner;
  o.pets = [makePet(tables, 1300, 100, "d", 1), makePet(tables, 1300, 100, "d", 2)];
  const clock = { day: "2014-05-09" };
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => clock.day, rng: () => 0.5 });
  installHolyarea(world, { load: async () => o, save: async () => {}, today: () => clock.day, rng: () => 0.99 });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, player: { name: o.name, room: { name: "holyarea1" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const last = async (cmd: string, params: Record<string, unknown> = {}) => (await call(`HolidayExtension.${cmd}`, params)).at(-1)![1] as Record<string, any>;
  return { o, clock, call, last };
}

test("盼达博士的心愿: 10 数码能源石 a day; each 1–3 能源 to an area and its 奖品 on the way; the rest for 星币; all 250, the egg", async () => {
  const s = setup();
  assert.deepEqual(await s.last("PandaDoc_1"), { prg: [0, 0, 0, 0], f: false, flag: 0 });
  assert.equal(s.o.items!["2"]["1276"], 10);
  // rng 0.99: 3 能源 a stone; the second reaches 信息塔's 5 (摇摇果实×2).
  assert.deepEqual(await s.last("PandaDoc_2", { id: 0 }), { c: 3, bn: [] });
  assert.deepEqual(await s.last("PandaDoc_2", { id: 0 }), { c: 3, bn: [{ type: 2, id: 419, num: 2 }] });
  assert.equal(s.o.items!["2"]["1276"], 8);
  await s.last("PandaDoc_1");
  assert.equal(s.o.items!["2"]["1276"], 8, "once a day");
  s.clock.day = "2014-05-10";
  await s.last("PandaDoc_1");
  assert.equal(s.o.items!["2"]["1276"], 10, "made up to 10");
  // The rest of 信息塔 (24 能源) for 48 星币: 特防果实×3, 20000 晶币, 性格改造-特攻.
  const r = await s.last("PandaDoc_3", { id: 0, num: 24 });
  assert.deepEqual(r, { res: 1, bn: [{ type: 2, id: 528, num: 3 }, { type: 100, id: -1, num: 20000 }, { type: 2, id: 416, num: 1 }] });
  assert.equal(s.o.xingbi, 1000 - 48);
  assert.equal(s.o.score, 20000);
  assert.equal((await s.last("PandaDoc_2", { id: 0 })).c, 0, "信息塔 done");
  assert.equal((await s.last("PandaDoc_4")).bn.length, 0, "not yet");
  s.o.xingbi = 10000;
  for (const id of [1, 2, 3]) assert.equal((await s.last("PandaDoc_3", { id })).res, 1);
  assert.equal(s.o.items!["8"]["449"], 1, "研究中心's 盼达巨炮");
  assert.equal(s.o.items!["2"]["681"], 1, "净水站's 万众天赋果");
  assert.deepEqual(await s.last("PandaDoc_4"), { bn: [{ type: 5, id: HOLYAREA.panda.egg, num: 1 }] });
  assert.deepEqual(await s.last("PandaDoc_4"), { bn: [] }, "once");
  assert.deepEqual(await s.last("PandaDoc_5", { id: 1 }), { res: 1, bn: [{ type: 8, id: 451, num: 1 }] });
  assert.equal((await s.last("PandaDoc_5", { id: 1 })).res, 0, "bought");
  assert.deepEqual(await s.last("PandaDoc_1"), { prg: [30, 45, 75, 100], f: true, flag: 2 });
});

test("斗士豪达: 奥拉奇遇 answered, then the fights in turn (five tries a day) or 星币; the last won, its egg", async () => {
  const s = setup();
  const C = "140509FighterHaoDa_";
  assert.deepEqual(await s.last(C + "panel"), { p: 0, lt: 5 });
  assert.equal(((await s.call("PetExtension.54_22", { type: 99, handler: C + "f" })).find(([c]) => c === "54_22")![1] as any).res, false, "not before the questions");
  assert.deepEqual(await s.last(C + "answer"), { suc: true });
  assert.deepEqual(await s.last(C + "answer"), { suc: false });
  const start = await s.call("PetExtension.54_22", { type: 99, handler: C + "f" });
  assert.equal((start.find(([c]) => c === "54_22")![1] as any).res, true);
  assert.deepEqual(await s.last(C + "panel"), { p: 1, lt: 4 });
  await s.call("PocketMonsterExtension.1404");
  assert.equal((await s.last(C + "buypass")).r, 1);
  assert.equal(s.o.xingbi, 1000 - HOLYAREA.haoda.prices[1]);
  assert.equal((await s.last(C + "buypass")).r, 1);
  assert.equal((await s.last(C + "buypass")).r, 1);
  assert.equal(s.o.items!["5"]["2063"], 1);
  assert.deepEqual(await s.last(C + "panel"), { p: 4, lt: 4 });
  assert.equal((await s.last(C + "buypass")).r, 0);
});
