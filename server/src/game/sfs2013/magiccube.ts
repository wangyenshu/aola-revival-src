// 魔方迷宫 (哈米's maze of 2011–12, 挑战平台 → 魔方迷宫 cubemansion) for the 2013 server. The client is the
// era's: the room's 进入魔方迷宫 opens mazecube/mazecube_entry (LevelSelectPanel), the maze is
// mazecube/mazecubemain (MazeCubeService, of December 2012) in the room mazecube, and its rules are
// mazecube/mazecube_intro's six pages. MagicCubicExtension (mmo.framework.comm.MazeCommonClient,
// mmo.mazecube.client.MazeCubeClient):
//
//   90_5 {}               -> {max, cur}   the deepest 宫 reached and the one the player is at (its
//        继续挑战); the panel offers 第1宫, 第11宫 … up to the tens of max
//   90_1 {floor}          -> {suc}   enter at that 宫 (0: 继续挑战, where the player is)
//   90_2 {}               -> {floor, info}   the 宫's nine 方块, "red,green,blue,white,yellow,orange"
//        counts (RandomCubeStep shows them, then turns them over)
//   90_3 {index}          -> {color, raceId, canCatch}   a 方块 chosen; 白色 is nothing, choose again
//   90_4 {index, raceId}  what the 方块 does: 绿色 "直接进入下一层迷宫", 红色 "直接退回上一层迷宫",
//        蓝色 "获得丰富礼盒" (-> {bn}), 黄色 "接受激烈的亚比对战" and 橙色 "会有珍贵的亚比出现" (the
//        battle, PetFightService.fightInMagicCubic); a battle won is the next 宫, one lost leaves the maze
//
// The 2012 server is lost. From what survives:
// - the intro's rules (above; "越进入迷宫的深处，挑战难度就会越来越高哦，当然奖励也会越丰富"; "当你选中
//   橙色方格时，有可能会遇到稀有亚比哦，抓紧机会捕捉它们吧"; "红发战灵现身，突破魔方迷宫30层后就有机会遇到它");
// - 4399's video 奥拉星刷丁丁 (魔方 第31宫): the 31st 宫's nine 方块 (2 红, 1 绿, 2 蓝, 3 黄, 1 橙), 红发战灵
//   Lv70 behind its 橙色方块, and a win over it bringing "它的亚比蛋" (红发战灵亚比蛋, which hatches 丁丁).
// RECONSTRUCTED: the 方块 of the other 宫 (by tens, toward the 31st's), the levels (8 + 2 a 宫: Lv70 at
// the 31st), the 黄色 亚比 (the world's common wild 亚比), the 橙色 ones (the rare 亚比 of the era's rare
// panels, sceneres/rarepetpanel, to be caught; from the 31st 宫 红发战灵 half the time), the 礼盒 (晶币
// and 经验 by the 宫). Not here: the intro's 胜利奖章 and their 兑换 (its panel, arena/arenaexchange, is lost).

import { addActFight, gainExp, type Msg } from "./battle.ts";
import { tallyTold } from "./tally.ts";
import type { PetOwner, PetTables } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";

const X = "MagicCubicExtension";

export const RED = 0;
export const GREEN = 1;
export const BLUE = 2;
export const WHITE = 3;
export const YELLOW = 4;
export const ORANGE = 5;

/** The 54_22 type the maze's battles take inside the server (no client sends it). */
export const CUBE_FIGHT = 9090;

export const CUBE = {
  /** 红发战灵, from the 31st 宫 (the intro's "突破魔方迷宫30层后"). */
  redHair: { race: 397, egg: 395, from: 31 },
  /** The rare 亚比 of sceneres/rarepetpanel: 原子, 月鸟, 绅士企鹅, 托比, 丑小鸭, 小磁狗, 小海兽, 小星猴. */
  rares: [510, 437, 253, 379, 674, 337, 708, 507],
};

