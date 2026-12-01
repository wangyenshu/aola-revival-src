import assert from "node:assert/strict";
import { test } from "node:test";
import { BattleEngine, WILD_FLEE, award, catchChance, installBattles, parseEffects, type Msg } from "../src/game/sfs2013/battle.ts";
import { catchLevel, skillsAt, type PmData } from "../src/game/sfs2013/pmdata.ts";
import { makePet, statsOf, type PetOwner, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const pm: PmData = {
  species: {
    "1": { n: "兔小子", s: [45, 45, 60, 45, 60, 45], ev: [0, 0, 0, 0, 1, 0], t: [11, 11], bx: 64, xt: "0", c: ["NA", "NA"], evo: "0-1#18-2#36-3", learn: [[0, 1016], [4, 12002], [8, 4014]] },
    "2": { n: "犀利兔", s: [63, 63, 84, 63, 84, 63], ev: [0, 0, 1, 0, 1, 0], t: [11, 11], bx: 141, xt: "0", c: ["NA", "NA"], evo: "0-1#18-2#36-3", learn: [[0, 1016], [4, 12002], [8, 4014]] },
    "10": { n: "朵朵兔", s: [65, 20, 55, 45, 70, 45], ev: [0, 0, 0, 0, 1, 0], t: [14, 14], bx: 64, xt: "0", c: ["0", "0"], evo: "0-10#16-11", learn: [[0, 15009]] },
    "43": { n: "小冰犬", s: [50, 50, 40, 30, 30, 50], ev: [0, 1, 0, 0, 0, 0], t: [14, 14], bx: 64, xt: "0", c: ["1", "0"], evo: "0-43#18-44", learn: [[0, 15009], [4, 1021]] },
  },
  skills: {
    "1016": { n: "噼啪乱击", p: 80, acc: 100, pp: 35, pri: 0, t: 0, k: 0, d: "给对方单体造成伤害" },
    "12002": { n: "生命长河", p: 80, acc: 100, pp: 15, pri: 0, t: 11, k: 1, d: "攻击对方单体，将伤害值的一半转化来回复自己体力值" },
    "4014": { n: "沙林毒气", p: -1, acc: 100, pp: 35, pri: 0, t: 3, k: 2, d: "命中则令对方单体中毒" },
    "15009": { n: "冰牙", p: 60, acc: 100, pp: 25, pri: 0, t: 14, k: 0, d: "10%概率令对方单体冰冻" },
    "1021": { n: "瞪眼", p: -1, acc: 100, pp: 30, pri: 0, t: 0, k: 2, d: "削弱对方单体防御等级1级" },
    "1087": { n: "胜利意志", p: -1, acc: 100, pp: 99, pri: 0, t: 0, k: 2, d: "提升自己攻击等级6级" },
    "1106": { n: "狂暴诅咒", p: -1, acc: 100, pp: 15, pri: 0, t: 0, k: 2, d: "令对方单体混乱，并提升对方攻击等级2级" },
    "11208": { n: "千杀水翔", p: 80, acc: 100, pp: 5, pri: 0, t: 10, k: 1, d: "将周围的水分变为无数根水针来攻击全场" },
    "10003": { n: "火云", p: 160, acc: 100, pp: 5, pri: 0, t: 9, k: 1, d: "攻击自己以外的全场亚比，30％概率烧伤" },
  },
  chart: { "14": { "11": 2 }, "11": { "14": 1 } },
  exp: { "0": Array.from({ length: 100 }, (_, i) => (i + 1) ** 3) },
};
const tables: PetTables = { species: {}, pm };

test("skill effects are read from the descriptions", () => {
  assert.deepEqual(parseEffects("30％概率令对方单体麻痹").status, { name: "麻痹", chance: 30 });
  assert.deepEqual(parseEffects("命中则令对方单体睡眠").status, { name: "睡眠", chance: 100 });
  assert.deepEqual(parseEffects("提升自己攻击和速度的等级各1级").stages, [{ self: true, stats: ["atk", "spd"], delta: 1, chance: 100 }]);
  assert.deepEqual(parseEffects("10%概率削弱对方单体特防等级1级").stages, [{ self: false, stats: ["sdef"], delta: -1, chance: 10 }]);
  assert.deepEqual(parseEffects("提升自己防御和特防的等级各1级，削弱速度等级1级").stages, [
    { self: true, stats: ["def", "sdef"], delta: 1, chance: 100 },
    { self: true, stats: ["spd"], delta: -1, chance: 100 },
  ]);
  assert.equal(parseEffects("攻击对方单体，将伤害值的一半转化来回复自己体力值").drain, 0.5);
  assert.equal(parseEffects("给对方单体造成伤害，自己承受伤害值的1/3").recoil, 1 / 3);
  assert.deepEqual(parseEffects("2回合内攻击对方单体2~5次").hits, [2, 5]);
  // 连击, the other ways the 2013 descriptions write it.
  assert.deepEqual(parseEffects("1回合内攻击对方4-7次，若暴击，每次暴击均回复自身体力最大值的1/10").hits, [4, 7]);
  assert.deepEqual(parseEffects("1回合攻击对方单体4次").hits, [4, 4]);
  assert.deepEqual(parseEffects("1回合发动2次攻击，容易暴击").hits, [2, 2]);
  assert.deepEqual(parseEffects("先发；1回合内撞击对方单体5~10次。自己体力越高，威力越大").hits, [5, 10]);
  assert.deepEqual(parseEffects("1回合内攻击对方全场1~3次，每次攻击均有10%概率令对方冰冻").hits, [1, 3]);
  assert.equal(parseEffects("1回合内攻击对方单体4-7次，每次攻击有5%概率削弱对方命中等级1级").perHit, true);
  // A later turn's: the skill gathers power this turn (本回合…) and hits next turn.
  assert.equal(parseEffects("本回合削弱对方单体防御和速度的等级各1级，下回合攻击对方1-20次").charge, true);
  assert.deepEqual(parseEffects("本回合削弱对方单体防御和速度的等级各1级，下回合攻击对方1-20次").hits, [1, 20]);
  assert.equal(parseEffects("40%概率1回合内发动2次攻击效果，破坏力巨大").hits, undefined, "a chance of a second hit");
  assert.equal(parseEffects("使用后3回合内，每攻击对方1次，就回复自己50点体力值").hits, undefined);
  assert.equal(parseEffects("先发；给对方单体造成伤害").first, true);
  assert.equal(parseEffects("攻击对方单体，必定命中，容易暴击").sure, true);
  assert.equal(parseEffects("回复自己一半的体力值").heal, 0.5);
  assert.equal(parseEffects("攻击对方单体，下回合自己停止行动").recharge, true);
});

test("the number shown is the whole damage; the HP lost stops at what was left", () => {
  const e = new BattleEngine(tables, () => 0.5);
  const mine = makePet(tables, 1, 30, "d", 1);
  const wild = makePet(tables, 43, 5, "d");
  const b = e.start(1, "aixiscene1", { id: 7, name: "a" }, mine, wild, true);
  b.wild.pet.hp = 1;
  const [, r] = e.act(b, b.mine, b.wild, 1016);
  assert.equal(b.wild.pet.hp, 0);
  assert.ok(Number(r.hpInc) < -1, `shown ${r.hpInc}`);
});

test("levels, skills and the catch-level table", () => {
  assert.deepEqual(skillsAt(pm.species["1"], 5), [1016, 12002]);
  assert.deepEqual(catchLevel(0), { clv: 1, ccle: 0, cnx: 30, pct: 0 });
  // 2013 petcatchgiftservice: expLevel[3] = 30 + 60 + round(0.2)*2*15 = 90
  assert.equal(catchLevel(90).clv, 3);
});

test("a skill hits, drains, poisons; attributes multiply", () => {
  const seq = [0.5, 0.99, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5];
  let i = 0;
  const e = new BattleEngine(tables, () => seq[i++ % seq.length]);
  const owner: PetOwner = { id: 7, name: "a" };
  const mine = makePet(tables, 1, 10, "d", 1);
  const wild = makePet(tables, 43, 5, "d");
  const b = e.start(1, "aixiscene1", owner, mine, wild, true);
  const hp0 = wild.hp;
  const [, r] = e.act(b, b.mine, b.wild, 1016);
  assert.equal(r.srt, 0);
  assert.ok(wild.hp < hp0);
  assert.equal(r.hpInc, wild.hp - hp0);
  const [, p] = e.act(b, b.mine, b.wild, 4014);
  assert.equal(b.wild.status, "中毒");
  assert.match(String(p.desc), /中毒了/);
  // Ice is good against grass (chart 14 -> 11 = 2).
  const [, ice] = e.act(b, b.wild, b.mine, 15009);
  assert.equal(ice.eff, 2);
  assert.match(String(ice.desc), /属性克制/);
});

test("属性等级: at most +6 and -6, sent as bal (攻击#防御#特攻#特防#速度#命中#闪避#暴击)", () => {
  const e = new BattleEngine(tables, () => 0.5);
  const owner: PetOwner = { id: 7, name: "a" };
  const b = e.start(1, "aixiscene1", owner, makePet(tables, 1, 10, "d", 1), makePet(tables, 43, 5, "d"), true);
  e.act(b, b.mine, b.mine, 1087);
  e.act(b, b.mine, b.mine, 1087);
  assert.equal(b.mine.stages.atk, 6, "+12 asked: +6");
  for (let i = 0; i < 8; i++) e.act(b, b.wild, b.mine, 1021);
  assert.equal(b.mine.stages.def, -6, "-8 asked: -6");
  const bal = (slot: 0 | 1) => (e.view(b, slot).battleView as { pmList: { pmSView: { bal?: string } }[] }).pmList[0].pmSView.bal;
  assert.equal(bal(0), "6#-6#0#0#0#0#0#0");
  assert.equal(bal(1), "0#0#0#0#0#0#0#0");
});

test("winning gives experience, levels and evolution", () => {
  const pet = makePet(tables, 1, 17, "d", 1);
  pet.exp = 18 ** 3 - 17 ** 3 - 1; // one short of 18
  const r = award(tables, pet, 43, 5);
  assert.equal(pet.level, 18);
  assert.equal(pet.race, 2);
  assert.equal(r.evolvedTo, 2);
  assert.equal(r.msgs[0][0], "2241");
  assert.ok(r.msgs.some(([c, m]) => c === "2242" && m.evolve === 2));
  assert.deepEqual(pet.ev, [0, 1, 0, 0, 0, 0]);
});

test("balls work once the wild 亚比 is weak", () => {
  const e = new BattleEngine(tables, () => 0.5);
  const b = e.start(1, "x", { id: 1, name: "a" }, makePet(tables, 1, 10, "d", 1), makePet(tables, 43, 5, "d"), true);
  assert.equal(catchChance(tables, b.wild, 32, 1), 0);
  b.wild.pet.hp = 1;
  assert.equal(catchChance(tables, b.wild, 32, 1), 0.5);
  assert.equal(catchChance(tables, b.wild, 64, 1), 1);
});

test("the 朵朵兔 (捕获度 0) is caught at any HP; easy 亚比 earlier than a fifth", async () => {
  const { catchHpLimit } = await import("../src/game/sfs2013/battle.ts");
  const e = new BattleEngine(tables, () => 0.5);
  const b = e.start(1, "x", { id: 1, name: "a" }, makePet(tables, 1, 10, "d", 1), makePet(tables, 10, 1, "d"), true);
  assert.equal(catchChance(tables, b.wild, 32, 1), 0.5);
  assert.equal(catchHpLimit(tables, 10), 1);
  assert.equal(catchHpLimit(tables, 43), 0.875);
  assert.equal(catchHpLimit(tables, 1), 0.2);
});

function harness(
  rng: () => number,
  wild: Record<string, { raceId: number; min: number; max: number; common: number; rate: number; hours?: number[] }[]> = { aixiscene1: [{ raceId: 43, min: 3, max: 3, common: 1, rate: 0 }] },
  now?: () => number,
) {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {} } as unknown as World;
  const owner: PetOwner & { items: Record<string, Record<string, number>> } = { id: 10001, name: "小奥拉", items: { "2": { "32": 2, "30": 1 } } };
  owner.pets = [makePet(tables, 1, 12, "d", 1)];
  owner.nextPetId = 1;
  installBattles(world, {
    load: async () => owner,
    save: async () => {},
    tables: async () => tables,
    wild: async () => wild,
    today: () => "2013-01-25",
    rng,
    now,
  });
  const session = { data: {} };
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = {
      params,
      session,
      player: { name: owner.name, room: { name: "aixiscene1" } },
      reply: (o: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, o]),
    } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  return { owner, call };
}

