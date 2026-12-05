// 海盗王的试炼 (蒙奇 / 王者蒙奇, May 2013; its panel the copy of January 2014, activityres/activity130530/
// hdwdsl/hdwdsl_ml, "活动时间：2014.1.3-2014.1.16") for the 2013 server, HolidayExtension: "帮助蒙奇完成
// 试炼任务，最高可获得100级的王者蒙奇！小贴士：完成初级试炼获得蒙奇，通过高级试炼将它升到50级后带走它！"
//
//   初级试炼 (Hdwds_PrimaryPl, FULL_SCHEDULE [8, 1, 1]), once:
//     锄强扶弱  打败8只木桶小怪: the wild 木桶小怪 (1554) of 麻吉海盗船 beaten or caught (the panel sends
//               _HZW2 {id: 0} at each such battle's end: each must be a real one, tally beat:1554 / catch:1554)
//     严惩海盗  玩“斑比向前冲”达到800分 (game/ninja/ninjarush in 体育馆: HDWDSL_PRIMARY_GAME_DONE)
//     路见不平  玩海灵灵大作战达到500分 (game/hungrymonster in 海洋神域: HDWDSL_PRIMARY_HAILL_GAME_DONE)
//     all three: "完成初级试炼获得蒙奇！" (Hdwds_GetMengQi) and the 高级试炼.
//   高级试炼 (Hdwds_SuperPl, FULL_SCHEDULE [[3, 3], [5, 5, 3], [1, 1, 3]]), each day three tasks, one of
//   each row; each done "奖励：蒙奇专属30000" ("完成每日试炼，给蒙奇增加专属经验90000！"):
//     完成航海任务: hdwdsl_jh1 抵挡3波海盗小兵 or hdwdsl_jh2 战胜海盗boss三次, three times (their
//               HDWDSL_SUPER_INTER_FRIST_END {isWin}: _HZW2 {id: 0})
//     the second: 通过任意5层单人时空隧道 (towerclear), 在魔方迷宫战胜任意5只亚比 (cube) or 通过任意3层
//               模拟对战空间 (vfight:<floor>: virtualfight.ts); the server tells each step (_HZW9) and the
//               last (_HZW5) as it happens, from _HZW3 {id: 1} on
//     the third, scene items: Hdwds_SceneItem0 in 麻吉海盗船 (木桶小怪's "此树是我栽，此路是我开！想成为
//               海盗王，先通过我木桶大军的考验！", FIGHT_WITH_NPC_TEAM 46), Hdwds_SceneItem1 in 龙之宝藏
//               (马卡隆's "想拿到龙之宝藏，我马卡隆可不是那么好对付的！", team 47), both then _HZW2 {id: 2};
//               or Hdwds_SceneItem2 in 生态园 (哒哒雁: "你能帮我去动物捕捉里的狗狗之家捕捉三只小狗吗？"):
//               three of 狗狗之家's dogs caught (zoo:31–34, tally.ts) from _HZW3 {id: 2} on, told as above
//     星币完成: a task done at once for 10 星币 ("你确定要花费10星币").
//   蒙奇 itself: "通过试炼将我练到50级，就可以带我走咯！" Above 50 it is taken (_HZW6: "获得了N级的王者蒙奇！领走后
//   还可以放回来继续试炼升级哦！"); the 专属经验 is then 累积经验 that 放入王者蒙奇 (_HZW7) gives a 王者蒙奇 of the
//   bag ("100级以下的蒙奇可以吸收专属经验！"), till "你的蒙奇已经到达100级，成为无敌海盗王——王者蒙奇啦！".
//
//   20130531_HZW1 {}          -> {haspet (0, 1 taken, 2 at 100), getpet, task1type…task3type, exp, level,
//                                 task1scl…task3scl}   the 初级试炼's counts before getpet, else today's
//   20130531_HZW2 {id}        -> {res}
//   20130531_HZW3 {id}        -> {res}   a task begun (1: the 时空隧道 / 魔方迷宫; 2: 狗狗之家)
//   20130531_HZW4 {}          -> {res}   abandoned
//   20130531_HZW5             <- {taskid}   (pushed) a told task done
//   20130531_HZW6 {}          -> {res}   蒙奇 taken: a 王者蒙奇 of its level
//   20130531_HZW7 {pmid}      -> {res, level}   the 累积经验 into that 王者蒙奇
//   20130531_HZW8 {id}        -> {res: 1, 101 星币不足, 3 done}
//   20130531_HZW9             <- {taskid, tasktype, currentscl, petget}   (pushed) a told task's step
//
// The 2013 server is lost. From the numbers (蒙奇's own curve, 1576 / 1577 from 40): 30000 a task makes
// 50 in six tasks and 100 in about 42, the activity's fourteen days at three a day. RECONSTRUCTED: the
// trial 蒙奇 begins at Lv1; the day's three tasks drawn at random; the teams 46 (three 木桶小怪) and 47
// (马卡隆) at the level of the player's strongest 亚比, as the quests' teams (questfights.ts).

