// 星辉之城's 星诺 of March 2013 after 火星诺, 水星诺 and 数码星诺 (starshine.ts), for the 2013 server: the
// trials in which a 小星诺 (1465, Lv30 or more) becomes one of the 星诺 line, and the 星诺守护 who give
// 太阳星诺 and 月亮星诺. Their panels' commands (the later copies in game/, HolidayExtension; each reply
// under the request's own cmd):
//
// 圣灵星诺 (activityres/activity130307/shlxnchzh: 星之崖), "从现在起每天去寻找一点圣灵力量，当圣灵力量值为12点
// 时，你就可以让小星诺进化成圣灵星诺":
//   20130308_SLN1 {}       -> {scl, done, hasevo}   the 圣灵力量 (0–12), today's found, evolved
//   20130308_SLN2 {}       -> {res, scl, bn}        one 圣灵力量 a day: its scene game (shlxnchzh_sceneres, in
//        机械废墟 or 发明港口: three running balls clicked, or the 射击 card 1 on its target) found it
//   20130308_SLN3 {pmid}   -> {res}                 at 12, the 小星诺 evolves (once)
// 前进吧！木星诺！ (activity130314/woodnuo: 星辉角斗场), 果实手套 (717):
//   20130315_WN1 {}        -> {scl, curfruit, evo, gift, rt, hgn}   果实力量 (0–10), the four fruits (0–3),
//        evolved this round, the day's 手套 taken, rounds started again, 木星诺 got
//   20130315_WN7 {}        -> {bn}     "每天免费赠送5个果实手套"
//   20130315_WN3 {index}   -> {res, newfruit, bn}   a 手套 picks fruit index, which grows again as another
//        kind; four of a kind: 888 晶币 (0), 1888 经验 (1), 保卫果实 (2, a game: 1 果实力量) or the 木星诺
//        (3, a fight: 2 果实力量) ("4个=888晶币, 4个=1888经验, 4个=1点果实力量, 4个=2点果实力量")
//   20130315_WN4 {index}   -> {res, addscl}   2 the 保卫果实 game done, 3 the 木星诺 (21481, Lv60,
//        startFight FIGHT_WITH_RARE__PET) beaten
//   20130315_WN2 {}        -> {res}    打工: a 手套 each 30 seconds of it, till the day's end of it
//   20130315_WN6 {num}     -> {res}    "10个星币可以购买1点果实力量" (1; 12 the day's limit)
//   20130315_WN5 {pmid}    -> {res}    at 10, the 小星诺 evolves
//   20130315_WN8 {}        -> {suc}    a second round ("开启第二只获得")
// 机械星诺 (activity130314/burstrobot: 星辉角斗场), 爆发值 0–60 ("10 3000经验, 30 机械小诺模型, 60 小星诺机械进化"):
//   20130315_EN1 {}        -> {cd, scl, rt, hgn, limit, evo, id}   the 试炼之门's wait (s), 爆发值, tries left
//        today (of 10), evolved, the door the next try opens (0 闪避, 1 防御, 2 力量)
//   20130315_EN2 {id, suc} -> {res, realadd, bn}   a try: 闪避 (dodge 30 seconds, the client's game) +3, 防御
//        (the first 亚比 stands 5 rounds: 54_22 handler 20130315_ENGINNUO) +5, 力量 (fightWithTaskPet 11483,
//        机械星诺 Lv60) +7; each try then a 5-minute wait
//   20130315_EN4 {num}     -> {res, realnum}       the wait shortened, 1 星币 a minute
//   20130315_EN3 {pmid}    -> {res}   at 60, the 小星诺 evolves
//   20130315_EN5 {}        -> {suc}   a second round
// 摇滚吧！电星诺！ (activity130321/dianxingnuo: 星辉圣殿), 人气 0–100, a fight with 电星诺 at 20, 50 and 100:
//   130322EXN_panel {}     -> {score, challenge, target, times, cd, rt, hgn}   challenge: bit i the i-th fight
//        won; target "song_goal_gift" (0_0_0 none); times the day's draws left (8); score + 10000 once evolved
//   130322EXN_roll {}      -> {result, target}   4 a 曲目 drawn; 0 no draws left, 1 the wait, 2 a fight first
//   130322EXN_pass {suc}   -> {score}   game/dance4activity played: 7, 9, 11 or 13 人气 (the gift), then a
//        5-minute wait ("距下次抽取曲目还有：05:00")
//   130322EXN_buyCD {num}  -> {res}     the wait, 1 星币 a minute
//   130322EXN_buyTarget {} -> {result}  "花费5星币可直接完成演奏该曲目"
//   130322EXN_evo {pId}    -> {result}  2 evolved; 0 the three fights not won
//   130322EXN_refresh {}   -> {suc}     a second round
//   54_22 {type 99, handler 130322EXN}  电星诺 Lv20, 40, 60 ("挑战20级电星诺" …)
// 奋起吧！冰星诺！ (activity130321/icestar: 星辉圣殿), 冰晶 (728):
//   130322IXN_panel {}     -> {token, maze, gift}   maze: bits 0–5 the 迷阵 opened, 6 冰星诺 beaten, 7 evolved
//   130322IXN_gift {}      -> {suc}     the day's 8 冰晶
//   130322IXN_game {score} -> {token}   the 冰宫冒险 game (icestar/brickgame): its 冰晶
//   130322IXN_buyToken {num} -> {result, num}   1 星币 each
//   130322IXN_buyMaze {index} -> {result}       a 迷阵 opened for 星币 (2, 5, 8, 12, 16, 20)
//   54_22 {type 99, handler 130322IXN, index}   a 迷阵's guardian (8 冰晶 to open, taken on a win; its
//        picture: 朵朵兔, 绅士企鹅, 星云鱼, 呆呆狼, 库斯特, 冰铠力士), index 6 冰星诺 once all six are opened
//   130322IXN_evo {pId}    -> {result}  2 evolved, after 冰星诺
// 星诺守护 (activity130328/xingnuotutelary: 日月星殿), "太阳星诺" and "月亮星诺":
//   GodOfXingNuo_1 {}      -> {status, beatflag, buyflag}   status: bit i the player has the i-th 星诺
//        (水, 冰, 木, 电, 火, 机械, 数码, 圣灵: 小诺 or 星诺); four call the gods
//   54_22 {type 99, handler GodOfXingNuo, id}  太阳星诺 (0) or 月亮星诺 (1); won, its 小诺's egg
//   GodOfXingNuo_3 {id}    -> {res}   the egg for 199 星币 (1; -1 had already)
//
// A 小星诺 of Lv30 or more becomes the line's 小诺 at Lv1, its 学习力 cleared, as every panel says:
// "小星诺进化成后等级将为1级，学习力清零哦！" ("顺利将小星诺进化成木小诺！"); the 小诺 becomes the 星诺 at
// 40. An egg the panels give is the 小诺 itself at Lv1 (as planetacts.ts gives theirs).
//
// The 2013 server is lost. RECONSTRUCTED: the levels of the 冰星诺 迷阵's guardians, of 冰星诺, of the
// 防御之门's 机械星诺 and of 太阳星诺 and 月亮星诺; which fruit grows (as often as not one of the kind most
// of the others are); 打工's 手套 a day (20) and the 冰宫冒险's 冰晶 (one for each 300 points, 8 a game, 40
// a day); that a failed 演奏 keeps its 曲目; and that the 圣灵力量 found gives nothing besides. The 机械小诺模型
// (furniture 541) is not in the 2013 tables and is not given; the 3000 经验 is.

