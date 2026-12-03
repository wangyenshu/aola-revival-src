// 光翼联盟's 联盟挑战回归 (December 2013: activityres/activity131205/leaguechallengeback, its entrance
// opened by the room's button after 帝刃的净化's first film, "组队状态下不能进入联盟挑战回归活动哦！") for the
// 2013 server: three challenges come back, each on its own panel and HolidayExtension.
//
// 永夜公主再现 夜兰的试炼 (yelanchallenge, of 19 December 2013): 夜兰 Lv100 ("首次战胜夜兰，即可获得夜兰亚
// 比蛋！再次战胜夜兰还可以获得技能石——永夜轮舞曲！"), or each for 星币 (价格 160 and 40):
//   Z-YeLan-1 {} -> {be, buy, bs, decr}   the wins (0, 1, 2: the egg had, the stone had), the egg and
//        the stone had (won or bought), 夜兰 lowered by its 心愿 (the panel no longer offers them: 0)
//   Z-YeLan-4 {} -> {buy}   夜兰亚比蛋 (of 小兰, 1168) for 160 星币: 1, or 101 星币不足
//   Z-YeLan-5 {} -> {buy}   永夜轮舞曲 (935, 夜兰专属技能石) for 40 星币
//   Z-YeLan-3 {type}        a 心愿 done (sent by the entrance once 光翼传说 (3983) is done; not kept)
//   startFight(99, {handler: "holiday.ZombieYL"})
// 啸天侠 (xiaotianxiachallenge): "首次战胜啸天侠，即可获得啸天侠亚比蛋 再次战胜120级啸天侠还可以获得技能石",
// LV.100 then LV.120, or each for 星币 (价格 199 and 50):
//   skyroarknight-0 {} -> {be, buy, bs}
//   skyroarknight-1 {id} -> {buyR}   id 0 啸天侠亚比蛋 (of 啸天小子, 1529), 1 七重天堂 (762)
//   startFight(99, {handler: "holiday.SkyRoarKnight"})
// 帝刃的净化 (activity130808/swordchallenge, of August 2013; the entrance's 战斗大师): "挑战黑化帝刃，积累
// 大量净化能量！每日祈祷和挑战小刃也能积累净化能量！当净化能量积累满200点，获得小刃亚比蛋", 帝刃 +60,
// 小刃 +25, 每日祈祷 +15, once a day each; "每1点净化能量需要花费2星币"; 帝刃亚比蛋 for 200 星币:
//   20130809_DA1 {} -> {got, bf, sf, st, sclData, hasget, hasbuy}   帝刃, 小刃 and the 祈祷 still to do
//        today (1) or done (0), the 净化能量, the egg taken, the egg bought
//   20130809_DA2 {} -> {res}   the day's 祈祷
//   20130809_DA3 {} -> {res, bn}   at 200, 小刃亚比蛋 (1679)
//   20130809_DA4 {num} -> {res}   num 净化能量 for 2 星币 each
//   20130809_DA5 {num} -> {res, bn}   帝刃亚比蛋 (1679) for 200 星币, once
//   startFight(99, {handler: "130809ren", index}): 0 小刃, 1 帝刃 (黑化帝刃)
//
// The 2013 server is lost. RECONSTRUCTED: 帝刃's and 小刃's levels (100 and 60; the panel shows none), a
// 星币 purchase counted as the win it stands for (the next fight is for what is left).

import { addHandlerFight, type Msg } from "./battle.ts";
import type { PetOwner } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";

export const YELAN = { race: 1170, level: 100, egg: 1168, stone: 935, eggPrice: 160, stonePrice: 40 };
export const SKYROAR = { race: 1530, levels: [100, 120], egg: 1529, stone: 762, eggPrice: 199, stonePrice: 50 };
export const SWORD = {
  egg: 1679,
  eggPrice: 200,
  pointPrice: 2,
  max: 200,
  /** index 0 小刃, 1 帝刃: species, level, 净化能量 of a win. */
  foes: [
    { race: 1679, level: 60, raise: 25, key: "sf" as const, done: "你今天已经战胜小刃了，明天再来吧" },
    { race: 1680, level: 100, raise: 60, key: "bf" as const, done: "你今天已经战胜帝刃了，明天再来吧" },
  ],
  checkIn: 15,
};

