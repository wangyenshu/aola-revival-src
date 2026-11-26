import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { HOLYAREA, installHolyarea, type HolyareaOwner } from "../src/game/sfs2013/holyarea.ts";
import { makePet, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

function setup() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {} } as unknown as World;
  const o: HolyareaOwner = { id: 10001, name: "小奥拉", xingbi: 1000, score: 0, items: {} } as HolyareaOwner;
  o.pets = [makePet(tables, 1300, 100, "d", 1), makePet(tables, 1300, 100, "d", 2)];
  const clock = { day: "2014-05-09", now: 1_000_000 };
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => clock.day, rng: () => 0.5 });
  installHolyarea(world, {
    load: async () => o, save: async () => {}, today: () => clock.day, rng: () => 0.99, tables: async () => tables, now: () => clock.now,
    givePet: async (w, race, level, adjust) => {
      const pet = makePet(tables, race, level, "d", 99);
      adjust?.(pet);
      w.pets!.push(pet);
      return [["givePet", { race, level }]];
    },
  });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, player: { name: o.name, room: { name: "holyarea1" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const last = async (cmd: string, params: Record<string, unknown> = {}) => (await call(`HolidayExtension.${cmd}`, params)).at(-1)![1] as Record<string, any>;
  return { o, clock, call, last };
}

test("盼达博士的心愿: 10 数码能源石 a day; each 1–3 能源 to an area and its 奖品 on the way; the rest for 星币; all 250, the egg", async () => {
  const s = setup();
  assert.deepEqual(await s.last("PandaDoc_1"), { prg: [0, 0, 0, 0], f: false, flag: 0 });
  assert.equal(s.o.items!["2"]["1276"], 10);
  // rng 0.99: 3 能源 a stone; the second reaches 信息塔's 5 (摇摇果实×2).
  assert.deepEqual(await s.last("PandaDoc_2", { id: 0 }), { c: 3, bn: [] });
  assert.deepEqual(await s.last("PandaDoc_2", { id: 0 }), { c: 3, bn: [{ type: 2, id: 419, num: 2 }] });
  assert.equal(s.o.items!["2"]["1276"], 8);
  await s.last("PandaDoc_1");
  assert.equal(s.o.items!["2"]["1276"], 8, "once a day");
  s.clock.day = "2014-05-10";
  await s.last("PandaDoc_1");
  assert.equal(s.o.items!["2"]["1276"], 10, "made up to 10");
  // The rest of 信息塔 (24 能源) for 48 星币: 特防果实×3, 20000 晶币, 性格改造-特攻.
  const r = await s.last("PandaDoc_3", { id: 0, num: 24 });
  assert.deepEqual(r, { res: 1, bn: [{ type: 2, id: 528, num: 3 }, { type: 100, id: -1, num: 20000 }, { type: 2, id: 416, num: 1 }] });
  assert.equal(s.o.xingbi, 1000 - 48);
  assert.equal(s.o.score, 20000);
  assert.equal((await s.last("PandaDoc_2", { id: 0 })).c, 0, "信息塔 done");
  assert.equal((await s.last("PandaDoc_4")).bn.length, 0, "not yet");
  s.o.xingbi = 10000;
  for (const id of [1, 2, 3]) assert.equal((await s.last("PandaDoc_3", { id })).res, 1);
  assert.equal(s.o.items!["8"]["449"], 1, "研究中心's 盼达巨炮");
  assert.equal(s.o.items!["2"]["681"], 1, "净水站's 万众天赋果");
  assert.deepEqual(await s.last("PandaDoc_4"), { bn: [{ type: 5, id: HOLYAREA.panda.egg, num: 1 }] });
  assert.deepEqual(await s.last("PandaDoc_4"), { bn: [] }, "once");
  assert.deepEqual(await s.last("PandaDoc_5", { id: 1 }), { res: 1, bn: [{ type: 8, id: 451, num: 1 }] });
  assert.equal((await s.last("PandaDoc_5", { id: 1 })).res, 0, "bought");
  assert.deepEqual(await s.last("PandaDoc_1"), { prg: [30, 45, 75, 100], f: true, flag: 2 });
});

test("斗士豪达: 奥拉奇遇 answered, then the fights in turn (five tries a day) or 星币; the last won, its egg", async () => {
  const s = setup();
  const C = "140509FighterHaoDa_";
  assert.deepEqual(await s.last(C + "panel"), { p: 0, lt: 5 });
  assert.equal(((await s.call("PetExtension.54_22", { type: 99, handler: C + "f" })).find(([c]) => c === "54_22")![1] as any).res, false, "not before the questions");
  assert.deepEqual(await s.last(C + "answer"), { suc: true });
  assert.deepEqual(await s.last(C + "answer"), { suc: false });
  const start = await s.call("PetExtension.54_22", { type: 99, handler: C + "f" });
  assert.equal((start.find(([c]) => c === "54_22")![1] as any).res, true);
  assert.deepEqual(await s.last(C + "panel"), { p: 1, lt: 4 });
  await s.call("PocketMonsterExtension.1404");
  assert.equal((await s.last(C + "buypass")).r, 1);
  assert.equal(s.o.xingbi, 1000 - HOLYAREA.haoda.prices[1]);
  assert.equal((await s.last(C + "buypass")).r, 1);
  assert.equal((await s.last(C + "buypass")).r, 1);
  assert.equal(s.o.items!["5"]["2063"], 1);
  assert.deepEqual(await s.last(C + "panel"), { p: 4, lt: 4 });
  assert.equal((await s.last(C + "buypass")).r, 0);
});

test("数码迷城大冒险: five times a day (five more for 星币); 2 实验室奖章 a floor passed and for the hidden 奖励; 兰斯's egg and 装备 once, 果实 three a day", async () => {
  const s = setup();
  const M = "140509DM_";
  const medals = () => s.o.items!["2"]?.["1274"] ?? 0;
  assert.deepEqual(await s.last(M + "main"), { t: 5, b: 5 });
  assert.deepEqual(await s.last(M + "start", { i: 1, l: 0 }), { suc: false }, "floor 0 first");
  assert.deepEqual(await s.last(M + "start", { i: 0, l: 0 }), { suc: true });
  assert.equal((await s.last(M + "bonus")).bn[0].num, 2);
  assert.deepEqual(await s.last(M + "bonus"), { bn: [] }, "once a time");
  assert.deepEqual(await s.last(M + "start", { i: 1, l: 0 }), { suc: true });
  assert.deepEqual(await s.last(M + "start", { i: 2, l: 0 }), { suc: true });
  assert.deepEqual(await s.last(M + "end", { p: true }), { bn: [{ type: 2, id: 1274, num: 6 }] });
  assert.equal(medals(), 8);
  assert.deepEqual(await s.last(M + "start", { i: 0, l: 0 }), { suc: true });
  assert.deepEqual(await s.last(M + "end", { p: false }), { bn: [] }, "left on floor 0");
  assert.deepEqual(await s.last(M + "main"), { t: 3, b: 5 });
  assert.equal((await s.last(M + "buyT")).r, 1);
  assert.deepEqual(await s.last(M + "main"), { t: 4, b: 4 });
  assert.equal(s.o.xingbi, 990);
  assert.equal((await s.last(M + "e", { i: 0 })).r, 0, "30 asked");
  assert.deepEqual(await s.last(M + "buyTo", { n: 22 }), { r: 1, bn: [{ type: 2, id: 1274, num: 22 }] });
  assert.equal(s.o.xingbi, 990 - 66);
  assert.deepEqual(await s.last(M + "e", { i: 0 }), { r: 1, bn: [{ type: 5, id: 2068, num: 1 }] });
  assert.equal((await s.last(M + "e", { i: 0 })).r, -1, "once");
  s.o.items!["2"]["1274"] = 100;
  for (let k = 0; k < 3; k++) assert.equal((await s.last(M + "e", { i: 5 })).r, 1);
  assert.equal((await s.last(M + "e", { i: 5 })).r, -1, "three a day");
  assert.deepEqual(await s.last(M + "ep"), { t: [0, 1, 1, 1, 1, 0, 3] });
  assert.equal(s.o.items!["2"]["527"], 9);
});

test("艾恩皇子的复国之路: 序章's fight, 次章's 特训, 间章's 搜集 (ten a day, 3 of each 能量) for 艾恩's egg, 终章's three waves; an 艾恩 raised to the level allowed", async () => {
  const s = setup();
  const K = "KingBack140501_";
  assert.deepEqual(await s.last(K + "p"), { p: 0, lv: 0, lc: 0, l: 10, c: [0, 0, 0], ln: 3 });
  const start = await s.call("PetExtension.54_22", { type: 99, handler: K + "jy" });
  assert.equal((start.find(([c]) => c === "54_22")![1] as any).res, true);
  await s.call("PocketMonsterExtension.1404");
  assert.equal((await s.last(K + "ebh")).r, false, "not 间章 yet");
  s.o.holyarea!.prince!.p = 1; // 序章 won
  assert.deepEqual(await s.last(K + "rsw", { r: true }), { bn: [{ type: 8, id: 378, num: 1 }] });
  assert.deepEqual(await s.last(K + "rsw", { r: true }), { bn: [] }, "once");
  assert.equal((await s.last(K + "p")).lv, 30);
  for (let i = 0; i < 9; i++) assert.equal((await s.last(K + "ebh")).r, true);
  assert.deepEqual((await s.last(K + "p")).c, [27, 27, 27]);
  assert.equal((await s.last(K + "ebh")).r, true);
  assert.equal(s.o.items!["5"]["2048"], 1, "艾恩's egg");
  assert.equal(s.o.items!["8"]["382"], 1, "艾恩皇家护盾");
  assert.deepEqual(await s.last(K + "p"), { p: 3, lv: 60, lc: 0, l: 0, c: [30, 30, 30], ln: 3 });
  // An 艾恩 Lv10 raised to 60 (it grows into 艾恩 at 40).
  s.o.pets!.push(makePet(tables, 2048, 10, "d", 3));
  assert.deepEqual(await s.last(K + "lu", { p: 3 }), { r: true });
  assert.equal(s.o.pets![2].level, 60);
  assert.equal(s.o.pets![2].race, 2049);
  assert.deepEqual(await s.last(K + "lu", { p: 3 }), { r: false }, "already there");
  const jm = await s.call("PetExtension.54_22", { type: 99, handler: K + "jm" });
  assert.equal((jm.find(([c]) => c === "54_22")![1] as any).res, true);
});

test("极影艾恩: its game's 极影之力 to each 试炼's mark (a wait after the third), the 试炼 for 星币 or won, then 极影艾恩 for an 艾恩", async () => {
  const s = setup();
  const E = "140509AynEvo_";
  assert.deepEqual(await s.last(E + "panel"), { lt: 10, p: 0, st: 0, got: false, cd: 0 });
  assert.deepEqual(await s.last(E + "submit", { e: 300, m: 200, p: 12 }), { p: 12 });
  assert.equal(s.o.score, 200);
  assert.deepEqual(await s.last(E + "submit", { e: 0, m: 0, p: 20 }), { p: 13 }, "to the first mark");
  assert.equal((await s.last(E + "panel")).cd, 0);
  assert.deepEqual(await s.last(E + "submit", { e: 0, m: 0, p: 9 }), { p: 0 }, "the 试炼 first");
  assert.deepEqual(await s.last(E + "panel"), { lt: 7, p: 25, st: 0, got: false, cd: 180 });
  assert.equal((await s.last(E + "buycd")).r, 1);
  assert.equal(s.o.xingbi, 995);
  assert.deepEqual(await s.last(E + "buypass"), { r: 1, bn: [{ type: 100, id: -1, num: 5000 }, { type: 101, id: -1, num: 10000 }] });
  assert.equal(s.o.xingbi, 980);
  const f = await s.call("PetExtension.54_22", { type: 99, handler: E + "f" });
  assert.equal((f.find(([c]) => c === "54_22")![1] as any).res, false, "极影之力 short of 60");
  s.o.holyarea!.ayn!.p = 60;
  assert.equal((await s.last(E + "buypass")).bn.length, 4, "极影艾恩's blue cards");
  assert.equal(s.o.items!["8"]["461"], 1);
  s.o.holyarea!.ayn!.p = 100;
  assert.equal((await s.last(E + "buypass")).r, 1);
  assert.deepEqual(await s.last(E + "getpet"), { suc: false, bn: [] }, "no 艾恩");
  s.o.pets!.push(makePet(tables, 2049, 55, "d", 5));
  assert.deepEqual(await s.last(E + "getpet"), { suc: true, bn: [] });
  assert.deepEqual(s.o.pets!.map((p) => p.race).slice(-2), [2049, 2070], "the 艾恩 kept");
  assert.equal(s.o.pets!.at(-1)!.level, 55);
  assert.equal((await s.last(E + "getpet")).suc, false, "once");
});

test("圣纹艾恩: 飞翔的艾恩's 昼夜灵力 (20 a game, 100 in all); from 50 the 圣纹爆发 for one with an 艾恩, its level and 天赋 by the 灵力", async () => {
  const s = setup();
  const SW = "140516HolyAyn_";
  assert.deepEqual(await s.last(SW + "panel"), { p: 0, got: false });
  assert.deepEqual(await s.last(SW + "submit", { p: 35 }), { p: 20, f: false });
  assert.deepEqual(await s.last(SW + "submit", { p: 12 }), { p: 12, f: false });
  assert.deepEqual(await s.last(SW + "pet"), { suc: false, bn: [] }, "32: short of 50");
  for (let i = 0; i < 4; i++) await s.last(SW + "submit", { p: 20 });
  assert.deepEqual(await s.last(SW + "panel"), { p: 100, got: false });
  assert.deepEqual(await s.last(SW + "submit", { p: 20 }), { p: 0, f: true });
  assert.deepEqual(await s.last(SW + "pet"), { suc: false, bn: [] }, "no 艾恩");
  s.o.pets!.push(makePet(tables, 2048, 30, "d", 7));
  assert.deepEqual(await s.last(SW + "pet"), { suc: true, bn: [] });
  const pet = s.o.pets!.at(-1)!;
  assert.equal(pet.race, 2079);
  assert.equal(pet.level, 80);
  assert.deepEqual(pet.iv, [55, 55, 55, 45, 45, 45]);
  assert.equal((await s.last(SW + "pet")).suc, false, "once");
});

test("天极宝藏洞: five times a day; the 石台's 亚比 for 宝石之力, 石板 for 宝石 and BOSS能量, the BOSS for 珍贵宝石 and the way down; the 兑换", async () => {
  const s = setup();
  const HC = "140516Hole_";
  assert.deepEqual(await s.last(HC + "panel"), { t: 5, b: 5 });
  assert.deepEqual(await s.last(HC + "open", { i: 0 }), { suc: false, b: 0, bn: [] }, "not in the 洞");
  assert.deepEqual(await s.last(HC + "start"), { suc: true });
  assert.deepEqual(await s.last(HC + "open", { i: 0 }), { suc: false, b: 0, bn: [] }, "no 黄宝石之力");
  const f = await s.call("PetExtension.54_22", { type: 99, handler: "140516Hole", i: 3 });
  assert.equal((f.find(([c]) => c === "54_22")![1] as any).res, false, "no BOSS yet");
  const run = s.o.holyarea!.cave!.run!;
  run.power = [4, 2, 2]; // the 石台 won
  assert.deepEqual(await s.last(HC + "open", { i: 0 }), { suc: true, b: 1, bn: [{ type: 2, id: 1278, num: 2 }] });
  assert.equal((await s.last(HC + "open", { i: 0 })).suc, false, "broken");
  assert.equal((await s.last(HC + "open", { i: 1 })).suc, true);
  assert.equal((await s.last(HC + "open", { i: 3 })).suc, true);
  assert.equal(run.energy, 3);
  assert.deepEqual(await s.last(HC + "next"), { r: 0 }, "the BOSS first");
  const b = await s.call("PetExtension.54_22", { type: 99, handler: "140516Hole", i: 3 });
  assert.equal((b.find(([c]) => c === "54_22")![1] as any).res, true, "伊莎女王");
  await s.call("PocketMonsterExtension.1404");
  run.boss = true;
  assert.deepEqual(await s.last(HC + "next"), { r: 2 });
  assert.equal(s.o.holyarea!.cave!.run!.floor, 1);
  assert.deepEqual(s.o.holyarea!.cave!.run!.power, [0, 0, 0]);
  // The 兑换: 高级摇摇果实×2 for 10 黄 twice a day; 水魔将卡加's egg once.
  s.o.items!["2"]["1278"] = 30;
  assert.deepEqual(await s.last(HC + "ex", { i: 1 }), { r: 1, bn: [{ type: 2, id: 664, num: 2 }] });
  assert.equal((await s.last(HC + "ex", { i: 0 })).r, 0, "绿 and 红 short");
  assert.deepEqual(await s.last(HC + "buyTo", { n: "0:15:15:0" }), { r: 1, bn: [{ type: 2, id: 1280, num: 15 }, { type: 2, id: 1279, num: 15 }] });
  assert.equal(s.o.xingbi, 1000 - 60);
  assert.deepEqual(await s.last(HC + "ex", { i: 0 }), { r: 1, bn: [{ type: 5, id: 2077, num: 1 }] });
  assert.equal((await s.last(HC + "ex", { i: 4 })).r, 900, "lost");
  assert.deepEqual(await s.last(HC + "ep"), { t: [0, 1, 2, 2, 1, 1] });
});

test("天极鲸: 皓月之眼, 曜日之眼 and 天极鲸 in turn, five tries a day, or 星币; the last, 小天鲸's egg", async () => {
  const s = setup();
  const WC = "140516Whale_";
  assert.deepEqual(await s.last(WC + "panel"), { i: 0, t: 5 });
  // 皓月之眼 is a team's battle (剑帝修纳 beside the player): passed for 星币 here.
  assert.equal((await s.last(WC + "buy")).r, 1);
  assert.equal(s.o.xingbi, 1000 - 48);
  const g = await s.call("PetExtension.54_22", { type: 99, handler: "140516Whale" });
  assert.equal((g.find(([c]) => c === "54_22")![1] as any).res, true, "曜日之眼");
  await s.call("PocketMonsterExtension.1404");
  assert.equal((await s.last(WC + "buy")).r, 1);
  assert.equal((await s.last(WC + "buy")).r, 1);
  assert.equal(s.o.items!["5"]["2075"], 1);
  assert.deepEqual(await s.last(WC + "panel"), { i: 3, t: 4 });
  assert.equal((await s.last(WC + "buy")).r, 0);
});

test("荒之雪原大冒险: five times a day; 5 雪冰晶 a 封印's game, its rows for 冰原石碎片, all five the 封印 open; its 亚比, then 云空战骑; the 抽奖, the egg, the buys", async () => {
  const s = setup();
  const SC = "SnowLand_";
  const fight = async (id: number) => ((await s.call("PetExtension.54_22", { type: 99, handler: "SnowLand", id })).find(([c]) => c === "54_22")![1] as any).res;
  assert.deepEqual(await s.last(SC + "1"), { left: 5 });
  await s.last(SC + "2");
  assert.deepEqual(await s.last(SC + "1"), { left: 4 });
  assert.deepEqual(await s.last(SC + "7"), { flag: 0, flag2: 0 });
  assert.deepEqual(await s.last(SC + "3", { id: 1 }), { res: 2 }, "no 雪冰晶");
  assert.equal(await fight(1), false, "封印 closed");
  s.o.items!["2"] = { "1304": 7 };
  assert.deepEqual(await s.last(SC + "3", { id: 1 }), { res: 1 });
  assert.equal(s.o.items!["2"]["1304"], 2);
  assert.deepEqual(await s.last(SC + "4", { count: 3 }), { count: 3, bn: [{ type: 2, id: 1287, num: 3 }] });
  assert.deepEqual(await s.last(SC + "4", { count: 5 }), { count: 0, bn: [] }, "no game on");
  assert.deepEqual(await s.last(SC + "7"), { flag: 0, flag2: 0 }, "three rows: still closed");
  s.o.items!["2"]["1304"] = 5;
  await s.last(SC + "3", { id: 1 });
  assert.deepEqual(await s.last(SC + "4", { count: 9 }), { count: 5, bn: [{ type: 2, id: 1287, num: 5 }] });
  assert.deepEqual(await s.last(SC + "7"), { flag: 2, flag2: 0 });
  assert.deepEqual(await s.last(SC + "3", { id: 1 }), { res: 0 }, "open");
  assert.equal(await fight(4), false, "云空战骑 after the four");
  assert.equal(await fight(1), true, "魔大将");
  await s.call("PocketMonsterExtension.1404");
  s.o.holyarea!.snow!.wins = 15;
  assert.equal(await fight(1), false, "beaten");
  assert.equal(await fight(4), true, "云空战骑");
  await s.call("PocketMonsterExtension.1404");
  await s.last(SC + "2");
  assert.deepEqual(await s.last(SC + "7"), { flag: 0, flag2: 0 }, "closed again at each time");
  // The 抽奖 (rng 0.99: the last kept, 初级加速饲料), the egg, the buys.
  assert.deepEqual(await s.last(SC + "5"), { index: -1, bn: [] }, "8 碎片");
  s.o.items!["2"]["1287"] = 10;
  assert.deepEqual(await s.last(SC + "5"), { index: 7, bn: [{ type: 13, id: 5, num: 1 }] });
  assert.equal(s.o.items!["13"]["5"], 1);
  assert.equal(s.o.items!["2"]["1287"], undefined);
  assert.deepEqual(await s.last(SC + "6"), { bn: [] });
  assert.deepEqual(await s.last(SC + "8", { id: 1, num: 20 }), { res: 1 });
  assert.equal(s.o.xingbi, 1000 - 160);
  assert.deepEqual(await s.last(SC + "6"), { bn: [{ type: 5, id: 2087, num: 1 }] });
  assert.equal(s.o.items!["5"]["2087"], 1);
  assert.deepEqual(await s.last(SC + "8", { id: 0, num: 99 }), { res: 1 });
  assert.equal(s.o.xingbi, 1000 - 160 - 198);
  assert.deepEqual(await s.last(SC + "8", { id: 0, num: 100 }), { res: 0 });
  s.o.xingbi = 1;
  assert.deepEqual(await s.last(SC + "8", { id: 0, num: 1 }), { res: 101 });
});

test("烈魄——剑魄之炼: 剑之试炼 drawn (five minutes between), won or passed for 星币; 苏醒之力 bought; 晶币 and 经验 at 20 and 60, 烈魄's egg at 100 and each day after", async () => {
  const s = setup();
  const LC = "SoulBlade_";
  assert.deepEqual(await s.last(LC + "1"), { egg: 0, count: 0, done: false, flag: 0, cd: 0 });
  // rng 0.99: 剑之魂.
  assert.deepEqual(await s.last(LC + "2"), { id: 2, cd: 300 });
  assert.deepEqual(await s.last(LC + "3"), { count: 0 }, "剑之魂 is a fight");
  const f = await s.call("PetExtension.54_22", { type: 99, handler: "SoulBlade" });
  assert.equal((f.find(([c]) => c === "54_22")![1] as any).res, true, "烈魄");
  await s.call("PocketMonsterExtension.1404");
  assert.deepEqual(await s.last(LC + "4"), { res: 1, count: 20 });
  assert.equal(s.o.xingbi, 1000 - 20);
  assert.deepEqual(await s.last(LC + "4"), { res: 0, count: 0 }, "none drawn");
  s.clock.now += 60_000;
  assert.equal((await s.last(LC + "1")).cd, 240);
  assert.deepEqual(await s.last(LC + "5"), { res: 1, num: 4 });
  assert.equal(s.o.xingbi, 1000 - 24);
  s.o.holyarea!.liepo!.trial = 1;
  assert.deepEqual(await s.last(LC + "3", { count: 30 }), { count: 15 }, "15 at most");
  assert.deepEqual(await s.last(LC + "6"), { egg: 0, bn: [{ type: 100, id: -1, num: 4000 }, { type: 101, id: -1, num: 15000 }] });
  assert.deepEqual(await s.last(LC + "6"), { egg: 0, bn: [] }, "taken");
  assert.deepEqual(await s.last(LC + "7", { num: 99 }), { res: 1 });
  assert.equal(s.o.xingbi, 1000 - 24 - 130, "65 to fill it");
  const b = await s.last(LC + "6");
  assert.deepEqual(b, { egg: 1, bn: [{ type: 100, id: -1, num: 8000 }, { type: 101, id: -1, num: 30000 }, { type: 5, id: 2085, num: 1 }] });
  assert.deepEqual(await s.last(LC + "1"), { egg: 1, count: 100, done: true, flag: 7, cd: 0 });
  s.clock.day = "2014-05-10";
  assert.deepEqual(await s.last(LC + "1"), { egg: 0, count: 100, done: true, flag: 3, cd: 0 }, "the egg again");
  assert.deepEqual(await s.last(LC + "6"), { egg: 1, bn: [{ type: 5, id: 2085, num: 1 }] });
  assert.equal(s.o.items!["5"]["2085"], 2);
  assert.deepEqual(await s.last(LC + "7", { num: 1 }), { res: 0 }, "full");
});