import { gainExp, type Msg } from "./battle.ts";
import { expToNext, type PetOwner, type PetRecord, type PetTables } from "./pets.ts";
import { NOT_NOW, addNpcTeam, teamLevel } from "./questfights.ts";
import type { World, XtContext } from "./server.ts";
import { tallyOf, watchTally } from "./tally.ts";

const H = "HolidayExtension";
const C = "20130531";

export const HDWDSL = {
  wild: 1554,
  mengqi: 1576,
  king: 1577,
  /** 蒙奇 becomes 王者蒙奇 (its species' own evolution). */
  kingAt: 40,
  /** Taken above this level (Hdwds_SuperPl btnTake: level > 50). */
  takeAbove: 50,
  primary: [8, 1, 1],
  games: ["game:gameNinjaRush:800", "game:gameHungryMonster:500"],
  /** FULL_SCHEDULE: each row's types (1-based) and their counts. */
  full: [
    [3, 3],
    [5, 5, 3],
    [1, 1, 3],
  ],
  /** The types each row is drawn from. */
  types: [2, 3, 3],
  exp: 30000,
  price: 10,
  /** 狗狗之家's four (game/catchanimal CAMapConfig map 3: bomei, hashiqi, tianyuan, qiutian). */
  dogs: [31, 32, 33, 34],
  teams: { wooden: 46, macaron: 47 },
  macaron: 1592,
};

export interface HdwdslRec {
  /** 初级试炼's counts. */
  p: number[];
  /** The 木桶小怪 beaten or caught before (or claimed since). */
  seen: number;
  getpet?: boolean;
  /** The trial 蒙奇: level, exp toward the next, all it gained. */
  lv: number;
  exp: number;
  total: number;
  took?: boolean;
  /** 累积经验 not yet put into a 王者蒙奇. */
  pend: number;
  /** A 王者蒙奇 at 100. */
  done?: boolean;
  day?: string;
  types: number[];
  scl: number[];
  /** Tasks begun today (_HZW3), by row. */
  on: boolean[];
  /** Today's scene task's battle won. */
  won?: boolean;
}

export interface HdwdslOwner extends PetOwner {
  hdwdsl?: HdwdslRec;
  xingbi?: number;
}

export interface HdwdslDeps {
  load(ctx: XtContext): Promise<HdwdslOwner>;
  save(o: PetOwner): Promise<void>;
  tables(): Promise<PetTables>;
  today(): string;
  rng?: () => number;
  givePet(o: PetOwner, race: number, level: number, adjust?: (p: PetRecord) => void): Promise<Msg[]>;
  /** The probes' shortcut (?dev=1 only): 20130531_revival {lv} — 初级试炼 done, the trial 蒙奇 at that level. */
  dev?: boolean;
}

const wildCount = (o: object) => tallyOf(o, `beat:${HDWDSL.wild}`) + tallyOf(o, `catch:${HDWDSL.wild}`);

export function hdwdslOf(o: HdwdslOwner): HdwdslRec {
  return (o.hdwdsl ??= { p: [0, 0, 0], seen: wildCount(o), lv: 1, exp: 0, total: 0, pend: 0, types: [1, 1, 1], scl: [0, 0, 0], on: [false, false, false] });
}

/** The trial 蒙奇's race at a level. */
const trialRace = (lv: number) => (lv < HDWDSL.kingAt ? HDWDSL.mengqi : HDWDSL.king);

/** 专属经验: the trial 蒙奇's levels, or 累积经验 once it is taken. */
export function trialExp(h: HdwdslRec, t: PetTables, gained: number): void {
  if (h.done) return;
  if (h.took) {
    h.pend += gained;
    return;
  }
  h.total += gained;
  h.exp += gained;
  while (h.lv < 100 && h.exp >= expToNext({ race: trialRace(h.lv), level: h.lv }, t)) {
    h.exp -= expToNext({ race: trialRace(h.lv), level: h.lv }, t);
    h.lv++;
  }
  if (h.lv >= 100) h.exp = 0;
}

