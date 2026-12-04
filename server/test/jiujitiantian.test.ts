import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { JJTT, installJiuJiTianTian, jjttOf, type JJTTOwner } from "../src/game/sfs2013/jiujitiantian.ts";
import { makePet, statsOf, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";
import { tallyOf } from "../src/game/sfs2013/tally.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

function setup() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers, online: () => undefined, player: () => undefined } as unknown as World;
  const o: JJTTOwner = { id: 10001, name: "小奥拉", xingbi: 2000, items: {}, nextPetId: 5 } as JJTTOwner;
  const lead = makePet(tables, 6, 100, "d", 1, "坦率");
  lead.iv = [62, 62, 62, 62, 62, 62];
  lead.hp = statsOf(lead, tables)[0];
  o.pets = [lead];
  const clock = { day: "2014-10-31", room: "apocalypseheart0" };
  const wild = { jiujitiantianfb0: [{ raceId: 786, min: 10, max: 10, common: 1, rate: 0 }] };
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => wild, today: () => clock.day, rng: () => 0.5, now: () => 1_000_000 });
  installJiuJiTianTian(world, { load: async () => o, save: async () => {}, tables: async () => tables, today: () => clock.day });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, player: { name: o.name, room: { name: clock.room } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const last = async (k: string, params: Record<string, unknown> = {}) => (await call(`HolidayExtension.DayDayEvolve_${k}`, params)).at(-1)![1] as Record<string, any>;
  const get = (out: Msg[], cmd: string) => out.find(([c]) => c === cmd)?.[1] as Record<string, any> | undefined;
  /** The battle on, the lead's strongest skill (or its first harmless one, kept standing) until it ends. */
  const fight = async (stand = false) => {
    let end: Record<string, any> | undefined;
    for (let n = 0; n < 40 && !end; n++) {
      const me = o.pets![0];
      if (stand) me.hp = 99999;
      const power = (id: number) => tables.pm.skills[String(id)]?.p ?? 0;
      const sk = stand ? me.skills.find((k) => power(k.id) <= 0) ?? me.skills[0] : [...me.skills].sort((a, b) => power(b.id) - power(a.id))[0];
      end = get(await call("PocketMonsterExtension.1401", { skillId: sk.id }), "2403");
    }
    return end;
  };
  return { o, clock, call, last, get, fight };
}

test("究极天天: 试炼 0 by the room's 场景亚比, the game, 星币通关 and 一键究极", async () => {
  const s = setup();
  assert.deepEqual(await s.last("1"), { prg: 0, prg1: 0, time: JJTT.tries, buy: false });
  // A 六芒小宝 beaten in 接天之廊 counts; one beaten elsewhere does not.
  s.clock.room = "jiujitiantianfb0";
  const begin = await s.call("PetExtension.54_2", { raceId: 786, level: -1 });
  assert.ok(s.get(begin, "2303"));
  const end = await s.fight();
  assert.equal(end?.isWin, true);
  assert.equal(tallyOf(s.o, "beatin:jiujitiantianfb0"), 1);
  assert.equal((await s.last("1")).prg1, 1);
  s.o.tally!["beatin:jiujitiantianfb0"] = 10;
  assert.deepEqual(await s.last("1"), { prg: 1, prg1: 0, time: JJTT.tries, buy: false }, "passed at 10");
  // 龙皇的小试炼 won.
  assert.deepEqual(await s.last("6"), { suc: true });
  assert.equal(jjttOf(s.o).level, 2);
  // 星币通关 of 试炼 2, then 一键究极 from 3.
  assert.deepEqual(await s.last("3"), { res: 1 });
  assert.equal(s.o.xingbi, 2000 - JJTT.passPrice[2]);
  assert.equal(jjttOf(s.o).level, 3);
  s.o.xingbi = 100;
  assert.deepEqual(await s.last("4"), { res: 101 }, "not enough 星币");
  s.o.xingbi = 1000;
  assert.deepEqual(await s.last("4"), { res: 1 });
  assert.equal(s.o.xingbi, 1000 - JJTT.oneKeyPrice[3]);
  assert.equal((await s.last("1")).prg, 5);
  assert.deepEqual(await s.last("3"), { res: 0 }, "nothing left to pass");
});

test("究极天天: 魄月武皇 stood 12 rounds, 梵天 a few times a day; 鸣天 bought and evolved into 梵天", async () => {
  const s = setup();
  const r = jjttOf(s.o);
  r.level = 2;
  r.base = 0;
  s.clock.room = "jiujitiantianfb2";
  const b = await s.call("PetExtension.54_22", { type: 99, handler: "DayDayEvolve", id: 0 });
  assert.equal(s.get(b, "54_22")?.res, true);
  const end = await s.fight(true);
  assert.equal(end?.isWin, true);
  assert.match(String(end?.desc), /坚持了12回合/);
  assert.equal(jjttOf(s.o).level, 3);
  // The last 试炼: its tries a day.
  r.level = 4;
  for (let k = 0; k < JJTT.tries; k++) {
    assert.equal(s.get(await s.call("PetExtension.54_22", { type: 99, handler: "DayDayEvolve" }), "54_22")?.res, true);
    await s.call("PocketMonsterExtension.1404", {});
  }
  assert.equal((await s.last("1")).time, 0);
  const no = await s.call("PetExtension.54_22", { type: 99, handler: "DayDayEvolve" });
  assert.notEqual(s.get(no, "54_22")?.res, true, "no tries left");
  s.clock.day = "2014-11-01";
  assert.equal((await s.last("1")).time, JJTT.tries);
  // 鸣天 for 188 星币, once: its egg in the 孵化器.
  const buy = await s.call("HolidayExtension.DayDayEvolve_7");
  assert.deepEqual(buy.at(-1)![1], { res: 1, bn: [{ type: 102, id: JJTT.mingtian, num: 1 }] });
  assert.deepEqual(buy.find(([c]) => c === "onAmountUpdated")?.[1], { amount: `5_${JJTT.mingtian}_0_1` });
  assert.equal(s.o.items!["5"][String(JJTT.mingtian)], 1);
  assert.equal(s.o.xingbi, 2000 - JJTT.mingtianPrice);
  assert.equal((await s.last("7")).res, 0, "once");
  assert.equal((await s.last("1")).buy, true);
  const ming = makePet(tables, JJTT.mingtian, 70, s.clock.day, 9);
  s.o.pets!.push(ming);
  assert.deepEqual(await s.last("2", { petId: ming.id }), { res: 0 }, "not before the 试炼 are passed");
  r.level = 5;
  assert.deepEqual(await s.last("2", { petId: s.o.pets![0].id }), { res: 0 }, "a 鸣天 only");
  assert.deepEqual(await s.last("2", { petId: ming.id }), { res: 1 });
  assert.equal(ming.race, JJTT.fantian);
  assert.equal(ming.level, 70);
  assert.ok(ming.skills.length > 0);
  assert.equal((await s.last("1")).prg, 6);
  assert.deepEqual(await s.last("8"), { suc: true, bn: [] });
  assert.deepEqual(await s.last("8"), { suc: false, bn: [] }, "once");
});
