import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { installSanguo1, SANGUO1, type Sanguo1Owner } from "../src/game/sfs2013/sanguo1.ts";
import { makePet, speciesOf, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
};

/** A seeded LCG: 赤兔马's 风魂 raises its 闪避, which a fixed draw would never get past. */
function lcg(seed: number) {
  let x = seed;
  return () => ((x = (x * 1103515245 + 12345) % 2147483648) / 2147483648);
}

function harness() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers } as unknown as World;
  const o: Sanguo1Owner & { id: number; name: string } = { id: 1, name: "小奥拉", xingbi: 300, items: {} };
  o.pets = [makePet(tables, 7, 100, "d", 1)];
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => "2013-10-18", rng: lcg(7), now: () => 0 });
  installSanguo1(world, { load: async () => o, save: async () => {} });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, session: { id: 1 }, player: { name: o.name, room: { name: "fightkingwar6" } }, reply: (b: Record<string, unknown>, c = key.split(".")[1]) => out.push([c, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const get = (out: Msg[], cmd: string) => out.find(([c]) => c === cmd)?.[1] as Record<string, any> | undefined;
  return { o, call, get };
}

test("吕布赤兔马: the 亚比, the eggs and the battle rows' skills are in the tables", () => {
  for (const r of [SANGUO1.lvbu.race, SANGUO1.horse.race, ...SANGUO1.eggs]) assert.ok(speciesOf(tables, r), `亚比 ${r}`);
  for (const s of [...SANGUO1.lvbu.skills, ...SANGUO1.horse.skills]) assert.ok(tables.pm.skills[String(s)], `skill ${s}`);
});

test("吕布赤兔马: alone, 吕布 then 赤兔马 for a 群英令—战; five for 吕布's egg, 赤兔马's for 蓝宝石, or 星币力量", async () => {
  const h = harness();
  assert.deepEqual(h.get(await h.call("HolidayExtension.Sanguo_1"), "Sanguo_1"), { status: 0 });
  const start = await h.call("PetExtension.54_22", { type: 99, handler: "Sanguo1018" });
  assert.ok(JSON.stringify(start).includes("14303"), "方天画戟");
  let end: Record<string, any> | undefined;
  const all: Msg[] = [];
  for (let n = 0; n < 400 && !end; n++) {
    const pet = h.o.pets![0];
    pet.hp = 99999;
    for (const s of pet.skills) s.pp = s.max;
    const sk = pet.skills.slice().sort((a, b) => (tables.pm.skills[String(b.id)]?.p ?? 0) - (tables.pm.skills[String(a.id)]?.p ?? 0))[0];
    const out = await h.call("PocketMonsterExtension.1401", { skillId: sk.id });
    all.push(...out);
    end = h.get(out, "2403");
  }
  assert.equal(end?.isWin, true);
  assert.ok(JSON.stringify(all).includes("赤兔马出战了"), "赤兔马 after 吕布");
  assert.equal(h.o.items!["2"]["878"], 1);
  h.o.items!["2"]["878"] = 10;
  assert.equal(h.get(await h.call("HolidayExtension.Sanguo_2", { id: 0 }), "Sanguo_2")!.res, 1);
  assert.equal(h.o.items!["5"]["1106"], 1);
  assert.equal(h.get(await h.call("HolidayExtension.Sanguo_2", { id: 0 }), "Sanguo_2")!.res, 0, "once");
  assert.equal(h.get(await h.call("HolidayExtension.Sanguo_2", { id: 1 }), "Sanguo_2")!.res, 0, "蓝宝骑士 only");
  h.o.vip = true;
  assert.equal(h.get(await h.call("HolidayExtension.Sanguo_2", { id: 1 }), "Sanguo_2")!.res, 1);
  assert.equal(h.o.items!["5"]["837"], 1);
  assert.equal(h.o.items!["2"]["878"], undefined);
  // 星币力量: 120 for 吕布, 150 for 赤兔马.
  assert.equal(h.get(await h.call("HolidayExtension.Sanguo_3", { id: 0 }), "Sanguo_3")!.res, 1);
  assert.equal(h.o.xingbi, 180);
  assert.equal(h.get(await h.call("HolidayExtension.Sanguo_3", { id: 1 }), "Sanguo_3")!.res, 1);
  assert.equal(h.o.xingbi, 30);
  assert.equal(h.get(await h.call("HolidayExtension.Sanguo_3", { id: 1 }), "Sanguo_3")!.res, 0, "once");
  assert.equal(h.get(await h.call("HolidayExtension.Sanguo_1"), "Sanguo_1")!.status, 0b1111);
  h.o.sanguo1 = 0b0111;
  assert.equal(h.get(await h.call("HolidayExtension.Sanguo_3", { id: 1 }), "Sanguo_3")!.res, 101, "星币不足");
});
