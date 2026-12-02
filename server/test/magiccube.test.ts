import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles } from "../src/game/sfs2013/battle.ts";
import { BLUE, CUBE, GREEN, ORANGE, RED, WHITE, YELLOW, cubeCounts, cubeLevel, installMagicCube, type CubeOwner } from "../src/game/sfs2013/magiccube.ts";
import { makePet, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

function harness(roll = 0.4) {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, handlers } as unknown as World;
  const o: CubeOwner = { id: 10001, name: "小奥拉", score: 0 } as CubeOwner;
  o.pets = [makePet(tables, 9, 100, "d", 1)];
  const rng = { roll };
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => "2012-12-20", rng: () => 0.99, now: () => 1 });
  installMagicCube(world, {
    load: async () => o,
    save: async () => {},
    tables: async () => tables,
    wild: async () => ({ aixiscene1: [{ raceId: 43, common: 1 }] }),
    rng: () => rng.roll,
  });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: [string, Record<string, any>][] = [];
    const ctx = { params, world, player: { name: o.name, room: { name: "mazecube" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const get = (out: [string, Record<string, any>][], cmd: string) => out.find(([c]) => c === cmd)?.[1];
  return { o, call, get, rng };
}
const X = "MagicCubicExtension.";

test("魔方迷宫: the nine 方块 by color, 白色 to choose again, 绿 up, 红 down, 蓝 a 礼盒", async () => {
  const h = harness();
  assert.deepEqual(h.get(await h.call(`${X}90_5`), "90_5"), { max: 1, cur: 1 });
  assert.equal(h.get(await h.call(`${X}90_1`, { floor: 11 }), "90_1")!.suc, false, "not reached");
  assert.equal(h.get(await h.call(`${X}90_1`, { floor: 1 }), "90_1")!.suc, true);
  const info = h.get(await h.call(`${X}90_2`), "90_2")!;
  assert.deepEqual(info, { floor: 1, info: cubeCounts(1).join(",") });
  const tiles = h.o.magiccube!.floor!.tiles;
  assert.equal(tiles.length, 9);
  // A white one is nothing: choose again.
  const white = tiles.indexOf(WHITE);
  assert.equal(h.get(await h.call(`${X}90_3`, { index: white }), "90_3")!.color, WHITE);
  const green = tiles.indexOf(GREEN);
  assert.equal(h.get(await h.call(`${X}90_3`, { index: green }), "90_3")!.color, GREEN);
  assert.equal(h.get(await h.call(`${X}90_3`, { index: tiles.indexOf(BLUE) }), "90_3")!.color, WHITE, "one a 宫");
  await h.call(`${X}90_4`, { index: green, raceId: 0 });
  assert.deepEqual(h.get(await h.call(`${X}90_5`), "90_5"), { max: 2, cur: 2 });
  await h.call(`${X}90_2`);
  const t2 = h.o.magiccube!.floor!.tiles;
  const red = t2.indexOf(RED);
  await h.call(`${X}90_3`, { index: red });
  await h.call(`${X}90_4`, { index: red, raceId: 0 });
  assert.equal(h.o.magiccube!.cur, 1, "红: back a 宫");
  await h.call(`${X}90_2`);
  const blue = h.o.magiccube!.floor!.tiles.indexOf(BLUE);
  await h.call(`${X}90_3`, { index: blue });
  const gift = h.get(await h.call(`${X}90_4`, { index: blue, raceId: 0 }), "90_4")!;
  assert.deepEqual(gift.bn[0], { type: 100, id: -1, num: 60 });
  assert.equal(h.o.score, 60);
  assert.equal(h.o.magiccube!.cur, 2);
});

test("魔方迷宫: 黄色 a battle at the 宫's level; from the 31st 宫 红发战灵 Lv70 and its 亚比蛋", async () => {
  const h = harness(0.1);
  h.o.magiccube = { max: 31, cur: 31 };
  await h.call(`${X}90_1`, { floor: 0 });
  assert.deepEqual(h.get(await h.call(`${X}90_2`), "90_2"), { floor: 31, info: "2,1,2,0,3,1" }, "the 31st 宫 as 4399's video shows it");
  const f = h.o.magiccube!.floor!;
  const orange = f.tiles.indexOf(ORANGE);
  const shown = h.get(await h.call(`${X}90_3`, { index: orange }), "90_3")!;
  assert.deepEqual(shown, { color: ORANGE, raceId: CUBE.redHair.race, canCatch: false });
  const start = h.get(await h.call(`${X}90_4`, { index: orange, raceId: shown.raceId }), "2303")!;
  assert.ok(start, "the battle begins");
  assert.equal(cubeLevel(31), 70);
  // Won (the battle settled as the server settles it).
  let end: Record<string, any> | undefined;
  for (let n = 0; n < 60 && !end; n++) {
    h.o.pets![0].hp = 9999;
    for (const s of h.o.pets![0].skills) s.pp = s.max;
    const sk = h.o.pets![0].skills.reduce((a, b) => ((tables.pm.skills[String(b.id)]?.p ?? 0) > (tables.pm.skills[String(a.id)]?.p ?? 0) ? b : a));
    end = h.get(await h.call("PocketMonsterExtension.1401", { skillId: sk.id }), "2403");
  }
  assert.equal(end?.isWin, true);
  assert.equal(h.o.items?.["5"]?.[String(CUBE.redHair.egg)], 1, "红发战灵亚比蛋");
  assert.equal(h.o.magiccube!.cur, 32);
  // 黄色 elsewhere: a common wild 亚比.
  const h2 = harness(0.9);
  await h2.call(`${X}90_2`);
  const y = h2.o.magiccube!.floor!.tiles.indexOf(YELLOW);
  assert.equal(h2.get(await h2.call(`${X}90_3`, { index: y }), "90_3")!.raceId, 43);
});
