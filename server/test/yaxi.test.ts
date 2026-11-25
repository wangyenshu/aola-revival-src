import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles } from "../src/game/sfs2013/battle.ts";
import { makePet, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";
import { POWER_STEPS, SWORD, SWORD_POWER, TAIBAI, UNLOCK, installYaxi, powerFor, type YaxiOwner } from "../src/game/sfs2013/yaxi.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

function harness() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, handlers } as unknown as World;
  const o: YaxiOwner = { id: 10001, name: "小奥拉", items: {} } as YaxiOwner;
  o.pets = [makePet(tables, 1300, 100, "d", 1)];
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => "2013-06-21", rng: () => 0.5, now: () => 1 });
  installYaxi(world, { load: async () => o, save: async () => {} });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: [string, Record<string, any>][] = [];
    const ctx = { params, player: { name: o.name, room: { name: "holysword0" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const get = (out: [string, Record<string, any>][], cmd: string) => out.find(([c]) => c === cmd)?.[1];
  const fight = async (keep = true) => {
    const all: [string, Record<string, any>][] = [];
    for (let n = 0; n < 300 && !all.some(([c]) => c === "2403"); n++) {
      const sk = o.pets![0].skills.filter((s) => s.pp > 0).sort((a, b) => (tables.pm.skills[String(b.id)]?.p ?? 0) - (tables.pm.skills[String(a.id)]?.p ?? 0))[0];
      all.push(...(await call("PocketMonsterExtension.1401", { skillId: sk.id })));
      if (keep) for (const p of o.pets!) {
        p.hp = 99999;
        for (const s of p.skills) s.pp = s.max;
      }
    }
    return all;
  };
  return { o, call, get, fight };
}

test("圣剑之力 from the damage on 太白之剑", () => {
  assert.equal(powerFor(499), 0);
  assert.equal(powerFor(POWER_STEPS[0]), 1);
  assert.equal(powerFor(20000), 5);
});

test("剑圣太白: 太白之剑's 伤害挑战, 20 圣剑之力 open the challenge, the first win brings 太白亚比蛋", async () => {
  const h = harness();
  assert.deepEqual(h.get(await h.call("HolidayExtension.130621TaiBai_panel"), "130621TaiBai_panel"), { w: 0, u: 0, f: false, gained: false, l: 0 });
  assert.equal(h.get(await h.call("PetExtension.54_22", { type: 99, handler: "130621TaiBai_bai" }), "2303")!.msg.includes("圣剑之力"), true, "not open");
  assert.equal(h.get(await h.call("PetExtension.54_22", { type: 99, handler: "130621TaiBai_jian" }), "54_22")!.res, true);
  const end = h.get(await h.fight(), "2403")!;
  assert.ok(end.hurt > 0 && end.hurt <= SWORD.hp, `hurt ${end.hurt}`);
  assert.equal(h.get(await h.call("HolidayExtension.130621TaiBai_end", { damage: 999999 }), "130621TaiBai_end")!.t, powerFor(end.hurt), "the server's count, not the panel's");
  assert.equal(h.get(await h.call("HolidayExtension.130621TaiBai_end", { damage: 999999 }), "130621TaiBai_end")!.t, 0, "counted once");
  h.o.items!["2"][String(SWORD_POWER)] = UNLOCK;
  assert.deepEqual(h.get(await h.call("HolidayExtension.130621TaiBai_panel"), "130621TaiBai_panel"), { w: 0, u: 1, f: true, gained: false, l: 0 });
  assert.equal(h.o.items!["2"][String(SWORD_POWER)], undefined, "spent");
  assert.equal(h.get(await h.call("HolidayExtension.130621TaiBai_panel"), "130621TaiBai_panel")!.f, false, "the film once");
  assert.equal(h.get(await h.call("PetExtension.54_22", { type: 99, handler: "130621TaiBai_bai" }), "54_22")!.res, true);
  assert.equal(h.get(await h.fight(), "2403")!.isWin, true);
  assert.equal(h.o.items!["5"][String(TAIBAI.egg)], 1);
  assert.ok(h.o.bossMarks!.includes(TAIBAI.egg));
  assert.equal(h.get(await h.call("PetExtension.54_22", { type: 99, handler: "130621TaiBai_bai" }), "54_22")!.res, true, "again");
  await h.fight();
  assert.equal(h.o.items!["5"][String(TAIBAI.egg)], 1, "the egg once");
  assert.equal(h.get(await h.call("PetExtension.54_22", { type: 99, handler: "130621TaiBai_equip" }), "54_22")!.res, false);
});

test("人鱼国亲卫队: 5 体力 a game, one back a minute; the ranks at 1, 3, 5, 7; 居里公主 at the seventh", async () => {
  const { MERMAID } = await import("../src/game/sfs2013/yaxi.ts");
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world) } as unknown as World;
  const o: YaxiOwner = { id: 1, name: "小奥拉", xingbi: 3, score: 0, items: {} } as YaxiOwner;
  o.pets = [makePet(tables, 1, 10, "d", 1)];
  let now = 1_000_000;
  const given: number[] = [];
  installYaxi(world, { load: async () => o, save: async () => {}, tables: async () => tables, now: () => now, givePet: async (_o, race) => (given.push(race), []) });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: [string, Record<string, any>][] = [];
    await handlers.get(key)!({ params, reply: (b: Record<string, unknown>, c?: string) => out.push([c ?? "", b]) } as unknown as XtContext, key);
    return out.at(-1)![1];
  };
  assert.deepEqual(await call("HolidayExtension.20130614_HF1"), { power: 10, scl: 0, done: false });
  const game = async (suc: boolean) => {
    const start = await call("HolidayExtension.20130614_HF2");
    if (!start.res) return null;
    return (await call("HolidayExtension.20130614_HF3", { suc })).bn;
  };
  assert.deepEqual(await game(true), [], "亲卫小兵");
  assert.deepEqual(await game(false), [], "lost");
  assert.equal(await game(true), null, "no 体力 left");
  assert.equal((await call("HolidayExtension.20130614_HF4", { num: 9 })).realuse, 3, "as many 星币 as he has");
  now += 2 * MERMAID.minuteMs;
  assert.equal((await call("HolidayExtension.20130614_HF1")).power, 5);
  assert.deepEqual(await game(true), [], "2");
  now += 60 * MERMAID.minuteMs;
  assert.deepEqual(await game(true), [{ type: 100, id: -1, num: MERMAID.coins }]);
  assert.equal(o.score, MERMAID.coins);
  now += 60 * MERMAID.minuteMs;
  await game(true);
  now += 60 * MERMAID.minuteMs;
  assert.deepEqual(await game(true), [{ type: 101, id: -1, num: MERMAID.exp }]);
  now += 60 * MERMAID.minuteMs;
  await game(true);
  now += 60 * MERMAID.minuteMs;
  assert.deepEqual(await game(true), [{ type: 102, id: MERMAID.pet.race, num: 1 }]);
  assert.deepEqual(given, [MERMAID.pet.race]);
  assert.equal((await call("HolidayExtension.20130614_HF1")).done, true);
  now += 60 * MERMAID.minuteMs;
  assert.equal(await game(true), null, "done");
});

