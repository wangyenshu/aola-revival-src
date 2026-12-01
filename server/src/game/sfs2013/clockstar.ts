// 泽时进化 of 时钟大殿 (scene/clockstar3, an era scene: EvolutionFight, and its panel
// activityres/clockstar/fixclockevolution, YiShiEvolutionPanel). The three 钟 (btnClock0–2) stay
// unclickable until the server says which are fixed:
//
//   PeriodicActiveExtension zb-1 {} -> {fl}      fl: the clocks fixed, one bit each (1, 2, 4)
//   zb-2 {id}                                    clock id fixed: after a win over the 通灵巫师 the
//                                                clock calls (fightWithTaskPet 30869, Lv30/45/60)
//   zb-3 {} -> {res, pid, raceId}                the three fixed: the first 亚比, a 泽秒 (913), becomes
//                                                泽时 (915) at Lv1, its 学习力 cleared ("泽秒进化为泽时后，
//                                                等级会变成1，学习力也会清零"); the clocks start again
//                                                (the scene's YimiaoEvolution makes them clickable)
//
// The 2013 server is lost: the commands are the scene's and the panel's, the rules their words
// (RECONSTRUCTED: the fix counts only on a win of the session's own, wins.ts).
//
// 泽分进化 (game/flygame, 飞越时间海, its 进化泽分模式 for a first 亚比 泽秒; the file is a later copy):
// "完成游戏分数越高进化泽分机会越大，3000分以上则一定会进化成泽分。进化后等级，学习力清空。" The game
// rolls the chance at its end (the copy, which had dropped the roll, gets it back: patch_scripts.py
// flygame) and, the roll won, plays the evolution and sends
//
//   PetExtension2 54e_1 {pid, t: 1} -> 54e_1 {res, pid, raceId}   the first 亚比, a 泽秒: noted; its
//                                                answer only makes the game show the 亚比 afterwards
//
// then its score (ScoreManager.increaseScore, gameFlyGame). With that score, ZEFEN_SCORE or more,
// within ZEFEN_WAIT, the noted 泽秒 (still the first 亚比) becomes 泽分 (914) at Lv1, its 学习力
// cleared, as 泽秒 becomes 泽时 here (zefenScore, called by the score's handler). Anything else
// asked of 54e_1 goes on to the handlers installed before.

import { inFight } from "./fighting.ts";
import type { World, XtContext } from "./server.ts";
import { detailOf, followVar, learntFor, skillOf, speciesOf, statsOf, type PetOwner, type PetRecord, type PetTables } from "./pets.ts";
import { skillsAt } from "./pmdata.ts";
import { takeWin } from "./wins.ts";

export const ZEMIAO = 913;
export const ZESHI = 915;
export const ZEFEN = 914;
/** 飞越时间海's name in its scores (endGame's gameName). */
export const FLY_GAME = "gameFlyGame";
/** The least score of a finished game that may bring 泽分 (its help: 1000 a chance, 3000 sure). */
export const ZEFEN_SCORE = 1000;
/** From the evolution asked to the game's score (the film between, a few seconds). */
export const ZEFEN_WAIT = 5 * 60_000;
/** The 通灵巫师 each clock calls. */
export const CLOCK_FOE = 30869;
export const CLOCKS = 3;
const ALL = (1 << CLOCKS) - 1;
const EXT = "PeriodicActiveExtension";

export interface ClockOwner extends PetOwner {
  /** 时钟大殿's clocks fixed (bits). */
  clockFix?: number;
  followPet?: number;
  /** 泽分进化 asked (54e_1 of 飞越时间海): the 泽秒 and when, till the game's score comes. */
  zefenAsk?: { pid: number; at: number };
}

export interface ClockDeps<O extends ClockOwner> {
  load: (ctx: XtContext) => Promise<O>;
  save: (o: O) => Promise<void>;
  tables: () => Promise<PetTables>;
  now?: () => number;
}

/** A 泽秒 becomes race (泽时, 泽分) at Lv1, its 学习力 cleared, with the skills of that level. */
export function evolveAtOne(pet: PetRecord, race: number, t: PetTables): boolean {
  const sp = speciesOf(t, race);
  if (!sp) return false;
  pet.race = race;
  pet.level = 1;
  pet.exp = 0;
  pet.ev = [0, 0, 0, 0, 0, 0];
  pet.fixed = undefined;
  pet.buff = undefined;
  if (sp.learn.length) {
    pet.skills = skillsAt(sp, 1).map((id) => skillOf(t, id));
    pet.learned = learntFor(t, race, 1, pet.skills);
  }
  pet.hp = statsOf(pet, t)[0];
  return true;
}

