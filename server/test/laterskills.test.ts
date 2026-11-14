// The words of the skills of 2013–14 (skilltext.ts) and what the battle does with them.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { BattleEngine } from "../src/game/sfs2013/battle.ts";
import { makePet, type PetTables } from "../src/game/sfs2013/pets.ts";
import { readSkill } from "../src/game/sfs2013/skilltext.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
};
const skillNamed = (n: string) => Number(Object.entries(tables.pm.skills).find(([, s]) => s.n === n)![0]);
const read = (d: string) => {
  const r = readSkill(d);
  assert.equal(r.unread, "", d);
  return r.fx;
};

/** A battle against 兔小子 where every chance comes (rng 0) or none does (0.99). */
function fight(skill: string, rng = () => 0) {
  const e = new BattleEngine(tables, rng);
  const mine = makePet(tables, 323, 100, "d", 1);
  const wild = makePet(tables, 1, 60, "d");
  mine.skills = [{ id: skillNamed(skill), name: skill, pp: 10, max: 10 }];
  wild.skills = [{ id: 1016, name: "噼啪乱击", pp: 30, max: 30 }];
  wild.hp = 99999;
  const b = e.start(1, "x", { id: 1, name: "a" }, mine, wild, true);
  b.wild.stats[0] = 99999;
  return { e, b, mine, wild };
}

test("若/每次 <a condition>，则 …: the words after it, each under it", () => {
  assert.deepEqual(read("攻击对方单体2次，若暴击则令对方麻痹").statuses, [{ name: "麻痹", chance: 100, cond: { crit: true } }]);
  const fx = read("若对方已混乱或睡眠则造成1.5倍伤害，若伤害超过350则令对方睡眠");
  assert.deepEqual(fx.powerIf, [
    { cond: { foeStatus: "混乱" }, mult: 1.5 },
    { cond: { foeStatus: "睡眠" }, mult: 1.5 },
  ]);
  assert.deepEqual(fx.statuses, [{ name: "睡眠", chance: 100, cond: { dmgOver: 350 } }]);
  // 对已X目标 is 若对方已X则; 秒杀已X的目标 likewise.
  assert.deepEqual(read("命中则令对方混乱，对已混乱目标造成3倍伤害").powerIf, [{ cond: { foeStatus: "混乱" }, mult: 3 }]);
  assert.deepEqual(read("60%概率秒杀已烧伤的目标").ohkoIf, { chance: 60, cond: { foeStatus: "烧伤" } });
  // A lasting effect under one is placed only when it holds.
  const g = read("攻击对方单体，若对方已束缚则保护自己属性等级2回合不被削弱，若对方已衰弱则有20%概率吸取对方全属性等级1级");
  assert.deepEqual(g.timed, [{ who: "self", kind: "guard", turns: 2, placeIf: { foeStatus: "束缚" } }]);
  assert.equal(g.stealStages?.chance, 20);
  assert.deepEqual(
    read("命中则提升自己攻击和命中1级，战王圣域中额外提升速度1级").stages.find((x) => x.cond),
    { self: true, stats: ["spd"], delta: 1, chance: 100, cond: { field: "战王" } },
  );
});

test("the lasting effects: each blow taken or given, each round, the next turn", () => {
  assert.deepEqual(read("提升自己防御和特防等级1级，使用后4回合内每次受到攻击有30%概率令对方中毒").timed, [
    { who: "self", kind: "onhurt", turns: 4, chance: 30, status: "中毒" },
  ]);
  assert.deepEqual(read("使用后3回合每回合提升攻击、速度等级1级").timed, [{ who: "self", kind: "stagesEachTurn", turns: 3, chance: 100, stats: ["atk", "spd"], delta: 1 }]);
  assert.deepEqual(read("命中则每回合削弱对方特防1-2级，持续4回合").timed, [{ who: "foe", kind: "stagesEachTurn", turns: 4, chance: 100, stats: ["sdef"], delta: -1, deltaMax: -2 }]);
  assert.deepEqual(read("本回合提升自己攻击和闪避等级1级，下回合的攻击必定命中并且会将伤害值的1/2用来回复自己体力值").timed, [
    { who: "self", kind: "sure", turns: 2 },
    { who: "self", kind: "drain", turns: 2, f: 0.5 },
  ]);
  assert.deepEqual(read("攻击对方单体，50%概率提升自己攻击和暴击等级1级或削弱对方防御和闪避等级1级").stages, [
    { self: true, stats: ["atk", "crit"], delta: 1, chance: 50, or: { self: false, stats: ["def", "eva"], delta: -1 } },
  ]);
});

test("对方每次受到烧伤伤害则…: each time the burn hurts it, its 双防 go to the user", () => {
  const f = fight("★先锋炽焰");
  f.e.skillTurn(f.b, f.mine.skills[0].id);
  assert.equal(f.b.wild.status, "烧伤");
  const [def, mineDef] = [f.b.wild.stages.def, f.b.mine.stages.def];
  f.e.endOfTurn(f.b);
  assert.equal(f.b.wild.stages.def, def - 1);
  assert.equal(f.b.mine.stages.def, mineDef + 1);
});

test("若对方已烧伤则额外吸取对方200点体力值: only on a burnt foe", () => {
  const fx = readSkill(tables.pm.skills[String(skillNamed("炎龙灭世"))].d).fx;
  assert.deepEqual(fx.stealHp, { n: 200, cond: { foeStatus: "烧伤" } });
  const f = fight("炎龙灭世");
  const plain = f.e.skillTurn(f.b, f.mine.skills[0].id);
  assert.ok(!plain.some(([, m]) => String(m.desc ?? "").includes("吸取了")));
  const g = fight("炎龙灭世");
  g.b.wild.status = "烧伤";
  g.b.wild.statusLeft = 5;
  g.b.mine.pet.hp = 1;
  const out = g.e.skillTurn(g.b, g.mine.skills[0].id);
  assert.ok(out.some(([, m]) => String(m.desc ?? "").includes("吸取了")), JSON.stringify(out.map(([, m]) => m.desc)));
});

test("later words: 技能威力N%, 免疫伤害 by a chance, 回合末 heals, a heal only when hurt", () => {
  assert.deepEqual(read("先发，提升自己技能威力30%并免疫异常状态，持续3回合").timed, [
    { who: "self", kind: "power", turns: 3, mult: 1.3 },
    { who: "self", kind: "nostatus", turns: 3 },
  ]);
  assert.deepEqual(read("先发，使用后每回合提升自己速度和命中1级并有20%概率免疫伤害，持续10回合").timed[0], { who: "self", kind: "dodge", turns: 10, phys: 20, spec: 20 });
  assert.deepEqual(read("先发，提升自身伤害抗性30%并回合末回复15%最大体力值，持续3回合").timed[1], { who: "self", kind: "regen", turns: 3, f: 0.15 });
  assert.deepEqual(read("提升自己全属性1级，使用时未受到伤害则额外提升暴击2级，若已受到伤害则回复300点体力值").healFlatIf, { n: 300, cond: { hurt: true } });
});

