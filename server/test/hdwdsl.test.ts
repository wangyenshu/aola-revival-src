import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { HDWDSL, installHdwdsl, type HdwdslOwner } from "../src/game/sfs2013/hdwdsl.ts";
import { makePet, statsOf, type PetRecord, type PetTables } from "../src/game/sfs2013/pets.ts";
import { installQuestFights } from "../src/game/sfs2013/questfights.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";
import { tally, tallyTold } from "../src/game/sfs2013/tally.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

type Owner = HdwdslOwner & { items?: Record<string, Record<string, number>>; score?: number; tally?: Record<string, number> };

function setup() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers, online: () => undefined, player: () => undefined } as unknown as World;
  const o: Owner = { id: 10001, name: "小奥拉", xingbi: 100, items: {}, score: 0, nextPetId: 5 } as Owner;
  const strong = () => {
    const p = makePet(tables, 6, 100, "d", 1, "坦率");
    p.iv = [31, 31, 31, 31, 31, 31];
    p.hp = statsOf(p, tables)[0];
    return p;
  };
  o.pets = [strong()];
  const clock = { day: "2014-01-03", draw: 0 };
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => clock.day, rng: () => 0.5, now: () => 1_000_000 });
  installQuestFights(world);
  installHdwdsl(world, {
    load: async () => o, save: async () => {}, tables: async () => tables, today: () => clock.day, rng: () => clock.draw,
    givePet: async (w, race, level, adjust) => {
      const p = makePet(tables, race, level, clock.day, (w.nextPetId = (w.nextPetId ?? 0) + 1));
      adjust?.(p);
      (w.pets ??= []).push(p);
      return [["2201", { pm: { id: p.id } }]];
    },
  });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, player: { name: o.name, room: { name: "majicorsair0" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const last = async (k: string, params: Record<string, unknown> = {}) => (await call(`HolidayExtension.20130531_${k}`, params)).at(-1)![1] as Record<string, any>;
  /** A battle fought to its end with the strong lead; its messages. */
  const fightOut = async (begin: Msg[]) => {
    const all: Msg[] = [...begin];
    for (let i = 0; i < 400 && !all.some(([c]) => c === "2403"); i++) {
      const sk = o.pets![0].skills.filter((k) => k.pp > 0).sort((a, b) => (tables.pm.skills[String(b.id)]?.p ?? 0) - (tables.pm.skills[String(a.id)]?.p ?? 0))[0];
      all.push(...(await call("PocketMonsterExtension.1401", { skillId: sk.id })));
      for (const q of o.pets!) {
        q.hp = 99999;
        for (const k of q.skills) k.pp = k.max;
      }
    }
    return all;
  };
  return { world, o, clock, call, last, fightOut, strong };
}

test("海盗王的试炼's 初级试炼: 8 木桶小怪 really beaten, the two games' marks, then 蒙奇", async () => {
  const s = setup();
  const open = await s.last("HZW1");
  assert.equal(open.getpet, false);
  assert.equal(open.haspet, 0);
  assert.equal(open.task1scl, 0);
  assert.deepEqual(await s.last("HZW2", { id: 0 }), { res: false }, "no 木桶小怪 beaten yet");
  for (let i = 0; i < 8; i++) {
    tally(s.o, i % 2 ? `beat:${HDWDSL.wild}` : `catch:${HDWDSL.wild}`);
    assert.deepEqual(await s.last("HZW2", { id: 0 }), { res: true });
  }
  tally(s.o, `beat:${HDWDSL.wild}`);
  assert.deepEqual(await s.last("HZW2", { id: 0 }), { res: false }, "8 at most");
  assert.deepEqual(await s.last("HZW2", { id: 1 }), { res: false }, "斑比向前冲 not yet at 800");
  tally(s.o, "game:gameNinjaRush:800");
  tally(s.o, "game:gameHungryMonster:500");
  assert.deepEqual(await s.last("HZW2", { id: 1 }), { res: true });
  assert.deepEqual(await s.last("HZW2", { id: 2 }), { res: true });
  const after = await s.last("HZW1");
  assert.equal(after.getpet, true);
  assert.equal(after.level, 1);
  assert.equal(after.task1scl, 0, "today's 高级试炼 counts now");
});

test("海盗王的试炼's 高级试炼: three tasks a day, 30000 专属经验 each; told steps; 蒙奇 taken above 50 and fed to 100", async () => {
  const s = setup();
  s.o.hdwdsl = { p: [8, 1, 1], seen: 0, getpet: true, lv: 1, exp: 0, total: 0, pend: 0, types: [1, 1, 1], scl: [0, 0, 0], on: [false, false, false] };
  s.clock.draw = 0; // 抵挡3波海盗小兵, 5 floors of the 时空隧道, 木桶小怪's 木桶大军
  const open = await s.last("HZW1");
  assert.deepEqual([open.task1type, open.task2type, open.task3type], [1, 1, 1]);
  // 航海任务: three wins of the interaction.
  for (let i = 0; i < 3; i++) assert.deepEqual(await s.last("HZW2", { id: 0 }), { res: true });
  assert.deepEqual(await s.last("HZW2", { id: 0 }), { res: false }, "done today");
  assert.equal(s.o.hdwdsl.total, HDWDSL.exp);
  const lvAfterOne = s.o.hdwdsl.lv;
  assert.ok(lvAfterOne > 20, `30000 makes 蒙奇 Lv${lvAfterOne}`);
  // 时空隧道: nothing counts before its _HZW3; then each floor passed is told, the fifth done.
  assert.deepEqual(tallyTold(s.world, s.o, "towerclear"), []);
  assert.deepEqual(await s.last("HZW3", { id: 1 }), { res: true });
  assert.deepEqual(tallyTold(s.world, s.o, "cube"), [], "the 魔方迷宫 is not today's");
  for (let i = 1; i <= 4; i++) assert.deepEqual(tallyTold(s.world, s.o, "towerclear"), [["20130531_HZW9", { taskid: 1, tasktype: 1, currentscl: i, petget: true }]]);
  assert.deepEqual(tallyTold(s.world, s.o, "towerclear"), [
    ["20130531_HZW9", { taskid: 1, tasktype: 1, currentscl: 5, petget: true }],
    ["20130531_HZW5", { taskid: 1 }],
  ]);
  assert.equal(s.o.hdwdsl.total, 2 * HDWDSL.exp);
  // 木桶大军 (team 46): the scene task is done once its battle is won; 马卡隆 (47) is not today's.
  assert.deepEqual(await s.last("HZW2", { id: 2 }), { res: false }, "not won yet");
  const refused = await s.call("PetExtension.54_22", { type: 17, npc: HDWDSL.teams.macaron });
  assert.equal(refused.find(([c]) => c === "54_22")![1].res, false);
  const begin = await s.call("PetExtension.54_22", { type: 17, npc: HDWDSL.teams.wooden });
  assert.equal(begin.find(([c]) => c === "54_22")![1].res, true);
  const end = await s.fightOut(begin);
  assert.ok(end.some(([c]) => c === "2403"));
  assert.equal(s.o.hdwdsl.won, true);
  assert.deepEqual(await s.last("HZW2", { id: 2 }), { res: true });
  assert.equal(s.o.hdwdsl.total, 3 * HDWDSL.exp);
  assert.equal(s.o.hdwdsl.lv, 41, "90000 makes 蒙奇 Lv41: not yet to be taken");
  assert.equal((await s.last("HZW6")).res, false);
  // The next day (星币完成: 10 星币 a task; 狗狗之家's three dogs after its _HZW3).
  s.clock.day = "2014-01-04";
  s.clock.draw = 0.99; // 战胜海盗boss三次, 模拟对战空间, 狗狗之家
  const next = await s.last("HZW1");
  assert.deepEqual([next.task1type, next.task2type, next.task3type, next.task1scl], [2, 3, 3, 0]);
  assert.deepEqual(await s.last("HZW8", { id: 0 }), { res: 1 });
  assert.equal(s.o.xingbi, 90);
  assert.deepEqual(await s.last("HZW8", { id: 0 }), { res: 3 }, "done today");
  assert.deepEqual(await s.last("HZW8", { id: 1 }), { res: 1 });
  assert.deepEqual(await s.last("HZW3", { id: 2 }), { res: true });
  assert.deepEqual(tallyTold(s.world, s.o, "zoo:1"), [], "小狗 is not 狗狗之家's");
  tallyTold(s.world, s.o, "zoo:31");
  tallyTold(s.world, s.o, "zoo:33");
  assert.deepEqual(tallyTold(s.world, s.o, "zoo:34").at(-1), ["20130531_HZW5", { taskid: 2 }]);
  assert.ok(s.o.hdwdsl.lv > HDWDSL.takeAbove, `180000 makes 蒙奇 Lv${s.o.hdwdsl.lv}`);
  // Taken: a 王者蒙奇 of its level.
  const lv = s.o.hdwdsl.lv;
  const take = await s.call("HolidayExtension.20130531_HZW6");
  assert.deepEqual(take.at(-1)![1], { res: true, level: lv });
  const king = s.o.pets!.find((p) => p.race === HDWDSL.king) as PetRecord;
  assert.equal(king.level, lv);
  assert.equal((await s.last("HZW1")).haspet, 1);
  // Then the tasks bring 累积经验, put into the 王者蒙奇.
  s.clock.day = "2014-01-05";
  await s.last("HZW1");
  assert.deepEqual(await s.last("HZW8", { id: 2 }), { res: 1 });
  assert.equal((await s.last("HZW1")).exp, HDWDSL.exp);
  assert.equal(s.o.hdwdsl.pend, HDWDSL.exp);
  const fed = await s.call("HolidayExtension.20130531_HZW7", { pmid: king.id });
  assert.equal(fed.at(-1)![1].res, true);
  assert.ok(fed.some(([c]) => c === "2241"));
  assert.ok(king.level > lv);
  assert.equal(s.o.hdwdsl.pend, 0);
  assert.equal((await s.last("HZW7", { pmid: king.id })).res, false, "nothing left to put in");
  // At 100: 成为无敌海盗王.
  s.o.hdwdsl.pend = 5_000_000;
  await s.call("HolidayExtension.20130531_HZW7", { pmid: king.id });
  assert.equal(king.level, 100);
  assert.equal((await s.last("HZW1")).haspet, 2);
  s.o.xingbi = 0;
  assert.deepEqual(await s.last("HZW8", { id: 1 }), { res: 0 }, "all done");
});

test("通过任意3层模拟对战空间: each floor of 模拟对战 won is told, the third ends the task", async () => {
  const s = setup();
  s.o.hdwdsl = { p: [8, 1, 1], seen: 0, getpet: true, lv: 1, exp: 0, total: 0, pend: 0, day: "2014-01-03", types: [1, 3, 1], scl: [0, 0, 0], on: [false, false, false] };
  assert.deepEqual(tallyTold(s.world, s.o, "vfight:1"), [], "not begun (_HZW3)");
  assert.deepEqual(await s.last("HZW3", { id: 1 }), { res: true });
  assert.deepEqual(tallyTold(s.world, s.o, "cube"), [], "the 魔方迷宫 is not today's");
  assert.deepEqual(tallyTold(s.world, s.o, "vfight:4"), [["20130531_HZW9", { taskid: 1, tasktype: 3, currentscl: 1, petget: true }]]);
  tallyTold(s.world, s.o, "vfight:5");
  assert.deepEqual(tallyTold(s.world, s.o, "vfight:6").at(-1), ["20130531_HZW5", { taskid: 1 }]);
  assert.equal(s.o.hdwdsl.total, HDWDSL.exp);
});

test("时空隧道: a floor passed alone is counted (towerclear) and told to 海盗王的试炼", async () => {
  const s = setup();
  s.o.hdwdsl = { p: [8, 1, 1], seen: 0, getpet: true, lv: 1, exp: 0, total: 0, pend: 0, day: "2014-01-03", types: [1, 1, 1], scl: [0, 0, 0], on: [false, true, false] };
  (s.o as { tower?: unknown }).tower = { mf: 11, cf: 11, en: ["2", "3"], alive: [false, true], chest: false };
  const begin = await s.call("TowerExtension.56_5", { enId: 1 });
  const out = await s.fightOut(begin);
  assert.ok(out.some(([c]) => c === "2403"));
  assert.equal(s.o.tally?.towerclear, 1);
  assert.ok(out.some(([c, b]) => c === "20130531_HZW9" && (b as { currentscl: number }).currentscl === 1));
});
