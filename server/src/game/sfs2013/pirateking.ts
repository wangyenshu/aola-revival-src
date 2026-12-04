// 宇宙海盗王 (17 May – 13 June 2013: "帮助麻吉号不断壮大，去挑战敌方海盗团！"; activityres/activity130516/
// pirateking, piratekingres, activity130523/pirateking2, activity130530/pirateking3, and their rooms
// scene/activitytempscene/pirateking1–3 and piratekingbonus1–3, all of May 2013) for the 2013 server,
// HolidayExtension. "控制麻吉号队员挑战泰利号，获得挑战勋章. 用挑战勋章可强化队员. 首次成功挑战最终层船长泰利，
// 即可获得泰利亚比蛋！"; then 鲍勃号 (鲍勃萨亚比蛋) and 风暴号 ("成功挑战奥萝船长，即可获得奥萝亚比蛋和宇宙海盗王
// 称号！": the revival has no titles).
//
// The player fights with the 麻吉号队员, not with their own 亚比 (battle.ts Battle.lent): eight of them,
// each with its level and 天赋 (一无是处, 十分常见, 百里挑一, 千载难逢, 万众瞩目, 王者无敌), three of them out.
// 蒙奇 and 木桶小兵 from the start; the others join (PKIntensifyPetPanel's tips; the SetTeamPanel's
// pictures give their levels and 天赋): 斑比 (Lv20, 十分常见) "首次通过泰利号第2层", 罗德 (Lv30, 百里挑一)
// 第4层, 钢炮奥斯卡 (Lv45, 百里挑一) 第6层, 泰利船长 (Lv45, 百里挑一) "首次进入鲍勃号", 旋风桑吉 (Lv55,
// 千载难逢) "首次通过鲍勃号第4层", 鲍勃萨 (Lv55, 千载难逢) "首次进入风暴号".
//
// Each ship has eight 船舱 (the room's own picture of each floor's 亚比; the eighth its captain). A floor
// won is the next floor's door; from the panel a player starts at any floor reached. Each win brings
// 挑战勋章 (item 784; "每天最多获得500个挑战勋章哦！") and 经验 for the player's first 亚比 ("你今天能从泰利号
// 上获得的经验已经到达上限了哦！"). 强化队员 (PKResConfig): +5 levels for (level − 20) / 5 × 3 + 3 勋章, up to
// 100; a 天赋 up for 8, 16, 30, 50 勋章, up to 王者无敌. 购买挑战勋章: "花费1星币可以购买1个挑战勋章".
// 泰利号 now and then opens its 藏宝库 (piratekingbonus1: six chests, "意外收获！！开启泰利号藏宝库"); the doors
// of 鲍勃号 and 风暴号 lead one time in five to a room with a game instead of a fight (piratekingbonus2/3:
// the rooms' own Math.random() < 0.2).
//
//   20130517_HW1 {}            -> {ship, mine}          the furthest ship open (0 泰利号, 1 鲍勃号, 2 风暴号),
//                                                       the team ("id#race#level#天赋#战斗力"; 天赋 0 十分常见)
//   20130517_HW2 {index}       -> {limit, maxgate, mine}   a ship: 500 勋章 today; the furthest floor
//   20130517_HW3 {}            -> {res, limit (1 经验, 2 勋章 at their caps), getBoss, bigbonuse, getShow, bn}
//                                                       the floor won (or its game done): its 勋章 and 经验
//   20130517_HW4 {}            -> {canuse, mine}        the 队员 joined and the team (PKChoiceTeamPanel)
//   20130517_HW5 {myid}        -> {res}                 the team set (1–3 队员)
//   20130517_HW6 {}            -> {canpower}            (PKIntensifyPetPanel)
//   20130517_HW7 {id, type}    -> {res, petinfo}        强化: type 0 the level, 1 the 天赋
//   20130517_HW8 {}            -> {res, limit, bn}      a chest of the 藏宝库
//   20130517_HW9 {num}         -> {res (1, 101 星币不足), bn}   勋章 for 星币
//   20130517_HW10 {index, gate} -> {res}                a bonus room's game done (the floor won);
//                 <- {}                                (pushed) a 队员 joined
//   20130517_HW11 {index}      -> {res, limit, bn}      a bonus room game's card of 奖励
//   20130517_HW12 {index}      -> {res}                 the 队员 of entering 鲍勃号 (1) or 风暴号 (2)
//   54_22 {type: 99, handler: "holiday.Haizeiwang513", index, gate, special}   a floor's fight (special:
//        a bonus room game's own, 1–3 鲍勃号's cards, 4 风暴号's storm)
//
// The 2013 server is lost. RECONSTRUCTED: the floors' levels; their 勋章 and 经验, the caps of 经验 (a
// ship a day) and the chests'; the 藏宝库's chance (one win in five); 蒙奇 (Lv20, 十分常见) and 木桶小兵
// (Lv20, 一无是处) at the start; the 天赋 as the 队员's individual values (pets.ts GENIUS_IV) and 战斗力 as the sum of
// its stats; the bonus rooms' cards and chests; their games' fights against the floor's 亚比, five levels
// below. The floors' 亚比 are those of the rooms' pictures (CREW: matched against every species' icon,
// each ship's eight of its captain's 属性).