test("超奥义 words: 护盾, 斩杀, marks with layers, skills set off by name, the generic animation", () => {
  new BattleEngine(tables, () => 0); // makes the skills set off by name known
  const words = (id: number) => readSkill(tables.pm.skills[String(id)].d);
  // 岩海之心: a 护盾 of half the most 体力; when it breaks the other is frozen.
  const shell = words(26117).fx;
  assert.deepEqual(shell.makeShield, { kind: "max", f: 0.5 });
  assert.deepEqual(shell.timed.find((x) => x.kind === "onbreak")?.status, "冰冻");
  // 修罗奥魂诀: 斩杀500点体力以下, 100 more for each round out.
  assert.deepEqual(words(30071).fx.execute, { n: 500, grow: 100 });
  // 星神古魂: 3 layers; under half its 体力 a layer heals 40% and raises all by 1.
  const ancient = words(33056).fx;
  assert.deepEqual(ancient.stacks, [{ who: "self", name: "星神古魂", n: 3 }]);
  const hp = ancient.timed.find((x) => x.kind === "stackHp")!;
  assert.deepEqual([hp.mark, hp.below, hp.then?.healAfter?.f, hp.then?.stages[0]?.delta], ["古魂", 0.5, 0.4, 1]);
  // 奇迹逆转 sets off 玄王甲: its 保护属性 and 倒置 of its own lowered stages come with it.
  const turn = words(33057).fx;
  assert.equal(turn.healFlat, 1000);
  assert.deepEqual(turn.invert, { self: "down" });
  assert.ok(turn.timed.some((x) => x.kind === "guard"));
  // A skill with no animation of its own plays the later generic one.
  assert.equal(tables.pm.skills["30071"].ge, 10002900);
});

test("marks in battle: 星神古魂's layer heals once its 体力 is under half", () => {
  const f = fight("星神古魂");
  // The 超奥义 is used as a skill of the four here.
  f.e.skillTurn(f.b, f.mine.skills[0].id);
  assert.equal(f.b.mine.stacks?.["星神古魂"], 3);
  f.b.mine.pet.hp = Math.floor(f.b.mine.stats[0] * 0.3);
  const before = f.b.mine.pet.hp;
  f.e.endOfTurn(f.b);
  assert.equal(f.b.mine.stacks?.["星神古魂"], 2);
  assert.ok(f.b.mine.pet.hp > before);
});

test("every 超奥义 is read to the last word", () => {
  new BattleEngine(tables, () => 0);
  const ids = [...new Set(Object.values(tables.pm.species).filter((s) => s.ao).map((s) => s.ao!))];
  assert.equal(ids.length, 59);
  const left = ids.map((id) => [tables.pm.skills[String(id)].n, readSkill(tables.pm.skills[String(id)].d).unread]).filter(([, u]) => u);
  assert.deepEqual(left, []);
});

/** A battle of a 亚比 of that species against 兔小子, with that one skill. */
function fightAs(race: number, skillId: number, rng = () => 0) {
  const e = new BattleEngine(tables, rng);
  const mine = makePet(tables, race, 100, "d", 1);
  const wild = makePet(tables, 1, 60, "d");
  mine.skills = [{ id: skillId, name: tables.pm.skills[String(skillId)].n, pp: 10, max: 10 }];
  wild.skills = [{ id: 1016, name: "噼啪乱击", pp: 30, max: 30 }];
  wild.hp = 99999;
  const b = e.start(1, "x", { id: 1, name: "a" }, mine, wild, true);
  b.wild.stats[0] = 99999;
  return { e, b };
}
const raceOf = (ao: number) => Number(Object.entries(tables.pm.species).find(([, s]) => s.ao === ao)![0]);

test("超奥义 in battle: 元素领域's elements, 煌炎阳's doubled marks, 禅's heals that hurt, 诅咒", () => {
  // 元素领域: an element each round; a blow taken (every chance comes) uses one for a status.
  const el = fightAs(raceOf(33072), 33072);
  el.e.skillTurn(el.b, 33072);
  el.e.endOfTurn(el.b);
  const held = Object.entries(el.b.mine.stacks ?? {}).filter(([k]) => k.endsWith("元素"));
  assert.equal(held.reduce((n, [, v]) => n + v, 0) >= 1, true);
  el.e.skillTurn(el.b, 33072);
  assert.ok(el.b.wild.status, "the attacker took a status from an element");
  // 煌炎阳: the other's 古魂印记 doubled, one more with each layer given.
  const g = fightAs(raceOf(33055), 33055);
  g.b.wild.stacks = { 古魂印记: 2 };
  g.e.skillTurn(g.b, 33055);
  assert.equal(g.b.wild.stacks.古魂印记, 4);
  assert.ok(g.b.mine.timed.some((x) => x.kind === "stackGive" && x.n === 1));
  // 禅: 停止行动 and 束缚; meanwhile its heals hurt it.
  const z = fightAs(raceOf(32073), 32073);
  z.e.skillTurn(z.b, 32073);
  const hp = z.b.wild.pet.hp;
  (z.e as unknown as { heal(f: unknown, n: number): number }).heal(z.b.wild, 100);
  assert.equal(z.b.wild.pet.hp, hp - 100);
  // 诅咒 (狂风暴雨: at the lowest 速度, 40% of 诅咒 instead): a quarter of the most 体力 a round.
  const c = fightAs(raceOf(26052), 26052);
  c.e.skillTurn(c.b, 26052);
  c.b.wild.stages.spd = -6;
  c.e.endOfTurn(c.b);
  assert.ok(c.b.wild.timed.some((x) => x.from === "诅咒"));
  const before = c.b.wild.pet.hp;
  c.e.endOfTurn(c.b);
  assert.ok(c.b.wild.pet.hp < before);
  assert.match(String((c.e.view(c.b, 1) as { battleView: { pmList: { pmSView: { st?: string } }[] } }).battleView.pmList[0].pmSView.st), /诅咒/);
});

test("skill backgrounds: 夜之域 for its 3 rounds, a 战界奥义 while its 亚比 is out", () => {
  const n = fightAs(1123, 17243);
  n.e.skillTurn(n.b, 17243);
  const bg = (f: typeof n) => (f.e.view(f.b, 0) as { battleView: { bg?: string } }).battleView.bg;
  assert.equal(bg(n), "65");
  n.e.endOfTurn(n.b);
  n.e.endOfTurn(n.b);
  assert.equal(bg(n), "65");
  n.e.endOfTurn(n.b);
  assert.equal(bg(n), undefined);
  const z = fightAs(raceOf(33072), 33072);
  z.e.skillTurn(z.b, 33072);
  for (let i = 0; i < 5; i++) z.e.endOfTurn(z.b);
  assert.equal(bg(z), "s_2_33072");
});

test("异常状态 in the view: each with its rounds left, on both sides (磁爆漩涡 binds both)", () => {
  assert.deepEqual(read("先发，重置双方属性并令双方束缚，50%概率令对方麻痹").statuses.map((x) => [x.name, !!x.self]), [["束缚", false], ["束缚", true], ["麻痹", false]]);
  const f = fightAs(2033, 13306);
  f.e.skillTurn(f.b, 13306);
  const sts = (slot: 0 | 1) => (f.e.view(f.b, slot) as { battleView: { pmList: { pmSView: { sts?: [string, number][] } }[] } }).battleView.pmList[0].pmSView.sts ?? [];
  for (const slot of [0, 1] as const) {
    const bind = sts(slot).find(([n]) => n === "束缚");
    assert.ok(bind && bind[1] > 0, `slot ${slot}: ${JSON.stringify(sts(slot))}`);
  }
  // Every chance comes: the other is paralysed as well.
  assert.ok(sts(1).some(([n]) => n === "麻痹"));
});

