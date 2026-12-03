// 影龙之子——帝卡降临！！ (October 2013, 六龙 of 新英雄王大赛; its panel the copy of June 2016,
// activityres/activity131017/kapitechallenge) for the 2013 server, HolidayExtension: "完成三态卡皮特的考验，就可以获得
// 卡皮特亚比蛋！！", three 考验 in turn, each passed by a win or for 星币 (60, 120, 160):
//   卡皮特: "20回合内累积伤害到达50000" (a 伤害挑战, IPetFight.hurtFight; "卡皮特在20回合后会秒杀对手");
//   双影帝卡: "打败帝卡的2个影子" ("打败帝卡的1个影子后，必须要在3回合内打败第2个");
//   帝卡影龙之身: "打败帝卡的影龙之身" ("每5回合使用1次绝杀技能BOSS绝杀"), eight tries a day ("你今天还能挑战：N/8次");
//   its win brings 卡皮特亚比蛋 (1776).
// The 战斗祝福 of October 2013 (three questions answered right for each: 暴击等级+2; 暴击等级+2 双攻+100; 暴击等级+6
// 双攻+100; two minutes' wait after a wrong answer; then 领取祝福) are on the panel's pad, which its copy of 2016 hides.
//   131018SD_panel {} -> {seal, bl, bn, cd, g}   the 考验 passed bit by bit (卡皮特 1, 双影 2, 影龙之身 4), the 祝福
//        opened (0–3) and taken (0–3), the wait (seconds), g (a second egg's flag the panel keeps: false)
//   131018SD_buy1, _buy2, _buy3 {} -> {r}   a 考验 passed for 星币 (in turn): 1, 101 星币不足
//   131018SD_lefttime {} -> {lt}   帝卡影龙之身's tries left today
//   131018SD_quiz {pass} -> {bl, cd}   three right answers (a 祝福 more) or a wrong one (the wait)
//   131018SD_buff {} -> {bn}   the 祝福 opened, taken
//   131018SD_log1 {damage}   the 伤害挑战's damage (the panel's log)
//   startFight(99, {handler: "131018SD_f1" | "131018SD_f2" | "131018SD_f3"})
// The 2013 server is lost. RECONSTRUCTED: the levels (卡皮特 100 with 50000 体力, the 影子 100, 影龙之身 120 as 帝卡),
// a try counted as its battle begins.

import { addHandlerFight, type Battle, type Fighter } from "./battle.ts";
import type { PetOwner } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";
const C = "131018SD";

export const KAPITE = {
  kapite: { race: 1776, level: 100, hp: 50000, rounds: 20 },
  shadows: { race: 1777, level: 100, within: 3 },
  dragon: { race: 1777, level: 120, killEvery: 5, tries: 8 },
  prices: [60, 120, 160],
  egg: 1776,
  wait: 120,
};

export interface KapiteRec {
  seal?: number;
  bl?: number;
  bn?: number;
  /** The end of the wait after a wrong answer (ms). */
  cdUntil?: number;
  day?: string;
  tries?: number;
}
export interface KapiteOwner extends PetOwner {
  items?: Record<string, Record<string, number>>;
  xingbi?: number;
  kapite?: KapiteRec;
}
export interface KapiteDeps {
  load(ctx: XtContext): Promise<KapiteOwner>;
  save(o: PetOwner): Promise<void>;
  today(): string;
  now(): number;
}

const rec = (o: KapiteOwner) => (o.kapite ??= {});
const passed = (r: KapiteRec, i: number) => ((r.seal ?? 0) >> i) & 1;

/** A 考验 passed: the third brings the egg. */
function pass(o: KapiteOwner, i: number) {
  const r = rec(o);
  if (passed(r, i)) return [];
  r.seal = (r.seal ?? 0) | (1 << i);
  return i === 2 ? eggNow(o, KAPITE.egg) : [];
}

/** The 祝福 taken, on the player's 亚比 (暴击等级+2; +2 and 双攻+100; +6 and 双攻+100). */
export function kapiteBless(bn: number, b: Battle): void {
  if (bn < 1) return;
  b.mine.stages.crit = Math.min(6, (b.mine.stages.crit ?? 0) + (bn >= 3 ? 6 : 2));
  if (bn >= 2) {
    b.mine.stats = b.mine.stats.slice();
    b.mine.stats[1] += 100;
    b.mine.stats[3] += 100;
  }
}

