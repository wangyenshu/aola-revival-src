import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles } from "../src/game/sfs2013/battle.ts";
import { makePet, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";
import { BK, DE, GDEE, URF, WKC, XHC, XWU, installSihuang, wkcBlood, type SihuangOwner } from "../src/game/sfs2013/sihuang.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

function setup() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers, online: () => undefined } as unknown as World;
  const o: SihuangOwner = { id: 10001, name: "小奥拉", xingbi: 3000, items: {}, nextPetId: 5 } as SihuangOwner;
  o.pets = [makePet(tables, 3, 100, "d", 1), makePet(tables, 3, 100, "d", 2)];
  const clock = { day: "2014-08-08", now: 1_000_000 };
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => clock.day, rng: () => 0.5, now: () => clock.now });
  installSihuang(world, { load: async () => o, save: async () => {}, today: () => clock.day, now: () => clock.now, tables: async () => tables });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: [string, Record<string, any>][] = [];
    const ctx = { params, player: { name: o.name, room: { name: "apocalypse5" } }, session: {}, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const last = async (cmd: string, params: Record<string, unknown> = {}) => (await call(`HolidayExtension.${cmd}`, params)).at(-1)![1];
  const fight = async (handler: string) => {
    const out = await call("PetExtension.54_22", { type: 99, handler });
    return { res: out.find(([c]) => c === "54_22")?.[1].res, msg: out.find(([c]) => c === "2303")?.[1].msg, out };
  };
  return { o, clock, call, last, fight };
}

test("天启四皇: the eight 亚比 had (bag, 仓库 or egg)", async () => {
  const s = setup();
  assert.deepEqual(await s.last("140808FKC_panel"), { p: 0, t: 0 });
  s.o.pets!.push(makePet(tables, 2203, 40, "d", 9));
  s.o.storage = [makePet(tables, 2234, 40, "d", 10)];
  s.o.items!["5"] = { "2258": 1 };
  assert.equal((await s.last("140808FKC_panel")).p, 0b11001, "白皇星焰, 凌天霸青龙, 雀皇紫辰's egg");
  assert.deepEqual(await s.last("140808FKC_take", { i: 0 }), { suc: false, bn: [] }, "冰魄灵白虎 lacking");
});

test("白皇挑战: 20 of 30 血量, one back every 3 minutes; 星币扣血 by the stage, 加血, 一键; 白皇's egg at the end, once", async () => {
  const s = setup();
  assert.deepEqual(await s.last("140808WKC_panel"), { pro: 4, p: WKC.start, cd: 180 });
  s.clock.now += 7 * 60_000;
  assert.deepEqual(await s.last("140808WKC_panel"), { pro: 4, p: WKC.start + 2, cd: 120 });
  assert.equal((await s.last("140808WKC_buypower")).r, 1);
  assert.equal(s.o.xingbi, 3000 - WKC.power);
  assert.deepEqual(await s.last("140808WKC_panel"), { pro: 4, p: WKC.max, cd: -1 });
  assert.equal((await s.last("140808WKC_buypass")).r, 1);
  assert.equal(s.o.xingbi, 3000 - WKC.power - WKC.pass[0]);
  assert.equal((await s.last("140808WKC_panel")).pro, 3);
  // The stage's fight: 白皇星焰 itself at stage 1.
  const f = await s.fight("140808WKC_f");
  assert.equal(f.res, true);
  await s.call("PocketMonsterExtension.1404");
  const before = s.o.xingbi!;
  assert.equal((await s.last("140808WKC_buyonce")).r, 1);
  assert.equal(s.o.xingbi, before - WKC.once[1]);
  assert.equal(s.o.items!["5"]["2202"], 1, "小星焰's egg");
  assert.equal((await s.last("140808WKC_panel")).pro, 0);
  assert.equal((await s.last("140808WKC_buypass")).r, 0, "done");
  assert.match((await s.fight("140808WKC_f")).msg, /已经战胜/);
  assert.equal(s.o.items!["5"]["2202"], 1, "once");
});

