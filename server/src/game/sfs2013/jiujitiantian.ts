// 究极天天 (31 October 2014; activityres/activity141031/jiujitiantian: jiujitiantian, jiujitiantian_doc,
// jiujitiantian_level, jiujitiantian_bm, fightstateview2, evomovie; the 副本 rooms
// scene/activitytempscene/jiujitiantian/jiujitiantianfb0–4) for the 2013 server: 鸣天 (2294) goes through the
// five 试炼 of 天启神界 and becomes 梵天 (2303). HolidayExtension, the client's JJTT_Client (CmdHead
// "DayDayEvolve"):
//
//   DayDayEvolve_1 {}        -> {prg, prg1, time, buy}  prg: the 试炼 to pass (0–4), 5 passed all (究极进化 open),
//                                6 done; prg1: the 场景亚比 beaten in that 试炼's room (of 10); time: the
//                                last 试炼's tries left today; buy: 鸣天 bought
//   DayDayEvolve_2 {petId}   -> {res}   a 鸣天 of the bag becomes 梵天 (prg 5 -> 6); the evomovie follows
//   DayDayEvolve_3 {}        -> {res}   星币通关: the 试炼 of now passed (48, 88, 128, 168, 348 星币:
//                                jiujitiantian_level's mcPrice; the service ids 3778–3782)
//   DayDayEvolve_4 {}        -> {res}   一键究极: all that is left passed (468, 448, 418, 398, 348 by the 试炼 of
//                                now: jiujitiantian's mcPrice; 3783–3786, 3782)
//   DayDayEvolve_6 {}        -> {suc}   龙皇的小试炼 (jiujitiantian_bm, 天天 against 龙皇辉斗) won: 试炼 1 passed
//   DayDayEvolve_7 {}        -> {res, bn}  鸣天 for 188 星币 (JJTT_BuyMingTianPanel; service 3787), once: its egg
//                                (bn PET_EGG: "1个鸣天亚比蛋已经放入你的亚比孵化器")
//   DayDayEvolve_8 {}        -> {suc, bn}  the share of the end ("分享可以获得传说之无双利刃1个哦！"), once
//   startFight(99, {handler: "DayDayEvolve", id})   the 试炼 of now:
//        2 魄月武皇 (星云天秤): "承受住魄月武皇12回合的攻击即可通过本关" (fightstateview2 counts down 12)
//        3 黑暗梵天 (id 0, the panel's left: 选择黑暗) or 光明梵天 (id 1) (天启皇都): "成功挑战任何一只梵天都能
//          通往下一关"
//        4 梵天 (归墟之海): its tries a day (JJTT_Level4Panel's txtLeftChances)
//
// The 试炼 (the panels and JJTT_Story0–4): 0 接天之廊, "快帮助双天使清除10只场景中的坏亚比吧！" (the 六芒小宝 of
// the story); 1 龙魂斗场, the game; 2–4 the fights. In the rooms of 2–4, "战胜10只场景亚比可获得挑战祝福":
// 双防+1 against 魄月武皇, 每回合恢复50体力 against the two 梵天, 全属性+1 against 梵天 (the order of
// jiujitiantian_level's panels, from the last 试炼 to the first).
//
// The 2014 server is lost. RECONSTRUCTED: the 场景亚比 (六芒小宝 and 六芒守卫, of the story; the later
// WildPetLocationMap gives the rooms their points, not their species) and their levels; the bosses at Lv100,
// 魄月武皇 and 梵天 their ★ forms (2254, 2304: their skills are the 挑战秘籍's), the two 梵天 of 试炼 3 the 梵天
// (2303) of the 秘籍's words: 光明 "攻击会回复自身体力，还有机率削弱对方双防", 黑暗 "攻击有概率提升自身双防或
// 削弱对方双攻"; five tries a day at the last 试炼; 梵天 keeping the 鸣天's level, 天赋,
// 学习力 and 性格, with 梵天's skills of that level; the share's 传说之无双利刃 (of the later 神兵) not given.

import { addHandlerFight, type Battle, type Msg } from "./battle.ts";
import { inFight } from "./fighting.ts";
import { learntFor, skillOf, speciesOf, statsOf, type PetOwner, type PetRecord, type PetTables } from "./pets.ts";
import { skillsAt } from "./pmdata.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";
import { tallyOf } from "./tally.ts";

const H = "HolidayExtension";
const C = "DayDayEvolve";

