import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { KT, KT_EXCHANGE, KT_POOL, KT_SKILL_STONES, bossStep, floorGroups, installKingTower, isBossFloor, ktWeek, type KingTowerOwner, type KingTowerRow } from "../src/game/sfs2013/kingtower.ts";
import { makePet, speciesOf, statsOf, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;
const pm = tables.pm as { species: Record<string, { s: number[] }> };
pm.species["3"] = { ...pm.species["3"], s: [999, 999, 999, 999, 999, 999] };

function setup() {
  const clock = { t: Date.UTC(2013, 9, 11, 4), day: "2013-10-11" };
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers } as unknown as World;
  const o = { id: 10001, name: "小奥拉", xingbi: 100, items: {} } as unknown as KingTowerOwner;
  const lead = makePet(tables, 3, 100, "d", 1);
  lead.hp = statsOf(lead, tables)[0];
  o.pets = [lead];
  let rows: KingTowerRow[] = [];
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => clock.day, rng: () => 0.5, now: () => clock.t });
  installKingTower(world, {
    load: async () => o,
    save: async () => {},
    today: () => clock.day,
    now: () => clock.t,
    board: { get: async () => rows, update: async (f) => (rows = f(rows)) },
  });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, player: { name: o.name, room: { name: "fbkingtower" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const get = (out: Msg[], cmd: string) => out.find(([c]) => c === cmd)?.[1] as Record<string, any> | undefined;
  const h = async (cmd: string, params: Record<string, unknown> = {}) => get(await call(`HolidayExtension.131011Rush_${cmd}`, params), `131011Rush_${cmd}`) as Record<string, any>;
  const fight = async (index: number) => {
    o.pets![0].hp = statsOf(o.pets![0], tables)[0];
    const start = await call("PetExtension.54_22", { type: 99, handler: "131011Rush_fight", index });
    if (get(start, "54_22")?.res === false) return { refused: get(start, "2303")?.msg as string };
    let end: Record<string, any> | undefined;
    for (let n = 0; n < 200 && !end; n++) {
      o.pets![0].hp = Math.max(o.pets![0].hp, 1);
      const sk = o.pets![0].skills.find((k) => (tables.pm.skills[String(k.id)]?.p ?? 0) > 0)!;
      const out = await call("PocketMonsterExtension.1401", { skillId: sk.id });
      end = get(out, "2403");
    }
    return end!;
  };
  const items = () => (o.items as Record<string, Record<string, number>>)["2"] ?? {};
  return { o, clock, h, call, get, fight, items, rows: () => rows };
}

test("王者之塔's tables: its 亚比, 霜炎法神, its skills and egg, the 兑换", () => {
  assert.ok(KT_POOL.length >= 20);
  for (const r of KT_POOL) assert.ok(speciesOf(tables, r), `亚比 ${r}`);
  assert.equal(tables.pm.species["1767"].n, "霜炎法神");
  assert.match(String(tables.pm.species["1766"].evo), /40-1767/);
  for (const [item, [race, skill]] of Object.entries(KT_SKILL_STONES)) {
    assert.equal(race, KT.boss, item);
    assert.ok(tables.pm.skills[String(skill)], `skill ${skill}`);
  }
  assert.deepEqual(KT.bossSkills.map((s) => tables.pm.skills[String(s)].n), ["霜炎二重天", "玄冰噬魂", "浴火之灵", "焚尽十方"]);
  assert.equal(KT_EXCHANGE.length, 14);
  // The floors: two groups, one 霜炎法神 from the 20th every tenth, its 阶 to 九.
  assert.deepEqual(floorGroups(1).map((g) => g.length), [1, 1]);
  assert.deepEqual(floorGroups(11).map((g) => g.length), [2, 2]);
  assert.deepEqual(floorGroups(99).map((g) => g.length), [6, 6]);
  assert.deepEqual(floorGroups(20), [[1767]]);
  assert.equal(isBossFloor(10), false);
  assert.deepEqual([20, 30, 100, 150].map(bossStep), [1, 2, 9, 9]);
  // Weeks from Friday (11 October 2013 a Friday).
  assert.equal(ktWeek(Date.UTC(2013, 9, 10, 15)), ktWeek(Date.UTC(2013, 9, 3, 16)));
  assert.notEqual(ktWeek(Date.UTC(2013, 9, 10, 16)), ktWeek(Date.UTC(2013, 9, 10, 15)));
});

test("王者之塔: 英雄之塔 first, the floors, their time, boxes, 霜炎法神 and the records", async () => {
  const s = setup();
  assert.deepEqual(await s.h("panel"), { pass: false, info: { max: 0, maxT: 0, cur: 0, curT: 0 } });
  assert.equal((await s.h("start")).enemy, "", "英雄之塔 not passed");
  s.o.battleTower = { top: [10, 20] };
  assert.equal((await s.h("panel")).pass, true);
  const start = await s.h("start");
  assert.equal(start.max, 0);
  assert.equal(start.enemy, floorGroups(1).map((g) => g.join(":")).join(";"));
  // A group beaten: left empty; the next floor only once both are.
  assert.equal((await s.fight(0)).isWin, true);
  assert.match((await s.fight(0)).refused, /打败/);
  s.clock.t += 30_000;
  const same = await s.h("continue");
  assert.equal(same.floor, 1);
  assert.equal(same.curT, 30);
  assert.equal(same.enemy, `;${floorGroups(1)[1].join(":")}`);
  assert.equal((await s.fight(1)).isWin, true);
  assert.equal(s.o.kingTower!.max, 1);
  const next = await s.h("continue");
  assert.equal(next.floor, 2);
  assert.equal(next.box, false);
  // Left and back: the time does not run outside, and goes on from where it was.
  await s.h("end");
  s.clock.t += 3600_000;
  assert.deepEqual((await s.h("panel")).info, { max: 1, maxT: 30, cur: 2, curT: 30 });
  assert.match((await s.fight(0)).refused, /不在王者之塔/);
  const back = await s.h("resume");
  assert.deepEqual({ ...back }, { max: 1, curT: 30, floor: 2, enemy: floorGroups(2).map((g) => g.join(":")).join(";"), box: false, bonus: false });
  // The fifth floor's box: once both groups are beaten, once a day.
  s.o.kingTower!.run!.floor = 5;
  assert.deepEqual((await s.h("box")).bn, [], "not yet");
  await s.fight(0);
  await s.fight(1);
  assert.deepEqual((await s.h("box")).bn, [{ type: 2, id: KT.seal, num: 2 }]);
  assert.equal(s.items()["877"], 2);
  assert.deepEqual((await s.h("box")).bn, []);
  assert.equal((await s.h("continue")).floor, 6);
  // 一阶霜炎法神 on the 20th: 2 霜炎之力 the first time today.
  s.o.kingTower!.run = { ...s.o.kingTower!.run!, floor: 20, won: [] };
  const boss = await s.h("continue");
  assert.deepEqual([boss.enemy, boss.bonus, boss.box], ["1767", true, true]);
  assert.equal((await s.fight(0)).isWin, true);
  assert.equal(s.items()["876"], 2);
  assert.equal(s.o.kingTower!.max, 20);
  assert.equal((await s.h("resume")).bonus, false);
  // 重新挑战: from the first floor, its time from 0; the record stays.
  s.clock.t += 10_000;
  assert.equal((await s.h("start")).max, 20);
  assert.equal((await s.h("panel")).info.cur, 1);
  // The 排行榜: the best floor, and the floors broken this week.
  const all = await s.h("aRank", { page: 1 });
  assert.deepEqual([all.all, all.mine, all.rank[0].f, all.rank[0].nn], [1, 1, 20, "小奥拉"]);
  assert.equal((await s.h("wRank", { page: 1 })).rank[0].f, 20);
  s.clock.t += 7 * 86_400_000;
  assert.deepEqual((await s.h("wRank", { page: 1 })).rank, [], "a new week");
  // Tomorrow the box and the 霜炎之力 again.
  s.clock.day = "2013-10-19";
  s.o.kingTower!.run = { floor: 20, won: [], time: 0, since: s.clock.t };
  assert.equal((await s.h("continue")).bonus, true);
});

test("王者之塔's 兑换: prices, limits, the 特性 not there, 霜炎之力 for 星币", async () => {
  const s = setup();
  assert.deepEqual((await s.h("ePanel")).num, Array(14).fill(0));
  (s.o.items as Record<string, Record<string, number>>)["2"] = { "876": 130, "877": 230 };
  // The 霜炎法神亚比蛋 once.
  assert.deepEqual(await s.h("exchange", { index: 0 }), { r: 1, bn: [{ type: 5, id: 1766, num: 1 }] });
  assert.equal(s.o.items!["5"]["1766"], 1);
  assert.equal((await s.h("exchange", { index: 0 })).r, 0);
  // 传说之不朽护符: once a week.
  assert.deepEqual(await s.h("exchange", { index: 5 }), { r: 1, bn: [{ type: 8, id: 71, num: 1 }] });
  assert.equal(s.items()["876"], 10);
  assert.equal((await s.h("exchange", { index: 1 })).r, 0, "too few 霜炎之力");
  // 攻击性格改造卡 for 200 王者之印; 霜炎之力 for 10.
  assert.deepEqual((await s.h("exchange", { index: 8 })).bn, [{ type: 2, id: 414, num: 1 }]);
  assert.deepEqual((await s.h("exchange", { index: 13 })).bn, [{ type: 2, id: 876, num: 1 }]);
  assert.equal(s.items()["877"], 20);
  assert.equal(s.items()["876"], 11);
  // Lv.1 狂斗志: not there.
  const later = await s.call("HolidayExtension.131011Rush_exchange", { index: 10 });
  assert.equal(s.get(later, "2303")?.msg, "这个奖励还在修复中哦！");
  assert.equal(s.get(later, "131011Rush_exchange")?.r, 0);
  assert.deepEqual((await s.h("ePanel")).num, [1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0]);
  s.clock.t += 7 * 86_400_000;
  assert.deepEqual((await s.h("ePanel")).num, [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], "a new week");
  // 3 星币 each.
  assert.equal((await s.h("buyToken", { num: 10 })).r, 1);
  assert.equal(s.o.xingbi, 70);
  assert.equal(s.items()["876"], 21);
  assert.equal((await s.h("buyToken", { num: 24 })).r, 0);
});