test("白皇挑战: no fight with less 血量 than 亚比 standing; a fight's fallen 亚比 take as much", () => {
  const w = { blood: 1, at: 0 };
  assert.deepEqual(wkcBlood(w, 0), { blood: 1, cd: 180 });
  assert.deepEqual(wkcBlood(w, 3 * 60_000 * 40), { blood: WKC.max, cd: -1 });
});

test("龙皇挑战: four stages; the second confirmed by the panel; 星币过关 and 一键; the last 5 tries a day; 龙皇's egg", async () => {
  const s = setup();
  assert.deepEqual(await s.last("140822DE_panel"), { b: 0, s: 0, t: -1 });
  assert.equal((await s.last("140822DE_bless")).suc, false, "no 龙皇祝福石");
  s.o.items!["2"] = { [DE.bless]: 1 };
  assert.equal((await s.last("140822DE_bless")).suc, true);
  assert.equal((await s.last("140822DE_panel")).b, 1);
  // Stage 0: 木人桩's 伤害挑战.
  const f0 = await s.fight("140822DE");
  assert.equal(f0.res, true);
  assert.equal(f0.out.find(([c]) => c === "2401")![1].boss, 270);
  await s.call("PocketMonsterExtension.1404");
  assert.equal((await s.last("140822DE_panel")).b, 0, "the 祝福 for one fight");
  assert.equal((await s.last("140822DE_buyN")).r, 1);
  assert.equal((await s.last("140822DE_panel")).s, 1);
  assert.equal((await s.last("140822DE_stage2")).suc, false, "not won");
  s.o.sihuang!.de!.s1 = true;
  assert.equal((await s.last("140822DE_stage2")).suc, true);
  assert.equal((await s.last("140822DE_useN")).r, 0, "no 通关券");
  assert.equal((await s.last("140822DE_buyN")).r, 1);
  assert.deepEqual(await s.last("140822DE_panel"), { b: 0, s: 3, t: DE.tries });
  for (let i = 0; i < DE.tries; i++) {
    assert.equal((await s.fight("140822DE")).res, true);
    await s.call("PocketMonsterExtension.1404");
  }
  assert.match((await s.fight("140822DE")).msg, /次数已经用完/);
  const x = s.o.xingbi!;
  assert.equal((await s.last("140822DE_buyO")).r, 1);
  assert.equal(s.o.xingbi, x - DE.once[3]);
  assert.equal(s.o.items!["5"]["2223"], 1, "小辉斗's egg");
  s.clock.day = "2014-08-09";
  assert.deepEqual(await s.last("140822DE_panel"), { b: 0, s: 4, t: -1 });
});

