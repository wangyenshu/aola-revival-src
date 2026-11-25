import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { FORTRESS_DROPS, guardianEgg, guardianLevel, installBattles, NOTE, STAR_HUNT, type Msg } from "../src/game/sfs2013/battle.ts";
import { FB_EXCHANGES, FORTRESS_EXCHANGES, installExchanges, YOUYA_EVOLUTION, type ExchangeOwner } from "../src/game/sfs2013/exchanges.ts";
import { FB_MEDALS, fbMedals } from "../src/game/sfs2013/fb.ts";
import { makePet, newPet, speciesOf, type PetOwner, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
};

function harness(room = "viparena2") {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers } as unknown as World;
  const o: ExchangeOwner & PetOwner & { id: number; name: string; score: number; bossWins?: Record<string, number> } = { id: 10001, name: "小奥拉", items: {}, score: 0 };
  o.pets = [makePet(tables, 1300, 100, "d", 1)];
  o.nextPetId = 1;
  let here = room;
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => "2013-01-20", rng: () => 0.5, now: () => 1_000_000 });
  installExchanges(world, {
    load: async () => o,
    save: async () => {},
    tables: async () => tables,
    givePet: async (owner, race, level) => {
      const pet = newPet(owner as PetOwner, tables, race, level, "2013-01-20");
      if ((owner.pets ??= []).length < 6) owner.pets.push(pet);
      return [["2201", { pm: { race } }]];
    },
  });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = {
      params,
      session: { id: 1 },
      player: { name: o.name, room: { name: here } },
      reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]),
    } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const get = (out: Msg[], cmd: string) => out.find(([c]) => c === cmd)?.[1] as Record<string, any> | undefined;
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
  return { o, call, get, fight, goTo: (r: string) => (here = r) };
}

test("黑星堡垒: every exchange's 亚比 and material exist; the bosses drop what the exchanges take", () => {
  const dropped = new Set(Object.values(FORTRESS_DROPS).flatMap((d) => d.map(([id]) => id)));
  for (const [id, x] of Object.entries(FORTRESS_EXCHANGES)) {
    assert.ok(speciesOf(tables, x.race), `exchange ${id}: 亚比 ${x.race}`);
    for (const [item] of x.need) assert.ok(dropped.has(item), `exchange ${id}: item ${item} is dropped`);
  }
  // The panels' words: 20, 20, 50, 60 and 3, 8, 15.
  assert.deepEqual(FORTRESS_EXCHANGES[117].need, [[351, 20]]);
  assert.deepEqual(FORTRESS_EXCHANGES[70].need, [[268, 60], [269, 3]]);
  assert.equal(FORTRESS_EXCHANGES[119].race, 310); // 机械八爪鱼
});

test("黑星堡垒: a boss beaten drops its material; 20 暗黑石块 and a 蓝宝石 tame 震天石魔", async () => {
  const h = harness("viparena2");
  assert.equal(h.get(await h.call("PetExtension.54_22", { type: 12, mi: 70536, rm: "viparena2" }), "54_22"), undefined);
  const end = await h.fight();
  const win = h.get(end, "2403")!;
  assert.equal(win.isWin, true);
  assert.equal(h.o.items!["2"]["351"], 2);
  assert.match(String(win.note), /获得了2个暗黑石块/);
  assert.deepEqual(win.bn, [{ type: 2, id: 351, num: 2 }]);
  assert.ok(!end.some(([c]) => c === NOTE), "the words go into 2403, not out");

  h.o.items!["2"]["351"] = 20;
  assert.equal(h.get(await h.call("SynthesizeExtension.57_8", { id: 117, num: 1 }), "57_8")!.res, 5, "not a 蓝宝石");
  h.o.vip = true;
  const pets = h.o.pets!.length;
  assert.deepEqual(h.get(await h.call("SynthesizeExtension.57_8", { id: 117, num: 1 }), "57_8"), { res: 1 });
  assert.equal(h.o.pets!.length, pets + 1);
  assert.equal(h.o.pets!.at(-1)!.race, 536);
  assert.equal(h.o.items!["2"]["351"], undefined);
  assert.equal(h.get(await h.call("SynthesizeExtension.57_8", { id: 117, num: 1 }), "57_8")!.res, 5, "materials used up");
});

