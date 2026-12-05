// 勇者之路 —— 战斗的荣耀 (试炼平台, March 2014; activityres/activity140313/wayofwarrior) for the 2013 server: its first
// chapter, "首次战胜世界各地领主，即可获得丰厚宝藏和领主亚比蛋。击败领主可收集勇者之匙，开启勇者神殿，挑战最终BOSS。"
// Seven 领主 (WayOfWarriorConfig.challengePetInfoArr), each in its room (scene/wayofwarrior/wayofwarrior0–6: 雪漫大陆,
// 幻水之域, 熔岩之穴, 绿野荒原, 绝险之壁, 铁血之城, 勇者神殿), where sceneres/res0_<i> puts the 领主 (btnBoss), its 宝藏
// (mcBox) and the way back to the map of the chapter (btnWarrior). HolidayExtension:
//   heroRoad0314-0 {ci} -> {keyc, fBoss, cgn, nfl, cgh, hfl}   the chapter: 勇者之匙 (the first six 领主 beaten), the 勇者神殿's
//                                                              领主 beaten, 勇者宝箱 (普通: may take, taken; 英雄 the same)
//   heroRoad0314-1 {ci} -> {cch}                  英雄模式 open ("英雄模式即将开放，敬请期待！": never)
//   heroRoad0314-2 {ci, id} -> {cgn, nfl, cgh, hfl}   a 领主's 超豪华宝藏 (普通: beaten, taken; 英雄)
//   heroRoad0314-3 {ci, id, type} -> {br}         a 推荐BOSS克星 bought for 星币 (WayOfWarriorConfig.recommandPetInfoArr)
//   heroRoad0314-4 {ci, id, type} -> {bn}         the 领主's 超豪华宝藏 ("首次战胜普通模式 <领主> 即可领取以上宝藏")
//   heroRoad0314-5 {ci, type} -> {bn}             勇者宝箱 ("首次战胜普通模式暗影夜蝠，通关勇者神殿，就能领取勇者宝箱咯！")
//   heroRoad0314-egg -> {bn}                      the 领主亚比蛋 of a first win, told in the battle
// The battles: startFight 99 {handler: "hld.roadofhero", ci, id, t (0 普通, 1 英雄)}.
//
// Its second chapter (2015: 居里公主 … 沃特, the 超系) is of another era: not here. The 2014 server is lost. Kept from the
// client: the 领主 and their order, the 推荐等级 of their panels (普通 20, 30 … 80), the 宝藏 of BoxRes0's frames and of
// 勇者宝箱 (the main panel's mcBox), the 推荐BOSS克星 and their prices. RECONSTRUCTED: each 领主 alone at its 推荐等级; the
// 领主亚比蛋 the egg of its line's first form (伊莎女王亚比蛋 of 小伊莎, as the egg table names it); 经验 to the 经验分配器.
// Not there: the 宝藏's 特性 (坚韧, 不屈, 战狂, 怒吼, 斗志, 破釜沉舟: the revival has no 特性卡).

import { addHandlerFight, type Msg } from "./battle.ts";
import type { PetOwner, PetRecord } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";
const C = "heroRoad0314";
const ITEM = "2";
const CARD = "8";

export interface WarriorLord {
  name: string;
  race: number;
  /** The panel's 普通 推荐等级. */
  level: number;
  /** The 领主亚比蛋 (the egg of its line's first form). */
  egg: number;
  /** 超豪华宝藏: 经验, 晶币, then items [id, n]. */
  exp: number;
  coins: number;
  items: [number, number][];
}

/** 摇摇果实, 攻击果实, 特攻果实, 天赋重组胶囊. */
const SHAKE = 419;
const ATK = 525;
const SATK = 527;
const CAPSULE = 506;

