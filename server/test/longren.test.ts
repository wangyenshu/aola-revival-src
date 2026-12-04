import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { installLongRen, LONGREN, type LongRenOwner } from "../src/game/sfs2013/longren.ts";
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
  const o: LongRenOwner & { id: number; name: string } = { id: 1, name: "小奥拉", xingbi: 1000, items: {} };
  o.pets = [makePet(tables, 7, 100, "d", 1)];
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => "2013-12-20", rng: () => 0.5, now: () => 0 });
  installLongRen(world, { load: async () => o, save: async () => {}, tables: async () => tables, today: () => "2013-12-20" });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, session: { id: 1 }, player: { name: o.name, room: { name: "alliance" } }, reply: (b: Record<string, unknown>, c = key.split(".")[1]) => out.push([c, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const get = (out: Msg[], cmd: string) => out.find(([c]) => c === cmd)?.[1] as Record<string, any> | undefined;
  return { o, call, get };
}

test("龙刃: the 亚比 and its battle row's skills are in the tables", () => {
  for (const r of [LONGREN.race, ...LONGREN.dragons, ...LONGREN.blades]) assert.ok(speciesOf(tables, r), `亚比 ${r}`);
  for (const s of LONGREN.skills) assert.ok(tables.pm.skills[String(s)], `skill ${s}`);
});

test("龙刃: 融合晶元 by the game and for 星币, 帝刃礼包, the 封印, 星币战胜, then 神兵合体", async () => {
  const h = harness();
  const panel = async () => h.get(await h.call("HolidayExtension.131220FUSE_p"), "131220FUSE_p")!;
  assert.deepEqual(await panel(), { l: 5, lc: 5, s: 0, p1: false, p2: false, n: 0, f: 0 });
  // The 交互 game: counted from its beginning, 30 at most; an end without a beginning, nothing.
  await h.call("HolidayExtension.131220FUSE_s", { n: 20 });
  await h.call("HolidayExtension.131220FUSE_e");
  await h.call("HolidayExtension.131220FUSE_s", { n: 99 });
  assert.equal((await panel()).n, 30);
  assert.equal((await panel()).l, 4);
  // 25 bought: 3 tens' price; 帝刃礼包: its egg and 20 more.
  assert.equal(h.get(await h.call("HolidayExtension.131220FUSE_bs", { n: 25 }), "131220FUSE_bs")!.r, 1);
  assert.equal(h.o.xingbi, 1000 - 6);
  assert.deepEqual(h.get(await h.call("HolidayExtension.131220FUSE_bp"), "131220FUSE_bp"), { r: 1, bn: [{ type: 5, id: 1679, num: 1 }] });
  assert.equal(h.o.items!["5"]["1679"], 1);
  assert.equal((await panel()).n, 75);
  // A 封印 for 星币; its battle then refused; another 封印's battle, a try.
  assert.equal(h.get(await h.call("HolidayExtension.131220FUSE_bsl", { i: 0 }), "131220FUSE_bsl")!.r, 1);
  assert.match(String(h.get(await h.call("PetExtension.54_22", { type: 99, handler: "131220FUSE_f", i: 0 }), "2303")?.msg), /已经封印/);
  const start = await h.call("PetExtension.54_22", { type: 99, handler: "131220FUSE_f", i: 1 });
  assert.ok(JSON.stringify(start).includes("22034"), "帝王翔龙刃");
  await h.call("PocketMonsterExtension.1404", {});
  assert.deepEqual([(await panel()).lc, (await panel()).f], [4, 1]);
  // 龙刃 for 20 星币 beside the tries.
  assert.equal(h.get(await h.call("HolidayExtension.131220FUSE_bc", { i: 3 }), "131220FUSE_bc")!.r, 1);
  await h.call("PetExtension.54_22", { type: 99, handler: "131220FUSE_f", i: 3 });
  await h.call("PocketMonsterExtension.1404", {});
  assert.equal((await panel()).lc, 4);
  // 合体 refused before 龙刃 is beaten; 星币战胜 (300).
  const blade = makePet(tables, 1680, 50, "d", 2);
  const dragon = makePet(tables, 290, 60, "d", 3);
  dragon.cards = [24, 0, 0];
  h.o.pets!.push(blade, dragon);
  assert.equal(h.get(await h.call("HolidayExtension.131220FUSE_f", { p1: 2, p2: 3 }), "131220FUSE_f")!.r, 0);
  assert.equal(h.get(await h.call("HolidayExtension.131220FUSE_bw"), "131220FUSE_bw")!.r, 1);
  const p = await panel();
  assert.deepEqual([p.s, p.p1, p.p2], [1, true, true]);
  // 神兵合体: 帝刃 gone, 七星神龙 into 龙刃 at Lv1 (its 性格 kept), its card back into the bag.
  const nature = dragon.character;
  assert.equal(h.get(await h.call("HolidayExtension.131220FUSE_f", { p1: 3, p2: 2 }), "131220FUSE_f")!.r, 0, "the 帝刃 first");
  assert.equal(h.get(await h.call("HolidayExtension.131220FUSE_f", { p1: 2, p2: 3 }), "131220FUSE_f")!.r, 1);
  assert.deepEqual([dragon.race, dragon.level, dragon.character], [LONGREN.race, 1, nature]);
  assert.ok(!h.o.pets!.includes(blade));
  assert.equal(h.o.items!["8"]["24"], 1);
  assert.equal((await panel()).s, 2);
});
