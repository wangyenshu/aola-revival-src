// 朱雀神殿's 赤羽 亚比 (scene/temple16) for the 2013 server: the 修炼台, 赤羽神功秘籍, and 忍术修炼
// with its 兑换.
//
// 修炼台 (its three NPCs, IPhoenixService.showEvolutionPanel: phoenix/evolutionpanel of March 2012):
// the first 亚比 of the bag, 赤羽修行者 (736), becomes one of the three others.
//   PetExtension2 54e_1 {pid, t} -> {res: 0, pid, raceId}   (any other res: "进化失败了哦~")
//     t 1  赤羽武士 (737)    Lv30, after a win against the panel's 赤羽武士 (fightWithTaskPet 20737, Lv30)
//     t 2  赤羽阴阳师 (738)  Lv30, after the panel's three questions (NPC 524)
//     t 3  赤羽忍者 (739)    Lv40, with a 蓝宝石
//     t 4  赤羽忍者          Lv40, without one: 20 蓝卷轴 (480)
// “注意：进化成功后会变回1级”: the 亚比 is a Lv1 of its new form, with that level's skills and its 学习力
// cleared, its 天赋 and 性格 kept (as 尤亚's evolution, exchanges.ts).
//
// 赤羽神功秘籍 (as of September 2012, phoenixnew/learnskillpanelnew; the room's button and the
// 修炼台's 技能书 open it, rebuilt phoenix/learnskillpanel): ten skills, each for 5 赤羽卷轴 (587) at
// Lv30, by the panel's table (DataConfig.SKILL_CONDITION).
//   PetExtension2 54e_5 {pid, sid} -> 54e_5 {res, pid, sid}, then 2231 (viewAllSkill's answer, on
//   which the panel shows the 赤羽卷轴 left)
//
// 忍术修炼 (game/hitbrick): its 赤羽卷轴 caught, at the end.
//   PeriodicActiveExtension ZhuQ_1 {b, level} -> {bns: [{type: 2, id: 587, num}]}   (b: twice the
//   number caught; level: the stages passed. The stages hold 2, 3 and 4 of them: GameMapConfig)
// Its 兑换 (HitBrickExchangePanel): the 卷轴 of before, one 赤羽卷轴 each.
//   SynthesizeExtension 57_8 {id, num} -> {res, id}   338 绿卷轴 (478), 339 黄卷轴 (479), 340 蓝卷轴
//   (480); res 1 done, 3 "你不能拥有更多此物品！" (9999)
//
// The 2012 server is lost. RECONSTRUCTED: the 赤羽修行者's win is the last task 亚比 beaten (battle.ts
// taskPetWon); no daily limit for the game or the 兑换 (the panel knows res 307, "你今天的兑换次数已达
// 到上限了哦！", but not the number).

import type { Msg, TaskPetOwner } from "./battle.ts";
import { evolveAtLevel1 } from "./exchanges.ts";
import { inFight } from "./fighting.ts";
import { allSkillsOf, followVar, speciesOf, type PetRecord, type PetTables } from "./pets.ts";
import type { World, XtContext } from "./server.ts";

const ITEM = "2";
/** 赤羽卷轴. */
export const SCROLL = 587;
/** What materials.json gives as the most of an item. */
const MAX = 9999;

export const PHOENIX = 736;
/** 修炼台: t -> the form, the level, what it takes. */
export const EVOLUTIONS: Record<number, { to: number; level: number; vip?: boolean; need?: [number, number] }> = {
  1: { to: 737, level: 30 },
  2: { to: 738, level: 30 },
  3: { to: 739, level: 40, vip: true },
  4: { to: 739, level: 40, need: [480, 20] },
};
/** The task 亚比 the 修炼台 fights for 赤羽武士. */
export const WARRIOR_FIGHT = 20737;

/** 赤羽神功秘籍: skill -> the forms that learn it (DataConfig.SKILL_CONDITION; all at Lv30 for 5 赤羽卷轴). */
export const SECRET_SKILLS: Record<number, number[]> = {
  2257: [737, 739], 2258: [737, 739], 2259: [737, 739],
  14269: [738, 739], 14270: [738, 739], 14271: [738, 739],
  17221: [739], 17222: [739], 17223: [739], 17224: [739],
};
export const SECRET_LEVEL = 30;
export const SECRET_COST = 5;

/** 忍术修炼: the 赤羽卷轴 there are up to each stage (2, 3 and 4 of them). */
export const HITBRICK_UP_TO = [2, 5, 9];
/** 兑换: formula -> the old 卷轴 it takes. */
export const OLD_SCROLLS: Record<number, number> = { 338: 478, 339: 479, 340: 480 };

export interface RedFeatherOwner extends TaskPetOwner {
  id?: number;
  pets?: PetRecord[];
  items?: Record<string, Record<string, number>>;
  followPet?: number;
  vip?: boolean;
}

export interface RedFeatherDeps<O extends RedFeatherOwner> {
  load: (ctx: XtContext) => Promise<O>;
  save: (o: O) => Promise<void>;
  tables: () => Promise<PetTables>;
}

