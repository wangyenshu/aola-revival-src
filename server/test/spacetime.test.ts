import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { installExchanges } from "../src/game/sfs2013/exchanges.ts";
import { makePet, type PetOwner, type PetTables } from "../src/game/sfs2013/pets.ts";
import { towerCoins } from "../src/game/sfs2013/towerfloors.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

type Owner = PetOwner & { items?: Record<string, Record<string, number>>; score?: number; tower?: Record<string, unknown>; teamTower?: Record<string, unknown> };

function setup() {
  const handlers = new Map<string, XtHandler>();
  const world = {
    xt: (k: string, h: XtHandler) => (handlers.set(k, h), world),
    setUserVars: () => {},
    setUserVarOnce: () => {},
    handlers,
    online: () => undefined,
    player: () => undefined,
  } as unknown as World;
  const o: Owner = { id: 10001, name: "小奥拉", items: {}, score: 0, nextPetId: 5 } as Owner;
  o.pets = [makePet(tables, 3, 50, "d", 1)];
  const clock = { day: "2013-01-24" };
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => clock.day, rng: () => 0.5, now: () => 1_000_000 });
  installExchanges(world, {
    load: async () => o as never, save: async () => {}, tables: async () => tables,
    givePet: async () => [],
  });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, player: { name: o.name, room: { name: "spacetimeboss" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const last = async (key: string, params: Record<string, unknown> = {}) => (await call(key, params)).at(-1)![1] as Record<string, any>;
  /** The player on a floor whose 亚比 are all beaten. */
  const cleared = (f: number, team = false) => {
    const rec = { mf: f, cf: f, en: ["2"], alive: [false], chest: false };
    if (team) o.teamTower = rec;
    else o.tower = rec;
  };
  return { o, clock, call, last, cleared };
}

test("时空隧道's chests every fifth floor, as the videos show them (10 星耀碎片, 20 月耀碎片 besides); once a day", async () => {
  const s = setup();
  s.cleared(10);
  assert.deepEqual(await s.last("TowerExtension.56_11"), { re: true });
  const out = await s.call("TowerExtension.56_4");
  assert.deepEqual(out.at(-1)![1], { result: 1, list: [{ type: 2, id: 112, num: 1 }] });
  assert.ok(out.some(([c, b]) => c === "onAmountUpdated" && (b as { amount: string }).amount === "2_112_0_1"));
  assert.deepEqual(await s.last("TowerExtension.56_11"), { re: false }, "opened");
  assert.equal((await s.last("TowerExtension.56_4")).result, -3, "你今天已经领取过宝箱了");
  s.clock.day = "2013-01-25";
  assert.equal((await s.last("TowerExtension.56_4")).result, 1, "the next day");
  assert.equal(s.o.items!["2"]["112"], 2);

  s.cleared(20);
  assert.deepEqual((await s.last("TowerExtension.56_4")).list, [{ type: 2, id: 111, num: 1 }]);
  // 15: 2 中级亚比球, 3807 经验 (the 经验分配器's), 836 晶币.
  s.cleared(15);
  assert.deepEqual((await s.last("TowerExtension.56_4")).list, [{ type: 2, id: 67, num: 2 }, { type: 101, id: 0, num: 3807 }, { type: 100, id: 0, num: 836 }]);
  assert.equal((s.o as { helloExp?: number }).helloExp, 3807);
  s.cleared(40);
  assert.deepEqual((await s.last("TowerExtension.56_4")).list, [
    { type: 2, id: 68, num: 4 }, { type: 2, id: 162, num: 80 }, { type: 2, id: 219, num: 1 }, { type: 101, id: 0, num: 8807 }, { type: 100, id: 0, num: 3354 },
  ]);
  assert.equal(s.o.score, 836 + 3354);
  s.cleared(45);
  assert.deepEqual((await s.last("TowerExtension.56_4")).list, [{ type: 2, id: 482, num: 2 }, { type: 2, id: 68, num: 4 }, { type: 2, id: 162, num: 90 }]);
  // A floor not a BOSS厅's, or one still guarded.
  s.cleared(16);
  assert.deepEqual(await s.last("TowerExtension.56_11"), { re: false });
  assert.equal((await s.last("TowerExtension.56_4")).result, -1);
  s.o.tower = { mf: 30, cf: 30, en: ["2"], alive: [true], chest: false };
  assert.equal((await s.last("TowerExtension.56_4")).result, -1, "宝箱还被敌人守卫着");
});

test("时空隧道 in a team: a chest every fifth floor, floor / 5 时空碎片", async () => {
  const s = setup();
  s.cleared(5, true);
  assert.equal((await s.last("TeamTowerExtension.56_6_t")).ca, true);
  s.cleared(5, true);
  assert.deepEqual(await s.last("TeamTowerExtension.56_11_t"), { re: true });
  assert.deepEqual((await s.last("TeamTowerExtension.56_4_t")).list, [{ type: 2, id: 518, num: 1 }]);
  s.cleared(15, true);
  assert.deepEqual((await s.last("TeamTowerExtension.56_4_t")).list, [{ type: 2, id: 518, num: 3 }]);
});

test("时空隧道's floors as the videos show them: each icon a battle of its 亚比 one after another, the floor's level and 晶币; 45 floors", async () => {
  const s = setup();
  s.o.pets = [makePet(tables, 3, 100, "d", 1)];
  s.o.pets[0].iv = [62, 62, 62, 62, 62, 62];
  // Floor 11: two battles, 乌歌拉 at Lv68 and 飞天犬 at Lv64, 22 and 20 晶币.
  s.o.tower = { mf: 11, cf: 11, en: [], alive: [], chest: false };
  assert.deepEqual((await s.last("TowerExtension.56_2", { fl: 11 })).en, [{ raceId: "69" }, { raceId: "45" }]);
  assert.deepEqual((s.o.tower as { lv: number[] }).lv, [68, 64]);
  assert.deepEqual([towerCoins(11, 68), towerCoins(11, 64), towerCoins(14, 95), towerCoins(15, 100), towerCoins(31, 140)], [22, 20, 36, 38, 102]);
  s.o.tower = { mf: 40, cf: 40, en: [], alive: [], chest: false };
  const floor = await s.last("TowerExtension.56_2", { fl: 40 });
  assert.deepEqual(floor, { ca: true, en: [{ raceId: "238" }, { raceId: "96" }], cf: 40 });
  const rec = s.o.tower as { lv: number[]; en: string[] };
  assert.deepEqual(rec.en, ["238", "96,99,105"]);
  assert.deepEqual(rec.lv, [149, 149]);
  // The last floor is 45; a record beyond it is brought back to it.
  s.o.tower = { mf: 60, cf: 60, en: ["2"], alive: [false], chest: false };
  assert.deepEqual(await s.last("TowerExtension.56_1"), { mf: 45, cf: 45, mtf: 45, ctf: 45 });
  s.o.tower = { mf: 45, cf: 45, en: ["105"], alive: [false], chest: false };
  assert.equal((await s.last("TowerExtension.56_3")).result, -2, "the last floor");
  // Floor 40's second battle: 金刚库巴, then 火花龙 and 神武月, at Lv149.
  s.o.tower = { mf: 40, cf: 40, en: ["238", "96,99,105"], lv: [149, 149], alive: [true, true], chest: false };
  const out = await s.call("TowerExtension.56_5", { enId: 1 });
  const start = JSON.stringify(out.find(([c]) => c === "2303")![1]);
  assert.ok(start.includes("149"), "Lv149");
});

test("星耀 and 月耀's exchange (57_2): the suits once, the 亚比球, the 时空碎片's 经验, 晶币, clothes and 小冰铠亚比蛋", async () => {
  const s = setup();
  s.o.items = { "2": { "112": 7, "111": 1, "518": 40 } };
  assert.deepEqual(await s.last("SynthesizeExtension.57_2", { fi: 21, num: 1 }), { res: 1 });
  assert.deepEqual(s.o.items["0"], { "195": 1, "196": 1, "197": 1, "198": 1 });
  assert.equal(s.o.items["2"]["112"], 1);
  assert.equal((await s.last("SynthesizeExtension.57_2", { fi: 21 })).res, 6, "你已经拥有星耀套装或部分套件");
  assert.deepEqual(await s.last("SynthesizeExtension.57_2", { fi: 22 }), { res: 1 });
  assert.equal(s.o.items["2"]["67"], 1);
  assert.equal(s.o.items["2"]["112"], undefined);
  assert.equal((await s.last("SynthesizeExtension.57_2", { fi: 22 })).res, 0, "碎片不够");
  assert.equal((await s.last("SynthesizeExtension.57_2", { fi: 23 })).res, 0, "6 月耀碎片");
  assert.deepEqual(await s.last("SynthesizeExtension.57_2", { fi: 24 }), { res: 1 });
  assert.equal(s.o.items["2"]["68"], 1);
  // 时空碎片.
  const exp = s.o.pets![0].exp;
  assert.deepEqual(await s.last("SynthesizeExtension.57_2", { fi: 292 }), { res: 1 });
  assert.ok(s.o.pets![0].exp !== exp || s.o.pets![0].level > 50, "800 经验 to the first 亚比");
  assert.deepEqual(await s.last("SynthesizeExtension.57_2", { fi: 293 }), { res: 1 });
  assert.equal(s.o.score, 400);
  assert.deepEqual(await s.last("SynthesizeExtension.57_2", { fi: 304 }), { res: 1 });
  assert.equal((s.o.items["0"] as Record<string, number>)["1377"], 1);
  assert.equal((await s.last("SynthesizeExtension.57_2", { fi: 304 })).res, 3, "had already");
  assert.deepEqual(await s.last("SynthesizeExtension.57_2", { fi: 306 }), { res: 1 });
  assert.equal(s.o.items["5"]["898"], 1);
  assert.equal(s.o.items["2"]["518"], 40 - 3 - 3 - 6 - 16);
  assert.equal((await s.last("SynthesizeExtension.57_2", { fi: 999 })).res, 0);
});