test("a wild battle from the scene to the win", async () => {
  const { owner, call } = harness(() => 0.3);
  assert.deepEqual((await call("PetExtension.54_7"))[0][1], { pms: [{ raceId: 43, min: 3, max: 3, common: 1, rate: 0 }] });
  const start = await call("PetExtension.54_2", { raceId: 43, level: -1, sw: true, id: -1 });
  assert.deepEqual(start.map(([c]) => c), ["2303", "2401"]);
  const join = start[0][1] as { ch: boolean; pmmList: { battleView: { slotId: number; pmList: { pmSView: { r: number; lv: number } }[] } }[] };
  assert.equal(join.ch, true);
  assert.equal(join.pmmList[1].battleView.pmList[0].pmSView.r, 43);
  assert.equal(join.pmmList[1].battleView.pmList[0].pmSView.lv, 3);
  let end: Msg | undefined;
  for (let i = 0; i < 20 && !end; i++) {
    const out = await call("PocketMonsterExtension.1401", { skillId: 1016, tarSId: 1 });
    assert.ok(out.some(([c]) => c === "2411"));
    end = out.find(([c]) => c === "2403");
  }
  assert.ok(end, "the battle ended");
  assert.equal(end![1].isWin, true);
  assert.ok(owner.pets![0].exp > 0 || owner.pets![0].level > 12);
  // Over: further commands are refused.
  assert.equal((await call("PocketMonsterExtension.1401", { skillId: 1016 }))[0][0], "2414");
});

