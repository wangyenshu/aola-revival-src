// 千年瑞兽 (新春, February 2013: activityres/activity130207/ruishou) for the 2013 server. "新年来临，象征吉祥
// 福气的传说圣兽——千年瑞兽偕同烈焰凤凰与七星神龙前来奥拉星贺岁！只要战胜瑞兽放出的三大试炼，就可以获得千年瑞兽
// 亚比蛋！" Three trials, each won in a fight or bought with 星币; then 召唤瑞兽 gives 小瑞兽's egg (1449, which grows
// into 千年瑞兽), once.
//   HolidayExtension RuiShou_1 {}    -> {flag}   bit 0 景星, 1 庆云, 2 祥焰 passed, bit 3 the egg taken
//   HolidayExtension RuiShou_2 {id}  -> {res}    the trial bought (星币: 景星 200, 庆云 150, 祥焰 100; res 1, 101
//                                                not enough 星币: the panel counts it passed whatever the answer)
//   HolidayExtension RuiShou_3 {}    -> {suc}    召唤瑞兽: the egg
//   54_22 {type: 99, handler "RuiShou", id}: the trial's 瑞兽, a win passes it
// The trials' 瑞兽 are 千年瑞兽 with the skills of the later table's battle rows (21450, 31450, 41450), which
// match the panel's words: 景星瑞兽 "集成了祥焰瑞兽和庆云瑞兽各自的优点，将火系和上古系的技能融合起来", 庆云瑞兽 "对
// 上古系技能的操纵出神入化，会清除对方的增益能力、恢复自己被削弱的能力等级", 祥焰瑞兽 "对火系技能的操纵出神入化，会
// 快速提升暴击，还会吸取体力值".
//
// The 2013 server is lost. RECONSTRUCTED: the 瑞兽's levels (祥焰 80, 庆云 90, 景星 100, by their 星币 prices).

import { addHandlerFight, type Msg } from "./battle.ts";
import { skillOf, type PetOwner, type PetTables } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";

const EXT = "HolidayExtension";

export const RUISHOU = {
  egg: 1449,
  race: 1450,
  /** By trial id (0 景星, 1 庆云, 2 祥焰): the 星币 price, the level, the battle row's skills. */
  trials: [
    { price: 200, level: 100, skills: [16279, 10292, 16278, 16280] },
    { price: 150, level: 90, skills: [16230, 16279, 16278, 16229] },
    { price: 100, level: 80, skills: [10007, 10292, 10293, 10017] },
  ],
  summonBit: 3,
};

export interface RuiShouOwner extends PetOwner {
  xingbi?: number;
  items?: Record<string, Record<string, number>>;
  /** 千年瑞兽: the panel's flag (bits 0–2 the trials passed, 3 the egg taken). */
  ruishou?: number;
}

export interface RuiShouDeps<O extends RuiShouOwner> {
  load: (ctx: XtContext) => Promise<O>;
  save: (o: O) => Promise<void>;
}

export function installRuiShou<O extends RuiShouOwner>(world: World, deps: RuiShouDeps<O>): void {
  const all = (1 << RUISHOU.trials.length) - 1;

  world.xt(`${EXT}.RuiShou_1`, async (ctx) => {
    const o = await deps.load(ctx);
    ctx.reply({ flag: o.ruishou ?? 0 }, "RuiShou_1");
  });

  world.xt(`${EXT}.RuiShou_2`, async (ctx) => {
    const o = await deps.load(ctx);
    const id = Number(ctx.params.id) | 0;
    const trial = RUISHOU.trials[id];
    if (!trial) return ctx.reply({ res: 0 }, "RuiShou_2");
    if ((o.ruishou ?? 0) & (1 << id)) return ctx.reply({ res: 1 }, "RuiShou_2");
    if ((o.xingbi ?? 0) < trial.price) return ctx.reply({ res: 101 }, "RuiShou_2");
    o.xingbi = (o.xingbi ?? 0) - trial.price;
    o.ruishou = (o.ruishou ?? 0) | (1 << id);
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    ctx.reply({ res: 1 }, "RuiShou_2");
  });

  world.xt(`${EXT}.RuiShou_3`, async (ctx) => {
    const o = await deps.load(ctx);
    const flag = o.ruishou ?? 0;
    if ((flag & all) !== all || flag & (1 << RUISHOU.summonBit)) return ctx.reply({ suc: false }, "RuiShou_3");
    o.ruishou = flag | (1 << RUISHOU.summonBit);
    const msgs: Msg[] = eggNow(o, RUISHOU.egg);
    await deps.save(o);
    for (const [cmd, body] of msgs) ctx.reply(body, cmd);
    ctx.reply({ suc: true }, "RuiShou_3");
  });

  addHandlerFight(world, "RuiShou", (ctx, _o, t: PetTables) => {
    const id = Number(ctx.params.id) | 0;
    const trial = RUISHOU.trials[id];
    if (!trial) return "这个挑战现在还不能进行哦！";
    return {
      race: RUISHOU.race,
      level: trial.level,
      adjust: (b) => void (b.wild.pet.skills = trial.skills.map((s) => skillOf(t, s))),
      onWin: (w) => {
        const r = w as RuiShouOwner;
        r.ruishou = (r.ruishou ?? 0) | (1 << id);
        return [];
      },
    };
  });
}
