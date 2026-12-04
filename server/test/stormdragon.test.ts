import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { WORN_LATER_CARDS } from "../src/game/sfs2013/petcards.ts";
import { makePet, speciesOf, type PetTables } from "../src/game/sfs2013/pets.ts";
import { installStormDragon, STORM_DRAGON, type StormDragonOwner } from "../src/game/sfs2013/stormdragon.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
};

function harness(roll = 0.5) {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers } as unknown as World;
  const o: StormDragonOwner & { id: number; name: string } = { id: 1, name: "小奥拉", xingbi: 1000, items: {} };
  o.pets = [makePet(tables, 7, 100, "d", 1)];
  let day = "2014-04-11";
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => day, rng: () => 0.5, now: () => 0 });
  installStormDragon(world, { load: async () => o, save: async () => {}, tables: async () => tables, today: () => day, rng: () => roll });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, session: { id: 1 }, player: { name: o.name, room: { name: "fightspace2" } }, reply: (b: Record<string, unknown>, c = key.split(".")[1]) => out.push([c, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const get = (out: Msg[], cmd: string) => out.find(([c]) => c === cmd)?.[1] as Record<string, any> | undefined;
  /** The battle fought out with the strongest skill, the player's 亚比 kept standing. */
  const fight = async () => {
    const all: Msg[] = [];
    for (let n = 0; n < 300 && !all.some(([c]) => c === "2403"); n++) {
      const pet = o.pets![0];
      pet.hp = 99999;
      for (const s of pet.skills) s.pp = s.max;
      const sk = pet.skills.slice().sort((a, b) => (tables.pm.skills[String(b.id)]?.p ?? 0) - (tables.pm.skills[String(a.id)]?.p ?? 0))[0];
      all.push(...(await call("PocketMonsterExtension.1401", { skillId: sk.id })));
    }
    return all;
  };
  return { o, call, get, fight, setDay: (d: string) => (day = d) };
}

test("风暴龙: the 亚比, the foes' skills and the cards are in the tables", () => {
  const S = STORM_DRAGON;
  for (const r of [S.from, S.to]) assert.ok(speciesOf(tables, r), `亚比 ${r}`);
  for (const f of [...S.areas, S.black, S.storm]) {
    assert.ok(speciesOf(tables, f.race), `亚比 ${f.race}`);
    for (const s of f.skills) assert.ok(tables.pm.skills[String(s)], `skill ${s}`);
  }
  for (const c of [...S.cards, ...S.purple]) assert.ok(WORN_LATER_CARDS[c], `card ${c}`);
});

test("风暴龙: 流星's game (8 能量 pass it: the egg and 风暴之靴), 永恒's 区域, the others for 星币, the 超进化", async () => {
  const S = STORM_DRAGON;
  const h = harness();
  assert.deepEqual(h.get(await h.call("HolidayExtension.140411Storm_panel"), "140411Storm_panel"), { w: 0, t: [10, 10, 10, 10], z: [0, 0, 0, 0] });
  // A game's end without its beginning: nothing.
  assert.deepEqual(h.get(await h.call("HolidayExtension.140411Storm_one2", { n: 20 }), "140411Storm_end"), { i: 0, w: false, n: 0 });
  // 5 collected: kept, not passed.
  assert.equal(h.get(await h.call("HolidayExtension.140411Storm_one1"), "140411Storm_one1")!.suc, true);
  assert.deepEqual(h.get(await h.call("HolidayExtension.140411Storm_one2", { n: 5 }), "140411Storm_end"), { i: 0, w: false, n: 5, bn: [] });
  assert.equal(h.o.items!["2"]["1209"], 5);
  // 9: passed.
  await h.call("HolidayExtension.140411Storm_one1");
  const won = h.get(await h.call("HolidayExtension.140411Storm_one2", { n: 9 }), "140411Storm_end")!;
  assert.equal(won.w, true);
  assert.deepEqual(won.bn, [{ type: 5, id: S.egg, num: 1 }, { type: 8, id: 173, num: 1 }, { type: 2, id: 1209, num: 9 }]);
  assert.equal(h.o.items!["5"][String(S.egg)], 1);
  assert.equal(h.o.items!["8"]["173"], 1);
  assert.deepEqual(h.get(await h.call("HolidayExtension.140411Storm_panel"), "140411Storm_panel"), { w: 1, t: [8, 10, 10, 10], z: [0, 0, 0, 0] });
  // 御龙 is shut; 永恒's 区域 drawn (a try): 藤蔓峡谷's 鸟族武士 at 0.5.
  assert.match(String(h.get(await h.call("PetExtension.54_22", { type: 99, handler: "140411Storm", i: 2 }), "2303")?.msg), /先通过前面的关卡/);
  assert.match(String(h.get(await h.call("PetExtension.54_22", { type: 99, handler: "140411Storm", i: 1 }), "2303")?.msg), /抽取/);
  assert.equal(h.get(await h.call("HolidayExtension.140411Storm_two"), "140411Storm_two")!.z, 3);
  assert.equal(h.get(await h.call("HolidayExtension.140411Storm_two"), "140411Storm_two")!.z, 3, "once till its battle");
  const start = await h.call("PetExtension.54_22", { type: 99, handler: "140411Storm", i: 1 });
  assert.ok(JSON.stringify(start).includes("1087"), "鸟族武士's 胜利意志");
  await h.call("PocketMonsterExtension.1404", {});
  assert.deepEqual(h.get(await h.call("HolidayExtension.140411Storm_panel"), "140411Storm_panel"), { w: 1, t: [8, 9, 10, 10], z: [0, 0, 0, 0] });
  // 永恒, 御龙 and 破宇 for 星币: their cards.
  assert.equal(h.get(await h.call("HolidayExtension.140411Storm_buyW", { i: 2 }), "140411Storm_buyW")!.r, 0, "in turn");
  for (const i of [1, 2, 3]) assert.deepEqual(h.get(await h.call("HolidayExtension.140411Storm_buyW", { i }), "140411Storm_buyW"), { r: 1, bn: [{ type: 8, id: S.cards[i], num: 1 }] });
  assert.equal(h.o.xingbi, 1000 - 98 - 148 - 248);
  assert.equal(h.o.stormDragon!.w, 4);
  // The 超进化: 小风龙 into 风暴龙 at Lv1.
  const little = makePet(tables, S.from, 40, "d", 2);
  h.o.pets!.push(little);
  assert.equal(h.get(await h.call("HolidayExtension.140411Storm_evo", { pId: 1 }), "140411Storm_evo")!.suc, false, "not 小风龙");
  assert.equal(h.get(await h.call("HolidayExtension.140411Storm_evo", { pId: 2 }), "140411Storm_evo")!.suc, true);
  assert.deepEqual([little.race, little.level], [S.to, 1]);
});

test("风暴龙: once all are passed, 能量 and 评价; the 打造 with 能量 or 星币", async () => {
  const S = STORM_DRAGON;
  const h = harness(0.3);
  h.o.stormDragon = { w: 4 };
  assert.equal(h.get(await h.call("HolidayExtension.140411Storm_x", { i: 0 }), "140411Storm_x")!.max, 3);
  await h.call("HolidayExtension.140411Storm_one1");
  assert.deepEqual(h.get(await h.call("HolidayExtension.140411Storm_one2", { n: 99 }), "140411Storm_end"), { i: 0, w: true, n: S.gameMost, bn: [{ type: 2, id: 1209, num: S.gameMost }], info: { l: 0, m: 0 } });
  await h.call("HolidayExtension.140411Storm_one1");
  assert.deepEqual(h.get(await h.call("HolidayExtension.140411Storm_one2", { n: 9 }), "140411Storm_end")!.info, { l: 2, m: 0 }, "the best kept");
  assert.equal(h.get(await h.call("HolidayExtension.140411Storm_x", { i: 0 }), "140411Storm_x")!.max, 0);
  // 打造: 15 % + 4 % each; 0.3 against 15 + 8: not made, the 能量 spent.
  assert.equal(h.get(await h.call("HolidayExtension.140411Storm_make", { i: 0, n: 2 }), "140411Storm_make")!.r, 0);
  assert.equal(h.o.items!["2"]["1209"], S.gameMost + 9 - 2);
  assert.equal(h.get(await h.call("HolidayExtension.140411Storm_make", { i: 0, n: 11 }), "140411Storm_make")!.r, 0, "ten at most");
  assert.deepEqual(h.get(await h.call("HolidayExtension.140411Storm_make", { i: 0, n: 4 }), "140411Storm_make"), { r: 1, bn: [{ type: 8, id: 169, num: 1 }] });
  assert.equal(h.get(await h.call("HolidayExtension.140411Storm_make", { i: 1, n: 1 }), "140411Storm_make")!.r, 0, "no 永恒能量");
  assert.deepEqual(h.get(await h.call("HolidayExtension.140411Storm_buyE", { i: 3 }), "140411Storm_buyE"), { r: 1, bn: [{ type: 8, id: 166, num: 1 }] });
  assert.equal(h.o.xingbi, 1000 - 128);
  h.o.xingbi = 10;
  assert.equal(h.get(await h.call("HolidayExtension.140411Storm_buyE", { i: 0 }), "140411Storm_buyE")!.r, 101);
  // 破宇's battle: 风暴龙 with its battle row's skills; ten a day.
  const start = await h.call("PetExtension.54_22", { type: 99, handler: "140411Storm", i: 3 });
  assert.ok(JSON.stringify(start).includes("20075"), "星系神力");
  await h.call("PocketMonsterExtension.1404", {});
  assert.equal(h.get(await h.call("HolidayExtension.140411Storm_panel"), "140411Storm_panel")!.t[3], 9);
});

test("风暴龙: 御龙's 黑炎龙 beaten: 风暴之盾, the 关卡 passed; all passed, a win's 能量 and 评价", async () => {
  const h = harness();
  h.o.stormDragon = { w: 2 };
  await h.call("PetExtension.54_22", { type: 99, handler: "140411Storm", i: 2 });
  let all = await h.fight();
  assert.equal(h.get(all, "2403")?.isWin, true);
  assert.deepEqual(h.get(all, "140411Storm_end"), { i: 2, w: true, n: 0, bn: [{ type: 8, id: 171, num: 1 }] });
  assert.equal(h.o.stormDragon!.w, 3);
  assert.equal(h.o.items!["8"]["171"], 1);
  // All passed: 御龙能量 by the rounds it took.
  h.o.stormDragon!.w = 4;
  await h.call("PetExtension.54_22", { type: 99, handler: "140411Storm", i: 2 });
  all = await h.fight();
  const end = h.get(all, "140411Storm_end")!;
  assert.equal(end.w, true);
  assert.equal(end.n, STORM_DRAGON.battleEnergy[end.info.l]);
  assert.equal(h.o.items!["2"]["1211"], end.n);
  assert.equal(h.o.items!["8"]["171"], 1, "no second card");
});