import { addHandlerFight, gainExp, type Msg } from "./battle.ts";
import { GENIUS_IV, makePet, speciesOf, statsOf, type PetOwner, type PetRecord, type PetTables } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";
const C = "20130517";
export const MEDAL = 784;

export const PIRATE_ITEM_ROWS: Record<string, [number, number, number, number, number, string]> = {
  "784": [0, 0, 1, 9999, 0, "挑战勋章"],
};

/** The 麻吉号队员 by id: species (its evolution its own), level and 天赋 (1 一无是处 … 6 王者无敌) when it joins. */
export const MEMBERS: { race: number; level: number; genius: number }[] = [
  { race: 1576, level: 20, genius: 2 }, // 蒙奇
  { race: 1554, level: 20, genius: 1 }, // 木桶小兵
  { race: 1556, level: 20, genius: 2 }, // 斑比
  { race: 1560, level: 30, genius: 3 }, // 罗德
  { race: 1572, level: 45, genius: 3 }, // 钢炮奥斯卡
  { race: 1574, level: 45, genius: 3 }, // 泰利船长
  { race: 1585, level: 55, genius: 4 }, // 旋风桑吉
  { race: 1582, level: 55, genius: 4 }, // 鲍勃萨
];

/** Who joins on a floor first won: [ship, floor] -> 队员. */
const JOIN_ON_WIN: [number, number, number][] = [
  [0, 1, 2],
  [0, 3, 3],
  [0, 5, 4],
  [1, 3, 6],
];
/** Who joins on entering a ship (HW12 index). */
const JOIN_ON_ENTER: Record<number, number> = { 1: 5, 2: 7 };

/**
 * Each ship's floors: the 亚比 of the rooms' own pictures (petmc's frames), the eighth its captain; all
 * of the ship's 属性 (泰利号 水系, 鲍勃号 神秘系, 风暴号 电系). Their levels are RECONSTRUCTED.
 */
export const CREW: { race: number; level: number }[][] = [
  // 电击河豚, 乌可拉, 海马刀客, 霹雳河豚, 乌歌拉, 格林双枪蟹, 海马剑士, 泰利船长
  [
    { race: 17, level: 18 }, { race: 68, level: 21 }, { race: 182, level: 24 }, { race: 18, level: 28 },
    { race: 69, level: 32 }, { race: 454, level: 36 }, { race: 183, level: 40 }, { race: 1575, level: 46 },
  ],
  // 斯达猫, 神枪雷格, 安德鲁, 剑士猫, 海盗雷格, 安德鲁拉, 魔灯鬼王, 鲍勃萨
  [
    { race: 1304, level: 44 }, { race: 345, level: 48 }, { race: 607, level: 52 }, { race: 1305, level: 56 },
    { race: 346, level: 60 }, { race: 608, level: 64 }, { race: 643, level: 68 }, { race: 1582, level: 75 },
  ],
  // 雷电企鹅, 黄巾小兵, 箭鱼侠, 超电流企鹅, 小风筝鱼, 黄金粽总兵, 法拉帝, 奥萝
  [
    { race: 1073, level: 60 }, { race: 853, level: 65 }, { race: 1050, level: 70 }, { race: 1074, level: 75 },
    { race: 1055, level: 80 }, { race: 499, level: 85 }, { race: 162, level: 90 }, { race: 1594, level: 98 },
  ],
];