test("奥拉战记: each 副本's exchange takes its own 奖章 and brings what its panel shows", () => {
  const medals = new Set(Object.values(FB_MEDALS).flat());
  for (const [id, x] of Object.entries(FB_EXCHANGES)) {
    for (const [item] of x.need) assert.ok(medals.has(item), `exchange ${id}: ${item} is a 奖章`);
    if (x.type === 102) assert.ok(speciesOf(tables, x.id), `exchange ${id}: 亚比 ${x.id}`);
  }
  // No 战术卡 of 2015 (401–404).
  for (const id of [401, 402, 403, 404]) assert.equal(FB_EXCHANGES[id], undefined);
  assert.deepEqual(fbMedals(0, 0), [[249, 2]]);
  assert.deepEqual(fbMedals(3, 2), [[311, 2], [312, 2]]);
});

test("奥拉战记: clothes once each, 亚比 for 30 高级奖章; 尤亚 at Lv40 and 40 高级冰宫奖章 become 尤莱亚", async () => {
  const h = harness("aixiscene4");
  h.o.items!["2"] = { "249": 25, "250": 75 };
  assert.deepEqual(h.get(await h.call("SynthesizeExtension.57_8", { id: 46, num: 1 }), "57_8"), { res: 1, id: 46 });
  assert.equal(h.o.items!["0"]["249"], 1);
  assert.equal(h.o.items!["2"]["250"], 73);
  assert.equal(h.get(await h.call("SynthesizeExtension.57_8", { id: 46, num: 1 }), "57_8")!.res, 302);
  assert.deepEqual(h.get(await h.call("SynthesizeExtension.57_8", { id: 275, num: 1 }), "57_8"), { res: 1, id: 275 });
  assert.equal(h.o.items!["2"]["249"], 5);
  const youya = h.o.pets!.at(-1)!;
  assert.equal(youya.race, YOUYA_EVOLUTION.from);
  assert.equal(h.get(await h.call("SynthesizeExtension.57_8", { id: 82, num: 1 }), "57_8")!.res, 0, "no 恐龙奖章");

  // Not first in the bag, then too weak, then done.
  const evolve = () => h.call("PetExtension2.54e_1", { pid: youya.id, t: 1 });
  assert.equal(h.get(await evolve(), "54e_1")!.res, 1);
  h.o.pets = [youya, ...h.o.pets!.filter((p) => p !== youya)];
  assert.equal(h.get(await evolve(), "54e_1")!.res, 1);
  youya.level = 40;
  const done = h.get(await evolve(), "54e_1")!;
  assert.deepEqual(done, { res: 0, pid: youya.id, raceId: 249 });
  assert.equal(youya.level, 1);
  assert.equal(h.o.items!["2"]["250"], 33);
});

test("星际寻宝: its ten bosses one after another, 伊莎女王 first and 野绿战魂 last", async () => {
  const h = harness("siwude4");
  assert.deepEqual(STAR_HUNT.map(([id]) => id), [10039, 10084, 10075, 10066, 10162, 10081, 10123, 10132, 10129, 10701]);
  const refused = h.get(await h.call("PetExtension.54_16", { raceId: "10084", index: 0 }), "2303");
  assert.match(String(refused?.msg), /按顺序/);
  h.o.bossWins = { [tables.species["39"].n]: 1 };
  const started = h.get(await h.call("PetExtension.54_16", { raceId: "10084", index: 0 }), "2303");
  assert.equal(started?.msg, undefined);
  assert.ok(started?.pmmList, "the battle begins");
  // 彩羽贝拉 comes after 暗夜卡伦; each of the ten gives a 亚比蛋 (法拉帝 扁扁's).
  const later = harness("haiwen1");
  later.o.bossWins = { [tables.species["123"].n]: 1 };
  assert.match(String(later.get(await later.call("PetExtension.54_16", { raceId: "10129", index: 1 }), "2303")?.msg), /先去战胜暗夜卡伦/);
  assert.deepEqual(
    STAR_HUNT.map(([id]) => guardianEgg(tables, id, id === 10129 ? 1 : 0)),
    [37, 82, 73, 64, 160, 79, 121, 130, 127, 700],
  );
  assert.deepEqual(STAR_HUNT.map(([id]) => guardianLevel(id, id === 10129 ? 1 : 0)), [20, 30, 40, 50, 60, 65, 70, 75, 75, 80]);
});
