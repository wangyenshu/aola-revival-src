import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { makePet, statsOf, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";
import { YONGYE, installYongYe, type YongYeOwner } from "../src/game/sfs2013/yongye.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

function setup() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers, online: () => undefined, player: () => undefined } as unknown as World;
  const o: YongYeOwner = { id: 10001, name: "小奥拉", xingbi: 1000, items: {} } as YongYeOwner;
  const p = makePet(tables, 6, 100, "d", 1, "坦率");
  p.iv = [31, 31, 31, 31, 31, 31];
  p.hp = statsOf(p, tables)[0];
  o.pets = [p];
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => "2013-02-21", rng: () => 0.5, now: () => 1_000_000 });
  installYongYe(world, { load: async () => o, save: async () => {} });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, player: { name: o.name, room: { name: "bailingstar3" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const last = async (cmd: string, params: Record<string, unknown> = {}) => (await call(`HolidayExtension.${cmd}`, params)).at(-1)![1] as Record<string, any>;
  return { o, call, last };
}

test("永夜三巨头: 5 of a 大将's 之石 for its egg, once; each egg for 120 星币, once", async () => {
  const s = setup();
  assert.deepEqual(await s.last("Challenge3Pet_1"), { arr: [0, 0, 0, 0, 0] });
  assert.equal((await s.last("Challenge3Pet_2", { id: 1 })).res, -2, "too few");
  s.o.yongye = { stones: [5, 6, 4] };
  assert.equal((await s.last("Challenge3Pet_2", { id: 1 })).res, 1);
  assert.equal(s.o.items!["5"]["972"], 1, "小红魔's egg");
  assert.equal((await s.last("Challenge3Pet_2", { id: 1 })).res, -1, "once");
  assert.equal((await s.last("Challenge3Pet_2", { id: 2 })).res, -2);
  assert.deepEqual(await s.last("Challenge3Pet_1"), { arr: [2, 5, 1, 4, 0] });
  assert.deepEqual(await s.last("Challenge3Pet_4"), { flag: 0 });
  const out = await s.call("HolidayExtension.Challenge3Pet_3", { id: 0 });
  assert.ok(out.some(([c, b]) => c === "onXingBiUpdate" && (b as { xingbi: number }).xingbi === 1000 - YONGYE.price));
  assert.equal(out.at(-1)![1].res, 1);
  assert.equal(s.o.items!["5"]["945"], 1, "紫小渊's egg");
  assert.equal((await s.last("Challenge3Pet_3", { id: 0 })).res, -1);
  assert.deepEqual(await s.last("Challenge3Pet_4"), { flag: 1 });
  s.o.xingbi = 100;
  assert.equal((await s.last("Challenge3Pet_3", { id: 2 })).res, 101);
});

test("永夜三巨头: the three 大将 a team's battle; a win brings a 之石 of each (alone: the first of them)", async () => {
  const s = setup();
  const begin = await s.call("PetExtension.54_22", { type: 99, handler: "yongye" });
  assert.equal(begin.find(([c]) => c === "54_22")![1].res, true);
  const foe = (begin.find(([c, b]) => c === "2303" && (b as { pmmList?: unknown }).pmmList)?.[1].pmmList as any[])[1].battleView.pmList[0];
  assert.equal(foe.pmSView.lv, YONGYE.foes[0].level);
  const all: Msg[] = [];
  for (let i = 0; i < 300 && !all.some(([c]) => c === "2403"); i++) {
    const sk = s.o.pets![0].skills.filter((k) => k.pp > 0).sort((a, b) => (tables.pm.skills[String(b.id)]?.p ?? 0) - (tables.pm.skills[String(a.id)]?.p ?? 0))[0];
    all.push(...(await s.call("PocketMonsterExtension.1401", { skillId: sk.id })));
    for (const p of s.o.pets!) {
      p.hp = 99999;
      for (const k of p.skills) k.pp = k.max;
    }
  }
  assert.equal(all.find(([c]) => c === "2403")?.[1].isWin, true);
  assert.deepEqual(await s.last("Challenge3Pet_1"), { arr: [0, 1, 1, 1, 1] });
});
