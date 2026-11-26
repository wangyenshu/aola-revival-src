// 六龙星系 (August–November 2013) for the 2013 server: 新英雄王大赛's 星之迷宫, 疾风之试炼 and 光石之阵's
// 迷阵, each with its 亚比蛋.
//
// 新英雄王大赛 (activityres/activity130808/herokingsignup: hks_story, hks_main, hks_endmv; starmaze/
// starmaze_main; 英雄王大赛场), HolidayExtension:
//
//   130809NewHero_panel {}         -> {pNum, cNum, left, p, c}   毅力星魂 and 勇气星魂 (60 each), entries
//        left today (3), the two 奖励 taken
//   130809NewHero_enter {}         -> {res}   an entry used: 星之迷宫 starts at its 1st 层
//   130809NewHero_buyEntrance {}   -> {res}   an entry for 6 星币, used at once (1, or 101 星币 short)
//   130809NewHero_calPerseverance {pNum: 1, level}   -> {limit, bn}   a 毅力星魂 picked up on 层 level
//        (its 4, 5 or 6: StarMazeToolManager); limit when there are 60
//   130809NewHero_calCourage {cNum, level}   -> {limit, bn}   the 层's 守护者 beaten (fightWithTaskPet:
//        锐角战士 11675 Lv20, 尤文斯 11672 Lv40, 小钻 11664 Lv60; battle.ts's task 亚比): 3, 4 or 5 勇气星魂;
//        limit when there are 60. Both at 60: 甩甩亚比蛋 (1683) in bn, once ("集齐毅力和勇气星魂，就能带
//        甩甩走咯！")
//   130809NewHero_sucLevel {level}  a 层 passed
//   130809NewHero_award {index}     -> {res, bn}   0: 30 毅力星魂, 800 晶币 and a 高级体力糖 (61); 1: 30 勇气
//        星魂, 800 经验 and a 高级亚比球 (68): once each ("你的毅力星魂还不够30个哦！")
//
// 疾风之试炼 (activityres/activity130822/highwindtrial: mainpanel, game, buypanel, fighttitle; 疾风擂台),
// HolidayExtension:
//
//   20130823_WA1 {}       -> {blood, lefttime, buff, hasgetEgg}   damage done to 疾风终结者 (of 100000:
//        "累积10万血伤害可以获得疾风终结者亚比蛋"), 疾风幻境 games left today (5), the 祝福 won
//   20130823_WA2 {buff}   -> {res}   a game of 疾风幻境 played (a try used): its 祝福 (the items, at most 14
//        on its board: DataConfig)
//   20130823_WA3 {}       -> {res}   a game more for 10 星币
//   54_22 {type: 99, handler: "130823windfight", nobuff}   疾风终结者 (1705) Lv100, a 伤害挑战 (the
//        later hurtFight) of 10 rounds (FightTitle's "还剩10回合"): the 祝福 takes its 攻击 and 特攻 by
//        20 each, its 防御 and 特防 by 25 each (MainPanel's), unless nobuff (直接挑战)
//   20130823_WA4 {blood}  -> {curBlood, bn}   the fight's damage added; at 100000 疾风终结者亚比蛋 (1704)
//   20130823_WA5 {}       -> {res, bn}   疾风终结者亚比蛋 for 200 星币
//
// 光石之阵's 迷阵 (activityres/activity131114/mazypass: mazypass, collectbubble; 光石之阵), HolidayExtension:
//
//   131115StoneMaze_p {}    -> {p, s, l}   生命能量 (5 at most, one more a minute: MazyPassPanel), the
//        seconds to the next, runs left today (10)
//   131115StoneMaze_e       a run begins (one of the day's)
//   131115StoneMaze_c       a wall touched: a 生命能量 less
//   131115StoneMaze_s {a: [光石, 经验, 晶币(, 1)], i}   -> {t}   what a 关 (i, 0–3) gave, the run's totals;
//        at most its bubbles (10, 12, 15, 20 光石; 4, 5, 5, 7 of 100 经验 and of 20 晶币: CollectBubble)
//   131115StoneMaze_r {n}   -> {r, rn, p, s}   n 生命能量 for n 星币
//   131115StoneMaze_ex {i}  -> {r, bn}   光石 (906) for a prize (MazyExchangePanel): 达蒙亚比蛋 (1807) 90
//        (1 a day), 达蒙气球 70 (once), 魔法石床 40 and 岩石壁画 35 (1 a day), 学习力果×3 20 (5 a day), 100
//        晶币 10 and 500 经验 10 (10 a day); r -1 when the limit is reached
//
// The 2013 server is lost. RECONSTRUCTED: 星之迷宫's 3 entries a day (the panel's 3) and that a 层 gives
// its 勇气星魂 once a run; 疾风终结者's 体力 in a fight (what is left of the 100000, so that the last
// fight can beat it), its 攻击, 防御, 特攻 and 特防 more by what the whole 祝福 (14) takes
// ("先削弱疾风终结者的攻击和双防"), that the 祝福 lasts one fight, that 直接挑战 uses no try, that
// the egg is given once (its 星币 too); 光石之阵's 生命能量 full at first and the run counted when it
// begins. Lost: the furniture (达蒙气球, 魔法石床, 岩石壁画) and the 学习力果 of the 兑换, in no table of
// 2013: their buttons say so (MaterialResultDialogHelper's LOST).