export const JJTT = {
  mingtian: 2294,
  fantian: 2303,
  /** The 试炼 (0–4), then 5 (究极进化 open) and 6 (done). */
  last: 4,
  rooms: ["jiujitiantianfb0", "jiujitiantianfb1", "jiujitiantianfb2", "jiujitiantianfb3", "jiujitiantianfb4"],
  kills: 10,
  passPrice: [48, 88, 128, 168, 348],
  oneKeyPrice: [468, 448, 418, 398, 348],
  mingtianPrice: 188,
  tries: 5,
  /** 魄月武皇: the rounds to stand. */
  insist: 12,
  pomoon: { race: 2254, level: 100 },
  /** 黑暗梵天 (id 0) and 光明梵天 (id 1): 梵天 (2303) with the skills of the 秘籍's words. */
  twins: [
    { race: 2303, level: 100, skills: [23063, 21095, 21098, 23004] },
    { race: 2303, level: 100, skills: [21096, 21097, 21005, 23064] },
  ],
  fantianBoss: { race: 2304, level: 100 },
  /** 挑战祝福 (10 场景亚比 beaten in the room): by 试炼. */
  regen: 50,
};

export interface JJTTRec {
  level: number;
  /** The count of the room's 场景亚比 beaten (tally beatin:<room>) when its 试炼 began. */
  base: number;
  day?: string;
  time?: number;
  buy?: boolean;
  share?: boolean;
}

export interface JJTTOwner extends PetOwner {
  jjtt?: JJTTRec;
  xingbi?: number;
  items?: Record<string, Record<string, number>>;
  tally?: Record<string, number>;
}

export interface JJTTDeps {
  load(ctx: XtContext): Promise<JJTTOwner>;
  save(o: PetOwner): Promise<void>;
  tables(): Promise<PetTables>;
  today(): string;
}

const roomKey = (level: number) => `beatin:${JJTT.rooms[level] ?? ""}`;

export function jjttOf(o: JJTTOwner): JJTTRec {
  return (o.jjtt ??= { level: 0, base: tallyOf(o, roomKey(0)) });
}

/** The 场景亚比 beaten in the room of the 试炼 of now, since it began (at most 10). */
export function killsOf(o: JJTTOwner, r: JJTTRec): number {
  if (r.level > JJTT.last) return JJTT.kills;
  return Math.max(0, Math.min(JJTT.kills, tallyOf(o, roomKey(r.level)) - r.base));
}

/** On to the 试炼 `level` (its room's count from now). */
export function advance(o: JJTTOwner, r: JJTTRec, level: number): void {
  r.level = Math.min(JJTT.last + 1, level);
  r.base = r.level <= JJTT.last ? tallyOf(o, roomKey(r.level)) : 0;
}

/** 鸣天 into 梵天: its level, 天赋, 学习力 and 性格 kept, 梵天's skills of that level. */
export function ultEvolve(t: PetTables, pet: PetRecord, to = JJTT.fantian): boolean {
  const sp = speciesOf(t, to);
  if (!sp) return false;
  pet.race = to;
  pet.fixed = undefined;
  if (sp.learn.length) {
    pet.skills = skillsAt(sp, pet.level).map((id) => skillOf(t, id));
    pet.learned = learntFor(t, to, pet.level, pet.skills);
  }
  pet.hp = statsOf(pet, t)[0];
  return true;
}