const bag = (o: RedFeatherOwner) => ((o.items ??= {})[ITEM] ??= {});
const have = (o: RedFeatherOwner, id: number) => bag(o)[String(id)] ?? 0;

/** Add (or take, n < 0) an item; the onAmountUpdated that tells the client. */
function change(o: RedFeatherOwner, id: number, n: number): Msg {
  const left = have(o, id) + n;
  if (left > 0) bag(o)[String(id)] = left;
  else delete bag(o)[String(id)];
  return ["onAmountUpdated", { amount: `${ITEM}_${id}_0_${n}` }];
}

/** 忍术修炼's 赤羽卷轴 for an end: b / 2, at most those of the stages reached (level passed). */
export function hitbrickScrolls(b: unknown, level: unknown): number {
  const caught = Math.floor((Number(b) || 0) / 2);
  const stage = Math.max(0, Math.min(HITBRICK_UP_TO.length - 1, Number(level) | 0));
  return Math.max(0, Math.min(caught, HITBRICK_UP_TO[stage]));
}

export function installRedFeather<O extends RedFeatherOwner>(world: World, deps: RedFeatherDeps<O>): void {
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [cmd, body] of msgs) ctx.reply(body, cmd);
  };

  const evolution = world.handlers?.get("PetExtension2.54e_1");
  world.xt("PetExtension2.54e_1", async (ctx, cmd) => {
    const o = await deps.load(ctx);
    const pet = (o.pets ?? []).find((p) => p.id === (Number(ctx.params.pid) | 0));
    if (!pet || pet.race !== PHOENIX) return evolution ? evolution(ctx, cmd) : ctx.reply({ res: 1 }, "54e_1");
    const no = () => ctx.reply({ res: 1 }, "54e_1");
    const kind = Number(ctx.params.t) | 0;
    const e = EVOLUTIONS[kind];
    if (!e || o.pets![0] !== pet || pet.level < e.level || inFight(world, o.id ?? -1)) return no();
    if (e.vip && !o.vip) return no();
    if (e.need && have(o, e.need[0]) < e.need[1]) return no();
    if (kind === 1 && o.taskPetWon !== WARRIOR_FIGHT) return no();
    const t = await deps.tables();
    if (!speciesOf(t, e.to)) return no();
    const msgs = e.need ? [change(o, e.need[0], -e.need[1])] : [];
    if (kind === 1) delete o.taskPetWon;
    evolveAtLevel1(t, pet, e.to);
    await deps.save(o);
    send(ctx, msgs);
    if (o.followPet === pet.id) world.setUserVarOnce(ctx.session, "p", followVar(pet));
    ctx.reply({ res: 0, pid: pet.id, raceId: pet.race }, "54e_1");
  });

  const film = world.handlers?.get("PetExtension2.54e_5");
  world.xt("PetExtension2.54e_5", async (ctx, cmd) => {
    const sid = Number(ctx.params.sid) | 0;
    const forms = SECRET_SKILLS[sid];
    if (!forms) return film ? film(ctx, cmd) : ctx.reply({ res: false }, "54e_5");
    const o = await deps.load(ctx);
    const pet = (o.pets ?? []).find((p) => p.id === (Number(ctx.params.pid) | 0));
    const t = await deps.tables();
    if (!pet || !forms.includes(pet.race) || pet.level < SECRET_LEVEL || have(o, SCROLL) < SECRET_COST || !t.pm.skills[String(sid)]) {
      return ctx.reply({ res: false }, "54e_5");
    }
    if ((pet.learned ?? []).includes(sid) || pet.skills.some((s) => s.id === sid)) return ctx.reply({ res: false }, "54e_5");
    const msgs = [change(o, SCROLL, -SECRET_COST)];
    pet.learned = [...new Set([...(pet.learned ?? []), sid])];
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: true, pid: pet.id, sid }, "54e_5");
    ctx.reply(allSkillsOf(t, pet), "2231");
  });

  world.xt("PeriodicActiveExtension.ZhuQ_1", async (ctx) => {
    const o = await deps.load(ctx);
    const num = Math.min(hitbrickScrolls(ctx.params.b, ctx.params.level), MAX - have(o, SCROLL));
    if (num <= 0) return ctx.reply({ bns: [] }, "ZhuQ_1");
    const msgs = [change(o, SCROLL, num)];
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ bns: [{ type: Number(ITEM), id: SCROLL, num }] }, "ZhuQ_1");
  });

  const synth = world.handlers?.get("SynthesizeExtension.57_8");
  world.xt("SynthesizeExtension.57_8", async (ctx, cmd) => {
    const id = Number(ctx.params.id) | 0;
    const old = OLD_SCROLLS[id];
    if (!old) return synth ? synth(ctx, cmd) : ctx.reply({ res: 0 }, "57_8");
    const o = await deps.load(ctx);
    const num = Math.floor(Number(ctx.params.num) || 0);
    if (num <= 0 || have(o, old) < num) return ctx.reply({ res: 0, id }, "57_8");
    if (have(o, SCROLL) + num > MAX) return ctx.reply({ res: 3, id }, "57_8");
    const msgs = [change(o, old, -num), change(o, SCROLL, num)];
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 1, id }, "57_8");
  });
}
