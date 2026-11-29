// 龙魂经验迷宫 (August 2014: "探索龙魂迷阵，拿海量经验！周六日升级果免费领！") for the 2013 server, on its panels
// (activityres/activity140815/dragonsoulexpmaze: DragonSoulExpMaze) and HolidayExtension:
//
//   DSM-140815_p {}    -> {lt, cd, le, g}   the 探索 left today, the main panel's wait (none), the 可吸收经验
//        (gone at the day's end: "否则明天就会消失啦"), 升级果 taken today
//   DSM-140815_e {}    -> {}   into the 迷阵 (90 seconds, 10 宝箱 among its 13 places: the panel's)
//   DSM-140815_ob {}   -> {t, c, i, bn}   a 宝箱 opened: t 0 a 宝藏令牌 (of 龙皇宝藏, an activity that is
//        lost: counted, not given), else one of 龙皇's 谜题: 1 猜拳 (c the opponent's hand, 石头 剪刀 布;
//        i 要赢, 要平, 要输), 2 the 背影 of a 亚比 (c the question), 3 five 天天 found in 10 seconds
//   DSM-140815_s {t, i} -> {r, e}   the 谜题's answer (i the hand or the 亚比 chosen; 3: 1 done, -1 not):
//        right, e 可吸收经验
//   DSM-140815_end {}  -> {}   out of the 迷阵
//   DSM-140815_ae {p}  -> {le}   the 可吸收经验 into 亚比 p (to Lv100; "三主宠" twice as much), what is left
//   DSM-140815_gf {}   -> {bn}   周六日: an 升级果 (815: "使用后亚比等级提升1级"), once a day
//
// The answers are the panel's own pictures (dragonsoulexpmaze_gamepanel_fla): the hands and the buttons in
// the same order, 石头 剪刀 布; the 背影 of question c is the 亚比 of button c (A, B, then D, whose button
// is btnOption2). The 2014 server is lost. RECONSTRUCTED: the 探索 a day, how often a 宝箱 holds which, the
// 经验 a 谜题 brings.

import { gainExp, type Msg } from "./battle.ts";
import { STARTER_RACES } from "./petitems.ts";
import { expToNext, type PetOwner, type PetTables } from "./pets.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";
const K = "DSM-140815";

export const DSM = {
  /** RECONSTRUCTED: 探索 a day, the 宝箱 of a 迷阵 (DSEM_Configs.NUM_EXIST_BOX_MAZE), a 谜题's 经验. */
  tries: 3,
  boxes: 10,
  exp: 20000,
  /** RECONSTRUCTED: a 宝箱's 宝藏令牌 (t 0) this often in 100; the three 谜题 share the rest. */
  token: 40,
  levelFruit: 815,
};

/** 猜拳: the hand (0 石头, 1 剪刀, 2 布) that wins (task 0), draws (1) or loses (2) against hand c. */
export function rightHand(c: number, task: number): number {
  return task === 0 ? (c + 2) % 3 : task === 1 ? c : (c + 1) % 3;
}

export const DSM_ITEM_ROWS: Record<string, [number, number, number, number, number, string]> = {
  "815": [0, 0, 0, 999, 0, "升级果"],
};

export interface DragonMazeRec {
  day?: string;
  left?: number;
  exp?: number;
  fruit?: boolean;
  /** In the 迷阵: 宝箱 opened; the 谜题 waiting for its answer. */
  boxes?: number;
  game?: { t: number; c: number; i: number };
  inMaze?: boolean;
}
export interface DragonMazeOwner extends PetOwner {
  items?: Record<string, Record<string, number>>;
  dragonMaze?: DragonMazeRec;
}
export interface DragonMazeDeps {
  load(ctx: XtContext): Promise<DragonMazeOwner>;
  save(o: PetOwner): Promise<void>;
  today(): string;
  tables(): Promise<PetTables>;
  rng?: () => number;
}

