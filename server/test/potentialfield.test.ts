import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { PF, PF_BONUS_AT, PF_BREAK, PF_FOES, PF_STATUS, PF_SURVIVE, installPotentialField, type PotentialFieldOwner, type PotentialFieldRow } from "../src/game/sfs2013/potentialfield.ts";
import { makePet, speciesOf, statsOf, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;
const pm = tables.pm as { species: Record<string, { s: number[] }> };
pm.species["3"] = { ...pm.species["3"], s: [999, 999, 999, 999, 999, 999] };

function setup() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers } as unknown as World;
  const o = { id: 10001, name: "小奥拉", items: {} } as unknown as PotentialFieldOwner;
  const pets = [1, 2, 3, 4].map((id) => {
    const p = makePet(tables, 3, 100, "d", id);
    p.hp = statsOf(p, tables)[0];
    return p;
  });
  o.pets = pets;
  let rows: PotentialFieldRow[] = [];
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => "2013-10-25", rng: () => 0.5, now: () => 0 });
  installPotentialField(world, { load: async () => o, save: async () => {}, rng: () => 0, board: { get: async () => rows, update: async (f) => (rows = f(rows)) } });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, player: { name: o.name, room: { name: "potentialfield0" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const get = (out: Msg[], cmd: string) => out.find(([c]) => c === cmd)?.[1] as Record<string, any> | undefined;
  const h = async (cmd: string, params: Record<string, unknown> = {}) => get(await call(`HolidayExtension.${cmd}`, params), cmd) as Record<string, any>;
  /** A battle fought with the strongest blow: its messages (the end's included). */
  const fight = async (handler: string, index: number, limit = "") => {
    for (const p of o.pets!) p.hp = statsOf(p, tables)[0];
    const start = await call("PetExtension.54_22", { type: 99, handler, index, limit });
    if (get(start, "54_22")?.res === false) return { refused: get(start, "2303")?.msg as string, all: start, end: undefined as Record<string, any> | undefined };
    const all: Msg[] = [...start];
    let end: Record<string, any> | undefined;
    for (let n = 0; n < 60 && !end; n++) {
      const sk = o.pets![0].skills.reduce((a, k) => ((tables.pm.skills[String(k.id)]?.p ?? 0) > (tables.pm.skills[String(a.id)]?.p ?? 0) ? k : a));
      const out = await call("PocketMonsterExtension.1401", { skillId: sk.id });
      all.push(...out);
      end = get(out, "2403");
      // One fell: the next that may come out (the same species, the same skills).
      if (!end && get(out, "2422")) {
        for (const id of [1, 2, 3, 4]) {
          const sw = await call("PocketMonsterExtension.1403", { pmId: id });
          all.push(...sw);
          if (!sw.some(([c, b]) => c === "2413" && (b as { extInfo?: { refused?: boolean } }).extInfo?.refused)) break;
        }
      }
    }
    return { end, all, refused: undefined as string | undefined };
  };
  return { o, h, call, get, fight, rows: () => rows };
}

test("潜能试炼场's tables: 16 场 a 试炼, each 场's 亚比 a known species, the prizes", () => {
  for (const t of [0, 1, 2]) {
    assert.equal(PF_FOES[t].length, 16);
    for (const r of PF_FOES[t]) assert.ok(speciesOf(tables, r), `亚比 ${r}`);
  }
  assert.equal(PF_STATUS.length, 16);
  assert.equal(PF_SURVIVE.length, 16);
  assert.equal(PF_BREAK.length, 16);
  assert.deepEqual(PF_BONUS_AT, [3, 5, 10, 15]);
  for (const t of [0, 1, 2]) assert.equal(PF.prizes[t][2][0], "later", "the 10 场 prize is a 特性");
});

test("潜能试炼场: the states as digits, the first 场 last; 生存试炼 stood and 突破试炼 won pass their 场", async () => {
  const s = setup();
  assert.deepEqual(await s.h("APF_panel"), { t: 0, r: [] });
  assert.equal((await s.h("APF_I", { type: 1 })).a, "0000000000000000");
  // 生存试炼 1: 抵御5回合攻击 — a win (stood or not) with no rule on falls.
  const stood = await s.fight("APF_fightS", 0);
  assert.equal(stood.end?.isWin, true);
  assert.ok(stood.all.some(([c, b]) => c === "APF_inform" && (b as { b: boolean }).b), "the 条件 told");
  assert.equal((await s.h("APF_I", { type: 1 })).a, "0000000000000001");
  // 只能选择3只亚比上阵: refused without three.
  assert.match((await s.fight("APF_fightS", 8, "1#2")).refused!, /3只亚比/);
  assert.equal((await s.fight("APF_fightS", 8, "1#2#3")).end?.isWin, true);
  assert.equal((await s.h("APF_I", { type: 1 })).a, "0000000100000001");
  // 突破试炼 4: 5回合内战胜对手.
  assert.equal((await s.fight("APF_fightU", 3)).end?.isWin, true);
  assert.equal((await s.h("APF_I", { type: 2 })).a, "0000000000001000");
  const panel = await s.h("APF_panel");
  assert.deepEqual([panel.t, panel.r[0]], [3, { dd: 10001, nn: "小奥拉", t: 3 }]);
});

test("潜能试炼场's 通关奖励: by the 场 passed, once each; the 特性 not there", async () => {
  const s = setup();
  s.o.potentialField = { passed: [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [], [0, 1, 2]], got: [[], [], []] };
  assert.deepEqual(await s.h("APF_B", { type: 0 }), { b: "0000", t: 10 });
  assert.deepEqual((await s.h("APF_G", { type: 0, f: 3 })).bn, [{ type: 2, id: 664, num: 3 }]);
  assert.deepEqual((await s.h("APF_G", { type: 0, f: 3 })).bn, [], "once");
  assert.deepEqual((await s.h("APF_G", { type: 0, f: 5 })).bn, [{ type: 8, id: 24, num: 1 }]);
  const later = await s.call("HolidayExtension.APF_G", { type: 0, f: 10 });
  assert.equal(s.get(later, "2303")?.msg, "这个奖励还在修复中哦！");
  assert.deepEqual((await s.h("APF_G", { type: 0, f: 15 })).bn, [], "not yet 15");
  assert.deepEqual(await s.h("APF_B", { type: 0 }), { b: "0011", t: 10 });
  // 随机性格改造卡.
  assert.deepEqual((await s.h("APF_G", { type: 2, f: 3 })).bn, [{ type: 2, id: 414, num: 1 }]);
  s.o.potentialField.passed![1] = Array.from({ length: 15 }, (_, i) => i);
  assert.deepEqual((await s.h("APF_G", { type: 1, f: 15 })).bn, [{ type: 5, id: 1527, num: 1 }]);
  assert.equal(s.o.items!["5"]["1527"], 1);
});