import { addHandlerFight, gainExp, type Battle, type Msg } from "./battle.ts";
import { evolveAtOne } from "./clockstar.ts";
import { detailOf, followVar, newPet, type PetOwner, type PetRecord, type PetTables } from "./pets.ts";
import type { World, XtContext } from "./server.ts";

export const XIAO_XINGNUO = 1465;
export const EVO_LEVEL = 30;
/** The 小诺 each trial's 小星诺 becomes. */
export const XIAO = { holy: 1472, wood: 1480, mech: 1482, elec: 1490, ice: 1492, sun: 1500, moon: 1502 } as const;

export const HOLY = { full: 12 };
export const WOOD = {
  glove: 717,
  daily: 5,
  full: 10,
  price: 10,
  /** 打工: a 手套 each 30 seconds, so many a day. */
  workDaily: 20,
  workGap: 25_000,
  money: 888,
  exp: 1888,
  /** 4 of kind 2 (保卫果实) and 3 (the fight) bring so much 果实力量. */
  points: { 2: 1, 3: 2 } as Record<number, number>,
  foe: 21481,
};
export const MECH = {
  full: 60,
  tries: 10,
  waitMs: 5 * 60_000,
  points: [3, 5, 7],
  exp: 3000,
  expAt: 10,
  foe: 11483,
  /** 防御之门: the first 亚比 stands 5 rounds against 机械星诺. */
  defence: { race: 1483, level: 50, rounds: 5 },
};
export const ELEC = {
  full: 100,
  draws: 8,
  waitMs: 5 * 60_000,
  gifts: [7, 9, 11, 13],
  doneNow: 5,
  at: [20, 50, 100],
  levels: [20, 40, 60],
  boss: 1491,
};
export const ICE = {
  crystal: 728,
  daily: 8,
  cost: 8,
  guards: [10, 253, 541, 1094, 63, 899],
  levels: [30, 35, 40, 45, 50, 55],
  boss: 1493,
  bossLevel: 60,
  mazePrice: [2, 5, 8, 12, 16, 20],
  pointsPer: 300,
  perGame: 8,
  gameDaily: 40,
};
export const TUTELARY = {
  /** The 8 星诺 of the panel, in its order: [小诺, 星诺]. */
  kinds: [[1468, 1469], [1492, 1493], [1480, 1481], [1490, 1491], [1466, 1467], [1482, 1483], [1470, 1471], [1472, 1473]],
  need: 4,
  bosses: [1501, 1503],
  level: 100,
  eggs: [1500, 1502],
  price: 199,
};
/** The 手套 and 冰晶 the January 2013 material table lacks (the later one's rows; the client's are in LaterItems). */
export const XINGNUO_ITEM_ROWS: Record<string, [number, number, number, number, number, string]> = {
  "717": [0, 0, 0, 999, 0, "果实手套"],
  "728": [0, 0, 0, 300, 0, "冰晶"],
};

