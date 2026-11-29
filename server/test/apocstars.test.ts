import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { APOC, APOC_STARS, bestStats, gradeOf, installApocStars, needFor, zoneOf, type ApocStarsOwner } from "../src/game/sfs2013/apocstars.ts";
import { installBattles } from "../src/game/sfs2013/battle.ts";
import { makePet, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

function setup() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers, online: () => undefined } as unknown as World;
  const o: ApocStarsOwner = { id: 10001, name: "小奥拉", xingbi: 2000, items: {}, nextPetId: 1 } as ApocStarsOwner;
  o.pets = [makePet(tables, 3, 100, "d", 1)];
  const clock = { day: "2014-07-11", now: 1_000_000 };
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => clock.day, rng: () => 0.5, now: () => clock.now });
  installApocStars(world, { load: async () => o, save: async () => {}, tables: async () => tables, today: () => clock.day, now: () => clock.now });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: [string, Record<string, any>][] = [];
    const ctx = { params, player: { name: o.name, room: { name: "apocsevenstar" } }, session: {}, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const last = async (cmd: string, params: Record<string, unknown> = {}) => (await call(`HolidayExtension.${cmd}`, params)).at(-1)![1];
  const fight = async (handler: string) => {
    const out = await call("PetExtension.54_22", { type: 99, handler });
    return { res: out.find(([c]) => c === "54_22")?.[1].res, msg: out.find(([c]) => c === "2303")?.[1].msg };
  };
  return { o, clock, call, last, fight, handlers };
}

test("天启七星's tables read as the panels' (NumsZone_Helper, GeniusHelper)", () => {
  assert.equal(zoneOf(1, APOC.levelZone), 0);
  assert.equal(zoneOf(11, APOC.levelZone), 1);
  assert.equal(zoneOf(100, APOC.levelZone), 9);
  assert.equal(zoneOf(510, APOC.studyZone), 4);
  assert.deepEqual(APOC.grades.map(gradeOf), [0, 1, 2, 3, 4]);
  assert.equal(gradeOf([62, 62, 62, 62, 62, 62]), 5);
  assert.equal(APOC_STARS.length, 7);
  for (const s of APOC_STARS) {
    assert.ok(tables.species[String(s.small)] && tables.species[String(s.big)], s.name);
    assert.equal(s.types.length, s.breakItem ? 13 : 10);
  }
});

test("巨门: its 亚比 in the 星阵 from Lv1; 能量强化 with 星之力 or 星币; 星币战胜 to the 5th node, then 领取 and back; the 技能石 at 7 and 10", async () => {
  const s = setup();
  const K = "140711TX_";
  const p0 = await s.last(K + "panel");
  assert.equal(p0.suc, true);
  assert.equal(p0.o, 0);
  assert.equal(p0.i, 0);
  assert.equal(p0.p.pmPView.lv ?? p0.p.pmPView.level ?? s.o.apocStars!["140711TX"].pet!.level, 1);
  const pet = s.o.apocStars!["140711TX"].pet!;
  assert.equal(pet.race, 2172);
  assert.equal(gradeOf(pet.iv!), 0);
  // 星之力 from a game (at most 10), then the wait.
  assert.equal((await s.last(K + "gp")).cd, 0);
  assert.deepEqual(await s.last(K + "ge", { t: 5 }), { suc: false, bn: [] }, "no game begun");
  assert.equal((await s.last(K + "gs")).suc, true);
  assert.deepEqual(await s.last(K + "ge", { t: 99 }), { suc: true, bn: [{ type: 2, id: 1412, num: 10 }] });
  assert.equal((await s.last(K + "gp")).cd, APOC.waitMs / 1000);
  assert.equal((await s.last(K + "gs")).suc, false, "the wait");
  assert.deepEqual(await s.last(K + "buyCD", { num: 5 }), { res: 1, num: 5 });
  assert.equal(s.o.xingbi, 2000 - 5);
  assert.equal((await s.last(K + "gs")).suc, true);
  await s.last(K + "ge", { t: 10 });
  assert.equal(s.o.items!["2"]["1412"], 20);
  // 等级: 5 星之力 (Lv1 → 11), then 5 (11 → 21).
  assert.equal(needFor(pet, 0), 5);
  assert.equal((await s.last(K + "up1", { i: 0 })).r, 1);
  assert.equal(pet.level, 11);
  assert.equal(s.o.items!["2"]["1412"], 15);
  assert.equal((await s.last(K + "up1", { i: 1 })).r, 1);
  assert.equal(gradeOf(pet.iv!), 1);
  assert.equal((await s.last(K + "up1", { i: 2 })).r, 1);
  assert.equal(pet.ev!.reduce((a, b) => a + b, 0), APOC.studyStep);
  const best = bestStats(tables, pet.race);
  assert.ok(pet.ev![best[0]] > 0 && pet.ev![best[1]] > 0, "to its two highest 基础数值");
  assert.equal((await s.last(K + "up1", { i: 0 })).r, 1);
  assert.equal(pet.level, 21);
  assert.equal((await s.last(K + "up1", { i: 0 })).r, 0, "no 星之力 left");
  // 星币强化 to Lv100: the race grows up at 40.
  for (let i = 0; i < 8; i++) assert.equal((await s.last(K + "up2", { i: 0 })).r, 1);
  assert.equal(pet.level, 100);
  assert.equal(pet.race, 2173);
  assert.equal((await s.last(K + "up2", { i: 0 })).r, 0, "full");
  // 星币战胜 the nodes; 领取 from the 5th.
  assert.equal((await s.last(K + "take")).suc, false, "not before the 5th node");
  const xb = s.o.xingbi!;
  for (let n = 0; n < 5; n++) assert.equal((await s.last(K + "buy")).r, 1);
  assert.equal(s.o.xingbi, xb - (5 + 10 + 15 + 20 + 20));
  assert.equal((await s.last(K + "take")).suc, true);
  assert.equal(s.o.storage!.at(-1)!.race, 2173);
  assert.equal((await s.last(K + "panel")).o, 1);
  assert.equal((await s.last(K + "buy")).r, 0, "the 亚比 must be in the 星阵");
  assert.match((await s.fight("140711TX")).msg, /放回星阵/);
  // Into the bag, it cannot go back; from the 仓库 it can.
  s.o.pets!.push(s.o.storage!.pop()!);
  assert.equal((await s.last(K + "put")).suc, false);
  s.o.storage!.push(s.o.pets!.pop()!);
  assert.equal((await s.last(K + "put")).suc, true);
  assert.equal((await s.last(K + "panel")).o, 0);
  assert.equal((await s.last(K + "buy")).r, 1);
  assert.deepEqual((await s.last(K + "buy")).bn, [{ type: 2, id: 1413, num: 1 }], "the 7th node: 万物皆空");
  for (let n = 0; n < 2; n++) await s.last(K + "buy");
  assert.deepEqual((await s.last(K + "buy")).bn, [{ type: 2, id: 1414, num: 1 }], "the 10th: 启•天璇");
  assert.equal((await s.last(K + "buy")).r, 0, "the 星图 done");
});

