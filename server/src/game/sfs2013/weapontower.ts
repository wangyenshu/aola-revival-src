// 无双神兵塔 (挑战平台, August 2013; weapontower/weapontowerservice of 24 October 2013, its outside panels) for the 2013
// server. HolidayExtension, type 0 盾之塔, 1 刃之塔:
//
// Outside (weapontower/weapontoweroutsidepanel):
//   20130802_T13 {} -> {dun, ren, win, mywin, left}   盾之塔 and 刃之塔 passed, the 神兵守护 (凌霸) beaten in its two
//                                                     ways ("用双塔亚比挑战", "用背包亚比挑战"), the challenges left today
//   20130802_T1 {type} -> {lt, hf}                    the challenges left, the tower's highest floor passed
//   20130802_T11 {type, num} -> {res}                 challenges for 星币 (1 each, "购买的次数第二天会清空哦！", 5 a day)
//   20130802_TA14 {} -> {res}                         星币力量: the 凌霸 egg of 我的挑战 for 100 星币 (蓝宝石) or 200
//   fights 99: 130802weaponboss (系统挑战: the 出战亚比) and 130802weaponbosswithmy (我的挑战: one's bag) against
//              the 神兵守护; a win's prize the panels' bonusArr (userId % 3, by the wins before: the 凌霸亚比蛋 first,
//              then 凌霸's 专属装备 cards 53–56 on some)
// The towers (weapontower/weapontowerservice; its floors scene/fbshieldtower and fbswordtower):
//   20130802_T2 {type, f} -> {power, lt, fightid, bonuse, nextgetfloor, getpets}   in at floor f (1, 5, 9, 13, 17 up to
//                                                     the highest passed): the tower's 充能, the challenges left, the
//                                                     floor's 亚比, its prizes [勋章, 充能, 经验], the next floor that
//                                                     unlocks 亚比 (-1: this one) and those it unlocks
//   20130802_T3 {type} -> {fightid, bonuse, nextgetfloor, getpets}   the next floor, once this one is passed
//   20130802_T4 {} -> {}                              out
//   fight 99: 130802weapontower                       the floor's 亚比 against one's 出战亚比 ("使用配送的亚比进行挑战")
//   20130802_T5 {type} -> {item1, item2, myFightpet, myHaspet}   我的亚比: 盾之勋章, 刃之勋章, the 出战 and the others
//                                                     ({id, r, l, ps, wt, power}: form, level, unlocked, 勋章's tower, 战斗力)
//   20130802_T7 {type, newpets} -> {res}              the 出战亚比 (6 at most)
//   20130802_T8 {pmid, level} -> {res, info}          强化: ten levels for TOWER_UPGRADE_PET_DATA[level] 勋章 of its tower
//   20130802_T10 {type, num} -> {res}                 勋章 for 星币 (8 a 星币)
//   20130802_T6 {type} -> {power, PrePets, aftPets}   神兵合体: the tower's 充能, the 亚比 that can join 圣盾 (帝刃), those
//                                                     that have
//   20130802_T9 {pmid} -> {newpet}                    合体 with a full 充能 (100): the 亚比's 神兵 form
//   20130802_T12 {type} -> {res}                      快速充能: 2 星币 each 10 missing
//
// WeaponTowerConfig gives the 亚比 (TOWER_PET_BRIEF_INFO: a tower form 29xxxx of each species, whether it joins a 神兵,
// the floor that unlocks it; their 神兵 forms 30xxxx), 17 floors, 100 充能 and the 强化's prices. The rules
// (FireTimeTowerPanel): "使用配送的亚比进行挑战", "到达一定层数开放新的亚比使用", "在战斗中累积勋章与充能可强化亚比或
// 神兵合体", "每天第一次挑战有经验奖励哦！". The server is lost. RECONSTRUCTED: each floor's 亚比 (the towers' 亚比, 圣盾
// atop 盾之塔 and 帝刃 atop 刃之塔) and level (15 to 100); the prizes (2 勋章 and 1 more a floor, 10 充能, 5,000 经验 the
// day's first win, for HELLO's 经验分配器; 勋章 twice on Saturdays 18–20 o'clock, the win panels' activity time); the
// tower each 亚比's 勋章 belong to (the 神兵 pairs one each; the others in turn) and that it is unlocked in that tower;
// the 亚比's start (Lv20) and their 天赋 (20 each); a 神兵 form as its 亚比 a quarter stronger; the challenges a day
// (15, the towers and the 神兵守护 alike); the 神兵守护 as 凌霸 Lv100, half again as strong; the 凌霸亚比蛋 as 小凌 Lv1.