/** The nine 方块 of a 宫: counts of 红, 绿, 蓝, 白, 黄, 橙 (the 31st as the video shows it). */
export function cubeCounts(floor: number): number[] {
  if (floor <= 10) return [1, 2, 2, 2, 2, 0];
  if (floor <= 20) return [1, 2, 2, 1, 2, 1];
  if (floor <= 30) return [2, 1, 2, 1, 2, 1];
  return [2, 1, 2, 0, 3, 1];
}

/** A 宫's 亚比 level (Lv70 at the 31st, where the video meets 红发战灵). */
export const cubeLevel = (floor: number): number => Math.max(5, Math.min(100, 8 + 2 * floor));

export interface CubeFloor {
  n: number;
  tiles: number[];
  races: number[];
  /** The 方块 chosen (not white), and whether its battle may be fought now. */
  picked?: number;
  fight?: boolean;
}
export interface CubeRec {
  max?: number;
  cur?: number;
  floor?: CubeFloor;
}
export interface CubeOwner extends PetOwner {
  magiccube?: CubeRec;
  score?: number;
  items?: Record<string, Record<string, number>>;
}
export interface CubeDeps {
  load(ctx: XtContext): Promise<CubeOwner>;
  save(o: CubeOwner): Promise<void>;
  tables(): Promise<PetTables>;
  /** The world's wild 亚比 by room (revival/wildpets.json). */
  wild(): Promise<Record<string, { raceId: number; common?: number }[]>>;
  rng?: () => number;
}

