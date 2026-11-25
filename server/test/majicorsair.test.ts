import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles } from "../src/game/sfs2013/battle.ts";
import { BANBI, OSCAR, RODER, SANJI, installMajiCorsair, type MajiOwner } from "../src/game/sfs2013/majicorsair.ts";
import { makePet, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

function harness(level = 100, battleRng = 0.5) {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, handlers } as unknown as World;
  const o: MajiOwner = { id: 10001, name: "小奥拉", xingbi: 300, items: {} } as MajiOwner;
  o.pets = [makePet(tables, 1300, level, "d", 1)];
  const clock = { day: "2013-05-24", ms: 1_000_000, roll: 0.3 };
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => clock.day, rng: () => battleRng, now: () => 1 });
  installMajiCorsair(world, { load: async () => o, save: async () => {}, today: () => clock.day, now: () => clock.ms, tables: async () => tables, rng: () => clock.roll });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: [string, Record<string, any>][] = [];
    const ctx = { params, player: { name: o.name, room: { name: "majicorsair1" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const last = async (key: string, params: Record<string, unknown> = {}) => (await call(key, params)).at(-1)![1];
  const get = (out: [string, Record<string, any>][], cmd: string) => out.find(([c]) => c === cmd)?.[1];
  const fight = async (keep = true) => {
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
      if (keep) for (const p of o.pets!) {
        p.hp = 99999;
        for (const s of p.skills) s.pp = s.max;
      }
    }
    return all;
  };
  return { o, call, last, get, fight, clock };
}

test("战武罗德: the 刀 from their materials, its levels in the fight; both 分身 beaten bring 罗德亚比蛋", async () => {
  const h = harness();
  assert.deepEqual(await h.last("HolidayExtension.130510roder_panel"), { fight: 0, buff: 0 });
  assert.equal((await h.last("HolidayExtension.130510roder_sword", { index: 0 })).res, 0, "no materials");
  h.o.items!["2"] = { "93": 1, "92": 2, "40": 3 };
  assert.equal((await h.last("HolidayExtension.130510roder_sword", { index: 0 })).res, 1);
  assert.deepEqual(h.o.items!["2"], { "40": 1 });
  assert.equal((await h.last("HolidayExtension.130510roder_sword", { index: 0 })).res, 0, "forged");
  const start = await h.call("PetExtension.54_22", { type: 99, handler: "130510roder", index: 0 });
  assert.equal(h.get(start, "54_22")!.res, true);
  const end = h.get(await h.fight(), "2403")!;
  assert.equal(end.isWin, true);
  assert.deepEqual(await h.last("HolidayExtension.130510roder_panel"), { fight: 1, buff: 1 });
  assert.equal(h.o.items!["5"]?.[String(RODER.egg)], undefined, "one 分身 only");
  assert.match(String(h.get(await h.call("PetExtension.54_22", { type: 99, handler: "130510roder", index: 0 }), "2303")!.msg), /战胜/);
  assert.equal((await h.last("HolidayExtension.130510roder_buy", { index: 1 })).res, 1);
  assert.equal(h.o.xingbi, 300 - RODER.prices[1]);
  assert.equal(h.o.items!["5"][String(RODER.egg)], 1, "罗德亚比蛋");
  assert.equal((await h.last("HolidayExtension.130510roder_buy", { index: 1 })).res, 0, "beaten");
});

test("钢炮奥斯卡: a weapon first, its 能力 in the fight; beaten (or 160 星币) brings 奥斯卡亚比蛋 once", async () => {
  const h = harness();
  assert.deepEqual(await h.last("HolidayExtension.130517Franky_panel"), { franky: false, buff: 0 });
  assert.match(String(h.get(await h.call("PetExtension.54_22", { type: 99, handler: "130517Franky" }), "2303")!.msg), /武器/);
  assert.deepEqual(await h.last("HolidayExtension.130517Franky_again"), { buff: 2 }, "镭射枪");
  const hp = h.o.pets![0].hp;
  const start = await h.call("PetExtension.54_22", { type: 99, handler: "130517Franky" });
  assert.equal(h.get(start, "54_22")!.res, true);
  assert.equal(h.o.pets![0].hp, hp + OSCAR.weapons[1][0][1], "体力 +250 for the fight");
  assert.equal(h.get(await h.fight(), "2403")!.isWin, true);
  assert.deepEqual(await h.last("HolidayExtension.130517Franky_panel"), { franky: true, buff: 2 });
  assert.equal(h.o.items!["5"][String(OSCAR.egg)], 1);
  assert.equal((await h.last("HolidayExtension.130517Franky_buy")).res, 0, "beaten");
});

test("旋风桑吉: 5 tries a day, one more for 5 星币; its 秒杀 after the 15th round", async () => {
  const h = harness(5);
  assert.deepEqual(await h.last("HolidayExtension.SangJi_1"), { arr: [0, false, false] });
  const start = await h.call("PetExtension.54_22", { type: 99, handler: "SanJi" });
  assert.equal(h.get(start, "54_22")!.res, true);
  // A Lv5 亚比 that the fight keeps standing: the 秒杀 ends it after round 15.
  const all: [string, Record<string, any>][] = [];
  for (let n = 0; n < 40 && !all.some(([c]) => c === "2403"); n++) {
    const sk = h.o.pets![0].skills.filter((s) => s.pp > 0 && (tables.pm.skills[String(s.id)]?.p ?? 0) === 0)[0] ?? h.o.pets![0].skills[0];
    const out = await h.call("PocketMonsterExtension.1401", { skillId: sk.id });
    all.push(...out);
    if (h.o.pets![0].hp > 0) h.o.pets![0].hp = 99999;
    for (const s of h.o.pets![0].skills) s.pp = s.max;
  }
  const turns = all.filter(([c]) => c === "2402").length;
  assert.equal(all.find(([c]) => c === "2403")![1].isWin, false);
  assert.equal(turns, SANJI.deadline, "lost at the end of round 16");
  h.o.pets![0].hp = 99999;
  for (let i = 1; i < SANJI.daily; i++) {
    assert.equal(h.get(await h.call("PetExtension.54_22", { type: 99, handler: "SanJi" }), "54_22")!.res, true);
    await h.call("PocketMonsterExtension.1404");
  }
  assert.deepEqual(await h.last("HolidayExtension.SangJi_1"), { arr: [5, false, false] });
  assert.match(String(h.get(await h.call("PetExtension.54_22", { type: 99, handler: "SanJi" }), "2303")!.msg), /没有挑战次数/);
  assert.equal((await h.last("HolidayExtension.SangJi_3")).res, 1);
  assert.equal(h.get(await h.call("PetExtension.54_22", { type: 99, handler: "SanJi" }), "54_22")!.res, true, "the try bought");
  await h.call("PocketMonsterExtension.1404");
  assert.equal((await h.last("HolidayExtension.SangJi_2")).res, 1);
  assert.equal(h.o.items!["5"][String(SANJI.egg)], 1);
  assert.equal(h.o.xingbi, 300 - SANJI.tryPrice - SANJI.eggPrice);
  h.clock.day = "2013-05-25";
  assert.deepEqual(await h.last("HolidayExtension.SangJi_1"), { arr: [0, false, true] });
});

test("斑比: its egg once; 吃货斑比's 套餐 from the 美食币, then the evolution", async () => {
  const h = harness();
  assert.deepEqual(await h.last("HolidayExtension.BanBi_1"), { got: false });
  assert.equal((await h.last("HolidayExtension.BanBi_2")).suc, true);
  assert.equal((await h.last("HolidayExtension.BanBi_2")).suc, false, "once");
  assert.equal(h.o.items!["5"][String(BANBI.race)], 1);
  h.o.pets!.push({ ...makePet(tables, BANBI.race, 30, "d", 2) });
  assert.deepEqual(await h.last("HolidayExtension.BanBi_3"), { flag: 0, info: [0, 0, 0] });
  assert.equal((await h.last("HolidayExtension.BanBi_4", { id: 0 })).res, 2, "no 美食币");
  assert.deepEqual((await h.last("HolidayExtension.BanBi_5")).bn, [{ type: 2, id: BANBI.coin, num: BANBI.welfare }]);
  assert.equal((await h.last("HolidayExtension.BanBi_5")).suc, false, "the 福利 once");
  assert.equal((await h.last("HolidayExtension.BanBi_6", { petId: 2 })).suc, false, "no 套餐 yet");
  // rng 0.3: dish 1 (西式) each time; 0.5: 2; 0.9: 3.
  for (const [roll, k] of [[0.3, 1], [0.5, 2], [0.9, 3]] as const) {
    h.clock.roll = roll;
    await h.last("HolidayExtension.BanBi_4", { id: 0 });
    await h.last("HolidayExtension.BanBi_4", { id: 1 });
    const done = await h.last("HolidayExtension.BanBi_4", { id: 2 });
    assert.equal(done.stuff, k);
    assert.ok(Array.isArray(done.bn), `套餐 ${k}`);
  }
  const state = await h.last("HolidayExtension.BanBi_3");
  assert.deepEqual(state, { flag: 16 | 2 | 4 | 8, info: [0, 0, 0] });
  assert.equal(h.o.items!["2"][String(BANBI.coin)], BANBI.welfare - 9);
  assert.equal((await h.last("HolidayExtension.BanBi_6", { petId: 1 })).suc, false, "not a 斑比");
  assert.equal((await h.last("HolidayExtension.BanBi_6", { petId: 2 })).suc, true);
  assert.equal(h.o.pets![1].race, BANBI.forms[0], "吃货斑比");
  assert.equal((await h.last("HolidayExtension.BanBi_3")).flag & 1, 1);
});

test("假面斑比: 斑比 along, 5 营救 a day with 10 minutes' rest (or 星币), 10 赞美 to evolve; 狂暴斑比 after 斑比", async () => {
  // Every roll of the battle a hit (斑比's 沙尘漫天 and 诱惑 would make a long fight of it).
  const h = harness(100, 0);
  // A water 亚比 (斑比 is earth: the 电 skills do nothing to it).
  h.o.pets![0] = makePet(tables, 9, 100, "d", 1);
  assert.equal((await h.last("HolidayExtension.BanBi_17")).suc, false, "no 斑比");
  h.o.pets!.push({ ...makePet(tables, BANBI.race, 30, "d", 2) }, { ...makePet(tables, BANBI.race, 30, "d", 3) });
  assert.equal((await h.last("HolidayExtension.BanBi_17")).suc, true);
  assert.deepEqual(await h.last("HolidayExtension.BanBi_16"), { f: true });
  for (let i = 0; i < BANBI.mask.daily; i++) {
    assert.equal((await h.last("HolidayExtension.BanBi_18")).suc, true, `营救 ${i}`);
    assert.equal((await h.last("HolidayExtension.BanBi_18")).suc, false, "resting");
    assert.equal((await h.last("HolidayExtension.BanBi_7")).cd, BANBI.mask.restS);
    if (i === 0) {
      assert.equal((await h.last("HolidayExtension.BanBi_8", { num: 10 })).res, 1);
      assert.equal(h.o.xingbi, 290);
      assert.equal((await h.last("HolidayExtension.BanBi_7")).cd, 0);
    } else h.clock.ms += BANBI.mask.restS * 1000;
  }
  h.clock.ms += BANBI.mask.restS * 1000;
  assert.deepEqual(await h.last("HolidayExtension.BanBi_7"), { evolved: false, times: 5, cd: 0, left: 0 });
  assert.equal((await h.last("HolidayExtension.BanBi_18")).suc, false, "the day's 营救 done");
  h.clock.day = "2013-05-25";
  for (let i = 0; i < 5; i++) {
    assert.equal((await h.last("HolidayExtension.BanBi_18")).suc, true);
    h.clock.ms += BANBI.mask.restS * 1000;
  }
  assert.equal((await h.last("HolidayExtension.BanBi_9", { petId: 2 })).suc, true);
  assert.equal(h.o.pets![1].race, BANBI.forms[1], "假面斑比");
  assert.equal((await h.last("HolidayExtension.BanBi_11", { petId: 3 })).res, 0, "evolved once");
  assert.deepEqual(await h.last("HolidayExtension.BanBi_12"), { st: 0, left: BANBI.fury.daily });
  const start = await h.call("PetExtension.54_22", { type: 99, handler: "BanBi" });
  assert.equal(h.get(start, "54_22")!.res, true);
  const all = await h.fight();
  assert.ok(all.some(([c, b]) => c === "2413" && b.extInfo?.foe), "狂暴斑比 comes out");
  assert.equal(all.find(([c]) => c === "2403")![1].isWin, true);
  assert.deepEqual(await h.last("HolidayExtension.BanBi_12"), { st: 1, left: BANBI.fury.daily - 1 });
  assert.equal((await h.last("HolidayExtension.BanBi_14", { petId: 3 })).suc, true);
  assert.equal(h.o.pets![2].race, BANBI.forms[2], "狂暴斑比");
  assert.equal((await h.last("HolidayExtension.BanBi_15")).res, 1, "its egg for 星币");
  assert.equal(h.o.items!["5"][String(BANBI.forms[2])], 1);
});
