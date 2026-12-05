// 王者之塔 (王者之域, 11 October 2013) for the 2013 server: its 极速模式, the one mode of 2013 ("王者之塔分为极速模式和生存模式";
// the panel's 地狱模式 and 生存模式 came later). The service is kingtower/kingtowerservice (its copy of January 2015, the 2013
// one lost; mmo.kingtower.service), its floor kingtower/sceners/fastscener's bar on scene/kingtower/fbkingtower (October 2013).
// HolidayExtension:
//   131011Rush_panel {} -> {pass, info: {max, maxT, cur, curT}}   英雄之塔 passed ("先通过英雄之塔才能挑战王者之塔"); the highest
//                                                                 floor passed and its time, the run's floor and time
//   131011Rush_start {} -> {max, enemy}             a run from the first floor, its time from 0 (开始挑战, 重新挑战)
//   131011Rush_resume {} -> {curT, max, floor, enemy, box, bonus}   back to the run's floor (继续挑战)
//   131011Rush_continue {} -> {curT, floor, enemy, box, bonus}      the next floor, once each of the floor's groups is beaten
//   131011Rush_box {} -> {bn}                       the floor's box ("每天第一次挑战过特定层数，都可开启宝箱获得大量奖励")
//   131011Rush_end {}                               left (离开王者之塔: "现在离开下次可以回到本层继续挑战，继续计时")
//   131011Rush_wRank / _aRank {page} -> {rank: [{r, dd, nn, f, t}], all, mine}   极速周排行 (the floors broken past one's best
//                                                 before the week: "上周在历史最高突破层数上的增加") and 极速总排行, ten a page
//   131011Rush_ePanel {} -> {num}                   the 兑换's times (kingtower/kingtowerexchange, its copy of January 2016)
//   131011Rush_exchange {index} -> {r, bn}          one of its 14 for 霜炎之力 (876) or 王者之印 (877)
//   131011Rush_buyToken {num} -> {r}                霜炎之力 for 3 星币 each ("每花费3星币可以购买1个霜炎之力")
// The floor's 亚比 are "id:id;id:id" (groups, by mcPetViewPoint_<group>_<n> of the floor: two, six 亚比 each at most; a group
// beaten is left empty); each group is fought at once (startFight 99, handler 131011Rush_fight, index the group). From the
// 20th floor every tenth is the 霜炎法神's, its 阶 growing ("20层起每10层出现霜炎法神", 一阶 at 20, 二阶 at 30 … 九阶);
// "每天第一次战胜各阶霜炎法神可获得霜炎之力": the floor/10 the client shows (KingTowerGetShuangYanPowerPanel).
//
// The 2013 server is lost. RECONSTRUCTED: the floors' 亚比 (英雄之塔's, BattleTowerConfig's, of the same months), their
// number and level by the floor; the 霜炎法神's strength by its 阶 (its four 技能石's skills); which floors have a box (every
// fifth) and what it holds (王者之印); the time as the server counts it (from entering to leaving, the floors' fights in it);
// the weeks (from Friday: "每周五更新"). The 兑换's 传说之不朽护符 once a week, as its picture says ("1个/每周"; its code
// "你已经兑换过这个物品了"). Not there: the 特性 狂斗志, 圣怒吼 and 霸体 (the revival has no 特性卡: "这个奖励还在修复中哦！"),
// the ranks' 邮件 rewards and titles, the 王者勋章's badge.

import { addHandlerFight, type Battle, type Msg } from "./battle.ts";
import { TOWER_LAYERS, TOWER_PETS, maxLayer } from "./battletower.ts";
import { skillOf, statsOf, type PetOwner, type PetTables } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";
const C = "131011Rush";
const ITEM = "2";
const CARD = "8";

/** 霜炎法神 (1767) and its egg (冰火小法's, 1766: "霜炎法神亚比蛋"); its 技能石 (the later PetStoneData's SkillStone). */
export const KT_SKILL_STONES: Record<number, [number, number, number]> = {
  872: [1767, 15299, 60],
  873: [1767, 10320, 60],
  874: [1767, 15300, 60],
  875: [1767, 10321, 60],
};