import { addHandlerFight, gainExp, type Battle, type Msg, type TaskPetOwner } from "./battle.ts";
import type { PetOwner, PetTables } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import { installMazy, LOST, type MazyRec } from "./mazy.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";

export const NEW_HERO = {
  egg: 1683,
  need: 60,
  daily: 3,
  price: 6,
  /** 毅力星魂 on each 层 (StarMazeToolManager.TOOL_COUNT_ARRAY). */
  will: [4, 5, 6],
  /** 勇气星魂 for each 层's 守护者 (StarMazeManager.COURAGE_COUNT). */
  courage: [3, 4, 5],
  /** The 守护者 (StarMazeClient.RACE_ID: fightWithTaskPet). */
  guards: [11675, 11672, 11664],
  awards: [
    { need: 30, coins: 800, item: 61 },
    { need: 30, exp: 800, item: 68 },
  ] as { need: number; coins?: number; exp?: number; item: number }[],
};
export const HIGH_WIND = {
  egg: 1704,
  race: 1705,
  level: 100,
  total: 100000,
  daily: 5,
  tryPrice: 10,
  eggPrice: 200,
  rounds: 10,
  maxBuff: 14,
};
export const STONE_MAZE = {
  stone: 906,
  maxEnergy: 5,
  energyMs: 60_000,
  daily: 10,
  /** Each 关's bubbles: 光石, 经验 (100 each), 晶币 (20 each) (CollectBubble.ItemNumArr). */
  levels: [[10, 4, 4], [12, 5, 5], [15, 5, 5], [20, 7, 7]],
  /** The 兑换 (MazyExchangePanel): its 光石, the limit a day, the prize (none: lost). */
  prizes: [
    { cost: 90, daily: 1, egg: 1807 },
    { cost: 70 },
    { cost: 40 },
    { cost: 35 },
    { cost: 20 },
    { cost: 10, daily: 10, coins: 100 },
    { cost: 10, daily: 10, exp: 500 },
  ] as { cost: number; daily?: number; egg?: number; coins?: number; exp?: number }[],
};
export { LOST };
/** 光石: the November 2013 row is lost (RECONSTRUCTED: not sold), its icon item/view906. */
export const NEWHERO_ITEM_ROWS: Record<string, [number, number, number, number, number, string]> = {
  "906": [0, 0, 0, 9999, 0, "光石"],
};

