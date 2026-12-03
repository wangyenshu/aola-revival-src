import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { makePet, statsOf, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";
import { YANYANG, bless, installYanYang, type YanYangOwner } from "../src/game/sfs2013/yanyang.ts";
import type { Battle } from "../src/game/sfs2013/battle.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

function setup() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers, online: () => undefined, player: () => undefined } as unknown as World;
  const o: YanYangOwner = { id: 10001, name: "小奥拉", xingbi: 1000, items: {} } as YanYangOwner;
  // A water lead (古渊露龙) against the fire of 炎·阳 and 炎王.
  const p = makePet(tables, 502, 100, "d", 1, "坦率");
  p.iv = [31, 31, 31, 31, 31, 31];
  p.hp = statsOf(p, tables)[0];
  o.pets = [p];
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => "2013-09-30", rng: () => 0.5, now: () => 1_000_000 });
  installYanYang(world, { load: async () => o, save: async () => {} });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, player: { name: o.name, room: { name: "leiming1" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const last = async (cmd: string, params: Record<string, unknown> = {}) => (await call(`HolidayExtension.${cmd}`, params)).at(-1)![1] as Record<string, any>;
  const fight = async () => {
    const begin = await call("PetExtension.54_22", { type: 99, handler: "130927FS_f", index: -1 });
    if (!begin.find(([c]) => c === "54_22")![1].res) return { ok: false, level: 0, mine: undefined as any, win: false };
    const views = begin.find(([c, b]) => c === "2303" && (b as { pmmList?: unknown }).pmmList)?.[1].pmmList as any[];
    const all: Msg[] = [];
    for (let i = 0; i < 400 && !all.some(([c]) => c === "2403"); i++) {
      const sk = o.pets![0].skills.filter((k) => k.pp > 0).sort((a, b) => (tables.pm.skills[String(b.id)]?.p ?? 0) - (tables.pm.skills[String(a.id)]?.p ?? 0))[0];
      all.push(...(await call("PocketMonsterExtension.1401", { skillId: sk.id })));
      for (const q of o.pets!) {
        q.hp = 99999;
        for (const k of q.skills) k.pp = k.max;
      }
    }
    return { ok: true, level: views[1].battleView.pmList[0].pmSView.lv as number, mine: views[0].battleView.pmList[0], win: all.find(([c]) => c === "2403")?.[1].isWin === true };
  };
  return { o, call, last, fight };
}

test("炎·阳: 炎·阳, 炎王 and 炎龙之身 in turn (80, 100, 120), each once; the third brings its egg", async () => {
  const s = setup();
  assert.deepEqual(await s.last("130927FS_1"), { prog: 0, buff: 0, bn: [] });
  for (let i = 0; i < 3; i++) {
    const f = await s.fight();
    assert.equal(f.level, YANYANG.foes[i].level);
    assert.equal(f.win, true);
    assert.equal((await s.last("130927FS_1")).prog, i + 1);
  }
  assert.equal(s.o.items!["5"][String(YANYANG.egg)], 1);
  assert.equal((await s.fight()).ok, false, "all three beaten");
});

test("炎·阳: each beaten for 星币 in its turn (68, 108, 168); 炎之能量 for 星币 and the 祝福 for it", async () => {
  const s = setup();
  assert.equal((await s.last("130927FS_3", { index: 1 })).res, 0, "not its turn");
  const out = await s.call("HolidayExtension.130927FS_3", { index: 0 });
  assert.equal(out.at(-1)![1].res, 1);
  assert.ok(out.some(([c, b]) => c === "onXingBiUpdate" && (b as { xingbi: number }).xingbi === 1000 - 68));
  assert.equal((await s.last("130927FS_2", { index: 2 })).suc, false, "no 炎之能量");
  assert.equal((await s.last("130927FS_4", { num: 26 })).res, 1);
  assert.equal(s.o.items!["2"][String(YANYANG.energy)], 26);
  assert.equal((await s.last("130927FS_2", { index: 0 })).suc, true);
  assert.equal((await s.last("130927FS_2", { index: 0 })).suc, false, "had");
  assert.equal((await s.last("130927FS_2", { index: 1 })).suc, true);
  assert.equal((await s.last("130927FS_2", { index: 2 })).suc, true);
  assert.equal(s.o.items!["2"][String(YANYANG.energy)], undefined);
  assert.deepEqual(await s.last("130927FS_1"), { prog: 1, buff: 7, bn: [] });
  const f = await s.fight();
  assert.equal(f.level, YANYANG.foes[1].level);
  assert.equal(f.win, true);
  assert.equal((await s.last("130927FS_3", { index: 2 })).res, 1);
  assert.equal(s.o.items!["5"][String(YANYANG.egg)], 1);
});

test("炎·阳: the 祝福 on the player's 亚比 (双攻 +1, 双防 +1, 体力值 +300)", () => {
  const pet = { hp: 100 };
  const b = { mine: { stages: { atk: 0, def: 0, satk: 0, sdef: 0, spd: 0 }, stats: [400, 1, 1, 1, 1, 1], pet } } as unknown as Battle;
  bless(1, b);
  assert.deepEqual(b.mine.stages, { atk: 1, def: 0, satk: 1, sdef: 0, spd: 0 });
  bless(6, b);
  assert.deepEqual(b.mine.stages, { atk: 1, def: 1, satk: 1, sdef: 1, spd: 0 });
  assert.equal(b.mine.stats[0], 400 + YANYANG.hp);
  assert.equal(pet.hp, 100 + YANYANG.hp);
});
