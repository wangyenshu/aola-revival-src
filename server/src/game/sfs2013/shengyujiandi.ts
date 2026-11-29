// 圣域剑地 (May 2014, 天极之岛's btnShengYuJianDi: activityres/activity140523/shengyujiandi) for the 2013
// server: 修纳's four 领域, the first three in turn, then 剑心之域; all passed bring 修纳亚比蛋.
// HolidayExtension:
//
//   Act140523ShengYuJianDi_1 {}   -> {cs, ts}   the 领域 passed (bit t), the entries used today ("a,b,c,d":
//        the panel shows 5 less each, "今日剩余进入领域次数")
//   Act140523ShengYuJianDi_2 {t}  -> {res}      领域 t passed for 星币 (30, 80, 130, 220; 101 too few)
//   startFight(99, {handler: "140523ShengYuJianDiFight", t, f})   a fight of 领域 t:
//        0 狂剑之域, three 批大军 of the 暗影军团 one after another (f 1–3; an entry is used by the first);
//        1 重剑之域, 艾恩 behind its 防御水晶阵;
//        2 疾剑之域, 斗士豪达 then 盼达博士;
//        3 剑心之域, 剑帝修纳 in its 剑心圣域 (its 帝王剑心 there: shengyu.ts).
//
// The 2014 server is lost. RECONSTRUCTED: the foes' levels and the 批大军; the 防御水晶 (in no table that
// survives) are the 防御 they give 艾恩 (双防 +2 from the start); 盼达博士's 重置全场属性 as it comes out
// is not kept.

import { addHandlerFight, type Battle } from "./battle.ts";
import type { PetOwner } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";
const C = "Act140523ShengYuJianDi";

export const SYJD = {
  /** Entries a day of each 领域 (ShengYuJianDiConfig.LEFT_COUNT_MAX). */
  daily: 5,
  /** 星币 that pass each 领域 (STAR_FIGHT_PRICES). */
  prices: [30, 80, 130, 220],
  egg: 2081,
  /** 狂剑之域's 批大军 (魔小兵 2061, 魔大将 2062). */
  waves: [
    [{ race: 2061, level: 65 }, { race: 2061, level: 65 }],
    [{ race: 2061, level: 70 }, { race: 2062, level: 70 }],
    [{ race: 2062, level: 75 }, { race: 2062, level: 75 }],
  ],
  aien: { race: 2049, level: 85 },
  haoda: { race: 2064, level: 90 },
  panda: { race: 2066, level: 90 },
  xiuna: { race: 2082, level: 100 },
  /** 剑心圣域 (PMWeather 1028). */
  field: "1028",
};

export interface ShengYuJianDiRec {
  /** 领域 passed, bit t. */
  cs?: number;
  day?: string;
  used?: number[];
  /** 狂剑之域: the 批 next in this run (1–3; 0 none begun). */
  wave?: number;
  egg?: boolean;
}
export interface ShengYuJianDiOwner extends PetOwner {
  xingbi?: number;
  items?: Record<string, Record<string, number>>;
  shengYuJianDi?: ShengYuJianDiRec;
}
export interface ShengYuJianDiDeps {
  load(ctx: XtContext): Promise<ShengYuJianDiOwner>;
  save(o: ShengYuJianDiOwner): Promise<void>;
  today(): string;
}

