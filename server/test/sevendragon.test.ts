import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { cardBonus } from "../src/game/sfs2013/petcards.ts";
import { installSevenDragon, SEVEN_DRAGON, type SevenDragonOwner } from "../src/game/sfs2013/sevendragon.ts";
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
  const o: SevenDragonOwner & { id: number; name: string } = { id: 1, name: "小奥拉", items: {} };
  o.pets = [makePet(tables, 7, 100, "d", 1)];
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => "2013-08-02", rng: () => 0.5, now: () => 0 });
  installSevenDragon(world, { load: async () => o, save: async () => {} });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, session: { id: 1 }, player: { name: o.name, room: { name: "temple12" } }, reply: (b: Record<string, unknown>, c = key.split(".")[1]) => out.push([c, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const get = (out: Msg[], cmd: string) => out.find(([c]) => c === cmd)?.[1] as Record<string, any> | undefined;
  const win = async () => {
    let end: Record<string, any> | undefined;
    for (let n = 0; n < 300 && !end; n++) {
      const pet = o.pets![0];
      pet.hp = 99999;
      for (const s of pet.skills) s.pp = s.max;
      const sk = pet.skills.slice().sort((a, b) => (tables.pm.skills[String(b.id)]?.p ?? 0) - (tables.pm.skills[String(a.id)]?.p ?? 0))[0];
      end = get(await call("PocketMonsterExtension.1401", { skillId: sk.id }), "2403");
    }
    return end;
  };
  return { o, call, get, win };
}

test("神龙重现: a 分身 for its 龙珠, the seven called into the egg, the 真身 for 龙之秘藏", async () => {
  assert.ok(speciesOf(tables, SEVEN_DRAGON.race));
  assert.ok(speciesOf(tables, SEVEN_DRAGON.egg));
  assert.deepEqual(cardBonus([SEVEN_DRAGON.card]), [50, 0, 0, 40, 0, 0]);
  const h = harness();
  assert.deepEqual(h.get(await h.call("HolidayExtension.130802Recurrence_4"), "130802Recurrence_4"), { state: 0 });
  // 三星分身: Lv60.
  const start = await h.call("PetExtension.54_22", { type: 99, handler: "130802Recurrence_f2", index: 2 });
  assert.ok(JSON.stringify(start).includes('"lv":60'));
  assert.equal((await h.win())?.isWin, true);
  assert.equal(h.o.items!["2"]["282"], 1);
  // The 真身 waits for the call.
  const early = await h.call("PetExtension.54_22", { type: 99, handler: "130802Recurrence_f2", index: 7 });
  assert.match(String(h.get(early, "2303")?.msg), /召唤/);
  // Six short: no call.
  assert.equal(h.get(await h.call("SynthesizeExtension.57_8", { id: 111, num: 1 }), "57_8")!.res, 0);
  for (const b of SEVEN_DRAGON.balls) h.o.items!["2"][String(b)] = 1;
  const called = await h.call("SynthesizeExtension.57_8", { id: 111, num: 1 });
  assert.deepEqual(h.get(called, "57_8"), { res: 1, id: 111 });
  assert.equal(h.o.items!["5"]["288"], 1);
  assert.equal(h.o.items!["2"]["280"], undefined);
  assert.equal(h.o.sevenDragon, 1);
  // The 分身 are done with.
  const again = await h.call("PetExtension.54_22", { type: 99, handler: "130802Recurrence_f2", index: 0 });
  assert.match(String(h.get(again, "2303")?.msg), /已经召唤过/);
  await h.call("PetExtension.54_22", { type: 99, handler: "130802Recurrence_f2", index: 7 });
  assert.equal((await h.win())?.isWin, true);
  assert.equal(h.o.sevenDragon, 2);
  assert.equal(h.o.items!["8"]["51"], 1);
});