test("the 图鉴 lists the 亚比 that only fight: 究极 forms, 图腾, bosses' forms (not a copy)", () => {
  const dict = readFileSync(new URL("../../rebuild/gen/petdict/mmo/pet/petdictionarydata/PetDictionaryData.as", import.meta.url), "utf8");
  const row = (id: number) => dict.match(new RegExp(`^\\s*"${id}":new PetDictionaryDataItem\\((.*)\\)`, "m"))?.[1] ?? "";
  // 神照修罗王's 究极 form, by the 究极 table.
  const to = Number(Object.values(tables.pm.jiuji ?? {}).find((j) => tables.pm.species[String(j.to)]?.n && row(j.to))?.to);
  assert.ok(to > 0);
  assert.match(row(to), /究极变身而成。/);
  assert.ok(tables.species[String(to)], "and in pets.json");
  // Every species of the pet table has a row.
  const missing = Object.keys(tables.pm.species).filter((k) => !row(Number(k)));
  assert.deepEqual(missing, ["246"], "all but a copy of another (斗魂星云棒 246 of 245)");
});

test("风起云涌 leaves the other 1 PP a skill; 玩偶之家 makes the next 玩偶傀儡线's status sure", () => {
  const w = fightAs(399, 14233);
  w.e.skillTurn(w.b, 14233);
  assert.ok(w.b.wild.pet.skills.every((s) => s.pp <= 1));
  // No chance comes but the sure one.
  const d = fightAs(1310, 17257, () => 0.6);
  d.b.mine.pet.skills.push({ id: 17256, name: "玩偶傀儡线", pp: 10, max: 10 });
  d.e.skillTurn(d.b, 17257);
  assert.ok(d.b.mine.timed.some((x) => x.kind === "nextUse"));
  d.e.skillTurn(d.b, 17256);
  assert.ok(d.b.wild.status || d.b.wild.confuse > 0, "a status landed");
  assert.ok(!d.b.mine.timed.some((x) => x.kind === "nextUse" && x.left > 0), "once");
});

test("极限躯体: 无敌 for 2 rounds (no damage taken), then its 体力 is 1", () => {
  const race = Number(Object.entries(tables.pm.species).find(([, s]) => s.learn.some(([, x]) => x === 28033))![0]);
  // Every chance fails but the skill's own (rolls 0.5: it is not used up yet).
  const f = fightAs(race, 28033, () => 0.5);
  f.b.wild.stats[1] = f.b.wild.stats[3] = 999;
  const hp = f.b.mine.pet.hp;
  f.e.skillTurn(f.b, 28033);
  assert.ok(f.b.mine.timed.some((x) => x.kind === "untouchable"), "无敌");
  assert.equal(f.b.mine.pet.hp, hp, "round 1: no damage");
  f.e.endOfTurn(f.b);
  f.b.mine.pet.skills.push({ id: 1016, name: "噼啪乱击", pp: 30, max: 30 });
  f.e.skillTurn(f.b, 1016);
  assert.equal(f.b.mine.pet.hp, hp, "round 2: no damage");
  f.e.endOfTurn(f.b);
  assert.equal(f.b.mine.pet.hp, 1, "its 体力 is 1 when the effect ends");
});

test("煌炎战神's skills as their words: 超钢圣星 heals only in 阳炎, 真芒无双 surely there (once a hit), 古阳之力's heals at the rounds' ends", () => {
  const steel = read(tables.pm.skills["9298"].d);
  assert.deepEqual(steel.healAfter, { f: 0.25, chance: 100, cond: { field: "阳炎" } });
  assert.equal(steel.heal, undefined, "not at once, out of the field");
  const star = read(tables.pm.skills["16324"].d);
  assert.deepEqual(
    star.stages.map((x) => [x.chance, x.cond]),
    [[100, { field: "阳炎" }], [50, { noField: "阳炎" }]],
    "in the field sure instead of its 50%, not a second roll",
  );
  const sun = read(tables.pm.skills["16323"].d);
  assert.equal(sun.healFlat, undefined, "no heal at once");
  assert.deepEqual(sun.selfCost, { n: 200 });
  assert.deepEqual(
    sun.timed.map((x) => [x.kind, x.turns, x.n, x.chance]),
    [["regen", 2, 200, 30], ["guard", 2, undefined, undefined]],
  );
  // In battle: 真芒无双 outside 阳炎 (rng 0.99: no chance comes) raises nothing; in it, a level each hit.
  const e = new BattleEngine(tables, () => 0.99);
  const b = e.start(1, "x", { id: 1, name: "a" }, makePet(tables, 2050, 100, "d", 1), makePet(tables, 1, 60, "d"), true);
  b.wild.pet.hp = b.wild.stats[0] = 99999;
  e.act(b, b.mine, b.wild, 16324);
  assert.equal(b.mine.stages.satk, 0, "out of 阳炎: its 50% did not come");
  e.arrivals(b);
  assert.equal(b.sy?.id, "1001");
  const [, r] = e.act(b, b.mine, b.wild, 16324);
  assert.ok(b.mine.stages.satk >= 2, `in 阳炎: one each hit (${String(r.desc)})`);
});

test("BOSS绝杀 (龙态炎王): the player's 亚比 and the rest of the bag fall at once, 无敌 or not", () => {
  const fx = read(tables.pm.skills["1280"].d);
  assert.deepEqual([fx.bossKill, fx.sure], [true, true]);
  const e = new BattleEngine(tables, () => 0.99);
  const one = makePet(tables, 2050, 100, "d", 1);
  const two = makePet(tables, 2219, 100, "d", 2);
  const b = e.start(1, "x", { id: 1, name: "a" }, one, makePet(tables, 2059, 100, "d"), true);
  e.bag = [one, two];
  b.mine.timed.push({ who: "self", kind: "untouchable", turns: 3, left: 3 } as (typeof b.mine.timed)[number]);
  const [, r] = e.act(b, b.wild, b.mine, 1280);
  assert.deepEqual([one.hp, two.hp], [0, 0]);
  assert.ok(String(r.desc).includes("秒杀") && String(r.desc).includes("全部倒下"), String(r.desc));
});

test("X越高，Y越高 (a Scale): 雷之终曲's chance grows with the user's 攻击等级, 幻化无常's power as the other's 体力 falls", () => {
  const thunder = read(tables.pm.skills["13293"].d);
  assert.deepEqual(thunder.scale, [{ by: { kind: "stage", who: "self", stats: ["atk"] }, up: true, on: "chance", inc: true }]);
  const mirage = read(tables.pm.skills["21033"].d);
  assert.deepEqual(mirage.scale, [{ by: { kind: "hp", who: "foe" }, up: false, on: "power", inc: true }]);
  // In battle: 雷之终曲's 麻痹 (一定概率, 30%) at +6 攻击 is 57%; a roll of 0.5 lands it then, not at 0.
  const run = (atk: number) => {
    const e = new BattleEngine(tables, () => 0.5);
    const b = e.start(1, "x", { id: 1, name: "a" }, makePet(tables, 323, 100, "d", 1), makePet(tables, 1, 60, "d"), true);
    b.wild.pet.hp = b.wild.stats[0] = 99999;
    b.mine.stages.atk = atk;
    e.act(b, b.mine, b.wild, 13293);
    return b.wild.status;
  };
  assert.equal(run(0), undefined);
  assert.equal(run(6), "麻痹");
});

