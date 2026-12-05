// 勇士之塔 (试炼平台) and 英雄之塔 (挑战平台), August 2013, for the 2013 server. HolidayExtension, tp 0 勇士之塔, 1 英雄之塔:
//
// The rooms' panels (battletower/ext/braveryentrancepanel, heroentrancepanel: copies of 2016):
//   warriorT-1 {tp} -> {mf, cf, fg, ps}   the highest layer passed, the layer of the run (0: none), the 亚比 taken (魔剑守卫,
//                                         冰刃侠: "你已获得…"), and for 英雄之塔 whether 勇士之塔 is passed (ps)
//   warriorT-6 {tp} -> {}                 the 亚比 for the tower passed ("首次通过勇士之塔可得60级魔剑守卫与专属勇士勋章！",
//                                         "首次通过英雄之塔可得80级冰刃侠与专属英雄勋章！"; "每天挑战都能获得经验和晶币哦！")
// The towers' service (battletower/battletowerservice, 10 October 2013; mmo.battletower.BattleTowerHandler):
//   warriorT-3 {tp, fr} -> {cf, gt, mf}   in at a layer of LAYER_INFO_LIST reached ("通关该层才可直接选择")
//   warriorT-2 {tp} -> {cf, gt, mf}       in at the layer after the highest passed (the panel's 下一层)
//   warriorT-4 {} -> {cf, gt}             the next layer, once this one is passed (its door, et1)
//   warriorT-5 {} -> {bn}                 a bonus layer's gift (mcGift), once the layer is passed
// The layer's 亚比 are fought from their holes (startFight 99, handler holiday.WarriorTower, index): a layer is passed
// when its condition of them are beaten (TowerDataWrapper.setFightWinModify), the last layer passing the tower.
//
// BattleTowerConfig gives each layer's 亚比 (TOWER_PET_DATA: a tower form of the species, 33xxxx and 34xxxx, at its level)
// and condition, and which layers have a gift. The server is lost. RECONSTRUCTED: the forms fought as their species at the
// layer's level; on 英雄之塔's layers whose words teach 天赋 or 学习力, those of its 亚比 (rising 天赋 along the layer's 亚比;
// 学习力 in the stat named), and its last 亚比 王者无敌; the gifts' 经验 (for the HELLO's 经验分配器) and 晶币, by the layer,
// once a day each. The 勇士勋章 and 英雄勋章 are not given: no 勋章 table found names them.

import type { Battle, Msg } from "./battle.ts";
import { addHandlerFight } from "./battle.ts";
import { statsOf, type PetOwner, type PetTables } from "./pets.ts";
import type { World, XtContext } from "./server.ts";
import { tallyTold } from "./tally.ts";

const EXT = "HolidayExtension";

/** TOWER_PET_DATA: id -> [tower form (variant * 10000 + species), level]. */
export const TOWER_PETS: Record<number, [number, number]> = {
  1: [330341, 10], 2: [331021, 20], 3: [330579, 30], 4: [330607, 30], 5: [330884, 30], 6: [330884, 40], 7: [330884, 50],
  8: [330027, 40], 9: [330027, 40], 10: [331024, 50], 11: [330712, 50], 12: [330912, 50], 13: [331060, 50], 14: [330258, 50],
  15: [331008, 50], 16: [330414, 50], 17: [330548, 50], 18: [330382, 50], 19: [331200, 60], 20: [341246, 60], 21: [340670, 60],
  22: [341006, 60], 23: [341165, 65], 24: [340183, 65], 25: [340084, 65], 26: [340051, 65], 27: [340051, 65], 28: [340051, 65],
  29: [341012, 65], 30: [341012, 65], 31: [341012, 65], 32: [340899, 65], 33: [340899, 65], 34: [340180, 70], 35: [340180, 70],
  36: [340162, 70], 37: [340162, 70], 38: [340577, 75], 39: [340577, 75], 40: [340577, 75], 41: [340530, 75], 42: [340530, 75],
  43: [340530, 75], 44: [340834, 75], 45: [340834, 75], 46: [340834, 75], 47: [340834, 75], 48: [340834, 75], 49: [341664, 75],
  50: [341664, 75], 51: [341664, 75], 52: [341664, 75], 53: [341664, 75], 54: [340192, 80], 55: [340192, 80], 56: [340192, 80],
  57: [340230, 80], 58: [340230, 80], 59: [340230, 80], 60: [340782, 90], 61: [340782, 90], 62: [340275, 90], 63: [340275, 90],
  64: [340656, 90], 65: [340656, 90], 66: [341403, 90], 67: [341403, 90], 68: [341442, 90], 69: [341442, 90], 70: [341440, 90],
  71: [341440, 90], 72: [341120, 100],
};