export const KT = {
  power: 876,
  seal: 877,
  boss: 1767,
  egg: 1766,
  /** 霜炎法神's four skills (霜炎二重天, 玄冰噬魂, 浴火之灵, 焚尽十方). */
  bossSkills: [15299, 15300, 10320, 10321],
  bossLevel: 100,
  /** RECONSTRUCTED: its stats times 1 at 一阶, a quarter more each 阶. */
  bossMul: (step: number) => 1 + 0.25 * (step - 1),
  /** RECONSTRUCTED: a floor's 亚比's level (52 on the first, 100 from the 20th). */
  level: (floor: number) => Math.min(100, 50 + Math.ceil(2.5 * floor)),
  /** RECONSTRUCTED: 亚比 a group (1 to the 10th floor, one more each ten floors, six at most). */
  size: (floor: number) => Math.min(6, 1 + Math.floor((floor - 1) / 10)),
  /** RECONSTRUCTED: the boxes (every fifth floor) and their 王者之印. */
  boxEvery: 5,
  boxSeals: (floor: number) => 2 * (floor / 5),
  tokenPrice: 3,
  page: 10,
};

/**
 * The 兑换 (KingTowerExchangePanel's stuffArr and its pictures, index by index): what it gives, its price in 霜炎之力 (0) or
 * 王者之印 (1), and how many a week ("week") or ever ("once"), none for no limit.
 */
export const KT_EXCHANGE: { give: ["egg" | "item" | "card" | "later", number]; pay: 0 | 1; price: number; limit?: [number, "once" | "week"] }[] = [
  { give: ["egg", 1766], pay: 0, price: 60, limit: [1, "once"] },
  { give: ["item", 872], pay: 0, price: 60, limit: [1, "once"] },
  { give: ["item", 873], pay: 0, price: 60, limit: [1, "once"] },
  { give: ["item", 874], pay: 0, price: 60, limit: [1, "once"] },
  { give: ["item", 875], pay: 0, price: 60, limit: [1, "once"] },
  { give: ["card", 71], pay: 0, price: 60, limit: [1, "week"] },
  { give: ["card", 38], pay: 1, price: 100, limit: [5, "week"] },
  { give: ["card", 39], pay: 1, price: 100, limit: [5, "week"] },
  // 攻击性格改造卡 and 特攻性格改造卡: the 2013 table's 性格改造-攻击 and 性格改造-特攻.
  { give: ["item", 414], pay: 1, price: 200, limit: [1, "week"] },
  { give: ["item", 416], pay: 1, price: 200, limit: [1, "week"] },
  // Lv.1 狂斗志, Lv.1 圣怒吼, Lv.1 霸体 (特性卡 16, 17, 15).
  { give: ["later", 16], pay: 1, price: 120, limit: [5, "week"] },
  { give: ["later", 17], pay: 1, price: 120, limit: [5, "week"] },
  { give: ["later", 15], pay: 1, price: 150, limit: [5, "week"] },
  { give: ["item", 876], pay: 1, price: 10 },
];

/** The 亚比 of the floors (RECONSTRUCTED): 英雄之塔's species, in its order. */
export const KT_POOL: number[] = [...new Set(TOWER_LAYERS[1].flatMap(([ids]) => ids.map((id) => TOWER_PETS[id][0] % 10000)))];

export const isBossFloor = (floor: number): boolean => floor >= 20 && floor % 10 === 0;
/** The 霜炎法神's 阶 of a floor: 1 at the 20th … 9 from the 100th. */
export const bossStep = (floor: number): number => Math.min(9, (floor - 20) / 10 + 1);

/** A floor's groups of 亚比 (species). */
export function floorGroups(floor: number): number[][] {
  if (isBossFloor(floor)) return [[KT.boss]];
  const n = KT.size(floor);
  return [0, 1].map((g) => Array.from({ length: n }, (_, k) => KT_POOL[(floor * 7 + g * 13 + k * 5) % KT_POOL.length]));
}

export interface KingTowerRun {
  floor: number;
  /** Groups of the floor beaten. */
  won: number[];
  /** Seconds spent before `since`; `since` the time (ms) it was entered last, `at` the last thing done there. */
  time: number;
  since?: number;
  at?: number;
}

export interface KingTowerRec {
  max?: number;
  maxT?: number;
  run?: KingTowerRun;
  /** floor -> the day its box was opened. */
  boxes?: Record<string, string>;
  /** 阶 -> the day it was first beaten. */
  bosses?: Record<string, string>;
  /** The 兑换: index -> times (ever), and those of the week. */
  ever?: Record<string, number>;
  week?: number;
  weekly?: Record<string, number>;
}