test("one of several: 元素爆发's 烧伤、冰冻或麻痹 on each blow taken, 天地乖离 one of three levels each hit", () => {
  const burst = read(tables.pm.skills["20068"].d);
  assert.deepEqual(burst.statuses, [], "nothing at once");
  assert.deepEqual(burst.timed.map((x) => [x.kind, x.turns, x.chance, x.statusPick]), [["onhurt", 4, 20, ["烧伤", "冰冻", "麻痹"]]]);
  const rift = read(tables.pm.skills["16307"].d);
  assert.deepEqual(rift.stages.map((x) => [x.stats, x.delta, x.pick]), [[["sdef", "acc", "spd"], -1, [1, 1]]]);
  assert.equal(rift.perHit, true);
});

test("若对方已X…: a foe that has X, not X given (冷笑话, 灵魂引导, 风银破, 凤舞八方, 枭凤乱舞)", () => {
  const joke = read(tables.pm.skills["15357"].d);
  assert.deepEqual(joke.statuses, [], "冰冻 is the condition, not given");
  assert.deepEqual(joke.stealHp, { n: 0, f: 0.5, cond: { foeStatus: "冰冻" } });
  assert.equal(joke.dmg, undefined);
  assert.deepEqual(read(tables.pm.skills["19163"].d).ppRange, { a: 1, b: 3, steal: true, chance: 100, cond: { foeStatus: "冰冻" } });
  const wind = read(tables.pm.skills["3327"].d);
  assert.deepEqual([wind.statuses, wind.healLostIf, wind.healSure], [[], { f: 0.8, chance: 30 }, { foeStatus: "混乱" }]);
  const phoenix = read(tables.pm.skills["10386"].d);
  assert.deepEqual(phoenix.statuses.map((x) => [x.name, x.chance]), [["烧伤", 100]], "its own 烧伤 once");
  assert.deepEqual([phoenix.healFlat, phoenix.healChance, phoenix.healSure], [500, 40, { foeStatus: "烧伤" }]);
  assert.deepEqual(read(tables.pm.skills["27043"].d).hitsIf, { cond: { foeStatus: "烧伤" }, add: 3 });
  // In battle: 冷笑话 takes half the most 体力 of a frozen foe only.
  const run = (frozen: boolean) => {
    const e = new BattleEngine(tables, () => 0.5);
    const b = e.start(1, "x", { id: 1, name: "a" }, makePet(tables, 323, 100, "d", 1), makePet(tables, 1, 60, "d"), true);
    b.wild.pet.hp = b.wild.stats[0] = 99999;
    if (frozen) b.wild.status = "冰冻";
    e.act(b, b.mine, b.wild, 15357);
    return 99999 - b.wild.pet.hp;
  };
  const plain = run(false), cold = run(true);
  assert.ok(plain < 5000 && cold >= Math.floor(99999 / 2), `${plain} ${cold}`);
});

test("每回合回复最大体力值1/6 for the rounds the words name (灵风拂面: 3)", () => {
  const breeze = read(tables.pm.skills["3302"].d);
  assert.deepEqual(breeze.timed.find((x) => x.kind === "regen"), { who: "self", kind: "regen", turns: 3, f: 1 / 6 });
  assert.equal(breeze.healAfter, undefined);
});

test("伊乐 and 圣·天伊 as in 2013–14 (tools/data/pets-original.json): 光明+神秘, their numbers and skills", () => {
  for (const [race, s] of [["1884", [50, 92, 48, 30, 46, 79]], ["1896", [90, 137, 88, 70, 86, 127]]] as const) {
    const sp = tables.pm.species[race];
    assert.deepEqual(sp.s, s);
    assert.deepEqual(sp.t, [18, 13]);
  }
  assert.deepEqual(tables.pm.species["1896"].learn.slice(-4), [[45, 14348], [50, 14349], [55, 19108], [60, 19109]]);
  assert.deepEqual(tables.pm.species["1884"].learn.slice(-2), [[50, 14348], [60, 14349]]);
  assert.equal(tables.pm.skills["19109"].n, "传说之星");
  assert.equal(tables.pm.skills["30257"], undefined, "the later 无限圣裁 is gone");
  // 神圣考验, 先发: at the round's end, 攻击 and 速度 +2 when nothing hit it, else 防御 and 特防 +1.
  const run = (hit: boolean) => {
    const e = new BattleEngine(tables, () => 0.5);
    const b = e.start(1, "x", { id: 1, name: "a" }, makePet(tables, 1896, 50, "d", 1), makePet(tables, 1, 60, "d"), true);
    e.act(b, b.mine, b.wild, 14348);
    assert.deepEqual([b.mine.stages.atk, b.mine.stages.def], [0, 0], "nothing yet");
    if (hit) b.mine.turn.hurt = true;
    e.endOfTurn(b);
    return [b.mine.stages.atk, b.mine.stages.spd, b.mine.stages.def, b.mine.stages.sdef];
  };
  assert.deepEqual(run(false), [2, 2, 0, 0]);
  assert.deepEqual(run(true), [0, 0, 1, 1]);
});

test("极武兔皇: 乾坤霸体 strikes back 1.5 times what it took, 自然之魂 heals by its statuses' hurt, 光明切割", () => {
  const body = read(tables.pm.skills["19175"].d);
  assert.deepEqual(body.shield, { take: 1, reflect: 1.5, ifAlive: true });
  assert.deepEqual(read(tables.pm.skills["12305"].d).timed, [{ who: "self", kind: "statusHeal", turns: 4, f: 0.5 }]);
  assert.deepEqual(read(tables.pm.skills["19176"].d).timed, [{ who: "foe", kind: "onhurt", turns: 3, chance: 40, clearOwnUps: true }]);
  for (const id of ["12305", "19175", "19176", "12307", "19177"]) assert.equal(readSkill(tables.pm.skills[id].d).unread, "", id);
});

test("more later words: 怒火焚夜's own 束缚, 月之暗影 on blows taken, 傲世龙啸 at the round's end, 摄魂夺魄's 否则", () => {
  const rage = read(tables.pm.skills["10357"].d);
  assert.deepEqual(rage.statuses, [{ name: "束缚", chance: 40, self: true }], "on itself, not the other");
  assert.deepEqual(read(tables.pm.skills["19084"].d).timed, [{ who: "self", kind: "onhurt", turns: 3, chance: 25, stats: ["atk", "satk"], delta: -2, selfStage: false }]);
  assert.deepEqual(read(tables.pm.skills["19084"].d).stages, [], "nothing at once");
  assert.ok(read(tables.pm.skills["20069"].d).stages.some((x) => x.atEnd && x.chance === 30 && x.stats.join() === "atk"));
  const soul = read(tables.pm.skills["16388"].d);
  assert.deepEqual([soul.ohkoIf, soul.stealHp], [{ chance: 40, cond: { hurt: false } }, { n: 200, cond: { hurt: true } }]);
  assert.deepEqual(read(tables.pm.skills["17277"].d).statuses.map((x) => x.name), ["混乱", "束缚"]);
  for (const id of ["10357", "19084", "20069", "16388", "17277", "17346", "28013"]) assert.equal(readSkill(tables.pm.skills[id].d).unread, "", id);
});

test("more hits by chance: 雷劫界离 (15%: 2, 5%: 4), 狂灵 (10%: one more)", () => {
  assert.deepEqual(read(tables.pm.skills["13297"].d).extraHits, [{ chance: 15, n: 2 }, { chance: 5, n: 4 }]);
  assert.deepEqual(read(tables.pm.skills["34006"].d).extraHits, [{ chance: 10, n: 2 }]);
});

