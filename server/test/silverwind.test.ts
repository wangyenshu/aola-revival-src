import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { makePet, statsOf, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";
import { SILVER, installSilverWind, powerFor, silverOf, strengthOf, type SilverOwner } from "../src/game/sfs2013/silverwind.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

function setup() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers, online: () => undefined, player: () => undefined } as unknown as World;
  const o: SilverOwner = { id: 10001, name: "小奥拉", xingbi: 300, items: {}, nextPetId: 5 } as SilverOwner;
  const lead = makePet(tables, 6, 100, "d", 1, "坦率");
  lead.iv = [62, 62, 62, 62, 62, 62];
  lead.hp = statsOf(lead, tables)[0];
  o.pets = [lead];
  const clock = { day: "2014-02-27" };
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => clock.day, rng: () => 0.5, now: () => 1_000_000 });
  installSilverWind(world, { load: async () => o, save: async () => {}, today: () => clock.day });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, player: { name: o.name, room: { name: "aolatree" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const last = async (k: string, params: Record<string, unknown> = {}) => (await call(`HolidayExtension.silverwind0228-${k}`, params)).at(-1)![1] as Record<string, any>;
  const get = (out: Msg[], cmd: string) => out.find(([c]) => c === cmd)?.[1] as Record<string, any> | undefined;
  return { o, clock, call, last, get };
}

test("银风: 银风之力 by the rounds of the 收集 fights, five a day; the 银风力量 at 20, 40, 70", async () => {
  const s = setup();
  assert.deepEqual(await s.last("0"), { fl: 0, lv: 0 });
  assert.deepEqual(await s.last("1"), { c: 5, lv: 0 });
  assert.deepEqual([1, 5, 6, 12, 13, 19, 20].map(powerFor), [18, 18, 14, 14, 10, 10, 6]);
  assert.equal(strengthOf(19), undefined);
  assert.equal(strengthOf(40)?.length, 2);
  assert.equal(strengthOf(70)?.[0].hp, 300);
  // A 收集 fight against 银风 (Lv50), won at once: 18.
  const begin = await s.call("PetExtension.54_22", { type: 99, handler: "SilverWindChallenge0" });
  assert.equal(s.get(begin, "54_22")?.res, true);
  let end: Record<string, any> | undefined;
  for (let n = 0; n < 30 && !end; n++) {
    const me = s.o.pets![0];
    const sk = [...me.skills].sort((a, b) => (tables.pm.skills[String(b.id)]?.p ?? 0) - (tables.pm.skills[String(a.id)]?.p ?? 0))[0];
    end = s.get(await s.call("PocketMonsterExtension.1401", { skillId: sk.id }), "2403");
  }
  assert.equal(end?.isWin, true);
  const lv = silverOf(s.o).lv;
  assert.equal(lv, 18, "won in the first rounds: 18");
  assert.equal((await s.last("1")).c, 4);
  silverOf(s.o).used = 5;
  const no = await s.call("PetExtension.54_22", { type: 99, handler: "SilverWindChallenge0" });
  assert.notEqual(s.get(no, "54_22")?.res, true, "five a day");
  s.clock.day = "2014-02-28";
  assert.equal((await s.last("1")).c, 5);
  silverOf(s.o).lv = 70;
  const full = await s.call("PetExtension.54_22", { type: 99, handler: "SilverWindChallenge0" });
  assert.notEqual(s.get(full, "54_22")?.res, true, "full");
});

test("银风: 夜羽银风 with the 银风力量 on the bag's 亚比; its egg won or bought for 208 星币, once", async () => {
  const s = setup();
  silverOf(s.o).lv = 70;
  const me = s.o.pets![0];
  const hp = me.hp;
  const begin = await s.call("PetExtension.54_22", { type: 99, handler: "SilverWindChallenge1" });
  assert.equal(s.get(begin, "54_22")?.res, true);
  assert.equal(me.hp, hp + 300, "体力+300");
  assert.ok(begin.some(([c, b]) => c === "2421" && (b as { hpInc: number }).hpInc === 300), "told as it comes out");
  // The 星币战胜 instead.
  const s2 = setup();
  assert.deepEqual(await s2.last("2"), { br: 1, bn: [{ type: 102, id: SILVER.egg, num: 1 }] });
  assert.equal(s2.o.xingbi, 300 - SILVER.price);
  assert.equal(s2.o.items!["5"][String(SILVER.egg)], 1);
  assert.deepEqual(await s2.last("0"), { fl: 1, lv: 0 });
  assert.equal((await s2.last("2")).br, 0, "once");
  const again = await s2.call("PetExtension.54_22", { type: 99, handler: "SilverWindChallenge1" });
  assert.notEqual(s2.get(again, "54_22")?.res, true);
  const s3 = setup();
  s3.o.xingbi = 100;
  assert.equal((await s3.last("2")).br, 101);
});
