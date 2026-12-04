import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { FIGHTLION, SUPERLION, installLion, type LionOwner } from "../src/game/sfs2013/lion.ts";
import { makePet, statsOf, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

// The battles' own draws (炼狱狮王's skills, a critical hit) seeded: with some draws (about 1 in 75) its 炼狱裁决 knocked
// the lead out in the first round, and the 辛巴 left in the bag made it a choice of the next 亚比, not an end.
let draw = 20130426;
Math.random = () => ((draw = (draw * 1103515245 + 12345) % 2147483648) / 2147483648);

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

function setup() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers, online: () => undefined, player: () => undefined } as unknown as World;
  const o: LionOwner = { id: 10001, name: "小奥拉", xingbi: 1000, items: {} } as LionOwner;
  // A strong lead (吉拉's line, Lv100), kept whole between turns.
  const p = makePet(tables, 6, 100, "d", 1, "坦率");
  p.iv = [31, 31, 31, 31, 31, 31];
  p.hp = statsOf(p, tables)[0];
  o.pets = [p];
  let clock = 1_000_000;
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => "2013-04-18", rng: () => 0.5, now: () => clock });
  installLion(world, { load: async () => o, save: async () => {}, tables: async () => tables, now: () => clock });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, player: { name: o.name, room: { name: "aolatree" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const last = async (cmd: string, params: Record<string, unknown> = {}) => (await call(`HolidayExtension.${cmd}`, params)).at(-1)![1] as Record<string, any>;
  /** A battle by its handler, fought to its end; the foe's level and the end. */
  const fight = async (handler: string) => {
    const begin = await call("PetExtension.54_22", { type: 99, handler });
    const ok = begin.find(([c]) => c === "54_22")![1].res;
    if (!ok) return { ok, level: 0, win: false };
    const foe = (begin.find(([c, b]) => c === "2303" && (b as { pmmList?: unknown }).pmmList)?.[1].pmmList as any[])[1].battleView.pmList[0];
    const all: Msg[] = [];
    for (let i = 0; i < 300 && !all.some(([c]) => c === "2403"); i++) {
      const sk = o.pets![0].skills.filter((k) => k.pp > 0).sort((a, b) => (tables.pm.skills[String(b.id)]?.p ?? 0) - (tables.pm.skills[String(a.id)]?.p ?? 0))[0];
      all.push(...(await call("PocketMonsterExtension.1401", { skillId: sk.id })));
      for (const q of o.pets!) {
        q.hp = 99999;
        for (const k of q.skills) k.pp = k.max;
      }
    }
    return { ok, level: foe.pmSView.lv as number, win: all.find(([c]) => c === "2403")?.[1].isWin === true };
  };
  return { o, call, last, fight, tick: (ms: number) => (clock += ms) };
}

test("炼狱战狮: three 回忆 with five minutes' rest after each lower it 120 → 80; the rest bought by the minute; its egg won or bought, once", async () => {
  const s = setup();
  assert.deepEqual(await s.last("20130415lion_get"), { ps: 0, cd: 0, bg: false, fg: false, act: true });
  assert.equal((await s.last("20130415lion_finish", { suc: true })).suc, true);
  assert.deepEqual(await s.last("20130415lion_get"), { ps: 1, cd: 300, bg: false, fg: false, act: true });
  assert.equal((await s.last("20130415lion_finish", { suc: true })).suc, false, "resting");
  s.tick(60_000);
  assert.equal((await s.last("20130415lion_get")).cd, 240);
  const cleared = await s.call("HolidayExtension.20130415lion_clear", { wm: 9 });
  assert.deepEqual(cleared.at(-1)![1], { res: 1, rm: 4 }, "no more than the rest left");
  assert.ok(cleared.some(([c, b]) => c === "onXingBiUpdate" && (b as { xingbi: number }).xingbi === 996));
  assert.equal((await s.last("20130415lion_get")).cd, 0);
  assert.equal((await s.last("20130415lion_finish", { suc: false })).suc, false, "left: a rest, no 回忆");
  assert.equal((await s.last("20130415lion_get")).ps, 1);
  s.tick(300_000);
  await s.last("20130415lion_finish", { suc: true });
  s.tick(300_000);
  await s.last("20130415lion_finish", { suc: true });
  assert.equal((await s.last("20130415lion_get")).ps, 3);
  s.tick(300_000);
  assert.equal((await s.last("20130415lion_finish", { suc: true })).suc, false, "three at most");

  const f = await s.fight("20130315LionFight");
  assert.equal(f.level, FIGHTLION.levels[3]);
  assert.equal(f.win, true);
  assert.equal(s.o.items!["5"][String(FIGHTLION.egg)], 1);
  assert.equal((await s.last("20130415lion_get")).fg, true);
  assert.equal((await s.fight("20130315LionFight")).ok, false, "once");

  const buy = await s.call("HolidayExtension.20130415lion_buy");
  assert.equal(buy.at(-1)![1].res, 1);
  assert.ok(buy.some(([c, b]) => c === "onXingBiUpdate" && (b as { xingbi: number }).xingbi === 996 - FIGHTLION.eggPrice));
  assert.equal(s.o.items!["5"][String(FIGHTLION.egg)], 2);
  assert.equal((await s.last("20130415lion_buy")).res, 9);
});

test("炼狱狮王: 辛巴 put, 炼狱狮王 beaten (or 240 星币), then 辛巴 or 炼狱战狮 超进化 once, at level 1 with its 天赋", async () => {
  const s = setup();
  assert.deepEqual(await s.last("130426lion_panel"), { fight: 1, state: 0, chip: 0 });
  assert.equal((await s.fight("130426lion")).ok, false, "只有放入辛巴才能挑战");
  assert.deepEqual(await s.last("130426lion_put", { state: 1 }), { state: 0 }, "no 辛巴 in the bag");
  const simba = makePet(tables, 1537, 30, "d", 2, "坦率");
  simba.iv = [20, 21, 22, 23, 24, 25];
  simba.ev = [10, 0, 0, 0, 0, 0];
  s.o.pets!.push(simba);
  assert.deepEqual(await s.last("130426lion_put", { state: 1 }), { state: 1 });
  assert.equal((await s.last("130426lion_evo", { pId: 2 })).suc, false, "not won yet");
  const f = await s.fight("130426lion");
  assert.equal(f.level, SUPERLION.level);
  assert.equal(f.win, true);
  assert.equal((await s.last("130426lion_panel")).fight, 2);
  assert.equal((await s.last("130426lion_win")).res, 0, "won already");
  const evo = await s.call("HolidayExtension.130426lion_evo", { pId: 2 });
  assert.equal(evo.at(-1)![1].suc, true);
  assert.ok(evo.some(([c]) => c === "2201"));
  assert.equal(simba.race, SUPERLION.to);
  assert.equal(simba.level, 1);
  assert.deepEqual(simba.iv, [20, 21, 22, 23, 24, 25]);
  assert.deepEqual(simba.ev, [0, 0, 0, 0, 0, 0]);
  assert.equal((await s.last("130426lion_panel")).fight, 3);
  assert.equal((await s.last("130426lion_evo", { pId: 2 })).suc, false, "once");
});

test("炼狱狮王: the 超进化机会 for 240 星币", async () => {
  const s = setup();
  s.o.pets!.push(makePet(tables, 1538, 50, "d", 2, "坦率"));
  await s.last("130426lion_put", { state: 2 });
  const out = await s.call("HolidayExtension.130426lion_win");
  assert.equal(out.at(-1)![1].res, 1);
  assert.ok(out.some(([c, b]) => c === "onXingBiUpdate" && (b as { xingbi: number }).xingbi === 1000 - SUPERLION.price));
  assert.equal((await s.last("130426lion_evo", { pId: 2 })).suc, true);
  assert.equal(s.o.pets![1].race, SUPERLION.to);
});