/** 永夜轮舞曲 and 七重天堂 (the January 2013 tables lack them; the client's rows: LaterItems). */
export const LEAGUE_ITEM_ROWS: Record<string, [number, number, number, number, number, string]> = {
  "935": [0, 0, 0, 9999, 0, "永夜轮舞曲"],
  "762": [0, 0, 0, 9999, 0, "七重天堂"],
};
/** Their SkillStone rows (the later PetStoneData: 亚比, skill, level). */
export const LEAGUE_SKILL_STONES: Record<number, [number, number, number]> = {
  935: [1170, 17293, 40],
  762: [1530, 19074, 60],
};

export interface PairRec {
  /** The egg and the stone won by a fight. */
  eggWon?: boolean;
  stoneWon?: boolean;
  /** Bought for 星币. */
  eggBought?: boolean;
  stoneBought?: boolean;
}
export interface SwordRec {
  day?: string;
  /** Won today: 帝刃, 小刃; prayed today. */
  bf?: boolean;
  sf?: boolean;
  st?: boolean;
  points?: number;
  got?: boolean;
  bought?: boolean;
}
export interface LeagueRec {
  yelan?: PairRec;
  skyroar?: PairRec;
  sword?: SwordRec;
}
export interface LeagueOwner extends PetOwner {
  items?: Record<string, Record<string, number>>;
  xingbi?: number;
  league?: LeagueRec;
}
export interface LeagueDeps {
  load(ctx: XtContext): Promise<LeagueOwner>;
  save(o: PetOwner): Promise<void>;
  today(): string;
}

const eggDone = (r: PairRec) => !!(r.eggWon || r.eggBought);
const stoneDone = (r: PairRec) => !!(r.stoneWon || r.stoneBought);
/** The panel's 挑战 state: 0 the egg to win, 1 the stone to win, 2 both had. */
const stateOf = (r: PairRec) => (eggDone(r) ? (stoneDone(r) ? 2 : 1) : 0);

function giveStone(o: LeagueOwner, id: number): Msg[] {
  const b = ((o.items ??= {})["2"] ??= {});
  b[String(id)] = Math.min(9999, (b[String(id)] ?? 0) + 1);
  return [["onAmountUpdated", { amount: `2_${id}_0_1` }]];
}