test("泽秒 met wild runs away after its fifth round (WILD_FLEE: 五回合之后就会逃跑)", async () => {
  assert.equal(WILD_FLEE[913], 5);
  // This file's table has no 泽秒: one for this test, with 43's numbers.
  const species = pm.species as Record<string, unknown>;
  species["913"] = { ...(species["43"] as object), n: "泽秒" };
  try {
    const { owner, call } = harness(() => 0.3, { aixiscene1: [{ raceId: 913, min: 1, max: 1, common: 0, rate: 5 }] });
    owner.pets = [makePet(tables, 1, 60, "d", 1)];
    const start = await call("PetExtension.54_2", { raceId: 913, level: -1, sw: true, id: -1 });
    assert.equal((start[0][1] as { ch: boolean }).ch, true, "to be caught");
    const ends: Msg[] = [];
    for (let round = 1; round <= 5; round++) {
      const out = await call("PocketMonsterExtension.1406", { isAuto: true });
      const end = out.find(([c]) => c === "2403");
      if (round < 5) assert.equal(end, undefined, `still there after round ${round}`);
      else if (end) ends.push(end);
    }
    assert.equal(ends.length, 1, "gone after the fifth");
    assert.equal(ends[0][1].isWin, false);
    assert.match(String(ends[0][1].desc), /泽秒逃走了/);
  } finally {
    delete species["913"];
  }
});

