import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { LEAGUE_SKILL_STONES, SKYROAR, SWORD, YELAN, installLeagueChallenge, type LeagueOwner } from "../src/game/sfs2013/leaguechallenge.ts";
import { applyPetItem, type PetItemOwner } from "../src/game/sfs2013/petitems.ts";
import { makePet, statsOf, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

function setup() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers } as unknown as World;
  const o: LeagueOwner = { id: 10001, name: "小奥拉", xingbi: 1000, items: {} } as LeagueOwner;
  const steady = (id: number, race = 1300) => {
    const p = makePet(tables, race, 100, "d", id, "坦率");
    p.iv = [31, 31, 31, 31, 31, 31];
    p.hp = statsOf(p, tables)[0];
    return p;
  };
  o.pets = [steady(1), steady(2)];
  const clock = { day: "2013-12-19" };
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => clock.day, rng: () => 0.5, now: () => 1_000_000 });
  installLeagueChallenge(world, { load: async () => o, save: async () => {}, today: () => clock.day });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, player: { name: o.name, room: { name: "alliance" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const last = async (key: string, params: Record<string, unknown> = {}) => (await call(key, params)).at(-1)![1] as Record<string, any>;
  /** A fight of the handler, won with the strongest skill; the foe's species and level. */
  const fightAndWin = async (handler: string, extra: Record<string, unknown> = {}) => {
    const start = await call("PetExtension.54_22", { type: 99, handler, ...extra });
    const res = start.find(([c]) => c === "54_22")![1].res;
    if (res !== true) return { res, msg: start.find(([c]) => c === "2303")?.[1].msg as string | undefined };
    const views = start.find(([c, b]) => c === "2303" && (b as { pmmList?: unknown }).pmmList)?.[1].pmmList as any[] | undefined;
    const foe = views?.[1].battleView.pmList[0];
    const all: Msg[] = [];
    for (let i = 0; i < 300 && !all.some(([c]) => c === "2403"); i++) {
      const sk = o.pets![0].skills.filter((s) => s.pp > 0).sort((a, b) => (tables.pm.skills[String(b.id)]?.p ?? 0) - (tables.pm.skills[String(a.id)]?.p ?? 0))[0];
      all.push(...(await call("PocketMonsterExtension.1401", { skillId: sk.id })));
      if (i % 20 === 19 && !all.some(([c]) => c === "2403")) {
        all.push(...(await call("PocketMonsterExtension.1403", { pmId: 2 })));
        all.push(...(await call("PocketMonsterExtension.1403", { pmId: 1 })));
      }
      for (const p of o.pets!) {
        p.hp = 9999;
        for (const k of p.skills) k.pp = k.max;
      }
    }
    return { res, foe, end: all.find(([c]) => c === "2403")?.[1] as Record<string, any> | undefined };
  };
  /** The first 亚比 for a fight: one whose 属性 beats the foe's (爆焰吉拉 for 夜兰, 金刚库巴 for 啸天侠). */
  const lead = (race: number) => (o.pets = [steady(1, race), steady(2)]);
  return { o, clock, call, last, fightAndWin, lead };
}
const H = "HolidayExtension.";

test("夜兰的试炼: the first win brings 夜兰亚比蛋, the second 永夜轮舞曲; then no more", async () => {
  const s = setup();
  s.lead(6);
  assert.deepEqual(await s.last(H + "Z-YeLan-1"), { be: 0, buy: false, bs: false, decr: 0 });
  const f = await s.fightAndWin("holiday.ZombieYL");
  assert.equal(f.res, true);
  assert.equal(f.foe.pmSView.lv, YELAN.level);
  assert.equal(f.end!.isWin, true);
  assert.equal(s.o.items!["5"][String(YELAN.egg)], 1);
  assert.deepEqual(await s.last(H + "Z-YeLan-1"), { be: 1, buy: true, bs: false, decr: 0 });
  const g = await s.fightAndWin("holiday.ZombieYL");
  assert.equal(g.end!.isWin, true);
  assert.equal(s.o.items!["2"][String(YELAN.stone)], 1);
  assert.equal((await s.last(H + "Z-YeLan-1")).be, 2);
  assert.equal((await s.fightAndWin("holiday.ZombieYL")).msg, "你已经战胜了夜兰并获得了它的技能石哦！");
  assert.equal((await s.last(H + "Z-YeLan-4")).buy, 9, "had already");
});

test("夜兰的试炼: the egg for 160 星币 and the stone for 40; a purchase stands for its win", async () => {
  const s = setup();
  s.o.xingbi = 100;
  assert.equal((await s.last(H + "Z-YeLan-4")).buy, 101, "星币不足");
  s.o.xingbi = 1000;
  const out = await s.call(H + "Z-YeLan-4");
  assert.ok(out.some(([c, b]) => c === "onXingBiUpdate" && (b as { xingbi: number }).xingbi === 1000 - YELAN.eggPrice));
  assert.equal(out.at(-1)![1].buy, 1);
  assert.equal(s.o.items!["5"][String(YELAN.egg)], 1);
  assert.equal((await s.last(H + "Z-YeLan-1")).be, 1, "the next fight is for the stone");
  assert.equal((await s.last(H + "Z-YeLan-5")).buy, 1);
  assert.equal(s.o.xingbi, 1000 - YELAN.eggPrice - YELAN.stonePrice);
  assert.equal(s.o.items!["2"][String(YELAN.stone)], 1);
  assert.equal((await s.last(H + "Z-YeLan-1")).be, 2);
});

test("啸天侠: Lv100 for its egg, Lv120 for 七重天堂; or 199 and 50 星币 (skyroarknight-1 id 0, 1)", async () => {
  const s = setup();
  s.lead(96);
  assert.deepEqual(await s.last(H + "skyroarknight-0"), { be: 0, buy: false, bs: false });
  const f = await s.fightAndWin("holiday.SkyRoarKnight");
  assert.equal(f.foe.pmSView.lv, SKYROAR.levels[0]);
  assert.equal(f.end!.isWin, true);
  assert.equal(s.o.items!["5"][String(SKYROAR.egg)], 1);
  const g = await s.fightAndWin("holiday.SkyRoarKnight");
  assert.equal(g.foe.pmSView.lv, SKYROAR.levels[1]);
  const t = setup();
  assert.equal((await t.last(H + "skyroarknight-1", { id: 1 })).buyR, 1);
  assert.equal(t.o.items!["2"][String(SKYROAR.stone)], 1);
  assert.equal(t.o.xingbi, 1000 - SKYROAR.stonePrice);
  assert.equal((await t.last(H + "skyroarknight-1", { id: 0 })).buyR, 1);
  assert.equal(t.o.items!["5"][String(SKYROAR.egg)], 1);
  assert.equal((await t.last(H + "skyroarknight-0")).be, 2);
  assert.equal((await t.last(H + "skyroarknight-1", { id: 0 })).buyR, 9);
});

test("帝刃的净化: 帝刃 +60, 小刃 +25 and the 祈祷 +15 once a day; at 200 小刃亚比蛋; 净化能量 2 星币 each", async () => {
  const s = setup();
  const D = H + "20130809_";
  assert.deepEqual(await s.last(D + "DA1"), { got: false, bf: 1, sf: 1, st: 1, sclData: 0, hasget: false, hasbuy: false });
  const m = await s.fightAndWin("130809ren", { index: 1 });
  assert.equal(m.foe.pmSView.lv, SWORD.foes[1].level);
  assert.equal(m.end!.isWin, true);
  assert.equal((await s.fightAndWin("130809ren", { index: 1 })).msg, "你今天已经战胜帝刃了，明天再来吧");
  assert.equal((await s.fightAndWin("130809ren", { index: 0 })).end!.isWin, true);
  assert.equal((await s.last(D + "DA2")).res, true);
  assert.equal((await s.last(D + "DA2")).res, false, "once a day");
  assert.deepEqual(await s.last(D + "DA1"), { got: false, bf: 0, sf: 0, st: 0, sclData: 100, hasget: false, hasbuy: false });
  assert.equal((await s.last(D + "DA3")).res, 0, "not yet 200");
  s.clock.day = "2013-12-20";
  assert.equal((await s.last(D + "DA1")).bf, 1, "a new day");
  assert.equal((await s.last(D + "DA4", { num: 101 })).res, 9, "more than is missing");
  assert.equal((await s.last(D + "DA4", { num: 100 })).res, 1);
  assert.equal(s.o.xingbi, 1000 - 100 * SWORD.pointPrice);
  assert.equal((await s.fightAndWin("130809ren", { index: 1 })).msg, "你能量已经满了！");
  const egg = await s.last(D + "DA3");
  assert.deepEqual(egg, { res: 1, bn: [{ type: 102, id: SWORD.egg, num: 1 }] });
  assert.equal(s.o.items!["5"][String(SWORD.egg)], 1);
  assert.equal((await s.last(D + "DA3")).res, 0, "once");
  assert.equal((await s.last(D + "DA1")).hasget, true);
});

test("帝刃的净化: 帝刃亚比蛋 for 200 星币, once", async () => {
  const s = setup();
  const D = H + "20130809_";
  s.o.xingbi = 150;
  assert.equal((await s.last(D + "DA5", { num: 1 })).res, 101);
  s.o.xingbi = 1000;
  assert.deepEqual(await s.last(D + "DA5", { num: 1 }), { res: 1, bn: [{ type: 102, id: SWORD.egg, num: 1 }] });
  assert.equal(s.o.xingbi, 1000 - SWORD.eggPrice);
  assert.equal(s.o.items!["5"][String(SWORD.egg)], 1);
  assert.equal((await s.last(D + "DA5", { num: 1 })).res, 9);
  assert.equal((await s.last(D + "DA1")).hasbuy, true);
});

test("永夜轮舞曲 and 七重天堂 teach 夜兰 (Lv40) and 啸天侠 (Lv60) their skills", () => {
  const owner = { id: 1, name: "小奥拉", pets: [] } as PetItemOwner;
  const yl = makePet(tables, YELAN.race, 39, "d", 1, "坦率");
  assert.equal(applyPetItem(tables, owner, YELAN.stone, yl).ok, false, "below Lv40");
  yl.level = 40;
  assert.equal(applyPetItem(tables, owner, YELAN.stone, yl).ok, true);
  assert.ok(yl.learned!.includes(LEAGUE_SKILL_STONES[YELAN.stone][1]));
  assert.equal(applyPetItem(tables, owner, YELAN.stone, makePet(tables, SKYROAR.race, 60, "d", 2, "坦率")).ok, false, "not its 亚比");
  const st = makePet(tables, SKYROAR.race, 60, "d", 3, "坦率");
  assert.equal(applyPetItem(tables, owner, SKYROAR.stone, st).ok, true);
  assert.ok(st.learned!.includes(LEAGUE_SKILL_STONES[SKYROAR.stone][1]));
  assert.equal(tables.pm.skills["17293"].n, "永夜轮舞曲");
  assert.equal(tables.pm.skills["19074"].n, "七重天堂");
});
