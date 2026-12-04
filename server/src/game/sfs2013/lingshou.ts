// 灵兽宫主——苍穹圣龙 (March 2013; activityres/activity130307/lingshougongzhu, the copy of 2017, its films of
// September 2013) for the 2013 server. "苍穹圣龙是灵兽宫的一宫之主" (its 图鉴). HolidayExtension:
//
//   LSG0305-1 {}   -> {hc, buy, fs, fl, c, fc}   hc 宫主 beaten, buy 宫主 bought, fs 终极试炼 passed; fl the four 分身
//        beaten today (bits: 0 青龙, 1 白虎, 2 朱雀, 3 玄武: "第二天需要重新挑战灵兽分身！"); c the day's challenges
//        used (8 a day, "灵兽分身挑战也需要消耗当天挑战次数哦！"); fc the 终极试炼's tries left today (5)
//   LSG0305-2 {id} -> {buyR}   星币力量: id 0–3 a 分身 beaten (30 星币 each), 4 the 宫主 (300: "获得苍穹圣龙亚比蛋"), 5
//        the 终极试炼 (80); 1, else 101 too few
//   startFight(99, {handler: "holiday.LSGAct", id})   id 0–3 the 分身, 4 the 宫主 ("战胜灵兽宫主即可获得1级苍穹圣龙
//        亚比": its egg, of 苍穹圣龙 itself), 5 the 终极试炼 ("通过灵兽宫主的终极试炼可获得强大技能石—苍穹瞬光", 854)
//
// "四大灵兽分身可以为灵兽宫主添加祝福": each 分身 not beaten today gives the 宫主 its 守护: 青龙 "每回合增加闪避1级",
// 白虎 "每回合回血10%", 朱雀 "每回合增加双攻1级", 玄武 "每回合增加双防1级". The 2013 server is lost. RECONSTRUCTED:
// the levels (the 分身 the 灵兽 at Lv70, the 宫主 Lv100, its 终极试炼 Lv120), each fight counted as it starts; 苍穹圣龙
// stands in 灵兽圣殿 (ScenePatches), as the room's opener is lost.

import { addHandlerFight, type Battle, type Msg } from "./battle.ts";
import type { StatKey } from "./skilltext.ts";
import type { PetOwner } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";
const C = "LSG0305";
const ITEM = "2";

export const LSG = {
  race: 1479,
  egg: 1479,
  stone: 854,
  /** The 分身 by index: the 灵兽 and its 守护 on the 宫主. */
  bodies: [
    { race: 215, boss: 10215, stats: ["eva"] as StatKey[] },
    { race: 624, boss: 10624, heal: 0.1 },
    { race: 741, boss: 10741, stats: ["atk", "satk"] as StatKey[] },
    { race: 388, boss: 10388, stats: ["def", "sdef"] as StatKey[] },
  ],
  levels: { body: 70, lord: 100, final: 120 },
  tries: 8,
  finalTries: 5,
  prices: [30, 30, 30, 30, 300, 80],
};

/** 苍穹瞬光 (the January 2013 tables lack it; the client's rows: LaterItems). */
export const LSG_ITEM_ROWS: Record<string, [number, number, number, number, number, string]> = {
  "854": [0, 0, 0, 9999, 0, "苍穹瞬光"],
};
/** Its SkillStone row (the later PetStoneData: 亚比, skill, level). */
export const LSG_SKILL_STONES: Record<number, [number, number, number]> = { 854: [1479, 16298, 60] };

/** The 宫主's trait: the 守护 of the 分身 not beaten today (fl, bits). */
export function lordBoss(fl: number): NonNullable<Battle["boss"]> {
  const guards = LSG.bodies.filter((_, i) => !(fl & (1 << i)));
  const stats = guards.flatMap((g) => g.stats ?? []);
  const heal = guards.find((g) => g.heal)?.heal;
  return {
    ...(stats.length ? { upEvery: { every: 1, stats, delta: 1, words: "" } } : {}),
    ...(heal ? { healFrac: heal } : {}),
  };
}

export interface LsgRec {
  hc?: boolean;
  buy?: boolean;
  fs?: boolean;
  day?: string;
  /** Today's: 分身 beaten (bits), challenges used, 终极试炼 tries used. */
  fl?: number;
  c?: number;
  f?: number;
}
export interface LsgOwner extends PetOwner {
  lsg?: LsgRec;
  xingbi?: number;
  items?: Record<string, Record<string, number>>;
}
export interface LsgDeps {
  load(ctx: XtContext): Promise<LsgOwner>;
  save(o: PetOwner): Promise<void>;
  today(): string;
}

