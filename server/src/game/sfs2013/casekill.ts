// 幻象格杀者 (September 2013: "抽取幻境，挑战幻象格杀者，第一次战胜获得亚比蛋！", 奥拉周刊 160's 热血战斗,
// which sends one to 主题公园) for the 2013 server, on its panel (activityres/activity130912/casekill/
// casekillpanel, opened by 幻象格杀者 itself in 幻象海底: ScenePatches) and HolidayExtension. Five 幻境, each beaten once; 战胜 1, 3 and 5 times brings
// 幻象格杀者's egg (1735), the 战术卡 格杀之刃 (66) and the 技能石 原界剥离 (855):
//   Killer_1 {}      -> {time, named, flag, bought}   the day's draws, the 幻境 drawn or chosen and not yet
//        fought (-1), the 幻境 beaten and the 奖励 bought (bit by bit)
//   Killer_4 {}      -> {id}   a draw: one of the 幻境 not yet beaten ("放弃就会浪费一次机会哦！")
//   Killer_2 {id}    -> {res}   that 幻境 chosen for 10 星币 ("只能指定一回合哦！")
//   Killer_3 {id}    -> {res}   a 奖励 bought: the egg for 200 星币, 格杀之刃 40, 原界剥离 60
//   startFight(99, {handler: "killer0913"}): 幻象格杀者 in the 幻境 drawn:
//     0 迷魂幻境: 玩家每五回合混乱一次，双攻+100     1 冰火幻境: 玩家每五回合受一次烧伤或冻伤，双防+100
//     2 青风幻境: 玩家每回合恢复体力50，双防等级+1   3 格杀幻境: 幻象格杀者攻击等级+2，特攻等级+2
//     4 风速幻境: 幻象格杀者速度等级+2，防御和特防等级-1
// The 2013 server is lost. RECONSTRUCTED: the day's draws (5), 幻象格杀者's level (Lv80), the 奖励 given
// at the win that reaches 1, 3 and 5 (as the panel's 战胜1/3/5次获得 and its films show them).

import { addHandlerFight, type Battle, type Msg } from "./battle.ts";
import type { PetOwner } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";
import type { StatKey } from "./skilltext.ts";

const H = "HolidayExtension";

export const CASE_KILL = {
  race: 1736,
  level: 80,
  draws: 5,
  choosePrice: 10,
  /** The 奖励 (战胜 1, 3, 5 times) and their prices. */
  egg: 1735,
  card: 66,
  stone: 855,
  wins: [1, 3, 5],
  prices: [200, 40, 60],
};

/** 格杀之刃 and 原界剥离 (the January 2013 tables lack them; the client's rows: LaterItems, LaterCards). */
export const CASE_KILL_ITEM_ROWS: Record<string, [number, number, number, number, number, string]> = {
  "855": [0, 0, 0, 9999, 0, "原界剥离技能石"],
};

export interface CaseKillRec {
  day?: string;
  drawn?: number;
  /** The 幻境 to fight (-1 none). */
  named?: number;
  flag?: number;
  bought?: number;
}
export interface CaseKillOwner extends PetOwner {
  items?: Record<string, Record<string, number>>;
  xingbi?: number;
  caseKill?: CaseKillRec;
}
export interface CaseKillDeps {
  load(ctx: XtContext): Promise<CaseKillOwner>;
  save(o: PetOwner): Promise<void>;
  today(): string;
  rng?: () => number;
}

const bits = (n: number) => [0, 1, 2, 3, 4].filter((i) => (n >> i) & 1).length;

/** A 奖励 given: the egg (bag of eggs), the card (8) or the stone (2); its replies. */
function prize(o: CaseKillOwner, i: number): Msg[] {
  if (i === 0) return eggNow(o, CASE_KILL.egg);
  const [type, id] = i === 1 ? ["8", CASE_KILL.card] : ["2", CASE_KILL.stone];
  const b = ((o.items ??= {})[type] ??= {});
  b[String(id)] = Math.min(9999, (b[String(id)] ?? 0) + 1);
  return [["onAmountUpdated", { amount: `${type}_${id}_0_1` }]];
}