interface Round {
  /** rounds started again, 星诺 got. */
  rt?: number;
  got?: number;
  evo?: boolean;
}
export interface XingNuoRec {
  holy?: { scl?: number; day?: string; evo?: boolean };
  wood?: Round & { scl?: number; fruit?: number[]; gift?: string; pending?: number; workDay?: string; work?: number; workAt?: number };
  mech?: Round & { scl?: number; day?: string; left?: number; next?: number; door?: number; stood?: boolean };
  elec?: Round & { score?: number; won?: number; target?: number[]; day?: string; draws?: number; next?: number };
  ice?: { maze?: number; gift?: string; gameDay?: string; game?: number };
  god?: { beat?: number; buy?: number };
}
export interface XingNuoOwner extends PetOwner {
  xingbi?: number;
  score?: number;
  items?: Record<string, Record<string, number>>;
  followPet?: number;
  taskPetWon?: number;
  xingnuo?: XingNuoRec;
}
export interface XingNuoDeps {
  load(ctx: XtContext): Promise<XingNuoOwner>;
  save(o: XingNuoOwner): Promise<void>;
  tables(): Promise<PetTables>;
  today(): string;
  now(): number;
  rng?: () => number;
}

const H = "HolidayExtension";
const bag = (o: XingNuoOwner) => ((o.items ??= {})["2"] ??= {});
const have = (o: XingNuoOwner, id: number) => bag(o)[String(id)] ?? 0;
function addItem(o: XingNuoOwner, id: number, n: number): Msg {
  const b = bag(o);
  b[String(id)] = Math.max(0, (b[String(id)] ?? 0) + n);
  if (!b[String(id)]) delete b[String(id)];
  return ["onAmountUpdated", { amount: `2_${id}_0_${n}` }];
}
/** A new 亚比 for the player (an egg's 小诺 at Lv1): the bag, or the 亚比仓库 when it is full. */
function givePet(o: XingNuoOwner, t: PetTables, race: number, today: string): Msg[] {
  const pet = newPet(o, t, race, 1, today);
  if ((o.pets ??= []).length < 6) {
    o.pets.push(pet);
    return [["2201", { pm: detailOf(pet, o, t) }]];
  }
  (o.storage ??= []).push(pet);
  return [];
}