export const PIRATE = {
  floors: 8,
  teamMax: 3,
  /** 勋章 a day from fights, chests and games ("每天最多获得500个挑战勋章哦！"). */
  medalsDay: 500,
  /** 勋章 a floor won, by ship and floor. */
  medals: [
    [2, 2, 3, 3, 4, 4, 5, 10],
    [4, 4, 5, 5, 6, 6, 7, 15],
    [6, 6, 7, 7, 8, 8, 9, 20],
  ],
  /** 经验 for the first 亚比 a floor won: per (floor + 1), by ship; and a ship's 经验 a day. */
  exp: [200, 400, 600],
  expDay: 20000,
  /** The captains' eggs (泰利, 鲍勃萨, 奥萝亚比蛋: their first forms). */
  eggs: [1574, 1581, 1593],
  /** 泰利号's 藏宝库: its chance after a floor won (not the captain's), its chests. */
  bonusChance: 0.2,
  chests: 6,
  /** 天赋 up: its cost by the 天赋 it is at (PKResConfig.NextItemOfaGenius, 天赋 2 = 十分常见). */
  geniusCost: [0, 0, 8, 16, 30, 50],
  geniusMax: 6,
  lentBase: 900000,
  /** A bonus room game's fights: the floor's 亚比, this many levels below. */
  specialBelow: 5,
};

/** 强化: the 勋章 for 5 levels more (PKResConfig.getNextItemNumOfLevel). */
export const levelCost = (level: number) => (level >= 100 ? 0 : Math.floor((level - 20) / 5) * 3 + 3);

export interface PirateRec {
  ship: number;
  gates: number[];
  /** The 队员 joined: id -> [level, 天赋]. */
  members: Record<string, [number, number]>;
  team: number[];
  /** The captains whose egg was given, bit by ship. */
  eggs?: number;
  day?: string;
  medals?: number;
  exp?: number[];
  /** A floor won (or its game done), its HW3 not yet taken. */
  won?: { ship: number; gate: number; boss?: boolean; bonus?: boolean };
  /** 泰利号's 藏宝库 open: the chests left. */
  chests?: number;
}

export interface PirateOwner extends PetOwner {
  pirateKing?: PirateRec;
  xingbi?: number;
  score?: number;
  items?: Record<string, Record<string, number>>;
}

export interface PirateDeps {
  load(ctx: XtContext): Promise<PirateOwner>;
  save(o: PetOwner): Promise<void>;
  tables(): Promise<PetTables>;
  today(): string;
  rng?: () => number;
}

export function pirateOf(o: PirateOwner): PirateRec {
  return (o.pirateKing ??= {
    ship: 0,
    gates: [0, 0, 0],
    members: { "0": [MEMBERS[0].level, MEMBERS[0].genius], "1": [MEMBERS[1].level, MEMBERS[1].genius] },
    team: [0, 1],
  });
}

/** A 队员's species at its level (its own evolution). */
export function memberRace(t: PetTables, id: number, level: number): number {
  let race = MEMBERS[id].race;
  for (let i = 0; i < 3; i++) {
    const sp = t.species[String(race)];
    if (!sp?.next || !sp.e || level < sp.e) break;
    race = sp.next;
  }
  return race;
}

/** A 队员 as a 亚比 for a battle: its level, its 天赋's individual values, all its 体力. */
export function memberPet(t: PetTables, id: number, level: number, genius: number, today: string): PetRecord {
  const p = makePet(t, memberRace(t, id, level), level, today, PIRATE.lentBase + id, "坦率");
  p.iv = [...GENIUS_IV[Math.max(1, Math.min(6, genius)) - 1]];
  p.ev = [0, 0, 0, 0, 0, 0];
  p.hp = statsOf(p, t)[0];
  return p;
}

/** "id#race#level#天赋#战斗力" (天赋 as the panels read it: 0 十分常见). */
export function memberInfo(t: PetTables, r: PirateRec, id: number, today: string): string {
  const [level, genius] = r.members[String(id)];
  const p = memberPet(t, id, level, genius, today);
  const power = statsOf(p, t).reduce((a, b) => a + b, 0);
  return `${id}#${p.race}#${level}#${genius - 2}#${Math.min(9999, power)}`;
}