test("贝克多芬: 10 games a day, 净化晶石 for the levels in order, the six parts, then 贝克多芬", async () => {
  const { BEETHOVEN } = await import("../src/game/sfs2013/yaxi.ts");
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world) } as unknown as World;
  const o: YaxiOwner = { id: 1, name: "小奥拉", xingbi: 100, items: {} } as YaxiOwner;
  let day = "2013-06-27";
  const given: number[] = [];
  installYaxi(world, { load: async () => o, save: async () => {}, today: () => day, givePet: async (_o, race) => (given.push(race), []) });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: [string, Record<string, any>][] = [];
    await handlers.get(key)!({ params, reply: (b: Record<string, unknown>, c?: string) => out.push([c ?? "", b]) } as unknown as XtContext, key);
    return out.at(-1)![1];
  };
  const crystals = () => o.items!["2"]?.[String(BEETHOVEN.crystal)] ?? 0;
  assert.deepEqual(await call("HolidayExtension.Beethoven_1"), { done: false, flag: 0, left: 10 });
  assert.equal((await call("HolidayExtension.Beethoven_2", { id: 0 })).suc, false, "no game");
  assert.equal((await call("HolidayExtension.Beethoven_5")).suc, true);
  assert.equal((await call("HolidayExtension.Beethoven_2", { id: 1 })).suc, false, "in order");
  for (let i = 0; i < 5; i++) assert.equal((await call("HolidayExtension.Beethoven_2", { id: i })).suc, true);
  assert.equal((await call("HolidayExtension.Beethoven_2", { id: 4 })).suc, false, "once");
  assert.equal(crystals(), 6);
  assert.equal((await call("HolidayExtension.Beethoven_4", { id: 1 })).suc, false, "10 needed");
  assert.equal((await call("HolidayExtension.Beethoven_4", { id: 0 })).suc, true);
  assert.equal((await call("HolidayExtension.Beethoven_3", { num: 59 })).res, 1);
  assert.equal(o.xingbi, 41);
  let last: Record<string, any> = {};
  for (const id of [1, 2, 3, 4, 5]) last = await call("HolidayExtension.Beethoven_4", { id });
  assert.deepEqual(last, { suc: true, u: 0, got: true, bn: [{ type: 102, id: BEETHOVEN.pet.race, num: 1 }] });
  assert.deepEqual(given, [BEETHOVEN.pet.race]);
  assert.equal(crystals(), 4 + 59 - 2 - 10 - 20 - 15 - 6 - 8 + 2);
  assert.equal((await call("HolidayExtension.Beethoven_5")).suc, false, "got");
  day = "2013-06-28";
  assert.deepEqual(await call("HolidayExtension.Beethoven_1"), { done: true, flag: 63, left: 10 });
});

