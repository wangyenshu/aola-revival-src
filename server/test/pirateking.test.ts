import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { CREW, MEDAL, PIRATE, installPirateKing, levelCost, memberInfo, pirateOf, type PirateOwner } from "../src/game/sfs2013/pirateking.ts";
import { makePet, speciesOf, statsOf, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

function setup(draw = 0.9) {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers, online: () => undefined, player: () => undefined } as unknown as World;
  const o: PirateOwner = { id: 10001, name: "小奥拉", xingbi: 100, items: {}, score: 0, nextPetId: 5 } as PirateOwner;
  const own = makePet(tables, 3, 10, "d", 1);
  o.pets = [own];
  const clock = { day: "2013-05-17" };
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => clock.day, rng: () => 0.5, now: () => 1_000_000 });
  installPirateKing(world, { load: async () => o, save: async () => {}, tables: async () => tables, today: () => clock.day, rng: () => draw });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, player: { name: o.name, room: { name: "pirateking1" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const last = async (k: string, params: Record<string, unknown> = {}) => (await call(`HolidayExtension.20130517_${k}`, params)).at(-1)![1] as Record<string, any>;
  /** A floor's fight, fought with the team's strongest skills; its messages and the battle's start. */
  const fight = async (index: number, gate: number, special = 0) => {
    const begin = await call("PetExtension.54_22", { type: 99, handler: "holiday.Haizeiwang513", index, gate, special });
    const all: Msg[] = [...begin];
    if (!begin.find(([c]) => c === "54_22")?.[1].res) return { begin, all, ok: false };
    /** The player's 亚比 out, as the latest view shows it. */
    const out0 = () => {
      for (let k = all.length - 1; k >= 0; k--) {
        const b = all[k][1] as Record<string, any>;
        const list = b.pmmList ?? (b.playerInfo ? [b.playerInfo] : undefined);
        const v = Array.isArray(list) ? list.find((x: any) => x?.battleView?.slotId === 0) : undefined;
        if (v) return v.battleView.pmList as any[];
      }
      return [];
    };
    for (let i = 0; i < 400 && !all.some(([c]) => c === "2403"); i++) {
      const pets = out0();
      const last = all.at(-1)!;
      if (last[0] === "2422") {
        const next = pets.find((p: any) => p.pmSView.c0 > 0);
        all.push(...(await call("PocketMonsterExtension.1403", { pmId: next?.pmSView.i })));
        continue;
      }
      const skills = (pets[0]?.skills ?? []).filter((k: any) => Number(String(k.pp).split("/")[0]) > 0).sort((a: any, b: any) => b.pw - a.pw);
      all.push(...(await call("PocketMonsterExtension.1401", { skillId: skills[0]?.id ?? 0 })));
    }
    return { begin, all, ok: true };
  };
  return { o, own, clock, call, last, fight };
}

test("宇宙海盗王's 队员: 蒙奇 and 木桶小兵 at the start; their info as the panels read it; 强化 costs", async () => {
  const s = setup();
  const open = await s.last("HW1");
  assert.equal(open.ship, 0);
  assert.equal(open.mine.length, 2);
  const [id, race, level, genius, power] = (open.mine[0] as string).split("#").map(Number);
  assert.deepEqual([id, race, level, genius], [0, 1576, 20, 0]);
  assert.ok(power > 100 && power < 9999);
  assert.deepEqual((await s.last("HW2", { index: 0 })), { limit: false, maxgate: 0, mine: open.mine });
  assert.equal(levelCost(20), 3);
  assert.equal(levelCost(45), 18);
  assert.equal(levelCost(95), 48);
  assert.equal(levelCost(100), 0);
  // 强化 with bought 勋章 (1 星币 each).
  assert.deepEqual(await s.last("HW9", { num: 30 }), { res: 1, bn: [{ type: 2, id: MEDAL, num: 30 }] });
  assert.equal(s.o.xingbi, 70);
  const up = await s.last("HW7", { id: 0, type: 0 });
  assert.equal(up.res, true);
  assert.equal((up.petinfo as string).split("#")[2], "25");
  const g = await s.last("HW7", { id: 0, type: 1 });
  assert.equal((g.petinfo as string).split("#")[3], "1", "十分常见 to 百里挑一 for 8");
  assert.equal(s.o.items!["2"][String(MEDAL)], 30 - 3 - 8);
  assert.deepEqual(await s.last("HW7", { id: 5, type: 0 }), { res: false }, "泰利船长 has not joined");
  // At Lv40 蒙奇 is 王者蒙奇 (its own evolution).
  pirateOf(s.o).members["0"][0] = 40;
  assert.equal(memberInfo(tables, pirateOf(s.o), 0, "d").split("#")[1], "1577");
});

test("宇宙海盗王: a floor's fight with the 队员 lent (not the player's 亚比), its 勋章 and 经验, the next floor", async () => {
  const s = setup();
  // A strong team so that the battle is won.
  const r = pirateOf(s.o);
  r.members["0"] = [100, 6];
  r.members["1"] = [100, 6];
  assert.ok(speciesOf(tables, CREW[0][0].race));
  assert.equal((await s.fight(0, 1)).ok, false, "the second floor is not open yet");
  const f = await s.fight(0, 0);
  assert.ok(f.ok);
  const start = f.begin.find(([c, b]) => c === "2303" && (b as any).pmmList)![1] as any;
  const mine = start.pmmList[0].battleView.pmList;
  assert.deepEqual(mine.map((p: any) => p.pmSView.r).sort(), [1555, 1577], "the 队员 at Lv100, evolved");
  const end = f.all.find(([c]) => c === "2403")![1] as any;
  assert.equal(end.isWin, true);
  assert.equal(end.raceId, CREW[0][0].race);
  assert.equal(s.o.pets![0].level, 10, "the player's own 亚比 gained nothing in the battle");
  assert.equal(s.o.pets![0].hp, statsOf(s.o.pets![0], tables)[0], "nor lost anything");
  assert.equal(r.gates[0], 1);
  const bonus = await s.last("HW3");
  assert.equal(bonus.res, true);
  assert.deepEqual(bonus.bn, [{ type: 2, id: MEDAL, num: PIRATE.medals[0][0] }, { type: 101, id: -1, num: PIRATE.exp[0] }]);
  assert.equal(bonus.bigbonuse, false);
  assert.ok(s.o.pets![0].exp > 0 || s.o.pets![0].level > 10, "the floor's 经验 went to the first 亚比");
  assert.equal((await s.last("HW3")).res, false, "once");
});

test("宇宙海盗王: 队员 join on their floors and ships; the captain's egg once; the next ship opens; the caps", async () => {
  const s = setup(0.1);
  const r = pirateOf(s.o);
  r.members["0"] = [100, 6];
  r.members["1"] = [100, 6];
  // 第2层 won: 斑比 joins (the room is told: HW10) and goes into the team.
  r.gates[0] = 1;
  const f = await s.fight(0, 1);
  assert.ok(f.all.some(([c]) => c === "20130517_HW10"));
  assert.deepEqual(r.team, [0, 1, 2]);
  assert.deepEqual(r.members["2"], [20, 2]);
  const b = await s.last("HW3");
  assert.equal(b.bigbonuse, true, "the 藏宝库 (one win in five: the draw)");
  for (let i = 0; i < PIRATE.chests; i++) assert.equal((await s.last("HW8")).res, true);
  assert.equal((await s.last("HW8")).res, false, "six chests");
  // The captain: 泰利亚比蛋 once, 鲍勃号 open.
  r.gates[0] = 7;
  r.team = [0, 1];
  await s.fight(0, 7);
  const boss = await s.last("HW3");
  assert.equal(boss.getBoss, true);
  assert.ok(boss.bn.some((x: any) => x.type === 5 && x.id === PIRATE.eggs[0]));
  assert.equal(s.o.items!["5"][String(PIRATE.eggs[0])], 1);
  assert.equal(r.ship, 1);
  r.gates[0] = 7;
  await s.fight(0, 7);
  assert.ok(!(await s.last("HW3")).bn.some((x: any) => x.type === 5), "the egg once");
  // Entering 鲍勃号: 泰利船长 joins; its team full, it waits.
  assert.deepEqual(await s.last("HW12", { index: 2 }), { res: false }, "风暴号 is not open");
  assert.deepEqual(await s.last("HW12", { index: 1 }), { res: true });
  assert.deepEqual(r.members["5"], [45, 3]);
  assert.deepEqual(await s.last("HW5", { myid: [5, 0, 2] }), { res: true });
  assert.deepEqual(await s.last("HW5", { myid: [5, 6] }), { res: true }, "an id not joined is left out");
  assert.deepEqual(r.team, [5]);
  // A bonus room's game: its fights (special) do not win the floor; its end does.
  r.members["5"] = [100, 6];
  r.gates[1] = 2;
  const sp = await s.fight(1, 2, 2);
  assert.ok(sp.ok);
  assert.equal(r.gates[1], 2, "a card's fight does not open the next floor");
  assert.deepEqual(await s.last("HW10", { index: 1, gate: 2 }), { res: true });
  assert.equal(r.gates[1], 3);
  assert.equal((await s.last("HW3")).res, true);
  const little = await s.last("HW11", { index: 1 });
  assert.equal(little.res, true);
  // 500 勋章 a day.
  r.medals = PIRATE.medalsDay - 1;
  r.gates[1] = 3;
  await s.fight(1, 3);
  const capped = await s.last("HW3");
  assert.equal(capped.limit, 2);
  assert.deepEqual(capped.bn[0], { type: 2, id: MEDAL, num: 1 });
  assert.equal((await s.last("HW2", { index: 1 })).limit, true);
  // 旋风桑吉 joined on 鲍勃号's 第4层.
  assert.ok(r.members["6"]);
  s.clock.day = "2013-05-18";
  assert.equal((await s.last("HW2", { index: 1 })).limit, false, "a new day");
});