export function installShengYuJianDi(world: World, deps: ShengYuJianDiDeps): void {
  const rec = (o: ShengYuJianDiOwner) => {
    const r = (o.shengYuJianDi ??= {});
    if (r.day !== deps.today()) Object.assign(r, { day: deps.today(), used: [0, 0, 0, 0], wave: 0 });
    r.used ??= [0, 0, 0, 0];
    return r;
  };
  const done = (r: ShengYuJianDiRec, t: number) => ((r.cs ?? 0) >> t) & 1;
  /** A 领域 open: the first three in turn, 剑心之域 once they are all passed. */
  const open = (r: ShengYuJianDiRec, t: number) => (t === 3 ? done(r, 0) && done(r, 1) && done(r, 2) : t === 0 || !!done(r, t - 1));
  /** 领域 t passed: its bit; 剑心之域's, 修纳亚比蛋 (once). */
  const pass = (o: ShengYuJianDiOwner, t: number) => {
    const r = rec(o);
    r.cs = (r.cs ?? 0) | (1 << t);
    if (t === 3 && !r.egg) {
      r.egg = true;
      return eggNow(o, SYJD.egg);
    }
    return [];
  };

  world.xt(`${H}.${C}_1`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    await deps.save(o);
    ctx.reply({ cs: r.cs ?? 0, ts: r.used!.join(",") }, `${C}_1`);
  });
  world.xt(`${H}.${C}_2`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const t = Number(ctx.params.t) | 0;
    const price = SYJD.prices[t];
    if (price === undefined || done(r, t) || !open(r, t)) return ctx.reply({ res: 0 }, `${C}_2`);
    if ((o.xingbi ?? 0) < price) return ctx.reply({ res: 101 }, `${C}_2`);
    o.xingbi = (o.xingbi ?? 0) - price;
    const msgs = pass(o, t);
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    for (const [c, b] of msgs) ctx.reply(b, c);
    ctx.reply({ res: 1 }, `${C}_2`);
  });
  addHandlerFight(world, "140523ShengYuJianDiFight", async (ctx, owner) => {
    const o = owner as ShengYuJianDiOwner;
    const r = rec(o);
    const t = Number(ctx.params.t) | 0;
    const f = Number(ctx.params.f) | 0;
    if (t < 0 || t > 3) return "这个领域不存在哦！";
    if (done(r, t)) return "你已经通过这个领域的挑战了！";
    if (!open(r, t)) return t === 3 ? "要先完成前面三个领域的挑战才开启哦！" : "要先完成前面的领域挑战才开启哦！";
    // An entry: each fight but 狂剑之域's second and third 批 (in the run its first began).
    const next = t === 0 && f > 1 && f === r.wave;
    if (!next) {
      if ((r.used![t] ?? 0) >= SYJD.daily) return "今天的挑战次数已经用完啦！明天再加油吧！";
      r.used![t] = (r.used![t] ?? 0) + 1;
      if (t === 0) r.wave = 1;
      await deps.save(o);
    }
    if (t === 0) {
      const w = SYJD.waves[(r.wave ?? 1) - 1] ?? SYJD.waves[0];
      const n = r.wave ?? 1;
      return {
        race: w[0].race,
        level: w[0].level,
        team: w.slice(1),
        onWin: (x) => {
          const y = rec(x as ShengYuJianDiOwner);
          if (n >= SYJD.waves.length) {
            y.wave = 0;
            return pass(x as ShengYuJianDiOwner, 0);
          }
          y.wave = n + 1;
          return [];
        },
        onLose: (x) => {
          rec(x as ShengYuJianDiOwner).wave = 0;
          return [];
        },
      };
    }
    if (t === 1) {
      return {
        race: SYJD.aien.race,
        level: SYJD.aien.level,
        adjust: (b: Battle) => {
          b.wild.stages.def = 2;
          b.wild.stages.sdef = 2;
        },
        onWin: (x) => pass(x as ShengYuJianDiOwner, 1),
      };
    }
    if (t === 2) {
      return { race: SYJD.haoda.race, level: SYJD.haoda.level, team: [SYJD.panda], onWin: (x) => pass(x as ShengYuJianDiOwner, 2) };
    }
    return {
      race: SYJD.xiuna.race,
      level: SYJD.xiuna.level,
      adjust: (b: Battle) => void (b.sy = { id: SYJD.field, slot: 1, at: 0 }),
      onWin: (x) => pass(x as ShengYuJianDiOwner, 3),
    };
  });
}
