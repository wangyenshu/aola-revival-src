import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { WT, WT_PETS, floorBonus, installWeaponTower, nextUnlock, unlocks, type WeaponTowerOwner } from "../src/game/sfs2013/weapontower.ts";
import { makePet, statsOf, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;
const pm = tables.pm as { species: Record<string, { s: number[] }> };
pm.species["3"] = { ...pm.species["3"], s: [999, 999, 999, 999, 999, 999] };

// 2013-08-03 is a Saturday; 10:00 UTC is 18:00 China time (勋章 twice).
function setup(at = "2013-08-05T02:00:00Z") {
  let now = Date.parse(at);
  const today = () => new Date(now + 8 * 3600_000).toISOString().slice(0, 10);
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers } as unknown as World;
  const o = { id: 10002, name: "小奥拉", xingbi: 1000, items: {} } as unknown as WeaponTowerOwner;
  const lead = makePet(tables, 3, 100, "d", 1);
  lead.hp = statsOf(lead, tables)[0];
  o.pets = [lead];
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today, rng: () => 0.5, now: () => now });
  installWeaponTower(world, { load: async () => o, save: async () => {}, today, now: () => now, tables: async () => tables });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, player: { name: o.name, room: { name: "fbshieldtower" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const get = (out: Msg[], cmd: string) => out.find(([c]) => c === cmd)?.[1] as Record<string, any>;
  const h = async (cmd: string, params: Record<string, unknown> = {}) => get(await call(`HolidayExtension.20130802_${cmd}`, params), `20130802_${cmd}`);
  const fight = async (handler: string) => {
    o.pets!.forEach((p) => (p.hp = statsOf(p, tables)[0]));
    // The 出战亚比 at Lv100 (strong enough to win the floors' 亚比), unless a test set them.
    for (const p of o.weaponTower?.pets ?? []) if (p.level === WT.startLevel) p.level = 100;
    const start = await call("PetExtension.54_22", { type: 99, handler });
    if (get(start, "54_22")?.res === false) return { refused: get(start, "2303")?.msg as string, all: [] as Msg[] };
    // The side out first: the first 出战亚比 (its species' skills at its level), or one's own.
    const r = o.weaponTower!;
    const first = r.pets!.find((p) => p.id === r.team![0])!;
    const skills = handler.endsWith("withmy") ? o.pets![0].skills : makePet(tables, first.form % 10000, first.level, "d").skills;
    const sk = skills.find((k) => (tables.pm.skills[String(k.id)]?.p ?? 0) > 0)!;
    let all: Msg[] = [];
    for (let n = 0; n < 120 && !all.some(([c]) => c === "2403"); n++) all = await call("PocketMonsterExtension.1401", { skillId: sk.id });
    return { end: get(all, "2403"), all };
  };
  return { o, h, fight, tick: (ms: number) => (now += ms) };
}

test("无双神兵塔's tables: the 亚比 of each tower's floors, what each tower unlocks", () => {
  for (const foes of WT.foes) {
    assert.equal(foes.length, WT.floors);
    for (const r of foes) assert.ok(tables.species[String(r)], String(r));
  }
  assert.deepEqual(unlocks(0, 4), [291434, 290051]);
  assert.deepEqual(unlocks(1, 4), [291432]);
  assert.equal(nextUnlock(0, 1), 4);
  assert.equal(nextUnlock(0, 4), -1);
  assert.equal(nextUnlock(1, 17), 0);
  assert.deepEqual(floorBonus(3, true, false), [5, WT.energyWin, WT.firstExp]);
  assert.deepEqual(floorBonus(3, false, true), [10, WT.energyWin, 0]);
});

test("盾之塔: in at floor 1 with the 出战亚比, a win's 勋章 and 充能, the next floor; the day's challenges", async () => {
  const s = setup();
  assert.deepEqual(await s.h("T1", { type: 0 }), { lt: WT.timesADay, hf: 0 });
  // A floor not reached: in at the first.
  const join = await s.h("T2", { type: 0, f: 5 });
  assert.deepEqual(join, { power: 0, lt: WT.timesADay, fightid: WT.foes[0][0], bonuse: floorBonus(1, true, false), nextgetfloor: 4, getpets: [] });
  const panel = await s.h("T5", { type: 0 });
  assert.equal(panel.myFightpet.length, 4);
  assert.equal(panel.myHaspet.length, WT_PETS.length - 4);
  assert.equal(panel.myFightpet[0].l, WT.startLevel);
  // The next floor waits for this one.
  assert.equal(await s.h("T3", { type: 0 }), undefined);
  const won = await s.fight("130802weapontower");
  assert.equal(won.end?.isWin, true);
  const r = s.o.weaponTower!;
  assert.equal(r.medals![0], 3);
  assert.equal(r.energy![0], WT.energyWin);
  assert.equal(r.hf![0], 1);
  assert.equal(r.left, WT.timesADay - 1);
  assert.equal(s.o.helloExp, WT.firstExp);
  const next = await s.h("T3", { type: 0 });
  assert.equal(next.fightid, WT.foes[0][1]);
  // Not the day's first win: no 经验.
  assert.deepEqual(next.bonuse, floorBonus(2, false, false));
});

test("floor 4 of 盾之塔 unlocks its 亚比; 强化 with 勋章, 出战, 神兵合体 with a full 充能", async () => {
  const s = setup();
  await s.h("T5", { type: 0 });
  const r = s.o.weaponTower!;
  r.hf = [4, 0];
  r.medals = [100, 0];
  const join = await s.h("T2", { type: 0, f: 1 });
  assert.equal(join.fightid, WT.foes[0][0]);
  r.run = { type: 0, floor: 4, passed: false, bonus: floorBonus(4, false, false) };
  const f4 = await s.fight("130802weapontower");
  assert.equal(f4.end?.isWin, true, JSON.stringify([f4.refused, f4.all.map(([c]) => c)]));
  assert.ok(r.pets!.find((p) => p.form === 291434)!.got);
  assert.ok(!r.pets!.find((p) => p.form === 291432)!.got);
  // 强化: 290096 (id 1) from Lv20 for 4 盾之勋章.
  r.pets!.find((p) => p.id === 1)!.level = 20;
  const up = await s.h("T8", { pmid: 1, level: 20 });
  assert.equal(up.res, 1);
  assert.equal(up.info.l, 30);
  assert.equal(r.medals![0], 100 + 6 - 4);
  // 出战: only unlocked ones, six at most.
  assert.deepEqual(await s.h("T7", { type: 0, newpets: [5, 1, 6] }), { res: 1 });
  assert.deepEqual(r.team, [5, 1]);
  // 神兵合体: 291422 (id 3) with 圣盾 once 充能 is full.
  assert.deepEqual(await s.h("T9", { pmid: 3 }), {});
  assert.deepEqual(await s.h("T12", { type: 0 }), { res: 1 });
  // 90 充能 missing: 9 tens at 2 星币.
  assert.equal(s.o.xingbi, 1000 - 9 * WT.energyPrice);
  const combined = await s.h("T9", { pmid: 3 });
  assert.equal(combined.newpet.r, 301422);
  assert.equal(r.energy![0], 0);
  const six = await s.h("T6", { type: 0 });
  assert.deepEqual(six.aftPets.map((x: { r: number }) => x.r), [301422]);
  assert.ok(six.PrePets.every((x: { r: number }) => x.r !== 291422));
});

test("the 神兵守护 once both towers are passed: 凌霸's egg the first win; 星币力量 for 我的挑战's", async () => {
  const s = setup();
  await s.h("T5", { type: 0 });
  assert.match((await s.fight("130802weaponboss")).refused!, /盾之塔和刃之塔/);
  s.o.weaponTower!.hf = [17, 17];
  assert.deepEqual(await s.h("T13"), { dun: true, ren: true, win: 0, mywin: 0, left: WT.timesADay });
  const won = await s.fight("130802weaponbosswithmy");
  assert.equal(won.end?.isWin, true);
  assert.ok(s.o.pets!.some((p) => p.race === WT.egg));
  assert.equal(s.o.weaponTower!.mywin, 1);
  assert.deepEqual(await s.h("TA14"), { res: 0 });
  // 星币力量 when 我的挑战 is not won yet: 200 星币 without 蓝宝石.
  s.o.weaponTower!.mywin = 0;
  const before = s.o.xingbi!;
  assert.deepEqual(await s.h("TA14"), { res: 1 });
  assert.equal(s.o.xingbi, before - 200);
  // Buying challenges: five a day at most.
  assert.deepEqual(await s.h("T11", { type: 0, num: 6 }), { res: 12 });
  assert.deepEqual(await s.h("T11", { type: 0, num: 5 }), { res: 1 });
  assert.equal(s.o.weaponTower!.left, WT.timesADay - 1 + 5);
});
