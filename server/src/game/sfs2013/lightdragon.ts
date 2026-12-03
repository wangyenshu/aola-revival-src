// 光龙之子——圣·天伊 (January 2014, 六龙 of 新英雄王大赛; its panels the copy of December 2014,
// activityres/activity140109/lightdragonsunyile) for the 2013 server, HolidayExtension:
//   its entrance: 购买 伊乐亚比蛋 (1884) for 80 星币, once; 获得伊乐 (伊乐's own activity, yile.ts); 开始挑战;
//   three challenges in turn, each won or bought for 星币 (100, 120, 180):
//   圣·天伊: "圣·天伊会与你一起呼唤伙伴进入战斗！不同的小伙伴拥有不同的技能和威力！" — 召唤小伙伴 calls a partner for each
//        side (five minutes' rest after it, or 1 星币 a minute; 指定召唤 chooses the player's, 炎王, 帝卡, 斗罗明王 or
//        冰罗皇 for 20 星币, their 龙态 for 35), then a team's battle, the player and his partner against 圣·天伊 and its;
//   圣·天伊分身: "圣·天伊会释放2个幻象迷惑你，尽快找出本体并战胜它吧！20回合后圣·天伊的本体会释放秒杀技能！";
//   圣·天伊光龙态: "会使用炎王、帝卡、斗罗明王和冰罗皇的绝技！战胜即可获得伊乐进化石！", five tries a day.
// 伊乐进化石 (1039): "可以使伊乐进化成圣•天伊。进化后的亚比学习力清零，等级为1级。" (petitems.ts).
//   rayDragonS-0 {} -> {buy}   the egg bought
//   rayDragonS-1 {} -> {br}   伊乐亚比蛋 for 80 星币: 1, 101 星币不足
//   rayDragonS-2 {} -> {phase}   the challenges passed (0–3)
//   rayDragonS-3 {} -> {bn, en, lt, phase}   the partners called (the player's, 圣·天伊's: 0 none), the rest (seconds)
//   rayDragonS-4 {} -> {br, n}   the rest for n 星币 (a minute each)
//   rayDragonS-5 {} -> {en, bn}   召唤小伙伴: a partner for each side, at random; the rest begins
//   rayDragonS-6 {id} -> {br}   指定召唤 (id 5–12) the player's partner
//   rayDragonS-7 {} -> {br}   the challenge in turn passed for 星币
//   rayDragonS-8 {} -> {phase, cnt}   光龙态's tries today
//   startFight(99, {handler: "hld.rayDragon1" (with myAiNameArr), "hld.rayDragon2", "hld.rayDragon3"})
// The partners are the panel's (variant * 10000 + species: 炎·阳, 卡皮特, 明王, 多多罗; 炎王, 帝卡, 斗罗明王, 冰罗皇; their
// 龙态, as the second forms). The 2013 server is lost. RECONSTRUCTED: the levels (圣·天伊 100, its 本体 100 and 幻象 80,
// 光龙态 120; the partners 60, 80 and 100 by their variant), the partners called at random from all twelve, the 幻象
// and the 本体 coming out one after another in a random order (the 本体's fall wins), the 光龙态's 绝技 (the four 龙's
// strongest skills).

import { addHandlerFight, addTeamFight, type Battle, type Fighter, type Msg } from "./battle.ts";
import { nameOf, skillOf, type PetOwner, type PetTables } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";
import type { TeamSpec } from "./teambattle.ts";

const H = "HolidayExtension";
const C = "rayDragonS";

/** The partners by the panel's index (1–12): variant * 10000 + species. */
export const LD_HELPERS = [0, 31753, 21776, 31824, 31872, 41754, 41777, 41825, 41873, 51754, 51777, 51825, 51873];
export const LIGHTDRAGON = {
  tianyi: 1896,
  egg: 1884,
  eggPrice: 80,
  stone: 1039,
  levels: { first: 100, real: 100, shadow: 80, dragon: 120 },
  helperLevel: { 2: 60, 3: 60, 4: 80, 5: 100 } as Record<number, number>,
  prices: [100, 120, 180],
  callPrices: [20, 35],
  rest: 5 * 60,
  tries: 5,
  rounds: 20,
  /** The four 龙 whose 绝技 the 光龙态 uses: 炎王, 帝卡, 斗罗明王, 冰罗皇. */
  dragons: [1754, 1777, 1825, 1873],
};

/** 伊乐进化石 (the January 2013 table lacks it; the client's row: LaterItems). */
export const LIGHTDRAGON_ITEM_ROWS: Record<string, [number, number, number, number, number, string]> = {
  "1039": [0, 0, 0, 9999, 0, "伊乐进化石"],
};

