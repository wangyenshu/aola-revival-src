import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import {
  CUP_A_DAY,
  DRAGON_FORMS,
  DRAGON_SKILLS,
  installGreenDragon,
  LITTLE_DRAGON,
  SCALES,
  SCALES_TO_EVOLVE,
  type GreenDragonOwner,
} from "../src/game/sfs2013/greendragon.ts";
import { installRedFeather } from "../src/game/sfs2013/redfeather.ts";
import { makePet, speciesOf, type PetOwner, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
};

function harness(race = LITTLE_DRAGON, level = 20) {
  let day = "2013-01-20";
  let roll = 0;
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers } as unknown as World;
  const o: GreenDragonOwner & PetOwner & { id: number; name: string } = { id: 10001, name: "小奥拉", items: {} };
  o.pets = [makePet(tables, race, level, "d", 1)];
  o.nextPetId = 2;
  // What answered before: the 54e_1 of other panels.
  world.xt("PetExtension2.54e_1", (ctx) => ctx.reply({ res: 9, before: true }, "54e_1"));
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => day, rng: () => 0.5, now: () => 1_000_000 });
  installRedFeather(world, { load: async () => o, save: async () => {}, tables: async () => tables });
  installGreenDragon(world, { load: async () => o, save: async () => {}, tables: async () => tables, today: () => day, rng: () => (roll++ % 3) / 3 });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = {
      params,
      session: { id: 1 },
      player: { name: o.name, room: { name: "temple11" } },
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
  const items = (o.items!["2"] ??= {});
  return { o, items, call, get, fight, next: () => (day = "2013-01-21") };
}

test("龙族力量: 小龙人, the three 龙族战将 and their skills are in the tables", () => {
  for (const race of [LITTLE_DRAGON, 302, 303, 305]) assert.ok(speciesOf(tables, race), `亚比 ${race}`);
  for (const sid of Object.keys(DRAGON_SKILLS)) assert.ok(tables.pm.skills[sid], `skill ${sid}`);
  assert.equal(tables.pm.skills["2238"].n, "斩龙");
  assert.equal(tables.pm.skills["2240"].n, "追月");
});

test("敖光: a 小龙人 once, into the bag or, the bag full, the 仓库", async () => {
  const h = harness(7, 10);
  const first = await h.call("PetExtension2.54e_17");
  assert.equal(h.get(first, "54e_17")!.res, true);
  assert.ok(h.get(first, "2201"));
  assert.equal(h.o.pets!.length, 2);
  assert.equal(h.o.pets![1].race, LITTLE_DRAGON);
  assert.equal(h.get(await h.call("PetExtension2.54e_17"), "54e_17")!.res, false);
  assert.equal(h.o.pets!.length, 2);
  // Another player, his bag full.
  const g = harness(7, 10);
  for (let i = 0; i < 5; i++) g.o.pets!.push(makePet(tables, 7, 10, "d", 10 + i));
  const out = await g.call("PetExtension2.54e_17");
  assert.equal(g.get(out, "54e_17")!.res, true);
  assert.equal(g.get(out, "2201"), undefined);
  assert.equal(g.o.storage![0].race, LITTLE_DRAGON);
});

test("龙泉杯: five 清洗 a day, each a 龙鳞; the next day five more", async () => {
  const h = harness();
  assert.equal(h.get(await h.call("SynthesizeExtension.57_14"), "57_14")!.c, 0);
  const got: number[] = [];
  for (let i = 0; i < CUP_A_DAY; i++) {
    const out = await h.call("SynthesizeExtension.57_11");
    const r = h.get(out, "57_11")!;
    assert.equal(r.res, true);
    assert.ok(SCALES.includes(r.id));
    assert.equal(h.get(out, "onAmountUpdated")!.amount, `2_${r.id}_0_1`);
    got.push(r.id);
  }
  assert.deepEqual([...new Set(got)].sort(), [...SCALES].sort());
  assert.equal(SCALES.reduce((n, id) => n + (h.items[String(id)] ?? 0), 0), CUP_A_DAY);
  assert.equal(h.get(await h.call("SynthesizeExtension.57_14"), "57_14")!.c, CUP_A_DAY);
  assert.equal(h.get(await h.call("SynthesizeExtension.57_11"), "57_11")!.res, false);
  h.next();
  assert.equal(h.get(await h.call("SynthesizeExtension.57_14"), "57_14")!.c, 0);
  assert.equal(h.get(await h.call("SynthesizeExtension.57_11"), "57_11")!.res, true);
});