test("fixed blows, part of the defence, 体力 costs, drains by the 体力 left, random levels each round", () => {
  // 天神涤尘 (no attack): 200 off, fixed; 龙云: 400, then 600 back at the round's end if it stands.
  assert.deepEqual(read(tables.pm.skills["21071"].d).dmg, { kind: "flat", n: 200 });
  const cloud = read(tables.pm.skills["32014"].d);
  assert.deepEqual([cloud.dmg, cloud.healFoeEnd], [{ kind: "flat", n: 400 }, 600]);
  assert.deepEqual(read(tables.pm.skills["22038"].d).ignoreDefPart, { chance: 25, f: 0.3 });
  assert.deepEqual(read(tables.pm.skills["23044"].d).selfCost, { f: 0.25, current: true });
  assert.deepEqual(read(tables.pm.skills["28004"].d).fixedRange, [50, 150]);
  assert.deepEqual(read(tables.pm.skills["27058"].d).powerIf, [{ cond: { foeStatus: "烧伤" }, add: 80, addMax: 100 }]);
  assert.deepEqual(read(tables.pm.skills["11339"].d).timed, [{ who: "self", kind: "screen", turns: 4, phys: 0.7, spec: 0.7 }]);
  assert.deepEqual(read(tables.pm.skills["26009"].d).timed[0].pick, 1);
  const drink = read(tables.pm.skills["21037"].d);
  assert.deepEqual([drink.healFlat, drink.ppSelf], [80, 2]);
  // 究极噬灵击: 30% of the blow back at full 体力, up to 80% at none (half: 55%, a tenth: 75%).
  const full = fight("究极噬灵击");
  const low = fight("究极噬灵击");
  for (const f of [full, low]) f.b.mine.pet.hp = Math.floor(f.b.mine.stats[0] / (f === low ? 10 : 2));
  const healed = (f: ReturnType<typeof fight>) => {
    const before = f.b.mine.pet.hp, foe = f.b.wild.pet.hp;
    f.e.act(f.b, f.b.mine, f.b.wild, skillNamed("究极噬灵击"));
    return (f.b.mine.pet.hp - before) / Math.max(1, foe - f.b.wild.pet.hp);
  };
  const a = healed(full), z = healed(low);
  assert.ok(Math.abs(a - 0.55) < 0.04, `55% at half: ${a}`);
  assert.ok(Math.abs(z - 0.75) < 0.04, `75% at a tenth: ${z}`);
});

test("more later words: raises again by chance, a counter by chance, steals, PP each round, blows by statuses and HP", () => {
  // 攻守兼备: its raise again at the end of 2 rounds, 30% each; 噬空之灵: 20% more 速度 each round.
  assert.deepEqual(read(tables.pm.skills["2356"].d).timed, [{ who: "self", kind: "stagesEachTurn", turns: 2, chance: 30, stats: ["atk", "def", "sdef"], delta: 1 }]);
  assert.ok(read(tables.pm.skills["19130"].d).timed.some((x) => x.chance === 20 && x.stats?.join() === "spd"));
  assert.deepEqual(read(tables.pm.skills["2359"].d).timed[0].pick, 3, "八门遁甲: 3 of all on each attack");
  assert.deepEqual(read(tables.pm.skills["21057"].d).shield, { take: 0.7, reflect: 0.3, chance: 70 });
  assert.deepEqual(read(tables.pm.skills["17297"].d).ignoreDefPart, { chance: 50, f: 0.6 });
  assert.deepEqual(read(tables.pm.skills["14371"].d).stealStages, { stats: ["spd", "acc"], delta: 1 });
  assert.deepEqual(read(tables.pm.skills["20074"].d).perFoeStatus, { fixed: 120 });
  assert.deepEqual(read(tables.pm.skills["12296"].d).perFoeStatus, { drain: 0.2 });
  assert.deepEqual(read(tables.pm.skills["10371"].d).dmg, { kind: "perBad", n: 350 });
  assert.deepEqual(read(tables.pm.skills["9318"].d).timed.find((x) => x.kind === "ppregen"), { who: "self", kind: "ppregen", turns: 4, n: 2 });
  assert.deepEqual(read(tables.pm.skills["23057"].d).timed, [{ who: "self", kind: "guard", turns: 2 }], "不被削弱1-2回合: 2");
  assert.deepEqual(read(tables.pm.skills["23056"].d).powerIf, [{ cond: { selfHpAbove: 0.5 }, mult: 2 }]);
  assert.deepEqual(read(tables.pm.skills["16382"].d).powerIf, [{ cond: { selfHpBelow: 0.3 }, mult: 2 }]);
  assert.deepEqual(readSkill(tables.pm.skills["8304"].d).fx.restoreOwn, { chance: 100, cond: { first: true } });
  // 龙流破碎: 120 more for each 不良状态 of the other (as fixed damage, through the same factors).
  const dealt = (n: number) => {
    const real = Math.random;
    Math.random = () => 0.5; // the same two pets each time
    const f = fight("龙流破碎", () => 0.99);
    Math.random = real;
    if (n > 0) f.b.wild.status = "烧伤";
    if (n > 1) f.b.wild.confuse = 2;
    const before = f.b.wild.pet.hp;
    f.e.act(f.b, f.b.mine, f.b.wild, skillNamed("龙流破碎"));
    return before - f.b.wild.pet.hp;
  };
  const [d0, d1, d2] = [dealt(0), dealt(1), dealt(2)];
  assert.ok(d0 < d1 && d1 < d2, `${d0} ${d1} ${d2}`);
  // 千里单骑: a PP back to every skill each round.
  const ride = fight("千里单骑");
  ride.e.act(ride.b, ride.b.mine, ride.b.wild, skillNamed("千里单骑"));
  const pp = ride.b.mine.pet.skills[0].pp;
  ride.e.endOfTurn(ride.b);
  assert.equal(ride.b.mine.pet.skills[0].pp, pp + 1);
});

test("more later words: raises at random among some, values, statuses passed or cleared, attacks stopped", () => {
  assert.deepEqual(read(tables.pm.skills["10311"].d).stages[1].pick, [2, 2], "愿望烛光: 攻击 and 2 more");
  assert.deepEqual(read(tables.pm.skills["21039"].d).stages, [{ self: true, stats: ["atk", "acc", "crit", "spd"], delta: 1, chance: 100, pick: [2, 2] }]);
  assert.deepEqual(read(tables.pm.skills["23024"].d).timed[0], { who: "self", kind: "stagesEachTurn", turns: 2, chance: 100, stats: ["spd", "acc", "eva"], pick: 2, delta: 1 });
  assert.deepEqual(read(tables.pm.skills["23010"].d).timed, [{ who: "self", kind: "statmult", turns: 3, stats: ["def", "sdef"], mult: 1.4 }]);
  assert.deepEqual(read(tables.pm.skills["10327"].d).stealStages, { stats: ["def", "sdef"], delta: 1, cond: { foeStatus: "烧伤" } });
  assert.deepEqual(read(tables.pm.skills["19089"].d).stealStages, { stats: ["def", "sdef"], delta: 1, chance: 5 });
  assert.deepEqual(read(tables.pm.skills["13302"].d).extraMaxFrac, { f: 0.5, cond: { foeStatus: "烧伤" } });
  assert.deepEqual(read(tables.pm.skills["14362"].d).ppRange, { a: 1, b: 3, chance: 100, healPer: 100 });
  assert.deepEqual(read(tables.pm.skills["10284"].d).hitsIf, { cond: { foeStatus: "烧伤" }, range: [8, 18] });
  assert.deepEqual(read(tables.pm.skills["19105"].d).passAll, { chance: 50, downs: true });
  assert.deepEqual(read(tables.pm.skills["8279"].d).passDownsChance, 25);
  assert.deepEqual(read(tables.pm.skills["21049"].d).timed, [{ who: "self", kind: "sure", turns: 3 }, { who: "self", kind: "drain", turns: 3, f: 0.5 }]);
  // 死之噩梦: the 束缚 cleared after its levels came down.
  const dream = fight("死之噩梦");
  dream.b.wild.bind = 3;
  dream.e.act(dream.b, dream.b.mine, dream.b.wild, skillNamed("死之噩梦"));
  assert.deepEqual([dream.b.wild.bind, dream.b.wild.stages.sdef, dream.b.wild.stages.spd], [0, -2, -2]);
  // 气流护甲: two attacks stopped, then the third lands.
  const armour = fight("气流护甲");
  armour.e.act(armour.b, armour.b.mine, armour.b.wild, skillNamed("气流护甲"));
  const hp = armour.b.mine.pet.hp;
  for (let i = 0; i < 2; i++) armour.e.act(armour.b, armour.b.wild, armour.b.mine, 1016);
  assert.equal(armour.b.mine.pet.hp, hp, "two stopped");
  armour.e.act(armour.b, armour.b.wild, armour.b.mine, 1016);
  assert.ok(armour.b.mine.pet.hp < hp, "the third hurts");
});