import type { Msg } from "./battle.ts";
import { addHandlerFight } from "./battle.ts";
import { detailOf, makePet, newPet, speciesOf as speciesRow, statsOf, type PetOwner, type PetRecord, type PetTables } from "./pets.ts";
import type { World, XtContext } from "./server.ts";

const EXT = "HolidayExtension";
const C = "20130802";

/** TOWER_PET_BRIEF_INFO: [tower form, joins a 神兵, the floor that unlocks it, its 勋章's tower (RECONSTRUCTED)]. */
export const WT_PETS: [number, boolean, number, number][] = [
  [290096, false, 0, 0], [291202, false, 0, 1], [291422, true, 0, 0], [290855, true, 0, 1],
  [291434, true, 4, 0], [291432, true, 4, 1], [290051, false, 4, 0],
  [291575, true, 8, 0], [291586, true, 8, 1], [291082, false, 8, 1],
  [290704, true, 12, 0], [290685, true, 12, 1], [290238, false, 12, 0],
  [290903, true, 16, 0], [290604, true, 16, 1], [290931, false, 16, 1],
];

export const WT = {
  floors: 17,
  starts: [1, 5, 9, 13, 17],
  energyMax: 100,
  /** RECONSTRUCTED: the challenges a day (towers and 神兵守护). */
  timesADay: 15,
  /** BuyTimesPanel: 1 星币 each, 5 at most. */
  timePrice: 1,
  timesBuyMax: 5,
  /** UpgradeBuyCoinPanel: 8 勋章 a 星币. */
  medalsPerXingbi: 8,
  /** CombineBuyEnergyPanel: 2 星币 each 10 充能 missing. */
  energyPrice: 2,
  energyUnit: 10,
  /** WeaponTowerXingbiPower: 100 星币 with 蓝宝石, else 200. */
  powerPrice: [100, 200],
  /** TOWER_UPGRADE_PET_DATA: the 勋章 for ten levels from each. */
  upgrade: { 20: 4, 30: 5, 40: 6, 50: 7, 60: 13, 70: 20, 80: 30, 90: 45 } as Record<number, number>,
  startLevel: 20,
  team: 6,
  /** RECONSTRUCTED. */
  iv: 20,
  magicMul: 1.25,
  /** The floors' 亚比 (RECONSTRUCTED), 盾之塔 and 刃之塔: the towers' 亚比, 圣盾 and 帝刃 on the last. */
  foes: [
    [96, 51, 1202, 1422, 238, 1434, 1082, 1575, 931, 704, 855, 903, 1432, 1586, 685, 604, 1645],
    [1202, 96, 51, 855, 1082, 1432, 238, 1586, 931, 685, 1422, 604, 1434, 1575, 704, 903, 1680],
  ],
  firstExp: 5000,
  energyWin: 10,
  /** 神兵守护: 凌霸 (the panels' "开始挑战凌霸！"), its level and strength (RECONSTRUCTED). */
  boss: { race: 1678, level: 100, mul: 1.5 },
  /** The 凌霸亚比蛋 (PET_EGG 1677): 小凌. */
  egg: 1677,
  /** bonusArr of WeaponTowerBossChallengePanel and WeaponTowerWatchLingba: [userId % 3][wins before]. */
  bonus: [
    ["102:1677:1", "", "8:55:1", "", "8:56:1", "", "", "8:54:1", "", "", "8:53:1", ""],
    ["102:1677:1", "", "8:54:1", "", "", "8:55:1", "", "", "8:56:1", "", "", "8:53:1"],
    ["102:1677:1", "8:56:1", "", "", "8:54:1", "", "", "8:55:1", "", "", "", "8:53:1"],
  ],
};