export function installDragonMaze(world: World, deps: DragonMazeDeps): void {
  const rng = deps.rng ?? Math.random;
  const pick = (n: number) => Math.floor(rng() * n);
  const rec = (o: DragonMazeOwner) => {
    const r = (o.dragonMaze ??= {});
    if (r.day !== deps.today()) {
      Object.assign(r, { day: deps.today(), left: DSM.tries, exp: 0, fruit: false, inMaze: false, boxes: 0, game: undefined });
    }
    return r;
  };
  const weekend = () => {
    const [y, m, d] = deps.today().split("-").map(Number);
    const day = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    return day === 0 || day === 6;
  };
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [c, b] of msgs) ctx.reply(b, c);
  };

  world.xt(`${H}.${K}_p`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    await deps.save(o);
    ctx.reply({ lt: r.left ?? DSM.tries, cd: 0, le: r.exp ?? 0, g: !!r.fruit }, `${K}_p`);
  });
  world.xt(`${H}.${K}_e`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if ((r.left ?? 0) > 0) {
      r.left = (r.left ?? DSM.tries) - 1;
      r.inMaze = true;
      r.boxes = 0;
      r.game = undefined;
      await deps.save(o);
    }
    ctx.reply({}, `${K}_e`);
  });
  world.xt(`${H}.${K}_ob`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    // Out of the 迷阵, or its 宝箱 all opened: a 令牌 (as nothing to answer).
    if (!r.inMaze || (r.boxes ?? 0) >= DSM.boxes) return ctx.reply({ t: 0, c: 0, i: 0, bn: [] }, `${K}_ob`);
    r.boxes = (r.boxes ?? 0) + 1;
    let game = { t: 0, c: 0, i: 0 };
    if (pick(100) >= DSM.token) {
      const t = 1 + pick(3);
      game = { t, c: t === 3 ? 0 : pick(3), i: t === 1 ? pick(3) : 0 };
    }
    r.game = game.t ? game : undefined;
    await deps.save(o);
    ctx.reply({ ...game, bn: [] }, `${K}_ob`);
  });
  world.xt(`${H}.${K}_s`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const g = r.game;
    const t = Number(ctx.params.t) | 0;
    const i = Number(ctx.params.i) | 0;
    let right = false;
    if (g && g.t === t) right = t === 1 ? i === rightHand(g.c, g.i) : t === 2 ? i === g.c : i === 1;
    r.game = undefined;
    if (right) r.exp = (r.exp ?? 0) + DSM.exp;
    await deps.save(o);
    ctx.reply({ r: right ? 1 : 0, e: right ? DSM.exp : 0 }, `${K}_s`);
  });
  world.xt(`${H}.${K}_end`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    r.inMaze = false;
    r.game = undefined;
    await deps.save(o);
    ctx.reply({}, `${K}_end`);
  });
  world.xt(`${H}.${K}_ae`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const pet = (o.pets ?? []).find((p) => p.id === (Number(ctx.params.p) | 0));
    const pool = r.exp ?? 0;
    if (!pet || pet.level >= 100 || pool <= 0) return ctx.reply({ le: pool }, `${K}_ae`);
    const t = await deps.tables();
    // What the 亚比 still needs to Lv100.
    let need = expToNext(pet, t) - pet.exp;
    for (let lv = pet.level + 1; lv < 100; lv++) need += expToNext({ race: pet.race, level: lv }, t);
    const twice = STARTER_RACES.includes(pet.race) ? 2 : 1;
    const use = Math.min(pool, Math.ceil(need / twice));
    r.exp = pool - use;
    const won = gainExp(t, pet, Math.min(need, use * twice));
    await deps.save(o);
    send(ctx, won.msgs);
    ctx.reply({ le: r.exp }, `${K}_ae`);
  });
  world.xt(`${H}.${K}_gf`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if (r.fruit || !weekend()) return ctx.reply({ bn: null }, `${K}_gf`);
    r.fruit = true;
    const items = ((o.items ??= {})["2"] ??= {});
    items[String(DSM.levelFruit)] = (items[String(DSM.levelFruit)] ?? 0) + 1;
    await deps.save(o);
    ctx.reply({ amount: `2_${DSM.levelFruit}_0_1` }, "onAmountUpdated");
    ctx.reply({ bn: [{ type: 2, id: DSM.levelFruit, num: 1 }] }, `${K}_gf`);
  });
}
