import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { AOTIAN, installAotian, type AotianOwner } from "../src/game/sfs2013/aotian.ts";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { makePet, statsOf, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

function setup() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers, online: () => undefined, player: () => undefined } as unknown as World;
  const o: AotianOwner = { id: 10001, name: "小奥拉", xingbi: 1000, items: {} } as AotianOwner;
  const p = makePet(tables, 6, 100, "d", 1, "坦率");
  p.iv = [31, 31, 31, 31, 31, 31];
  p.hp = statsOf(p, tables)[0];
  o.pets = [p];
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => "2013-08-30", rng: () => 0.5, now: () => 1_000_000 });
  installAotian(world, { load: async () => o, save: async () => {} });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, player: { name: o.name, room: { name: "godice4" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const last = async (cmd: string, params: Record<string, unknown> = {}) => (await call(`HolidayExtension.${cmd}`, params)).at(-1)![1] as Record<string, any>;
  /** A battle by its handler, fought to its end. */
  const fight = async (handler: string) => {
    const begin = await call("PetExtension.54_22", { type: 99, handler });
    if (!begin.find(([c]) => c === "54_22")![1].res) return { ok: false, foe: 0, level: 0, end: undefined as Record<string, any> | undefined };
    const foe = (begin.find(([c, b]) => c === "2303" && (b as { pmmList?: unknown }).pmmList)?.[1].pmmList as any[])[1].battleView.pmList[0];
    const all: Msg[] = [];
    for (let i = 0; i < 400 && !all.some(([c]) => c === "2403"); i++) {
      const sk = o.pets![0].skills.filter((k) => k.pp > 0).sort((a, b) => (tables.pm.skills[String(b.id)]?.p ?? 0) - (tables.pm.skills[String(a.id)]?.p ?? 0))[0];
      all.push(...(await call("PocketMonsterExtension.1401", { skillId: sk.id })));
      for (const q of o.pets!) {
        q.hp = 99999;
        for (const k of q.skills) k.pp = k.max;
      }
    }
    return { ok: true, foe: foe.pmSView.raceId ?? foe.raceId, level: foe.pmSView.lv as number, end: all.find(([c]) => c === "2403")?.[1] as Record<string, any> | undefined };
  };
  /** A lead of a type that beats the foe (金刚虎王 for 霸羽灵者, 终结兔 for 奥天, 万王圣麒麟 for 帝刃). */
  const lead = (race: number) => {
    const q = makePet(tables, race, 100, "d", 1, "坦率");
    q.iv = [31, 31, 31, 31, 31, 31];
    q.hp = statsOf(q, tables)[0];
    o.pets = [q];
  };
  return { o, call, last, fight, lead };
}

test("奥天: 霸羽灵者 alone, 帝刃 and 圣盾 (a team's, or 120 星币), then 奥天 once for its egg", async () => {
  const s = setup();
  assert.deepEqual(await s.last("130830AT_panel"), { i: 0 });
  assert.equal((await s.fight("130830AT_at")).ok, false, "the two first");
  s.lead(1380);
  const f = await s.fight("130830AT_fuse");
  assert.equal(f.level, AOTIAN.fuse.level);
  assert.equal(f.end?.isWin, true);
  assert.deepEqual(await s.last("130830AT_panel"), { i: 2 });
  assert.equal((await s.fight("130830AT_fuse")).ok, false, "once");
  assert.equal((await s.last("130830AT_buy", { index: 2 })).r, -1, "你前面的还没通关");
  const bought = await s.call("HolidayExtension.130830AT_buy", { index: 0 });
  assert.equal(bought.at(-1)![1].r, 1);
  assert.ok(bought.some(([c, b]) => c === "onXingBiUpdate" && (b as { xingbi: number }).xingbi === 1000 - AOTIAN.prices[0]));
  assert.deepEqual(await s.last("130830AT_panel"), { i: 3 });
  s.lead(500);
  const at = await s.fight("130830AT_at");
  assert.equal(at.level, AOTIAN.aotian.level);
  assert.equal(at.end?.isWin, true);
  assert.deepEqual(at.end?.bn, [{ type: 5, id: AOTIAN.egg, num: 1 }]);
  assert.equal(s.o.items!["5"][String(AOTIAN.egg)], 1);
  assert.deepEqual(await s.last("130830AT_panel"), { i: 7 });
  assert.equal((await s.fight("130830AT_at")).ok, false, "once");
  assert.equal((await s.last("130830AT_buy", { index: 2 })).r, 0);
});

test("奥天: each for 星币 (120, 180, 250: its egg); too few 星币", async () => {
  const s = setup();
  assert.equal((await s.last("130830AT_buy", { index: 1 })).r, 1);
  assert.equal((await s.last("130830AT_buy", { index: 0 })).r, 1);
  s.o.xingbi = 200;
  assert.equal((await s.last("130830AT_buy", { index: 2 })).r, 101);
  s.o.xingbi = 250;
  assert.equal((await s.last("130830AT_buy", { index: 2 })).r, 1);
  assert.equal(s.o.xingbi, 0);
  assert.equal(s.o.items!["5"][String(AOTIAN.egg)], 1);
  assert.deepEqual(await s.last("130830AT_panel"), { i: 7 });
});

test("奥天: 帝刃 and 圣盾 a team's battle (alone, the first of them)", async () => {
  const s = setup();
  s.lead(2150);
  const f = await s.fight("130830AT_brother");
  assert.equal(f.ok, true);
  assert.equal(f.level, AOTIAN.brothers[0].level);
  assert.equal(f.end?.isWin, true);
  assert.deepEqual(await s.last("130830AT_panel"), { i: 1 });
});
