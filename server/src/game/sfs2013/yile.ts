// 奇特的亚比——伊乐's 六龙试炼 (December 2013: activityres/activity131226/yile, the copy of July 2014; 圣·天伊's panel
// opens it, lightdragon.ts: 获得伊乐) for the 2013 server: "完成其他5项试炼，开启终极试炼，获得我" (伊乐亚比蛋).
// HolidayExtension 131227DemonTrial_*:
//
//   _p {} -> {f}   the 试炼 passed (bits: 炎龙, 影龙, 冰龙, 翼龙, 巨龙, 光龙)
//   炎龙火种试炼 "伊乐！收集10个炎之火种帮我聚集能量": _p0 {} -> {fn, f} the 火种 and 带上伊乐; _f {f} 带上 or 放下伊乐
//        (each 试炼 is entered with 伊乐 taken along); _cf {un} -> {r, n, cd, bn} a 火种 from another player's 伊乐
//        ("带上伊乐，点击其他小奥拉身边的它，就可收集"; the later client's click on it is not in this world); _bp0 {} ->
//        {r, n, bn} the 火种 still needed for 2 星币 each
//   影龙智慧试炼 "回答出卡皮特的所有问题" (yile_game1: 小试牛刀, 大试身手, 独孤求败): _p1 {} -> {p} the stages done;
//        _a {r} one more done (the third passes it)
//   冰龙冰攻试炼 "拿到S级成绩，就可通过" (game/dragondiaryold, its own SeaIsland_1–5: start, win -> {type, bn}, loss ->
//        {bn}, a life for 5 星币 -> {res}, quit): _p2 {} -> {p, s, l} passed, the best grade (-1 none; 0 S … 3 C),
//        the tries left today ("剩余试炼次数 /10")
//   翼龙飞行试炼 "累积2014分就可通过" (its game, gameYileJump, is lost): _p3 {} -> {s, p}; _bp3 {} -> {r, bn} 星币通过 (12)
//   巨龙斗罗试炼 (yile_game4: S级, SS级, SSS级斗罗): _p4 {} -> {s} the levels won; _e4 {i} -> {r} a game begun; _s4 {r}
//        -> {r, s, bn} its end (the third win passes it)
//   光龙终极试炼 "收集光之力" (game/activitygame/flyingunicorn0102): _p5 {} -> {p} 光之力 of 30; _e5 {} -> {r} a game
//        begun (0 once done); _s5 {s} -> {p, a, bn} its score: "超过100分得1个，超过800分得2个，超过1800分得3个，超过5000分
//        得6个"; _bp5 {} -> {r, n, bn} the 光之力 still needed for 3 星币 each; 30, 伊乐亚比蛋
//
// Each 试炼 passed gives its 试炼通过奖励 once, as its panel shows it: 摇摇果 x8 and 随机学习力果 x10 (炎龙, 影龙), 摇摇果
// x5 and 天赋重组胶囊 x3 (翼龙), 天赋重组胶囊 x2, 随机学习力果 x10 and 摇摇果 x10 (巨龙), 伊乐亚比蛋 (光龙).
//
// The 2014 server is lost. RECONSTRUCTED: 冰龙's 奖励 (its panel's picture is unclear: as 炎龙's), its grade (S without a
// life bought, then A, B, C for one, two, more), its game's own 奖励 (none); a 随机学习力果 x10 is ten of one kind; the
// tries a day of 冰龙 (10), any of the others. 冰龙's game lost its foe (dragondiaryold/ddenemy0): the build makes it of
// the February 2014 copy's (dragondiary/ddenemy0, 冰罗皇).

import type { Msg } from "./battle.ts";
import type { PetOwner } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";
const C = "131227DemonTrial";
const DD = "SeaIsland";

const SHAKE = 419;
const CAPSULE = 506;
/** 学习力果实: 体力, 攻击, 防御, 特攻, 特防, 速度 (petitems.ts). */
const EV_FRUITS = [524, 525, 526, 527, 528, 529];

export const YILE = {
  egg: 1884,
  sparks: 10,
  sparkPrice: 2,
  quiz: 3,
  iceTries: 10,
  lifePrice: 5,
  wingPass: 12,
  wingNeed: 2014,
  duel: 3,
  light: 30,
  lightPrice: 3,
  /** 光之力 by score: over 100, 800, 1800, 5000. */
  lightBy: [
    [5000, 6],
    [1800, 3],
    [800, 2],
    [100, 1],
  ] as [number, number][],
  /** Each 试炼's 奖励: [item, num] (EV a random 学习力果实). */
  rewards: [
    [[SHAKE, 8], ["EV", 10]],
    [[SHAKE, 8], ["EV", 10]],
    [[SHAKE, 8], ["EV", 10]],
    [[SHAKE, 5], [CAPSULE, 3]],
    [[CAPSULE, 2], ["EV", 10], [SHAKE, 10]],
  ] as [number | "EV", number][][],
};

