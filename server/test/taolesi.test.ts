import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles } from "../src/game/sfs2013/battle.ts";
import { makePet, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";
import { TAOLESI, installTaolesi, type TaolesiOwner } from "../src/game/sfs2013/taolesi.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;

function harness() {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, handlers } as unknown as World;
  const o: TaolesiOwner = { id: 10001, name: "小奥拉", xingbi: 20, score: 0, items: {} } as TaolesiOwner;
  o.pets = [makePet(tables, 9, 5, "d", 1)];
  const clock = { day: "2013-04-19", roll: 0.2 };
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => clock.day, rng: () => 0.99, now: () => 1 });
  installTaolesi(world, { load: async () => o, save: async () => {}, today: () => clock.day, tables: async () => tables, rng: () => clock.roll });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: [string, Record<string, any>][] = [];
    const ctx = { params, player: { name: o.name, room: { name: "zodiac2" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const last = async (key: string, params: Record<string, unknown> = {}) => (await call(key, params)).at(-1)![1];
  const get = (out: [string, Record<string, any>][], cmd: string) => out.find(([c]) => c === cmd)?.[1];
  return { o, call, last, get, clock };
}

test("小心！桃乐丝！: 5 魔法币 a 营救, the day's gift, six 宝箱; 桃乐丝 to be caught once a 营救", async () => {
  const h = harness();
  const H = "HolidayExtension.130419peach_";
  assert.deepEqual(await h.last(`${H}panel`), { game: 0, daily: false, times: 0 });
  assert.equal((await h.last(`${H}start`)).result, 0, "no 魔法币");
  assert.deepEqual(await h.last(`${H}daily`), { bn: [{ type: 2, id: TAOLESI.coin, num: 5 }] });
  assert.deepEqual(await h.last(`${H}daily`), { bn: [] }, "once a day");
  assert.equal((await h.last(`${H}treasure`)).suc, false, "no 营救");
  assert.equal((await h.last(`${H}start`)).result, 2);
  assert.equal(h.o.items!["2"]?.[String(TAOLESI.coin)], undefined, "5 taken");
  const t = await h.last(`${H}treasure`);
  assert.deepEqual(t, { suc: true, bn: [{ type: 101, id: -1, num: 100 }] });
  h.clock.roll = 0.7;
  assert.deepEqual((await h.last(`${H}treasure`)).bn, [{ type: 100, id: -1, num: 100 }]);
  for (let i = 0; i < 4; i++) await h.call(`${H}treasure`);
  assert.equal((await h.last(`${H}treasure`)).suc, false, "six on a map");
  assert.equal((await h.last(`${H}buy`, { index: 0 })).result, 1);
  assert.equal(h.o.xingbi, 20 - TAOLESI.dogPrice);
  await h.call(`${H}end`);
  // 桃乐丝: catchable, once.
  const start = await h.call("PetExtension.54_2", { raceId: TAOLESI.pet.race, level: -1 });
  const s = h.get(start, "2303")!;
  assert.equal(s.ch, true);
  // It runs away after 5 rounds (the 亚比 waits).
  let end: Record<string, any> | undefined;
  for (let n = 0; n < 10 && !end; n++) {
    h.o.pets![0].hp = 999;
    const sk = h.o.pets![0].skills.find((k) => (tables.pm.skills[String(k.id)]?.p ?? 0) === 0) ?? h.o.pets![0].skills[0];
    end = h.get(await h.call("PocketMonsterExtension.1401", { skillId: sk.id }), "2403");
  }
  assert.ok(end, "ended");
  assert.equal(end!.isWin, false);
  assert.match(String(end!.desc), /桃乐丝逃走了/);
  const again = h.get(await h.call("PetExtension.54_2", { raceId: TAOLESI.pet.race, level: -1 }), "2303")!;
  assert.equal(again.ch, false, "once a 营救");
  h.clock.day = "2013-04-20";
  assert.deepEqual(await h.last(`${H}panel`), { game: 0, daily: false, times: 0 });
});
