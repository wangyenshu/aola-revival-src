import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { makePet, statsOf, type PetRecord, type PetTables } from "../src/game/sfs2013/pets.ts";
import { ELEC, HOLY, ICE, MECH, TUTELARY, WOOD, XIAO, XIAO_XINGNUO, installXingNuo, type XingNuoOwner } from "../src/game/sfs2013/xingnuo.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

/** The same 亚比 each run (a strong one to win the fights; 小星诺 to evolve). */
function steady(race: number, level: number, id: number): PetRecord {
  const p = makePet(tables, race, level, "d", id, "坦率");
  p.iv = [31, 31, 31, 31, 31, 31];
  p.hp = statsOf(p, tables)[0];
  return p;
}

function setup(rolls: number[] = []) {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {} } as unknown as World;
  const o: XingNuoOwner = { id: 10001, name: "小奥拉", xingbi: 1000, items: {} } as XingNuoOwner;
  o.pets = [steady(1300, 100, 1), steady(XIAO_XINGNUO, 32, 2), steady(XIAO_XINGNUO, 20, 3)];
  o.nextPetId = 10;
  const clock = { day: "2013-03-15", now: 1_000_000_000 };
  let k = 0;
  const rng = () => (k < rolls.length ? rolls[k++] : 0.99);
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => clock.day, rng: () => 0.5, now: () => clock.now });
  installXingNuo(world, { load: async () => o, save: async () => {}, tables: async () => tables, today: () => clock.day, now: () => clock.now, rng });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, session: {}, player: { name: o.name, room: { name: "starshinecity2" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const H = async (cmd: string, params: Record<string, unknown> = {}) => (await call("HolidayExtension." + cmd, params)).find(([c]) => c === cmd)![1] as Record<string, any>;
  /** A 54_22 handler fight, won with the strongest skill; or the words that refuse it. */
  const fight = async (handler: string, params: Record<string, unknown> = {}) => {
    const start = await call("PetExtension.54_22", { type: 99, handler, ...params });
    if (start.find(([c]) => c === "54_22")![1].res !== true) return { msg: start.find(([c]) => c === "2303")?.[1].msg as string };
    const all: Msg[] = [];
    for (let i = 0; i < 200 && !all.some(([c]) => c === "2403"); i++) {
      const sk = o.pets![0].skills.filter((s) => s.pp > 0).sort((a, b) => (tables.pm.skills[String(b.id)]?.p ?? 0) - (tables.pm.skills[String(a.id)]?.p ?? 0))[0];
      all.push(...(await call("PocketMonsterExtension.1401", { skillId: sk.id })));
      o.pets![0].hp = 9999;
      for (const s of o.pets![0].skills) s.pp = s.max;
    }
    return { win: (all.find(([c]) => c === "2403")?.[1] as { isWin?: boolean } | undefined)?.isWin };
  };
  return { o, clock, call, H, fight };
}

test("圣灵星诺: one 圣灵力量 a day; at 12 the 小星诺 (Lv30 or more) becomes 圣灵小诺 at Lv1, once", async () => {
  const s = setup();
  assert.deepEqual(await s.H("20130308_SLN1"), { scl: 0, done: false, hasevo: false });
  assert.deepEqual(await s.H("20130308_SLN2"), { res: true, scl: 1, bn: [] });
  assert.equal((await s.H("20130308_SLN2")).res, false, "once a day");
  assert.equal((await s.H("20130308_SLN3", { pmid: 2 })).res, false, "1 of 12");
  s.o.xingnuo!.holy!.scl = HOLY.full;
  assert.equal((await s.H("20130308_SLN3", { pmid: 3 })).res, false, "under Lv30");
  const out = await s.call("HolidayExtension.20130308_SLN3", { pmid: 2 });
  assert.equal(out.at(-1)![1].res, true);
  assert.ok(out.some(([c]) => c === "2211"), "the client told");
  const pet = s.o.pets![1];
  assert.deepEqual([pet.race, pet.level, pet.ev], [XIAO.holy, 1, [0, 0, 0, 0, 0, 0]]);
  assert.equal((await s.H("20130308_SLN1")).hasevo, true);
  s.clock.day = "2013-03-16";
  assert.equal((await s.H("20130308_SLN2")).res, false, "evolved: no more");
});

test("木星诺: 5 手套 a day, a 手套 a fruit, four of a kind; the fight's 2 果实力量 only when won; 星币; evolution; a second round", async () => {
  // rolls: the tree's four fruits (0, 0, 0, 1), then fruit 3 grows as the most of the others (0.1 < 0.5).
  const s = setup([0, 0, 0, 0.3, 0.1]);
  const p = await s.H("20130315_WN1");
  assert.deepEqual(p.curfruit, [0, 0, 0, 1]);
  assert.equal(p.gift, false);
  assert.equal((await s.H("20130315_WN3", { index: 3 })).res, false, "no 手套");
  assert.deepEqual((await s.H("20130315_WN7")).bn, [{ type: 2, id: WOOD.glove, num: WOOD.daily }]);
  assert.deepEqual((await s.H("20130315_WN7")).bn, [], "once a day");
  const out = await s.call("HolidayExtension.20130315_WN3", { index: 3 });
  const pick = out.find(([c]) => c === "20130315_WN3")![1];
  assert.deepEqual(pick, { res: true, newfruit: [0, 0, 0, 0], bn: [{ type: 100, num: WOOD.money }] }, "four 0: 888 晶币");
  assert.equal(s.o.score, WOOD.money);
  assert.equal(s.o.items!["2"][String(WOOD.glove)], WOOD.daily - 1);
  // Four of kind 3: the 木星诺's fight; its 果实力量 asked before the win, refused.
  s.o.xingnuo!.wood!.pending = 3;
  assert.deepEqual(await s.H("20130315_WN4", { index: 3 }), { res: false, addscl: 0 });
  s.o.taskPetWon = WOOD.foe;
  assert.deepEqual(await s.H("20130315_WN4", { index: 3 }), { res: true, addscl: 2 });
  assert.deepEqual(await s.H("20130315_WN4", { index: 3 }), { res: false, addscl: 0 }, "once a fight");
  // 打工: a 手套, not twice within its half minute.
  assert.equal((await s.H("20130315_WN2")).res, true);
  assert.equal((await s.H("20130315_WN2")).res, false);
  s.clock.now += 30_000;
  assert.equal((await s.H("20130315_WN2")).res, true);
  // 10 星币 a 果实力量, at most to 10.
  assert.equal((await s.H("20130315_WN6", { num: 9 })).res, 0, "2 + 9 > 10");
  assert.equal((await s.H("20130315_WN6", { num: 8 })).res, 1);
  assert.equal(s.o.xingbi, 1000 - 8 * WOOD.price);
  assert.equal((await s.H("20130315_WN5", { pmid: 2 })).res, true);
  assert.deepEqual([s.o.pets![1].race, s.o.pets![1].level], [XIAO.wood, 1]);
  const after = await s.H("20130315_WN1");
  assert.deepEqual([after.evo, after.hgn, after.rt], [1, 1, 0]);
  assert.equal((await s.H("20130315_WN8")).suc, true);
  assert.deepEqual([(await s.H("20130315_WN1")).scl, (await s.H("20130315_WN1")).rt], [0, 1]);
  assert.equal((await s.H("20130315_WN8")).suc, false, "one second round");
});

test("机械星诺: the door the server opens; 闪避 +3, 力量 +7 when 11483 was beaten, 防御 +5 when stood; a 5-minute wait, 1 星币 a minute; 3000 经验 at 10", async () => {
  const s = setup([0, 2 / 3 + 0.01, 1 / 3 + 0.01]);
  const p = await s.H("20130315_EN1");
  assert.deepEqual(p, { cd: 0, scl: 0, rt: 0, hgn: 0, limit: MECH.tries, evo: 0, id: 0 });
  assert.equal((await s.H("20130315_EN2", { id: 1, suc: true })).res, false, "not the door opened");
  assert.deepEqual(await s.H("20130315_EN2", { id: 0, suc: true }), { res: true, realadd: 3, bn: [] });
  const q = await s.H("20130315_EN1");
  assert.deepEqual([q.cd, q.limit, q.id, q.scl], [300, MECH.tries - 1, 2, 3]);
  assert.equal((await s.H("20130315_EN2", { id: 2, suc: true })).res, false, "the wait");
  assert.deepEqual(await s.H("20130315_EN4", { num: 5 }), { res: 1, realnum: 5 });
  assert.equal(s.o.xingbi, 1000 - 5);
  // 力量之门: the client's word is not enough; 机械星诺 (11483) beaten is.
  assert.deepEqual(await s.H("20130315_EN2", { id: 2, suc: true }), { res: false, realadd: 0, bn: [] });
  s.clock.now += MECH.waitMs;
  assert.equal((await s.H("20130315_EN1")).id, 1);
  // 防御之门: 54_22 20130315_ENGINNUO, five rounds stood.
  const d = await s.fight("20130315_ENGINNUO");
  assert.equal(d.win, true, "the first 亚比 stood five rounds");
  const out = await s.call("HolidayExtension.20130315_EN2", { id: 1, suc: false });
  assert.deepEqual(out.find(([c]) => c === "20130315_EN2")![1], { res: true, realadd: 5, bn: [] });
  s.o.xingnuo!.mech!.scl = 8;
  s.o.xingnuo!.mech!.next = 0;
  s.o.xingnuo!.mech!.door = 2;
  s.o.taskPetWon = MECH.foe;
  const lv = s.o.pets![0].exp;
  const big = await s.call("HolidayExtension.20130315_EN2", { id: 2, suc: true });
  assert.deepEqual(big.find(([c]) => c === "20130315_EN2")![1], { res: true, realadd: 7, bn: [{ type: 101, num: MECH.exp }] });
  assert.notEqual(s.o.pets![0].exp, lv, "3000 经验 for the first 亚比");
  assert.equal(s.o.taskPetWon, undefined, "the win spent");
  s.o.xingnuo!.mech!.scl = MECH.full;
  assert.equal((await s.H("20130315_EN3", { pmid: 2 })).res, true);
  assert.equal(s.o.pets![1].race, XIAO.mech);
  s.clock.day = "2013-03-16";
  assert.equal((await s.H("20130315_EN1")).limit, MECH.tries);
});

test("电星诺: 8 draws a day, the 演奏's 人气, the fights at 20, 50 and 100, evolution after the three", async () => {
  const s = setup([0, 0.5, 0.99]);
  const p = await s.H("130322EXN_panel");
  assert.deepEqual(p, { score: 0, challenge: 0, target: "0_0_0", times: ELEC.draws, cd: 0, rt: 0, hgn: 0 });
  assert.deepEqual(await s.H("130322EXN_roll"), { result: 4, target: "1_3_4" });
  assert.equal((await s.H("130322EXN_pass", { suc: false })).score, 0, "failed: the 曲目 kept");
  assert.equal((await s.H("130322EXN_panel")).target, "1_3_4");
  assert.equal((await s.H("130322EXN_pass", { suc: true })).score, ELEC.gifts[3]);
  assert.equal((await s.H("130322EXN_roll")).result, 1, "the wait");
  assert.equal((await s.H("130322EXN_buyCD", { num: 5 })).res, 1);
  s.o.xingnuo!.elec!.score = 20;
  assert.equal((await s.H("130322EXN_roll")).result, 2, "电星诺 first");
  assert.equal((await s.fight("130322EXN")).win, true);
  assert.equal((await s.H("130322EXN_panel")).challenge, 1);
  assert.equal((await s.H("130322EXN_evo", { pId: 2 })).result, 0, "one of three");
  s.o.xingnuo!.elec!.score = 100;
  assert.equal((await s.fight("130322EXN")).win, true);
  assert.equal((await s.fight("130322EXN")).win, true);
  assert.equal((await s.fight("130322EXN")).msg, "人气值还不够，先去演奏曲目吧！");
  assert.equal((await s.H("130322EXN_evo", { pId: 2 })).result, 2);
  assert.equal(s.o.pets![1].race, XIAO.elec);
  assert.equal((await s.H("130322EXN_panel")).score, 10100, "evolved: + 10000");
  assert.equal((await s.H("130322EXN_refresh")).suc, true);
  assert.deepEqual([(await s.H("130322EXN_panel")).score, (await s.H("130322EXN_panel")).challenge], [0, 0]);
});

test("冰星诺: 8 冰晶 a day, the game's, a 迷阵's guardian for 8 冰晶 (taken on a win), 冰星诺 after all six, evolution", async () => {
  const s = setup();
  assert.deepEqual(await s.H("130322IXN_panel"), { token: 0, maze: 0, gift: 0 });
  assert.equal((await s.fight("130322IXN", { index: 2 })).msg, "你的冰晶不够哦，赶紧去冰宫冒险获得冰晶吧！");
  assert.equal((await s.H("130322IXN_gift")).suc, true);
  assert.equal((await s.H("130322IXN_gift")).suc, false);
  assert.deepEqual(await s.H("130322IXN_game", { score: 1000 }), { token: 3 });
  assert.equal((await s.fight("130322IXN", { index: 6 })).msg, "开启所有的迷阵，才能挑战冰星诺哦！");
  assert.equal((await s.fight("130322IXN", { index: 2 })).win, true);
  assert.deepEqual(await s.H("130322IXN_panel"), { token: ICE.daily + 3 - ICE.cost, maze: 4, gift: 1 });
  assert.equal((await s.fight("130322IXN", { index: 2 })).msg, "这个迷阵已经开启了哦！");
  assert.deepEqual(await s.H("130322IXN_buyToken", { num: 40 }), { result: 1, num: 40 });
  for (const i of [0, 1, 3, 4, 5]) assert.equal((await s.fight("130322IXN", { index: i })).win, true, `迷阵 ${i}`);
  assert.equal((await s.H("130322IXN_evo", { pId: 2 })).result, 0, "冰星诺 first");
  assert.equal((await s.fight("130322IXN", { index: 6 })).win, true);
  assert.equal((await s.H("130322IXN_evo", { pId: 2 })).result, 2);
  assert.equal(s.o.pets![1].race, XIAO.ice);
  assert.equal((await s.H("130322IXN_panel")).maze, 255);
});

test("星诺守护: the 星诺 had; 太阳星诺 and 月亮星诺 with four of them, their 小诺 as the prize; or 199 星币", async () => {
  const s = setup();
  s.o.storage = [steady(1469, 40, 20), steady(1490, 1, 21), steady(1471, 40, 22)];
  assert.deepEqual(await s.H("GodOfXingNuo_1"), { status: 0b1001001, beatflag: 0, buyflag: 0 });
  assert.equal((await s.fight("GodOfXingNuo", { id: 0 })).msg, "集齐4只星诺，才能召唤星诺守护神哦！");
  s.o.storage.push(steady(1473, 40, 23));
  assert.equal((await s.H("GodOfXingNuo_1")).status, 0b11001001);
  assert.equal((await s.fight("GodOfXingNuo", { id: 0 })).win, true);
  assert.ok([...s.o.pets!, ...s.o.storage].some((p) => p.race === TUTELARY.eggs[0] && p.level === 1), "太阳小诺");
  assert.equal((await s.fight("GodOfXingNuo", { id: 0 })).msg, "你已经战胜它啦！");
  assert.deepEqual(await s.H("GodOfXingNuo_3", { id: 1 }), { res: 1 });
  assert.equal(s.o.xingbi, 1000 - TUTELARY.price);
  assert.deepEqual(await s.H("GodOfXingNuo_3", { id: 1 }), { res: -1 });
  assert.deepEqual(await s.H("GodOfXingNuo_1"), { status: 0b11001001, beatflag: 1, buyflag: 2 });
});
