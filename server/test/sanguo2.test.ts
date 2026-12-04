import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { installSanguo2, SANGUO2, type Sanguo2Owner } from "../src/game/sfs2013/sanguo2.ts";
import { makePet, speciesOf, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
};

function harness() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers } as unknown as World;
  const o: Sanguo2Owner & { id: number; name: string } = { id: 1, name: "小奥拉", xingbi: 300, items: {} };
  o.pets = [makePet(tables, 7, 100, "d", 1)];
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => "2013-10-25", rng: () => 0.5, now: () => 0 });
  installSanguo2(world, { load: async () => o, save: async () => {}, tables: async () => tables, today: () => "2013-10-25", rng: () => 0.3 });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, session: { id: 1 }, player: { name: o.name, room: { name: "fightkingwar6" } }, reply: (b: Record<string, unknown>, c = key.split(".")[1]) => out.push([c, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const get = (out: Msg[], cmd: string) => out.find(([c]) => c === cmd)?.[1] as Record<string, any> | undefined;
  return { o, call, get };
}

test("卧龙诸葛: the 亚比, the eggs and the skills are in the tables", () => {
  for (const r of [SANGUO2.zhuge.race, SANGUO2.mist.race, ...SANGUO2.eggs]) assert.ok(speciesOf(tables, r), `亚比 ${r}`);
  for (const s of [...SANGUO2.zhuge.skills, ...SANGUO2.mist.skills]) assert.ok(tables.pm.skills[String(s)], `skill ${s}`);
});

test("卧龙诸葛: 幻化 (free, then 2 星币), 闯八阵 for a 群英令—幻, three for 诸葛亮's egg, 迷雾龙's for 蓝宝石 or 星币", async () => {
  const h = harness();
  assert.deepEqual(h.get(await h.call("HolidayExtension.Sanguo2_1"), "Sanguo2_1"), { s: 0, t: 5, f: -1 });
  const refused = await h.call("PetExtension.54_22", { type: 99, handler: "Sanguo1025" });
  assert.match(String(h.get(refused, "2303")?.msg), /幻化/);
  // rng 0.3: 坎 (2), 水系.
  assert.deepEqual(h.get(await h.call("HolidayExtension.Sanguo2_2"), "Sanguo2_2"), { res: 1, money: false, f: 2 });
  assert.deepEqual(h.get(await h.call("HolidayExtension.Sanguo2_2"), "Sanguo2_2"), { res: 1, money: true, f: 2 });
  assert.equal(h.o.xingbi, 298);
  const start = await h.call("PetExtension.54_22", { type: 99, handler: "Sanguo1025" });
  assert.ok(JSON.stringify(start).includes("12258"), "卧龙觉醒");
  assert.equal(h.o.sanguo2?.f, -1);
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
  assert.ok(JSON.stringify(all).includes("迷雾龙出战了"), "迷雾龙 after 诸葛亮");
  assert.equal(h.o.items!["2"]["894"], 1);
  assert.equal(h.get(await h.call("HolidayExtension.Sanguo2_1"), "Sanguo2_1")!.t, 4);
  // Three 群英令—幻: 诸葛亮's egg; 迷雾龙's is for 蓝宝石.
  h.o.items!["2"]["894"] = 6;
  assert.equal(h.get(await h.call("HolidayExtension.Sanguo2_3", { id: 0 }), "Sanguo2_3")!.res, 1);
  assert.equal(h.o.items!["5"]["974"], 1);
  assert.equal(h.get(await h.call("HolidayExtension.Sanguo2_3", { id: 0 }), "Sanguo2_3")!.res, 0, "once");
  assert.equal(h.get(await h.call("HolidayExtension.Sanguo2_3", { id: 1 }), "Sanguo2_3")!.res, 0, "蓝宝石专属");
  h.o.vip = true;
  assert.equal(h.get(await h.call("HolidayExtension.Sanguo2_3", { id: 1 }), "Sanguo2_3")!.res, 1);
  assert.equal(h.o.items!["2"]["894"], undefined);
  // 星币力量: 150 for 迷雾龙.
  assert.equal(h.get(await h.call("HolidayExtension.Sanguo2_4", { id: 1 }), "Sanguo2_4")!.res, 1);
  assert.equal(h.o.xingbi, 148);
  assert.equal(h.o.items!["5"]["1782"], 2);
  assert.equal(h.get(await h.call("HolidayExtension.Sanguo2_4", { id: 0 }), "Sanguo2_4")!.res, 1);
  assert.equal(h.get(await h.call("HolidayExtension.Sanguo2_4", { id: 0 }), "Sanguo2_4")!.res, 0, "once");
  assert.equal(h.get(await h.call("HolidayExtension.Sanguo2_1"), "Sanguo2_1")!.s, 0b1111);
});
