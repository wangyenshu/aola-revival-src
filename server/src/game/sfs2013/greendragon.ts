// 上古神殿's 龙族力量 (June 2011, 青龙降临: the 青龙 service's greendragon/* panels) for the 2013 server.
//
// 青龙堂's 小龙人敖光 (greendragon/littledragonpanel, LittleDragonPanel): "我们能够在这里相遇，也是有缘，
// 我就派一只小龙人亚比跟随你，希望你能够好好培养它！" Closing his panel asks for the 小龙人:
//   PetExtension2 54e_17 {} -> 54e_17 {res}   res true: a 小龙人 (271) into the bag, or the 仓库 when the
//                                             bag holds six (GetDragonPanel says which); once.
//
// 龙泉杯 (greendragon/dragoncuppanel, DragonCupPanel): "龙泉杯能让失去活力的龙鳞重新获得力量，每天可以清洗
// 5次！"
//   SynthesizeExtension 57_14 {} -> 57_14 {c}         the 清洗 done today
//   SynthesizeExtension 57_11 {} -> 57_11 {res, id}   one 龙鳞: 绿色 407, 红色 408 or 蓝色 409
// The panel knows no failure (it counts the 清洗 and plays the 龙鳞's film whatever the answer), so a
// sixth is refused by the panel itself ("每天只能清洗龙鳞5次哦！") and the server's answer is a 龙鳞.
//
// 青龙宝殿's three 龙族战将 (scene/temple11's npc1–3: IGreenDragonService.showEvolutionPanel;
// greendragon/evolutionpanel): "把你的小龙人锻炼到20级，再收集15个绿色龙鳞 …" (红色 for 龙族神射手, 蓝色
// for 龙族大法师); "小龙人进化为龙族重剑士后，战斗力会更强大，但是等级会变回1级哦！"
//   PetExtension2 54e_1 {pid, t} -> 54e_1 {res: 0, pid, raceId}   (the panel plays its film and shows
//     the 亚比 whatever the answer; other res: not evolved)
//     t 1 龙族重剑士 (302), 15 绿色龙鳞; t 2 龙族神射手 (303), 15 红色; t 3 龙族大法师 (305), 15 蓝色
// Their 学习技能 at Lv40, the 龙族战将 first in the bag (ChallengePanel): 斩龙 (2238) after a win against
// 龙族重剑士 (fightWithTaskPet 10302), 追月 (2240) after the panel's 射击 game, 禁龙咒 (14241) after a
// win against 10303 ("通过试炼的大法师，能够掌握最强的法术"):
//   PetExtension2 54e_18 {pid, sid} -> 54e_18 {res}   res true: already learned ("这只龙族重剑士已经学过…")
//   PetExtension2 54e_5 {pid, sid}  -> 54e_5 {res, pid, sid}, then 2231 (viewAllSkill's answer)
//
// The 2011 server is lost. RECONSTRUCTED: the 小龙人's level (1); the 龙鳞 the 龙泉杯 gives (one of the
// three, as likely each); the fights' level (40, the level the panel asks); that the 龙鳞 are taken
// (15, the number the panel asks for). Not here: 青龙堂's 亚比 that gave 红色 and 绿色龙鳞 in a fight
// (the room of 2011 is lost, its copy has none), and the 2011 抢龙鳞 game (game/robdragon is the copy of
// 2014, whose 龙鳞 are another item).

import type { Msg, TaskPetOwner } from "./battle.ts";
import { evolveAtLevel1 } from "./exchanges.ts";
import { inFight } from "./fighting.ts";
import { allSkillsOf, detailOf, followVar, newPet, speciesOf, type PetRecord, type PetTables } from "./pets.ts";
import type { World, XtContext } from "./server.ts";

const ITEM = "2";
/** What materials.json gives as the most of an item. */
const MAX = 9999;

export const LITTLE_DRAGON = 271;
export const LITTLE_DRAGON_LEVEL = 1;

/** 龙泉杯: the 清洗 a day, and the 龙鳞 (绿色, 红色, 蓝色). */
export const CUP_A_DAY = 5;
export const SCALES = [407, 408, 409];

/** The 龙族战将: t -> the form, the 龙鳞 and how many. */
export const DRAGON_FORMS: Record<number, { to: number; scale: number }> = {
  1: { to: 302, scale: 407 },
  2: { to: 303, scale: 408 },
  3: { to: 305, scale: 409 },
};
export const EVOLVE_LEVEL = 20;
export const SCALES_TO_EVOLVE = 15;

/** Their skills: skill -> the form that learns it and the task 亚比 to beat first (0: the 射击 game). */
export const DRAGON_SKILLS: Record<number, { form: number; beat: number }> = {
  2238: { form: 302, beat: 10302 },
  2240: { form: 303, beat: 0 },
  14241: { form: 305, beat: 10303 },
};
export const SKILL_LEVEL = 40;

export interface GreenDragonRec {
  /** 敖光's 小龙人 given. */
  got?: boolean;
  /** 龙泉杯: the day and the 清洗 done on it. */
  cup?: { day: string; n: number };
}

export interface GreenDragonOwner extends TaskPetOwner {
  id?: number;
  pets?: PetRecord[];
  storage?: PetRecord[];
  items?: Record<string, Record<string, number>>;
  followPet?: number;
  greenDragon?: GreenDragonRec;
}

export interface GreenDragonDeps<O extends GreenDragonOwner> {
  load: (ctx: XtContext) => Promise<O>;
  save: (o: O) => Promise<void>;
  tables: () => Promise<PetTables>;
  today: () => string;
  rng?: () => number;
}