export interface KingTowerOwner extends PetOwner {
  xingbi?: number;
  items?: Record<string, Record<string, number>>;
  battleTower?: { top?: number[] };
  kingTower?: KingTowerRec;
}

/** A player's line in the 排行榜. */
export interface KingTowerRow {
  id: number;
  name: string;
  max: number;
  maxT: number;
  /** The week, the best before it, and the week's best floor and time. */
  week: number;
  base: number;
  wMax: number;
  wT: number;
}

export interface KingTowerDeps {
  load(ctx: XtContext): Promise<KingTowerOwner>;
  save(o: PetOwner): Promise<void>;
  today(): string;
  now(): number;
  board: {
    get(): Promise<KingTowerRow[]>;
    update(f: (rows: KingTowerRow[]) => KingTowerRow[]): Promise<unknown>;
  };
}

/** Weeks from Friday ("排行榜每周更新", "每周五更新"), China's day. */
export const ktWeek = (ms: number): number => Math.floor(((ms + 8 * 3600_000) / 86_400_000 - 1) / 7);

const send = (ctx: XtContext, msgs: Msg[]) => {
  for (const [c, b] of msgs) ctx.reply(b, c);
};

export function installKingTower(world: World, deps: KingTowerDeps): void {
  const rec = (o: KingTowerOwner): KingTowerRec => {
    const r = (o.kingTower ??= {});
    const w = ktWeek(deps.now());
    if (r.week !== w) {
      r.week = w;
      r.weekly = {};
    }
    return r;
  };
  const passedHero = (o: KingTowerOwner): boolean => (o.battleTower?.top?.[1] ?? 0) >= maxLayer(1);
  const bag = (o: KingTowerOwner, t: string) => ((o.items ??= {})[t] ??= {});
  const give = (o: KingTowerOwner, t: string, id: number, n: number): Msg => {
    const b = bag(o, t);
    b[String(id)] = (b[String(id)] ?? 0) + n;
    return ["onAmountUpdated", { amount: `${t}_${id}_0_${n}` }];
  };
  const take = (o: KingTowerOwner, id: number, n: number): Msg => {
    const b = bag(o, ITEM);
    const left = (b[String(id)] ?? 0) - n;
    if (left > 0) b[String(id)] = left;
    else delete b[String(id)];
    return ["onAmountUpdated", { amount: `${ITEM}_${id}_0_${-n}` }];
  };
  const have = (o: KingTowerOwner, id: number) => bag(o, ITEM)[String(id)] ?? 0;

  /** The run's seconds now. */
  const timeOf = (run: KingTowerRun): number => run.time + (run.since !== undefined ? Math.floor((deps.now() - run.since) / 1000) : 0);
  const touch = (run: KingTowerRun) => void (run.at = deps.now());
  const groupsLeft = (run: KingTowerRun) => floorGroups(run.floor).map((g, i) => (run.won.includes(i) ? [] : g));
  const enemy = (run: KingTowerRun) => groupsLeft(run).map((g) => g.join(":")).join(";");
  const allWon = (run: KingTowerRun) => run.won.length >= floorGroups(run.floor).length;
  const hasBox = (r: KingTowerRec, floor: number) => floor % KT.boxEvery === 0 && r.boxes?.[String(floor)] !== deps.today();
  const hasBonus = (r: KingTowerRec, floor: number) => isBossFloor(floor) && r.bosses?.[String(bossStep(floor))] !== deps.today();
  const floorInfo = (r: KingTowerRec, run: KingTowerRun) => ({
    curT: timeOf(run),
    floor: run.floor,
    enemy: enemy(run),
    box: hasBox(r, run.floor),
    bonus: hasBonus(r, run.floor),
  });

  /** The floor passed: the best and the 排行榜. */
  const passed = async (o: KingTowerOwner, r: KingTowerRec, run: KingTowerRun) => {
    const f = run.floor;
    const t = timeOf(run);
    const before = r.max ?? 0;
    if (f > before || (f === before && t < (r.maxT ?? Infinity))) {
      r.max = f;
      r.maxT = t;
    }
    const week = ktWeek(deps.now());
    await deps.board.update((rows) => {
      let row = rows.find((x) => x.id === o.id);
      if (!row) {
        row = { id: o.id, name: o.name, max: 0, maxT: 0, week, base: before, wMax: 0, wT: 0 };
        rows.push(row);
      }
      row.name = o.name;
      if (row.week !== week) Object.assign(row, { week, base: row.max, wMax: 0, wT: 0 });
      if (f > row.max || (f === row.max && t < row.maxT)) Object.assign(row, { max: f, maxT: t });
      if (f > row.wMax || (f === row.wMax && t < row.wT)) Object.assign(row, { wMax: f, wT: t });
      return rows;
    });
  };

  world.xt(`${H}.${C}_panel`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const run = r.run;
    ctx.reply({ pass: passedHero(o), info: { max: r.max ?? 0, maxT: r.maxT ?? 0, cur: run?.floor ?? 0, curT: run ? timeOf(run) : 0 } }, `${C}_panel`);
  });

  world.xt(`${H}.${C}_start`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if (!passedHero(o)) return ctx.reply({ max: r.max ?? 0, enemy: "" }, `${C}_start`);
    r.run = { floor: 1, won: [], time: 0, since: deps.now(), at: deps.now() };
    await deps.save(o);
    ctx.reply({ max: r.max ?? 0, enemy: enemy(r.run) }, `${C}_start`);
  });

  world.xt(`${H}.${C}_resume`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const run = (r.run ??= { floor: 1, won: [], time: 0 });
    // Gone without 离开 (the window closed): the time to the last thing done there.
    if (run.since !== undefined) run.time += Math.max(0, Math.floor(((run.at ?? run.since) - run.since) / 1000));
    run.since = deps.now();
    touch(run);
    await deps.save(o);
    ctx.reply({ max: r.max ?? 0, ...floorInfo(r, run) }, `${C}_resume`);
  });

  world.xt(`${H}.${C}_continue`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const run = r.run;
    if (!run) return ctx.reply({ curT: 0, floor: 1, enemy: "", box: false, bonus: false }, `${C}_continue`);
    if (allWon(run)) {
      run.floor += 1;
      run.won = [];
    }
    touch(run);
    await deps.save(o);
    ctx.reply(floorInfo(r, run), `${C}_continue`);
  });

  world.xt(`${H}.${C}_end`, async (ctx) => {
    const o = await deps.load(ctx);
    const run = rec(o).run;
    if (!run || run.since === undefined) return;
    run.time = timeOf(run);
    delete run.since;
    delete run.at;
    await deps.save(o);
  });

  world.xt(`${H}.${C}_box`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const run = r.run;
    if (!run || !allWon(run) || !hasBox(r, run.floor)) return ctx.reply({ bn: [] }, `${C}_box`);
    (r.boxes ??= {})[String(run.floor)] = deps.today();
    const n = KT.boxSeals(run.floor);
    const msgs = [give(o, ITEM, KT.seal, n)];
    touch(run);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ bn: [{ type: 2, id: KT.seal, num: n }] }, `${C}_box`);
  });

  addHandlerFight(world, `${C}_fight`, async (ctx, owner, t: PetTables) => {
    const o = owner as KingTowerOwner;
    const r = rec(o);
    const run = r.run;
    if (!run || run.since === undefined) return "你不在王者之塔中哦！";
    const index = Number(ctx.params.index) | 0;
    const group = floorGroups(run.floor)[index];
    if (!group || run.won.includes(index)) return "这些亚比已经被打败了哦！";
    const floor = run.floor;
    const boss = isBossFloor(floor);
    const level = boss ? KT.bossLevel : KT.level(floor);
    // RECONSTRUCTED: the floors' 天赋 from the 21st (万众瞩目 from the 41st, 王者无敌 from the 61st).
    const iv = floor > 60 || boss ? [62, 62, 62, 62, 62, 62] : floor > 40 ? [51, 51, 51, 51, 51, 35] : floor > 20 ? [35, 35, 35, 35, 35, 35] : undefined;
    touch(run);
    return {
      race: group[0],
      level,
      asked: group[0],
      team: group.slice(1).map((race) => ({ race, level })),
      adjust: (b: Battle) => {
        for (const p of [b.wild.pet, ...(b.foes ?? [])]) if (iv) p.iv = iv.slice();
        if (boss) {
          const step = bossStep(floor);
          const p = b.wild.pet;
          p.mul = Array(6).fill(KT.bossMul(step));
          p.skills = KT.bossSkills.map((id) => skillOf(t, id));
          p.nick = `${["一", "二", "三", "四", "五", "六", "七", "八", "九"][step - 1]}阶霜炎法神`;
        }
        b.wild.stats = statsOf(b.wild.pet, t);
        b.wild.pet.hp = b.wild.stats[0];
      },
      onWin: (x) => {
        const y = x as KingTowerOwner;
        const z = rec(y);
        const now = z.run;
        if (!now || now.floor !== floor || now.won.includes(index)) return [];
        now.won.push(index);
        touch(now);
        const msgs: Msg[] = [];
        if (allWon(now)) {
          void passed(y, z, now);
          if (boss && hasBonus(z, floor)) {
            (z.bosses ??= {})[String(bossStep(floor))] = deps.today();
            msgs.push(give(y, ITEM, KT.power, Math.min(10, Math.floor(floor / 10))));
          }
        }
        return msgs;
      },
    };
  });

  // ---- 排行榜 ----
  const rank = (cmd: string, week: boolean) =>
    world.xt(`${H}.${C}_${cmd}`, async (ctx) => {
      const o = await deps.load(ctx);
      const w = ktWeek(deps.now());
      const rows = (await deps.board.get())
        .map((x) => (week ? { x, f: x.week === w ? x.wMax - x.base : 0, t: x.wT } : { x, f: x.max, t: x.maxT }))
        .filter((e) => e.f > 0);
      rows.sort((a, b) => b.f - a.f || a.t - b.t);
      const all = Math.max(1, Math.ceil(rows.length / KT.page));
      const page = Math.max(1, Math.min(all, Number(ctx.params.page) | 0 || 1));
      const mine = rows.findIndex((e) => e.x.id === o.id);
      ctx.reply({
        rank: rows.slice((page - 1) * KT.page, page * KT.page).map((e, i) => ({ r: (page - 1) * KT.page + i + 1, dd: e.x.id, nn: e.x.name, f: e.f, t: e.t })),
        all,
        mine: mine < 0 ? 0 : mine + 1,
      }, `${C}_${cmd}`);
    });
  rank("wRank", true);
  rank("aRank", false);

  // ---- 兑换 ----
  const times = (r: KingTowerRec, i: number): number => {
    const x = KT_EXCHANGE[i];
    return x.limit?.[1] === "once" ? r.ever?.[String(i)] ?? 0 : r.weekly?.[String(i)] ?? 0;
  };
  world.xt(`${H}.${C}_ePanel`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    await deps.save(o);
    ctx.reply({ num: KT_EXCHANGE.map((_, i) => times(r, i)) }, `${C}_ePanel`);
  });
  world.xt(`${H}.${C}_exchange`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const i = Number(ctx.params.index);
    const x = KT_EXCHANGE[i];
    if (!Number.isInteger(i) || !x) return ctx.reply({ r: 0, bn: [] }, `${C}_exchange`);
    if (x.give[0] === "later") {
      ctx.reply({ msg: "这个奖励还在修复中哦！" }, "2303");
      return ctx.reply({ r: 0, bn: [] }, `${C}_exchange`);
    }
    const pay = x.pay === 0 ? KT.power : KT.seal;
    if (have(o, pay) < x.price || (x.limit && times(r, i) >= x.limit[0])) return ctx.reply({ r: 0, bn: [] }, `${C}_exchange`);
    const msgs: Msg[] = [take(o, pay, x.price)];
    const [kind, id] = x.give;
    let bn: { type: number; id: number; num: number };
    if (kind === "egg") {
      msgs.push(...eggNow(o, id));
      bn = { type: 5, id, num: 1 };
    } else if (kind === "card") {
      msgs.push(give(o, CARD, id, 1));
      bn = { type: 8, id, num: 1 };
    } else {
      msgs.push(give(o, ITEM, id, 1));
      bn = { type: 2, id, num: 1 };
    }
    if (x.limit?.[1] === "once") (r.ever ??= {})[String(i)] = times(r, i) + 1;
    else if (x.limit) (r.weekly ??= {})[String(i)] = times(r, i) + 1;
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ r: 1, bn: [bn] }, `${C}_exchange`);
  });
  world.xt(`${H}.${C}_buyToken`, async (ctx) => {
    const o = await deps.load(ctx);
    const num = Math.max(0, Math.min(9999, Number(ctx.params.num) | 0));
    const price = num * KT.tokenPrice;
    if (num <= 0 || (o.xingbi ?? 0) < price) return ctx.reply({ r: 0, res: 0 }, `${C}_buyToken`);
    o.xingbi = (o.xingbi ?? 0) - price;
    const msgs = [give(o, ITEM, KT.power, num)];
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    send(ctx, msgs);
    ctx.reply({ r: 1 }, `${C}_buyToken`);
  });
}