/** RECONSTRUCTED: a floor's 亚比's level, 15 on the first (below the 亚比 given, Lv20) to 100 on the last. */
export const floorLevel = (floor: number): number => Math.round(15 + (85 * (floor - 1)) / (WT.floors - 1));
/** A floor's prizes: [勋章, 充能, 经验]. */
export const floorBonus = (floor: number, first: boolean, doubled: boolean): [number, number, number] => [
  (2 + floor) * (doubled ? 2 : 1),
  WT.energyWin,
  first ? WT.firstExp : 0,
];
/** The 亚比 a tower unlocks at a floor. */
export const unlocks = (type: number, floor: number): number[] =>
  WT_PETS.filter(([, , at, wt]) => at === floor && at > 0 && wt === type).map(([form]) => form);
/** The next floor from this one that unlocks 亚比 in the tower: -1 this one, 0 none. */
export const nextUnlock = (type: number, floor: number): number => {
  if (unlocks(type, floor).length) return -1;
  for (let f = floor + 1; f <= WT.floors; f++) if (unlocks(type, f).length) return f;
  return 0;
};
export const magicOf = (form: number): number => form + 10000;
const speciesOf = (form: number): number => form % 10000;
const isMagic = (form: number): boolean => Math.floor(form / 10000) === 30;
const towerOf = (form: number): number => WT_PETS.find(([f]) => speciesOf(f) === speciesOf(form))?.[3] ?? 0;
const joins = (form: number): boolean => WT_PETS.find(([f]) => f === form)?.[1] ?? false;

export interface WarPet {
  id: number;
  form: number;
  level: number;
  got: boolean;
}

export interface WeaponTowerRec {
  day?: string;
  left?: number;
  bought?: number;
  /** A win today already (the day's first brings 经验). */
  wonToday?: boolean;
  hf?: number[];
  medals?: number[];
  energy?: number[];
  pets?: WarPet[];
  team?: number[];
  run?: { type: number; floor: number; passed: boolean; bonus: [number, number, number] };
  win?: number;
  mywin?: number;
}

export interface WeaponTowerOwner extends PetOwner {
  id: number;
  xingbi?: number;
  vip?: boolean;
  robot?: { exp: number };
  helloExp?: number;
  items?: Record<string, Record<string, number>>;
  weaponTower?: WeaponTowerRec;
}

export interface WeaponTowerDeps {
  load(ctx: XtContext): Promise<WeaponTowerOwner>;
  save(o: PetOwner): Promise<void>;
  today(): string;
  now(): number;
  tables(): Promise<PetTables>;
}

