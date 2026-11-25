// What the story quests of the later areas ask of the server beyond the task commands (their scripts
// are the uploads of 2017–18, tasks.ts runs the quests):
//
// 天启之心's quests (诸神黄昏 4392, 光与影的英雄 4401, 再见！西泽尔！ 4410), HolidayExtension:
//   141010Task_get {}    -> {v}     where the 光明 / 黑暗 scale stands: the frame of their choice panel,
//                                   1 光明 to 11 黑暗 (each 光明 answer moves it three to the light, each
//                                   黑暗 one one to the dark); 0 not yet chosen (the middle, 6)
//   141010Task_set {v}   -> {}      keep it
//   141024MLT_getcloth {} -> {suc, bn}   the clothes 再见！西泽尔！ ends on (the later activity's), not in
//                                   the 2013 tables: suc false, and the quest closes its panel and goes on
//
// The 2013 server is lost (and so is the 2014 one, whose quests these re-issue): RECONSTRUCTED.

import type { World, XtContext } from "./server.ts";

export interface LaterQuestOwner {
  /** 天启之心's 光明 / 黑暗 scale (141010Task). */
  apocScale?: number;
}
export interface LaterQuestDeps {
  load(ctx: XtContext): Promise<LaterQuestOwner>;
  save(o: LaterQuestOwner): Promise<void>;
}

const H = "HolidayExtension";
/** The frames of the scale the panel shows (1 光明 … 11 黑暗). */
export const SCALE = { min: 0, max: 11 };

export function installLaterQuests(world: World, deps: LaterQuestDeps): void {
  world.xt(`${H}.141010Task_get`, async (ctx) => {
    ctx.reply({ v: (await deps.load(ctx)).apocScale ?? 0 }, "141010Task_get");
  });
  world.xt(`${H}.141010Task_set`, async (ctx) => {
    const o = await deps.load(ctx);
    const v = Math.trunc(Number(ctx.params.v));
    if (Number.isFinite(v) && v >= SCALE.min && v <= SCALE.max) {
      o.apocScale = v;
      await deps.save(o);
    }
    ctx.reply({}, "141010Task_set");
  });
  world.xt(`${H}.141024MLT_getcloth`, async (ctx) => {
    ctx.reply({ suc: false, bn: [] }, "141024MLT_getcloth");
  });
}