/** BATTLE_TOWER_LAYER_DATA[tp][layer]: [its 亚比 (TOWER_PETS ids, by hole), the wins that pass it, a gift]. */
export const TOWER_LAYERS: [number[], number, boolean][][] = [
  [[[1], 1, false], [[2], 1, false], [[3], 1, true], [[4], 1, false], [[5, 6, 7], 1, false], [[8, 9], 2, true], [[10, 11, 12], 1, false],
    [[13, 14, 15], 2, false], [[16, 17, 18], 3, true], [[19], 1, false]],
  [[[20, 21, 22], 1, false], [[23, 24, 25], 1, false], [[26, 27, 28], 2, false], [[29, 30, 31], 2, true], [[32, 33], 1, false],
    [[34, 35], 1, false], [[36, 37], 2, false], [[38, 39, 40], 1, true], [[41, 42, 43], 2, false], [[44, 45, 46, 47, 48], 3, false],
    [[49, 50, 51, 52, 53], 5, false], [[54, 55, 56], 1, true], [[57, 58, 59], 3, false], [[60, 61], 2, false], [[62, 63], 2, false],
    [[64, 65], 2, true], [[66, 67], 2, false], [[68, 69], 2, false], [[70, 71], 2, false], [[72], 1, true]],
];

export const BT = {
  /** The entrance panels' LAYER_INFO_LIST: the layers one may start at, once reached. */
  starts: [[1, 4, 8, 10], [1, 5, 9, 13, 17]],
  /** 魔剑守卫 and 冰刃侠 ("你已获得魔剑守卫", "你已获得冰刃侠"), Lv60 and Lv80 (the panels). */
  pets: [1200, 1120],
  petLevels: [60, 80],
  /** RECONSTRUCTED: a gift's 经验 and 晶币 a layer. */
  giftExp: [500, 1000],
  giftCoins: [50, 100],
  /** RECONSTRUCTED: 英雄之塔's layers teaching 天赋 (3–11: "天赋星级越高，能力越高" …) and 学习力 (12–19). */
  geniusLayers: [3, 4, 5, 6, 7, 8, 9, 10, 11],
  /** 12: "亚比总学习力最高可以到510"; 13: "单项学习力最高可以到255"; 14–19 the stat named (体力, 速度, 防御, 特防, 攻击, 特攻). */
  effortStat: { 14: 0, 15: 5, 16: 2, 17: 4, 18: 1, 19: 3 } as Record<number, number>,
};

/** 天赋 of each frame (GeniusHelper: 2 一无是处 … 6 王者无敌), as blackwing.ts sets them. */
const GENIUS: Record<number, number[]> = {
  2: [15, 15, 15, 15, 15, 15],
  3: [25, 25, 25, 25, 25, 25],
  4: [35, 35, 35, 35, 35, 35],
  5: [51, 51, 51, 51, 51, 35],
  6: [62, 62, 62, 62, 62, 62],
};

export const maxLayer = (tp: number): number => TOWER_LAYERS[tp].length;

/** The tower form's 天赋 and 学习力 (null: as the species comes), by tower, layer and hole. */
export function towerBuild(tp: number, layer: number, index: number): { iv?: number[]; ev?: number[] } {
  if (tp !== 1) return {};
  const n = TOWER_LAYERS[1][layer - 1][0].length;
  if (layer === maxLayer(1)) return { iv: GENIUS[6] };
  if (BT.geniusLayers.includes(layer)) return { iv: GENIUS[n === 1 ? 6 : Math.round(2 + (4 * index) / (n - 1))] };
  if (layer === 12) return { ev: [85, 85, 85, 85, 85, 85] };
  if (layer === 13) {
    const ev = [0, 0, 0, 0, 0, 0];
    ev[[1, 3, 5][index] ?? 1] = 255;
    return { ev };
  }
  const s = BT.effortStat[layer];
  if (s === undefined) return {};
  const ev = [0, 0, 0, 0, 0, 0];
  ev[s] = 255;
  return { ev };
}

export interface TowerRun {
  tp: number;
  layer: number;
  /** The holes beaten on this layer. */
  beaten: number[];
}

export interface BattleTowerRec {
  /** The highest layer passed, by tower. */
  top?: number[];
  /** The 亚比 taken, by tower. */
  got?: boolean[];
  run?: TowerRun;
  /** "tp:layer" -> the day its gift was taken. */
  gifts?: Record<string, string>;
}

export interface BattleTowerOwner extends PetOwner {
  score?: number;
  robot?: { exp: number };
  helloExp?: number;
  battleTower?: BattleTowerRec;
}

export interface BattleTowerDeps {
  load(ctx: XtContext): Promise<BattleTowerOwner>;
  save(o: PetOwner): Promise<void>;
  today(): string;
  tables(): Promise<PetTables>;
  givePet(o: BattleTowerOwner, race: number, level: number): Promise<Msg[]>;
}