test("雀皇紫辰: four 封印 in turn (星币, 通关券 or a fight), the egg at the 4th; then 史诗挑战: 史诗能量 to 100 brings the 封印's 星辉雀皇 装备", async () => {
  const s = setup();
  s.o.xingbi = 10000;
  assert.deepEqual(await s.last("140912BK_panel"), { ns: 0, t: BK.tries, p: [0, 0, 0, 0] });
  // Only the next 封印 is fought.
  assert.match((await s.call("PetExtension.54_22", { type: 99, handler: "140912BK", i: 1 })).find(([c]) => c === "2303")![1].msg, /还不能/);
  const f = await s.call("PetExtension.54_22", { type: 99, handler: "140912BK", i: 0 });
  assert.equal(f.find(([c]) => c === "2401")![1].boss, BK.foes[0].race);
  await s.call("PocketMonsterExtension.1404");
  assert.deepEqual(await s.last("140912BK_bs"), { r: 1, bn: [] });
  assert.equal(s.o.xingbi, 10000 - BK.pass[0]);
  s.o.items!["2"] = { [BK.tickets[1]]: 1 };
  assert.deepEqual(await s.last("140912BK_is"), { r: 1, bn: [] });
  assert.equal(s.o.items!["2"][BK.tickets[1]], 0);
  assert.equal((await s.last("140912BK_panel")).ns, 2);
  // 一键获得 at two 封印 done.
  assert.deepEqual(await s.last("140912BK_bo"), { r: 1, bn: [{ type: 5, id: BK.egg, num: 1 }] });
  assert.equal(s.o.items!["5"][String(BK.egg)], 1);
  assert.deepEqual(await s.last("140912BK_panel"), { ns: 4, t: [3, 3, 3, 3], p: [0, 0, 0, 0] });
  assert.equal((await s.last("140912BK_bo")).r, 0, "done");
  // 史诗挑战: any 封印; a win's 史诗能量.
  const e = await s.call("PetExtension.54_22", { type: 99, handler: "140912BK", i: 2 });
  assert.equal(e.find(([c]) => c === "2401")![1].boss, BK.foes[2].race);
  assert.equal(s.o.sihuang!.bk!.left![2], 2);
  // 史诗能量 bought to full: the 护符.
  assert.equal((await s.last("140912BK_bp", { i: 2, n: BK.energy + 1 })).r, 0, "more than it lacks");
  const x = s.o.xingbi!;
  assert.deepEqual(await s.last("140912BK_bp", { i: 2, n: BK.energy }), { r: 1, bn: [{ type: 8, id: BK.cards[2], num: 1 }] });
  assert.equal(s.o.xingbi, x - BK.energy * BK.energyPrice);
  assert.equal(s.o.items!["8"][String(BK.cards[2])], 1);
  assert.equal(s.o.items!["5"][String(BK.egg)], 1, "the egg once");
});

test("红莲羽朱雀: 10 rounds held, a 红莲羽朱雀 lent, 飓焰朱雀, 红莲羽朱雀 burning; 星币 and 通关券; 朱雀 evolved once all are done", async () => {
  const s = setup();
  s.o.xingbi = 5000;
  assert.deepEqual(await s.last("URF-140912_p"), { p: 0, t: 0, gp: 0 });
  const f0 = await s.call("PetExtension.54_22", { type: 99, handler: "URF-140912" });
  assert.equal(f0.find(([c]) => c === "2401")![1].boss, URF.foes[0].race);
  await s.call("PocketMonsterExtension.1404");
  assert.deepEqual(await s.last("URF-140912_bp"), { r: 1 });
  // Stage 1: the player's 亚比 is the 红莲羽朱雀 lent.
  const f1 = await s.call("PetExtension.54_22", { type: 99, handler: "URF-140912" });
  const view = f1.find(([c]) => c === "2303")![1];
  assert.equal(JSON.stringify(view).includes(`"r":${URF.lent.race}`) || JSON.stringify(view).includes(`"r":"${URF.lent.race}"`), true);
  await s.call("PocketMonsterExtension.1404");
  s.o.items!["2"] = { [URF.allTicket]: 1 };
  assert.deepEqual(await s.last("URF-140912_ust"), { r: 1 });
  assert.equal((await s.last("URF-140912_p")).p, URF.stages);
  // A 朱雀幼灵, once; evolved.
  assert.deepEqual(await s.last("URF-140912_gainPet"), { r: 1, bn: [] });
  assert.equal((await s.last("URF-140912_gainPet")).r, 0);
  const young = s.o.pets!.find((p) => p.race === URF.young)!;
  assert.equal((await s.last("URF-140912_evo", { pId: s.o.pets![0].id })).r, 0, "not a 朱雀");
  assert.equal((await s.last("URF-140912_evo", { pId: young.id })).r, 1);
  assert.equal(young.race, URF.evolved);
  assert.equal((await s.last("URF-140912_p")).p, URF.stages + 1);
  assert.equal((await s.last("URF-140912_bp")).r, 0);
});

