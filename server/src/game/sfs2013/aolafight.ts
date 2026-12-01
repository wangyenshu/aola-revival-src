// 达斯特要塞 (the rooms of 奥拉大战, June 2011: scene/aolafight1–10, 奥拉大战遗址 to 要塞核心遗址) for the 2013
// server. The January 2013 config keeps eight of its rooms and leaves out the entrance and the core with
// the galaxy and its map entry; the revival reaches it from 堡垒外沿 (ScenePatches). Its rooms ask the
// SundriesExtension:
//
//   70_15 {}      -> {res}   奥拉大战遗址: true once its film (aolafight/firstmovie) was shown
//   70_16 {}                 the film shown
//   70_17 {id}    -> {res}   true when the room's game was played today: 1 the 拼图游戏 of 可帕斯基地遗址
//        (aolafight4), 2 the 实验室用品 of 实验室遗址 (aolafight7); no answer while the room's 实验室用品 is a
//        quest's (扑朔迷离的地图, 974–976: its own script opens the cupboard), so the room's game stays shut
//   70_18 {id}               the game done: "获得经验" 1000 (拼图) and 2000 (实验室) for the first 亚比
//   70_19 {}      -> {st}    珠宝室遗址's (aolafight6) five 金块, "0,1,0,0,0": 0 still there
//   70_20 {pl}               one taken: 200 晶币 (the room's showGettedMoneyPanel(200))
//
// The 2011 server is lost. RECONSTRUCTED: the games once a day and the 金块 back each day.

import { gainExp, type Msg } from "./battle.ts";
import type { PetOwner, PetTables } from "./pets.ts";
import type { World, XtContext } from "./server.ts";

const S = "SundriesExtension";

export const AOLAFIGHT = {
  /** The rooms' games (70_17 id): the experience the room shows for each. */
  gameExp: { 1: 1000, 2: 2000 } as Record<number, number>,
  /** 珠宝室遗址's 金块 and the 晶币 each. */
  gold: 5,
  goldMoney: 200,
};

export interface AolaFightRec {
  seen?: boolean;
  /** The day each game was played. */
  played?: Record<string, string>;
  /** The day of the 金块 taken, and which (bits). */
  goldDay?: string;
  gold?: number;
}
export interface AolaFightOwner extends PetOwner {
  score?: number;
  aolafight?: AolaFightRec;
}
export interface AolaFightDeps<O extends AolaFightOwner> {
  load(ctx: XtContext): Promise<O>;
  save(o: O): Promise<void>;
  tables(): Promise<PetTables>;
  today(): string;
  /** The room's game `id` belongs to a quest step being done: 70_17 gets no answer. */
  questBusy?(o: O, id: number): boolean;
}

export function installAolaFight<O extends AolaFightOwner>(world: World, deps: AolaFightDeps<O>): void {
  const rec = (o: O) => (o.aolafight ??= {});
  const gold = (o: O) => {
    const r = rec(o);
    if (r.goldDay !== deps.today()) {
      r.goldDay = deps.today();
      r.gold = 0;
    }
    return r;
  };

  world.xt(`${S}.70_15`, async (ctx) => {
    ctx.reply({ res: !!rec(await deps.load(ctx)).seen }, "70_15");
  });
  world.xt(`${S}.70_16`, async (ctx) => {
    const o = await deps.load(ctx);
    if (rec(o).seen) return;
    rec(o).seen = true;
    await deps.save(o);
  });
  world.xt(`${S}.70_17`, async (ctx) => {
    const o = await deps.load(ctx);
    if (deps.questBusy?.(o, Number(ctx.params.id) | 0)) return;
    const r = rec(o);
    ctx.reply({ res: r.played?.[String(Number(ctx.params.id) | 0)] === deps.today() }, "70_17");
  });
  world.xt(`${S}.70_18`, async (ctx) => {
    const o = await deps.load(ctx);
    const id = Number(ctx.params.id) | 0;
    const exp = AOLAFIGHT.gameExp[id];
    const r = rec(o);
    if (!exp || r.played?.[String(id)] === deps.today()) return;
    (r.played ??= {})[String(id)] = deps.today();
    const msgs: Msg[] = o.pets?.[0] ? gainExp(await deps.tables(), o.pets[0], exp).msgs : [];
    await deps.save(o);
    for (const [c, b] of msgs) ctx.reply(b, c);
  });
  world.xt(`${S}.70_19`, async (ctx) => {
    const r = gold(await deps.load(ctx));
    const st = Array.from({ length: AOLAFIGHT.gold }, (_, i) => ((r.gold ?? 0) >> i) & 1);
    ctx.reply({ st: st.join(",") }, "70_19");
  });
  world.xt(`${S}.70_20`, async (ctx) => {
    const o = await deps.load(ctx);
    const pl = Number(ctx.params.pl);
    const r = gold(o);
    if (!Number.isInteger(pl) || pl < 0 || pl >= AOLAFIGHT.gold || ((r.gold ?? 0) >> pl) & 1) return;
    r.gold = (r.gold ?? 0) | (1 << pl);
    o.score = (o.score ?? 0) + AOLAFIGHT.goldMoney;
    await deps.save(o);
    ctx.reply({ score: o.score }, "onScoreUpdated");
  });
}