export function installMagicCube(world: World, deps: CubeDeps): void {
  const rng = deps.rng ?? Math.random;
  const pick = <T>(a: T[]): T => a[Math.floor(rng() * a.length)];
  const rec = (o: CubeOwner) => {
    const r = (o.magiccube ??= {});
    r.max = Math.max(1, r.max ?? 1);
    r.cur = Math.max(1, r.cur ?? 1);
    return r;
  };
  const commons = async (): Promise<number[]> => {
    const t = await deps.tables();
    const ids = new Set<number>();
    for (const list of Object.values(await deps.wild())) for (const w of list) if (w.common && t.species[String(w.raceId)]) ids.add(w.raceId);
    return [...ids].sort((a, b) => a - b);
  };
  const makeFloor = async (n: number): Promise<CubeFloor> => {
    const tiles: number[] = [];
    cubeCounts(n).forEach((c, color) => {
      for (let i = 0; i < c; i++) tiles.push(color);
    });
    for (let i = tiles.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
    }
    const pool = await commons();
    const races = tiles.map((c) => {
      if (c === YELLOW) return pool.length ? pick(pool) : 1;
      if (c === ORANGE) return n >= CUBE.redHair.from && rng() < 0.5 ? CUBE.redHair.race : pick(CUBE.rares);
      return 0;
    });
    return { n, tiles, races };
  };
  // Leaving a 宫 for another: the next one is laid out when it is asked for.
  const goTo = (r: CubeRec, n: number) => {
    r.cur = Math.max(1, n);
    r.max = Math.max(r.max ?? 1, r.cur);
    delete r.floor;
  };

  world.xt(`${X}.90_5`, async (ctx) => {
    const r = rec(await deps.load(ctx));
    ctx.reply({ max: r.max, cur: r.cur }, "90_5");
  });
  world.xt(`${X}.90_1`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const asked = Number(ctx.params.floor) | 0;
    // 继续挑战 (0), or a 宫 the panel offers: 1, 11, 21 … up to the deepest reached.
    if (asked !== 0 && (asked < 1 || asked > r.max! || (asked - 1) % 10 !== 0)) return ctx.reply({ suc: false }, "90_1");
    goTo(r, asked === 0 ? r.cur! : asked);
    await deps.save(o);
    ctx.reply({ suc: true }, "90_1");
  });
  world.xt(`${X}.90_2`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if (!r.floor || r.floor.n !== r.cur || r.floor.picked !== undefined) r.floor = await makeFloor(r.cur!);
    await deps.save(o);
    ctx.reply({ floor: r.cur, info: cubeCounts(r.cur!).join(",") }, "90_2");
  });
  world.xt(`${X}.90_3`, async (ctx) => {
    const o = await deps.load(ctx);
    const f = rec(o).floor;
    const i = Number(ctx.params.index) | 0;
    if (!f || i < 0 || i > 8 || f.picked !== undefined) return ctx.reply({ color: WHITE, raceId: 0, canCatch: false }, "90_3");
    const color = f.tiles[i];
    if (color !== WHITE) {
      f.picked = i;
      f.fight = color === YELLOW || color === ORANGE;
    }
    await deps.save(o);
    ctx.reply({ color, raceId: f.races[i], canCatch: color === ORANGE && f.races[i] !== CUBE.redHair.race }, "90_3");
  });
  world.xt(`${X}.90_4`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const f = r.floor;
    const i = Number(ctx.params.index) | 0;
    if (!f || f.picked !== i) return;
    const color = f.tiles[i];
    if (color === YELLOW || color === ORANGE) {
      const h = world.handlers.get("PetExtension.54_22");
      // As PetExtension 54_22 (its {res} answered as 54_22, which no one here waits for), then 2303 …
      const as5422: XtContext = { ...ctx, params: { type: CUBE_FIGHT }, reply: (b, c) => ctx.reply(b, c ?? "54_22") };
      return void (await h?.(as5422, "54_22"));
    }
    if (color === GREEN) goTo(r, r.cur! + 1);
    else if (color === RED) goTo(r, r.cur! - 1);
    else if (color === BLUE) {
      const n = r.cur!;
      const msgs: Msg[] = [];
      const bn: { type: number; id: number; num: number }[] = [];
      const money = 50 + 10 * n;
      o.score = (o.score ?? 0) + money;
      msgs.push(["onScoreUpdated", { score: o.score }]);
      bn.push({ type: 100, id: -1, num: money });
      const pet = (o.pets ?? [])[0];
      if (pet && pet.level < 100) {
        const exp = 100 + 30 * n;
        msgs.push(...gainExp(await deps.tables(), pet, exp).msgs);
        bn.push({ type: 101, id: -1, num: exp });
      }
      goTo(r, n + 1);
      await deps.save(o);
      for (const [c, b] of msgs) ctx.reply(b, c);
      return ctx.reply({ bn }, "90_4");
    }
    await deps.save(o);
  });
  // The 黄色 and 橙色 方块's battle (90_4 sends it here): the 亚比 the 方块 showed, at the 宫's level.
  addActFight(world, CUBE_FIGHT, async (_ctx, owner) => {
    const o = owner as CubeOwner;
    const r = rec(o);
    const f = r.floor;
    if (!f || f.picked === undefined || !f.fight) return "这个挑战现在还不能进行哦！";
    const race = f.races[f.picked];
    const orange = f.tiles[f.picked] === ORANGE;
    f.fight = false;
    await deps.save(o);
    const n = r.cur!;
    return {
      race,
      level: cubeLevel(n),
      catchable: orange && race !== CUBE.redHair.race,
      onWin: (w) => {
        const wr = rec(w as CubeOwner);
        goTo(wr, n + 1);
        // Counted (海盗王的试炼's 在魔方迷宫战胜任意5只亚比: hdwdsl.ts).
        const told = tallyTold(world, w, "cube");
        // 红发战灵 brings its 亚比蛋 (4399's video: "打败后就可以获得它的亚比蛋咯").
        return [...(race === CUBE.redHair.race ? eggNow(w as CubeOwner, CUBE.redHair.egg) : []), ...told];
      },
      onLose: (w) => {
        delete rec(w as CubeOwner).floor;
        return [];
      },
    };
  });
}