test("玄皇挑战: three 元素 then 玄皇耀凌 (5 tries a day); 星币通关, 一键 before the last; 玄皇's egg once", async () => {
  const s = setup();
  s.o.xingbi = 5000;
  assert.deepEqual(await s.last("140926XHC_panel"), { p: 0, lt: XHC.tries });
  const f = await s.call("PetExtension.54_22", { type: 99, handler: "140926XHC_f" });
  assert.equal(f.find(([c]) => c === "2401")![1].boss, XHC.foes[0].race);
  await s.call("PocketMonsterExtension.1404");
  assert.deepEqual(await s.last("140926XHC_buypass"), { r: 1, bn: [] });
  assert.equal(s.o.xingbi, 5000 - XHC.pass[0]);
  assert.deepEqual(await s.last("140926XHC_buyonce"), { r: 1, bn: [{ type: 5, id: XHC.egg, num: 1 }] });
  assert.deepEqual(await s.last("140926XHC_panel"), { p: 4, lt: XHC.tries });
  assert.equal((await s.last("140926XHC_buypass")).r, 0);
  assert.match((await s.fight("140926XHC_f")).msg, /已经战胜/);
  assert.equal(s.o.items!["5"][String(XHC.egg)], 1);
});

test("玄皇挑战: the last 封印's tries a day", async () => {
  const s = setup();
  s.o.xingbi = 5000;
  for (let i = 0; i < 3; i++) assert.equal((await s.last("140926XHC_buypass")).r, 1);
  assert.equal((await s.last("140926XHC_buyonce")).r, 0, "not at the last");
  for (let i = 0; i < XHC.tries; i++) {
    assert.equal((await s.fight("140926XHC_f")).res, true);
    await s.call("PocketMonsterExtension.1404");
  }
  assert.match((await s.fight("140926XHC_f")).msg, /次数已经用完/);
  s.clock.day = "2014-08-09";
  assert.equal((await s.last("140926XHC_panel")).lt, XHC.tries);
});

test("断海流玄武: 抽取 a 试炼, 问答 or a fight or 星币; four, then the 终极试炼; a 玄武灵兽 becomes 断海流玄武 Lv1", async () => {
  const s = setup();
  s.o.xingbi = 5000;
  assert.deepEqual(await s.last("XWU-140926_p"), { p: 0, l: XWU.lotteries, gp: 0 });
  const done = () => [0, 1, 2, 3, 4, 5].filter((n) => (s.o.sihuang!.xwu!.p! & (1 << n)) !== 0).length;
  for (let k = 0; k < XWU.need; k++) {
    const { ti } = k < XWU.lotteries ? await s.last("XWU-140926_rt") : await s.last("XWU-140926_br");
    assert.ok(ti >= 0 && ti < XWU.trains);
    if (XWU.quiz.includes(ti)) await s.last("XWU-140926_pa", { w: true });
    else assert.deepEqual(await s.last("XWU-140926_bp"), { r: 1 });
    assert.equal(done(), k + 1);
  }
  assert.equal((await s.last("XWU-140926_p")).l, 0);
  // A 试炼 drawn and lost is to be drawn again.
  s.o.sihuang!.xwu!.ti = 1;
  const f1 = await s.call("PetExtension.54_22", { type: 99, handler: "XWU-140926" });
  assert.equal(f1.find(([c]) => c === "2401")![1].boss, XWU.foes[1].race);
  await s.call("PocketMonsterExtension.1404");
  assert.equal(s.o.sihuang!.xwu!.ti, undefined);
  // The 终极试炼: 断海流玄武 (lost, it stays).
  const f = await s.call("PetExtension.54_22", { type: 99, handler: "XWU-140926" });
  assert.equal(f.find(([c]) => c === "2401")![1].boss, XWU.last.race);
  await s.call("PocketMonsterExtension.1404");
  assert.match((await s.fight("XWU-140926")).out.find(([c]) => c === "2401") ? "fight" : "none", /fight/);
  await s.call("PocketMonsterExtension.1404");
  const x = s.o.xingbi!;
  assert.deepEqual(await s.last("XWU-140926_bp"), { r: 1 });
  assert.equal(s.o.xingbi, x - XWU.pass[XWU.final]);
  assert.deepEqual(await s.last("XWU-140926_gainPet"), { r: 1, bn: [] });
  const turtle = s.o.pets!.find((p) => p.race === XWU.from[0])!;
  turtle.level = 60;
  assert.equal((await s.last("XWU-140926_evo", { pId: turtle.id })).r, 1);
  assert.equal(turtle.race, XWU.evolved);
  assert.equal(turtle.level, 1);
  assert.equal((await s.last("XWU-140926_p")).p & (1 << 7), 1 << 7);
  assert.equal((await s.last("XWU-140926_evo", { pId: turtle.id })).r, 0);
});

