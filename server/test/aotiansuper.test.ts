import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { SAT, installAotianSuper, type SatOwner } from "../src/game/sfs2013/aotiansuper.ts";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { makePet, statsOf, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;
// The player's 大师兔 strong enough to win at once.
const pm = tables.pm as { species: Record<string, { s: number[] }> };
pm.species["3"] = { ...pm.species["3"], s: [999, 999, 999, 999, 999, 999] };

function setup(rng = () => 0.3) {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers, online: () => undefined, player: () => undefined } as unknown as World;
  const o: SatOwner = { id: 10001, name: "小奥拉", xingbi: 2000, items: {}, nextPetId: 5 } as SatOwner;
  const lead = makePet(tables, 3, 100, "d", 1);
  lead.hp = statsOf(lead, tables)[0];
  o.pets = [lead];
  const clock = { day: "2014-06-20" };
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => clock.day, rng, now: () => 0 });
  installAotianSuper(world, { load: async () => o, save: async () => {}, today: () => clock.day, tables: async () => tables, rng });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, session: {}, player: { name: o.name, room: { name: "godice4" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const last = async (cmd: string, params: Record<string, unknown> = {}) => (await call(`HolidayExtension.140620SAT_${cmd}`, params)).at(-1)![1] as Record<string, any>;
  const get = (out: Msg[], cmd: string) => out.find(([c]) => c === cmd)?.[1] as Record<string, any> | undefined;
  const fight = async (i: number) => {
    const out = await call("PetExtension.54_22", { type: 99, handler: "140620SAT", i });
    const v = get(out, "2303")?.pmmList as any[] | undefined;
    return { res: get(out, "54_22")?.res, msg: get(out, "2303")?.msg, foe: v?.[1].battleView.pmList[0] };
  };
  const win = async () => {
    const all: Msg[] = [];
    for (let n = 0; n < 40 && !all.some(([c]) => c === "2403"); n++) {
      const sk = o.pets![0].skills.find((k) => (tables.pm.skills[String(k.id)]?.p ?? 0) > 0) ?? o.pets![0].skills[0];
      all.push(...(await call("PocketMonsterExtension.1401", { skillId: sk.id })));
    }
    return all;
  };
  const lose = async () => call("PocketMonsterExtension.1404");
  return { o, clock, call, last, get, fight, win, lose };
}

test("奥天超合体: the panel; 剑盾平衡 (帝刃 and 圣盾) won; 剑盾之力 from losses; 三位一体's 同步能量", async () => {
  const s = setup();
  assert.deepEqual(await s.last("main"), { i: 0, t: 5, hp: 0, pp1: 0, pp2: 0, son: 0, p1: 0, p2: 0, t1: 5, t2: 5 });
  const f = await s.fight(0);
  assert.deepEqual([f.res, f.foe.pmSView.r, f.foe.pmSView.lv], [true, 1680, 90]);
  const all = await s.win();
  assert.equal(s.get(all, "2403")?.isWin, true);
  assert.ok(all.some(([c]) => c === "2413"), "圣盾 after 帝刃");
  assert.deepEqual(s.get(all, "140620SAT_end"), { n: 0, x: 0, m: 0 });
  assert.deepEqual([(await s.last("main")).i, (await s.last("main")).t], [1, 4]);
  // 三位一体: 奥天, 帝刃, 圣盾; a loss, 30 against 50: a 同步能量.
  assert.equal((await s.fight(0)).foe.pmSView.r, 1716);
  assert.deepEqual(s.get(await s.lose(), "140620SAT_end"), { n: 1, x: 5, m: 1 });
  assert.equal((await s.last("main")).pp2, 1);
  // The rest for 星币: 5 × 40.
  assert.deepEqual(await s.last("buyP"), { r: 1 });
  assert.equal(s.o.xingbi, 2000 - 200);
  assert.deepEqual([(await s.last("main")).i, (await s.last("main")).pp2], [2, 6]);
  // 剑盾归一: 圣帝奥天.
  assert.equal((await s.fight(0)).foe.pmSView.r, SAT.final);
  await s.lose();
  assert.deepEqual(await s.last("buyP"), { r: 1 });
  assert.equal(s.o.xingbi, 2000 - 200 - 298);
  assert.match((await s.fight(0)).msg, /全部挑战/);
  assert.equal((await s.last("main")).t, 2, "three tries used today");
});

test("奥天超合体: 剑之力 and 盾之力 pass 剑盾平衡; the tries a day; 一键 568", async () => {
  const s = setup();
  await s.fight(0);
  assert.deepEqual(s.get(await s.lose(), "140620SAT_end"), { n: 1, x: 0, m: 0 });
  await s.fight(0);
  await s.lose();
  assert.deepEqual([(await s.last("main")).i, (await s.last("main")).pp1], [1, 2]);
  s.o.superAotian!.used = [5, 0, 0];
  assert.match((await s.fight(0)).msg, /次数已经用完/);
  s.clock.day = "2014-06-21";
  assert.equal((await s.last("main")).t, 5);
  assert.deepEqual(await s.last("one"), { r: 1 });
  assert.deepEqual([(await s.last("main")).i, s.o.xingbi], [3, 2000 - 568]);
  assert.deepEqual(await s.last("one"), { r: 0 });
});

test("奥天超合体's 支线: 帝刃 won gives 帝刃; 圣盾's 能量 from losses (3); once", async () => {
  const s = setup(() => 0.3);
  assert.equal((await s.fight(1)).foe.pmSView.r, 1680);
  await s.win();
  assert.ok(s.o.pets!.some((p) => p.race === 1680 && p.level === 1));
  assert.equal((await s.last("main")).son, 1);
  assert.match((await s.fight(1)).msg, /战胜过/);
  for (let k = 1; k <= 3; k++) {
    assert.equal((await s.fight(2)).foe.pmSView.r, 1645);
    assert.deepEqual(s.get(await s.lose(), "140620SAT_end"), { n: 1, x: 3 - k, m: k });
  }
  assert.ok(s.o.pets!.some((p) => p.race === 1645));
  assert.deepEqual([(await s.last("main")).son, (await s.last("main")).p2, (await s.last("main")).t2], [3, 3, 2]);
  assert.equal((await s.last("main")).hp, 0b110);
});

test("奥天超合体: 奥天, 帝刃 and 圣盾 into 圣帝奥天 (Lv1, 奥天's 性格); 圣帝巨刃 for 128 星币", async () => {
  const s = setup();
  const at = makePet(tables, 1716, 70, "d", 7, "勇敢");
  const dr = makePet(tables, 1679, 10, "d", 8);
  const sd = makePet(tables, 1645, 30, "d", 9);
  s.o.pets!.push(at, dr, sd);
  assert.equal((await s.last("main")).hp, 0b111);
  assert.deepEqual(await s.last("evo", { in: "7_8_9" }), { suc: 0 }, "the 挑战 first");
  s.o.superAotian!.i = 3;
  assert.deepEqual(await s.last("evo", { in: "8_7_9" }), { suc: 0 }, "each in its place");
  assert.deepEqual(await s.last("evo", { in: "7_8_9" }), { suc: 1 });
  assert.deepEqual([at.race, at.level, at.character], [SAT.final, 1, "勇敢"]);
  assert.deepEqual(s.o.pets!.map((p) => p.id), [1, 7]);
  assert.equal((await s.last("main")).i, 4);
  assert.deepEqual(await s.last("buyW"), { r: 1, bn: [{ type: 8, id: 498, num: 1 }] });
  assert.deepEqual([s.o.items!["8"]["498"], s.o.xingbi], [1, 2000 - 128]);
});