test("龙族战将: a Lv20 小龙人 with 15 龙鳞 of the color becomes the form at Lv1; others go on", async () => {
  const h = harness(LITTLE_DRAGON, 19);
  const pid = h.o.pets![0].id;
  h.items["409"] = SCALES_TO_EVOLVE;
  assert.equal(h.get(await h.call("PetExtension2.54e_1", { pid, t: 3 }), "54e_1")!.res, 1); // Lv19
  h.o.pets![0].level = 20;
  assert.equal(h.get(await h.call("PetExtension2.54e_1", { pid, t: 1 }), "54e_1")!.res, 1); // no 绿色龙鳞
  const out = await h.call("PetExtension2.54e_1", { pid, t: 3 });
  assert.deepEqual(h.get(out, "54e_1"), { res: 0, pid, raceId: DRAGON_FORMS[3].to });
  assert.equal(h.get(out, "onAmountUpdated")!.amount, `2_409_0_-${SCALES_TO_EVOLVE}`);
  assert.equal(h.items["409"], undefined);
  assert.equal(h.o.pets![0].race, 305);
  assert.equal(h.o.pets![0].level, 1);
  // Another 亚比 (赤羽修行者 and the others): to the handlers before.
  const g = harness(7, 30);
  assert.equal(g.get(await g.call("PetExtension2.54e_1", { pid: g.o.pets![0].id, t: 1 }), "54e_1")!.before, true);
});

test("斩龙: a Lv40 龙族重剑士 first in the bag, after a win against 10302", async () => {
  const h = harness(302, 39);
  const pid = h.o.pets![0].id;
  assert.equal(h.get(await h.call("PetExtension2.54e_18", { pid, sid: 2238 }), "54e_18")!.res, false);
  assert.equal(h.get(await h.call("PetExtension2.54e_5", { pid, sid: 2238 }), "54e_5")!.res, false); // Lv39
  h.o.pets![0].level = 40;
  assert.equal(h.get(await h.call("PetExtension2.54e_5", { pid, sid: 2238 }), "54e_5")!.res, false); // no win
  // Fought at Lv80 so that the win is sure; the task 亚比 is at Lv40.
  h.o.pets![0].level = 80;
  await h.call("PetExtension.54_2", { raceId: 10302 });
  const end = h.get(await h.fight(), "2403")!;
  assert.equal(end.isWin, true);
  assert.equal(h.o.taskPetWon, 10302);
  const out = await h.call("PetExtension2.54e_5", { pid, sid: 2238 });
  assert.deepEqual(h.get(out, "54e_5"), { res: true, pid, sid: 2238 });
  assert.ok(h.get(out, "2231"));
  assert.ok(h.o.pets![0].learned!.includes(2238));
  assert.equal(h.get(await h.call("PetExtension2.54e_18", { pid, sid: 2238 }), "54e_18")!.res, true);
  assert.equal(h.get(await h.call("PetExtension2.54e_5", { pid, sid: 2238 }), "54e_5")!.res, false); // learned
});

test("追月 after the 射击 game; 禁龙咒 not for a 龙族神射手; other skills are not taught here", async () => {
  const h = harness(303, 40);
  const pid = h.o.pets![0].id;
  assert.equal(h.get(await h.call("PetExtension2.54e_5", { pid, sid: 14241 }), "54e_5")!.res, false);
  assert.equal(h.get(await h.call("PetExtension2.54e_5", { pid, sid: 2240 }), "54e_5")!.res, true);
  assert.ok(h.o.pets![0].learned!.includes(2240));
  // Another skill: answered by the handlers before (battle.ts's films, redfeather.ts), not taught here.
  assert.ok(h.get(await h.call("PetExtension2.54e_5", { pid, sid: 1014 }), "54e_5"));
  assert.ok(!h.o.pets![0].learned!.includes(1014));
});