test("a rare with hours (托比, 小磁狗: 每天14:00-18:00) is listed and caught only in them, China time", async () => {
  assert.equal(WILD_FLEE[337], 4, "小磁狗: 4回合就要跑");
  const room = { aixiscene1: [{ raceId: 43, min: 3, max: 3, common: 1, rate: 0 }, { raceId: 10, min: 4, max: 4, common: 0, rate: 5, hours: [14, 18] }] };
  // 15:30 and 18:00 China time (07:30 and 10:00 UTC).
  const at = (h: number, m: number) => () => Date.UTC(2013, 0, 25, h - 8, m);
  const day = harness(() => 0.3, room, at(15, 30));
  const listed = (await day.call("PetExtension.54_7"))[0][1] as { pms: { raceId: number }[] };
  assert.deepEqual(listed.pms.map((w) => w.raceId), [43, 10]);
  const caught = await day.call("PetExtension.54_2", { raceId: 10, level: -1, sw: true, id: -1 });
  assert.equal((caught[0][1] as { ch: boolean }).ch, true);
  const late = harness(() => 0.3, room, at(18, 0));
  const later = (await late.call("PetExtension.54_7"))[0][1] as { pms: { raceId: number }[] };
  assert.deepEqual(later.pms.map((w) => w.raceId), [43]);
  const fought = await late.call("PetExtension.54_2", { raceId: 10, level: -1, sw: true, id: -1 });
  assert.equal((fought[0][1] as { ch: boolean }).ch, false, "fought but not caught out of its hours");
});