export function installXingNuo(world: World, deps: XingNuoDeps): void {
  const rng = deps.rng ?? Math.random;
  const rec = (o: XingNuoOwner) => (o.xingnuo ??= {});
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [c, b] of msgs) ctx.reply(b, c);
  };
  const pay = (ctx: XtContext, o: XingNuoOwner, price: number) => {
    if (!Number.isInteger(price) || price < 0 || (o.xingbi ?? 0) < price) return false;
    o.xingbi = (o.xingbi ?? 0) - price;
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    return true;
  };
  /** The 小星诺 pmid (in the bag, Lv30 or more) becomes `to` at Lv1; the client told (2211). */
  const evolveNuo = async (ctx: XtContext, o: XingNuoOwner, pmid: unknown, to: number): Promise<PetRecord | undefined> => {
    const pet = o.pets?.find((p) => p.id === (Number(pmid) | 0));
    const t = await deps.tables();
    if (!pet || pet.race !== XIAO_XINGNUO || pet.level < EVO_LEVEL || !evolveAtOne(pet, to, t)) return undefined;
    if (o.followPet === pet.id) world.setUserVarOnce(ctx.session, "p", followVar(pet));
    ctx.reply({ pm: detailOf(pet, o, t) }, "2211");
    return pet;
  };
  /** 开启第二只获得: once, after the first evolved. */
  const again = (r: Round, reset: () => void) => {
    if (!r.evo || (r.rt ?? 0) >= 1) return false;
    r.rt = 1;
    r.evo = false;
    reset();
    return true;
  };
  const roll = (n: number) => Math.min(n - 1, Math.floor(rng() * n));

  // ------------------------------------------------------------------ 圣灵星诺
  const holy = (o: XingNuoOwner) => (rec(o).holy ??= {});
  world.xt(`${H}.20130308_SLN1`, async (ctx) => {
    const r = holy(await deps.load(ctx));
    ctx.reply({ scl: r.scl ?? 0, done: r.day === deps.today(), hasevo: !!r.evo }, "20130308_SLN1");
  });
  world.xt(`${H}.20130308_SLN2`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = holy(o);
    if (r.evo || r.day === deps.today() || (r.scl ?? 0) >= HOLY.full) return ctx.reply({ res: false, scl: r.scl ?? 0, bn: [] }, "20130308_SLN2");
    r.day = deps.today();
    r.scl = (r.scl ?? 0) + 1;
    await deps.save(o);
    ctx.reply({ res: true, scl: r.scl, bn: [] }, "20130308_SLN2");
  });
  world.xt(`${H}.20130308_SLN3`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = holy(o);
    const pet = !r.evo && (r.scl ?? 0) >= HOLY.full ? await evolveNuo(ctx, o, ctx.params.pmid, XIAO.holy) : undefined;
    if (pet) {
      r.evo = true;
      await deps.save(o);
    }
    ctx.reply({ res: !!pet }, "20130308_SLN3");
  });

  // ------------------------------------------------------------------ 木星诺
  const wood = (o: XingNuoOwner) => (rec(o).wood ??= {});
  /** Four fruits, not all of one kind. */
  const fruits = () => {
    const f = [roll(4), roll(4), roll(4), roll(4)];
    if (f.every((k) => k === f[0])) f[3] = (f[0] + 1) % 4;
    return f;
  };
  /** The fruit that grows at i: as often as not the kind most of the other three are. */
  const grow = (f: number[], i: number) => {
    const others = f.filter((_, j) => j !== i);
    const most = [0, 1, 2, 3].sort((a, b) => others.filter((k) => k === b).length - others.filter((k) => k === a).length)[0];
    return rng() < 0.5 ? most : roll(4);
  };
  world.xt(`${H}.20130315_WN1`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = wood(o);
    if (!r.fruit) {
      r.fruit = fruits();
      await deps.save(o);
    }
    ctx.reply({ scl: r.scl ?? 0, curfruit: r.fruit, evo: r.evo ? 1 : 0, gift: r.gift === deps.today(), rt: r.rt ?? 0, hgn: r.got ?? 0 }, "20130315_WN1");
  });
  world.xt(`${H}.20130315_WN7`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = wood(o);
    if (r.gift === deps.today()) return ctx.reply({ bn: [] }, "20130315_WN7");
    r.gift = deps.today();
    const m = addItem(o, WOOD.glove, WOOD.daily);
    await deps.save(o);
    send(ctx, [m]);
    ctx.reply({ bn: [{ type: 2, id: WOOD.glove, num: WOOD.daily }] }, "20130315_WN7");
  });
  world.xt(`${H}.20130315_WN3`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = wood(o);
    const i = Number(ctx.params.index);
    if (!Number.isInteger(i) || i < 0 || i > 3 || r.evo || (r.scl ?? 0) >= WOOD.full || have(o, WOOD.glove) < 1) {
      return ctx.reply({ res: false }, "20130315_WN3");
    }
    const f = [...(r.fruit ?? fruits())];
    f[i] = grow(f, i);
    const msgs: Msg[] = [addItem(o, WOOD.glove, -1)];
    let bn: { type: number; id?: number; num: number }[] | null = null;
    if (f.every((k) => k === f[0])) {
      // Four of a kind: its prize, and the tree grows four new fruits.
      const kind = f[0];
      if (kind === 0) {
        o.score = (o.score ?? 0) + WOOD.money;
        msgs.push(["onScoreUpdated", { score: o.score }]);
        bn = [{ type: 100, num: WOOD.money }];
      } else if (kind === 1) {
        if (o.pets?.[0]) msgs.push(...gainExp(await deps.tables(), o.pets[0], WOOD.exp).msgs);
        bn = [{ type: 101, num: WOOD.exp }];
      } else r.pending = kind;
      r.fruit = fruits();
    } else r.fruit = f;
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: true, newfruit: f, bn }, "20130315_WN3");
  });
  world.xt(`${H}.20130315_WN4`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = wood(o);
    const i = Number(ctx.params.index);
    // The fight's win is the server's own (the last task 亚比 beaten, taken).
    const ok = !r.evo && r.pending === i && WOOD.points[i] !== undefined && (i !== 3 || o.taskPetWon === WOOD.foe);
    if (!ok) return ctx.reply({ res: false, addscl: 0 }, "20130315_WN4");
    if (i === 3) o.taskPetWon = undefined;
    r.pending = undefined;
    const before = r.scl ?? 0;
    r.scl = Math.min(WOOD.full, before + WOOD.points[i]);
    await deps.save(o);
    ctx.reply({ res: true, addscl: r.scl - before }, "20130315_WN4");
  });
  world.xt(`${H}.20130315_WN2`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = wood(o);
    if (r.workDay !== deps.today()) {
      r.workDay = deps.today();
      r.work = 0;
    }
    const now = deps.now();
    if ((r.work ?? 0) >= WOOD.workDaily || (r.workAt !== undefined && now - r.workAt < WOOD.workGap)) return ctx.reply({ res: false }, "20130315_WN2");
    r.work = (r.work ?? 0) + 1;
    r.workAt = now;
    const m = addItem(o, WOOD.glove, 1);
    await deps.save(o);
    send(ctx, [m]);
    ctx.reply({ res: true }, "20130315_WN2");
  });
  world.xt(`${H}.20130315_WN6`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = wood(o);
    const n = Number(ctx.params.num);
    if (r.evo || !Number.isInteger(n) || n < 1 || n > WOOD.full - (r.scl ?? 0) || !pay(ctx, o, n * WOOD.price)) return ctx.reply({ res: 0 }, "20130315_WN6");
    r.scl = (r.scl ?? 0) + n;
    await deps.save(o);
    ctx.reply({ res: 1 }, "20130315_WN6");
  });
  world.xt(`${H}.20130315_WN5`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = wood(o);
    const pet = !r.evo && (r.scl ?? 0) >= WOOD.full ? await evolveNuo(ctx, o, ctx.params.pmid, XIAO.wood) : undefined;
    if (pet) {
      r.evo = true;
      r.got = (r.got ?? 0) + 1;
      await deps.save(o);
    }
    ctx.reply({ res: !!pet }, "20130315_WN5");
  });
  world.xt(`${H}.20130315_WN8`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = wood(o);
    const suc = again(r, () => {
      r.scl = 0;
      r.pending = undefined;
      r.fruit = fruits();
    });
    if (suc) await deps.save(o);
    ctx.reply({ suc }, "20130315_WN8");
  });

  // ------------------------------------------------------------------ 机械星诺
  const mech = (o: XingNuoOwner) => {
    const r = (rec(o).mech ??= {});
    if (r.day !== deps.today()) {
      r.day = deps.today();
      r.left = MECH.tries;
    }
    if (r.door === undefined) r.door = roll(3);
    return r;
  };
  const wait = (next: number | undefined) => Math.max(0, Math.ceil(((next ?? 0) - deps.now()) / 1000));
  world.xt(`${H}.20130315_EN1`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = mech(o);
    await deps.save(o);
    ctx.reply({ cd: wait(r.next), scl: r.scl ?? 0, rt: r.rt ?? 0, hgn: r.got ?? 0, limit: r.left ?? 0, evo: r.evo ? 1 : 0, id: r.door }, "20130315_EN1");
  });
  world.xt(`${H}.20130315_EN2`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = mech(o);
    const id = Number(ctx.params.id);
    if (r.evo || id !== r.door || (r.left ?? 0) <= 0 || wait(r.next) > 0 || (r.scl ?? 0) >= MECH.full) {
      return ctx.reply({ res: false, realadd: 0, bn: [] }, "20130315_EN2");
    }
    // 闪避 is the client's game; 防御 and 力量 are the server's own fights, their wins taken.
    const suc = id === 0 ? ctx.params.suc === true || ctx.params.suc === 1 || ctx.params.suc === "true" : id === 1 ? !!r.stood : o.taskPetWon === MECH.foe;
    if (id === 2 && o.taskPetWon === MECH.foe) o.taskPetWon = undefined;
    r.stood = false;
    r.left = (r.left ?? 0) - 1;
    r.next = deps.now() + MECH.waitMs;
    r.door = roll(3);
    const before = r.scl ?? 0;
    const msgs: Msg[] = [];
    const bn: { type: number; num: number }[] = [];
    if (suc) {
      r.scl = Math.min(MECH.full, before + MECH.points[id]);
      if (before < MECH.expAt && r.scl >= MECH.expAt) {
        if (o.pets?.[0]) msgs.push(...gainExp(await deps.tables(), o.pets[0], MECH.exp).msgs);
        bn.push({ type: 101, num: MECH.exp });
      }
    }
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: suc, realadd: (r.scl ?? 0) - before, bn }, "20130315_EN2");
  });
  world.xt(`${H}.20130315_EN4`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = mech(o);
    const n = Math.min(Number(ctx.params.num) | 0, Math.ceil(wait(r.next) / 60));
    if (n < 1 || !pay(ctx, o, n)) return ctx.reply({ res: 0, realnum: 0 }, "20130315_EN4");
    r.next = (r.next ?? 0) - n * 60_000;
    await deps.save(o);
    ctx.reply({ res: 1, realnum: n }, "20130315_EN4");
  });
  world.xt(`${H}.20130315_EN3`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = mech(o);
    const pet = !r.evo && (r.scl ?? 0) >= MECH.full ? await evolveNuo(ctx, o, ctx.params.pmid, XIAO.mech) : undefined;
    if (pet) {
      r.evo = true;
      r.got = (r.got ?? 0) + 1;
    }
    await deps.save(o);
    ctx.reply({ res: !!pet }, "20130315_EN3");
  });
  world.xt(`${H}.20130315_EN5`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = mech(o);
    const suc = again(r, () => {
      r.scl = 0;
      r.stood = false;
    });
    await deps.save(o);
    ctx.reply({ suc }, "20130315_EN5");
  });
  addHandlerFight(world, "20130315_ENGINNUO", (ctx, owner) => {
    const o = owner as XingNuoOwner;
    const r = mech(o);
    if (r.evo || r.door !== 1 || (r.left ?? 0) <= 0 || wait(r.next) > 0) return "现在还不能进入防御之门哦！";
    const d = MECH.defence;
    return {
      race: d.race,
      level: d.level,
      solo: "首宠倒下了，防御试炼失败了！",
      adjust: (b: Battle) => void (b.insist = d.rounds),
      onWin: (w) => {
        mech(w as XingNuoOwner).stood = true;
        return [];
      },
    };
  });

  // ------------------------------------------------------------------ 电星诺
  const elec = (o: XingNuoOwner) => {
    const r = (rec(o).elec ??= {});
    if (r.day !== deps.today()) {
      r.day = deps.today();
      r.draws = ELEC.draws;
    }
    return r;
  };
  /** The fight the 人气 calls for now (0–2), or -1. */
  const elecFight = (r: NonNullable<XingNuoRec["elec"]>) =>
    ELEC.at.findIndex((at, i) => (r.score ?? 0) >= at && !(((r.won ?? 0) >> i) & 1));
  const targetText = (r: NonNullable<XingNuoRec["elec"]>) => (r.target ?? [0, 0, 0]).join("_");
  world.xt(`${H}.130322EXN_panel`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = elec(o);
    await deps.save(o);
    ctx.reply({
      score: (r.score ?? 0) + (r.evo ? 10000 : 0),
      challenge: r.won ?? 0,
      target: targetText(r),
      times: r.draws ?? 0,
      cd: wait(r.next),
      rt: r.rt ?? 0,
      hgn: r.got ?? 0,
    }, "130322EXN_panel");
  });
  world.xt(`${H}.130322EXN_roll`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = elec(o);
    const result = (r.draws ?? 0) <= 0 ? 0 : wait(r.next) > 0 ? 1 : elecFight(r) >= 0 ? 2 : r.target || r.evo || (r.score ?? 0) >= ELEC.full ? 3 : 4;
    if (result !== 4) return ctx.reply({ result }, "130322EXN_roll");
    r.draws = (r.draws ?? 0) - 1;
    r.target = [1 + roll(4), 1 + roll(4), 1 + roll(4)];
    await deps.save(o);
    ctx.reply({ result, target: targetText(r) }, "130322EXN_roll");
  });
  const played = (r: NonNullable<XingNuoRec["elec"]>) => {
    r.score = Math.min(ELEC.full, (r.score ?? 0) + ELEC.gifts[r.target![2] - 1]);
    r.target = undefined;
    r.next = deps.now() + ELEC.waitMs;
  };
  world.xt(`${H}.130322EXN_pass`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = elec(o);
    const suc = ctx.params.suc === true || ctx.params.suc === 1 || ctx.params.suc === "true";
    // A failed 演奏 keeps its 曲目, to be played again.
    if (suc && r.target) {
      played(r);
      await deps.save(o);
    }
    ctx.reply({ score: r.score ?? 0 }, "130322EXN_pass");
  });
  world.xt(`${H}.130322EXN_buyCD`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = elec(o);
    const n = Math.min(Number(ctx.params.num) | 0, Math.ceil(wait(r.next) / 60));
    if (n < 1) return ctx.reply({ res: 0 }, "130322EXN_buyCD");
    if (!pay(ctx, o, n)) return ctx.reply({ res: 101 }, "130322EXN_buyCD");
    r.next = (r.next ?? 0) - n * 60_000;
    await deps.save(o);
    ctx.reply({ res: 1 }, "130322EXN_buyCD");
  });
  world.xt(`${H}.130322EXN_buyTarget`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = elec(o);
    if (!r.target) return ctx.reply({ result: 0 }, "130322EXN_buyTarget");
    if (!pay(ctx, o, ELEC.doneNow)) return ctx.reply({ result: 101 }, "130322EXN_buyTarget");
    played(r);
    await deps.save(o);
    ctx.reply({ result: 1 }, "130322EXN_buyTarget");
  });
  world.xt(`${H}.130322EXN_evo`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = elec(o);
    if ((r.won ?? 0) !== 7 || r.evo) return ctx.reply({ result: 0 }, "130322EXN_evo");
    const pet = await evolveNuo(ctx, o, ctx.params.pId, XIAO.elec);
    if (pet) {
      r.evo = true;
      r.got = (r.got ?? 0) + 1;
      await deps.save(o);
    }
    ctx.reply({ result: pet ? 2 : 1 }, "130322EXN_evo");
  });
  world.xt(`${H}.130322EXN_refresh`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = elec(o);
    const suc = again(r, () => {
      r.score = 0;
      r.won = 0;
      r.target = undefined;
    });
    await deps.save(o);
    ctx.reply({ suc }, "130322EXN_refresh");
  });
  addHandlerFight(world, "130322EXN", (ctx, owner) => {
    const r = elec(owner as XingNuoOwner);
    const i = r.evo ? -1 : elecFight(r);
    if (i < 0) return "人气值还不够，先去演奏曲目吧！";
    return {
      race: ELEC.boss,
      level: ELEC.levels[i],
      onWin: (w) => {
        const k = elec(w as XingNuoOwner);
        k.won = (k.won ?? 0) | (1 << i);
        return [];
      },
    };
  });

  // ------------------------------------------------------------------ 冰星诺
  const ice = (o: XingNuoOwner) => (rec(o).ice ??= {});
  world.xt(`${H}.130322IXN_panel`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = ice(o);
    ctx.reply({ token: have(o, ICE.crystal), maze: r.maze ?? 0, gift: r.gift === deps.today() ? 1 : 0 }, "130322IXN_panel");
  });
  world.xt(`${H}.130322IXN_gift`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = ice(o);
    if (r.gift === deps.today()) return ctx.reply({ suc: false }, "130322IXN_gift");
    r.gift = deps.today();
    const m = addItem(o, ICE.crystal, ICE.daily);
    await deps.save(o);
    send(ctx, [m]);
    ctx.reply({ suc: true }, "130322IXN_gift");
  });
  world.xt(`${H}.130322IXN_game`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = ice(o);
    if (r.gameDay !== deps.today()) {
      r.gameDay = deps.today();
      r.game = 0;
    }
    const score = Math.max(0, Number(ctx.params.score) | 0);
    const k = Math.max(0, Math.min(Math.floor(score / ICE.pointsPer), ICE.perGame, ICE.gameDaily - (r.game ?? 0)));
    r.game = (r.game ?? 0) + k;
    const msgs = k ? [addItem(o, ICE.crystal, k)] : [];
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ token: k }, "130322IXN_game");
  });
  world.xt(`${H}.130322IXN_buyToken`, async (ctx) => {
    const o = await deps.load(ctx);
    const n = Number(ctx.params.num);
    if (!Number.isInteger(n) || n < 1) return ctx.reply({ result: 0, num: 0 }, "130322IXN_buyToken");
    if (!pay(ctx, o, n)) return ctx.reply({ result: 101, num: 0 }, "130322IXN_buyToken");
    const m = addItem(o, ICE.crystal, n);
    await deps.save(o);
    send(ctx, [m]);
    ctx.reply({ result: 1, num: n }, "130322IXN_buyToken");
  });
  world.xt(`${H}.130322IXN_buyMaze`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = ice(o);
    const i = Number(ctx.params.index);
    if (!(i in ICE.mazePrice) || ((r.maze ?? 0) >> i) & 1) return ctx.reply({ result: 0 }, "130322IXN_buyMaze");
    if (!pay(ctx, o, ICE.mazePrice[i])) return ctx.reply({ result: 101 }, "130322IXN_buyMaze");
    r.maze = (r.maze ?? 0) | (1 << i);
    await deps.save(o);
    ctx.reply({ result: 1 }, "130322IXN_buyMaze");
  });
  world.xt(`${H}.130322IXN_evo`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = ice(o);
    const m = r.maze ?? 0;
    if (!(m & 64) || m & 128) return ctx.reply({ result: 0 }, "130322IXN_evo");
    const pet = await evolveNuo(ctx, o, ctx.params.pId, XIAO.ice);
    if (pet) {
      r.maze = m | 128;
      await deps.save(o);
    }
    ctx.reply({ result: pet ? 2 : 1 }, "130322IXN_evo");
  });
  addHandlerFight(world, "130322IXN", (ctx, owner) => {
    const o = owner as XingNuoOwner;
    const m = ice(o).maze ?? 0;
    const i = Number(ctx.params.index);
    if (i === 6) {
      if ((m & 63) !== 63 || m & 64) return "开启所有的迷阵，才能挑战冰星诺哦！";
      return { race: ICE.boss, level: ICE.bossLevel, onWin: (w) => ((ice(w as XingNuoOwner).maze = (ice(w as XingNuoOwner).maze ?? 0) | 64), []) };
    }
    if (!(i in ICE.guards) || (m >> i) & 1) return "这个迷阵已经开启了哦！";
    if (have(o, ICE.crystal) < ICE.cost) return "你的冰晶不够哦，赶紧去冰宫冒险获得冰晶吧！";
    return {
      race: ICE.guards[i],
      level: ICE.levels[i],
      onWin: (w) => {
        const k = w as XingNuoOwner;
        const r = ice(k);
        r.maze = (r.maze ?? 0) | (1 << i);
        return [addItem(k, ICE.crystal, -ICE.cost)];
      },
    };
  });

  // ------------------------------------------------------------------ 星诺守护: 太阳星诺, 月亮星诺
  const god = (o: XingNuoOwner) => (rec(o).god ??= {});
  const kindsHad = (o: XingNuoOwner) => {
    const races = new Set([...(o.pets ?? []), ...(o.storage ?? [])].map((p) => p.race));
    return TUTELARY.kinds.reduce((bits, forms, i) => (forms.some((r) => races.has(r)) ? bits | (1 << i) : bits), 0);
  };
  const count = (bits: number) => [...Array(TUTELARY.kinds.length).keys()].filter((i) => (bits >> i) & 1).length;
  world.xt(`${H}.GodOfXingNuo_1`, async (ctx) => {
    const o = await deps.load(ctx);
    const g = god(o);
    ctx.reply({ status: kindsHad(o), beatflag: g.beat ?? 0, buyflag: g.buy ?? 0 }, "GodOfXingNuo_1");
  });
  world.xt(`${H}.GodOfXingNuo_3`, async (ctx) => {
    const o = await deps.load(ctx);
    const g = god(o);
    const i = Number(ctx.params.id);
    if (!(i in TUTELARY.eggs)) return ctx.reply({ res: 0 }, "GodOfXingNuo_3");
    if (((g.buy ?? 0) >> i) & 1) return ctx.reply({ res: -1 }, "GodOfXingNuo_3");
    if (!pay(ctx, o, TUTELARY.price)) return ctx.reply({ res: 0 }, "GodOfXingNuo_3");
    g.buy = (g.buy ?? 0) | (1 << i);
    const msgs = givePet(o, await deps.tables(), TUTELARY.eggs[i], deps.today());
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 1 }, "GodOfXingNuo_3");
  });
  addHandlerFight(world, "GodOfXingNuo", (ctx, owner, t) => {
    const o = owner as XingNuoOwner;
    const i = Number(ctx.params.id);
    if (!(i in TUTELARY.bosses)) return "这个挑战现在还不能进行哦！";
    if (count(kindsHad(o)) < TUTELARY.need) return "集齐4只星诺，才能召唤星诺守护神哦！";
    if (((god(o).beat ?? 0) >> i) & 1) return "你已经战胜它啦！";
    return {
      race: TUTELARY.bosses[i],
      level: TUTELARY.level,
      onWin: (w) => {
        const k = w as XingNuoOwner;
        const g = god(k);
        g.beat = (g.beat ?? 0) | (1 << i);
        return givePet(k, t, TUTELARY.eggs[i], deps.today());
      },
    };
  });
}