export const WOW = {
  /** The first chapter's 领主, by their place on the map (id). */
  lords: [
    { name: "伊莎女王", race: 39, level: 20, egg: 37, exp: 1000, coins: 1000, items: [[SHAKE, 1], [SATK, 5], [CAPSULE, 2]] },
    { name: "白京京", race: 712, level: 30, egg: 336, exp: 2000, coins: 2000, items: [[SHAKE, 2], [ATK, 6], [CAPSULE, 3]] },
    { name: "火云牛斗士", race: 414, level: 40, egg: 412, exp: 4000, coins: 3000, items: [[SHAKE, 4], [SATK, 7], [CAPSULE, 4]] },
    { name: "金甲战士", race: 1636, level: 50, egg: 1635, exp: 6000, coins: 4000, items: [[SHAKE, 6], [SATK, 8], [CAPSULE, 5]] },
    { name: "尖钻虎王", race: 487, level: 60, egg: 485, exp: 8000, coins: 5000, items: [[SHAKE, 8], [ATK, 9], [CAPSULE, 6]] },
    { name: "战武巨神", race: 1084, level: 70, egg: 1083, exp: 10000, coins: 6000, items: [[SHAKE, 9], [ATK, 10], [CAPSULE, 7]] },
    { name: "暗影夜蝠", race: 668, level: 80, egg: 666, exp: 12000, coins: 7000, items: [[SHAKE, 12], [SATK, 12], [CAPSULE, 8]] },
  ] as WarriorLord[],
  /** The 勇者之匙 open the 勇者神殿 (the last 领主). */
  keys: 6,
  /** 推荐BOSS克星 by 领主: [species, level, 星币] (WayOfWarriorConfig.recommandPetInfoArr's first chapter). */
  pets: [
    [[47, 25, 25], [77, 25, 25]],
    [[146, 35, 35], [158, 35, 35]],
    [[712, 45, 45], [445, 45, 45]],
    [[39, 55, 55], [54, 55, 55]],
    [[18, 65, 65], [1636, 65, 65]],
    [[171, 75, 75], [673, 75, 75]],
    [[621, 85, 85], [303, 85, 85]],
  ] as [number, number, number][][],
  /** 勇者宝箱: 288 流星碎片, 珍奇之龙吟宝刀, 珍奇之速度护靴, 珍奇之铁壁护盾, 珍奇之体力护符. */
  chest: { items: [[162, 288]] as [number, number][], cards: [33, 24, 29, 16] },
};

export interface WayOfWarriorRec {
  /** The 领主 beaten (普通), by id. */
  beaten?: number[];
  /** Their 超豪华宝藏 taken. */
  boxes?: number[];
  /** 勇者宝箱 taken. */
  chest?: boolean;
}

export interface WayOfWarriorOwner extends PetOwner {
  items?: Record<string, Record<string, number>>;
  xingbi?: number;
  score?: number;
  robot?: { exp: number };
  helloExp?: number;
  wayOfWarrior?: WayOfWarriorRec;
}

export interface WayOfWarriorDeps {
  load(ctx: XtContext): Promise<WayOfWarriorOwner>;
  save(o: PetOwner): Promise<void>;
  /** A 亚比 given (the bag, else the 仓库): its replies (game.ts givePetTo). */
  givePet?(o: PetOwner, race: number, level: number, adjust?: (p: PetRecord) => void): Promise<Msg[]>;
}

type Bonus = { type: number; id: number; num: number };

/** The 勇者之匙 (the first six 领主 beaten) and whether the 勇者神殿's is. */
export function wowKeys(r: WayOfWarriorRec): { keyc: number; fBoss: boolean } {
  const b = r.beaten ?? [];
  return { keyc: b.filter((i) => i < WOW.keys).length, fBoss: b.includes(WOW.keys) };
}