test("a 守护者's forms in a row (GUARDIAN_RUN): a later form only right after the win over the one before; a loss starts again", async () => {
  // This file's table has no 合金猛将 (102: 10102, 10102, 20102 at Lv60, 80, 100): a weak one, for this test.
  const species = pm.species as Record<string, unknown>;
  species["102"] = { ...(species["43"] as object), n: "合金猛将", s: [1, 1, 1, 1, 1, 1] };
  try {
    const { owner, call } = harness(() => 0.3);
    owner.pets = [makePet(tables, 1, 100, "d", 1)];
    owner.pets[0].skills = [{ id: 1016, name: "噼啪乱击", pp: 35, max: 35 }];
    const ask = async (raceId: number, index: number) => (await call("PetExtension.54_16", { raceId, index }))[0];
    const refused = (m: Msg) => m[0] === "2303" && /一口气连续战胜合金猛将/.test(String(m[1].msg));
    const started = (m: Msg) => m[0] === "2303" && Array.isArray(m[1].pmmList);
    const win = async () => {
      for (let i = 0; i < 20; i++) {
        const end = (await call("PocketMonsterExtension.1401", { skillId: 1016, tarSId: 1 })).find(([c]) => c === "2403");
        if (end) return end[1].isWin === true;
      }
      return false;
    };
    assert.ok(refused(await ask(20102, 2)), "the Lv100 form first: refused");
    assert.ok(refused(await ask(10102, 1)), "the Lv80 form first: refused");
    assert.ok(started(await ask(10102, 0)), "the first form");
    assert.ok(await win());
    assert.ok(refused(await ask(20102, 2)), "the third before the second");
    // The second, run away from: the row starts again.
    assert.ok(started(await ask(10102, 1)), "the second, after the first");
    assert.ok((await call("PocketMonsterExtension.1404")).some(([c, b]) => c === "2414" && b.isEscape), "run away");
    assert.ok(refused(await ask(10102, 1)), "spent");
    assert.ok(refused(await ask(20102, 2)));
    // Three in a row: the last fought; then the row starts again.
    for (const [race, index] of [[10102, 0], [10102, 1], [20102, 2]]) {
      assert.ok(started(await ask(race, index)), `form ${index}`);
      assert.ok(await win(), `form ${index} won`);
    }
    assert.ok(refused(await ask(10102, 1)), "done: from the first again");
  } finally {
    delete species["102"];
  }
});

test("standby (1406, the turn's time ran out with no skill that has uses left): the 亚比 waits, the wild 亚比 acts", async () => {
  const { owner, call } = harness(() => 0.3);
  await call("PetExtension.54_2", { raceId: 43, level: -1, sw: true, id: -1 });
  const hp = owner.pets![0].hp;
  const out = await call("PocketMonsterExtension.1406", { isAuto: true });
  assert.equal(out[0][0], "2421");
  assert.match(String(out[0][1].desc), /什么也没有做/);
  assert.ok(out.some(([c]) => c === "2402" || c === "2411" || c === "2421"), "the wild 亚比's turn follows");
  assert.ok(owner.pets![0].hp <= hp);
});

test("catching needs a weak 亚比 and uses up a ball", async () => {
  const { owner, call } = harness(() => 0.1);
  await call("PetExtension.54_2", { raceId: 43 });
  const early = await call("PocketMonsterExtension.1405", { tarSId: 1, itemId: 32 });
  assert.deepEqual(early.map(([c]) => c), ["2415"], "refused: no turn passes");
  assert.equal(early[0][1].pmId, 0);
  assert.equal(early[0][1].refused, true);
  assert.equal(owner.items["2"]["32"], 2, "no ball spent while it is too strong");
  // A 体力糖 at full strength is refused (no turn passes); hurt, it is used up.
  const full = await call("PocketMonsterExtension.1402", { itemId: 30 });
  assert.equal(full[0][1].refused, true);
  assert.equal(owner.items["2"]["30"], 1);
  owner.pets![0].hp = 1;
  const out0 = await call("PocketMonsterExtension.1402", { itemId: 30 });
  assert.equal(out0[0][0], "onAmountUpdated");
  assert.equal(owner.items["2"]["30"], undefined);
});