const bag = (o: GreenDragonOwner) => ((o.items ??= {})[ITEM] ??= {});
const have = (o: GreenDragonOwner, id: number) => bag(o)[String(id)] ?? 0;

/** Add (or take, n < 0) an item; the onAmountUpdated that tells the client. */
function change(o: GreenDragonOwner, id: number, n: number): Msg {
  const left = Math.min(MAX, have(o, id) + n);
  if (left > 0) bag(o)[String(id)] = left;
  else delete bag(o)[String(id)];
  return ["onAmountUpdated", { amount: `${ITEM}_${id}_0_${n}` }];
}

export function installGreenDragon<O extends GreenDragonOwner>(world: World, deps: GreenDragonDeps<O>): void {
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [cmd, body] of msgs) ctx.reply(body, cmd);
  };
  const rec = (o: O) => (o.greenDragon ??= {});
  const cup = (o: O) => {
    const r = rec(o);
    if (!r.cup || r.cup.day !== deps.today()) r.cup = { day: deps.today(), n: 0 };
    return r.cup;
  };

  world.xt("PetExtension2.54e_17", async (ctx) => {
    const o = await deps.load(ctx);
    const t = await deps.tables();
    if (rec(o).got || !speciesOf(t, LITTLE_DRAGON)) return ctx.reply({ res: false }, "54e_17");
    const pet = newPet(o as never, t, LITTLE_DRAGON, LITTLE_DRAGON_LEVEL, deps.today()) as PetRecord;
    const msgs: Msg[] = [];
    if ((o.pets ??= []).length < 6) {
      o.pets.push(pet);
      msgs.push(["2201", { pm: detailOf(pet, o as never, t) }]);
    } else (o.storage ??= []).push(pet);
    rec(o).got = true;
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: true }, "54e_17");
  });

  world.xt("SynthesizeExtension.57_14", async (ctx) => {
    const o = await deps.load(ctx);
    ctx.reply({ c: cup(o).n }, "57_14");
  });

  world.xt("SynthesizeExtension.57_11", async (ctx) => {
    const o = await deps.load(ctx);
    const c = cup(o);
    if (c.n >= CUP_A_DAY) return ctx.reply({ res: false }, "57_11");
    const rng = deps.rng ?? Math.random;
    const id = SCALES[Math.min(SCALES.length - 1, Math.floor(rng() * SCALES.length))];
    c.n++;
    const msgs = have(o, id) < MAX ? [change(o, id, 1)] : [];
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: true, id }, "57_11");
  });

  const evolution = world.handlers?.get("PetExtension2.54e_1");
  world.xt("PetExtension2.54e_1", async (ctx, cmd) => {
    const o = await deps.load(ctx);
    const pet = (o.pets ?? []).find((p) => p.id === (Number(ctx.params.pid) | 0));
    if (!pet || pet.race !== LITTLE_DRAGON) return evolution ? evolution(ctx, cmd) : ctx.reply({ res: 1 }, "54e_1");
    const no = () => ctx.reply({ res: 1 }, "54e_1");
    const e = DRAGON_FORMS[Number(ctx.params.t) | 0];
    if (!e || pet.level < EVOLVE_LEVEL || have(o, e.scale) < SCALES_TO_EVOLVE || inFight(world, o.id ?? -1)) return no();
    const t = await deps.tables();
    if (!speciesOf(t, e.to)) return no();
    const msgs = [change(o, e.scale, -SCALES_TO_EVOLVE)];
    evolveAtLevel1(t, pet, e.to);
    await deps.save(o);
    send(ctx, msgs);
    if (o.followPet === pet.id) world.setUserVarOnce(ctx.session, "p", followVar(pet));
    ctx.reply({ res: 0, pid: pet.id, raceId: pet.race }, "54e_1");
  });

  const learned = (pet: PetRecord, sid: number) => (pet.learned ?? []).includes(sid) || pet.skills.some((s) => s.id === sid);

  world.xt("PetExtension2.54e_18", async (ctx) => {
    const o = await deps.load(ctx);
    const pet = (o.pets ?? []).find((p) => p.id === (Number(ctx.params.pid) | 0));
    ctx.reply({ res: !!pet && learned(pet, Number(ctx.params.sid) | 0) }, "54e_18");
  });

  const before = world.handlers?.get("PetExtension2.54e_5");
  world.xt("PetExtension2.54e_5", async (ctx, cmd) => {
    const sid = Number(ctx.params.sid) | 0;
    const s = DRAGON_SKILLS[sid];
    if (!s) return before ? before(ctx, cmd) : ctx.reply({ res: false }, "54e_5");
    const o = await deps.load(ctx);
    const pet = (o.pets ?? []).find((p) => p.id === (Number(ctx.params.pid) | 0));
    const t = await deps.tables();
    const no = () => ctx.reply({ res: false }, "54e_5");
    if (!pet || o.pets![0] !== pet || pet.race !== s.form || pet.level < SKILL_LEVEL || !t.pm.skills[String(sid)]) return no();
    if (learned(pet, sid)) return no();
    if (s.beat && o.taskPetWon !== s.beat) return no();
    if (s.beat) delete o.taskPetWon;
    pet.learned = [...new Set([...(pet.learned ?? []), sid])];
    await deps.save(o);
    ctx.reply({ res: true, pid: pet.id, sid }, "54e_5");
    ctx.reply(allSkillsOf(t, pet), "2231");
  });
}