export interface LightDragonRec {
  buy?: boolean;
  phase?: number;
  bn?: number;
  en?: number;
  restUntil?: number;
  day?: string;
  cnt?: number;
}
export interface LightDragonOwner extends PetOwner {
  items?: Record<string, Record<string, number>>;
  xingbi?: number;
  lightdragon?: LightDragonRec;
}
export interface LightDragonDeps {
  load(ctx: XtContext): Promise<LightDragonOwner>;
  save(o: PetOwner): Promise<void>;
  today(): string;
  now(): number;
  rng(): number;
}

const rec = (o: LightDragonOwner) => (o.lightdragon ??= {});
const helper = (i: number) => {
  const id = LD_HELPERS[i];
  return { race: id % 10000, level: LIGHTDRAGON.helperLevel[Math.floor(id / 10000)] ?? 60 };
};

/** The challenge in turn passed: the third brings 伊乐进化石. */
function passed(o: LightDragonOwner): Msg[] {
  const r = rec(o);
  r.phase = Math.min(3, (r.phase ?? 0) + 1);
  if (r.phase < 3) return [];
  const b = ((o.items ??= {})["2"] ??= {});
  b[String(LIGHTDRAGON.stone)] = Math.min(9999, (b[String(LIGHTDRAGON.stone)] ?? 0) + 1);
  return [["onAmountUpdated", { amount: `2_${LIGHTDRAGON.stone}_0_1` }]];
}

/** The 光龙态's skills: the four 龙's strongest. */
export function dragonSkills(t: PetTables): number[] {
  return LIGHTDRAGON.dragons.map((race) => {
    const sp = t.pm.species[String(race)];
    const ids = (sp?.learn ?? []).map(([, id]) => id).filter((id) => t.pm.skills[String(id)]);
    return ids.sort((a, b) => (t.pm.skills[String(b)]?.p ?? 0) - (t.pm.skills[String(a)]?.p ?? 0))[0];
  }).filter((id): id is number => id !== undefined);
}