test("escaping ends the battle", async () => {
  const { call } = harness(() => 0.5);
  await call("PetExtension.54_2", { raceId: 43 });
  const out = await call("PocketMonsterExtension.1404", {});
  assert.deepEqual(out.map(([c]) => c), ["2414"]);
  assert.equal(out[0][1].isEscape, true);
});

test("a 百分百亚比球 catches at once: the 亚比 joins the bag", async () => {
  const { owner, call } = harness(() => 0.5);
  owner.items["2"]["64"] = 1;
  await call("PetExtension.54_2", { raceId: 43 });
  const out = await call("PocketMonsterExtension.1405", { tarSId: 1, itemId: 64 });
  assert.deepEqual(out.map(([c]) => c), ["onAmountUpdated", "2415", "2403"]);
  const caught = out[1][1];
  assert.ok(Number(caught.pmId) > 0);
  assert.equal(caught.lc, 1);
  assert.equal(out[2][1].isCatched, true);
  assert.equal(owner.pets!.length, 2);
  assert.equal(owner.pets![1].race, 43);
  assert.ok((owner.catchExp ?? 0) > 0);
  assert.equal(owner.items["2"]["64"], undefined);
});

test("a story quest's task 亚比 (variant * 10000 + species): at the player's level, not to be caught, and the win finishes its step", async () => {
  const { registerTaskTables, skipTo } = await import("../src/game/sfs2013/tasks.ts");
  registerTaskTables({ defines: { "59": [0, "62,63"], "62": [101, "10043,1"], "63": [11, ""] }, starters: { "59": { type: 11, pre: [], name: "干涸的河床" } } });
  const { owner, call } = harness(() => 0.3);
  skipTo(owner as never, 62, 1);
  const start = await call("PetExtension.54_2", { raceId: 20043, level: -1, sw: true, id: -1 });
  assert.deepEqual(start.map(([c]) => c), ["2303", "2401"]);
  const join = start[0][1] as { ch: boolean; pmmList: { battleView: { pmList: { pmSView: { r: number; lv: number } }[] } }[] };
  assert.equal(join.ch, false);
  assert.equal(join.pmmList[1].battleView.pmList[0].pmSView.r, 43);
  assert.equal(join.pmmList[1].battleView.pmList[0].pmSView.lv, 14, "the player's 12, two more for variant 2");
  // Not the step's 亚比 (it asks for 10043): the step stays.
  let out: Msg[] = [];
  for (let i = 0; i < 40 && !out.some(([c]) => c === "2403"); i++) out = await call("PocketMonsterExtension.1401", { skillId: 1016, tarSId: 1 });
  assert.ok(!out.some(([c]) => c === "10-1"));
  owner.pets![0].hp = 999;
  await call("PetExtension.54_2", { raceId: 10043, level: 3 });
  out = [];
  for (let i = 0; i < 40 && !out.some(([c]) => c === "2403"); i++) out = await call("PocketMonsterExtension.1401", { skillId: 1016, tarSId: 1 });
  const end = out.find(([c]) => c === "2403")!;
  assert.equal(end[1].isWin, true);
  // The script waiting for this fight compares PetFightEvent.raceId with the number it asked for.
  assert.equal(end[1].raceId, 10043);
  assert.deepEqual(out.filter(([c]) => c === "10-1").map(([, b]) => (b as { t: { ti: number } }).t.ti), [62, 63]);
});

test("no PP left: the 亚比 does nothing that turn (no 挣扎), the wild 亚比 acts", async () => {
  const { owner, call } = harness(() => 0.3);
  await call("PetExtension.54_2", { raceId: 43, level: -1, sw: true, id: -1 });
  for (const s of owner.pets![0].skills) s.pp = 0;
  const out = await call("PocketMonsterExtension.1401", { skillId: 0, tarSId: 1 });
  assert.equal(out[0][0], "2421");
  assert.match(String(out[0][1].desc), /技能次数用完了，什么也没有做/);
  assert.ok(!out.some(([c, m]) => c === "2411" && m.reqSId === 0), "no 挣扎");
});