export function installLingShou(world: World, deps: LsgDeps): void {
  const rec = (o: LsgOwner): LsgRec => {
    const r = (o.lsg ??= {});
    if (r.day !== deps.today()) Object.assign(r, { day: deps.today(), fl: 0, c: 0, f: 0 });
    return r;
  };
  const had = (r: LsgRec) => !!(r.hc || r.buy);
  /** The 宫主's egg, once (by fight or 星币). */
  const lord = (o: LsgOwner, r: LsgRec, how: "hc" | "buy"): Msg[] => {
    const first = !had(r);
    r[how] = true;
    return first ? eggNow(o, LSG.egg) : [];
  };
  const stone = (o: LsgOwner, r: LsgRec): Msg[] => {
    if (r.fs) return [];
    r.fs = true;
    const bag = ((o.items ??= {})[ITEM] ??= {});
    bag[String(LSG.stone)] = (bag[String(LSG.stone)] ?? 0) + 1;
    return [["onAmountUpdated", { amount: `${ITEM}_${LSG.stone}_0_1` }]];
  };
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [c, b] of msgs) ctx.reply(b, c);
  };

  world.xt(`${H}.${C}-1`, async (ctx) => {
    const r = rec(await deps.load(ctx));
    ctx.reply({ hc: !!r.hc, buy: !!r.buy, fs: !!r.fs, fl: r.fl ?? 0, c: r.c ?? 0, fc: had(r) ? Math.max(0, LSG.finalTries - (r.f ?? 0)) : 0 }, `${C}-1`);
  });

  world.xt(`${H}.${C}-2`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const id = Number(ctx.params.id);
    const price = LSG.prices[id];
    const done = id < 4 ? had(r) || !!((r.fl ?? 0) & (1 << id)) : id === 4 ? had(r) : !had(r) || !!r.fs;
    if (!Number.isInteger(id) || price === undefined || done) return ctx.reply({ buyR: 0 }, `${C}-2`);
    if ((o.xingbi ?? 0) < price) return ctx.reply({ buyR: 101 }, `${C}-2`);
    o.xingbi = (o.xingbi ?? 0) - price;
    const msgs = id < 4 ? ((r.fl = (r.fl ?? 0) | (1 << id)), []) : id === 4 ? lord(o, r, "buy") : stone(o, r);
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    send(ctx, msgs);
    ctx.reply({ buyR: 1 }, `${C}-2`);
  });

  addHandlerFight(world, "holiday.LSGAct", async (ctx, owner) => {
    const o = owner as LsgOwner;
    const r = rec(o);
    const id = Number(ctx.params.id);
    if (id === 5) {
      if (!had(r) || r.fs) return "你已经通过灵兽宫主的终极试炼！";
      if ((r.f ?? 0) >= LSG.finalTries) return "你今天的挑战次数用完了，明天再来吧！";
      r.f = (r.f ?? 0) + 1;
      await deps.save(o);
      return { race: LSG.race, level: LSG.levels.final, onWin: (w) => stone(w as LsgOwner, rec(w as LsgOwner)) };
    }
    if (!Number.isInteger(id) || id < 0 || id > 4) return "这个挑战现在还不能进行哦！";
    if (had(r)) return "你已经获得灵兽宫主了！";
    if ((r.c ?? 0) >= LSG.tries) return "你今天已经不能再挑战灵兽宫主了！";
    if (id < 4 && (r.fl ?? 0) & (1 << id)) return "你今天已经战胜这个灵兽分身了！";
    r.c = (r.c ?? 0) + 1;
    await deps.save(o);
    if (id < 4) {
      const b = LSG.bodies[id];
      return {
        race: b.race,
        asked: b.boss,
        level: LSG.levels.body,
        onWin: (w) => {
          const wr = rec(w as LsgOwner);
          wr.fl = (wr.fl ?? 0) | (1 << id);
          return [];
        },
      };
    }
    const boss = lordBoss(r.fl ?? 0);
    return {
      race: LSG.race,
      level: LSG.levels.lord,
      ...(Object.keys(boss).length ? { boss } : {}),
      onWin: (w) => lord(w as LsgOwner, rec(w as LsgOwner), "hc"),
    };
  });
}