test("文曲: 13 nodes in four 境界; 突破 with 潜能魂晶 (2, 5, 10, 20): the 亚比, then its three 技能石; its game's [魂晶, 星之力]", async () => {
  const s = setup();
  const K = "140808WQ_";
  assert.equal((await s.last(K + "panel")).b, 0);
  assert.equal((await s.last(K + "gs")).suc, true);
  assert.deepEqual((await s.last(K + "ge", { t: [9, 99] })).bn, [{ type: 2, id: 1522, num: 3 }, { type: 2, id: 1521, num: 15 }]);
  assert.equal((await s.last(K + "breach")).r, 0, "the 境界's nodes first");
  for (let n = 0; n < 4; n++) assert.equal((await s.last(K + "buy")).r, 1);
  assert.equal((await s.last(K + "buy")).r, 0, "the 5th waits for the 突破");
  assert.equal((await s.last(K + "take")).suc, false);
  assert.equal((await s.last(K + "breach")).r, 1);
  assert.equal(s.o.items!["2"]["1522"], 1);
  assert.equal((await s.last(K + "take")).suc, true, "the first 境界 brings 文曲");
  assert.equal((await s.last(K + "put")).suc, true);
  for (let n = 0; n < 4; n++) assert.equal((await s.last(K + "buy")).r, 1);
  assert.equal((await s.last(K + "breach")).r, 0, "5 魂晶 needed");
  const xb = s.o.xingbi!;
  assert.equal((await s.last(K + "fullB")).r, 1);
  assert.equal(s.o.xingbi, xb - 4 * APOC.breakPrice);
  assert.equal((await s.last(K + "breach")).r, 1);
  assert.equal(s.o.items!["2"]["1523"], 1, "北斗之法");
  assert.equal((await s.last(K + "panel")).b, 2);
});

test("天启七星's fights: the node's kind decides; refused past the 星图 and past a 境界 not broken", async () => {
  const s = setup();
  await s.last("140711TX_panel");
  const r = s.o.apocStars!["140711TX"];
  // Node 0 (kind 0, 巨门之灵 with its 10% 免疫特殊攻击); node 1 (kind 2, 巨门 alone against its 魂).
  assert.equal((await s.fight("140711TX")).res, true);
  await s.call("PocketMonsterExtension.1404");
  r.node = 1;
  const out = await s.call("PetExtension.54_22", { type: 99, handler: "140711TX" });
  const views = out.find(([c]) => c === "2303")![1].pmmList as Record<string, any>[];
  assert.equal(views[0].battleView.pmList[0].pmSView.i, r.pet!.id, "小巨门 itself fights");
  await s.call("PocketMonsterExtension.1404");
  // Node 3 (kind 1): a team's battle with 巨门 beside the player.
  r.node = 3;
  const team = await s.call("PetExtension.54_22", { type: 99, handler: "140711TX" });
  assert.equal(team.find(([c]) => c === "PetExtension.54_22" || c === "54_22")![1].res, true);
  assert.equal(team.find(([c]) => c === "2303")![1].pmmList[0].battleView.mu, 2, "巨门 beside the player");
  await s.call("PocketMonsterExtension.1404");
  r.node = 10;
  assert.equal((await s.fight("140711TX")).res, false);
  await s.last("140808WQ_panel");
  s.o.apocStars!["140808WQ"].node = 4;
  assert.equal((await s.fight("140808WQ")).res, false, "the first 境界 not broken");
});
