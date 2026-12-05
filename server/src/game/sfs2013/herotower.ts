// The three 道馆 of 主题公园 (July 2013: 火之道馆, 木之道馆, 水之道馆; their rooms scene/herotower/firetower … the copies of
// January 2014) for the 2013 server: their 副本 (herotower/herotowerservice of 25 July 2013, its floors' rooms
// scene/herotower/fbfiretower, fbwoodtower, fbwatertower), their 神兵 (兰丁的试炼 …), their 奖励兑换 and the 英雄排行榜
// (herotower/ext/*). HolidayExtension:
//
// 火焰漩涡 (20130712; "玩家所有背包亚比等级+100！", "进入漩涡后不能替换亚比以及背包顺序", "所有等级和战斗积分在挑战结束后清零",
//   80 floors; the floor's 亚比 one fight; its 积分 to make the bag stronger):
//   _FT1 {} -> {lefttimes, todayhighest}       the room's panel: tries left today, today's best floor
//   _FT2 {} -> {res, raceid, racelevel, getscore, viprelive, tops}   enter (a try): floor 1's 亚比, its 积分, 蓝宝石's
//                                               revivals, the floors others passed today ("user:nick:floor;…")
//   _FT3 {} -> {floor, score, raceid, racelevel, getscore, tops}     the next floor (its 亚比 beaten)
//   _FT4 {type 0 积分/1 星币, category 0 forever/1 this fight} -> {res, score}   强化: the bag +10 levels (积分 by the
//                                               highest level, or 5 星币, ten times) or +100 for the next fight (300 积分
//                                               or 40 星币)
//   _FT5 {type 0 积分/1 蓝宝石/2 星币} -> {res, score}   revive (200 积分 three times; 蓝宝石's; 2, 5, 10 星币)
//   _FT6 {} -> {limit, total}                  leave: the 火之印 won (total), none left to win today (limit)
//   _FH1 {} -> {canfight, lefttimes, tops}     兰丁的试炼's panel: open (火焰漩涡's 35th floor passed), tries left, the
//                                               fewest rounds ("user:nick:0:rounds;…")
//   fights type 99: 130712firetower (the floor's 亚比 against the bag lent +100 levels), 130712firehero (兰丁's 菲尔:
//                                               "每隔3回合亚比必定进入烧伤状态"; a win, the 战胜神兵兰丁 ranking)
// 冰晶巨塔 (20130726; "战胜对方亚比，则可获取对方亚比的使用权"; 20 floors; three 亚比 chosen of the tower's):
//   _WAT1 {} -> {lefttimes, highest}; _WAH1 {} -> {canfight, lefttimes, tops} (拉贝尔: its 10th floor)
//   _WAT2 {} -> {res, pms, highest, npcpms, viprelive}   enter: the 亚比 to choose from (pms: {id, raceId, ch, ba, skill}),
//                                               the floor's trainer's three (npcpms)
//   _WAT3 {pets: [3 ids]} -> {res}             the three chosen
//   _WAT4 {} -> {floor, npcpms, mypms}         the next floor
//   _WAT5 {mypos, myid, type 0 free/1 星币, npcpos, npcid} -> {res, newid}   a beaten trainer's 亚比 for one of mine (one
//                                               free a floor; 5, 8, 10 星币)
//   _WAT6 {type 0 free/1 蓝宝石/2 星币} -> {res}; _WAT7 {} -> {limit, total, changes} (水之印)
//   fights: 130726watertower (the trainer's three against my three), 130726waterhero (拉贝尔's: 冻伤 every 3 rounds)
// 幻木迷宫 (20130719; "挑战过程中可以替换背包亚比", "通关时间越短，奖励越丰富"; 10 floors, a door to the next):
//   _WT1 {} -> {lefttimes, besttime}; _WH1 {} -> {canfight, lefttimes, tops} (弗洛拉: 30 minutes)
//   _WT2 {} -> {res, raceid, viprelive}; _WT3 {} -> {floor, raceid, time, type} through a door (its film: 0 前进两层,
//   1 前进一层, 2 原地停留, 3 后退一层); _WT4 {index} -> {res} a 祝福 (5, 5, 5, 15
//   星币); _WT5 {} -> {res} the doors open for 5 星币; _WT6 {type} -> {res}; _WT7 {} -> {total, limit, passtime} (木之印)
//   fights: 130719woodtower, 130719woodhero (弗洛拉's 可兰: 麻痹 or 中毒 every 3 rounds)
//   _FT7 {index 0 火/1 木/2 水} -> {tops, my…}  the 英雄排行榜 (herotower/ext/top)
// 奖励兑换 (SynthesizeExtension 57_8 {id, num}, 57_10 {ids}): 50, 20, 10, 1 印 for 萨特/威杰/希特 (亚比), 速度/体力/铁壁 (战术卡
// 24, 16, 29: the 2013 cards of those numbers), the 2014 特性卡 火之印, 木之印, 水之印 (LaterCards adds them to the client's
// table for the panel's tips; the revival keeps no 特性卡: "这个奖励还在修复中哦！"), 摇摇果.
//
// The 2013 server is lost. RECONSTRUCTED: the floors' 亚比 (fire and wood finals of 2012–13 in turn), their levels and 积分,
// the trainers' 亚比 (of the tower's own list, WaterTowerConfig's) and levels, the 印 won, the tries a day (3), the 神兵's
// levels and tries (3), the 蓝宝石复活 (3 a day: the 幻木迷宫's panel "每天额外3次"), the 祝福's effects (one stage up of 攻击, 防御, 速度, or all), the doors' chances (20, 50, 20, 10 in a hundred).