export interface NewHeroRec {
  maze?: {
    day?: string;
    used?: number;
    will?: number;
    courage?: number;
    p?: boolean;
    c?: boolean;
    egg?: boolean;
    /** The run: each 层's 毅力星魂, and the 层 whose 勇气星魂 are given. */
    run?: { will: number[]; courage: boolean[] };
  };
  wind?: { day?: string; used?: number; paid?: number; buff?: number; blood?: number; hurt?: number; egg?: boolean };
  stone?: MazyRec;
}
export interface NewHeroOwner extends PetOwner, TaskPetOwner {
  items?: Record<string, Record<string, number>>;
  xingbi?: number;
  score?: number;
  newhero?: NewHeroRec;
}
export interface NewHeroDeps {
  load(ctx: XtContext): Promise<NewHeroOwner>;
  save(o: NewHeroOwner): Promise<void>;
  today(): string;
  now?(): number;
  tables?(): Promise<PetTables>;
}

type Bonus = { type: number; id: number; num: number };
const bag = (o: NewHeroOwner) => ((o.items ??= {})["2"] ??= {});
function addItem(o: NewHeroOwner, id: number, n: number): Msg {
  const b = bag(o);
  b[String(id)] = Math.max(0, (b[String(id)] ?? 0) + n);
  if (!b[String(id)]) delete b[String(id)];
  return ["onAmountUpdated", { amount: `2_${id}_0_${n}` }];
}
const int = (v: unknown) => Math.trunc(Number(v) || 0);

