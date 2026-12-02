// 缤纷泡泡节 (Children's Day 2011, 27 May – 2 June 2011) for the 2013 server: the era ChildsDayService
// (childsday/childsdayservice: its 缤纷泡泡节 icon and panel) and 哈哈泡泡街's 爱捉迷藏的小飞象
// (scene/hubblebubblestreet2: hidegame.HideGame, LittleElephant), HolidayExtension:
//
//   74_7_11 {}   -> {res}   hide games played today (LittleElephant: five a day, "child_notime" after)
//   74_7_12 {}   a hide game begun (ChildsDayService.addTimes; no answer is read)
//   74_7_13 {}   -> {res}   the 六一礼物 at home (小南姐姐's, 1 June 14:00–21:00): its panel
//        (childsday/childsres) is lost, so never
//   54_2 {raceId: 449, level: 16}   小飞象, found in the 60 seconds, to be caught
//        (HideGame.petfight: fightWithTaskPet(449, 16, true, true))
//
// The 2011 server is lost. RECONSTRUCTED: 小飞象 catchable once for each game begun (the room asks
// for it only when it is found in time).

import { addRobotCatch } from "./battle.ts";
import type { PetOwner } from "./pets.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";

export const CHILDSDAY = {
  /** LittleElephant: getHideGameTimes() >= 5 → "child_notime". */
  daily: 5,
  /** HideGame: pmid 449 at the level it asks. */
  pet: { race: 449, level: 16 },
};

export interface ChildsDayRec {
  day?: string;
  games?: number;
  /** A game begun whose 小飞象 has not been fought yet. */
  open?: boolean;
}
export interface ChildsDayOwner extends PetOwner {
  childsday?: ChildsDayRec;
}
export interface ChildsDayDeps {
  load(ctx: XtContext): Promise<ChildsDayOwner>;
  save(o: ChildsDayOwner): Promise<void>;
  today(): string;
}

export function installChildsDay(world: World, deps: ChildsDayDeps): void {
  const rec = (o: ChildsDayOwner) => {
    const r = (o.childsday ??= {});
    if (r.day !== deps.today()) {
      r.day = deps.today();
      r.games = 0;
    }
    return r;
  };
  world.xt(`${H}.74_7_11`, async (ctx) => {
    ctx.reply({ res: rec(await deps.load(ctx)).games ?? 0 }, "74_7_11");
  });
  world.xt(`${H}.74_7_12`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if ((r.games ?? 0) >= CHILDSDAY.daily) return;
    r.games = (r.games ?? 0) + 1;
    r.open = true;
    await deps.save(o);
  });
  world.xt(`${H}.74_7_13`, async (ctx) => {
    ctx.reply({ res: false }, "74_7_13");
  });
  addRobotCatch(world, CHILDSDAY.pet.race, async (_ctx, owner) => {
    const o = owner as ChildsDayOwner;
    const r = rec(o);
    if (!r.open) return undefined;
    r.open = false;
    await deps.save(o);
    return { level: CHILDSDAY.pet.level };
  });
}