export function installLeagueChallenge(world: World, deps: LeagueDeps): void {
  const league = (o: LeagueOwner) => (o.league ??= {});
  const pair = (o: LeagueOwner, k: "yelan" | "skyroar") => (league(o)[k] ??= {});
  const sword = (o: LeagueOwner) => {
    const r = (league(o).sword ??= {});
    if (r.day !== deps.today()) {
      r.day = deps.today();
      r.bf = r.sf = r.st = false;
    }
    return r;
  };
  /** 星币 paid (false: too few); the client's 星币 updated. */
  const pay = (ctx: XtContext, o: LeagueOwner, price: number) => {
    if ((o.xingbi ?? 0) < price) return false;
    o.xingbi = (o.xingbi ?? 0) - price;
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    return true;
  };
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [c, b] of msgs) ctx.reply(b, c);
  };

  // ---- 夜兰
  world.xt(`${H}.Z-YeLan-1`, async (ctx) => {
    const r = pair(await deps.load(ctx), "yelan");
    ctx.reply({ be: stateOf(r), buy: eggDone(r), bs: stoneDone(r), decr: 0 }, "Z-YeLan-1");
  });
  world.xt(`${H}.Z-YeLan-3`, async () => {});
  const buyPair = (k: "yelan" | "skyroar", cmd: string, field: string, egg: boolean) => async (ctx: XtContext) => {
    const o = await deps.load(ctx);
    const r = pair(o, k);
    const spec = k === "yelan" ? YELAN : SKYROAR;
    if (egg ? eggDone(r) : stoneDone(r)) return ctx.reply({ [field]: 9 }, cmd);
    if (!pay(ctx, o, egg ? spec.eggPrice : spec.stonePrice)) return ctx.reply({ [field]: 101 }, cmd);
    let msgs: Msg[];
    if (egg) {
      r.eggBought = true;
      msgs = eggNow(o, spec.egg);
    } else {
      r.stoneBought = true;
      msgs = giveStone(o, spec.stone);
    }
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ [field]: 1 }, cmd);
  };
  world.xt(`${H}.Z-YeLan-4`, buyPair("yelan", "Z-YeLan-4", "buy", true));
  world.xt(`${H}.Z-YeLan-5`, buyPair("yelan", "Z-YeLan-5", "buy", false));

  // ---- 啸天侠
  world.xt(`${H}.skyroarknight-0`, async (ctx) => {
    const r = pair(await deps.load(ctx), "skyroar");
    ctx.reply({ be: stateOf(r), buy: eggDone(r), bs: stoneDone(r) }, "skyroarknight-0");
  });
  world.xt(`${H}.skyroarknight-1`, async (ctx) => {
    const egg = Number(ctx.params.id) === 0;
    return buyPair("skyroar", "skyroarknight-1", "buyR", egg)(ctx);
  });

  /** A fight for the egg, then for the stone. */
  const pairFight = (k: "yelan" | "skyroar") => async (_ctx: XtContext, owner: PetOwner) => {
    const o = owner as LeagueOwner;
    const r = pair(o, k);
    const state = stateOf(r);
    if (state >= 2) return k === "yelan" ? "你已经战胜了夜兰并获得了它的技能石哦！" : "你已经战胜了啸天侠并获得了它的技能石哦！";
    const race = k === "yelan" ? YELAN.race : SKYROAR.race;
    const level = k === "yelan" ? YELAN.level : SKYROAR.levels[state];
    return {
      race,
      level,
      onWin: (w: PetOwner) => {
        const ow = w as LeagueOwner;
        const rw = pair(ow, k);
        if (!eggDone(rw)) {
          rw.eggWon = true;
          return eggNow(ow, k === "yelan" ? YELAN.egg : SKYROAR.egg);
        }
        if (!stoneDone(rw)) {
          rw.stoneWon = true;
          return giveStone(ow, k === "yelan" ? YELAN.stone : SKYROAR.stone);
        }
        return [];
      },
    };
  };
  addHandlerFight(world, "holiday.ZombieYL", pairFight("yelan"));
  addHandlerFight(world, "holiday.SkyRoarKnight", pairFight("skyroar"));

  // ---- 帝刃的净化
  world.xt(`${H}.20130809_DA1`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = sword(o);
    await deps.save(o);
    ctx.reply(
      {
        got: !!r.got,
        bf: r.bf ? 0 : 1,
        sf: r.sf ? 0 : 1,
        st: r.st ? 0 : 1,
        sclData: Math.min(SWORD.max, r.points ?? 0),
        hasget: !!r.got,
        hasbuy: !!r.bought,
      },
      "20130809_DA1",
    );
  });
  const raise = (r: SwordRec, n: number) => (r.points = Math.min(SWORD.max, (r.points ?? 0) + n));
  world.xt(`${H}.20130809_DA2`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = sword(o);
    if (r.st || (r.points ?? 0) >= SWORD.max) return ctx.reply({ res: false }, "20130809_DA2");
    r.st = true;
    raise(r, SWORD.checkIn);
    await deps.save(o);
    ctx.reply({ res: true }, "20130809_DA2");
  });
  world.xt(`${H}.20130809_DA3`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = sword(o);
    if (r.got || (r.points ?? 0) < SWORD.max) return ctx.reply({ res: 0 }, "20130809_DA3");
    r.got = true;
    const msgs = eggNow(o, SWORD.egg);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 1, bn: [{ type: 102, id: SWORD.egg, num: 1 }] }, "20130809_DA3");
  });
  world.xt(`${H}.20130809_DA4`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = sword(o);
    const num = Math.floor(Number(ctx.params.num) || 0);
    if (num <= 0 || num > SWORD.max - (r.points ?? 0)) return ctx.reply({ res: 9 }, "20130809_DA4");
    if (!pay(ctx, o, num * SWORD.pointPrice)) return ctx.reply({ res: 101 }, "20130809_DA4");
    raise(r, num);
    await deps.save(o);
    ctx.reply({ res: 1 }, "20130809_DA4");
  });
  world.xt(`${H}.20130809_DA5`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = sword(o);
    if (r.bought) return ctx.reply({ res: 9 }, "20130809_DA5");
    if (!pay(ctx, o, SWORD.eggPrice)) return ctx.reply({ res: 101 }, "20130809_DA5");
    r.bought = true;
    const msgs = eggNow(o, SWORD.egg);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 1, bn: [{ type: 102, id: SWORD.egg, num: 1 }] }, "20130809_DA5");
  });
  addHandlerFight(world, "130809ren", async (ctx, owner) => {
    const o = owner as LeagueOwner;
    const foe = SWORD.foes[Number(ctx.params.index)];
    if (!foe) return "这个挑战现在还不能进行哦！";
    const r = sword(o);
    if (r[foe.key]) return foe.done;
    if ((r.points ?? 0) >= SWORD.max) return "你能量已经满了！";
    await deps.save(o);
    return {
      race: foe.race,
      level: foe.level,
      onWin: (w: PetOwner) => {
        const rw = sword(w as LeagueOwner);
        if (rw[foe.key]) return [];
        rw[foe.key] = true;
        raise(rw, foe.raise);
        return [];
      },
    };
  });
}