test("凌天霸青龙: 新的力量 (a 凌天霸青龙 lent, 8 rounds), the 灵兽 beside the player, two 凌天霸青龙, the last; 通关券, 星币; 青龙 evolved", async () => {
  const s = setup();
  s.o.xingbi = 5000;
  assert.deepEqual(await s.last("140822GDEE_panel"), { p: 0, lts: [-1, -1, 99, 99], gp: 0 });
  const f0 = await s.call("PetExtension.54_22", { type: 99, handler: "140822GDEE_f" });
  assert.equal(f0.find(([c]) => c === "2401")![1].boss, 2225);
  assert.ok(JSON.stringify(f0.find(([c]) => c === "2303")![1]).includes("2233"), "the 凌天霸青龙 lent");
  await s.call("PocketMonsterExtension.1404");
  assert.deepEqual(await s.last("140822GDEE_buypass"), { r: 1 });
  assert.equal(s.o.xingbi, 5000 - GDEE.pass[0]);
  assert.equal((await s.last("140822GDEE_lucky", { all: false })).r, 5, "no 通关券");
  s.o.items!["2"] = { [GDEE.tickets[1]]: 1 };
  assert.equal((await s.last("140822GDEE_lucky", { all: false })).r, 1);
  const f2 = await s.call("PetExtension.54_22", { type: 99, handler: "140822GDEE_f" });
  assert.equal(f2.find(([c]) => c === "2401")![1].boss, 2233);
  await s.call("PocketMonsterExtension.1404");
  assert.deepEqual((await s.last("140822GDEE_panel")).lts, [-1, -1, 98, 99]);
  assert.deepEqual(await s.last("140822GDEE_once"), { r: 1 });
  assert.equal(s.o.xingbi, 5000 - GDEE.pass[0] - GDEE.once[2]);
  assert.deepEqual(await s.last("140822GDEE_gainPet"), { r: 1, bn: [] });
  const young = s.o.pets!.find((p) => p.race === GDEE.young)!;
  assert.deepEqual(await s.last("140822GDEE_evo", { pid: young.id }), { suc: true });
  assert.equal(young.race, GDEE.evolved);
  assert.equal((await s.last("140822GDEE_panel")).p, 5);
});

test("天启四皇: a page's 御天四皇 clothes once its pair is had, once", async () => {
  const s = setup();
  assert.equal((await s.last("140808FKC_take", { i: 1 })).suc, false);
  s.o.pets!.push(makePet(tables, 2224, 40, "d", 11), makePet(tables, 2233, 40, "d", 12));
  assert.deepEqual(await s.last("140808FKC_take", { i: 1 }), { suc: true, bn: [{ type: 0, id: 3331, num: 1 }, { type: 0, id: 3330, num: 1 }] });
  assert.equal(s.o.items!["0"]["3331"], 1);
  assert.equal((await s.last("140808FKC_take", { i: 1 })).suc, false, "once");
  assert.equal((await s.last("140808FKC_panel")).t, 2);
});