export function installCaseKill(world: World, deps: CaseKillDeps): void {
  const rng = deps.rng ?? Math.random;
  const rec = (o: CaseKillOwner) => {
    const r = (o.caseKill ??= {});
    if (r.day !== deps.today()) {
      r.day = deps.today();
      r.drawn = 0;
    }
    r.named ??= -1;
    return r;
  };
  const left = (r: CaseKillRec) => Math.max(0, CASE_KILL.draws - (r.drawn ?? 0));

  world.xt(`${H}.Killer_1`, async (ctx) => {
    const r = rec(await deps.load(ctx));
    ctx.reply({ time: left(r), named: r.named, flag: r.flag ?? 0, bought: r.bought ?? 0 }, "Killer_1");
  });
  world.xt(`${H}.Killer_4`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const open = [0, 1, 2, 3, 4].filter((i) => !(((r.flag ?? 0) >> i) & 1));
    if (left(r) <= 0 || !open.length) return ctx.reply({ id: -1 }, "Killer_4");
    r.drawn = (r.drawn ?? 0) + 1;
    r.named = open[Math.floor(rng() * open.length)];
    await deps.save(o);
    ctx.reply({ id: r.named }, "Killer_4");
  });
  world.xt(`${H}.Killer_2`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const id = Math.trunc(Number(ctx.params.id));
    if (!(id >= 0 && id <= 4) || ((r.flag ?? 0) >> id) & 1) return ctx.reply({ res: 0 }, "Killer_2");
    if ((o.xingbi ?? 0) < CASE_KILL.choosePrice) return ctx.reply({ res: 101 }, "Killer_2");
    o.xingbi = (o.xingbi ?? 0) - CASE_KILL.choosePrice;
    r.named = id;
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    ctx.reply({ res: 1 }, "Killer_2");
  });
  world.xt(`${H}.Killer_3`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const i = Math.trunc(Number(ctx.params.id));
    const price = CASE_KILL.prices[i];
    if (price === undefined || ((r.bought ?? 0) >> i) & 1) return ctx.reply({ res: 0 }, "Killer_3");
    if ((o.xingbi ?? 0) < price) return ctx.reply({ res: 101 }, "Killer_3");
    o.xingbi = (o.xingbi ?? 0) - price;
    r.bought = (r.bought ?? 0) | (1 << i);
    const msgs = prize(o, i);
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    for (const [c, b] of msgs) ctx.reply(b, c);
    ctx.reply({ res: 1 }, "Killer_3");
  });

  const both = (a: StatKey, b: StatKey) => [a, b] as StatKey[];
  addHandlerFight(world, "killer0913", async (_ctx, owner) => {
    const o = owner as CaseKillOwner;
    const r = rec(o);
    const id = r.named ?? -1;
    if (!(id >= 0 && id <= 4)) return "先抽取幻境吧！";
    r.named = -1;
    await deps.save(o);
    const mine = (b: Battle, u: { stats: StatKey[]; delta: number; flat?: boolean }) => ((b.bagUp ??= [])[b.mine.slot] = [u]);
    const spec = {
      race: CASE_KILL.race,
      level: CASE_KILL.level,
      boss: id === 0 ? { statusEvery: { every: 5, statuses: ["混乱" as const] } }
        : id === 1 ? { statusEvery: { every: 5, statuses: ["烧伤" as const, "冰冻" as const] } }
        : id === 2 ? { mineHeal: 50 }
        : undefined,
      adjust: (b: Battle) => {
        if (id === 0) mine(b, { stats: both("atk", "satk"), delta: 100, flat: true });
        else if (id === 1) mine(b, { stats: both("def", "sdef"), delta: 100, flat: true });
        else if (id === 2) mine(b, { stats: both("def", "sdef"), delta: 1 });
        else if (id === 3) b.wild.stages.atk += 2, b.wild.stages.satk += 2;
        else {
          b.wild.stages.spd += 2;
          b.wild.stages.def -= 1;
          b.wild.stages.sdef -= 1;
        }
      },
      onWin: (w: PetOwner) => {
        const rw = rec(w as CaseKillOwner);
        if (((rw.flag ?? 0) >> id) & 1) return [];
        rw.flag = (rw.flag ?? 0) | (1 << id);
        const k = CASE_KILL.wins.indexOf(bits(rw.flag));
        return k >= 0 && !(((rw.bought ?? 0) >> k) & 1) ? prize(w as CaseKillOwner, k) : [];
      },
    };
    return spec;
  });
}