export function installLightDragon(world: World, deps: LightDragonDeps): void {
  const restLeft = (r: LightDragonRec) => Math.max(0, Math.ceil(((r.restUntil ?? 0) - deps.now()) / 1000));
  const cntToday = (r: LightDragonRec) => (r.day === deps.today() ? (r.cnt ?? 0) : 0);
  const pay = (ctx: XtContext, o: LightDragonOwner, price: number) => {
    if ((o.xingbi ?? 0) < price) return false;
    o.xingbi = (o.xingbi ?? 0) - price;
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    return true;
  };
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [c, b] of msgs) ctx.reply(b, c);
  };

  world.xt(`${H}.${C}-0`, async (ctx) => {
    ctx.reply({ buy: !!rec(await deps.load(ctx)).buy }, `${C}-0`);
  });
  world.xt(`${H}.${C}-1`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if (r.buy) return ctx.reply({ br: 0 }, `${C}-1`);
    if (!pay(ctx, o, LIGHTDRAGON.eggPrice)) return ctx.reply({ br: 101 }, `${C}-1`);
    r.buy = true;
    const msgs = eggNow(o, LIGHTDRAGON.egg);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ br: 1 }, `${C}-1`);
  });
  world.xt(`${H}.${C}-2`, async (ctx) => {
    ctx.reply({ phase: rec(await deps.load(ctx)).phase ?? 0 }, `${C}-2`);
  });
  world.xt(`${H}.${C}-3`, async (ctx) => {
    const r = rec(await deps.load(ctx));
    ctx.reply({ bn: r.bn ?? 0, en: r.en ?? 0, lt: restLeft(r), phase: r.phase ?? 0 }, `${C}-3`);
  });
  world.xt(`${H}.${C}-4`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const n = Math.ceil(restLeft(r) / 60);
    if (n <= 0) return ctx.reply({ br: 0, n: 0 }, `${C}-4`);
    if (!pay(ctx, o, n)) return ctx.reply({ br: 101, n: 0 }, `${C}-4`);
    r.restUntil = 0;
    await deps.save(o);
    ctx.reply({ br: 1, n }, `${C}-4`);
  });
  world.xt(`${H}.${C}-5`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if (restLeft(r) === 0) {
      const pick = () => 1 + Math.floor(deps.rng() * (LD_HELPERS.length - 1));
      r.bn = pick();
      r.en = pick();
      r.restUntil = deps.now() + LIGHTDRAGON.rest * 1000;
      await deps.save(o);
    }
    ctx.reply({ en: r.en ?? 0, bn: r.bn ?? 0 }, `${C}-5`);
  });
  world.xt(`${H}.${C}-6`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const id = Number(ctx.params.id) | 0;
    if (id < 5 || id > 12 || !r.en) return ctx.reply({ br: 0 }, `${C}-6`);
    if (!pay(ctx, o, LIGHTDRAGON.callPrices[id > 8 ? 1 : 0])) return ctx.reply({ br: 101 }, `${C}-6`);
    r.bn = id;
    await deps.save(o);
    ctx.reply({ br: 1 }, `${C}-6`);
  });
  world.xt(`${H}.${C}-7`, async (ctx) => {
    const o = await deps.load(ctx);
    const i = rec(o).phase ?? 0;
    if (i > 2) return ctx.reply({ br: 0 }, `${C}-7`);
    if (!pay(ctx, o, LIGHTDRAGON.prices[i])) return ctx.reply({ br: 101 }, `${C}-7`);
    const msgs = passed(o);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ br: 1 }, `${C}-7`);
  });
  world.xt(`${H}.${C}-8`, async (ctx) => {
    const r = rec(await deps.load(ctx));
    ctx.reply({ phase: r.phase ?? 0, cnt: cntToday(r) }, `${C}-8`);
  });

  // 圣·天伊 and its partner against the player and his.
  addTeamFight(world, "handler:hld.rayDragon1", (_ctx, owner): TeamSpec | string | null => {
    const r = rec(owner as LightDragonOwner);
    if ((r.phase ?? 0) !== 0) return "你已经战胜了圣·天伊哦！";
    if (!r.en || !r.bn) return "先召唤小伙伴吧！";
    const mine = helper(r.bn);
    const theirs = helper(r.en);
    return {
      foes: [{ race: LIGHTDRAGON.tianyi, level: LIGHTDRAGON.levels.first }, theirs],
      asked: LIGHTDRAGON.tianyi,
      partners: (t) => [{ name: nameOf(t, mine.race), pets: [mine] }],
      onWin: (w) => ((rec(w as LightDragonOwner).phase ?? 0) === 0 ? passed(w as LightDragonOwner) : []),
    };
  });
  // 圣·天伊分身: two 幻象 and the 本体, one after another; the 本体's fall wins; 20 rounds, then 秒杀.
  addHandlerFight(world, "hld.rayDragon2", async (_ctx, owner) => {
    const r = rec(owner as LightDragonOwner);
    if ((r.phase ?? 0) < 1) return "先战胜圣·天伊吧！";
    if ((r.phase ?? 0) > 1) return "你已经战胜了圣·天伊分身哦！";
    const { real, shadow } = LIGHTDRAGON.levels;
    const order = [shadow, shadow, real];
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(deps.rng() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    return {
      race: LIGHTDRAGON.tianyi,
      level: order[0],
      team: order.slice(1).map((level) => ({ race: LIGHTDRAGON.tianyi, level })),
      deadline: LIGHTDRAGON.rounds,
      adjust: (b: Battle) => {
        b.foeEnter = (f: Fighter, bb: Battle) => {
          if (f.pet.level !== real) return ["这是圣·天伊的幻象！"];
          bb.foes = [];
          return ["找到了圣·天伊的本体！"];
        };
      },
      onWin: (w: PetOwner) => ((rec(w as LightDragonOwner).phase ?? 0) === 1 ? passed(w as LightDragonOwner) : []),
    };
  });
  // 圣·天伊光龙态: the four 龙's 绝技; five tries a day.
  addHandlerFight(world, "hld.rayDragon3", async (_ctx, owner, t) => {
    const o = owner as LightDragonOwner;
    const r = rec(o);
    if ((r.phase ?? 0) < 2) return "先战胜圣·天伊分身吧！";
    if ((r.phase ?? 0) > 2) return "你已经战胜了圣·天伊光龙态哦！";
    if (cntToday(r) >= LIGHTDRAGON.tries) return "当天的挑战次数已经用完了！";
    r.cnt = cntToday(r) + 1;
    r.day = deps.today();
    await deps.save(o);
    const skills = dragonSkills(t);
    return {
      race: LIGHTDRAGON.tianyi,
      level: LIGHTDRAGON.levels.dragon,
      adjust: (b: Battle) => {
        if (skills.length) b.wild.pet.skills = skills.map((id) => skillOf(t, id));
      },
      onWin: (w: PetOwner) => ((rec(w as LightDragonOwner).phase ?? 0) === 2 ? passed(w as LightDragonOwner) : []),
    };
  });
}
