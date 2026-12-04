import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { installSpacetimeDragon, SPACETIME_DRAGON, type SpacetimeDragonOwner } from "../src/game/sfs2013/spacetimedragon.ts";
import { makePet, speciesOf, statsOf, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

function setup() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers, online: () => undefined, player: () => undefined } as unknown as World;
  const o: SpacetimeDragonOwner = { id: 10001, name: "小奥拉", xingbi: 300, items: {} } as SpacetimeDragonOwner;
  const p = makePet(tables, 501, 100, "d", 1, "坦率");
  p.iv = [31, 31, 31, 31, 31, 31];
  p.hp = statsOf(p, tables)[0];
  o.pets = [p];
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => "2014-06-28", rng: () => 0.5, now: () => 0 });
  installSpacetimeDragon(world, { load: async () => o, save: async () => {}, tables: async () => tables, today: () => "2014-06-28" });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, player: { name: o.name, room: { name: "deepsea3" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const last = async (cmd: string, params: Record<string, unknown> = {}) => (await call(`HolidayExtension.${cmd}`, params)).at(-1)![1] as Record<string, any>;
  const fight = async (i: number) => {
    for (const q of o.pets!) q.hp = statsOf(q, tables)[0];
    const begin = await call("PetExtension.54_22", { type: 99, handler: "140627STD_f", i });
    if (!begin.find(([c]) => c === "54_22")![1].res) return { ok: false, win: false, text: JSON.stringify(begin) };
    const all: Msg[] = [...begin];
    for (const q of o.pets!) q.hp = 99999;
    for (let n = 0; n < 400 && !all.some(([c]) => c === "2403"); n++) {
      const sk = o.pets![0].skills.filter((k) => k.pp > 0).sort((a, b) => (tables.pm.skills[String(b.id)]?.p ?? 0) - (tables.pm.skills[String(a.id)]?.p ?? 0))[0];
      all.push(...(await call("PocketMonsterExtension.1401", { skillId: sk.id })));
      for (const q of o.pets!) {
        q.hp = 99999;
        for (const k of q.skills) k.pp = k.max;
      }
    }
    return { ok: true, win: all.find(([c]) => c === "2403")?.[1].isWin === true, text: JSON.stringify(all) };
  };
  return { o, last, fight };
}

test("时空巨龙: its 亚比 and the 巨人 are in the tables", () => {
  for (const r of [SPACETIME_DRAGON.race, SPACETIME_DRAGON.egg, ...SPACETIME_DRAGON.seals.flatMap((s) => [s.race, ...s.partners.map((p) => p.race)])]) {
    assert.ok(speciesOf(tables, r), `亚比 ${r}`);
  }
});

test("时空巨龙: 狂战巨人 and 神盾巨人 bought, 数码巨人 with its 祝福, then 时空巨龙's egg", async () => {
  const s = setup();
  assert.deepEqual(await s.last("140627STD_panel"), { lt: 5, b: [false, false, false], p: 0 });
  assert.equal((await s.fight(1)).ok, false, "in turn");
  assert.equal((await s.last("140627STD_buypass", { i: 1 })).r, 0, "in turn");
  // 火之碎片 and 木之碎片 for 58 and 88 星币 (their battles are a team's: multiplayer.test.ts).
  assert.equal((await s.last("140627STD_buypass", { i: 0 })).r, 1);
  assert.equal((await s.last("140627STD_buypass", { i: 1 })).r, 1);
  assert.equal(s.o.xingbi, 300 - 58 - 88);
  // 数码巨人 had (its 大 form, in the 仓库): its 祝福.
  s.o.storage = [makePet(tables, 2137, 50, "d", 9)];
  assert.deepEqual((await s.last("140627STD_panel")).b, [false, false, true]);
  const three = await s.fight(2);
  assert.equal(three.win, true);
  assert.ok(three.text.includes("体力+100"), "巨人祝福");
  const four = await s.fight(3);
  assert.equal(four.win, true);
  assert.equal(s.o.items!["5"][String(SPACETIME_DRAGON.egg)], 1);
  assert.deepEqual(await s.last("140627STD_panel"), { lt: 4, b: [false, false, true], p: 4 });
  assert.equal((await s.fight(3)).ok, false, "done");
  assert.equal((await s.last("140627STD_buypass", { i: 3 })).r, 0, "done");
});