test("more later words: chances doubled, power 2-4 times first, conditions on 体力, levels doubled, a force-out second", () => {
  assert.deepEqual(read(tables.pm.skills["22040"].d).chanceDoubleIf, { foeStatus: "冰冻" });
  assert.deepEqual(read(tables.pm.skills["10335"].d).statuses, [{ name: "烧伤", chance: 30, doubleIf: { foeStatus: "束缚" } }]);
  assert.deepEqual(read(tables.pm.skills["23086"].d).powerIf, [{ cond: { first: true }, mult: 2, multMax: 4 }]);
  assert.deepEqual(read(tables.pm.skills["33003"].d).powerIf, [{ cond: { foeHpOver: 800 }, add: 600 }]);
  const jade = read(tables.pm.skills["21108"].d);
  assert.deepEqual([jade.drain, jade.powerIf], [0.4, [{ cond: { hpRatioHigher: true }, mult: 1.5 }]]);
  assert.deepEqual(read(tables.pm.skills["19205"].d).stages.find((x) => x.self), { self: true, stats: ["eva"], delta: 2, chance: 100, cond: { first: true } });
  assert.deepEqual([read(tables.pm.skills["21050"].d).doubleOwnUps, read(tables.pm.skills["21050"].d).doubleFoeDowns], [20, 20]);
  assert.deepEqual(read(tables.pm.skills["8307"].d).forceSwitchIf, { second: true });
  assert.deepEqual(read(tables.pm.skills["24004"].d).invertChance, 5);
  assert.deepEqual(read(tables.pm.skills["9317"].d).ppFoe, { n: "all", chance: 100, cond: { foeStatus: "烧伤" } });
  assert.deepEqual(read(tables.pm.skills["20127"].d).stages, [{ self: true, stats: ["satk"], delta: 1, chance: 100, deltaMax: 2 }]);
  assert.deepEqual(read(tables.pm.skills["23084"].d).stealStages, { stats: ["acc", "eva"], delta: 1, deltaMax: 2 });
  // 神锋裂刃 on a burned 亚比: its 30% to leave out half the defence becomes 60% (a roll of 45 lands).
  const blade = (burned: boolean) => {
    const f = fight("神锋裂刃", () => 0.45);
    if (burned) f.b.wild.status = "烧伤";
    const before = f.b.wild.pet.hp;
    f.e.act(f.b, f.b.mine, f.b.wild, skillNamed("神锋裂刃"));
    return before - f.b.wild.pet.hp;
  };
  assert.ok(blade(true) > blade(false));
  // 龙威燕颔: the user's raised levels doubled.
  const dragon = fight("龙威燕颔");
  dragon.b.mine.stages.atk = 2;
  dragon.e.act(dragon.b, dragon.b.mine, dragon.b.wild, skillNamed("龙威燕颔"));
  assert.equal(dragon.b.mine.stages.atk, 4);
});

test("the remaining later words (batches A and B): sure-if, chance protects, growing 秒杀, 属性 fields, traps, on-kill", () => {
  assert.deepEqual(read(tables.pm.skills["1300"].d).sureIf, { second: true });
  assert.deepEqual([read(tables.pm.skills["9284"].d).protect, read(tables.pm.skills["9284"].d).protectChance], [true, 20]);
  const zw = read(tables.pm.skills["16302"].d);
  assert.deepEqual([zw.ohko, zw.ohkoGrow], [10, 10]);
  assert.deepEqual(read(tables.pm.skills["14336"].d).delayed, { who: "foe", turns: 1, kind: "flat", n: 200, max: 350 });
  const roar = read(tables.pm.skills["11323"].d).timed;
  assert.deepEqual(roar.map((x) => [x.who, x.kind, x.attrs, x.mult, x.res, x.turns]), [["self", "typeField", [10, 12], 1.3, 0.7, 4], ["foe", "typeField", [10, 12], 1.3, 0.7, 4]]);
  assert.equal(read(tables.pm.skills["17011"].d).needFoeAttack, true);
  assert.deepEqual(read(tables.pm.skills["1055"].d).shield, { take: 1, reflect: 2, ifFirst: true });
  assert.deepEqual(read(tables.pm.skills["9291"].d).shield, { take: 0, reflect: 0, flat: [200, 300] });
  assert.deepEqual(read(tables.pm.skills["21045"].d).onKill, { heal: 1, pp: true, cure: true, reset: true });
  assert.deepEqual(read(tables.pm.skills["20061"].d).effectDoubleIf, { selfHpBelow: 0.5 });
  assert.deepEqual(read(tables.pm.skills["2360"].d).stages[0].doubleIf, { selfHpBelow: 0.5 }, "the older reading kept");
  assert.deepEqual(read(tables.pm.skills["2245"].d).powerRange, [1, 500]);
  // 强袭陷阱 fails when the other uses no attack.
  const trap = fight("强袭陷阱");
  trap.b.wild.turn.damaging = false;
  const before = trap.b.wild.pet.hp;
  trap.e.act(trap.b, trap.b.mine, trap.b.wild, skillNamed("强袭陷阱"));
  assert.equal(trap.b.wild.pet.hp, before);
  // 轰鸣万丈: a 水系 亚比 takes 30% less while it lasts.
  const field = fight("轰鸣万丈");
  field.e.act(field.b, field.b.mine, field.b.wild, skillNamed("轰鸣万丈"));
  assert.ok(field.b.mine.timed.some((x) => x.kind === "typeField") && field.b.wild.timed.some((x) => x.kind === "typeField"));
});