/**
 * 飞越时间海's score (ScoreManager.increaseScore): a 泽分进化 asked of it in time, the score
 * ZEFEN_SCORE or more, and the 泽秒 still the first 亚比: it becomes 泽分 (the client told, as zb-3
 * tells it). Whatever the score, the ask is spent. True when the record changed (to be saved).
 */
export function zefenScore<O extends ClockOwner>(world: World, ctx: XtContext, o: O, t: PetTables, game: string, points: number, now: number): boolean {
  const ask = o.zefenAsk;
  if (!ask || game !== FLY_GAME) return false;
  o.zefenAsk = undefined;
  const pet = o.pets?.[0];
  if (now - ask.at > ZEFEN_WAIT || now < ask.at || points < ZEFEN_SCORE || !pet || pet.id !== ask.pid || pet.race !== ZEMIAO) return true;
  if (inFight(world, o.id ?? -1) || !evolveAtOne(pet, ZEFEN, t)) return true;
  if (o.followPet === pet.id) world.setUserVarOnce(ctx.session, "p", followVar(pet));
  ctx.reply({ pm: detailOf(pet, o, t) }, "2211");
  return true;
}

export function installClockStar<O extends ClockOwner>(world: World, deps: ClockDeps<O>): void {
  world.xt(`${EXT}.zb-1`, async (ctx) => {
    const o = await deps.load(ctx);
    ctx.reply({ fl: (o.clockFix ?? 0) & ALL });
  });
  world.xt(`${EXT}.zb-2`, async (ctx) => {
    const id = Number(ctx.params.id);
    const o = await deps.load(ctx);
    if (!Number.isInteger(id) || id < 0 || id >= CLOCKS) return ctx.reply({ res: 0, fl: o.clockFix ?? 0 });
    // A win over the clock's 通灵巫师 in 时钟大殿, fresh, taken.
    if (!takeWin(ctx.session, (w) => w.id === CLOCK_FOE && w.scene === "clockstar3")) return ctx.reply({ res: 0, fl: o.clockFix ?? 0 });
    o.clockFix = ((o.clockFix ?? 0) | (1 << id)) & ALL;
    await deps.save(o);
    ctx.reply({ res: 1, fl: o.clockFix });
  });
  world.xt(`${EXT}.zb-3`, async (ctx) => {
    const o = await deps.load(ctx);
    const pet = o.pets?.[0];
    if (((o.clockFix ?? 0) & ALL) !== ALL || !pet || pet.race !== ZEMIAO || inFight(world, o.id ?? -1)) return ctx.reply({ res: 1 });
    const t = await deps.tables();
    if (!evolveAtOne(pet, ZESHI, t)) return ctx.reply({ res: 1 });
    o.clockFix = 0;
    await deps.save(o);
    if (o.followPet === pet.id) world.setUserVarOnce(ctx.session, "p", followVar(pet));
    ctx.reply({ pm: detailOf(pet, o, t) }, "2211");
    ctx.reply({ res: 0, pid: pet.id, raceId: pet.race });
  });

  // 泽分进化 asked by 飞越时间海 (see above): noted for its score; any other 54e_1 goes on.
  const before = world.handlers?.get("PetExtension2.54e_1");
  world.xt("PetExtension2.54e_1", async (ctx, cmd) => {
    const o = await deps.load(ctx);
    const pet = o.pets?.[0];
    if (Number(ctx.params.t) !== 1 || !pet || pet.id !== Number(ctx.params.pid) || pet.race !== ZEMIAO) {
      return before ? before(ctx, cmd) : ctx.reply({ res: 1 }, "54e_1");
    }
    if (inFight(world, o.id ?? -1)) return ctx.reply({ res: 1 }, "54e_1");
    o.zefenAsk = { pid: pet.id, at: deps.now?.() ?? Date.now() };
    await deps.save(o);
    ctx.reply({ res: 0, pid: pet.id, raceId: pet.race }, "54e_1");
  });
}