export function installWeaponTower(world: World, deps: WeaponTowerDeps): void {
  const rec = (o: WeaponTowerOwner): WeaponTowerRec => {
    const r = (o.weaponTower ??= {});
    r.hf ??= [0, 0];
    r.medals ??= [0, 0];
    r.energy ??= [0, 0];
    r.pets ??= WT_PETS.map(([form, , at], i) => ({ id: i + 1, form, level: WT.startLevel, got: at === 0 }));
    r.team ??= r.pets.filter((p) => p.got).map((p) => p.id);
    r.win ??= 0;
    r.mywin ??= 0;
    if (r.day !== deps.today()) {
      r.day = deps.today();
      r.left = WT.timesADay;
      r.bought = 0;
      r.wonToday = false;
    }
    return r;
  };
  const typeOf = (ctx: XtContext): number => (Number(ctx.params.type) === 1 ? 1 : 0);
  /** The win panels' activity time: Saturday 18–19 o'clock (China time), 勋章 twice. */
  const doubled = (): boolean => {
    const d = new Date(deps.now() + 8 * 3600_000);
    return d.getUTCDay() === 6 && d.getUTCHours() >= 18 && d.getUTCHours() <= 19;
  };
  const record = (p: WarPet, t: PetTables): PetRecord => {
    const pet = makePet(t, speciesOf(p.form), p.level, deps.today(), 900000 + p.id);
    pet.iv = Array(6).fill(WT.iv);
    if (isMagic(p.form)) pet.mul = Array(6).fill(WT.magicMul);
    pet.hp = statsOf(pet, t)[0];
    return pet;
  };
  const view = (p: WarPet, t: PetTables) => ({
    id: p.id,
    r: p.form,
    l: p.level,
    ps: p.got ? 1 : 0,
    wt: towerOf(p.form),
    power: statsOf(record(p, t), t).reduce((a, v) => a + v, 0),
  });
  const floorInfo = (r: WeaponTowerRec, type: number, floor: number) => {
    const bonus = floorBonus(floor, !r.wonToday, doubled());
    r.run = { type, floor, passed: false, bonus };
    return { fightid: WT.foes[type][floor - 1], bonuse: bonus, nextgetfloor: nextUnlock(type, floor), getpets: unlocks(type, floor) };
  };
  const payXingbi = (ctx: XtContext, o: WeaponTowerOwner, n: number): boolean => {
    if ((o.xingbi ?? 0) < n) return false;
    o.xingbi = (o.xingbi ?? 0) - n;
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    return true;
  };
  const H = (cmd: string, f: (ctx: XtContext, o: WeaponTowerOwner, r: WeaponTowerRec) => Promise<void> | void) =>
    world.xt(`${EXT}.${C}_${cmd}`, async (ctx) => {
      const o = await deps.load(ctx);
      await f(ctx, o, rec(o));
    });

  H("T13", (ctx, o, r) => {
    ctx.reply({ dun: r.hf![0] >= WT.floors, ren: r.hf![1] >= WT.floors, win: r.win, mywin: r.mywin, left: r.left }, `${C}_T13`);
  });
  H("T1", (ctx, o, r) => ctx.reply({ lt: r.left, hf: r.hf![typeOf(ctx)] }, `${C}_T1`));
  H("T11", async (ctx, o, r) => {
    const num = Math.max(0, Number(ctx.params.num) | 0);
    if (num <= 0 || (r.bought ?? 0) + num > WT.timesBuyMax) return ctx.reply({ res: 12 }, `${C}_T11`);
    if (!payXingbi(ctx, o, num * WT.timePrice)) return ctx.reply({ res: 101 }, `${C}_T11`);
    r.bought = (r.bought ?? 0) + num;
    r.left = (r.left ?? 0) + num;
    await deps.save(o);
    ctx.reply({ res: 1 }, `${C}_T11`);
  });

  H("T2", async (ctx, o, r) => {
    const type = typeOf(ctx);
    const reached = Math.max(1, r.hf![type]);
    const f = Number(ctx.params.f) | 0;
    const floor = WT.starts.includes(f) && f <= reached ? f : 1;
    const info = floorInfo(r, type, floor);
    await deps.save(o);
    ctx.reply({ power: r.energy![type], lt: r.left, ...info }, `${C}_T2`);
  });
  H("T3", async (ctx, o, r) => {
    const run = r.run;
    if (!run || !run.passed || run.floor >= WT.floors) return;
    const info = floorInfo(r, run.type, run.floor + 1);
    await deps.save(o);
    ctx.reply(info, `${C}_T3`);
  });
  H("T4", async (ctx, o, r) => {
    r.run = undefined;
    await deps.save(o);
    ctx.reply({}, `${C}_T4`);
  });

  H("T5", async (ctx, o, r) => {
    const t = await deps.tables();
    const team = r.team!.map((id) => r.pets!.find((p) => p.id === id)).filter((p): p is WarPet => !!p);
    ctx.reply({
      item1: r.medals![0],
      item2: r.medals![1],
      myFightpet: team.map((p) => view(p, t)),
      myHaspet: r.pets!.filter((p) => !r.team!.includes(p.id)).map((p) => view(p, t)),
    }, `${C}_T5`);
  });
  H("T7", async (ctx, o, r) => {
    const ids = (Array.isArray(ctx.params.newpets) ? ctx.params.newpets : String(ctx.params.newpets ?? "").split(","))
      .map((x) => Number(x) | 0);
    const team = [...new Set(ids)].filter((id) => r.pets!.some((p) => p.id === id && p.got)).slice(0, WT.team);
    if (!team.length) return ctx.reply({ res: 0 }, `${C}_T7`);
    r.team = team;
    await deps.save(o);
    ctx.reply({ res: 1 }, `${C}_T7`);
  });
  H("T8", async (ctx, o, r) => {
    const p = r.pets!.find((x) => x.id === (Number(ctx.params.pmid) | 0));
    const cost = p ? WT.upgrade[p.level] : undefined;
    const wt = p ? towerOf(p.form) : 0;
    if (!p || !p.got || cost === undefined || (Number(ctx.params.level) | 0) !== p.level || r.medals![wt] < cost) return ctx.reply({ res: 0 }, `${C}_T8`);
    r.medals![wt] -= cost;
    p.level = Math.min(100, p.level + 10);
    await deps.save(o);
    ctx.reply({ res: 1, info: view(p, await deps.tables()) }, `${C}_T8`);
  });
  H("T10", async (ctx, o, r) => {
    const type = typeOf(ctx);
    const num = Math.max(0, Number(ctx.params.num) | 0);
    if (num <= 0) return ctx.reply({ res: 0 }, `${C}_T10`);
    if (!payXingbi(ctx, o, num)) return ctx.reply({ res: 101 }, `${C}_T10`);
    r.medals![type] += num * WT.medalsPerXingbi;
    await deps.save(o);
    ctx.reply({ res: 1 }, `${C}_T10`);
  });

  H("T6", async (ctx, o, r) => {
    const type = typeOf(ctx);
    const t = await deps.tables();
    const mine = r.pets!.filter((p) => p.got && towerOf(p.form) === type);
    ctx.reply({
      power: r.energy![type],
      PrePets: mine.filter((p) => !isMagic(p.form) && joins(p.form)).map((p) => view(p, t)),
      aftPets: mine.filter((p) => isMagic(p.form)).map((p) => view(p, t)),
    }, `${C}_T6`);
  });
  H("T9", async (ctx, o, r) => {
    const p = r.pets!.find((x) => x.id === (Number(ctx.params.pmid) | 0));
    const type = p ? towerOf(p.form) : 0;
    if (!p || !p.got || isMagic(p.form) || !joins(p.form) || r.energy![type] < WT.energyMax) return ctx.reply({}, `${C}_T9`);
    p.form = magicOf(p.form);
    r.energy![type] = 0;
    await deps.save(o);
    ctx.reply({ newpet: view(p, await deps.tables()) }, `${C}_T9`);
  });
  H("T12", async (ctx, o, r) => {
    const type = typeOf(ctx);
    const price = Math.floor((WT.energyMax - r.energy![type]) / WT.energyUnit) * WT.energyPrice;
    if (price <= 0) return ctx.reply({ res: 0 }, `${C}_T12`);
    if (!payXingbi(ctx, o, price)) return ctx.reply({ res: 101 }, `${C}_T12`);
    r.energy![type] = WT.energyMax;
    await deps.save(o);
    ctx.reply({ res: 1 }, `${C}_T12`);
  });

  /** A 亚比 given now (to the bag, or the 亚比仓库 when it is full), as game.ts gives one. */
  const giveNow = (o: WeaponTowerOwner, race: number, level: number, t: PetTables): Msg[] => {
    if (!speciesRow(t, race)) return [];
    const pet = newPet(o, t, race, level, deps.today());
    if ((o.pets ??= []).length < 6) {
      o.pets.push(pet);
      return [["2201", { pm: detailOf(pet, o, t) }]];
    }
    ((o as { storage?: PetRecord[] }).storage ??= []).push(pet);
    return [];
  };
  // The 神兵守护's prize of a win (the panels' bonusArr by userId % 3 and the wins before).
  const prize = (o: WeaponTowerOwner, before: number, t: PetTables): Msg[] => {
    const row = WT.bonus[Math.abs(o.id) % 3][before] ?? "";
    if (!row) return [];
    const [type, id, num] = row.split(":").map(Number);
    if (type === 102) return giveNow(o, id, 1, t);
    const bag = ((o.items ??= {})[String(type)] ??= {});
    bag[String(id)] = (bag[String(id)] ?? 0) + num;
    return [["onAmountUpdated", { amount: `${type}_${id}_0_${num}` }]];
  };
  H("TA14", async (ctx, o, r) => {
    if ((r.mywin ?? 0) > 0) return ctx.reply({ res: 0 }, `${C}_TA14`);
    if (!payXingbi(ctx, o, WT.powerPrice[o.vip ? 0 : 1])) return ctx.reply({ res: 101 }, `${C}_TA14`);
    r.mywin = 1;
    const msgs = giveNow(o, WT.egg, 1, await deps.tables());
    await deps.save(o);
    for (const [c, b] of msgs) ctx.reply(b, c);
    ctx.reply({ res: 1 }, `${C}_TA14`);
  });

  const team = (r: WeaponTowerRec, t: PetTables): PetRecord[] =>
    r.team!.map((id) => r.pets!.find((p) => p.id === id && p.got)).filter((p): p is WarPet => !!p).map((p) => record(p, t));

  addHandlerFight(world, "130802weapontower", async (_ctx, owner, t) => {
    const o = owner as WeaponTowerOwner;
    const r = rec(o);
    const run = r.run;
    if (!run) return "你不在无双神兵塔中哦！";
    if (run.passed) return "这一层已经通过了，进入下一层吧！";
    if ((r.left ?? 0) <= 0) return "小勇士，你今天的挑战次数用完了！明天再来吧！";
    const lent = team(r, t);
    if (!lent.length) return "先选择出战亚比吧！";
    const race = WT.foes[run.type][run.floor - 1];
    const at = { type: run.type, floor: run.floor };
    const done = (x: WeaponTowerOwner, won: boolean): Msg[] => {
      const y = rec(x);
      y.left = Math.max(0, (y.left ?? 0) - 1);
      const now = y.run;
      if (!won || !now || now.type !== at.type || now.floor !== at.floor || now.passed) return [];
      now.passed = true;
      const [medals, energy, exp] = now.bonus;
      y.medals![at.type] += medals;
      y.energy![at.type] = Math.min(WT.energyMax, y.energy![at.type] + energy);
      y.hf![at.type] = Math.max(y.hf![at.type], at.floor);
      if (exp > 0 && !y.wonToday) {
        if (x.robot) x.robot.exp += exp;
        else x.helloExp = (x.helloExp ?? 0) + exp;
      }
      y.wonToday = true;
      for (const form of unlocks(at.type, at.floor)) {
        const p = y.pets!.find((q) => speciesOf(q.form) === speciesOf(form));
        if (p) p.got = true;
      }
      return [];
    };
    return { race, level: floorLevel(run.floor), asked: race, lent, onWin: (x) => done(x as WeaponTowerOwner, true), onLose: (x) => done(x as WeaponTowerOwner, false) };
  });

  const boss = (mine: boolean) => async (_ctx: XtContext, owner: PetOwner, t: PetTables) => {
    const o = owner as WeaponTowerOwner;
    const r = rec(o);
    if (r.hf![0] < WT.floors || r.hf![1] < WT.floors) return "通关盾之塔和刃之塔才能挑战神兵守护者哦！";
    if ((r.left ?? 0) <= 0) return "今天的挑战次数已经用完了！明天再来吧！";
    const lent = mine ? undefined : team(r, t);
    if (lent && !lent.length) return "先选择出战亚比吧！";
    const key = mine ? "mywin" : "win";
    return {
      race: WT.boss.race,
      level: WT.boss.level,
      asked: WT.boss.race,
      lent,
      adjust: (b: import("./battle.ts").Battle) => {
        b.wild.pet.mul = Array(6).fill(WT.boss.mul);
        b.wild.stats = statsOf(b.wild.pet, t);
        b.wild.pet.hp = b.wild.stats[0];
      },
      onWin: (x: PetOwner, tt: PetTables) => {
        const y = x as WeaponTowerOwner;
        const z = rec(y);
        z.left = Math.max(0, (z.left ?? 0) - 1);
        const before = z[key] ?? 0;
        z[key] = before + 1;
        return prize(y, before, tt);
      },
      onLose: (x: PetOwner) => {
        const z = rec(x as WeaponTowerOwner);
        z.left = Math.max(0, (z.left ?? 0) - 1);
        return [];
      },
    };
  };
  addHandlerFight(world, "130802weaponboss", boss(false));
  addHandlerFight(world, "130802weaponbosswithmy", boss(true));
}