test("a knocking-out blow still gives its 异常状态; the computer's 亚比 uses its 超奥义 and 究极变身 first", () => {
  // 重锤火花 knocks 兔小子 out: 害怕 comes all the same (said before the fall).
  const ko = fight("重锤火花");
  ko.b.wild.pet.hp = 1;
  const [, body] = ko.e.act(ko.b, ko.b.mine, ko.b.wild, skillNamed("重锤火花"));
  assert.match(String(body.desc), /兔小子害怕了！\n.*\n兔小子倒下了！/);
  // A wild 战拳袋鼠 (its 超奥义 极限飓风拳): that, its first turn; then its own skills.
  const e = new BattleEngine(tables, () => 0.5);
  const mine = makePet(tables, 323, 100, "d", 1);
  const wild = makePet(tables, 2638, 60, "d");
  const b = e.start(1, "x", { id: 1, name: "a" }, mine, wild, true);
  b.wild.stats[0] = b.wild.pet.hp = 99999;
  b.mine.stats[0] = b.mine.pet.hp = 99999;
  assert.deepEqual(e.aiTurn(b), { skill: 28034 });
  assert.notEqual((e.aiTurn(b) as { skill: number }).skill, 28034, "once a battle");
  // One with a 究极变身 makes it as soon as it may.
  const jiuji = Object.keys(tables.pm.jiuji ?? {}).map(Number).find((r) => tables.species[String(r)] && tables.pm.jiuji![String(r)].store === 0);
  if (jiuji) {
    const w2 = makePet(tables, jiuji, 100, "d");
    const b2 = e.start(2, "x", { id: 1, name: "a" }, makePet(tables, 323, 100, "d", 1), w2, true);
    assert.deepEqual(e.aiTurn(b2), { change: true });
    const out = e.skillTurn(b2, b2.mine.pet.skills[0].id);
    assert.ok(out.some(([c]) => c === "2417"), "its change, before the player's skill");
    // Its form over: it changes again at once.
    e.unchange(b2.wild);
    assert.deepEqual(e.aiTurn(b2), { change: true });
  }
});

test("batch C: tiers of a lowering, chances sure when first, ticks that heal the giver, a raise or a heal, cuts on either side", () => {
  // Readings.
  assert.deepEqual(read(tables.pm.skills["19117"].d).stages[0].condChance, { cond: { first: true }, chance: 100 });
  assert.deepEqual(read(tables.pm.skills["2367"].d).stages[0].tiers, [{ chance: 50, delta: -1 }, { chance: 25, delta: -2 }, { chance: 15, delta: -3 }, { chance: 5, delta: -4 }]);
  assert.deepEqual(read(tables.pm.skills["10349"].d).timed.map((x) => [x.kind, x.status, x.chance, x.healF, x.restore]), [["ontick", "烧伤", 100, 0.125, undefined], ["ontick", "烧伤", 25, undefined, true]]);
  assert.deepEqual(read(tables.pm.skills["16321"].d).timed.map((x) => x.status), ["寄生", "中毒"]);
  assert.deepEqual(read(tables.pm.skills["22039"].d).timed.map((x) => [x.kind, x.turns]), [["mirror", 5], ["power", 5], ["guard", 5]]);
  assert.deepEqual(read(tables.pm.skills["31061"].d).statuses[0].cond, { hitsIn: [1, 3] });
  assert.deepEqual(read(tables.pm.skills["32051"].d).powerIf, [{ cond: { foeStageMax: { stat: "def", n: -2 } }, mult: 2 }]);
  assert.deepEqual(read(tables.pm.skills["16384"].d).stages.map((x) => x.cond), [{ dmgUnder: 400 }, { dmgOver: 399 }]);
  assert.deepEqual(read(tables.pm.skills["20097"].d).timed, [{ who: "self", kind: "extra", turns: 2, n: 300, placeIf: { killed: true } }]);
  assert.deepEqual(read(tables.pm.skills["14381"].d).timed[0].stack, 3);
  // 千吨斩: one roll; 0.6 of the tiers' 95 is the second tier (2级).
  const big = fight("千吨斩", () => 0.6);
  big.e.act(big.b, big.b.mine, big.b.wild, skillNamed("千吨斩"));
  assert.equal(big.b.wild.stages.def, -2);
  // 刃爆: the slower one takes the other's 速度等级.
  const blade = fight("刃爆");
  blade.b.mine.stages.spd = -2;
  blade.b.wild.stages.spd = 1;
  blade.e.act(blade.b, blade.b.mine, blade.b.wild, skillNamed("刃爆"));
  assert.deepEqual([blade.b.mine.stages.spd, blade.b.wild.stages.spd], [1, -2]);
  // 幻灵虚冥印: 20% on the user (rng 0), else on the other.
  for (const [rng, onMine] of [[0, true], [0.5, false]] as const) {
    const fate = fight("幻灵虚冥印", () => rng);
    fate.e.act(fate.b, fate.b.mine, fate.b.wild, skillNamed("幻灵虚冥印"));
    const cut = (f: typeof fate.b.mine) => f.timed.some((x) => x.kind === "statmult" && x.mult === 0.5);
    assert.deepEqual([cut(fate.b.mine), cut(fate.b.wild)], [onMine, !onMine]);
  }
  // 皇家救星: a blow taken clears the attacker's raised levels.
  const save = fight("皇家救星");
  save.e.act(save.b, save.b.mine, save.b.wild, skillNamed("皇家救星"));
  save.b.wild.stages.atk = 2;
  save.b.mine.stats[0] = save.b.mine.pet.hp = 99999;
  save.e.act(save.b, save.b.wild, save.b.mine, 1016);
  assert.equal(save.b.wild.stages.atk, 0);
  // 战雄之王: half the time the heal instead of the raise (rng 0: the heal).
  const king = fight("战雄之王");
  king.e.act(king.b, king.b.mine, king.b.wild, skillNamed("战雄之王"));
  king.b.mine.pet.hp = 1;
  king.e.endOfTurn(king.b);
  assert.ok(king.b.mine.pet.hp > 1);
  assert.equal(king.b.mine.stages.atk, 0);
  // 炽天使之力: the user's status goes at the round's end.
  const angel = fight("炽天使之力");
  angel.e.act(angel.b, angel.b.mine, angel.b.wild, skillNamed("炽天使之力"));
  angel.b.mine.status = "中毒";
  angel.b.mine.statusLeft = 3;
  angel.e.endOfTurn(angel.b);
  assert.equal(angel.b.mine.status, undefined);
  // 真玄炽炎: each burn's hurt heals the giver 1/8.
  const fire = fight("真玄炽炎");
  fire.e.act(fire.b, fire.b.mine, fire.b.wild, skillNamed("真玄炽炎"));
  assert.equal(fire.b.wild.status, "烧伤");
  fire.b.mine.pet.hp = 1;
  fire.e.endOfTurn(fire.b);
  assert.equal(fire.b.mine.pet.hp, 1 + Math.floor(fire.b.mine.stats[0] / 8));
});

