import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { HM, hongMingGame, installHongMing, type HongMingOwner } from "../src/game/sfs2013/hongming.ts";
import { makePet, statsOf, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";
import { tally } from "../src/game/sfs2013/tally.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

function setup(team: string[] = []) {
  const handlers = new Map<string, XtHandler>();
  const world = {
    xt: (k: string, h: XtHandler) => (handlers.set(k, h), world),
    setUserVars: () => {},
    setUserVarOnce: () => {},
    handlers,
    online: () => undefined,
    player: () => undefined,
  } as unknown as World;
  const o: HongMingOwner = { id: 10001, name: "小奥拉", xingbi: 1000, items: {}, nextPetId: 5 } as HongMingOwner;
  o.pets = [makePet(tables, 3, 100, "d", 1)];
  const clock = { day: "2013-11-29", now: 1_000_000 };
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => clock.day, rng: () => 0.5, now: () => clock.now });
  installHongMing(world, {
    load: async () => o, save: async () => {}, tables: async () => tables, today: () => clock.day, now: () => clock.now, rng: () => 0,
    teamOf: () => (team.length ? { members: team } : undefined),
    givePet: async (w, race, level, adjust) => {
      const p = makePet(tables, race, level, "d", 50 + w.pets!.length);
      adjust?.(p);
      w.pets!.push(p);
      return [];
    },
  });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, player: { name: o.name, room: { name: "xielunyan2" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const last = async (cmd: string, params: Record<string, unknown> = {}) => (await call(`HolidayExtension.${cmd}`, params)).at(-1)![1] as Record<string, any>;
  /** A fight by its handler; won (the player's 亚比 healed each turn) unless `start` only. */
  const fight = async (handler: string, extra: Record<string, unknown> = {}, start = false) => {
    const begin = await call("PetExtension.54_22", { type: 99, handler, ...extra });
    const res = begin.find(([c]) => c === "54_22")![1].res;
    const msg = begin.find(([c, b]) => c === "2303" && (b as { msg?: string }).msg)?.[1].msg;
    const foe = (begin.find(([c, b]) => c === "2303" && (b as { pmmList?: unknown }).pmmList)?.[1].pmmList as any[] | undefined)?.[1].battleView.pmList[0];
    if (res !== true || start) return { res, msg, foe, begin };
    const all: Msg[] = [];
    for (let i = 0; i < 400 && !all.some(([c]) => c === "2403"); i++) {
      const sk = o.pets![0].skills.filter((s) => s.pp > 0).sort((a, b) => (tables.pm.skills[String(b.id)]?.p ?? 0) - (tables.pm.skills[String(a.id)]?.p ?? 0))[0];
      all.push(...(await call("PocketMonsterExtension.1401", { skillId: sk.id })));
      for (const p of o.pets!) {
        p.hp = 99999;
        for (const k of p.skills) k.pp = k.max;
      }
    }
    return { res, msg, foe, begin, all, end: all.find(([c]) => c === "2403")?.[1] };
  };
  return { o, clock, call, last, fight };
}

test("雷霆挑战: 鸣之封印 bought, 图腾 sealed by fight or 星币, 雷霆 without the sealed 绝技, its egg once", async () => {
  const s = setup();
  assert.deepEqual(await s.last("131129LTC_1"), { seal: 0, win: false, buy: false, tbuff: false });
  assert.equal((await s.last("131129LTC_2", { num: 20 })).res, 1);
  assert.equal(s.o.items!["2"]["924"], 20);
  assert.equal(s.o.xingbi, 980);
  // A 图腾: 雷霆's own stats, its 绝技 and 横行霸道; 雷霆之力 (2) costs 8 鸣之封印.
  const totem = await s.fight("131129LTC_fs", { index: 0, buff: 2 });
  assert.equal(totem.res, true);
  assert.equal(s.o.items!["2"]["924"], 12);
  assert.ok(totem.end, "won");
  assert.equal((await s.last("131129LTC_1")).seal, 1);
  assert.equal((await s.fight("131129LTC_fs", { index: 0 }, true)).res, false, "sealed already");
  assert.deepEqual(await s.last("131129LTC_4", { index: 1 }), { res: 1 });
  assert.equal(s.o.xingbi, 980 - HM.lei.sealPrice);
  assert.equal((await s.last("131129LTC_1")).seal, 3);
  // Both 祝福 need 16.
  assert.equal((await s.fight("131129LTC_f", { buff: 3 }, true)).res, false, "12 鸣之封印 only");
  const lei = await s.fight("131129LTC_f", { buff: 1 });
  assert.equal(lei.res, true);
  assert.ok(lei.end);
  assert.equal(s.o.items!["5"]["1829"], 1, "雷霆亚比蛋");
  assert.equal((await s.last("131129LTC_1")).win, true);
  assert.equal((await s.fight("131129LTC_f", {}, true)).res, false, "beaten once");
  assert.equal((await s.last("131129LTC_3")).res, 1, "the egg for 星币 still, once");
  assert.equal((await s.last("131129LTC_3")).res, 0);
  assert.equal(s.o.items!["5"]["1829"], 2);
});

test("雷霆's skills: the 绝技 of a sealed 图腾 taken away; a 图腾 fights with its own and 雷霆's stats", async () => {
  const seen: number[][] = [];
  for (const seal of [0, 1, 2, 3]) {
    const s = setup();
    s.o.hongming = { lei: { seal } };
    const f = await s.fight("131129LTC_f", {}, true);
    assert.equal(f.res, true);
    seen.push(f.foe.skills.map((k: { id: number }) => k.id));
  }
  const ids = (n: number) => seen[n].map(Number);
  assert.ok(ids(0).includes(1311) && ids(0).includes(13297), "both 绝技 at first");
  assert.ok(!ids(1).includes(1311) && ids(1).includes(13297), "猎神图腾 sealed: no 猎神之镰");
  assert.ok(ids(2).includes(1311) && !ids(2).includes(13297), "雷劫图腾 sealed: no 雷劫界离");
  assert.ok(!ids(3).includes(1311) && !ids(3).includes(13297));
  assert.equal(seen[3].length, 4);
  const s = setup();
  const t = await s.fight("131129LTC_fs", { index: 1 }, true);
  assert.equal(t.res, true);
  const want = statsOf({ race: HM.lei.race, level: 80 }, tables)[0];
  assert.equal(t.foe.pmSView.s0, `${want}#0`);
  assert.equal(t.foe.pmSView.c0, want);
  assert.deepEqual(t.foe.skills.map((k: { id: number }) => k.id), [13297, 1201], "雷劫图腾: 雷劫界离 and 横行霸道");
});

test("对战祝福: 雷霆之力 and 万钧之力 for one fight (8 鸣之封印 each), 轰鸣之力 for good", async () => {
  const s = setup();
  s.o.items!["2"] = { "924": 16 };
  s.o.hongming = { tbuff: true };
  const f = await s.fight("131129WJC_f", { buff: 3 }, true);
  assert.equal(f.res, true);
  assert.equal(s.o.items!["2"]["924"], undefined, "16 used");
  const mine = (f.begin.find(([c, b]) => c === "2303" && (b as { pmmList?: unknown }).pmmList)![1].pmmList as any[])[0].battleView.pmList[0];
  assert.equal(mine.pmSView.bal, "1#1#1#1#1#1#1#1", "轰鸣之力: every stat +1");
});

test("轰鸣之力: only a team of two here; 万钧挑战's egg", async () => {
  const s = setup();
  const alone = await s.fight("131129LTC_ft", {}, true);
  assert.equal(alone.res, false);
  assert.match(String(alone.msg), /2人或以上/);
  const t = setup(["小奥拉", "小伙伴"]);
  const away = await t.fight("131129LTC_ft", {}, true);
  assert.equal(away.res, false, "the teammate not in the room");
  assert.equal((await s.last("131129WJC_2")).res, 1);
  assert.equal(s.o.xingbi, 1000 - HM.jun.eggPrice);
  assert.equal(s.o.items!["5"]["1831"], 1);
  assert.deepEqual(await s.last("131129WJC_1"), { win: false, buy: true, tbuff: false });
});

test("莫奈向前冲: 鸣之封印 and 晶币 of a run, three minutes between runs or 1 星币 a minute", async () => {
  const s = setup();
  assert.deepEqual(await s.last("131129MNR_1"), { cd: 0 });
  assert.deepEqual(await s.last("131129MNR_2", { score: 1750, money: 37 }), { m: 37, i: 17, st: 1 });
  assert.equal(s.o.items!["2"]["924"], 17);
  assert.equal(s.o.score, 37);
  assert.equal((await s.last("131129MNR_1")).cd, HM.game.waitSec);
  s.clock.now += 61_000;
  assert.deepEqual(await s.last("131129MNR_2", { score: 9000, money: 50 }), { m: 0, i: 0, st: 1 }, "begun within the wait");
  s.clock.now += 61_000;
  assert.equal((await s.last("131129MNR_1")).cd, HM.game.waitSec - 61);
  const x = s.o.xingbi!;
  assert.deepEqual(await s.last("131129MNR_3"), { res: 1, num: 2, cd: 0 });
  assert.equal(s.o.xingbi, x - 2);
  assert.deepEqual(await s.last("131129MNR_2", { score: 99999, money: 0 }), { m: 0, i: HM.game.maxSeals, st: 1 });
});

test("莫奈的强者之路: the 分身, the 试炼 (played, games, 守护者, 时空隧道), 莫奈 taken once a day", async () => {
  const s = setup();
  const p0 = await s.last("131129MNC_1");
  assert.deepEqual(p0, { genius: 0, level: 1, got: false, win: false, tasks: [1, 1, 1] }, "rng 0: the first of each");
  assert.deepEqual(await s.last("131129MNC_4"), { suc: false }, "the 分身 first");
  const clone = await s.fight("131129MNC_f");
  assert.equal(clone.res, true);
  assert.ok(HM.road.clones.includes(Number(clone.begin.find(([c]) => c === "2401")![1].boss)));
  assert.ok(clone.end);
  assert.equal((await s.last("131129MNC_1")).win, true);
  // 击碎冰块 (0:1), told by the panel.
  assert.deepEqual(await s.last("131129MNC_2", { index: 0, task: 2 }), { res: 0 }, "not the 试炼 drawn");
  assert.deepEqual(await s.last("131129MNC_2", { index: 0, task: 1 }), { res: 1 });
  let p = await s.last("131129MNC_1");
  assert.equal(p.level, 6, "经验升5级");
  assert.equal(p.tasks[0], 2, "another drawn (not the same)");
  // A game's 试炼: 列卡捕鸟 400.
  s.o.hongming!.road!.tasks![0] = 3;
  assert.equal(hongMingGame(s.o, "gameEatBird", 399, s.clock.day), false);
  assert.equal(hongMingGame(s.o, "gameShootGame", 999, s.clock.day), false);
  assert.equal(hongMingGame(s.o, "gameEatBird", 400, s.clock.day), true);
  assert.equal((await s.last("131129MNC_1")).level, 11);
  // 时空隧道 第5层 (place 1, from LV10): a win from that floor on, after it was drawn.
  s.o.hongming!.road!.tasks![1] = 2;
  s.o.towerWins = { "4": 3 };
  assert.equal((await s.last("131129MNC_1")).level, 11);
  s.o.towerWins["7"] = 1;
  assert.equal((await s.last("131129MNC_1")).level, 21, "经验升10级");
  // 冰拳艾司 (place 2, from LV20).
  s.o.bossWins = { 冰拳艾司: 1 };
  p = await s.last("131129MNC_1");
  assert.equal(p.genius, 1);
  // Another 试炼 for 1 星币.
  const x = s.o.xingbi!;
  const ch = await s.last("131129MNC_3", { index: 2 });
  assert.equal(ch.res, 1);
  assert.notEqual(ch.task, p.tasks[2]);
  assert.equal(s.o.xingbi, x - 1);

  // Taken: 莫仔 below LV40, with the 天赋 of its stage.
  assert.deepEqual(await s.last("131129MNC_4"), { suc: true });
  const pet = s.o.pets!.at(-1)!;
  assert.deepEqual([pet.race, pet.level, pet.iv], [HM.road.pets.young, 21, HM.road.genius[1]]);
  p = await s.last("131129MNC_1");
  assert.deepEqual([p.got, p.win, p.level, p.genius], [true, false, 1, 0]);
  assert.deepEqual(await s.last("131129MNC_4"), { suc: false });
  assert.equal((await s.fight("131129MNC_f", {}, true)).res, false, "tomorrow");
  s.o.bossWins.冰拳艾司 = 5;
  s.clock.day = "2013-11-30";
  p = await s.last("131129MNC_1");
  assert.deepEqual([p.got, p.win, p.genius], [false, false, 0], "wins of the day it was taken do not count");
});

test("莫奈的强者之路's 经验升10级: 勇士之塔 第5层 (a layer passed from the 5th on), 模拟对战 第1层 (a floor won)", async () => {
  const s = setup();
  s.o.hongming = { road: { level: 10, genius: 0, win: true, tasks: [1, 2, 1], base: [0, 0, 0] } };
  // Another 试炼 for 1 星币: rng 0, the first that is not the same.
  assert.deepEqual(await s.last("131129MNC_3", { index: 1 }), { res: 1, task: 1 });
  tally(s.o, "btower:0:4");
  tally(s.o, "btower:1:9");
  assert.equal((await s.last("131129MNC_1")).level, 10, "勇士之塔's 4th, 英雄之塔's: not it");
  tally(s.o, "btower:0:5");
  const p = await s.last("131129MNC_1");
  assert.equal(p.level, 20, "经验升10级");
  assert.notEqual(p.tasks[1], 1, "another drawn");
  s.o.hongming.road!.tasks![1] = 3;
  s.o.hongming.road!.base![1] = 0;
  tally(s.o, "vfight:1");
  assert.equal((await s.last("131129MNC_1")).level, 30);
});

test("时空隧道 beside 念之塔's seals in the one record: its floors filled in, a floor's win counted", async () => {
  const s = setup();
  (s.o as { tower?: Record<string, unknown> }).tower = { sealed: [1], nian: true };
  assert.deepEqual((await s.call("TowerExtension.56_1")).at(-1)![1], { mf: 1, cf: 1, mtf: 1, ctf: 1 });
  const floor = (await s.call("TowerExtension.56_2", { fl: 1 })).at(-1)![1];
  assert.equal(floor.cf, 1);
  assert.deepEqual((s.o as { tower?: { sealed?: number[]; nian?: boolean } }).tower!.sealed, [1], "念之塔's kept");
  const start = await s.call("TowerExtension.56_5", { enId: 0 });
  assert.equal(start[0][1].enId, 0);
  for (let i = 0; i < 200 && !s.o.towerWins; i++) {
    await s.call("PocketMonsterExtension.1401", { skillId: s.o.pets![0].skills[0].id });
    s.o.pets![0].hp = 99999;
    for (const k of s.o.pets![0].skills) k.pp = k.max;
  }
  assert.deepEqual(s.o.towerWins, { "1": 1 });
});