export function installNewHeroKing(world: World, deps: NewHeroDeps): void {
  const now = () => deps.now?.() ?? Date.now();
  const rec = (o: NewHeroOwner) => (o.newhero ??= {});
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [c, b] of msgs) ctx.reply(b, c);
  };
  /** 星币 taken: false when there are not enough. */
  const pay = (ctx: XtContext, o: NewHeroOwner, n: number) => {
    if ((o.xingbi ?? 0) < n) return false;
    o.xingbi = (o.xingbi ?? 0) - n;
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    return true;
  };
  const coins = (o: NewHeroOwner, n: number, msgs: Msg[], bn: Bonus[]) => {
    o.score = (o.score ?? 0) + n;
    msgs.push(["onScoreUpdated", { score: o.score }]);
    bn.push({ type: 100, id: -1, num: n });
  };
  /** 经验 for the first 亚比 of the bag. */
  const exp = async (o: NewHeroOwner, n: number, msgs: Msg[], bn: Bonus[]) => {
    const pet = o.pets?.[0];
    if (!pet || pet.level >= 100 || !deps.tables) return;
    msgs.push(...gainExp(await deps.tables(), pet, n).msgs);
    bn.push({ type: 101, id: -1, num: n });
  };
  const egg = (o: NewHeroOwner, id: number, msgs: Msg[], bn: Bonus[]) => {
    msgs.push(...eggNow(o, id));
    bn.push({ type: 5, id, num: 1 });
  };

  // ------------------------------------------------------------ 新英雄王大赛
  const maze = (o: NewHeroOwner) => {
    const m = (rec(o).maze ??= {});
    if (m.day !== deps.today()) {
      m.day = deps.today();
      m.used = 0;
    }
    return m;
  };
  const mazeLeft = (m: NonNullable<NewHeroRec["maze"]>) => Math.max(0, NEW_HERO.daily - (m.used ?? 0));
  const newRun = (m: NonNullable<NewHeroRec["maze"]>) => (m.run = { will: [0, 0, 0], courage: [false, false, false] });
  /** Both at 60: 甩甩亚比蛋, once. */
  const mazeDone = (o: NewHeroOwner, m: NonNullable<NewHeroRec["maze"]>, msgs: Msg[], bn: Bonus[]) => {
    if (m.egg || (m.will ?? 0) < NEW_HERO.need || (m.courage ?? 0) < NEW_HERO.need) return;
    m.egg = true;
    egg(o, NEW_HERO.egg, msgs, bn);
  };
  world.xt(`${H}.130809NewHero_panel`, async (ctx) => {
    const m = maze(await deps.load(ctx));
    ctx.reply({ pNum: m.will ?? 0, cNum: m.courage ?? 0, left: mazeLeft(m), p: !!m.p, c: !!m.c }, "130809NewHero_panel");
  });
  world.xt(`${H}.130809NewHero_enter`, async (ctx) => {
    const o = await deps.load(ctx);
    const m = maze(o);
    if (mazeLeft(m) <= 0) return ctx.reply({ res: false }, "130809NewHero_enter");
    m.used = (m.used ?? 0) + 1;
    newRun(m);
    await deps.save(o);
    ctx.reply({ res: true }, "130809NewHero_enter");
  });
  world.xt(`${H}.130809NewHero_buyEntrance`, async (ctx) => {
    const o = await deps.load(ctx);
    const m = maze(o);
    if (!pay(ctx, o, NEW_HERO.price)) return ctx.reply({ res: 101 }, "130809NewHero_buyEntrance");
    newRun(m);
    await deps.save(o);
    ctx.reply({ res: 1 }, "130809NewHero_buyEntrance");
  });
  world.xt(`${H}.130809NewHero_calPerseverance`, async (ctx) => {
    const o = await deps.load(ctx);
    const m = maze(o);
    const level = int(ctx.params.level);
    const run = m.run;
    const msgs: Msg[] = [];
    const bn: Bonus[] = [];
    let limit = (m.will ?? 0) >= NEW_HERO.need;
    if (!limit && run && level >= 1 && level <= 3 && run.will[level - 1] < NEW_HERO.will[level - 1]) {
      run.will[level - 1] += 1;
      m.will = (m.will ?? 0) + 1;
      mazeDone(o, m, msgs, bn);
      await deps.save(o);
    } else limit = true;
    send(ctx, msgs);
    ctx.reply({ limit, bn }, "130809NewHero_calPerseverance");
  });
  world.xt(`${H}.130809NewHero_calCourage`, async (ctx) => {
    const o = await deps.load(ctx);
    const m = maze(o);
    const level = int(ctx.params.level);
    const run = m.run;
    const msgs: Msg[] = [];
    const bn: Bonus[] = [];
    let limit = (m.courage ?? 0) >= NEW_HERO.need;
    if (!limit && run && level >= 1 && level <= 3 && !run.courage[level - 1] && o.taskPetWon === NEW_HERO.guards[level - 1]) {
      run.courage[level - 1] = true;
      delete o.taskPetWon;
      m.courage = Math.min(NEW_HERO.need, (m.courage ?? 0) + NEW_HERO.courage[level - 1]);
      mazeDone(o, m, msgs, bn);
      await deps.save(o);
    } else limit = true;
    send(ctx, msgs);
    ctx.reply({ limit, bn }, "130809NewHero_calCourage");
  });
  world.xt(`${H}.130809NewHero_sucLevel`, async (ctx) => {
    ctx.reply({ res: true }, "130809NewHero_sucLevel");
  });
  world.xt(`${H}.130809NewHero_award`, async (ctx) => {
    const o = await deps.load(ctx);
    const m = maze(o);
    const index = int(ctx.params.index);
    const a = NEW_HERO.awards[index];
    const key = index === 0 ? "p" : "c";
    const have = index === 0 ? (m.will ?? 0) : (m.courage ?? 0);
    if (!a || m[key] || have < a.need) return ctx.reply({ res: false, bn: [] }, "130809NewHero_award");
    m[key] = true;
    const msgs: Msg[] = [];
    const bn: Bonus[] = [];
    if (a.coins) coins(o, a.coins, msgs, bn);
    if (a.exp) await exp(o, a.exp, msgs, bn);
    msgs.push(addItem(o, a.item, 1));
    bn.push({ type: 2, id: a.item, num: 1 });
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: true, bn }, "130809NewHero_award");
  });

  // ------------------------------------------------------------ 疾风之试炼
  const wind = (o: NewHeroOwner) => {
    const w = (rec(o).wind ??= {});
    if (w.day !== deps.today()) {
      w.day = deps.today();
      w.used = 0;
    }
    return w;
  };
  const windLeft = (w: NonNullable<NewHeroRec["wind"]>) => Math.max(0, HIGH_WIND.daily - (w.used ?? 0)) + (w.paid ?? 0);
  world.xt(`${H}.20130823_WA1`, async (ctx) => {
    const w = wind(await deps.load(ctx));
    ctx.reply({ blood: w.blood ?? 0, lefttime: windLeft(w), buff: w.buff ?? 0, hasgetEgg: !!w.egg }, "20130823_WA1");
  });
  world.xt(`${H}.20130823_WA2`, async (ctx) => {
    const o = await deps.load(ctx);
    const w = wind(o);
    if (windLeft(w) <= 0) return ctx.reply({ res: false }, "20130823_WA2");
    if ((w.used ?? 0) < HIGH_WIND.daily) w.used = (w.used ?? 0) + 1;
    else w.paid = (w.paid ?? 0) - 1;
    w.buff = Math.max(0, Math.min(HIGH_WIND.maxBuff, int(ctx.params.buff)));
    await deps.save(o);
    ctx.reply({ res: true }, "20130823_WA2");
  });
  world.xt(`${H}.20130823_WA3`, async (ctx) => {
    const o = await deps.load(ctx);
    const w = wind(o);
    if (!pay(ctx, o, HIGH_WIND.tryPrice)) return ctx.reply({ res: 101 }, "20130823_WA3");
    w.paid = (w.paid ?? 0) + 1;
    await deps.save(o);
    ctx.reply({ res: 1 }, "20130823_WA3");
  });
  addHandlerFight(world, "130823windfight", async (ctx, owner) => {
    const o = owner as NewHeroOwner;
    const w = wind(o);
    const buff = Number(ctx.params.nobuff) === 1 ? 0 : (w.buff ?? 0);
    if (buff) {
      w.buff = 0;
      await deps.save(o);
    }
    const hp = w.egg ? HIGH_WIND.total : Math.max(1, HIGH_WIND.total - (w.blood ?? 0));
    return {
      race: HIGH_WIND.race,
      level: HIGH_WIND.level,
      hurt: { rounds: HIGH_WIND.rounds, hp, keep: (k, dealt) => void (wind(k as NewHeroOwner).hurt = dealt) },
      // Stronger by what the whole 祝福 takes, which leaves it as a Lv100 疾风终结者.
      adjust: (b: Battle) => {
        b.wild.stats = b.wild.stats.slice();
        for (const [i, n] of [[1, 20], [3, 20], [2, 25], [4, 25]]) b.wild.stats[i] += (HIGH_WIND.maxBuff - buff) * n;
      },
    };
  });
  world.xt(`${H}.20130823_WA4`, async (ctx) => {
    const o = await deps.load(ctx);
    const w = wind(o);
    const dealt = Math.min(Math.max(0, int(ctx.params.blood)), w.hurt ?? 0);
    w.hurt = 0;
    w.blood = Math.min(HIGH_WIND.total, (w.blood ?? 0) + dealt);
    const msgs: Msg[] = [];
    const bn: Bonus[] = [];
    if (w.blood >= HIGH_WIND.total && !w.egg) {
      w.egg = true;
      egg(o, HIGH_WIND.egg, msgs, bn);
    }
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ curBlood: w.blood, bn }, "20130823_WA4");
  });
  world.xt(`${H}.20130823_WA5`, async (ctx) => {
    const o = await deps.load(ctx);
    const w = wind(o);
    if (w.egg) return ctx.reply({ res: 6 }, "20130823_WA5");
    if (!pay(ctx, o, HIGH_WIND.eggPrice)) return ctx.reply({ res: 101 }, "20130823_WA5");
    w.egg = true;
    const msgs: Msg[] = [];
    const bn: Bonus[] = [];
    egg(o, HIGH_WIND.egg, msgs, bn);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 1, bn }, "20130823_WA5");
  });

  // ------------------------------------------------------------ 光石之阵's 迷阵 (mazy.ts)
  installMazy<NewHeroOwner>(world, { cmd: "131115StoneMaze", end: "a3", ...STONE_MAZE, item: STONE_MAZE.stone }, {
    load: deps.load, save: deps.save, today: deps.today, now,
    rec: (o) => (rec(o).stone ??= {}),
    pay, coins, exp, egg, addItem,
    has: (o, id) => bag(o)[String(id)] ?? 0,
  });
}