export function installWayOfWarrior(world: World, deps: WayOfWarriorDeps): void {
  const rec = (o: WayOfWarriorOwner): WayOfWarriorRec => (o.wayOfWarrior ??= {});
  const reply = (ctx: XtContext, k: string, body: Record<string, unknown>) => ctx.reply(body, `${C}-${k}`);
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [c, b] of msgs) ctx.reply(b, c);
  };
  /** Only the first chapter here (ci 0). */
  const chapter = (ctx: XtContext) => (Number(ctx.params.ci) | 0) === 0;
  const lordOf = (ctx: XtContext) => {
    const id = Number(ctx.params.id);
    return Number.isInteger(id) && id >= 0 && id < WOW.lords.length ? id : -1;
  };
  /** May the 领主 be fought: the one before beaten (the 勇者神殿's: all six 勇者之匙). */
  const open = (r: WayOfWarriorRec, id: number) => {
    const { keyc } = wowKeys(r);
    return id <= keyc;
  };
  const give = (o: WayOfWarriorOwner, type: string, id: number, n: number): Msg => {
    const b = ((o.items ??= {})[type] ??= {});
    b[String(id)] = (b[String(id)] ?? 0) + n;
    return ["onAmountUpdated", { amount: `${type}_${id}_0_${n}` }];
  };

  world.xt(`${H}.${C}-0`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const { keyc, fBoss } = chapter(ctx) ? wowKeys(r) : { keyc: 0, fBoss: false };
    reply(ctx, "0", { keyc, fBoss, cgn: chapter(ctx) && fBoss, nfl: chapter(ctx) && !!r.chest, cgh: false, hfl: false });
  });

  world.xt(`${H}.${C}-1`, async (ctx) => reply(ctx, "1", { cch: false }));

  world.xt(`${H}.${C}-2`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const id = lordOf(ctx);
    const ok = chapter(ctx) && id >= 0;
    reply(ctx, "2", { cgn: ok && (r.beaten ?? []).includes(id), nfl: ok && (r.boxes ?? []).includes(id), cgh: false, hfl: false });
  });

  world.xt(`${H}.${C}-3`, async (ctx) => {
    const o = await deps.load(ctx);
    const id = lordOf(ctx);
    const pet = chapter(ctx) && id >= 0 ? WOW.pets[id][Number(ctx.params.type) | 0] : undefined;
    // The panel asks only with 星币 enough; anything else refused (MaterialResultDialogHelper's code 0).
    if (!pet || !deps.givePet || (o.xingbi ?? 0) < pet[2]) return reply(ctx, "3", { br: 0 });
    const [race, level, price] = pet;
    o.xingbi = (o.xingbi ?? 0) - price;
    const msgs = await deps.givePet(o, race, level);
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    send(ctx, msgs);
    reply(ctx, "3", { br: 1 });
  });

  world.xt(`${H}.${C}-4`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const id = lordOf(ctx);
    if (!chapter(ctx) || id < 0 || (Number(ctx.params.type) | 0) !== 0 || !(r.beaten ?? []).includes(id) || (r.boxes ?? []).includes(id)) return reply(ctx, "4", { bn: [] });
    const lord = WOW.lords[id];
    (r.boxes ??= []).push(id);
    o.score = (o.score ?? 0) + lord.coins;
    if (o.robot) o.robot.exp += lord.exp;
    else o.helloExp = (o.helloExp ?? 0) + lord.exp;
    const msgs = lord.items.map(([item, n]) => give(o, ITEM, item, n));
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ score: o.score }, "onScoreUpdated");
    const bn: Bonus[] = [{ type: 101, id: 0, num: lord.exp }, { type: 100, id: 0, num: lord.coins }, ...lord.items.map(([item, n]) => ({ type: 2, id: item, num: n }))];
    reply(ctx, "4", { bn });
  });

  world.xt(`${H}.${C}-5`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if (!chapter(ctx) || (Number(ctx.params.type) | 0) !== 0 || !wowKeys(r).fBoss || r.chest) return reply(ctx, "5", { bn: [] });
    r.chest = true;
    const msgs = [...WOW.chest.items.map(([item, n]) => give(o, ITEM, item, n)), ...WOW.chest.cards.map((c) => give(o, CARD, c, 1))];
    await deps.save(o);
    send(ctx, msgs);
    const bn: Bonus[] = [...WOW.chest.items.map(([item, n]) => ({ type: 2, id: item, num: n })), ...WOW.chest.cards.map((c) => ({ type: 8, id: c, num: 1 }))];
    reply(ctx, "5", { bn });
  });

  // A 领主 (普通): its first win brings its 亚比蛋 and a 勇者之匙 (the 勇者神殿's, the chapter).
  addHandlerFight(world, "hld.roadofhero", async (ctx, owner) => {
    const r = rec(owner as WayOfWarriorOwner);
    const id = lordOf(ctx);
    if (!chapter(ctx) || id < 0) return "这个挑战现在还不能进行哦！";
    if ((Number(ctx.params.t) | 0) !== 0) return "英雄模式即将开放，敬请期待！";
    if (!open(r, id)) return "先战胜前一个领主才能开启哦！";
    const lord = WOW.lords[id];
    return {
      race: lord.race,
      level: lord.level,
      asked: lord.race,
      onWin: (w) => {
        const x = rec(w as WayOfWarriorOwner);
        if ((x.beaten ?? []).includes(id)) return [];
        (x.beaten ??= []).push(id);
        return [...eggNow(w as WayOfWarriorOwner, lord.egg), [`${C}-egg`, { bn: [{ type: 5, id: lord.egg, num: 1 }] }]];
      },
    };
  });
}
