import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { installLingShou, LSG, lordBoss, type LsgOwner } from "../src/game/sfs2013/lingshou.ts";
import { makePet, statsOf, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;
const pm = tables.pm as { species: Record<string, { s: number[] }> };
pm.species["3"] = { ...pm.species["3"], s: [999, 999, 999, 999, 999, 999] };

function setup() {
  let day = "2013-03-08";
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers } as unknown as World;
  const o: LsgOwner = { id: 10001, name: "小奥拉", xingbi: 1000, items: {} } as LsgOwner;
  const lead = makePet(tables, 3, 100, "d", 1);
  lead.hp = statsOf(lead, tables)[0];
  o.pets = [lead];
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => day, rng: () => 0.5, now: () => 0 });
  installLingShou(world, { load: async () => o, save: async () => {}, today: () => day });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, player: { name: o.name, room: { name: "temple18" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const get = (out: Msg[], cmd: string) => out.find(([c]) => c === cmd)?.[1] as Record<string, any> | undefined;
  const state = async () => get(await call("HolidayExtension.LSG0305-1"), "LSG0305-1")!;
  const buy = async (id: number) => get(await call("HolidayExtension.LSG0305-2", { id }), "LSG0305-2")!.buyR;
  const fight = async (id: number) => {
    const start = await call("PetExtension.54_22", { type: 99, handler: "holiday.LSGAct", id });
    if (get(start, "54_22")?.res === false) return start;
    let end: Record<string, any> | undefined;
    for (let n = 0; n < 40 && !end; n++) {
      const sk = o.pets![0].skills.find((k) => (tables.pm.skills[String(k.id)]?.p ?? 0) > 0)!;
      end = get(await call("PocketMonsterExtension.1401", { skillId: sk.id }), "2403");
    }
    return [["2403", end!]] as Msg[];
  };
  return { o, get, state, buy, fight, next: () => (day = "2013-03-09") };
}

test("灵兽宫主: a 分身 beaten for the day; the 宫主 beaten: its egg, then the 终极试炼 for 苍穹瞬光", async () => {
  const s = setup();
  assert.deepEqual(await s.state(), { hc: false, buy: false, fs: false, fl: 0, c: 0, fc: 0 });
  assert.equal(s.get(await s.fight(0), "2403")?.isWin, true);
  assert.deepEqual([(await s.state()).fl, (await s.state()).c], [1, 1]);
  assert.equal(s.get(await s.fight(4), "2403")?.isWin, true);
  assert.equal(s.o.items!["5"]["1479"], 1);
  assert.deepEqual(await s.state(), { hc: true, buy: false, fs: false, fl: 1, c: 2, fc: LSG.finalTries });
  assert.equal(s.get(await s.fight(5), "2403")?.isWin, true);
  assert.equal(s.o.items!["2"]["854"], 1);
  assert.equal((await s.state()).fs, true);
  // The next day the 分身 are to be beaten again.
  s.next();
  assert.deepEqual([(await s.state()).fl, (await s.state()).c], [0, 0]);
});

test("灵兽宫主: 星币力量 for a 分身, the 宫主 and the 终极试炼", async () => {
  const s = setup();
  assert.equal(await s.buy(5), 0);
  assert.equal(await s.buy(2), 1);
  assert.equal((await s.state()).fl, 4);
  assert.equal(await s.buy(4), 1);
  assert.equal(s.o.items!["5"]["1479"], 1);
  assert.equal(await s.buy(4), 0);
  assert.equal(await s.buy(5), 1);
  assert.deepEqual([s.o.xingbi, s.o.items!["2"]["854"]], [1000 - 30 - 300 - 80, 1]);
  s.o.xingbi = 10;
  assert.equal(await s.buy(0), 0);
});

test("灵兽宫主: the 守护 of the 分身 not beaten today; a 分身 once a day", async () => {
  assert.deepEqual(lordBoss(0), { upEvery: { every: 1, stats: ["eva", "atk", "satk", "def", "sdef"], delta: 1, words: "" }, healFrac: 0.1 });
  assert.deepEqual(lordBoss(1 | 2), { upEvery: { every: 1, stats: ["atk", "satk", "def", "sdef"], delta: 1, words: "" } });
  assert.deepEqual(lordBoss(15), {});
  const s = setup();
  assert.equal(s.get(await s.fight(1), "2403")?.isWin, true);
  const again = await s.fight(1);
  assert.equal(s.get(again, "54_22")?.res, false);
  assert.equal(s.get(again, "2303")?.msg, "你今天已经战胜这个灵兽分身了！");
  assert.equal((await s.state()).c, 1);
});