export function installKapite(world: World, deps: KapiteDeps): void {
  const triesLeft = (r: KapiteRec) => KAPITE.dragon.tries - (r.day === deps.today() ? (r.tries ?? 0) : 0);
  const cdLeft = (r: KapiteRec) => Math.max(0, Math.ceil(((r.cdUntil ?? 0) - deps.now()) / 1000));

  world.xt(`${H}.${C}_panel`, async (ctx) => {
    const r = rec(await deps.load(ctx));
    ctx.reply({ seal: r.seal ?? 0, bl: r.bl ?? 0, bn: r.bn ?? 0, cd: cdLeft(r), g: false }, `${C}_panel`);
  });
  KAPITE.prices.forEach((price, i) => {
    const cmd = `${C}_buy${i + 1}`;
    world.xt(`${H}.${cmd}`, async (ctx) => {
      const o = await deps.load(ctx);
      const r = rec(o);
      if (passed(r, i) || (i > 0 && !passed(r, i - 1))) return ctx.reply({ r: 0 }, cmd);
      if ((o.xingbi ?? 0) < price) return ctx.reply({ r: 101 }, cmd);
      o.xingbi = (o.xingbi ?? 0) - price;
      ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
      const msgs = pass(o, i);
      await deps.save(o);
      for (const [c, b] of msgs) ctx.reply(b, c);
      ctx.reply({ r: 1 }, cmd);
    });
  });
  world.xt(`${H}.${C}_lefttime`, async (ctx) => {
    ctx.reply({ lt: Math.max(0, triesLeft(rec(await deps.load(ctx)))) }, `${C}_lefttime`);
  });
  world.xt(`${H}.${C}_quiz`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const ok = ctx.params.pass === true || ctx.params.pass === "true" || ctx.params.pass === 1;
    if (!r.bn && cdLeft(r) === 0) {
      if (ok) r.bl = Math.min(3, (r.bl ?? 0) + 1);
      else r.cdUntil = deps.now() + KAPITE.wait * 1000;
      await deps.save(o);
    }
    ctx.reply({ bl: r.bl ?? 0, cd: cdLeft(r) }, `${C}_quiz`);
  });
  world.xt(`${H}.${C}_buff`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if (!r.bn && (r.bl ?? 0) > 0) {
      r.bn = r.bl;
      await deps.save(o);
    }
    ctx.reply({ bn: r.bn ?? 0 }, `${C}_buff`);
  });
  world.xt(`${H}.${C}_log1`, async () => {});
  world.xt(`${H}.${C}_getexpet`, async (ctx) => ctx.reply({ r: 0 }, `${C}_getexpet`));

  addHandlerFight(world, `${C}_f1`, async (_ctx, owner) => {
    const r = rec(owner as KapiteOwner);
    if (passed(r, 0)) return "你已经通过了卡皮特的考验哦！";
    const bn = r.bn ?? 0;
    const k = KAPITE.kapite;
    return {
      race: k.race,
      level: k.level,
      // 50000 体力 to take within 20 rounds; after them 卡皮特 秒杀s ("卡皮特在20回合后会秒杀对手").
      hurt: { rounds: 999, hp: k.hp },
      deadline: k.rounds,
      adjust: (b: Battle) => kapiteBless(bn, b),
      onWin: (w: PetOwner) => pass(w as KapiteOwner, 0),
    };
  });
  addHandlerFight(world, `${C}_f2`, async (_ctx, owner) => {
    const r = rec(owner as KapiteOwner);
    if (!passed(r, 0)) return "先通过卡皮特的考验吧！";
    if (passed(r, 1)) return "你已经打败了帝卡的2个影子哦！";
    const bn = r.bn ?? 0;
    const s = KAPITE.shadows;
    return {
      race: s.race,
      level: s.level,
      team: [{ race: s.race, level: s.level }],
      adjust: (b: Battle) => {
        kapiteBless(bn, b);
        // The second 影子 out: three rounds to beat it, or the player's 亚比 fall one by one.
        let n = 0;
        b.foeEnter = (_f: Fighter, bb: Battle) => {
          n++;
          if (n === 2) {
            bb.deadline = bb.turn + 1 + (s.within - 1);
            return [`必须要在${s.within}回合内打败帝卡的第2个影子！`];
          }
          return [];
        };
      },
      onWin: (w: PetOwner) => pass(w as KapiteOwner, 1),
    };
  });
  addHandlerFight(world, `${C}_f3`, async (_ctx, owner) => {
    const o = owner as KapiteOwner;
    const r = rec(o);
    if (!passed(r, 1)) return "先打败帝卡的2个影子吧！";
    if (passed(r, 2)) return "你已经通过了帝卡影龙之身的考验哦！";
    if (triesLeft(r) <= 0) return "今天的挑战次数已经用完了，明天再来吧！";
    if (r.day !== deps.today()) {
      r.day = deps.today();
      r.tries = 0;
    }
    r.tries = (r.tries ?? 0) + 1;
    await deps.save(o);
    const bn = r.bn ?? 0;
    const d = KAPITE.dragon;
    return {
      race: d.race,
      level: d.level,
      boss: { killEvery: d.killEvery },
      adjust: (b: Battle) => kapiteBless(bn, b),
      onWin: (w: PetOwner) => pass(w as KapiteOwner, 2),
    };
  });
}