test("自动战斗仪: after each of its battles every 亚比 of the bag has all its 体力 and PP back", async () => {
  const { owner, call } = harness(() => 0.3);
  owner.pets!.push(makePet(tables, 1, 12, "d", 2));
  (owner as PetOwner & { boosts?: { auto?: number } }).boosts = { auto: 3 };
  const start = await call("PetExtension.54_2", { raceId: 43, level: -1, sw: true, id: -1 });
  assert.equal((start.find(([c]) => c === "2401")![1] as { auto?: boolean }).auto, true);
  owner.pets![1].hp = 1;
  owner.pets![1].skills[0].pp = 0;
  let end: Msg | undefined;
  for (let i = 0; i < 20 && !end; i++) end = (await call("PocketMonsterExtension.1401", { skillId: 1016, tarSId: 1 })).find(([c]) => c === "2403");
  assert.ok(end, "the battle ended");
  assert.match(String(end![1].desc), /自动战斗仪回复了亚比的全部状态/);
  for (const p of owner.pets!) {
    assert.equal(p.hp, statsOf(p, tables)[0]);
    assert.ok(p.skills.every((s) => s.pp === s.max));
  }
  // Without it: as the battle left them.
  const { owner: o2, call: c2 } = harness(() => 0.3);
  await c2("PetExtension.54_2", { raceId: 43, level: -1, sw: true, id: -1 });
  for (let i = 0; i < 20; i++) if ((await c2("PocketMonsterExtension.1401", { skillId: 1016, tarSId: 1 })).some(([c]) => c === "2403")) break;
  assert.ok(o2.pets![0].skills.some((s) => s.pp < s.max));
});

test("狂暴诅咒: 混乱 for 2 or 3 of the foe's actions, each a 1/3 chance of hitting itself (harder, its 攻击 up 2)", () => {
  let confusedActions = 0;
  let selfHits = 0;
  let applied = 0;
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (let run = 0; run < 400; run++) {
    const e = new BattleEngine(tables, rnd);
    const mine = makePet(tables, 2, 50, "d", 1);
    const wild = makePet(tables, 2, 50, "d");
    const b = e.start(1, "aixiscene1", { id: 7, name: "a" }, mine, wild, true);
    const lines: string[] = [];
    assert.equal(e.applyStatus(b.wild, "混乱", lines), true);
    applied++;
    const span = b.wild.confuse - 1;
    assert.ok(span === 2 || span === 3, `confused for ${span}`);
    for (let k = 0; k < 4 && b.wild.confuse > 0; k++) {
      const before = b.wild.pet.hp;
      const was = b.wild.confuse;
      const [, body] = e.act(b, b.wild, b.mine, 1016);
      if (was > 1) confusedActions++;
      if (b.wild.pet.hp < before) {
        selfHits++;
        // The skill is used as ever (its film plays), at the user itself.
        assert.deepEqual([body.srt, body.confHit, body.tarSId, body.id], [0, true, 1, 1016]);
        assert.match(String(body.desc), /使用了.*\n.*混乱中攻击了自己/);
      }
      b.wild.pet.hp = before;
    }
    assert.equal(b.wild.confuse, 0);
  }
  const rate = selfHits / confusedActions;
  assert.ok(applied === 400 && rate > 0.27 && rate < 0.4, `self-hit rate ${rate}`);
  // The skill: 混乱 and the foe's 攻击 up 2.
  const fx = parseEffects("令对方单体混乱，并提升对方攻击等级2级");
  assert.deepEqual(fx.status, { name: "混乱", chance: 100 });
  assert.deepEqual(fx.stages, [{ self: false, stats: ["atk"], delta: 2, chance: 100 }]);
});