test("batch D: conditions within conditions, chances in a 圣域, heals barred, the lasting effects' own changes each round", () => {
  // A field, and in it a round not hurt in (六幻刃); a field and a status (幻灵绝杀); 神圣考验 keeps its two parts.
  assert.deepEqual(read(tables.pm.skills["16338"].d).stages[0].cond, { all: [{ field: "战王" }, { hurt: false }] });
  assert.deepEqual(read(tables.pm.skills["16336"].d).ohkoIf, { chance: 100, cond: { all: [{ field: "幻灵" }, { foeStatus: "混乱" }] } });
  assert.deepEqual(read(tables.pm.skills["14348"].d).stages.map((x) => x.cond), [{ hurt: false }, { hurt: true }]);
  assert.deepEqual(read(tables.pm.skills["34124"].d).ppRange, { a: 7, b: 7, steal: true, chance: 100, cond: { hurt: false } });
  assert.deepEqual(read(tables.pm.skills["28082"].d).stages[0].cond, { foeStageSumMore: true });
  assert.deepEqual(read(tables.pm.skills["9302"].d).statuses[0].condChance, { cond: { field: "月华" }, chance: 60 });
  assert.deepEqual(read(tables.pm.skills["9302"].d).healChanceIf, { cond: { field: "月华" }, chance: 15 });
  assert.deepEqual(read(tables.pm.skills["27011"].d).timed.map((x) => [x.kind, x.turns, x.placeIf]), [["lockStages", 4, { hurt: false }], ["guard", 4, { hurt: false }]]);
  assert.deepEqual(read(tables.pm.skills["9304"].d).rollout, { turns: 5, add: 0 });
  const e0 = new BattleEngine(tables, () => 0);
  const h = (c: object, ctx: object, att = { stages: { atk: 0 } }, def = { stages: { atk: 0 } }) => (e0 as unknown as { holds: (...a: unknown[]) => boolean }).holds(c, {}, att, def, ctx);
  assert.equal(h({ hasDigit: 7 }, { dmg: 1478 }), true);
  assert.equal(h({ hasDigit: 7 }, { dmg: 1488 }), false);
  // 噬灵破: the other's heals give nothing for its rounds.
  const bar = fight("噬灵破");
  bar.e.act(bar.b, bar.b.mine, bar.b.wild, skillNamed("噬灵破"));
  bar.b.wild.pet.hp = 100;
  assert.equal((bar.e as unknown as { heal: (f: unknown, n: number) => number }).heal(bar.b.wild, 500), 0);
  // 神谕烈阳: the guard by its chance (0: placed; 0.6: not).
  for (const [rng, placed] of [[0, true], [0.6, false]] as const) {
    const sun = fight("神谕烈阳", () => rng);
    sun.e.act(sun.b, sun.b.mine, sun.b.wild, skillNamed("神谕烈阳"));
    assert.equal(sun.b.mine.timed.some((x) => x.kind === "guard"), placed);
  }
  // ★不朽: its lowered levels turned over at the round's end; ★净世: the other's raises cleared again.
  const undying = fight("★不朽");
  undying.e.act(undying.b, undying.b.mine, undying.b.wild, skillNamed("★不朽"));
  undying.b.mine.stages.atk = -2;
  undying.e.endOfTurn(undying.b);
  assert.equal(undying.b.mine.stages.atk, 2);
  const pure = fight("★净世");
  pure.e.act(pure.b, pure.b.mine, pure.b.wild, skillNamed("★净世"));
  pure.b.wild.stages.atk = 2;
  pure.e.endOfTurn(pure.b);
  assert.equal(pure.b.wild.stages.atk, 0);
  // 星系神力: the other's raises copied at the round's end.
  const galaxy = fight("星系神力");
  galaxy.e.act(galaxy.b, galaxy.b.mine, galaxy.b.wild, skillNamed("星系神力"));
  galaxy.b.wild.stages.eva = 3;
  galaxy.e.endOfTurn(galaxy.b);
  assert.equal(galaxy.b.mine.stages.eva, 3);
  // 不朽之念: felled this round, it comes back whole and the one who felled it 害怕.
  const undead = fight("不朽之念");
  undead.e.act(undead.b, undead.b.mine, undead.b.wild, skillNamed("不朽之念"));
  undead.b.mine.pet.hp = 1;
  undead.e.act(undead.b, undead.b.wild, undead.b.mine, 1016);
  assert.equal(undead.b.mine.pet.hp, undead.b.mine.stats[0]);
  assert.ok(undead.b.wild.fear > 0, "害怕");
});

test("batch E: marks with layers spent for levels, values, hits, power and chances; marks given and counted", () => {
  const sum = (st: Record<string, number>, ks?: string[]) => (ks ?? Object.keys(st)).reduce((n, k) => n + st[k], 0);
  // 偃月暴雷: 2 layers of 青龙之印, 3 levels each, none of 命中, 闪避, 攻击.
  const moon = fight("偃月暴雷");
  moon.b.mine.stacks = { 青龙之印: 2 };
  moon.e.act(moon.b, moon.b.mine, moon.b.wild, skillNamed("偃月暴雷"));
  assert.equal(moon.b.mine.stacks.青龙之印, 0);
  assert.equal(sum(moon.b.mine.stages), 6);
  assert.deepEqual([moon.b.mine.stages.acc, moon.b.mine.stages.eva, moon.b.mine.stages.atk], [0, 0, 0]);
  // 雷龙缚印: the other's 3 layers, 2 levels each off it (not 防御), and 麻痹 at 3.
  const bind = fight("雷龙缚印");
  bind.b.wild.stacks = { 青龙之印: 3 };
  bind.e.act(bind.b, bind.b.mine, bind.b.wild, skillNamed("雷龙缚印"));
  assert.equal(bind.b.wild.stacks.青龙之印, 0);
  assert.equal(sum(bind.b.wild.stages), -6);
  assert.equal(bind.b.wild.stages.def, 0);
  assert.equal(bind.b.wild.status, "麻痹");
  // 天命轮回: 3 layers, 3 levels apart off the other, 200 体力 each.
  const wheel = fight("天命轮回");
  wheel.b.mine.stacks = { 白皇之印: 3 };
  wheel.b.mine.pet.hp = 1;
  wheel.e.act(wheel.b, wheel.b.mine, wheel.b.wild, skillNamed("天命轮回"));
  assert.equal(Object.values(wheel.b.wild.stages).filter((v) => v === -1).length, 3);
  assert.equal(wheel.b.mine.pet.hp, Math.min(wheel.b.mine.stats[0], 601));
  // 苍炎: 64%, 6% more for each of the other's 古魂印记 (0.7: only with them).
  for (const [layers, lands] of [[0, false], [6, true]] as const) {
    const blue = fight("苍炎", () => 0.7);
    blue.b.wild.stacks = { 古魂印记: layers };
    blue.e.act(blue.b, blue.b.mine, blue.b.wild, skillNamed("苍炎"));
    assert.equal(blue.b.wild.confuse > 0, lands);
  }
  // 超上古之心: 1-2 layers a round on the other, 6 at most.
  const heart = fight("超上古之心", () => 0.99);
  heart.e.act(heart.b, heart.b.mine, heart.b.wild, skillNamed("超上古之心"));
  heart.b.wild.stacks = { 古魂印记: 5 };
  heart.e.endOfTurn(heart.b);
  assert.equal(heart.b.wild.stacks.古魂印记, 6);
  // 龙卷旋锋: 10% less taken, then 20%.
  const wind = fight("龙卷旋锋");
  wind.e.act(wind.b, wind.b.mine, wind.b.wild, skillNamed("龙卷旋锋"));
  const sc = wind.b.mine.timed.find((x) => x.kind === "screen")!;
  assert.equal(sc.phys, 0.9);
  wind.e.endOfTurn(wind.b);
  assert.ok(Math.abs(sc.phys! - 0.8) < 1e-9);
  // 赤炎火海: its 朱雀之印 only on a burned foe.
  for (const burned of [false, true]) {
    const sea = fight("赤炎火海");
    if (burned) sea.b.wild.status = "烧伤";
    sea.e.act(sea.b, sea.b.mine, sea.b.wild, skillNamed("赤炎火海"));
    assert.equal(sea.b.mine.stacks?.朱雀之印 ?? 0, burned ? 1 : 0);
  }
});
