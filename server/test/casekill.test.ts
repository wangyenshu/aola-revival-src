import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { CASE_KILL, installCaseKill, type CaseKillOwner } from "../src/game/sfs2013/casekill.ts";
import { makePet, statsOf, type PetTables } from "../src/game/sfs2013/pets.ts";
import { XIELING, installXieLing, type XieLingOwner } from "../src/game/sfs2013/xieling.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

function setup(rolls: number[] = []) {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {} } as unknown as World;
  const o: CaseKillOwner & XieLingOwner = { id: 10001, name: "小奥拉", xingbi: 1000, items: {} } as CaseKillOwner;
  // The same 亚比 each run (a nature and 个体 of its own drawn at random could leave the fight undecided).
  const steady = (id: number) => {
    const p = makePet(tables, 1300, 100, "d", id, "坦率");
    p.iv = [31, 31, 31, 31, 31, 31];
    p.hp = statsOf(p, tables)[0];
    return p;
  };
  o.pets = [steady(1), steady(2)];
  const clock = { day: "2013-09-13" };
  let seq = 0;
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => clock.day, rng: () => 0.5, now: () => 1_000_000 });
  installCaseKill(world, { load: async () => o, save: async () => {}, today: () => clock.day, rng: () => (seq < rolls.length ? rolls[seq++] : 0) });
  installXieLing(world, { load: async () => o, save: async () => {}, today: () => clock.day });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, player: { name: o.name, room: { name: "themepark" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const last = async (key: string, params: Record<string, unknown> = {}) => (await call(key, params)).at(-1)![1] as Record<string, any>;
  /** The fight against 幻象格杀者 in the 幻境 drawn, won with the strongest skill. */
  const fightAndWin = async (handler = "killer0913") => {
    const start = await call("PetExtension.54_22", { type: 99, handler });
    const res = start.find(([c]) => c === "54_22")![1].res;
    if (res !== true) return { res, msg: start.find(([c]) => c === "2303")?.[1].msg };
    const all: Msg[] = [];
    for (let i = 0; i < 300 && !all.some(([c]) => c === "2403"); i++) {
      const sk = o.pets![0].skills.filter((s) => s.pp > 0).sort((a, b) => (tables.pm.skills[String(b.id)]?.p ?? 0) - (tables.pm.skills[String(a.id)]?.p ?? 0))[0];
      all.push(...(await call("PocketMonsterExtension.1401", { skillId: sk.id })));
      // out and back every 20 turns, its stages lowered by 幻象格杀者 coming back, as a player would do
      if (i % 20 === 19 && !all.some(([c]) => c === "2403")) {
        all.push(...(await call("PocketMonsterExtension.1403", { pmId: 2 })));
        all.push(...(await call("PocketMonsterExtension.1403", { pmId: 1 })));
      }
      for (const p of o.pets!) {
        p.hp = 9999;
        for (const k of p.skills) k.pp = k.max;
      }
    }
    return { res, end: all.find(([c]) => c === "2403")?.[1], all };
  };
  return { o, clock, call, last, fightAndWin };
}
const H = "HolidayExtension.";

test("幻象格杀者: a draw a fight; the 幻境 chosen for 星币; 战胜 1, 3 and 5 times bring the egg, 格杀之刃 and 原界剥离", async () => {
  const s = setup([0, 0, 0, 0, 0]);
  assert.deepEqual(await s.last(H + "Killer_1"), { time: CASE_KILL.draws, named: -1, flag: 0, bought: 0 });
  assert.equal((await s.fightAndWin()).msg, "先抽取幻境吧！");
  assert.equal((await s.last(H + "Killer_4")).id, 0);
  assert.equal((await s.last(H + "Killer_1")).time, CASE_KILL.draws - 1);
  const f = await s.fightAndWin();
  assert.equal(f.res, true);
  assert.equal(f.end!.isWin, true);
  assert.equal(s.o.items!["5"]["1735"], 1, "the first win: 幻象格杀者亚比蛋");
  assert.equal((await s.last(H + "Killer_1")).flag, 1);
  assert.equal((await s.last(H + "Killer_1")).named, -1, "one fight a 幻境");
  // a 幻境 chosen for 10 星币; one beaten cannot be chosen
  assert.equal((await s.last(H + "Killer_2", { id: 0 })).res, 0);
  assert.equal((await s.last(H + "Killer_2", { id: 3 })).res, 1);
  assert.equal(s.o.xingbi, 1000 - CASE_KILL.choosePrice);
  assert.equal((await s.fightAndWin()).end!.isWin, true);
  assert.equal(s.o.items!["8"]?.["66"], undefined, "2 wins");
  assert.equal((await s.last(H + "Killer_4")).id, 1, "a draw: one not beaten");
  assert.equal((await s.fightAndWin()).end!.isWin, true);
  assert.equal(s.o.items!["8"]["66"], 1, "the third win: 格杀之刃");
  // the stone bought before the fifth win: not given twice
  assert.equal((await s.last(H + "Killer_3", { id: 2 })).res, 1);
  assert.equal(s.o.items!["2"]["855"], 1);
  assert.equal(s.o.xingbi, 1000 - CASE_KILL.choosePrice - CASE_KILL.prices[2]);
  assert.equal((await s.last(H + "Killer_3", { id: 2 })).res, 0, "once");
  for (let i = 0; i < 2; i++) {
    await s.last(H + "Killer_4");
    assert.equal((await s.fightAndWin()).end!.isWin, true);
  }
  assert.equal((await s.last(H + "Killer_1")).flag, 31);
  assert.equal(s.o.items!["2"]["855"], 1);
  assert.equal((await s.last(H + "Killer_4")).id, -1, "all beaten");
  // the day's draws
  s.clock.day = "2013-09-14";
  assert.equal((await s.last(H + "Killer_1")).time, CASE_KILL.draws);
  s.o.xingbi = 5;
  assert.equal((await s.last(H + "Killer_3", { id: 0 })).res, 101, "星币不足");
});

test("魔戒邪灵: five tries a day; won, 魔戒幼灵's egg once; or the egg for 200 星币", async () => {
  const s = setup();
  const X = "HolidayExtension.20130426_";
  assert.deepEqual(await s.last(X + "XL1"), { time: XIELING.daily, win: false, istime: true });
  const f = await s.fightAndWin("holiday.xielingboss20130426");
  assert.equal(f.res, true);
  assert.equal(f.end!.isWin, true);
  assert.equal(s.o.items!["5"]["1540"], 1);
  assert.deepEqual(await s.last(X + "XL1"), { time: XIELING.daily - 1, win: true, istime: true });
  assert.equal((await s.fightAndWin("holiday.xielingboss20130426")).msg, "你已经战胜它了！");
  assert.equal((await s.last(X + "XL3")).buyR, 12, "once");
  const t = setup();
  t.o.xieling = { day: "2013-09-13", used: XIELING.daily };
  assert.equal((await t.fightAndWin("holiday.xielingboss20130426")).msg, "今天已经没有挑战次数了！");
  assert.equal((await t.last(X + "XL3")).buyR, 1);
  assert.equal(t.o.xingbi, 1000 - XIELING.price);
  assert.equal(t.o.items!["5"]["1540"], 1);
});