export interface YileRec {
  /** The 试炼 passed (bits) and their 奖励 given (bits). */
  done?: number;
  paid?: number;
  follow?: boolean;
  fn?: number;
  p1?: number;
  best2?: number;
  day?: string;
  used2?: number;
  /** The 冰龙 game going: lives bought. */
  lives?: number;
  s3?: number;
  p4?: number;
  p5?: number;
}
export interface YileOwner extends PetOwner {
  items?: Record<string, Record<string, number>>;
  xingbi?: number;
  yile?: YileRec;
}
export interface YileDeps {
  load(ctx: XtContext): Promise<YileOwner>;
  save(o: PetOwner): Promise<void>;
  today(): string;
  rng?: () => number;
}

export function installYile(world: World, deps: YileDeps): void {
  const rng = deps.rng ?? Math.random;
  const rec = (o: YileOwner): YileRec => {
    const r = (o.yile ??= {});
    if (r.day !== deps.today()) {
      r.day = deps.today();
      r.used2 = 0;
    }
    return r;
  };
  const pay = (o: YileOwner, n: number) => {
    if ((o.xingbi ?? 0) < n) return false;
    o.xingbi = (o.xingbi ?? 0) - n;
    return true;
  };
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [c, b] of msgs) ctx.reply(b, c);
  };
  /** A 试炼 passed: its 奖励, once (the messages and the bonus the panel shows). */
  const pass = (o: YileOwner, k: number): { msgs: Msg[]; bn: object[] } => {
    const r = rec(o);
    r.done = (r.done ?? 0) | (1 << k);
    if ((r.paid ?? 0) & (1 << k)) return { msgs: [], bn: [] };
    r.paid = (r.paid ?? 0) | (1 << k);
    if (k === 5) return { msgs: eggNow(o, YILE.egg), bn: [{ type: 5, id: YILE.egg, num: 1 }] };
    const msgs: Msg[] = [];
    const bn: object[] = [];
    const bag = ((o.items ??= {})["2"] ??= {});
    for (const [what, num] of YILE.rewards[k]) {
      const id = what === "EV" ? EV_FRUITS[Math.floor(rng() * EV_FRUITS.length)] : what;
      bag[String(id)] = (bag[String(id)] ?? 0) + num;
      msgs.push(["onAmountUpdated", { amount: `2_${id}_0_${num}` }]);
      bn.push({ type: 2, id, num });
    }
    return { msgs, bn };
  };
  const reply = async (ctx: XtContext, o: YileOwner, cmd: string, body: Record<string, unknown>, msgs: Msg[] = [], xingbi = false) => {
    await deps.save(o);
    if (xingbi) ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    send(ctx, msgs);
    ctx.reply(body, cmd);
  };
  const on = (cmd: string, f: (ctx: XtContext, o: YileOwner, r: YileRec) => Promise<void> | void) =>
    world.xt(`${H}.${cmd}`, async (ctx) => {
      const o = await deps.load(ctx);
      await f(ctx, o, rec(o));
    });

  on(`${C}_p`, (ctx, _o, r) => ctx.reply({ f: r.done ?? 0 }, `${C}_p`));

  // 炎龙火种试炼
  on(`${C}_p0`, (ctx, _o, r) => ctx.reply({ fn: r.fn ?? 0, f: !!r.follow }, `${C}_p0`));
  on(`${C}_f`, async (ctx, o, r) => {
    r.follow = ctx.params.f === true || ctx.params.f === "true" || ctx.params.f === 1;
    await reply(ctx, o, `${C}_f`, { r: 1, f: r.follow });
  });
  on(`${C}_cf`, (ctx, _o, r) => ctx.reply({ r: false, n: r.fn ?? 0, cd: 0, bn: [] }, `${C}_cf`));
  on(`${C}_bp0`, async (ctx, o, r) => {
    const need = YILE.sparks - (r.fn ?? 0);
    if (need <= 0) return ctx.reply({ r: 0, n: YILE.sparks, bn: [] }, `${C}_bp0`);
    if (!pay(o, need * YILE.sparkPrice)) return ctx.reply({ r: 101 }, `${C}_bp0`);
    r.fn = YILE.sparks;
    const g = pass(o, 0);
    await reply(ctx, o, `${C}_bp0`, { r: 1, n: YILE.sparks, bn: g.bn }, g.msgs, true);
  });

  // 影龙智慧试炼
  on(`${C}_p1`, (ctx, _o, r) => ctx.reply({ p: r.p1 ?? 0 }, `${C}_p1`));
  on(`${C}_a`, async (ctx, o, r) => {
    if ((r.p1 ?? 0) >= YILE.quiz) return ctx.reply({ r: 0, p: YILE.quiz }, `${C}_a`);
    r.p1 = (r.p1 ?? 0) + 1;
    if (r.p1 < YILE.quiz) return reply(ctx, o, `${C}_a`, { r: 1, p: r.p1 });
    const g = pass(o, 1);
    await reply(ctx, o, `${C}_a`, { r: 1, p: r.p1, bn: g.bn }, g.msgs);
  });

  // 冰龙冰攻试炼
  const iceLeft = (r: YileRec) => Math.max(0, YILE.iceTries - (r.used2 ?? 0));
  on(`${C}_p2`, (ctx, _o, r) => ctx.reply({ p: !!((r.done ?? 0) & 4), s: r.best2 ?? -1, l: iceLeft(r) }, `${C}_p2`));
  on(`${DD}_1`, async (ctx, o, r) => {
    if (iceLeft(r) <= 0) return ctx.reply({ res: 0 }, `${DD}_1`);
    r.used2 = (r.used2 ?? 0) + 1;
    r.lives = 0;
    await reply(ctx, o, `${DD}_1`, { res: 1 });
  });
  on(`${DD}_2`, async (ctx, o, r) => {
    const type = Math.min(3, r.lives ?? 0);
    r.lives = 0;
    r.best2 = r.best2 === undefined || r.best2 < 0 ? type : Math.min(r.best2, type);
    const g = type === 0 ? pass(o, 2) : { msgs: [], bn: [] };
    await reply(ctx, o, `${DD}_2`, { type, bn: [] }, g.msgs);
  });
  on(`${DD}_3`, async (ctx, o, r) => {
    r.lives = 0;
    await reply(ctx, o, `${DD}_3`, { bn: [] });
  });
  on(`${DD}_4`, async (ctx, o, r) => {
    if (!pay(o, YILE.lifePrice)) return ctx.reply({ res: 101 }, `${DD}_4`);
    r.lives = (r.lives ?? 0) + 1;
    await reply(ctx, o, `${DD}_4`, { res: 1 }, [], true);
  });
  on(`${DD}_5`, async (ctx, o, r) => {
    r.lives = 0;
    await reply(ctx, o, `${DD}_5`, {});
  });

  // 翼龙飞行试炼
  on(`${C}_p3`, (ctx, _o, r) => ctx.reply({ s: r.s3 ?? 0, p: !!((r.done ?? 0) & 8) }, `${C}_p3`));
  on(`${C}_bp3`, async (ctx, o, r) => {
    if ((r.done ?? 0) & 8) return ctx.reply({ r: 0, bn: [] }, `${C}_bp3`);
    if (!pay(o, YILE.wingPass)) return ctx.reply({ r: 101 }, `${C}_bp3`);
    r.s3 = Math.max(r.s3 ?? 0, YILE.wingNeed);
    const g = pass(o, 3);
    await reply(ctx, o, `${C}_bp3`, { r: 1, bn: g.bn }, g.msgs, true);
  });

  // 巨龙斗罗试炼
  on(`${C}_p4`, (ctx, _o, r) => ctx.reply({ s: r.p4 ?? 0 }, `${C}_p4`));
  on(`${C}_e4`, (ctx, _o, r) => ctx.reply({ r: (r.p4 ?? 0) < YILE.duel ? 1 : 0 }, `${C}_e4`));
  on(`${C}_s4`, async (ctx, o, r) => {
    const won = ctx.params.r === true || ctx.params.r === "true" || ctx.params.r === 1;
    if (!won || (r.p4 ?? 0) >= YILE.duel) return ctx.reply({ r: won ? 1 : 0, s: r.p4 ?? 0 }, `${C}_s4`);
    r.p4 = (r.p4 ?? 0) + 1;
    if (r.p4 < YILE.duel) return reply(ctx, o, `${C}_s4`, { r: 1, s: r.p4 });
    const g = pass(o, 4);
    await reply(ctx, o, `${C}_s4`, { r: 1, s: r.p4, bn: g.bn }, g.msgs);
  });

  // 光龙终极试炼
  on(`${C}_p5`, (ctx, _o, r) => ctx.reply({ p: r.p5 ?? 0 }, `${C}_p5`));
  on(`${C}_e5`, (ctx, _o, r) => ctx.reply({ r: (r.p5 ?? 0) < YILE.light ? 1 : 0 }, `${C}_e5`));
  on(`${C}_s5`, async (ctx, o, r) => {
    const score = Math.max(0, Math.trunc(Number(ctx.params.s) || 0));
    const before = r.p5 ?? 0;
    const add = before >= YILE.light ? 0 : (YILE.lightBy.find(([over]) => score > over)?.[1] ?? 0);
    r.p5 = Math.min(YILE.light, before + add);
    const g = r.p5 >= YILE.light && before < YILE.light ? pass(o, 5) : { msgs: [], bn: [] };
    await reply(ctx, o, `${C}_s5`, { p: r.p5, a: r.p5 - before, bn: g.bn }, g.msgs);
  });
  on(`${C}_bp5`, async (ctx, o, r) => {
    const need = YILE.light - (r.p5 ?? 0);
    if (need <= 0) return ctx.reply({ r: 0, n: 0, bn: [] }, `${C}_bp5`);
    if (!pay(o, need * YILE.lightPrice)) return ctx.reply({ r: 101 }, `${C}_bp5`);
    r.p5 = YILE.light;
    const g = pass(o, 5);
    await reply(ctx, o, `${C}_bp5`, { r: 1, n: need, bn: g.bn }, g.msgs, true);
  });
}
