// 希望之神—奥天 (August 2013; its panel the copy of December 2015, activityres/activity130829/aotian) for the
// 2013 server, HolidayExtension: "通过两个实力认证的挑战，才可挑战奥天，战胜奥天就能获得它的亚比蛋噢！"
//   组队挑战: 帝刃 and 圣盾 together ("想要挑战师父，得先过我们这一关！"; "圣盾和帝刃非常强大噢！请与其他小奥拉组成两人或两人
//        以上的队伍再来挑战吧！": the panel asks a team of two or more, its leader starts the battle), or 120 星币;
//   单人挑战: 霸羽灵者 ("战胜我，你才有与奥天前辈一战的资格！"; not in a team), or 180 星币;
//   挑战奥天, once both are passed ("想要挑战奥天必须先通过前两个挑战噢！"): 奥天, or 250 星币 ("可以直接战胜奥天、获得
//        它的亚比蛋"): its egg (of 奥羽, 1715), once.
//   130830AT_panel {} -> {i}   the three passed, bit by bit (组队 1, 单人 2, 奥天 4)
//   130830AT_buy {index} -> {r}   one passed for 星币: 1, -1 你前面的还没通关, 101 星币不足
//   startFight(99, {handler}): "130830AT_brother" (a team's battle), "130830AT_fuse", "130830AT_at"
// The 2013 server is lost. RECONSTRUCTED: the four's levels (100: the panel shows none).

import { NOTE, addHandlerFight, addTeamFight, type Msg } from "./battle.ts";
import type { PetOwner } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";
import type { TeamSpec } from "./teambattle.ts";

const H = "HolidayExtension";

export const AOTIAN = {
  /** 帝刃 and 圣盾 (组队挑战). */
  brothers: [
    { race: 1680, level: 100 },
    { race: 1645, level: 100 },
  ],
  /** 霸羽灵者 (单人挑战). */
  fuse: { race: 1714, level: 100 },
  aotian: { race: 1716, level: 100 },
  egg: 1715,
  /** 星币 for each of the three. */
  prices: [120, 180, 250],
};

export interface AotianOwner extends PetOwner {
  items?: Record<string, Record<string, number>>;
  xingbi?: number;
  /** The three passed, bit by bit. */
  aotian?: number;
}
export interface AotianDeps {
  load(ctx: XtContext): Promise<AotianOwner>;
  save(o: PetOwner): Promise<void>;
}

const has = (o: AotianOwner, i: number) => (((o.aotian ?? 0) >> i) & 1) === 1;
const pass = (o: AotianOwner, i: number) => void (o.aotian = (o.aotian ?? 0) | (1 << i));

/** 奥天 passed: its egg (the battle's end tells it; a purchase's panel shows it itself). */
function aotianEgg(o: AotianOwner, note: boolean): Msg[] {
  pass(o, 2);
  const out = eggNow(o, AOTIAN.egg);
  if (note) out.push([NOTE, { text: "获得了奥天亚比蛋！", bn: { type: 5, id: AOTIAN.egg, num: 1 } }]);
  return out;
}

export function installAotian(world: World, deps: AotianDeps): void {
  world.xt(`${H}.130830AT_panel`, async (ctx) => {
    const o = await deps.load(ctx);
    ctx.reply({ i: o.aotian ?? 0 }, "130830AT_panel");
  });
  world.xt(`${H}.130830AT_buy`, async (ctx) => {
    const o = await deps.load(ctx);
    const index = Number(ctx.params.index) | 0;
    if (index < 0 || index > 2 || has(o, index)) return ctx.reply({ r: 0 }, "130830AT_buy");
    if (index === 2 && !(has(o, 0) && has(o, 1))) return ctx.reply({ r: -1 }, "130830AT_buy");
    const price = AOTIAN.prices[index];
    if ((o.xingbi ?? 0) < price) return ctx.reply({ r: 101 }, "130830AT_buy");
    o.xingbi = (o.xingbi ?? 0) - price;
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    const msgs = index === 2 ? aotianEgg(o, false) : (pass(o, index), []);
    await deps.save(o);
    for (const [c, b] of msgs) ctx.reply(b, c);
    ctx.reply({ r: 1 }, "130830AT_buy");
  });

  addTeamFight(world, "handler:130830AT_brother", (_ctx, owner): TeamSpec | string => {
    if (has(owner as AotianOwner, 0)) return "你已经战胜了帝刃和圣盾哦！";
    return {
      foes: AOTIAN.brothers.map((f) => ({ race: f.race, level: f.level })),
      asked: AOTIAN.brothers[0].race,
      onWin: (w) => (pass(w as AotianOwner, 0), []),
    };
  });
  addHandlerFight(world, "130830AT_fuse", async (_ctx, owner) => {
    if (has(owner as AotianOwner, 1)) return "你已经战胜了霸羽灵者哦！";
    return { ...AOTIAN.fuse, onWin: (w: PetOwner) => (pass(w as AotianOwner, 1), []) };
  });
  addHandlerFight(world, "130830AT_at", async (_ctx, owner) => {
    const o = owner as AotianOwner;
    if (!(has(o, 0) && has(o, 1))) return "想要挑战奥天必须先通过前两个挑战噢！";
    if (has(o, 2)) return "你已经战胜了奥天哦！";
    return { ...AOTIAN.aotian, onWin: (w: PetOwner) => (has(w as AotianOwner, 2) ? [] : aotianEgg(w as AotianOwner, true)) };
  });
}
