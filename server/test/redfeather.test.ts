import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { FILM_SKILLS, installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { hitbrickScrolls, installRedFeather, SECRET_SKILLS, type RedFeatherOwner } from "../src/game/sfs2013/redfeather.ts";
import { makePet, speciesOf, type PetOwner, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
};

function harness(race = 736, level = 30) {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers } as unknown as World;
  const o: RedFeatherOwner & PetOwner & { id: number; name: string; score: number } = { id: 10001, name: "小奥拉", items: {}, score: 0 };
  o.pets = [makePet(tables, race, level, "d", 1)];
  o.nextPetId = 2;
  // What answered before: the 54e_1 and 57_8 of other panels.
  world.xt("PetExtension2.54e_1", (ctx) => ctx.reply({ res: 9, before: true }, "54e_1"));
  world.xt("SynthesizeExtension.57_8", (ctx) => ctx.reply({ res: 9, before: true }, "57_8"));
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => "2013-01-20", rng: () => 0.5, now: () => 1_000_000 });
  installRedFeather(world, { load: async () => o, save: async () => {}, tables: async () => tables });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = {
      params,
      session: { id: 1 },
      player: { name: o.name, room: { name: "temple16" } },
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
  return { o, items, call, get, fight };
}

test("赤羽: the four forms and the ten skills of the 秘籍 are in the tables", () => {
  for (const race of [736, 737, 738, 739]) assert.ok(speciesOf(tables, race), `亚比 ${race}`);
  for (const sid of Object.keys(SECRET_SKILLS)) assert.ok(tables.pm.skills[sid], `skill ${sid}`);
});

test("修炼台: 赤羽武士 after a win against the panel's 赤羽武士 at Lv30", async () => {
  const h = harness(736, 29);
  const pid = h.o.pets![0].id;
  assert.equal(h.get(await h.call("PetExtension2.54e_1", { pid, t: 1 }), "54e_1")!.res, 1); // Lv29
  h.o.pets![0].level = 30;
  assert.equal(h.get(await h.call("PetExtension2.54e_1", { pid, t: 1 }), "54e_1")!.res, 1); // no win yet
  // The win is what counts here: fought at Lv80 (the task 亚比 stays at the panel's Lv30), not to lose to a crit.
  h.o.pets![0].level = 80;
  await h.call("PetExtension.54_2", { raceId: 20737, level: 30 });
  const end = h.get(await h.fight(), "2403")!;
  assert.equal(end.isWin, true);
  assert.equal(end.raceId, 20737); // the panel's FIGHT_END check
  assert.equal(h.o.taskPetWon, 20737);
  h.o.pets![0].level = 30;
  const r = h.get(await h.call("PetExtension2.54e_1", { pid, t: 1 }), "54e_1")!;
  assert.deepEqual(r, { res: 0, pid, raceId: 737 });
  // “进化成功后会变回1级”: a Lv1 赤羽武士 with its first skills.
  const pet = h.o.pets![0];
  assert.equal(pet.race, 737);
  assert.equal(pet.level, 1);
  assert.equal(pet.exp, 0);
  assert.deepEqual(pet.ev, [0, 0, 0, 0, 0, 0]);
  assert.deepEqual(pet.skills.map((x) => x.id), makePet(tables, 737, 1, "d", 9).skills.map((x) => x.id));
  assert.equal(h.o.taskPetWon, undefined);
});

test("修炼台: 赤羽阴阳师 at Lv30; only the first 亚比 of the bag; other 亚比 go on to the other panels", async () => {
  const h = harness(736, 30);
  h.o.pets!.unshift(makePet(tables, 1300, 50, "d", 5));
  const pid = h.o.pets![1].id;
  assert.equal(h.get(await h.call("PetExtension2.54e_1", { pid, t: 2 }), "54e_1")!.res, 1);
  h.o.pets!.reverse();
  assert.deepEqual(h.get(await h.call("PetExtension2.54e_1", { pid, t: 2 }), "54e_1"), { res: 0, pid, raceId: 738 });
  assert.equal(h.get(await h.call("PetExtension2.54e_1", { pid: 5, t: 1 }), "54e_1")!.before, true);
});

test("修炼台: 赤羽忍者 at Lv40, with a 蓝宝石 or for 20 蓝卷轴", async () => {
  const h = harness(736, 39);
  const pid = h.o.pets![0].id;
  h.o.vip = true;
  assert.equal(h.get(await h.call("PetExtension2.54e_1", { pid, t: 3 }), "54e_1")!.res, 1); // Lv39
  h.o.pets![0].level = 40;
  h.o.vip = false;
  assert.equal(h.get(await h.call("PetExtension2.54e_1", { pid, t: 3 }), "54e_1")!.res, 1); // no 蓝宝石
  h.items["480"] = 19;
  assert.equal(h.get(await h.call("PetExtension2.54e_1", { pid, t: 4 }), "54e_1")!.res, 1);
  h.items["480"] = 20;
  const out = await h.call("PetExtension2.54e_1", { pid, t: 4 });
  assert.deepEqual(h.get(out, "onAmountUpdated"), { amount: "2_480_0_-20" });
  assert.deepEqual(h.get(out, "54e_1"), { res: 0, pid, raceId: 739 });
  assert.equal(h.items["480"], undefined);

  const m = harness(736, 40);
  m.o.vip = true;
  assert.deepEqual(m.get(await m.call("PetExtension2.54e_1", { pid: m.o.pets![0].id, t: 3 }), "54e_1")!.raceId, 739);
});

