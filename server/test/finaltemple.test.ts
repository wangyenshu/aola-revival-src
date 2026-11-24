import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { FINAL_BOSS, FINAL_MASTERS, XIAOHUAN_DAYS, XIAOHUAN_EGG, installFinalTemple, mastersHad, type FinalOwner } from "../src/game/sfs2013/finaltemple.ts";
import { makePet, newPet, speciesOf, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
};

function harness() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, handlers } as unknown as World;
  const o: FinalOwner & { id: number; name: string } = { id: 10001, name: "小奥拉", items: {}, xingbi: 500 };
  o.pets = [makePet(tables, 3, 100, "d", 1)];
  o.nextPetId = 1;
  let day = "2012-12-07";
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => day, rng: () => 0.5, now: () => 1_000_000 });
  installFinalTemple(world, {
    me: async () => o,
    save: async () => {},
    today: () => day,
    tables: async () => tables,
    petNow: (owner, t, race, level) => {
      (owner.storage ??= []).push(newPet(owner, t, race, level, day));
      return [];
    },
  });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = {
      params,
      session: { id: 1 },
      player: { name: o.name, room: { name: "huanfinal" } },
      reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]),
    } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const get = (out: Msg[], cmd: string) => out.find(([c]) => c === cmd)?.[1] as Record<string, any> | undefined;
  /** Fight the battle open now with the strongest skill, the player's 亚比 healed each turn. */
  const fight = async () => {
    const all: Msg[] = [];
    for (let n = 0; n < 300 && !all.some(([c]) => c === "2403" || c === "2404"); n++) {
      const sk = o.pets![0].skills.filter((s) => s.pp > 0).sort((a, b) => (tables.pm.skills[String(b.id)]?.p ?? 0) - (tables.pm.skills[String(a.id)]?.p ?? 0))[0];
      all.push(...(await call("PocketMonsterExtension.1401", { skillId: sk.id })));
      for (const p of o.pets!) {
        p.hp = 99999;
        for (const s of p.skills) s.pp = s.max;
      }
    }
    return all;
  };
  return { o, call, get, fight, setDay: (d: string) => (day = d) };
}

const PA = "PeriodicActiveExtension.20121130final_";

test("终极神殿: the masters' 亚比 and 幻极 are in the tables", () => {
  for (const line of FINAL_MASTERS) for (const race of line) assert.ok(speciesOf(tables, race), String(race));
  assert.ok(speciesOf(tables, FINAL_BOSS.race));
  assert.ok(speciesOf(tables, FINAL_BOSS.gift));
});

test("幻极: called with the five masters, then fought; its first win brings 灵极", async () => {
  const h = harness();
  assert.deepEqual(h.get(await h.call(PA + "call1"), "20121130final_call1"), { result: 0, race: "", buy: false });
  assert.equal(h.get(await h.call("PetExtension.54_22", { type: FINAL_BOSS.type }), "2303")?.msg, "要先召唤幻极才能挑战哦！");
  for (const [i, line] of FINAL_MASTERS.entries()) h.o.pets!.push(makePet(tables, line[i % 2], 50, "d", 10 + i));
  assert.equal(mastersHad(h.o), "1,2,3,4,5");
  const called = await h.call(PA + "call2");
  assert.equal(h.get(called, "20121130final_call2")!.suc, true);
  assert.equal(h.get(called, "20121130final_inform")!.result, 1);
  const started = h.get(await h.call("PetExtension.54_22", { type: FINAL_BOSS.type }), "2303");
  assert.equal(started?.msg, undefined);
  assert.equal(h.get(await h.fight(), "2403")?.isWin, true);
  assert.equal(h.o.storage?.at(-1)?.race, FINAL_BOSS.gift);
  assert.equal(h.get(await h.call(PA + "call1"), "20121130final_call1")!.result, 3);
});

test("幻极: one 灵极 for 200 星币, once", async () => {
  const h = harness();
  const bought = await h.call(PA + "buy1");
  assert.deepEqual(h.get(bought, "20121130final_buy1"), { res: 1, bn: [{ type: 102, id: FINAL_BOSS.gift, num: 1 }] });
  assert.equal(h.o.xingbi, 300);
  assert.equal(h.o.storage!.at(-1)!.race, FINAL_BOSS.gift);
  assert.equal(h.get(await h.call(PA + "buy1"), "20121130final_buy1")!.res, 0);
});

test("签到得小幻: once a day, the 2nd, 5th and 7th days bring the 小幻 亚比蛋", async () => {
  const h = harness();
  for (let d = 1; d <= 8; d++) {
    h.setDay(`2012-12-${String(d + 6).padStart(2, "0")}`);
    const r = h.get(await h.call("HolidayExtension.20121116_H1"), "20121116_H1")!;
    assert.equal(r.res, d <= 7, `day ${d}`);
    assert.equal(!!r.bn, XIAOHUAN_DAYS.includes(d), `day ${d} egg`);
    if (d <= 7) assert.equal(h.get(await h.call("HolidayExtension.20121116_H1"), "20121116_H1")!.res, false, "once a day");
  }
  assert.equal(h.o.items!["5"][String(XIAOHUAN_EGG)], XIAOHUAN_DAYS.length);
  assert.deepEqual(h.get(await h.call("HolidayExtension.20121116_H2"), "20121116_H2"), { yure: false, scl: 7, today: false });
});
