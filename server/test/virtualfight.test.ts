import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { VF, VF_PETS, VIRTUAL_FIGHT, installVirtualFight, vfPet, type VirtualFightOwner, type VirtualFightRow } from "../src/game/sfs2013/virtualfight.ts";
import { makePet, speciesOf, statsOf, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

function setup() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers } as unknown as World;
  const o = { id: 10001, name: "小奥拉", items: {} } as unknown as VirtualFightOwner;
  o.pets = [makePet(tables, 7, 5, "d", 1)];
  let rows: VirtualFightRow[] = [];
  let day = "2013-05-10";
  let now = 1_000_000;
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => day, rng: () => 0.5, now: () => now });
  installVirtualFight(world, {
    load: async () => o,
    save: async () => {},
    tables: async () => tables,
    today: () => day,
    now: () => now,
    rng: () => 0,
    board: { get: async () => rows, update: async (f) => (rows = f(rows)) },
  });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, player: { name: o.name, room: { name: "fightlab" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const get = (out: Msg[], cmd: string) => out.find(([c]) => c === cmd)?.[1] as Record<string, any> | undefined;
  const lab = async (cmd: string, params: Record<string, unknown> = {}) => get(await call(`LabExtension.${cmd}`, params), cmd) as Record<string, any>;
  /** The floor's battle, fought with each 亚比's strongest blow, the next sent when one falls. */
  const fight = async () => {
    const start = await call("PetExtension.54_22", { type: VIRTUAL_FIGHT });
    if (get(start, "54_22")?.res === false) return { refused: get(start, "2303")?.msg as string, end: undefined as Record<string, any> | undefined };
    let end: Record<string, any> | undefined;
    const team = o.virtualFight!.run!.team;
    let out = 0;
    for (let n = 0; n < 200 && !end; n++) {
      const [, skills] = VF_PETS[team[out] - 1];
      const sk = skills.reduce((a, k) => ((tables.pm.skills[String(k)]?.p ?? 0) > (tables.pm.skills[String(a)]?.p ?? 0) ? k : a));
      const res = await call("PocketMonsterExtension.1401", { skillId: sk });
      end = get(res, "2403");
      if (!end && get(res, "2422")) {
        out++;
        await call("PocketMonsterExtension.1403", { pmId: VF.lentBase + team[out] });
      }
    }
    return { end, refused: undefined as string | undefined };
  };
  return { o, lab, call, get, fight, rows: () => rows, setDay: (d: string) => (day = d), tick: (s: number) => (now += s * 1000) };
}

test("模拟对战's 亚比: the client's 68, each species known, four skills of the table each", () => {
  assert.equal(VF_PETS.length, 68);
  assert.equal(new Set(VF_PETS.map(([r]) => r)).size, 68);
  for (const [race, skills] of VF_PETS) {
    assert.ok(speciesOf(tables, race), `species ${race}`);
    assert.equal(skills.length, 4);
    for (const s of skills) assert.ok(tables.pm.skills[String(s)], `skill ${s} of ${race}`);
  }
  // 犀牛战豪, the first: 角力撞击, 浮光掠影, 诱惑, 角斗 (the config's first four).
  assert.deepEqual(VF_PETS[0], [394, [2232, 2204, 1128, 1109]]);
  // 大师兔's 寄生种子, written 12024 (梦之轮回's) in the config.
  assert.deepEqual(VF_PETS[8], [3, [12008, 12024, 12022, 17018]]);
  const p = vfPet(tables, 1, 100, 3, "d");
  assert.equal(p.character, "固执");
  assert.equal(p.hp, statsOf(p, tables)[0]);
});

test("模拟对战: choose, fight, the next floor, 换亚比, the end's 胜利奖章 and 积累经验", async () => {
  const { o, lab, fight, tick } = setup();
  assert.equal((await lab("102-1")).max, 1);
  // A start floor not reached: the first.
  const list = await lab("102-2", { floor: 9 });
  assert.equal(o.virtualFight!.run!.floor, 1);
  assert.equal(list.pmList.length, 68);
  assert.equal(list.pmList[0].raceId, 100394);
  assert.equal(list.pmList[0].skill, "2232#2204#1128#1109");
  assert.equal(String(list.pmList[0].ba).split("#").length, 6);
  // No three chosen: refused.
  assert.equal((await fight()).refused, "请先选择3只亚比哦！");
  await lab("102-3", { choice: "25#26#4" });
  assert.deepEqual(o.virtualFight!.run!.team, [25, 26, 4]);
  // Not yet won: no next floor.
  assert.equal((await lab("102-7")).suc, false);
  const f1 = await fight();
  assert.equal(f1.end?.isWin, true);
  const run = o.virtualFight!.run!;
  assert.equal(run.wins, 1);
  assert.equal(o.virtualFight!.max, 2);
  // Counted (莫奈的强者之路, 海盗王的试炼, the 亚比协会's 模拟对战第N层训练官).
  assert.equal((o as { tally?: Record<string, number> }).tally?.["vfight:1"], 1);
  // 换亚比: one's three and the 选手 just beaten.
  const sw = await lab("102-6");
  assert.equal(sw.myPmList.length, 3);
  assert.equal(sw.enemyPmList.length, 3);
  const theirs = sw.enemyPmList[0].id as number;
  await lab("102-3", { choice: `${theirs}#26#4` });
  assert.deepEqual(o.virtualFight!.run!.team, [theirs, 26, 4]);
  assert.ok(o.virtualFight!.run!.last!.includes(25));
  // One not offered: kept as it was.
  await lab("102-3", { choice: "60#26#4" });
  assert.deepEqual(o.virtualFight!.run!.team, [theirs, 26, 4]);
  // A floor once won is not fought again; the next.
  assert.equal((await fight()).refused, "你已经战胜了这位选手！");
  assert.equal((await lab("102-7")).suc, true);
  assert.equal(o.virtualFight!.run!.floor, 2);
  tick(90);
  const end = await lab("102-5");
  assert.deepEqual(end, { prize: 1, exp: VF.expPerFloor, seriesWin: 1, maxSeriesWin: 1 });
  assert.equal(o.items!["2"][String(VF.medal)], 1);
  assert.equal(o.helloExp, VF.expPerFloor);
  assert.equal(o.virtualFight!.run, undefined);
  assert.equal(o.virtualFight!.bestCost, 90);
});

test("模拟对战's start floors open as they are reached; the 排行榜 as it stood at the day's start", async () => {
  const { o, lab, rows, setDay } = setup();
  o.virtualFight = { max: 12 };
  await lab("102-2", { floor: 9 });
  assert.equal(o.virtualFight.run!.floor, 9);
  await lab("102-2", { floor: 16 });
  assert.equal(o.virtualFight.run!.floor, 1);
  // A run of 3 wins ended today: the board shows it tomorrow.
  o.virtualFight.run = { floor: 4, team: [1, 2, 3], wins: 3, exp: 600, since: 0 };
  await lab("102-5");
  assert.equal(rows().length, 1);
  assert.deepEqual((await lab("102-8")).rank, []);
  setDay("2013-05-11");
  const rank = (await lab("102-8")).rank;
  assert.equal(rank.length, 1);
  assert.equal(rank[0].maxSeriesWin, 3);
  assert.equal(rank[0].nn, "小奥拉");
  // A better run today: yesterday's still shown until tomorrow.
  o.virtualFight.run = { floor: 8, team: [1, 2, 3], wins: 5, exp: 0, since: 0 };
  await lab("102-5");
  assert.equal((await lab("102-8")).rank[0].maxSeriesWin, 3);
  setDay("2013-05-12");
  assert.equal((await lab("102-8")).rank[0].maxSeriesWin, 5);
});
