import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { installRuiShou, RUISHOU, type RuiShouOwner } from "../src/game/sfs2013/ruishou.ts";
import { makePet, speciesOf, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
};

function harness() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers } as unknown as World;
  const o: RuiShouOwner & { id: number; name: string } = { id: 1, name: "小奥拉", xingbi: 300, items: {} };
  o.pets = [makePet(tables, 7, 100, "d", 1)];
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => "2013-02-10", rng: () => 0.5, now: () => 0 });
  installRuiShou(world, { load: async () => o, save: async () => {} });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, session: { id: 1 }, player: { name: o.name, room: { name: "starsquare" } }, reply: (b: Record<string, unknown>, c = key.split(".")[1]) => out.push([c, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const get = (out: Msg[], cmd: string) => out.find(([c]) => c === cmd)?.[1] as Record<string, any> | undefined;
  return { o, call, get };
}

test("千年瑞兽: the egg and the trials' skills are in the tables", () => {
  assert.ok(speciesOf(tables, RUISHOU.race));
  assert.ok(speciesOf(tables, RUISHOU.egg));
  for (const t of RUISHOU.trials) for (const s of t.skills) assert.ok(tables.pm.skills[String(s)], `skill ${s}`);
});

test("千年瑞兽: a trial won, two bought, then 召唤瑞兽's egg once", async () => {
  const h = harness();
  assert.deepEqual(h.get(await h.call("HolidayExtension.RuiShou_1"), "RuiShou_1"), { flag: 0 });
  assert.equal(h.get(await h.call("HolidayExtension.RuiShou_3"), "RuiShou_3")!.suc, false);
  // 祥焰 (id 2) fought: the 瑞兽 with its battle row's skills.
  const start = await h.call("PetExtension.54_22", { type: 99, handler: "RuiShou", id: 2 });
  assert.ok(JSON.stringify(start).includes("10007"), "火龙咆哮");
  let end: Record<string, any> | undefined;
  for (let n = 0; n < 80 && !end; n++) {
    h.o.pets![0].hp = 99999;
    const sk = h.o.pets![0].skills.filter((s) => s.pp > 0).sort((a, b) => (tables.pm.skills[String(b.id)]?.p ?? 0) - (tables.pm.skills[String(a.id)]?.p ?? 0))[0];
    for (const s of h.o.pets![0].skills) s.pp = s.max;
    end = h.get(await h.call("PocketMonsterExtension.1401", { skillId: sk.id }), "2403");
  }
  assert.equal(end?.isWin, true);
  assert.equal(h.o.ruishou, 0b100);
  // 庆云 (150) bought; 景星 (200) not affordable with 150 left.
  assert.equal(h.get(await h.call("HolidayExtension.RuiShou_2", { id: 1 }), "RuiShou_2")!.res, 1);
  assert.equal(h.o.xingbi, 150);
  assert.equal(h.get(await h.call("HolidayExtension.RuiShou_2", { id: 0 }), "RuiShou_2")!.res, 101);
  h.o.xingbi = 200;
  assert.equal(h.get(await h.call("HolidayExtension.RuiShou_2", { id: 0 }), "RuiShou_2")!.res, 1);
  assert.equal(h.o.xingbi, 0);
  const out = await h.call("HolidayExtension.RuiShou_3");
  assert.equal(h.get(out, "RuiShou_3")!.suc, true);
  assert.equal(h.get(out, "onAmountUpdated")!.amount, `5_${RUISHOU.egg}_0_1`);
  assert.equal(h.get(await h.call("HolidayExtension.RuiShou_3"), "RuiShou_3")!.suc, false);
  assert.deepEqual(h.get(await h.call("HolidayExtension.RuiShou_1"), "RuiShou_1"), { flag: 0b1111 });
});