import { addHandlerFight, type Battle, type Msg } from "./battle.ts";
import { makePet, statsOf, type PetOwner, type PetRecord, type PetTables } from "./pets.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";
const ITEM = "2";
const CARD = "8";

export const SEALS = { fire: 817, wood: 831, water: 835 } as const;

export const HT = {
  tries: 3,
  heroTries: 3,
  fire: {
    floors: 80,
    startScore: 200,
    /** The floors' 亚比, in turn (RECONSTRUCTED: fire finals of 2012–13). */
    pool: [6, 15, 48, 66, 99, 207, 212, 223, 248, 265, 293, 307, 326, 414, 514, 583],
    level: (f: number) => 100 + 4 * f,
    score: (f: number) => 40 + 2 * f,
    bagUp: 100,
    up: { level: 10, coins: 5, most: 10 },
    temp: { level: 100, coins: 40, score: 300 },
    upScore: (maxLevel: number) => (maxLevel <= 200 ? 50 : maxLevel <= 300 ? 100 : maxLevel <= 400 ? 150 : 200),
    revive: { score: 200, scoreMost: 3, coins: [2, 5, 10] },
    heroFloor: 35,
    hero: { race: 1648, level: 120 },
  },
  wood: {
    floors: 10,
    pool: [3, 24, 42, 60, 84, 138, 147, 216, 226, 241],
    level: (f: number) => 60 + 6 * f,
    buffs: [5, 5, 5, 15],
    /** The doors' chances (RECONSTRUCTED): 前进两层, 前进一层, 原地停留, 后退一层. */
    doors: [0.2, 0.5, 0.2, 0.1],
    door: 5,
    revive: { free: 2, coins: [5, 8, 10] },
    heroSeconds: 30 * 60,
    hero: { race: 1649, level: 120 },
  },
  water: {
    floors: 20,
    /** The tower's 亚比 (WaterTowerConfig.PET_VIRTUAL_EFFECTIVENESS, 280000 / 281000 + the race). */
    pool: [96, 90, 99, 418, 865, 840, 715, 469, 123, 1213, 757, 105, 111, 1394, 1108, 493, 682, 93, 1122, 1124, 1093, 1616,
      1588, 1567, 1590, 1541, 1530, 1528, 1526, 1159, 1380, 1362, 775, 506, 290, 1423, 1461, 500, 501, 502, 1657],
    offer: 6,
    level: 100,
    npcLevel: (f: number) => 80 + 3 * f,
    exchangeCoins: [5, 8, 10],
    revive: { free: 2, coins: [2, 5, 10] },
    heroFloor: 10,
    hero: { race: 1655, level: 120 },
  },
  vipRevives: 3,
  /** The 印 a run wins: one a floor passed, and these more at these floors (RECONSTRUCTED). */
  bonusAt: [
    [5, 5],
    [10, 10],
    [20, 20],
    [40, 40],
    [60, 60],
  ] as [number, number][],
  woodTime: [
    [20 * 60, 30],
    [25 * 60, 25],
    [30 * 60, 20],
    [35 * 60, 15],
    [40 * 60, 10],
  ] as [number, number][],
  exchanges: {
    415: { seal: 817, price: 50, give: ["pet", 1646] },
    416: { seal: 817, price: 20, give: ["card", 24] },
    417: { seal: 817, price: 10, give: ["later", 20] },
    418: { seal: 817, price: 1, give: ["item", 419] },
    419: { seal: 831, price: 50, give: ["pet", 1650] },
    420: { seal: 831, price: 20, give: ["card", 16] },
    421: { seal: 831, price: 10, give: ["later", 21] },
    422: { seal: 831, price: 1, give: ["item", 419] },
    423: { seal: 835, price: 50, give: ["pet", 1656] },
    424: { seal: 835, price: 20, give: ["card", 29] },
    425: { seal: 835, price: 10, give: ["later", 22] },
    426: { seal: 835, price: 1, give: ["item", 419] },
  } as Record<number, { seal: number; price: number; give: [string, number] }>,
};

type Kind = "fire" | "wood" | "water";

interface WaterPet {
  id: number;
  race: number;
  skills: number[];
}

interface Run {
  kind: Kind;
  floor: number;
  passed: boolean;
  dead: boolean;
  start: number;
  // 火焰漩涡
  score?: number;
  ups?: number;
  coinUps?: number;
  temp?: boolean;
  tempCoins?: number;
  scoreRevives?: number;
  // all
  vipRevives?: number;
  coinRevives?: number;
  freeRevives?: number;
  // 幻木迷宫
  buffs?: number[];
  /** The highest floor won (its doors may lead back). */
  won?: number;
  doorOpen?: boolean;
  // 冰晶巨塔
  offer?: WaterPet[];
  mine?: WaterPet[];
  npc?: WaterPet[];
  nextId?: number;
  freeSwap?: number;
  coinSwaps?: number;
  changes?: number;
}