export function installHdwdsl(world: World, deps: HdwdslDeps): void {
  const rng = deps.rng ?? Math.random;
  const reply = (ctx: XtContext, k: string, body: Record<string, unknown>) => ctx.reply(body, `${C}_${k}`);
  /** Today's three tasks (drawn anew each day). */
  const daily = (h: HdwdslRec) => {
    const day = deps.today();
    if (h.day === day) return;
    h.day = day;
    h.types = HDWDSL.types.map((n) => 1 + Math.floor(rng() * n));
    h.scl = [0, 0, 0];
    h.on = [false, false, false];
    h.won = false;
  };
  const fullOf = (h: HdwdslRec, row: number) => HDWDSL.full[row][h.types[row] - 1];
  /** A row's task done: its 专属经验. */
  const finish = async (h: HdwdslRec, row: number) => {
    h.scl[row] = fullOf(h, row);
    h.on[row] = false;
    trialExp(h, await deps.tables(), HDWDSL.exp);
  };
  /** 蒙奇's level: the trial one's, or once taken the highest of the player's 王者蒙奇. */
  const kingLevel = (o: HdwdslOwner, h: HdwdslRec) =>
    Math.max(h.lv, ...(h.took ? [...(o.pets ?? []), ...(o.storage ?? [])].filter((p) => p.race === HDWDSL.king).map((p) => p.level) : []));

  world.xt(`${H}.${C}_HZW1`, async (ctx) => {
    const o = await deps.load(ctx);
    const h = hdwdslOf(o);
    daily(h);
    await deps.save(o);
    const level = kingLevel(o, h);
    const scl = h.getpet ? h.scl : h.p;
    reply(ctx, "HZW1", {
      haspet: h.done || (h.took && level >= 100) ? 2 : h.took ? 1 : 0,
      getpet: !!h.getpet,
      task1type: h.types[0], task2type: h.types[1], task3type: h.types[2],
      exp: h.took ? h.pend : h.total,
      level,
      task1scl: scl[0], task2scl: scl[1], task3scl: scl[2],
    });
  });

  world.xt(`${H}.${C}_HZW2`, async (ctx) => {
    const o = await deps.load(ctx);
    const h = hdwdslOf(o);
    daily(h);
    const id = Number(ctx.params.id) | 0;
    let ok = false;
    if (!h.getpet) {
      if (id === 0 && h.p[0] < HDWDSL.primary[0] && wildCount(o) > h.seen) {
        h.seen++;
        h.p[0]++;
        ok = true;
      } else if ((id === 1 || id === 2) && h.p[id] < 1 && tallyOf(o, HDWDSL.games[id - 1]) > 0) {
        h.p[id] = 1;
        ok = true;
      }
      if (h.p.every((n, i) => n >= HDWDSL.primary[i])) h.getpet = true;
    } else if (!h.done) {
      if (id === 0 && h.scl[0] < fullOf(h, 0)) {
        h.scl[0]++;
        if (h.scl[0] >= fullOf(h, 0)) await finish(h, 0);
        ok = true;
      } else if (id === 2 && h.types[2] < 3 && h.won && h.scl[2] < fullOf(h, 2)) {
        await finish(h, 2);
        ok = true;
      }
    }
    if (ok) await deps.save(o);
    reply(ctx, "HZW2", { res: ok });
  });

  world.xt(`${H}.${C}_HZW3`, async (ctx) => {
    const o = await deps.load(ctx);
    const h = hdwdslOf(o);
    daily(h);
    const id = Number(ctx.params.id) | 0;
    const ok = !!h.getpet && (id === 1 || id === 2) && h.scl[id] < fullOf(h, id);
    if (ok) {
      h.on[id] = true;
      await deps.save(o);
    }
    reply(ctx, "HZW3", { res: ok });
  });

  world.xt(`${H}.${C}_HZW4`, async (ctx) => {
    const o = await deps.load(ctx);
    const h = hdwdslOf(o);
    h.on = [false, false, false];
    await deps.save(o);
    reply(ctx, "HZW4", { res: true });
  });

  world.xt(`${H}.${C}_HZW6`, async (ctx) => {
    const o = await deps.load(ctx);
    const h = hdwdslOf(o);
    if (!h.getpet || h.took || h.lv <= HDWDSL.takeAbove) return reply(ctx, "HZW6", { res: false });
    const exp = h.exp;
    const msgs = await deps.givePet(o, HDWDSL.king, h.lv, (p) => void (p.exp = exp));
    if (!msgs.length && !(o.storage ?? []).some((p) => p.race === HDWDSL.king)) return reply(ctx, "HZW6", { res: false });
    h.took = true;
    h.pend = 0;
    h.exp = 0;
    await deps.save(o);
    for (const [c, b] of msgs) ctx.reply(b, c);
    reply(ctx, "HZW6", { res: true, level: h.lv });
  });

  world.xt(`${H}.${C}_HZW7`, async (ctx) => {
    const o = await deps.load(ctx);
    const h = hdwdslOf(o);
    const id = Number(ctx.params.pmid) | 0;
    const pet = (o.pets ?? []).find((p) => p.id === id && p.race === HDWDSL.king);
    if (!h.took || h.done || !pet || pet.level >= 100 || h.pend <= 0) return reply(ctx, "HZW7", { res: false, level: pet?.level ?? 0 });
    const { msgs } = gainExp(await deps.tables(), pet, h.pend);
    h.pend = 0;
    h.lv = pet.level;
    if (pet.level >= 100) h.done = true;
    await deps.save(o);
    for (const [c, b] of msgs) ctx.reply(b, c);
    reply(ctx, "HZW7", { res: true, level: pet.level });
  });

  world.xt(`${H}.${C}_HZW8`, async (ctx) => {
    const o = await deps.load(ctx);
    const h = hdwdslOf(o);
    daily(h);
    const id = Number(ctx.params.id) | 0;
    if (!h.getpet || h.done || id < 0 || id > 2) return reply(ctx, "HZW8", { res: 0 });
    if (h.scl[id] >= fullOf(h, id)) return reply(ctx, "HZW8", { res: 3 });
    if ((o.xingbi ?? 0) < HDWDSL.price) return reply(ctx, "HZW8", { res: 101 });
    o.xingbi = (o.xingbi ?? 0) - HDWDSL.price;
    await finish(h, id);
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    reply(ctx, "HZW8", { res: 1 });
  });

  if (deps.dev)
    world.xt(`${H}.${C}_revival`, async (ctx) => {
      const o = await deps.load(ctx);
      const h = hdwdslOf(o);
      h.p = [...HDWDSL.primary];
      h.getpet = true;
      h.lv = Math.max(1, Math.min(100, Number(ctx.params.lv) | 0 || 1));
      h.exp = 0;
      await deps.save(o);
      reply(ctx, "revival", { ok: true });
    });

  // The told tasks: the 时空隧道's floors, the 魔方迷宫's wins and 模拟对战's floors (the second row), 狗狗之家's
  // dogs (the third), each from its _HZW3 on; the caller saves the owner.
  let tables: PetTables | undefined;
  void deps.tables().then((t) => (tables = t));
  const ROW_OF: Record<string, [number, number]> = {
    towerclear: [1, 1],
    cube: [1, 2],
    ...Object.fromEntries(HDWDSL.dogs.map((d) => [`zoo:${d}`, [2, 3] as [number, number]])),
  };
  watchTally(world, (owner, key) => {
    const at: [number, number] | undefined = key.startsWith("vfight:") ? [1, 3] : Object.hasOwn(ROW_OF, key) ? ROW_OF[key] : undefined;
    const h = (owner as HdwdslOwner).hdwdsl;
    if (!at || !h?.getpet || h.done || h.day !== deps.today() || !tables) return [];
    const [row, type] = at;
    if (!h.on[row] || h.types[row] !== type || h.scl[row] >= fullOf(h, row)) return [];
    h.scl[row]++;
    const out: Msg[] = [[`${C}_HZW9`, { taskid: row, tasktype: type, currentscl: h.scl[row], petget: true }]];
    if (h.scl[row] >= fullOf(h, row)) {
      h.on[row] = false;
      trialExp(h, tables, HDWDSL.exp);
      out.push([`${C}_HZW5`, { taskid: row }]);
    }
    return out;
  });

  // The scene tasks' teams, while that task is today's and not yet done.
  const sceneTeam = (type: number, lead: number[], boss: boolean) => (_ctx: XtContext, o: PetOwner) => {
    const h = (o as HdwdslOwner).hdwdsl;
    if (!h?.getpet || h.done || h.day !== deps.today() || h.types[2] !== type || h.scl[2] >= fullOf(h, 2)) return NOT_NOW;
    const [first, ...rest] = lead;
    return {
      race: first,
      level: teamLevel(o, boss),
      team: rest.map((race) => ({ race, level: teamLevel(o) })),
      onWin: (w: PetOwner) => {
        const wh = (w as HdwdslOwner).hdwdsl;
        if (wh) wh.won = true;
        return [];
      },
    };
  };
  addNpcTeam(world, HDWDSL.teams.wooden, sceneTeam(1, [HDWDSL.wild, HDWDSL.wild, HDWDSL.wild], false));
  addNpcTeam(world, HDWDSL.teams.macaron, sceneTeam(2, [HDWDSL.macaron], true));
}