const itemsOf = (o: PirateOwner) => ((o.items ??= {})["2"] ??= {});
const haveMedals = (o: PirateOwner) => itemsOf(o)[String(MEDAL)] ?? 0;
function addMedals(o: PirateOwner, n: number): Msg[] {
  const items = itemsOf(o);
  const before = items[String(MEDAL)] ?? 0;
  const after = Math.max(0, Math.min(9999, before + n));
  if (after === before) return [];
  if (after) items[String(MEDAL)] = after;
  else delete items[String(MEDAL)];
  return [["onAmountUpdated", { amount: `2_${MEDAL}_0_${after - before}` }]];
}

export function installPirateKing(world: World, deps: PirateDeps): void {
  const rng = deps.rng ?? Math.random;
  const reply = (ctx: XtContext, k: string, body: Record<string, unknown>) => ctx.reply(body, `${C}_${k}`);
  const daily = (r: PirateRec) => {
    const day = deps.today();
    if (r.day === day) return;
    r.day = day;
    r.medals = 0;
    r.exp = [0, 0, 0];
  };
  const team = async (r: PirateRec) => {
    const t = await deps.tables();
    return r.team.filter((id) => r.members[String(id)]).map((id) => memberInfo(t, r, id, deps.today()));
  };
  const joined = async (r: PirateRec) => {
    const t = await deps.tables();
    return Object.keys(r.members).map(Number).sort((a, b) => a - b).map((id) => memberInfo(t, r, id, deps.today()));
  };
  /** A 队员 joins (once), and goes into the team while it has room. */
  const join = (r: PirateRec, id: number): boolean => {
    if (r.members[String(id)]) return false;
    r.members[String(id)] = [MEMBERS[id].level, MEMBERS[id].genius];
    if (r.team.length < PIRATE.teamMax) r.team.push(id);
    return true;
  };
  /** A floor won: the next floor open, a 队员 that joins, the captain's ship after it. */
  const floorWon = (r: PirateRec, ship: number, gate: number): Msg[] => {
    const out: Msg[] = [];
    r.gates[ship] = Math.max(r.gates[ship] ?? 0, Math.min(PIRATE.floors - 1, gate + 1));
    for (const [s, g, id] of JOIN_ON_WIN) if (s === ship && g === gate && join(r, id)) out.push([`${C}_HW10`, {}]);
    const boss = gate === PIRATE.floors - 1;
    if (boss && ship < 2 && r.ship <= ship) r.ship = ship + 1;
    r.won = { ship, gate, boss, bonus: ship === 0 && !boss && rng() < PIRATE.bonusChance };
    return out;
  };
  /** 勋章 within the day's 500, 经验 for the first 亚比 within the ship's day: the bn, the cap met. */
  const pay = async (o: PirateOwner, r: PirateRec, ship: number, medals: number, exp: number) => {
    daily(r);
    const msgs: Msg[] = [];
    const bn: { type: number; id: number; num: number }[] = [];
    let limit = 0;
    const m = Math.min(medals, PIRATE.medalsDay - (r.medals ?? 0));
    if (m < medals) limit = 2;
    if (m > 0) {
      r.medals = (r.medals ?? 0) + m;
      msgs.push(...addMedals(o, m));
      bn.push({ type: 2, id: MEDAL, num: m });
    }
    const exps = (r.exp ??= [0, 0, 0]);
    const e = Math.min(exp, PIRATE.expDay - (exps[ship] ?? 0));
    if (e < exp && !limit) limit = 1;
    const pet = o.pets?.[0];
    if (e > 0 && pet && pet.level < 100) {
      exps[ship] = (exps[ship] ?? 0) + e;
      msgs.push(...gainExp(await deps.tables(), pet, e).msgs);
      bn.push({ type: 101, id: -1, num: e });
    }
    return { msgs, bn, limit };
  };

  world.xt(`${H}.${C}_HW1`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = pirateOf(o);
    reply(ctx, "HW1", { ship: r.ship, mine: await team(r) });
  });

  world.xt(`${H}.${C}_HW2`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = pirateOf(o);
    daily(r);
    const index = Math.max(0, Math.min(2, Number(ctx.params.index) | 0));
    reply(ctx, "HW2", { limit: (r.medals ?? 0) >= PIRATE.medalsDay, maxgate: index <= r.ship ? r.gates[index] ?? 0 : 0, mine: await team(r) });
  });

  // A floor's fight: its 亚比, against the team (from the floors reached; the next floor's door
  // leads on from one won).
  addHandlerFight(world, "holiday.Haizeiwang513", async (ctx, owner, t) => {
    const o = owner as PirateOwner;
    const r = pirateOf(o);
    const ship = Number(ctx.params.index) | 0;
    const gate = Number(ctx.params.gate) | 0;
    if (ship < 0 || ship > r.ship || gate < 0 || gate >= PIRATE.floors || gate > (r.gates[ship] ?? 0)) return "先挑战前面的船舱吧！";
    const foe = CREW[ship][gate];
    if (!speciesOf(t, foe.race)) return "这个挑战现在还不能进行哦！";
    const lent = r.team.filter((id) => r.members[String(id)]).map((id) => memberPet(t, id, ...r.members[String(id)], deps.today()));
    if (!lent.length) return "请先设置出战队员！";
    // A bonus room's game has fights of its own (special: 鲍勃号's cards 1–3, 风暴号's storm 4): the
    // floor is won by the game's end (HW10), not by them.
    if (Number(ctx.params.special) | 0) return { race: foe.race, level: Math.max(1, foe.level - PIRATE.specialBelow), lent };
    return {
      race: foe.race,
      level: foe.level,
      lent,
      onWin: (w: PetOwner) => floorWon(pirateOf(w as PirateOwner), ship, gate),
    };
  });

  world.xt(`${H}.${C}_HW3`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = pirateOf(o);
    const won = r.won;
    if (!won) return reply(ctx, "HW3", { res: false, limit: 0, bn: [] });
    delete r.won;
    const { msgs, bn, limit } = await pay(o, r, won.ship, PIRATE.medals[won.ship][won.gate], PIRATE.exp[won.ship] * (won.gate + 1));
    let getBoss = false;
    if (won.boss && !((r.eggs ?? 0) & (1 << won.ship))) {
      r.eggs = (r.eggs ?? 0) | (1 << won.ship);
      msgs.push(...eggNow(o, PIRATE.eggs[won.ship]));
      bn.push({ type: 5, id: PIRATE.eggs[won.ship], num: 1 });
      getBoss = won.ship === 0;
    }
    if (won.bonus) r.chests = PIRATE.chests;
    // The 强化 tips: a 队员 the 勋章 would make stronger.
    const medals = haveMedals(o);
    const getShow = Object.values(r.members).some(([lv, g]) => (lv < 100 && medals >= levelCost(lv)) || (g < PIRATE.geniusMax && medals >= (PIRATE.geniusCost[g] || Infinity)));
    await deps.save(o);
    for (const [c, b] of msgs) ctx.reply(b, c);
    reply(ctx, "HW3", { res: true, limit, getBoss, bigbonuse: !!won.bonus, getShow, bn });
  });

  world.xt(`${H}.${C}_HW4`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = pirateOf(o);
    reply(ctx, "HW4", { canuse: await joined(r), mine: await team(r) });
  });

  world.xt(`${H}.${C}_HW5`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = pirateOf(o);
    const raw = Array.isArray(ctx.params.myid) ? (ctx.params.myid as unknown[]) : String(ctx.params.myid ?? "").split(",");
    const ids = [...new Set(raw.map((x) => Number(x)).filter((x) => Number.isInteger(x) && x >= 0 && r.members[String(x)]))];
    if (!ids.length || ids.length > PIRATE.teamMax) return reply(ctx, "HW5", { res: false });
    r.team = ids;
    await deps.save(o);
    reply(ctx, "HW5", { res: true });
  });

  world.xt(`${H}.${C}_HW6`, async (ctx) => {
    const o = await deps.load(ctx);
    reply(ctx, "HW6", { canpower: await joined(pirateOf(o)) });
  });

  world.xt(`${H}.${C}_HW7`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = pirateOf(o);
    const id = Number(ctx.params.id) | 0;
    const type = Number(ctx.params.type) | 0;
    const m = r.members[String(id)];
    if (!m) return reply(ctx, "HW7", { res: false });
    const [lv, g] = m;
    const cost = type === 0 ? (lv < 100 ? levelCost(lv) : 0) : g < PIRATE.geniusMax ? PIRATE.geniusCost[g] : 0;
    if (!cost || haveMedals(o) < cost) return reply(ctx, "HW7", { res: false });
    const msgs = addMedals(o, -cost);
    if (type === 0) m[0] = Math.min(100, lv + 5);
    else m[1] = g + 1;
    await deps.save(o);
    for (const [c, b] of msgs) ctx.reply(b, c);
    reply(ctx, "HW7", { res: true, petinfo: memberInfo(await deps.tables(), r, id, deps.today()) });
  });

  world.xt(`${H}.${C}_HW8`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = pirateOf(o);
    if (!r.chests) return reply(ctx, "HW8", { res: false, limit: 0, bn: [] });
    r.chests--;
    // A chest: 勋章 or 经验 (RECONSTRUCTED: 2–6 勋章, or 300–1500 经验).
    const medals = rng() < 0.5 ? 2 + Math.floor(rng() * 5) : 0;
    const exp = medals ? 0 : 300 * (1 + Math.floor(rng() * 5));
    const { msgs, bn, limit } = await pay(o, r, 0, medals, exp);
    await deps.save(o);
    for (const [c, b] of msgs) ctx.reply(b, c);
    reply(ctx, "HW8", { res: true, limit, bn });
  });

  world.xt(`${H}.${C}_HW9`, async (ctx) => {
    const o = await deps.load(ctx);
    const num = Math.max(0, Math.min(999, Number(ctx.params.num) | 0));
    if (!num) return reply(ctx, "HW9", { res: 0, bn: [] });
    if (haveMedals(o) + num > 9999) return reply(ctx, "HW9", { res: 3, bn: [] });
    if ((o.xingbi ?? 0) < num) return reply(ctx, "HW9", { res: 101, bn: [] });
    o.xingbi = (o.xingbi ?? 0) - num;
    const msgs = addMedals(o, num);
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    for (const [c, b] of msgs) ctx.reply(b, c);
    reply(ctx, "HW9", { res: 1, bn: [{ type: 2, id: MEDAL, num }] });
  });

  // A bonus room's game done: the floor counts as won (its HW3 follows).
  world.xt(`${H}.${C}_HW10`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = pirateOf(o);
    const ship = Number(ctx.params.index) | 0;
    const gate = Number(ctx.params.gate) | 0;
    if (ship < 1 || ship > r.ship || gate < 0 || gate >= PIRATE.floors - 1 || gate > (r.gates[ship] ?? 0)) return reply(ctx, "HW10", { res: false });
    const msgs = floorWon(r, ship, gate).filter(([c]) => c !== `${C}_HW10`);
    await deps.save(o);
    for (const [c, b] of msgs) ctx.reply(b, c);
    reply(ctx, "HW10", { res: true });
  });

  // A bonus room game's card of 奖励 (鲍勃号's; 风暴号's box): a few 勋章 or some 经验 (RECONSTRUCTED: 1–3
  // 勋章, or 100–500 经验), within the day's caps.
  world.xt(`${H}.${C}_HW11`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = pirateOf(o);
    const ship = Math.max(1, Math.min(2, Number(ctx.params.index) | 0));
    if (ship > r.ship) return reply(ctx, "HW11", { res: false, limit: 0, bn: [] });
    const medals = rng() < 0.5 ? 1 + Math.floor(rng() * 3) : 0;
    const exp = medals ? 0 : 100 * (1 + Math.floor(rng() * 5));
    const { msgs, bn, limit } = await pay(o, r, ship, medals, exp);
    await deps.save(o);
    for (const [c, b] of msgs) ctx.reply(b, c);
    reply(ctx, "HW11", { res: true, limit, bn });
  });

  world.xt(`${H}.${C}_HW12`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = pirateOf(o);
    const index = Number(ctx.params.index) | 0;
    const id = JOIN_ON_ENTER[index];
    if (id === undefined || index > r.ship) return reply(ctx, "HW12", { res: false });
    join(r, id);
    await deps.save(o);
    reply(ctx, "HW12", { res: true });
  });
}