export interface HeroTowerRec {
  day?: string;
  tries?: Partial<Record<Kind, number>>;
  heroTries?: Partial<Record<Kind, number>>;
  /** Today's best floor (火, 水) / time in seconds (木). */
  today?: Partial<Record<Kind, number>>;
  /** 蓝宝石复活 used today ("每天额外3次"). */
  vipRevives?: Partial<Record<Kind, number>>;
  /** Best ever: floor (火, 水), seconds (木). */
  best?: Partial<Record<Kind, number>>;
  /** 神兵 beaten: fewest rounds. */
  hero?: Partial<Record<Kind, number>>;
  run?: Run;
}

export interface HeroTowerOwner extends PetOwner {
  items?: Record<string, Record<string, number>>;
  xingbi?: number;
  vip?: boolean;
  heroTower?: HeroTowerRec;
}

export interface HeroTowerRow {
  /** 0 火 floors, 1 木 seconds, 2 水 floors, 3/4/5 the 神兵's rounds (火, 木, 水). */
  board: number;
  user: string;
  value: number;
  day: string;
}

export interface HeroTowerDeps {
  load(ctx: XtContext): Promise<HeroTowerOwner>;
  save(o: PetOwner): Promise<void>;
  today(): string;
  now(): number;
  tables(): Promise<PetTables>;
  givePet(o: HeroTowerOwner, race: number, level: number): Promise<Msg[]>;
  /** 幻木迷宫's doors (Math.random by default). */
  rng?: () => number;
  board: {
    get(): Promise<HeroTowerRow[]>;
    update(f: (rows: HeroTowerRow[]) => HeroTowerRow[]): Promise<unknown>;
  };
}

const KINDS: Kind[] = ["fire", "wood", "water"];

/** The floor's 亚比 (火焰漩涡, 幻木迷宫). */
export function floorRace(kind: "fire" | "wood", floor: number): number {
  const pool = HT[kind].pool;
  return pool[(floor - 1) % pool.length];
}

/** The 印 a run of `passed` floors wins (火, 水). */
export function sealsFor(passed: number): number {
  return passed + HT.bonusAt.filter(([f]) => passed >= f).reduce((a, [, n]) => a + n, 0);
}

/** The 印 of 幻木迷宫: one a floor, and its time's bonus when all ten are passed. */
export function woodSeals(passed: number, seconds: number): number {
  if (passed < HT.wood.floors) return passed;
  const t = HT.woodTime.find(([s]) => seconds <= s);
  return passed + (t ? t[1] : 5);
}