test("赤羽神功秘籍: a skill of its form for 5 赤羽卷轴 at Lv30, then viewAllSkill's answer", async () => {
  const h = harness(739, 30);
  const pid = h.o.pets![0].id;
  h.items["587"] = 9;
  const out = await h.call("PetExtension2.54e_5", { pid, sid: 17221 });
  assert.deepEqual(out.map(([c]) => c), ["onAmountUpdated", "54e_5", "2231"]);
  assert.deepEqual(h.get(out, "onAmountUpdated"), { amount: "2_587_0_-5" });
  assert.deepEqual(h.get(out, "54e_5"), { res: true, pid, sid: 17221 });
  assert.ok(h.get(out, "2231")!.skills.some((s: { id: number }) => s.id === 17221));
  assert.equal(h.items["587"], 4);
  assert.ok(h.o.pets![0].learned!.includes(17221));
  // Known already, then too few 卷轴.
  h.items["587"] = 10;
  assert.equal(h.get(await h.call("PetExtension2.54e_5", { pid, sid: 17221 }), "54e_5")!.res, false);
  h.items["587"] = 4;
  assert.equal(h.get(await h.call("PetExtension2.54e_5", { pid, sid: 2257 }), "54e_5")!.res, false);
  assert.equal(h.items["587"], 4);
});

test("赤羽神功秘籍: the forms each skill is for, and Lv30", async () => {
  const w = harness(737, 30);
  w.items["587"] = 20;
  const pid = w.o.pets![0].id;
  assert.equal(w.get(await w.call("PetExtension2.54e_5", { pid, sid: 14269 }), "54e_5")!.res, false); // 阴阳师's
  assert.equal(w.get(await w.call("PetExtension2.54e_5", { pid, sid: 17224 }), "54e_5")!.res, false); // 忍者's
  assert.equal(w.get(await w.call("PetExtension2.54e_5", { pid, sid: 2259 }), "54e_5")!.res, true);
  const y = harness(738, 29);
  y.items["587"] = 20;
  assert.equal(y.get(await y.call("PetExtension2.54e_5", { pid: y.o.pets![0].id, sid: 14270 }), "54e_5")!.res, false);
  y.o.pets![0].level = 30;
  assert.equal(y.get(await y.call("PetExtension2.54e_5", { pid: y.o.pets![0].id, sid: 14270 }), "54e_5")!.res, true);
  // The films' skills (battle.ts) are still theirs.
  const [race, sid] = Object.entries(FILM_SKILLS)[0];
  const f = harness(Number(race), 30);
  assert.equal(f.get(await f.call("PetExtension2.54e_5", { pid: f.o.pets![0].id, sid }), "54e_5")!.res, true);
});

test("忍术修炼: the 赤羽卷轴 caught, at most those of the stages reached", async () => {
  assert.equal(hitbrickScrolls(18, 3), 9);
  assert.equal(hitbrickScrolls(18, 2), 9);
  assert.equal(hitbrickScrolls(18, 1), 5);
  assert.equal(hitbrickScrolls(18, 0), 2);
  assert.equal(hitbrickScrolls(7, 2), 3);
  assert.equal(hitbrickScrolls(-4, 2), 0);
  const h = harness();
  const out = await h.call("PeriodicActiveExtension.ZhuQ_1", { b: 10, level: 2 });
  assert.deepEqual(h.get(out, "onAmountUpdated"), { amount: "2_587_0_5" });
  assert.deepEqual(h.get(out, "ZhuQ_1"), { bns: [{ type: 2, id: 587, num: 5 }] });
  assert.equal(h.items["587"], 5);
  assert.deepEqual(await h.call("PeriodicActiveExtension.ZhuQ_1", { b: 0, level: 0 }), [["ZhuQ_1", { bns: [] }]]);
  h.items["587"] = 9998;
  assert.deepEqual(h.get(await h.call("PeriodicActiveExtension.ZhuQ_1", { b: 6, level: 1 }), "ZhuQ_1"), { bns: [{ type: 2, id: 587, num: 1 }] });
});

test("忍术修炼's 兑换: the old 卷轴, one 赤羽卷轴 each", async () => {
  const h = harness();
  h.items["478"] = 3;
  const out = await h.call("SynthesizeExtension.57_8", { id: 338, num: 2 });
  assert.deepEqual(out, [
    ["onAmountUpdated", { amount: "2_478_0_-2" }],
    ["onAmountUpdated", { amount: "2_587_0_2" }],
    ["57_8", { res: 1, id: 338 }],
  ]);
  assert.equal(h.items["478"], 1);
  assert.equal(h.items["587"], 2);
  assert.equal(h.get(await h.call("SynthesizeExtension.57_8", { id: 338, num: 2 }), "57_8")!.res, 0);
  h.items["480"] = 5;
  h.items["587"] = 9998;
  assert.equal(h.get(await h.call("SynthesizeExtension.57_8", { id: 340, num: 2 }), "57_8")!.res, 3);
  assert.equal(h.items["480"], 5);
  assert.equal(h.get(await h.call("SynthesizeExtension.57_8", { id: 117, num: 1 }), "57_8")!.before, true);
});