test("音弗欢乐颂: the game's 音符, the 乐谱 filled, then 音弗 to be caught, once a day", async () => {
  const { ODE } = await import("../src/game/sfs2013/yaxi.ts");
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, handlers } as unknown as World;
  const o: YaxiOwner = { id: 10001, name: "小奥拉", xingbi: 5, items: { "2": { "64": 1 } } } as YaxiOwner;
  o.pets = [makePet(tables, 1300, 100, "d", 1)];
  let day = "2013-06-21";
  let now = 1_000_000;
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => day, rng: () => 0.5, now: () => now });
  installYaxi(world, { load: async () => o, save: async () => {}, today: () => day, now: () => now });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: [string, Record<string, any>][] = [];
    const ctx = { params, player: { name: o.name, room: { name: "holysword1" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const last = async (key: string, params: Record<string, unknown> = {}) => (await call(key, params)).at(-1)![1];
  assert.deepEqual(await last("HolidayExtension.130614note_panel"), { g: false, m: 0, n1: 0, n2: 0, n3: 0, n4: 0 });
  assert.equal((await last("HolidayExtension.130614note_start")).suc, true);
  await last("HolidayExtension.130614note_game", { result: "99_2_3_2_" });
  assert.deepEqual(await last("HolidayExtension.130614note_panel"), { g: false, m: 0, n1: 0, n2: 0, n3: 0, n4: 0 }, "too soon after the start");
  now += 60_000;
  await last("HolidayExtension.130614note_game", { result: "99_2_3_2_" });
  assert.deepEqual(await last("HolidayExtension.130614note_panel"), { g: false, m: 0, n1: ODE.perGame, n2: 2, n3: 3, n4: 2 });
  assert.equal((await last("HolidayExtension.130614note_buy", { index: 1, num: 3 })).res, 101, "2 星币 each");
  assert.equal((await last("HolidayExtension.130614note_buy", { index: 1, num: 1 })).res, 1);
  assert.equal(o.xingbi, 3);
  assert.equal((await last("HolidayExtension.130614note_fill", { index: 1 })).suc, true, "place 1 takes a 音符 of kind 2");
  assert.equal((await last("HolidayExtension.130614note_fill", { index: 1 })).suc, false, "filled");
  const fight = async () => (await call("PetExtension.54_22", { type: 99, handler: "130614note" })).find(([c]) => c === "2303")![1];
  assert.match(String((await fight()).msg), /乐谱/);
  for (let i = 0; i < ODE.book.length; i++) if (i !== 1) assert.equal((await last("HolidayExtension.130614note_fill", { index: i })).suc, true, `place ${i}`);
  assert.equal((await last("HolidayExtension.130614note_panel")).m, (1 << ODE.book.length) - 1);
  const start = await fight();
  assert.equal(start.ch, true, "音弗 may be caught");
  const out: [string, Record<string, any>][] = [];
  for (let n = 0; n < 50 && !out.some(([c]) => c === "2403"); n++) {
    const sk = o.pets![0].skills.filter((s) => s.pp > 0).sort((a, b) => (tables.pm.skills[String(a.id)]?.p ?? 0) - (tables.pm.skills[String(b.id)]?.p ?? 0))[0];
    out.push(...(await call("PocketMonsterExtension.1405", { tarSId: 1, itemId: 64 })));
    if (!out.some(([c]) => c === "2403")) out.push(...(await call("PocketMonsterExtension.1401", { skillId: sk.id })));
  }
  assert.equal(out.find(([c]) => c === "2403")![1].isCatched, true);
  assert.ok(o.pets!.some((p) => p.race === ODE.pet.race));
  await last("HolidayExtension.130614note_catch");
  assert.deepEqual(await last("HolidayExtension.130614note_panel"), { g: true, m: 0, n1: ODE.perGame - 3, n2: 1, n3: 0, n4: 0 }, "the 音符 bought (kind 1) left over");
  assert.equal((await last("HolidayExtension.130614note_start")).suc, false, "tomorrow");
  day = "2013-06-22";
  assert.equal((await last("HolidayExtension.130614note_start")).suc, true);
});