export function installHeroTower(world: World, deps: HeroTowerDeps): void {
  const rec = (o: HeroTowerOwner): HeroTowerRec => {
    const r = (o.heroTower ??= {});
    if (r.day !== deps.today()) {
      r.day = deps.today();
      r.tries = {};
      r.heroTries = {};
      r.today = {};
      r.vipRevives = {};
    }
    return r;
  };
  const triesLeft = (o: HeroTowerOwner, k: Kind) => HT.tries - (rec(o).tries?.[k] ?? 0);
  const heroLeft = (o: HeroTowerOwner, k: Kind) => HT.heroTries - (rec(o).heroTries?.[k] ?? 0);
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [c, b] of msgs) ctx.reply(b, c);
  };
  const pay = (ctx: XtContext, o: HeroTowerOwner, n: number): boolean => {
    if ((o.xingbi ?? 0) < n) return false;
    o.xingbi = (o.xingbi ?? 0) - n;
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    return true;
  };
  const bag = (o: HeroTowerOwner, t: string) => ((o.items ??= {})[t] ??= {});
  const give = (o: HeroTowerOwner, t: string, id: number, n: number): Msg => {
    const b = bag(o, t);
    b[String(id)] = (b[String(id)] ?? 0) + n;
    return ["onAmountUpdated", { amount: `${t}_${id}_0_${n}` }];
  };
  const runOf = (o: HeroTowerOwner, k: Kind): Run | undefined => {
    const r = rec(o).run;
    return r && r.kind === k ? r : undefined;
  };

  /** Others' floors of today ("user:nick:floor;…"), the best first. */
  const tops = async (board: number): Promise<string> => {
    const rows = (await deps.board.get()).filter((r) => r.board === board && r.day === deps.today());
    rows.sort((a, b) => b.value - a.value);
    return rows.slice(0, 5).map((r) => `${r.user}:${r.user}:${r.value}`).join(";");
  };
  const record = async (board: number, user: string, value: number, better: (a: number, b: number) => boolean) => {
    await deps.board.update((rows) => {
      const day = deps.today();
      const i = rows.findIndex((r) => r.board === board && r.user === user && (board >= 3 || r.day === day));
      if (i < 0) rows.push({ board, user, value, day });
      else if (better(value, rows[i].value)) rows[i] = { board, user, value, day };
      return rows;
    });
  };
  const heroTops = async (board: number): Promise<string> => {
    const rows = (await deps.board.get()).filter((r) => r.board === board);
    rows.sort((a, b) => a.value - b.value);
    return rows.slice(0, 50).map((r, i) => `${r.user}:${r.user}:${i + 1}:${r.value}`).join(";");
  };

  const fail = (ctx: XtContext, cmd: string, msg?: string) => {
    if (msg) ctx.reply({ msg }, "2303");
    ctx.reply({ res: 0 }, cmd);
  };

  const begin = (o: HeroTowerOwner, k: Kind): Run => {
    const r = rec(o);
    (r.tries ??= {})[k] = (r.tries[k] ?? 0) + 1;
    const run: Run = { kind: k, floor: 1, passed: false, dead: false, start: deps.now(), vipRevives: 0, coinRevives: 0, freeRevives: 0 };
    r.run = run;
    return run;
  };

  /** Leave: the 印 won, today's and the best floors kept. */
  const leave = async (ctx: XtContext, o: HeroTowerOwner, k: Kind, cmd: string) => {
    const r = rec(o);
    const run = runOf(o, k);
    if (!run) return ctx.reply({ limit: true, total: 0 }, cmd);
    const here = run.passed || run.doorOpen ? run.floor : run.floor - 1;
    const passed = Math.max(here, run.won ?? 0);
    const seconds = Math.round((deps.now() - run.start) / 1000);
    const total = k === "wood" ? woodSeals(passed, seconds) : sealsFor(passed);
    const msgs: Msg[] = total > 0 ? [give(o, ITEM, SEALS[k], total)] : [];
    if (k === "wood") {
      if (passed >= HT.wood.floors) {
        (r.today ??= {}).wood = Math.min(r.today.wood || Infinity, seconds);
        (r.best ??= {}).wood = Math.min(r.best.wood || Infinity, seconds);
        await record(1, o.name, seconds, (a, b) => a < b);
      }
    } else if (passed > 0) {
      (r.today ??= {})[k] = Math.max(r.today[k] ?? 0, passed);
      (r.best ??= {})[k] = Math.max(r.best[k] ?? 0, passed);
      await record(k === "fire" ? 0 : 2, o.name, passed, (a, b) => a > b);
    }
    delete r.run;
    await deps.save(o);
    send(ctx, msgs);
    const body: Record<string, unknown> = { limit: false, total };
    if (k === "water") body.changes = run.changes ?? 0;
    if (k === "wood") body.passtime = seconds;
    ctx.reply(body, cmd);
  };

  /** Revive after a lost fight: what each way costs. */
  const revive = async (ctx: XtContext, o: HeroTowerOwner, k: Kind, cmd: string, type: number) => {
    const run = runOf(o, k);
    if (!run || !run.dead) return fail(ctx, cmd);
    if (k === "fire" && type === 0) {
      if ((run.scoreRevives ?? 0) >= HT.fire.revive.scoreMost || (run.score ?? 0) < HT.fire.revive.score) return fail(ctx, cmd);
      run.score = (run.score ?? 0) - HT.fire.revive.score;
      run.scoreRevives = (run.scoreRevives ?? 0) + 1;
    } else if (k !== "fire" && type === 0) {
      const most = k === "wood" ? HT.wood.revive.free : HT.water.revive.free;
      if ((run.freeRevives ?? 0) >= most) return fail(ctx, cmd);
      run.freeRevives = (run.freeRevives ?? 0) + 1;
    } else if (type === 1) {
      const used = rec(o).vipRevives ?? {};
      if (!o.vip || (used[k] ?? 0) >= HT.vipRevives) return fail(ctx, cmd);
      used[k] = (used[k] ?? 0) + 1;
      rec(o).vipRevives = used;
      run.vipRevives = (run.vipRevives ?? 0) + 1;
    } else {
      const coins = (k === "fire" ? HT.fire.revive.coins : k === "wood" ? HT.wood.revive.coins : HT.water.revive.coins);
      const n = coins[Math.min(run.coinRevives ?? 0, coins.length - 1)];
      if (!pay(ctx, o, n)) return fail(ctx, cmd);
      run.coinRevives = (run.coinRevives ?? 0) + 1;
    }
    run.dead = false;
    await deps.save(o);
    ctx.reply({ res: 1, score: run.score ?? 0 }, cmd);
  };

  // ---- 火焰漩涡 ----
  const fireFloor = (run: Run) => ({
    raceid: floorRace("fire", run.floor),
    racelevel: HT.fire.level(run.floor),
    getscore: HT.fire.score(run.floor),
  });
  world.xt(`${H}.20130712_FT1`, async (ctx) => {
    const o = await deps.load(ctx);
    ctx.reply({ lefttimes: Math.max(0, triesLeft(o, "fire")), todayhighest: rec(o).today?.fire ?? 0 }, "20130712_FT1");
  });
  world.xt(`${H}.20130712_FT2`, async (ctx) => {
    const o = await deps.load(ctx);
    if (triesLeft(o, "fire") <= 0) return fail(ctx, "20130712_FT2", "今天的挑战次数已经用完了，明天再来吧！");
    const run = begin(o, "fire");
    run.score = HT.fire.startScore;
    run.ups = 0;
    run.coinUps = 0;
    run.tempCoins = 0;
    run.scoreRevives = 0;
    await deps.save(o);
    ctx.reply({ res: 1, ...fireFloor(run), viprelive: o.vip ? Math.max(0, HT.vipRevives - (rec(o).vipRevives?.fire ?? 0)) : 0, tops: await tops(0) }, "20130712_FT2");
  });
  world.xt(`${H}.20130712_FT3`, async (ctx) => {
    const o = await deps.load(ctx);
    const run = runOf(o, "fire");
    if (!run || !run.passed || run.floor >= HT.fire.floors) return fail(ctx, "20130712_FT3");
    run.floor += 1;
    run.passed = false;
    await deps.save(o);
    ctx.reply({ floor: run.floor, score: run.score, ...fireFloor(run), tops: await tops(0) }, "20130712_FT3");
  });
  world.xt(`${H}.20130712_FT4`, async (ctx) => {
    const o = await deps.load(ctx);
    const run = runOf(o, "fire");
    const coins = (Number(ctx.params.type) | 0) === 1;
    const temp = (Number(ctx.params.category) | 0) === 1;
    if (!run) return fail(ctx, "20130712_FT4");
    const levels = (o.pets ?? []).map((p) => p.level + HT.fire.bagUp + HT.fire.up.level * (run.ups ?? 0));
    const highest = levels.length ? Math.max(...levels) : 0;
    if (temp) {
      if (run.temp) return fail(ctx, "20130712_FT4");
      if (coins ? !pay(ctx, o, HT.fire.temp.coins) : (run.score ?? 0) < HT.fire.temp.score) return fail(ctx, "20130712_FT4");
      if (!coins) run.score = (run.score ?? 0) - HT.fire.temp.score;
      else run.tempCoins = (run.tempCoins ?? 0) + 1;
      run.temp = true;
    } else {
      if (coins) {
        if ((run.coinUps ?? 0) >= HT.fire.up.most || !pay(ctx, o, HT.fire.up.coins)) return fail(ctx, "20130712_FT4");
        run.coinUps = (run.coinUps ?? 0) + 1;
      } else {
        const cost = HT.fire.upScore(highest);
        if ((run.score ?? 0) < cost) return fail(ctx, "20130712_FT4");
        run.score = (run.score ?? 0) - cost;
      }
      run.ups = (run.ups ?? 0) + 1;
    }
    await deps.save(o);
    ctx.reply({ res: 1, score: run.score }, "20130712_FT4");
  });
  world.xt(`${H}.20130712_FT5`, async (ctx) => revive(ctx, await deps.load(ctx), "fire", "20130712_FT5", Number(ctx.params.type) | 0));
  world.xt(`${H}.20130712_FT6`, async (ctx) => leave(ctx, await deps.load(ctx), "fire", "20130712_FT6"));

  /** The bag lent for a floor of 火焰漩涡: each 亚比 +100 levels (and its 强化), full. */
  const fireSide = (o: HeroTowerOwner, run: Run, t: PetTables): PetRecord[] =>
    (o.pets ?? []).map((p) => {
      const c: PetRecord = structuredClone(p);
      c.level = p.level + HT.fire.bagUp + HT.fire.up.level * (run.ups ?? 0) + (run.temp ? HT.fire.temp.level : 0);
      c.hp = statsOf(c, t)[0];
      return c;
    });

  addHandlerFight(world, "130712firetower", async (_ctx, owner, t) => {
    const o = owner as HeroTowerOwner;
    const run = runOf(o, "fire");
    if (!run) return "你还没有进入火焰漩涡哦！";
    if (run.passed) return "这一层已经通过了，进入下一层吧！";
    if (run.dead) return "先复活你的亚比吧！";
    const lent = fireSide(o, run, t);
    if (run.temp) run.temp = false;
    return {
      race: floorRace("fire", run.floor),
      level: HT.fire.level(run.floor),
      asked: floorRace("fire", run.floor),
      lent,
      onWin: (x) => {
        const r = runOf(x as HeroTowerOwner, "fire");
        if (r) {
          r.passed = true;
          r.score = (r.score ?? 0) + HT.fire.score(r.floor);
        }
        return [];
      },
      onLose: (x) => {
        const r = runOf(x as HeroTowerOwner, "fire");
        if (r) r.dead = true;
        return [];
      },
    };
  });

  // ---- 神兵 ----
  const heroBoard = { fire: 3, wood: 4, water: 5 } as const;
  const heroOpen = (o: HeroTowerOwner, k: Kind): boolean => {
    const r = rec(o);
    if (k === "fire") return (r.best?.fire ?? 0) >= HT.fire.heroFloor;
    if (k === "water") return (r.best?.water ?? 0) >= HT.water.heroFloor;
    return (r.best?.wood ?? Infinity) <= HT.wood.heroSeconds;
  };
  const heroPanel = (k: Kind, cmd: string) =>
    world.xt(`${H}.${cmd}`, async (ctx) => {
      const o = await deps.load(ctx);
      ctx.reply({ canfight: heroOpen(o, k), lefttimes: Math.max(0, heroLeft(o, k)), tops: await heroTops(heroBoard[k]) }, cmd);
    });
  heroPanel("fire", "20130712_FH1");
  heroPanel("wood", "20130719_WH1");
  heroPanel("water", "20130726_WAH1");
  const heroFight = (k: Kind, name: string, spec: { race: number; level: number }, statuses: ("烧伤" | "冰冻" | "麻痹" | "中毒")[]) =>
    addHandlerFight(world, name, async (_ctx, owner) => {
      const o = owner as HeroTowerOwner;
      if (!heroOpen(o, k)) return k === "wood" ? "在30分钟内通过幻木迷宫方可开启挑战！" : k === "fire" ? "挑战火焰漩涡35层方可开启挑战！" : "挑战冰晶巨塔10层成功方可开启挑战！";
      if (heroLeft(o, k) <= 0) return "今天的挑战次数已经用完了，明天再来吧！";
      const r = rec(o);
      (r.heroTries ??= {})[k] = (r.heroTries[k] ?? 0) + 1;
      let battle: Battle | undefined;
      return {
        race: spec.race,
        level: spec.level,
        asked: spec.race,
        boss: { statusEvery: { every: 3, statuses } },
        adjust: (b) => {
          battle = b;
        },
        onWin: (x) => {
          const xo = x as HeroTowerOwner;
          const rr = rec(xo);
          const rounds = Math.max(1, (battle?.turn ?? 0) + 1);
          const best = Math.min(rr.hero?.[k] || Infinity, rounds);
          (rr.hero ??= {})[k] = best;
          void record(heroBoard[k], xo.name, best, (a, b) => a < b);
          return [];
        },
      };
    });
  heroFight("fire", "130712firehero", HT.fire.hero, ["烧伤"]);
  heroFight("wood", "130719woodhero", HT.wood.hero, ["麻痹", "中毒"]);
  heroFight("water", "130726waterhero", HT.water.hero, ["冰冻"]);

  // ---- 幻木迷宫 ----
  world.xt(`${H}.20130719_WT1`, async (ctx) => {
    const o = await deps.load(ctx);
    ctx.reply({ lefttimes: Math.max(0, triesLeft(o, "wood")), besttime: rec(o).today?.wood ?? 0 }, "20130719_WT1");
  });
  world.xt(`${H}.20130719_WT2`, async (ctx) => {
    const o = await deps.load(ctx);
    if (triesLeft(o, "wood") <= 0) return fail(ctx, "20130719_WT2", "今天的挑战次数已经用完了，明天再来吧！");
    const run = begin(o, "wood");
    run.buffs = [];
    await deps.save(o);
    ctx.reply({ res: 1, raceid: floorRace("wood", 1), viprelive: o.vip ? Math.max(0, HT.vipRevives - (rec(o).vipRevives?.wood ?? 0)) : 0 }, "20130719_WT2");
  });
  world.xt(`${H}.20130719_WT3`, async (ctx) => {
    const o = await deps.load(ctx);
    const run = runOf(o, "wood");
    if (!run || !(run.passed || run.doorOpen) || run.floor >= HT.wood.floors) return fail(ctx, "20130719_WT3");
    // The door's film (mcDoor frames 3–6): 前进两层, 前进一层, 原地停留, 后退一层.
    const r = (deps.rng ?? Math.random)();
    let type = 0;
    let acc = 0;
    for (const [i, p] of HT.wood.doors.entries()) {
      acc += p;
      if (r < acc) {
        type = i;
        break;
      }
    }
    run.won = Math.max(run.won ?? 0, run.floor);
    run.floor = Math.max(1, Math.min(HT.wood.floors, run.floor + [2, 1, 0, -1][type]));
    run.passed = false;
    run.doorOpen = false;
    await deps.save(o);
    ctx.reply({ floor: run.floor, raceid: floorRace("wood", run.floor), time: Math.round((deps.now() - run.start) / 1000), type }, "20130719_WT3");
  });
  world.xt(`${H}.20130719_WT4`, async (ctx) => {
    const o = await deps.load(ctx);
    const run = runOf(o, "wood");
    const i = Number(ctx.params.index) | 0;
    if (!run || i < 0 || i >= HT.wood.buffs.length || (run.buffs ?? []).includes(i)) return fail(ctx, "20130719_WT4");
    if (!pay(ctx, o, HT.wood.buffs[i])) return fail(ctx, "20130719_WT4");
    (run.buffs ??= []).push(i);
    await deps.save(o);
    ctx.reply({ res: 1 }, "20130719_WT4");
  });
  world.xt(`${H}.20130719_WT5`, async (ctx) => {
    const o = await deps.load(ctx);
    const run = runOf(o, "wood");
    if (!run || run.passed || run.doorOpen || !pay(ctx, o, HT.wood.door)) return fail(ctx, "20130719_WT5");
    run.doorOpen = true;
    await deps.save(o);
    ctx.reply({ res: 1 }, "20130719_WT5");
  });
  world.xt(`${H}.20130719_WT6`, async (ctx) => revive(ctx, await deps.load(ctx), "wood", "20130719_WT6", Number(ctx.params.type) | 0));
  world.xt(`${H}.20130719_WT7`, async (ctx) => leave(ctx, await deps.load(ctx), "wood", "20130719_WT7"));
  const BUFF_STATS: (("atk" | "satk" | "def" | "sdef" | "spd")[])[] = [["atk", "satk"], ["def", "sdef"], ["spd"], ["atk", "satk", "def", "sdef", "spd"]];
  addHandlerFight(world, "130719woodtower", async (_ctx, owner) => {
    const o = owner as HeroTowerOwner;
    const run = runOf(o, "wood");
    if (!run) return "你还没有进入幻木迷宫哦！";
    if (run.passed || run.doorOpen) return "这一层已经通过了，选一扇门进入下一层吧！";
    if (run.dead) return "先复活你的亚比吧！";
    const buffs = [...(run.buffs ?? [])];
    return {
      race: floorRace("wood", run.floor),
      level: HT.wood.level(run.floor),
      asked: floorRace("wood", run.floor),
      adjust: (b) => {
        const st = b.mine.stages as unknown as Record<string, number>;
        for (const i of buffs) for (const s of BUFF_STATS[i]) st[s] = Math.min(6, (st[s] ?? 0) + 1);
      },
      onWin: (x) => {
        const r = runOf(x as HeroTowerOwner, "wood");
        if (r) {
          r.passed = true;
          r.buffs = [];
        }
        return [];
      },
      onLose: (x) => {
        const r = runOf(x as HeroTowerOwner, "wood");
        if (r) {
          r.dead = true;
          r.buffs = [];
        }
        return [];
      },
    };
  });

  // ---- 冰晶巨塔 ----
  const waterPet = (run: Run, race: number, t: PetTables): WaterPet => {
    const id = (run.nextId = (run.nextId ?? 0) + 1);
    const p = makePet(t, race, HT.water.level, deps.today());
    return { id, race, skills: p.skills.map((s) => s.id) };
  };
  const pick = <T>(arr: T[], n: number): T[] => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a.slice(0, n);
  };
  const shown = (p: WaterPet, level: number, t: PetTables) => {
    const rec0 = makePet(t, p.race, level, "");
    return { id: p.id, raceId: p.race, ch: rec0.character ?? "", ba: statsOf(rec0, t).join("#"), skill: p.skills.join("#") };
  };
  const npcFor = (run: Run, t: PetTables) => {
    run.npc = pick(HT.water.pool, 3).map((race) => waterPet(run, race, t));
    run.freeSwap = 0;
  };
  world.xt(`${H}.20130726_WAT1`, async (ctx) => {
    const o = await deps.load(ctx);
    ctx.reply({ lefttimes: Math.max(0, triesLeft(o, "water")), highest: rec(o).best?.water ?? 0, todayhighest: rec(o).today?.water ?? 0 }, "20130726_WAT1");
  });
  world.xt(`${H}.20130726_WAT2`, async (ctx) => {
    const o = await deps.load(ctx);
    if (triesLeft(o, "water") <= 0) return fail(ctx, "20130726_WAT2", "今天的挑战次数已经用完了，明天再来吧！");
    const t = await deps.tables();
    const run = begin(o, "water");
    run.offer = pick(HT.water.pool, HT.water.offer).map((race) => waterPet(run, race, t));
    run.changes = 0;
    run.coinSwaps = 0;
    npcFor(run, t);
    await deps.save(o);
    ctx.reply({
      res: 1,
      pms: run.offer.map((p) => shown(p, HT.water.level, t)),
      npcpms: run.npc!.map((p) => shown(p, HT.water.npcLevel(1), t)),
      highest: rec(o).best?.water ?? 0,
      viprelive: o.vip ? Math.max(0, HT.vipRevives - (rec(o).vipRevives?.water ?? 0)) : 0,
    }, "20130726_WAT2");
  });
  world.xt(`${H}.20130726_WAT3`, async (ctx) => {
    const o = await deps.load(ctx);
    const run = runOf(o, "water");
    const ids = (Array.isArray(ctx.params.pets) ? ctx.params.pets : []).map((x: unknown) => Number(x) | 0);
    const chosen = ids.map((id: number) => run?.offer?.find((p) => p.id === id)).filter((p: WaterPet | undefined): p is WaterPet => !!p);
    if (!run || chosen.length !== 3 || new Set(ids).size !== 3) return fail(ctx, "20130726_WAT3");
    run.mine = chosen;
    await deps.save(o);
    ctx.reply({ res: 1 }, "20130726_WAT3");
  });
  world.xt(`${H}.20130726_WAT4`, async (ctx) => {
    const o = await deps.load(ctx);
    const run = runOf(o, "water");
    if (!run || !run.passed || run.floor >= HT.water.floors) return fail(ctx, "20130726_WAT4");
    const t = await deps.tables();
    run.floor += 1;
    run.passed = false;
    npcFor(run, t);
    await deps.save(o);
    ctx.reply({
      floor: run.floor,
      npcpms: run.npc!.map((p) => shown(p, HT.water.npcLevel(run.floor), t)),
      mypms: (run.mine ?? []).map((p) => shown(p, HT.water.level, t)),
    }, "20130726_WAT4");
  });
  world.xt(`${H}.20130726_WAT5`, async (ctx) => {
    const o = await deps.load(ctx);
    const run = runOf(o, "water");
    const coins = (Number(ctx.params.type) | 0) === 1;
    const myid = Number(ctx.params.myid) | 0;
    const npcid = Number(ctx.params.npcid) | 0;
    if (!run || !run.passed || !run.mine || !run.npc) return fail(ctx, "20130726_WAT5");
    const mi = run.mine.findIndex((p) => p.id === myid);
    const ni = run.npc.findIndex((p) => p.id === npcid);
    if (mi < 0 || ni < 0) return fail(ctx, "20130726_WAT5");
    if (coins) {
      const n = HT.water.exchangeCoins[Math.min(run.coinSwaps ?? 0, HT.water.exchangeCoins.length - 1)];
      if (!pay(ctx, o, n)) return fail(ctx, "20130726_WAT5");
      run.coinSwaps = (run.coinSwaps ?? 0) + 1;
    } else {
      if ((run.freeSwap ?? 0) >= 1) return fail(ctx, "20130726_WAT5");
      run.freeSwap = (run.freeSwap ?? 0) + 1;
    }
    const got = run.npc[ni];
    run.npc[ni] = run.mine[mi];
    run.mine[mi] = got;
    run.changes = (run.changes ?? 0) + 1;
    await deps.save(o);
    ctx.reply({ res: 1, newid: got.id }, "20130726_WAT5");
  });
  world.xt(`${H}.20130726_WAT6`, async (ctx) => revive(ctx, await deps.load(ctx), "water", "20130726_WAT6", Number(ctx.params.type) | 0));
  world.xt(`${H}.20130726_WAT7`, async (ctx) => leave(ctx, await deps.load(ctx), "water", "20130726_WAT7"));
  addHandlerFight(world, "130726watertower", async (_ctx, owner, t) => {
    const o = owner as HeroTowerOwner;
    const run = runOf(o, "water");
    if (!run || !run.mine || !run.npc) return "你还没有进入冰晶巨塔哦！";
    if (run.passed) return "这一层已经通过了，进入下一层吧！";
    if (run.dead) return "先复活你的亚比吧！";
    const lent = run.mine.map((p, i) => {
      const pet = makePet(t, p.race, HT.water.level, deps.today(), -(i + 1));
      pet.hp = statsOf(pet, t)[0];
      return pet;
    });
    const level = HT.water.npcLevel(run.floor);
    const [first, ...rest] = run.npc;
    return {
      race: first.race,
      level,
      asked: first.race,
      team: rest.map((p) => ({ race: p.race, level })),
      lent,
      onWin: (x) => {
        const r = runOf(x as HeroTowerOwner, "water");
        if (r) r.passed = true;
        return [];
      },
      onLose: (x) => {
        const r = runOf(x as HeroTowerOwner, "water");
        if (r) r.dead = true;
        return [];
      },
    };
  });

  // ---- 英雄排行榜 ----
  world.xt(`${H}.20130712_FT7`, async (ctx) => {
    const o = await deps.load(ctx);
    const i = Math.max(0, Math.min(2, Number(ctx.params.index) | 0));
    const board = [0, 1, 2][i];
    const rows = (await deps.board.get()).filter((r) => r.board === board);
    rows.sort((a, b) => (board === 1 ? a.value - b.value : b.value - a.value));
    const mine = rows.findIndex((r) => r.user === o.name);
    ctx.reply({
      index: i,
      tops: rows.slice(0, 50).map((r, n) => `${r.user}:${r.user}:${n + 1}:${r.value}`).join(";"),
      myrank: mine < 0 ? 0 : mine + 1,
      myvalue: mine < 0 ? 0 : rows[mine].value,
    }, "20130712_FT7");
  });

  // ---- 奖励兑换 ----
  const before = world.handlers?.get("SynthesizeExtension.57_8");
  world.xt("SynthesizeExtension.57_8", async (ctx, cmd) => {
    const id = Number(ctx.params.id) | 0;
    const x = HT.exchanges[id];
    if (!x) return before ? before(ctx, cmd) : ctx.reply({ res: 0 }, "57_8");
    const o = await deps.load(ctx);
    const num = Math.max(1, Number(ctx.params.num) | 0);
    if (x.give[0] === "later") {
      ctx.reply({ msg: "这个奖励还在修复中哦！" }, "2303");
      return ctx.reply({ res: 0, id }, "57_8");
    }
    const n = x.give[0] === "pet" ? 1 : num;
    const have = bag(o, ITEM)[String(x.seal)] ?? 0;
    if (have < x.price * n) return ctx.reply({ res: 0, id }, "57_8");
    const left = have - x.price * n;
    if (left > 0) bag(o, ITEM)[String(x.seal)] = left;
    else delete bag(o, ITEM)[String(x.seal)];
    const msgs: Msg[] = [["onAmountUpdated", { amount: `${ITEM}_${x.seal}_0_${-x.price * n}` }]];
    if (x.give[0] === "pet") msgs.push(...(await deps.givePet(o, x.give[1], 1)));
    else msgs.push(give(o, x.give[0] === "card" ? CARD : ITEM, x.give[1], n));
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 1, id }, "57_8");
  });
  const beforeLimit = world.handlers?.get("SynthesizeExtension.57_10");
  world.xt("SynthesizeExtension.57_10", async (ctx, cmd) => {
    const ids = String(ctx.params.ids ?? "").split(/[,;]/).map((s) => Number(s) | 0);
    if (!ids.length || !ids.every((id) => HT.exchanges[id])) return beforeLimit ? beforeLimit(ctx, cmd) : ctx.reply({ lts: "" }, "57_10");
    // How many more may be had ("id:n;…"): the 亚比 once ("只能兑换1次"), the rest as many as one can pay for (the
    // panel's 每天兑换N次 are not kept).
    const o = await deps.load(ctx);
    const lts = ids.map((id) => {
      const x = HT.exchanges[id];
      if (x.give[0] !== "pet") return `${id}:99`;
      const owned = [...(o.pets ?? []), ...(o.storage ?? [])].some((p) => p.race === x.give[1]);
      return `${id}:${owned ? 0 : 1}`;
    });
    ctx.reply({ lts: lts.join(";") }, "57_10");
  });
  void KINDS;
}
