import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles } from "../src/game/sfs2013/battle.ts";
import { HIGH_WIND, LOST, NEW_HERO, STONE_MAZE, installNewHeroKing, type NewHeroOwner } from "../src/game/sfs2013/newheroking.ts";
import { makePet, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

function harness() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, handlers } as unknown as World;
  const o: NewHeroOwner = { id: 10001, name: "小奥拉", xingbi: 300, score: 0, items: {} } as NewHeroOwner;
  o.pets = [makePet(tables, 9, 100, "d", 1)];
  const clock = { day: "2013-08-23", ms: 10_000_000 };
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => clock.day, rng: () => 0, now: () => 1 });
  installNewHeroKing(world, { load: async () => o, save: async () => {}, today: () => clock.day, now: () => clock.ms, tables: async () => tables });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: [string, Record<string, any>][] = [];
    const ctx = { params, player: { name: o.name, room: { name: "newheroking1" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const last = async (key: string, params: Record<string, unknown> = {}) => (await call(key, params)).at(-1)![1];
  const get = (out: [string, Record<string, any>][], cmd: string) => out.find(([c]) => c === cmd)?.[1];
  const fight = async () => {
    const all: [string, Record<string, any>][] = [];
    for (let n = 0; n < 300 && !all.some(([c]) => c === "2403"); n++) {
      if (all.at(-1)?.[0] === "2422") {
        const next = o.pets!.find((p) => p.hp > 0);
        if (!next) break;
        all.push(...(await call("PocketMonsterExtension.1403", { pmId: next.id })));
        continue;
      }
      const sk = o.pets![0].skills.filter((s) => s.pp > 0).sort((a, b) => (tables.pm.skills[String(b.id)]?.p ?? 0) - (tables.pm.skills[String(a.id)]?.p ?? 0))[0];
      all.push(...(await call("PocketMonsterExtension.1401", { skillId: sk.id })));
      for (const p of o.pets!) {
        p.hp = 99999;
        for (const s of p.skills) s.pp = s.max;
      }
    }
    return all;
  };
  return { o, call, last, get, fight, clock };
}

test("新英雄王大赛: 毅力星魂 a 层's bubbles at most, 勇气星魂 for its 守护者 beaten; 60 each bring 甩甩亚比蛋", async () => {
  const h = harness();
  const H = "HolidayExtension.130809NewHero_";
  assert.deepEqual(await h.last(`${H}panel`), { pNum: 0, cNum: 0, left: 3, p: false, c: false });
  assert.equal((await h.last(`${H}calPerseverance`, { pNum: 1, level: 1 })).limit, true, "no run");
  assert.equal((await h.last(`${H}enter`)).res, true);
  for (let i = 0; i < NEW_HERO.will[0]; i++) assert.equal((await h.last(`${H}calPerseverance`, { pNum: 1, level: 1 })).limit, false);
  assert.equal((await h.last(`${H}calPerseverance`, { pNum: 1, level: 1 })).limit, true, "the 层 has 4");
  assert.equal((await h.last(`${H}calCourage`, { cNum: 3, level: 1 })).limit, true, "its 守护者 not beaten");
  h.o.taskPetWon = NEW_HERO.guards[0];
  assert.equal((await h.last(`${H}calCourage`, { cNum: 3, level: 1 })).limit, false);
  assert.equal((await h.last(`${H}calCourage`, { cNum: 3, level: 1 })).limit, true, "once a run");
  assert.deepEqual(await h.last(`${H}panel`), { pNum: 4, cNum: 3, left: 2, p: false, c: false });
  assert.equal((await h.last(`${H}award`, { index: 0 })).res, false, "30 毅力星魂 first");
  // Up to 60 each.
  h.o.newhero!.maze!.will = 59;
  h.o.newhero!.maze!.courage = 57;
  assert.equal((await h.last(`${H}buyEntrance`)).res, 1);
  assert.equal(h.o.xingbi, 300 - NEW_HERO.price);
  const w = await h.call(`${H}calPerseverance`, { pNum: 1, level: 1 });
  assert.deepEqual(h.get(w, "130809NewHero_calPerseverance"), { limit: false, bn: [] });
  h.o.taskPetWon = NEW_HERO.guards[0];
  const c = h.get(await h.call(`${H}calCourage`, { cNum: 3, level: 1 }), "130809NewHero_calCourage")!;
  assert.deepEqual(c.bn, [{ type: 5, id: NEW_HERO.egg, num: 1 }]);
  assert.equal(h.o.items!["5"][String(NEW_HERO.egg)], 1, "甩甩亚比蛋");
  const a0 = await h.last(`${H}award`, { index: 0 });
  assert.equal(a0.res, true);
  assert.deepEqual(a0.bn, [{ type: 100, id: -1, num: 800 }, { type: 2, id: 61, num: 1 }]);
  assert.equal(h.o.score, 800);
  assert.equal((await h.last(`${H}award`, { index: 0 })).res, false, "once");
  assert.equal((await h.last(`${H}award`, { index: 1 })).res, true);
  assert.equal(h.o.items!["2"]["68"], 1, "高级亚比球");
  await h.call(`${H}enter`);
  await h.call(`${H}enter`);
  assert.equal((await h.last(`${H}enter`)).res, false, "3 a day");
  h.clock.day = "2013-08-24";
  assert.equal((await h.last(`${H}panel`)).left, 3);
});

test("疾风之试炼: a game's 祝福 weakens 疾风终结者 for one fight; its damage counts to 100000 and 疾风终结者亚比蛋", async () => {
  const h = harness();
  const H = "HolidayExtension.20130823_";
  assert.deepEqual(await h.last(`${H}WA1`), { blood: 0, lefttime: 5, buff: 0, hasgetEgg: false });
  assert.equal((await h.last(`${H}WA2`, { buff: 99 })).res, true);
  assert.deepEqual(await h.last(`${H}WA1`), { blood: 0, lefttime: 4, buff: HIGH_WIND.maxBuff, hasgetEgg: false }, "at most 14");
  const start = await h.call("PetExtension.54_22", { type: 99, handler: "130823windfight", nobuff: 0 });
  assert.equal(h.get(start, "54_22")!.res, true);
  assert.equal(h.o.newhero!.wind!.buff, 0, "one fight");
  const end = h.get(await h.fight(), "2403")!;
  assert.ok(end.hurt > 0 && end.hurt <= HIGH_WIND.total, `hurt ${end.hurt}`);
  const r = await h.last(`${H}WA4`, { blood: 999999 });
  assert.equal(r.curBlood, end.hurt, "the server's count");
  assert.deepEqual(r.bn, []);
  assert.equal((await h.last(`${H}WA4`, { blood: 500 })).curBlood, end.hurt, "once a fight");
  // The last fight: what is left of the 100000.
  h.o.newhero!.wind!.blood = HIGH_WIND.total - 10;
  await h.call("PetExtension.54_22", { type: 99, handler: "130823windfight", nobuff: 1 });
  const last = h.get(await h.fight(), "2403")!;
  assert.equal(last.isWin, true);
  assert.equal(last.hurt, 10);
  const got = await h.last(`${H}WA4`, { blood: 10 });
  assert.deepEqual(got, { curBlood: HIGH_WIND.total, bn: [{ type: 5, id: HIGH_WIND.egg, num: 1 }] });
  assert.equal(h.o.items!["5"][String(HIGH_WIND.egg)], 1);
  assert.equal((await h.last(`${H}WA5`)).res, 6, "once");
  for (let i = 0; i < 4; i++) await h.call(`${H}WA2`, { buff: 3 });
  assert.equal((await h.last(`${H}WA2`, { buff: 3 })).res, false, "5 a day");
  assert.equal((await h.last(`${H}WA3`)).res, 1);
  assert.equal(h.o.xingbi, 300 - HIGH_WIND.tryPrice);
  assert.equal((await h.last(`${H}WA1`)).lefttime, 1);
});

test("疾风之试炼: 疾风终结者亚比蛋 for 200 星币", async () => {
  const h = harness();
  const r = await h.last("HolidayExtension.20130823_WA5");
  assert.deepEqual(r, { res: 1, bn: [{ type: 5, id: HIGH_WIND.egg, num: 1 }] });
  assert.equal(h.o.xingbi, 100);
  assert.equal((await h.last("HolidayExtension.20130823_WA1")).hasgetEgg, true);
});

test("光石之阵: 生命能量 one a minute, a 关's bubbles at most, the 兑换's limits; the lost prizes say so", async () => {
  const h = harness();
  const H = "HolidayExtension.131115StoneMaze_";
  assert.deepEqual(await h.last(`${H}p`), { p: 5, s: 0, l: 10 });
  assert.equal((await h.last(`${H}e`)).res, true);
  await h.call(`${H}c`);
  await h.call(`${H}c`);
  assert.deepEqual(await h.last(`${H}p`), { p: 3, s: 60, l: 9 });
  h.clock.ms += 90_000;
  assert.deepEqual(await h.last(`${H}p`), { p: 4, s: 30, l: 9 });
  const s0 = await h.call(`${H}s`, { a: [999, 400, 80], i: 0 });
  assert.deepEqual(h.get(s0, "131115StoneMaze_s"), { t: [10, 400, 80] }, "关 0's bubbles");
  assert.equal(h.o.items!["2"][String(STONE_MAZE.stone)], 10);
  assert.equal(h.o.score, 80);
  assert.deepEqual(h.get(await h.call(`${H}s`, { a: [12, 500, 100, 1], i: 0 }), "131115StoneMaze_s"), { t: [10, 400, 80] }, "关 0 given");
  assert.deepEqual(h.get(await h.call(`${H}s`, { a: [3, 0, 0], i: 1 }), "131115StoneMaze_s"), { t: [0, 0, 0] }, "the run is over");
  // 星币 for 生命能量.
  const r = await h.last(`${H}r`, { n: 9 });
  assert.deepEqual(r, { r: 1, rn: 1, p: 5, s: 0 });
  assert.equal(h.o.xingbi, 299);
  // The 兑换.
  h.o.items!["2"][String(STONE_MAZE.stone)] = 200;
  const egg = await h.last(`${H}ex`, { i: 0 });
  assert.deepEqual(egg, { r: 1, bn: [{ type: 5, id: 1807, num: 1 }] });
  assert.equal(h.o.items!["2"][String(STONE_MAZE.stone)], 110);
  assert.equal((await h.last(`${H}ex`, { i: 0 })).r, -1, "1 a day");
  assert.equal((await h.last(`${H}ex`, { i: 1 })).r, LOST, "达蒙气球");
  assert.equal(h.o.items!["2"][String(STONE_MAZE.stone)], 110, "nothing taken");
  assert.deepEqual((await h.last(`${H}ex`, { i: 5 })).bn, [{ type: 100, id: -1, num: 100 }]);
  for (let i = 0; i < 9; i++) await h.call(`${H}ex`, { i: 5 });
  assert.equal((await h.last(`${H}ex`, { i: 5 })).r, -1, "10 a day");
  h.clock.day = "2013-11-16";
  assert.equal((await h.last(`${H}ex`, { i: 0 })).r, 0, "光石 short");
});
