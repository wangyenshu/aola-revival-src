import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles } from "../src/game/sfs2013/battle.ts";
import { makePet } from "../src/game/sfs2013/pets.ts";
import { COOLDOWN_S, GODS, THOR_EXP, TRAINS, WEEKLY, installZodiac, type ZodiacOwner } from "../src/game/sfs2013/zodiac.ts";
import type { PetRecord, PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

function setup() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVarOnce: () => {} } as unknown as World;
  const pet = (id: number, iv: number[]): PetRecord => ({ ...makePet(tables, 1, 20, "d", id), iv });
  const o: ZodiacOwner = { id: 1, name: "小奥拉", pets: [pet(7, [31, 61, 31, 31, 31, 31]), pet(8, [62, 62, 62, 62, 62, 62])] } as ZodiacOwner;
  const clock = { day: "2013-02-04", ms: Date.UTC(2013, 1, 4, 2) };
  installZodiac(world, {
    load: async () => o,
    save: async () => {},
    tables: async () => tables,
    today: () => clock.day,
    now: () => clock.ms,
    rng: () => 0.99,
  });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const replies: [string | undefined, Record<string, any>][] = [];
    const ctx = { params, session: {}, reply: (b: Record<string, unknown>, c?: string) => replies.push([c, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return replies;
  };
  return { o, call, clock, handlers };
}

test("the 天神 of the month: a 蓝宝石 takes each once", async () => {
  const { o, call } = setup();
  const states = async () => String((await call("MemberExtension.11_12")).at(-1)![1].res).split(",").map(Number);
  assert.deepEqual(await states(), Array(14).fill(0));
  assert.equal((await call("MemberExtension.11_13", { id: 0 })).at(-1)![1].res, false, "not a 蓝宝石");
  o.vip = true;
  assert.deepEqual((await states()).slice(0, 12), Array(12).fill(2));
  const r = await call("MemberExtension.11_13", { id: 0 });
  assert.deepEqual(r.at(-1), ["11_13", { res: true }]);
  assert.equal(o.items!["5"][String(GODS[0].egg)], 1, "托尔亚比蛋");
  assert.equal((await states())[0], 1);
  assert.equal((await call("MemberExtension.11_13", { id: 0 })).at(-1)![1].res, false, "once");
  assert.equal((await call("MemberExtension.11_13", { id: 12 })).at(-1)![1].res, false, "the year's boss: not given");
});

test("雷神的试炼: 3 games a week, their 经验 up to 10000", async () => {
  const { o, call, clock } = setup();
  assert.equal((await call("HolidayExtension.MA-1228-5")).at(-1)![1].res, 0);
  for (let i = 0; i < WEEKLY; i++) assert.equal((await call("HolidayExtension.MA-1228-4", { pId: 7, exp: 99999 })).at(-1)![1].res, true);
  assert.equal((await call("HolidayExtension.MA-1228-4", { pId: 7, exp: 500 })).at(-1)![1].res, false, "the week's three");
  assert.equal((await call("HolidayExtension.MA-1228-5")).at(-1)![1].res, WEEKLY);
  assert.ok(o.pets![0].level > 20, "经验 given");
  clock.day = "2013-02-11";
  assert.equal((await call("HolidayExtension.MA-1228-5")).at(-1)![1].res, 0, "a new week");
  assert.equal(THOR_EXP.most, 10000);
});

test("the palaces' 试炼: X_1, the count and the 10 minutes", async () => {
  const { call, clock } = setup();
  for (const t of TRAINS) assert.deepEqual((await call(`HolidayExtension.${t.cmd}1`)).at(-1), [`${t.cmd}1`, { ct: 0, cd: 0 }]);
  assert.equal(new Set(TRAINS.map((t) => t.handler)).size, 7);
  assert.equal(COOLDOWN_S, 600);
  void clock;
});

test("洛基's 试炼: the first 亚比 alone, a win raises its 攻击天赋; three a week, 10 minutes apart", async () => {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, handlers } as unknown as World;
  const o: ZodiacOwner = { id: 10001, name: "小奥拉", items: {} } as ZodiacOwner;
  o.pets = [makePet(tables, 1300, 100, "d", 1), makePet(tables, 1300, 100, "d", 2)];
  o.pets[0].iv = [31, 60, 31, 31, 31, 31];
  let now = Date.UTC(2013, 1, 4, 2);
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => "2013-02-04", rng: () => 0.5, now: () => now });
  installZodiac(world, { load: async () => o, save: async () => {}, tables: async () => tables, today: () => "2013-02-04", now: () => now, rng: () => 0.99 });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: [string, Record<string, any>][] = [];
    const ctx = { params, player: { name: o.name, room: { name: "zodiac3" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const get = (out: [string, Record<string, any>][], cmd: string) => out.find(([c]) => c === cmd)?.[1];
  const start = () => call("PetExtension.54_22", { type: 99, handler: "holiday.FireGodTest" });
  assert.equal(get(await start(), "54_22")!.res, true);
  assert.equal(get(await call("PocketMonsterExtension.1403", { pmId: 2 }), "2413")!.extInfo.res, -1, "单亚比对战");
  const all: [string, Record<string, any>][] = [];
  for (let n = 0; n < 300 && !all.some(([c]) => c === "2403"); n++) {
    const sk = o.pets[0].skills.filter((s) => s.pp > 0).sort((a, b) => (tables.pm.skills[String(b.id)]?.p ?? 0) - (tables.pm.skills[String(a.id)]?.p ?? 0))[0];
    all.push(...(await call("PocketMonsterExtension.1401", { skillId: sk.id })));
    for (const p of o.pets) {
      p.hp = 99999;
      for (const s of p.skills) s.pp = s.max;
    }
  }
  assert.equal(get(all, "2403")!.isWin, true);
  assert.deepEqual(get(all, "FGT0201-2"), { oldValue: 60, newValue: 62 }, "3 up, to 62 at most");
  assert.deepEqual(get(await call("HolidayExtension.FGT0201-1"), "FGT0201-1"), { ct: 1, cd: 600 });
  assert.equal(get(await start(), "2303")!.msg, "你的亚比攻击天赋已满，无法再进行提升了，换1只亚比吧！");
  o.pets[0].iv = [31, 10, 31, 31, 31, 31];
  assert.match(String(get(await start(), "2303")!.msg), /冷却中/);
  now += COOLDOWN_S * 1000;
  assert.equal(get(await start(), "54_22")!.res, true);
  await call("PocketMonsterExtension.1404");
  now += COOLDOWN_S * 1000;
  assert.equal(get(await start(), "54_22")!.res, true);
  await call("PocketMonsterExtension.1404");
  now += COOLDOWN_S * 1000;
  assert.equal(get(await start(), "2303")!.msg, "本周的试炼次数已用完，下周再来吧！");
});