test("攻击全场 (千杀水翔) hits the user too; 自己以外的全场 and 对方全场 spare it", () => {
  assert.equal(parseEffects("将周围的水分变为无数根水针来攻击全场").wholeField, true);
  assert.equal(parseEffects("给全场亚比造成伤害").wholeField, true);
  assert.equal(parseEffects("攻击全场，10％概率烧伤").wholeField, true);
  assert.equal(parseEffects("攻击自己以外的全场亚比，30％概率烧伤").wholeField, undefined);
  assert.equal(parseEffects("攻击对方全场，50%概率冰冻").wholeField, undefined);
  const e = new BattleEngine(tables, () => 0.5);
  const mine = makePet(tables, 2, 50, "d", 1);
  const wild = makePet(tables, 2, 50, "d");
  const b = e.start(1, "aixiscene1", { id: 7, name: "a" }, mine, wild, true);
  const before = [b.mine.pet.hp, b.wild.pet.hp];
  const [, r] = e.act(b, b.mine, b.wild, 11208);
  assert.ok(b.wild.pet.hp < before[1], "the foe hit");
  assert.ok(b.mine.pet.hp < before[0], "the user hit too");
  assert.match(JSON.stringify(r), /自己也被波及了/);
  assert.equal(r.selfHpInc, b.mine.pet.hp - before[0]);
  const b2 = e.start(1, "aixiscene1", { id: 7, name: "a" }, makePet(tables, 2, 50, "d", 1), makePet(tables, 2, 50, "d"), true);
  const hp2 = b2.mine.pet.hp;
  e.act(b2, b2.mine, b2.wild, 10003);
  assert.equal(b2.mine.pet.hp, hp2, "自己以外的全场: not the user");
});

test("玄皇耀凌's 元素 (Battle.boss.element): each round 寒水 速度-2, 熔火 双防-1, 天雷 a fifth of the 体力; turned every 5 rounds", () => {
  const e = new BattleEngine(tables, () => 0.5);
  const b = e.start(1, "x", { id: 1, name: "a" }, makePet(tables, 1, 50, "d", 1), makePet(tables, 43, 50, "d"), true);
  b.boss = { element: { kinds: ["寒水", "熔火", "天雷"], chance: 100, rotate: 5 } };
  for (let r = 0; r < 5; r++) {
    b.turn = r;
    e.endOfTurn(b);
  }
  assert.equal(b.mine.stages.spd, -6, "速度 down 2 a round, to -6");
  assert.equal(b.mine.stages.def, 0);
  b.turn = 5;
  e.endOfTurn(b);
  assert.equal(b.mine.stages.def, -1, "熔火 from the 6th round");
  assert.equal(b.mine.stages.sdef, -1);
  const hp = (b.mine.pet.hp = b.mine.stats[0]);
  b.turn = 10;
  e.endOfTurn(b);
  assert.equal(b.mine.pet.hp, hp - Math.floor(b.mine.stats[0] / 5), "天雷 from the 11th: a fifth");
  // One 元素, now and then.
  const e2 = new BattleEngine(tables, () => 0.9);
  const b2 = e2.start(1, "x", { id: 1, name: "a" }, makePet(tables, 1, 50, "d", 1), makePet(tables, 43, 50, "d"), true);
  b2.boss = { element: { kinds: ["寒水"], chance: 50 } };
  e2.endOfTurn(b2);
  assert.equal(b2.mine.stages.spd ?? 0, 0, "not this round");
});

test("辉刃艾恩's traits (Battle.boss): 双防-1 every 5 rounds; after its 浴火重生, 200 体力 back each round", () => {
  const e = new BattleEngine(tables, () => 0.5);
  const b = e.start(1, "x", { id: 1, name: "a" }, makePet(tables, 1, 50, "d", 1), makePet(tables, 43, 50, "d"), true);
  b.boss = { downEvery: { every: 5, stats: ["def", "sdef"], delta: -1 }, reviveHeal: 200 };
  b.wild.revive = true;
  b.wild.pet.hp = 10;
  for (let r = 0; r < 5; r++) {
    b.turn = r;
    e.endOfTurn(b);
  }
  assert.equal(b.mine.stages.def, -1, "at the 5th round");
  assert.equal(b.mine.stages.sdef, -1);
  assert.equal(b.wild.pet.hp, 10, "no 体力 back before its 重生");
  b.wild.revive = false;
  b.turn = 5;
  e.endOfTurn(b);
  assert.equal(b.wild.pet.hp, Math.min(b.wild.stats[0], 210));
});