export function installJiuJiTianTian(world: World, deps: JJTTDeps): void {
  const daily = (r: JJTTRec) => {
    if (r.day === deps.today()) return;
    r.day = deps.today();
    r.time = 0;
  };
  const view = (o: JJTTOwner, r: JJTTRec) => {
    daily(r);
    return { prg: r.level, prg1: r.level <= JJTT.last ? killsOf(o, r) : 0, time: Math.max(0, JJTT.tries - (r.time ?? 0)), buy: !!r.buy };
  };
  const pay = (o: JJTTOwner, n: number): Msg[] | null => {
    if ((o.xingbi ?? 0) < n) return null;
    o.xingbi = (o.xingbi ?? 0) - n;
    return [["onXingBiUpdate", { xingbi: o.xingbi }]];
  };
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [c, b] of msgs) ctx.reply(b, c);
  };

  // The panel; 试炼 0 is passed once its 10 are beaten (the client plays level0completed on seeing prg 1).
  world.xt(`${H}.${C}_1`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = jjttOf(o);
    if (r.level === 0 && killsOf(o, r) >= JJTT.kills) advance(o, r, 1);
    const v = view(o, r);
    await deps.save(o);
    ctx.reply(v, `${C}_1`);
  });

  world.xt(`${H}.${C}_2`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = jjttOf(o);
    const id = Number(ctx.params.petId);
    const pet = (o.pets ?? []).find((p) => p.id === id);
    if (r.level !== JJTT.last + 1 || !pet || pet.race !== JJTT.mingtian || inFight(world, (o as { id?: number }).id ?? -1)) return ctx.reply({ res: 0 }, `${C}_2`);
    const t = await deps.tables();
    if (!ultEvolve(t, pet)) return ctx.reply({ res: 0 }, `${C}_2`);
    r.level = JJTT.last + 2;
    await deps.save(o);
    ctx.reply({ res: 1 }, `${C}_2`);
  });

  world.xt(`${H}.${C}_3`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = jjttOf(o);
    if (r.level > JJTT.last) return ctx.reply({ res: 0 }, `${C}_3`);
    const msgs = pay(o, JJTT.passPrice[r.level]);
    if (!msgs) return ctx.reply({ res: 101 }, `${C}_3`);
    advance(o, r, r.level + 1);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 1 }, `${C}_3`);
  });

  world.xt(`${H}.${C}_4`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = jjttOf(o);
    if (r.level > JJTT.last) return ctx.reply({ res: 0 }, `${C}_4`);
    const msgs = pay(o, JJTT.oneKeyPrice[r.level]);
    if (!msgs) return ctx.reply({ res: 101 }, `${C}_4`);
    advance(o, r, JJTT.last + 1);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 1 }, `${C}_4`);
  });

  // The game's end is asked only when it is won (BMGameMain: a loss shows its panel and asks nothing).
  world.xt(`${H}.${C}_6`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = jjttOf(o);
    if (r.level !== 1) return ctx.reply({ suc: r.level > 1 }, `${C}_6`);
    advance(o, r, 2);
    await deps.save(o);
    ctx.reply({ suc: true }, `${C}_6`);
  });

  world.xt(`${H}.${C}_7`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = jjttOf(o);
    if (r.buy) return ctx.reply({ res: 0, bn: [] }, `${C}_7`);
    const t = await deps.tables();
    if (!speciesOf(t, JJTT.mingtian)) return ctx.reply({ res: 0, bn: [] }, `${C}_7`);
    const msgs = pay(o, JJTT.mingtianPrice);
    if (!msgs) return ctx.reply({ res: 101, bn: [] }, `${C}_7`);
    msgs.push(...eggNow(o, JJTT.mingtian));
    r.buy = true;
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 1, bn: [{ type: 102, id: JJTT.mingtian, num: 1 }] }, `${C}_7`);
  });

  // 传说之无双利刃 is of the later 神兵: the share is taken, nothing given.
  world.xt(`${H}.${C}_8`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = jjttOf(o);
    if (r.level <= JJTT.last || r.share) return ctx.reply({ suc: false, bn: [] }, `${C}_8`);
    r.share = true;
    await deps.save(o);
    ctx.reply({ suc: true, bn: [] }, `${C}_8`);
  });

  // The fights of 试炼 2–4, the 挑战祝福 with the room's 10.
  addHandlerFight(world, C, async (ctx, owner, t) => {
    const o = owner as JJTTOwner;
    const r = jjttOf(o);
    daily(r);
    const blessed = killsOf(o, r) >= JJTT.kills;
    const passed = (w: PetOwner): Msg[] => {
      const x = jjttOf(w as JJTTOwner);
      if (x.level === r.level) advance(w as JJTTOwner, x, x.level + 1);
      return [];
    };
    if (r.level === 2) {
      return {
        race: JJTT.pomoon.race,
        level: JJTT.pomoon.level,
        adjust: (b: Battle) => {
          b.insist = JJTT.insist;
          if (blessed) {
            b.mine.stages.def = Math.min(6, (b.mine.stages.def ?? 0) + 1);
            b.mine.stages.sdef = Math.min(6, (b.mine.stages.sdef ?? 0) + 1);
          }
        },
        onWin: passed,
      };
    }
    if (r.level === 3) {
      const twin = JJTT.twins[Number(ctx.params.id) === 1 ? 1 : 0];
      return {
        race: twin.race,
        level: twin.level,
        adjust: (b: Battle) => {
          b.wild.pet.skills = twin.skills.map((id) => skillOf(t, id));
          if (blessed) b.mine.timed.push({ who: "self", kind: "regen", turns: 99, left: 99, n: JJTT.regen, from: "挑战祝福" } as Battle["mine"]["timed"][number]);
        },
        onWin: passed,
      };
    }
    if (r.level === 4) {
      if ((r.time ?? 0) >= JJTT.tries) return "今天的挑战次数已用完";
      r.time = (r.time ?? 0) + 1;
      await deps.save(o);
      return {
        race: JJTT.fantianBoss.race,
        level: JJTT.fantianBoss.level,
        adjust: (b: Battle) => {
          if (!blessed) return;
          for (const k of ["atk", "def", "satk", "sdef", "spd"] as const) b.mine.stages[k] = Math.min(6, (b.mine.stages[k] ?? 0) + 1);
        },
        onWin: passed,
      };
    }
    return r.level > JJTT.last ? "你已经通过了全部的试炼哦！" : "这一关不需要战斗哦！";
  });
}
