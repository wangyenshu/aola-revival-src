import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles } from "../src/game/sfs2013/battle.ts";
import { BW, geniusFrame, installBlackWing, type BlackWingOwner } from "../src/game/sfs2013/blackwing.ts";
import { makePet, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

function setup(rolls: number[] = []) {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers } as unknown as World;
  const o: BlackWingOwner = { id: 10001, name: "小奥拉", xingbi: 1000, items: {} } as BlackWingOwner;
  o.pets = [makePet(tables, 3, 100, "d", 1)];
  const clock = { day: "2013-11-22", now: 1_000_000 };
  const store = new Map<string, unknown>();
  let seq = 0;
  const rng = () => (seq < rolls.length ? rolls[seq++] : 0.5);
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => clock.day, rng: () => 0.5, now: () => clock.now });
  installBlackWing(world, {
    load: async () => o, save: async () => {}, tables: async () => tables, today: () => clock.day, now: () => clock.now, rng,
    get: async (k) => store.get(k) as never, update: async (k, f) => void store.set(k, f(store.get(k) as never)),
    givePet: async (w, race, level) => {
      w.pets!.push(makePet(tables, race, level, "d", 50 + w.pets!.length));
      return [];
    },
  });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: [string, Record<string, any>][] = [];
    const ctx = { params, player: { name: o.name, room: { name: "xielunyan" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const last = async (key: string, params: Record<string, unknown> = {}) => (await call(key, params)).at(-1)![1];
  return { o, clock, call, last, store };
}
const H = "HolidayExtension.";
/** A fight asked for: [cmd, {res}] of 54_22, then (refused) [cmd, {msg}] of 2303 in [1].msg. */
const fight = async (s: ReturnType<typeof setup>, handler: string, extra: Record<string, unknown> = {}) => {
  const out = await s.call("PetExtension.54_22", { type: 99, handler, ...extra });
  const res = out.find(([c]) => c === "54_22")![1].res;
  return ["54_22", { res, msg: out.find(([c]) => c === "2303")?.[1].msg }] as [string, Record<string, any>];
};

test("挑战瞳灵: 瞳术封印 bought and used, a try spent; 灵兽保卫战's 封印 and its wait", async () => {
  const s = setup([0.7]);
  assert.deepEqual(await s.last(H + "131108EDC_1"), { buy: false, win: false });
  assert.deepEqual(await s.last(H + "131108EDC_2"), { seals: [0, 0, 0], lt: BW.daily });
  assert.equal((await s.last(H + "131108EDC_5", { num: 60 })).res, 1);
  assert.equal(s.o.items!["2"]["905"], 60);
  assert.equal(s.o.xingbi, 940);
  assert.equal((await s.last(H + "131108EDC_3", { index: 0 })).state, 4, "the roll 0.7: 天怒 封印");
  assert.equal((await s.last(H + "131108EDC_3", { index: 1 })).state, 0, "one sealed already");
  assert.equal((await s.last(H + "131108EDC_3", { index: 2 })).state, 1);
  assert.equal(s.o.items!["2"]["905"], undefined, "all used");
  const start = await fight(s, "131108EDC_f");
  assert.equal(start![1].res, true);
  assert.deepEqual((await s.last(H + "131108EDC_2")).seals, [0, 0, 0], "for one fight");
  assert.equal((await s.last(H + "131108EDC_2")).lt, BW.daily - 1);
  assert.equal((await s.last(H + "131108EDC_4")).res, 1);
  assert.equal(s.o.items!["5"]["1802"], 1);
  assert.equal((await s.last(H + "131108EDC_4")).res, 0, "once");
  assert.deepEqual((await s.last(H + "131108EDC_6")).state, [0, 0, 0, 0, 0]);
  // 灵兽保卫战
  assert.deepEqual(await s.last(H + "131108EDG_1"), { cd: 0, lt: BW.game.daily });
  const g = await s.last(H + "131108EDG_2", { gain: [120, 0, 12] });
  assert.deepEqual(g.gain, [120, 0, 12]);
  assert.equal(s.o.items!["2"]["905"], 12);
  assert.equal((await s.last(H + "131108EDG_1")).cd, BW.game.waitMin * 60);
  const x = s.o.xingbi!;
  assert.equal((await s.last(H + "131108EDG_3")).res, 1);
  assert.equal(s.o.xingbi, x - BW.game.waitMin, "1 星币 a minute");
  assert.equal((await s.last(H + "131108EDG_1")).cd, 0);
});

test("天怒挑战: the draw spends a try; a loss brings 1 星焱碎片; 30 for 天怒亚比蛋; 天煞挑战's helpers and 支援", async () => {
  const s = setup([0.99, 0.4]);
  assert.deepEqual(await s.last(H + "131101RS_p"), { l: BW.daily, n: 0, e: false });
  assert.equal((await fight(s, "131101RS_f"))[1].msg, "先抽取回合数与挑战方式吧！");
  assert.deepEqual(await s.last(H + "131101RS_r"), { r: 3, d: 1 });
  assert.equal((await s.last(H + "131101RS_p")).l, BW.daily - 1);
  assert.equal((await s.last(H + "131101RS_br")).r, 1);
  assert.equal(s.o.blackwing!.angry!.pending!.d, 3, "the 法杖 taken away");
  assert.equal((await s.last(H + "131101RS_bt", { n: 29 })).r, 1);
  assert.equal((await s.last(H + "131101RS_e")).r, false, "29");
  s.o.items!["2"]["899"] = 30;
  const ex = await s.last(H + "131101RS_e");
  assert.equal(ex.r, true);
  assert.deepEqual(ex.bn, [{ type: 5, id: 1791, num: 1 }]);
  assert.equal(s.o.items!["2"]["899"], undefined);
  // 天煞挑战
  assert.deepEqual(await s.last(H + "131101SHC_p"), { l: BW.daily, h: 0, j: 0, w: 0, b: false });
  assert.equal((await s.last(H + "131101SHC_b", { h: true })).r, 1);
  assert.equal((await s.last(H + "131101SHC_b", { h: true })).r, 1);
  assert.equal((await s.last(H + "131101SHC_p")).h, 2, "幻象格杀者 支援");
  const x = s.o.xingbi!;
  assert.equal((await s.last(H + "131101SHC_b", { h: false })).r, 1);
  assert.equal(s.o.xingbi, x - BW.sha.prices[0]);
  assert.equal((await fight(s, "131101SHC_f", { i: 0 }))![1].msg, "幻象格杀者已经就位了！");
  assert.equal((await fight(s, "131101SHC_f", { i: 1 }))![1].res, true);
  assert.equal((await s.last(H + "131101SHC_p")).l, BW.daily - 1);
  assert.equal((await s.last(H + "131101SHC_be")).r, 1);
  assert.equal(s.o.items!["5"]["1793"], 1);
});

test("疾星特训: beaten (or 120 星币), 星仔 taken; the 特训 for 星币 to the next stage; 开启六芒星阵's round; 星皇's 星神", async () => {
  const s = setup();
  let p = await s.last(H + "131115Star_panel");
  assert.equal(p.win, 0);
  assert.equal(p.bag, false);
  assert.equal((await s.last(H + "131115Star_buy", { index: 3 })).r, 1);
  assert.equal(s.o.xingbi, 1000 - BW.star.buyWin);
  assert.equal((await s.last(H + "131115Star_get")).suc, true);
  p = await s.last(H + "131115Star_panel");
  assert.equal(p.win, 2);
  assert.equal(p.bag, true);
  assert.equal(p.info.level, 1);
  assert.equal((await s.last(H + "131115Star_buy", { index: 0 })).r, 1);
  const jx = s.o.pets!.find((x) => x.id === s.o.blackwing!.star!.pet)!;
  assert.equal(jx.level, 40);
  assert.equal(jx.race, 1812, "星仔 grows into 疾星 at Lv40");
  jx.iv = [5, 5, 5, 5, 5, 5];
  assert.equal((await s.last(H + "131115Star_buy", { index: 1 })).r, 1);
  assert.equal(geniusFrame(jx.iv!), 3);
  for (let i = 0; i < 4; i++) assert.equal((await s.last(H + "131115Star_buy", { index: 2 })).r, 1);
  assert.deepEqual(jx.ev, [0, 255, 0, 0, 0, 255]);
  assert.equal(s.o.blackwing!.star!.fr, 4, "学习力 full");
  assert.equal((await s.last(H + "131115Star_buy", { index: 2 })).r, 0);
  // 开启六芒星阵
  assert.equal((await s.last(H + "131122SAS_1")).first, true);
  const ps = (await s.last(H + "131122SAS_2")).pstate as number[];
  assert.ok(ps.every((v, i) => v >= 1 && v <= 6 && v !== i + 1));
  s.o.blackwing!.six!.pstate = [1, 2, 3, 4, 5, 6];
  s.clock.now += 95_000;
  const bn = await s.last(H + "131122SAS_5");
  assert.equal(bn.suc, true);
  assert.equal(bn.time, 95);
  assert.equal(s.o.items!["2"]["909"], BW.six.crystals[0]);
  const rank = await s.last(H + "131122SAS_4");
  assert.equal(rank.rank, 1);
  assert.deepEqual(rank.top, [{ dd: "小奥拉", nn: "小奥拉", r: 1, t: 95 }]);
  assert.equal((await s.last(H + "131122SAS_1")).round, 2);
  // 挑战星皇
  assert.equal((await s.last(H + "131122SOC_2", { index: 0 })).suc, false, "5 星之水晶");
  assert.equal((await s.last(H + "131122SOC_4", { num: 3 })).res, 1);
  assert.equal((await s.last(H + "131122SOC_2", { index: 0 })).suc, true);
  assert.equal((await s.last(H + "131122SOC_1")).buff, 1);
  assert.equal((await fight(s, "131122SOC_f"))![1].res, true);
});
