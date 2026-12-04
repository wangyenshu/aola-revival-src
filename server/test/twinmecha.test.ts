import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { makePet, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";
import { TM, TM_QK, installTwinMecha, type TwinMechaOwner } from "../src/game/sfs2013/twinmecha.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

function setup() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers } as unknown as World;
  const o: TwinMechaOwner = { id: 10001, name: "小奥拉", xingbi: 100, items: {} } as TwinMechaOwner;
  o.pets = [makePet(tables, 3, 100, "d", 1)];
  const clock = { day: "2014-01-16" };
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => clock.day, rng: () => 0.5, now: () => 0 });
  world.xt("SynthesizeExtension.57_8", (ctx) => ctx.reply({ res: 0, other: true }, "57_8"));
  installTwinMecha(world, { load: async () => o, save: async () => {}, today: () => clock.day });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, player: { name: o.name, room: { name: "twinkingdom2" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const last = async (key: string, params: Record<string, unknown> = {}) => (await call(key, params)).at(-1)![1] as Record<string, any>;
  const fight = async (id: number, handler = "DoubleChallenge2") => {
    const out = await call("PetExtension.54_22", { type: 99, handler, id });
    const views = out.find(([c, b]) => c === "2303" && (b as { pmmList?: unknown }).pmmList)?.[1].pmmList as any[] | undefined;
    return { res: out.find(([c]) => c === "54_22")![1].res, out, foe: views?.[1].battleView.pmList[0], mine: views?.[0].battleView.pmList[0] };
  };
  return { o, clock, call, last, fight };
}

test("双生机甲: five free tries a day, then 15 星币; 源之烙印 for a win or a loss by 难度", async () => {
  const s = setup();
  assert.deepEqual(await s.last("HolidayExtension.DoubleChallenge2_1"), { count: TM.free });
  assert.equal((await s.fight(3)).res, false, "no such 难度");
  const f = await s.fight(2);
  assert.equal(f.res, true);
  assert.ok(f.out.some(([c, b]) => c === "2401" && (b as { boss?: number }).boss === TM.race));
  assert.ok(!f.out.some(([c]) => c === "DoubleChallenge2_InformBuyResult"), "a free one");
  const end = await s.call("PocketMonsterExtension.1404");
  assert.ok(end.some(([c, b]) => c === "DoubleChallenge2_InformDrop" && (b as { win?: boolean; count?: number }).win === false && (b as { count?: number }).count === TM.levels[2].lose));
  assert.equal(s.o.items!["2"]["1042"], TM.levels[2].lose);
  for (let i = 1; i < TM.free; i++) {
    assert.equal((await s.fight(0)).res, true);
    await s.call("PocketMonsterExtension.1404");
  }
  assert.deepEqual(await s.last("HolidayExtension.DoubleChallenge2_1"), { count: 0 });
  const paid = await s.fight(1);
  assert.equal(paid.res, true);
  assert.ok(paid.out.some(([c, b]) => c === "DoubleChallenge2_InformBuyResult" && (b as { res?: number }).res === 1));
  assert.equal(s.o.xingbi, 100 - TM.price);
  await s.call("PocketMonsterExtension.1404");
  s.o.xingbi = 10;
  const poor = await s.fight(1);
  assert.equal(poor.res, false);
  assert.ok(poor.out.some(([c, b]) => c === "DoubleChallenge2_InformBuyResult" && (b as { res?: number }).res === 101));
  s.clock.day = "2014-01-17";
  assert.deepEqual(await s.last("HolidayExtension.DoubleChallenge2_1"), { count: TM.free });
});

test("双生机甲: 源之烙印 bought for 4 星币; 50 for 炽天亚比蛋 (57_8 id 475), other ids to the exchanges before", async () => {
  const s = setup();
  s.o.xingbi = 1000;
  assert.deepEqual(await s.last("SynthesizeExtension.57_8", { id: 475, num: 1 }), { res: 5 });
  assert.deepEqual(await s.last("HolidayExtension.DoubleChallenge2_2", { num: 50 }), { res: 1 });
  assert.equal(s.o.xingbi, 800);
  assert.deepEqual(await s.last("SynthesizeExtension.57_8", { id: 475, num: 1 }), { res: 1 });
  assert.equal(s.o.items!["5"]["1901"], 1);
  assert.equal(s.o.items!["2"]["1042"], undefined);
  assert.deepEqual(await s.last("SynthesizeExtension.57_8", { id: 117, num: 1 }), { res: 0, other: true });
});

test("双生机甲's 难度: 简单 without 狂狼烈焰, 普通 with it, 困难 炽天 of Lv120", async () => {
  const s = setup();
  const easy = await s.fight(0);
  assert.ok(!easy.foe.skills.some((k: { id: number }) => k.id === TM.skill));
  assert.equal(easy.foe.pmSView.lv, 100);
  await s.call("PocketMonsterExtension.1404");
  const normal = await s.fight(1);
  assert.ok(normal.foe.skills.some((k: { id: number }) => k.id === TM.skill));
  await s.call("PocketMonsterExtension.1404");
  const hard = await s.fight(2);
  assert.equal(hard.foe.pmSView.lv, 120);
  assert.ok(hard.foe.skills.some((k: { id: number }) => k.id === TM.skill));
});

test("擎空's 双生机甲 (activity140109): its own tries; 源之印记 by 难度; the rounds of 普通 and 困难; 60 for 擎空亚比蛋", async () => {
  const s = setup();
  assert.deepEqual(await s.last("HolidayExtension.DoubleChallenge_1"), { count: TM_QK.free });
  const f = await s.fight(0, "DoubleChallenge");
  assert.equal(f.res, true);
  assert.ok(f.out.some(([c, b]) => c === "2401" && (b as { boss?: number }).boss === TM_QK.race));
  const end = await s.call("PocketMonsterExtension.1404");
  assert.ok(end.some(([c, b]) => c === "DoubleChallenge_InformDrop" && (b as { count?: number }).count === TM_QK.levels[0].lose));
  assert.equal(s.o.items!["2"]["1038"], TM_QK.levels[0].lose);
  assert.deepEqual(await s.last("HolidayExtension.DoubleChallenge_1"), { count: TM_QK.free - 1 });
  assert.deepEqual(await s.last("HolidayExtension.DoubleChallenge2_1"), { count: TM.free }, "炽天's tries apart");
  // 困难: "剩余回合" 9 at the first round; the battle lost when it says "目标未达成".
  s.o.pets = [makePet(tables, 3, 5, "d", 1)];
  const me = s.o.pets[0];
  assert.equal((await s.fight(2, "DoubleChallenge")).res, true);
  me.hp = 99999;
  const all: Msg[] = [];
  for (let n = 0; n < 30 && !all.some(([c]) => c === "2403"); n++) {
    const sk = me.skills.filter((k) => k.pp > 0 && (tables.pm.skills[String(k.id)]?.p ?? 0) === 0)[0] ?? me.skills[0];
    const got = await s.call("PocketMonsterExtension.1401", { skillId: sk.id });
    all.push(...got);
    if (me.hp > 0) me.hp = 99999;
    for (const k of me.skills) k.pp = k.max;
  }
  const over = all.find(([c]) => c === "2403")![1] as { isWin: boolean; desc: string };
  assert.equal(over.isWin, false);
  assert.match(over.desc, /目标未达成/);
  // Eight rounds (the ninth would say "目标未达成"): a 2402 for each but the last, which ends it.
  assert.equal(all.filter(([c]) => c === "2402").length, TM_QK.levels[2].rounds! - 2);
  assert.ok(all.some(([c, b]) => c === "DoubleChallenge_InformDrop" && (b as { count?: number }).count === TM_QK.levels[2].lose));
  s.o.items!["2"]["1038"] = 59;
  assert.deepEqual(await s.last("SynthesizeExtension.57_8", { id: 474, num: 1 }), { res: 5 });
  s.o.items!["2"]["1038"] = 60;
  assert.deepEqual(await s.last("SynthesizeExtension.57_8", { id: 474, num: 1 }), { res: 1 });
  assert.equal(s.o.items!["5"]["1892"], 1);
  assert.equal(s.o.items!["2"]["1038"], undefined);
  assert.deepEqual(await s.last("SynthesizeExtension.57_8", { id: 475, num: 1 }), { res: 5 }, "炽天's still its own");
});