export function installBattleTower(world: World, deps: BattleTowerDeps): void {
  const rec = (o: BattleTowerOwner): BattleTowerRec => {
    const r = (o.battleTower ??= {});
    r.top ??= [0, 0];
    r.got ??= [false, false];
    r.gifts ??= {};
    return r;
  };
  const tpOf = (ctx: XtContext): number => (Number(ctx.params.tp) === 1 ? 1 : 0);
  const passed = (r: BattleTowerRec, tp: number): boolean => (r.top![tp] ?? 0) >= maxLayer(tp);
  const giftTaken = (r: BattleTowerRec, tp: number, layer: number): boolean => r.gifts![`${tp}:${layer}`] === deps.today();
  const layerOf = (tp: number, layer: number) => TOWER_LAYERS[tp][layer - 1];
  const isPassed = (run: TowerRun): boolean => run.beaten.length >= layerOf(run.tp, run.layer)[1];

  const enter = async (ctx: XtContext, cmd: string, tp: number, layer: number) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    r.run = { tp, layer, beaten: [] };
    await deps.save(o);
    ctx.reply({ cf: layer, gt: giftTaken(r, tp, layer), mf: r.top![tp] }, cmd);
  };

  world.xt(`${EXT}.warriorT-1`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const tp = tpOf(ctx);
    ctx.reply({ mf: r.top![tp], cf: r.run?.tp === tp ? r.run.layer : 0, fg: r.got![tp], ps: passed(r, 0) }, "warriorT-1");
  });

  // In at a layer of the list reached (the highest passed, or the first): any other starts at the first.
  world.xt(`${EXT}.warriorT-3`, async (ctx) => {
    const o = await deps.load(ctx);
    const tp = tpOf(ctx);
    const reached = Math.max(1, rec(o).top![tp]);
    const fr = Number(ctx.params.fr) | 0;
    await enter(ctx, "warriorT-3", tp, BT.starts[tp].includes(fr) && fr <= reached ? fr : 1);
  });

  world.xt(`${EXT}.warriorT-2`, async (ctx) => {
    const o = await deps.load(ctx);
    const tp = tpOf(ctx);
    await enter(ctx, "warriorT-2", tp, Math.min(maxLayer(tp), rec(o).top![tp] + 1));
  });

  world.xt(`${EXT}.warriorT-4`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const run = r.run;
    if (!run || !isPassed(run) || run.layer >= maxLayer(run.tp)) return;
    run.layer += 1;
    run.beaten = [];
    await deps.save(o);
    ctx.reply({ cf: run.layer, gt: giftTaken(r, run.tp, run.layer), mf: r.top![run.tp] }, "warriorT-4");
  });

  world.xt(`${EXT}.warriorT-5`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const run = r.run;
    if (!run || !isPassed(run) || !layerOf(run.tp, run.layer)[2] || giftTaken(r, run.tp, run.layer)) return ctx.reply({ bn: [] }, "warriorT-5");
    r.gifts![`${run.tp}:${run.layer}`] = deps.today();
    const exp = BT.giftExp[run.tp] * run.layer;
    const coins = BT.giftCoins[run.tp] * run.layer;
    o.score = (o.score ?? 0) + coins;
    if (o.robot) o.robot.exp += exp;
    else o.helloExp = (o.helloExp ?? 0) + exp;
    await deps.save(o);
    ctx.reply({ bn: [{ type: 101, id: 0, num: exp }, { type: 100, id: 0, num: coins }] }, "warriorT-5");
    ctx.reply({ score: o.score }, "onScoreUpdated");
  });

  world.xt(`${EXT}.warriorT-6`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const tp = tpOf(ctx);
    if (!passed(r, tp) || r.got![tp]) return ctx.reply({}, "warriorT-6");
    r.got![tp] = true;
    const msgs = await deps.givePet(o, BT.pets[tp], BT.petLevels[tp]);
    await deps.save(o);
    for (const [c, b] of msgs) ctx.reply(b, c);
    ctx.reply({}, "warriorT-6");
  });

  addHandlerFight(world, "holiday.WarriorTower", async (ctx, owner, t) => {
    const o = owner as BattleTowerOwner;
    const run = rec(o).run;
    if (!run) return "你不在勇士之塔或英雄之塔中哦！";
    const [ids] = layerOf(run.tp, run.layer);
    const index = Number(ctx.params.index) | 0;
    const id = ids[index];
    if (id === undefined || run.beaten.includes(index)) return "这只亚比已经被打败了哦！";
    if (isPassed(run)) return "这一层已经通过了，进入下一层吧！";
    const [form, level] = TOWER_PETS[id];
    const build = towerBuild(run.tp, run.layer, index);
    const at = { tp: run.tp, layer: run.layer };
    return {
      race: form % 10000,
      level,
      asked: form % 10000,
      adjust: (b: Battle) => {
        if (!build.iv && !build.ev) return;
        const p = b.wild.pet;
        if (build.iv) p.iv = build.iv.slice();
        if (build.ev) p.ev = build.ev.slice();
        b.wild.stats = statsOf(p, t);
        p.hp = b.wild.stats[0];
      },
      onWin: (x) => {
        const r = rec(x as BattleTowerOwner);
        const now = r.run;
        if (!now || now.tp !== at.tp || now.layer !== at.layer || now.beaten.includes(index)) return [];
        now.beaten.push(index);
        if (!isPassed(now)) return [];
        r.top![now.tp] = Math.max(r.top![now.tp], now.layer);
        // Counted (莫奈的强者之路's 勇士之塔 第5层: hongming.ts).
        return tallyTold(world, x, `btower:${now.tp}:${now.layer}`);
      },
    };
  });
}
