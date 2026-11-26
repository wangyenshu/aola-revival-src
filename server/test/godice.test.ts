import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { GODICE, installGodice, type GodiceOwner } from "../src/game/sfs2013/godice.ts";
import { makePet, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

function setup() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {} } as unknown as World;
  const o: GodiceOwner = { id: 10001, name: "小奥拉", xingbi: 2000, items: {} } as GodiceOwner;
  o.pets = [makePet(tables, 1300, 100, "d", 1), makePet(tables, 1300, 100, "d", 2)];
  o.nextPetId = 2;
  const clock = { day: "2013-07-26" };
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => clock.day, rng: () => 0.5, now: () => 1_000_000 });
  installGodice(world, {
    load: async () => o, save: async () => {}, today: () => clock.day, tables: async () => tables, rng: () => 0.5,
    givePet: async (w, race, level) => {
      w.pets!.push(makePet(tables, race, level, "d", ++w.nextPetId!));
      return [];
    },
  });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, player: { name: o.name, room: { name: "godice0" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const last = async (cmd: string, params: Record<string, unknown> = {}) => (await call(`HolidayExtension.${cmd}`, params)).at(-1)![1] as Record<string, any>;
  /** A fight by its handler, won with the strongest skill. */
  const fight = async (handler: string) => {
    const start = await call("PetExtension.54_22", { type: 99, handler });
    const res = start.find(([c]) => c === "54_22")![1].res;
    if (res !== true) return { res, msg: start.find(([c]) => c === "2303")?.[1].msg, start };
    const all: Msg[] = [];
    for (let i = 0; i < 400 && !all.some(([c]) => c === "2403"); i++) {
      const sk = o.pets![0].skills.filter((s) => s.pp > 0).sort((a, b) => (tables.pm.skills[String(b.id)]?.p ?? 0) - (tables.pm.skills[String(a.id)]?.p ?? 0))[0];
      all.push(...(await call("PocketMonsterExtension.1401", { skillId: sk.id })));
      if (i % 20 === 19 && !all.some(([c]) => c === "2403")) {
        all.push(...(await call("PocketMonsterExtension.1403", { pmId: 2 })));
        all.push(...(await call("PocketMonsterExtension.1403", { pmId: 1 })));
      }
      for (const p of o.pets!) {
        p.hp = 9999;
        for (const k of p.skills) k.pp = k.max;
      }
    }
    return { res, start, end: all.find(([c]) => c === "2403")?.[1] };
  };
  return { o, clock, call, last, fight };
}

test("神兵小盾: 元素 for 星币, 10 levels at a time; its five foes by 小盾's level; the fifth beaten, 小盾's egg", async () => {
  const s = setup();
  assert.deepEqual(await s.last("130712Shield_panel"), { c: 0, l: 0, g: GODICE.shield.games });
  assert.equal((await s.last("130712Shield_upgrade")).res, 0, "no 元素");
  for (const id of GODICE.shield.elements) assert.equal((await s.last("130712Shield_buyToken", { id, num: 10 })).res, 1);
  assert.equal(s.o.items!["2"]["822"], 100);
  assert.equal(s.o.xingbi, 2000 - 60);
  assert.deepEqual(await s.last("130712Shield_upgrade"), { res: 1, l: 10 });
  assert.equal(s.o.items!["2"]["822"], 96, "4 of 青铜 at Lv0");
  const f = await s.fight("130712Shield");
  assert.equal(f.end!.isWin, true);
  assert.equal(s.o.godice!.shield!.state, 1);
  assert.equal((await s.fight("130712Shield")).msg, "小盾等级不够哦", "嘉嘉龙王 at 小盾 Lv30");
  s.o.godice!.shield = { level: 100, state: 4 };
  assert.equal((await s.fight("130712Shield")).end!.isWin, true);
  assert.equal(s.o.items!["5"]["1644"], 1);
  assert.equal((await s.fight("130712Shield")).msg, "你已经获得小盾啦！");
  assert.equal((await s.last("StShield_8", { num: 2 })).res, 1);
  assert.equal(s.o.items!["5"]["1644"], 3);
});

test("小盾进化: 神兵阵's 神兵之源 and the weakenings; 圣盾 beaten, a 小盾 of the bag becomes 圣盾, twice", async () => {
  const s = setup();
  assert.equal((await s.fight("StShield")).msg, "你还没把小盾放进背包哦！");
  s.o.pets!.push(makePet(tables, 1644, 30, "d", 9));
  assert.deepEqual(await s.last("StShield_6"), { yes: true, egg: false });
  assert.deepEqual(await s.last("StShield_9"), { evo: 0, suc: 0, play: GODICE.evolve.plays, num: 0, flag: 0 });
  assert.deepEqual(await s.last("StShield_3"), { suc: true, map: 2 });
  for (let i = 0; i < 3; i++) assert.equal((await s.last("StShield_4")).suc, true);
  assert.equal((await s.last("StShield_2", { num: 20 })).res, 1);
  assert.equal((await s.last("StShield_7", { id: 2 })).suc, true, "20: its level down 20");
  assert.equal((await s.last("StShield_7", { id: 2 })).suc, false, "once");
  assert.deepEqual(await s.last("StShield_9"), { evo: 0, suc: 0, play: GODICE.evolve.plays - 1, num: 3, flag: 4 });
  const f = await s.fight("StShield");
  assert.equal(f.res, true);
  assert.equal(f.end!.isWin, true);
  assert.equal((await s.last("StShield_9")).evo, 1);
  assert.equal((await s.last("StShield_9")).flag, 0, "the weakenings for one fight");
  assert.equal((await s.last("StShield_5", { petId: 9 })).suc, true);
  assert.equal(s.o.pets!.find((p) => p.id === 9)!.race, 1645);
  assert.deepEqual(await s.last("StShield_1"), { dc: 0, evo: 1 });
});

test("小奇凌强战: eight games a day, one more for 6 星币; the 15th win, 小奇凌's egg; or 88 星币", async () => {
  const s = setup();
  assert.deepEqual(await s.last("130726Power_panel"), { p: 0, t: 8 });
  assert.deepEqual(await s.last("130726Power_end"), { l: false, bn: [] }, "no game begun");
  for (let i = 0; i < 8; i++) {
    assert.equal((await s.last("130726Power_start")).l, true);
    assert.equal((await s.last("130726Power_end")).l, true);
  }
  assert.equal((await s.last("130726Power_start")).l, false);
  assert.equal((await s.last("130726Power_buy")).r, 1);
  assert.equal((await s.last("130726Power_start")).l, true);
  await s.last("130726Power_end");
  assert.deepEqual(await s.last("130726Power_panel"), { p: 9, t: 0 });
  s.clock.day = "2013-07-27";
  for (let i = 0; i < 6; i++) {
    await s.last("130726Power_start");
    const e = await s.last("130726Power_end");
    if (i === 5) assert.deepEqual(e.bn, [{ type: 5, id: 1661, num: 1 }]);
  }
  assert.equal(s.o.items!["5"]["1661"], 1);
  assert.equal((await s.last("130726Power_start")).l, false, "all 15 won");
  assert.equal((await s.last("130726Power_xql")).r, 1);
  assert.equal(s.o.items!["5"]["1661"], 2);
});

test("圣盾奇凌王合体: 水晶 from its game or 星币 weaken it; beaten, 圣盾 and 小奇凌 (Lv30) become 圣盾奇凌王", async () => {
  const s = setup();
  assert.equal((await s.last("130726Fuse_panel")).l, 0);
  assert.equal((await s.last("130726Fuse_buyPM", { index: 0 })).r, 1);
  s.o.pets!.push(makePet(tables, 1645, 20, "d", 20));
  assert.equal((await s.last("130726Fuse_buyLV", { pId: 20, index: 0 })).r, 1);
  assert.equal(s.o.pets!.find((p) => p.id === 20)!.level, 30);
  assert.deepEqual(await s.last("130726Fuse_panel"), { xd: 0, l: 3, t: 3, r: 0, y: 0, a: 0, d: 0 });
  await s.last("130726Fuse_gain", { index: 0 });
  assert.equal(s.o.godice!.fuse!.r, 0, "no game begun");
  await s.last("130726Fuse_start");
  for (let i = 0; i < 5; i++) await s.last("130726Fuse_gain", { index: 0 });
  await s.last("130726Fuse_gain", { index: 1 });
  await s.last("130726Fuse_end");
  assert.equal((await s.last("130726Fuse_buyCrystal", { index: 0, num: 95 })).r, 1);
  assert.equal((await s.last("130726Fuse_buyCrystal", { index: 0, num: 1 })).r, 3, "100 at most");
  assert.deepEqual(await s.last("130726Fuse_weaken", { index: 0 }), { u: 100 });
  assert.deepEqual(await s.last("130726Fuse_weaken", { index: 1 }), { u: 1 });
  const f = await s.fight("130726Fuse");
  assert.equal(f.end!.isWin, true);
  assert.equal((await s.last("130726Fuse_panel")).l, 4);
  const ql = s.o.pets!.find((p) => p.race === 1661)!;
  assert.equal(ql.level, 30);
  assert.equal((await s.last("130726Fuse_fuse", { sd: 20, xql: ql.id })).suc, true);
  assert.ok(!s.o.pets!.some((p) => p.race === 1645 || p.race === 1661));
  assert.equal(s.o.pets!.at(-1)!.race, 1662);
  assert.equal((await s.last("130726Fuse_panel")).l, 5);
});
