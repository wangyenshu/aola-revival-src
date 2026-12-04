import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { makePet, statsOf, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";
import { TYLF, installTianYuLingFeng, tylfOf, type TYLFOwner } from "../src/game/sfs2013/tianyulingfeng.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

function setup() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers, online: () => undefined, player: () => undefined } as unknown as World;
  const o: TYLFOwner = { id: 10001, name: "小奥拉", xingbi: 400, items: {}, nextPetId: 5 } as TYLFOwner;
  const lead = makePet(tables, 6, 100, "d", 1, "坦率");
  lead.iv = [62, 62, 62, 62, 62, 62];
  lead.level = 100;
  lead.hp = statsOf(lead, tables)[0];
  o.pets = [lead];
  const clock = { day: "2014-02-21" };
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => clock.day, rng: () => 0.5, now: () => 1_000_000 });
  installTianYuLingFeng(world, { load: async () => o, save: async () => {}, today: () => clock.day });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, player: { name: o.name, room: { name: "aolatree" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const last = async (k: string, params: Record<string, unknown> = {}) => (await call(`HolidayExtension.Act140221TianYuLingFengChallenge_${k}`, params)).at(-1)![1] as Record<string, any>;
  const get = (out: Msg[], cmd: string) => out.find(([c]) => c === cmd)?.[1] as Record<string, any> | undefined;
  const get2 = get;
  const fight = async (params: Record<string, unknown>) => {
    const begin = await call("PetExtension.54_22", { type: 99, handler: "Fight140221TianYuLingFeng", ...params });
    if (get2(begin, "54_22")?.res !== true) return undefined;
    let end: Record<string, any> | undefined;
    for (let n = 0; n < 40 && !end; n++) {
      const me = o.pets![0];
      me.hp = 99999;
      const sk = [...me.skills].sort((a, b) => (tables.pm.skills[String(b.id)]?.p ?? 0) - (tables.pm.skills[String(a.id)]?.p ?? 0))[0];
      end = get2(await call("PocketMonsterExtension.1401", { skillId: sk.id }), "2403");
    }
    return end;
  };
  return { o, clock, call, last, get, fight };
}


test("天羽凌风: three 凌风 in one 挑战, then 圣羽凌风, then 凌风·翼龙态 (5 tries a day) for the egg", async () => {
  const s = setup();
  assert.deepEqual(await s.last("1"), { st: "1,0,0", lc: 5, g: false });
  assert.equal((await s.fight({ t: 1 })), undefined, "not open");
  assert.equal((await s.fight({ t: 0, i: 1 })), undefined, "the chain starts with the first");
  for (const i of [0, 1, 2]) assert.equal((await s.fight({ t: 0, i, ns: 0 }))?.isWin, true, `凌风 ${i + 1}`);
  assert.equal((await s.last("1")).st, "2,1,0");
  assert.equal((await s.fight({ t: 1 }))?.isWin, true);
  assert.equal((await s.last("1")).st, "2,2,1");
  // 凌风·翼龙态: a try a fight.
  tylfOf(s.o).used = 4;
  assert.equal((await s.fight({ t: 2 }))?.isWin, true);
  assert.deepEqual(await s.last("1"), { st: "2,2,2", lc: 0, g: false });
  assert.equal(s.o.items!["5"][String(TYLF.egg)], 1, "the egg");
  // 领取第二只凌风, once.
  assert.deepEqual(await s.last("3"), { bn: [{ type: 102, id: TYLF.egg, num: 1 }] });
  assert.deepEqual(await s.last("3"), { bn: [] });
});

test("天羽凌风: 星币通关 by the open 挑战 (56, 128, 168)", async () => {
  const s = setup();
  assert.deepEqual(await s.last("2", { t: 1 }), { res: 0 }, "not open");
  assert.deepEqual(await s.last("2", { t: 0 }), { res: 1 });
  assert.equal(s.o.xingbi, 400 - 56);
  assert.deepEqual(await s.last("2", { t: 1 }), { res: 1 });
  assert.deepEqual(await s.last("2", { t: 2 }), { res: 1 });
  assert.equal(s.o.xingbi, 400 - 56 - 128 - 168);
  assert.equal((await s.last("1")).st, "2,2,2");
  assert.equal(s.o.items!["5"][String(TYLF.egg)], 1);
  assert.deepEqual(await s.last("2", { t: 2 }), { res: 0 }, "passed");
});
