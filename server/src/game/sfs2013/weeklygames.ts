// The games of the 奥拉周刊's pages (weekly/weekly<n>: 找不同 (game/differ, DifferGameBase), 涂色 and the
// 奖励 box of WeeklyGetBonusBase, 猜一猜 (game/guess, GuessGame)), OneOffExtension:
//   gainPaintGameBonus {wi}      -> {res, gf}   the issue's 奖励 once ("type:id:num;…": 101 经验, 100 晶币;
//        res false: "你已经拿过这一期的奖励了。")
//   cmdCheckPaintGameBonus {wi}  -> {res}   taken (the box hides)
//   setGuessGame {wi}            -> {res, gf}   the same for 猜一猜
// The 2013 server is lost. RECONSTRUCTED: the 奖励 (500 经验 for the first 亚比 and 300 晶币 an issue).

import { gainExp, type Msg } from "./battle.ts";
import type { PetOwner, PetTables } from "./pets.ts";
import type { World, XtContext } from "./server.ts";

const OO = "OneOffExtension";

export const WEEKLY_GAME = { exp: 500, coins: 300 };

export interface WeeklyGameOwner extends PetOwner {
  score?: number;
  /** The issues whose 奖励 was taken: "paint:<wi>", "guess:<wi>". */
  weeklyGames?: string[];
}
export interface WeeklyGameDeps {
  load(ctx: XtContext): Promise<WeeklyGameOwner>;
  save(o: PetOwner): Promise<void>;
  tables(): Promise<PetTables>;
}

export function installWeeklyGames(world: World, deps: WeeklyGameDeps): void {
  const prize = async (ctx: XtContext, cmd: string, key: string) => {
    const o = await deps.load(ctx);
    const taken = (o.weeklyGames ??= []);
    if (taken.includes(key)) return ctx.reply({ res: false }, cmd);
    taken.push(key);
    const msgs: Msg[] = [];
    const gf: string[] = [];
    const pet = o.pets?.[0];
    if (pet && pet.level < 100) {
      msgs.push(...gainExp(await deps.tables(), pet, WEEKLY_GAME.exp).msgs);
      gf.push(`101:0:${WEEKLY_GAME.exp}`);
    }
    o.score = (o.score ?? 0) + WEEKLY_GAME.coins;
    msgs.push(["onScoreUpdated", { score: o.score }]);
    gf.push(`100:0:${WEEKLY_GAME.coins}`);
    await deps.save(o);
    for (const [c, b] of msgs) ctx.reply(b, c);
    ctx.reply({ res: true, gf: gf.join(";") }, cmd);
  };
  const wi = (ctx: XtContext) => Math.trunc(Number(ctx.params.wi) || 0);
  world.xt(`${OO}.gainPaintGameBonus`, (ctx) => prize(ctx, "gainPaintGameBonus", `paint:${wi(ctx)}`));
  world.xt(`${OO}.setGuessGame`, (ctx) => prize(ctx, "setGuessGame", `guess:${wi(ctx)}`));
  world.xt(`${OO}.cmdCheckPaintGameBonus`, async (ctx) => {
    const o = await deps.load(ctx);
    ctx.reply({ res: (o.weeklyGames ?? []).includes(`paint:${wi(ctx)}`) }, "cmdCheckPaintGameBonus");
  });
}
