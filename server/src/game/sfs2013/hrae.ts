// 辉刃艾恩！神兵合体！ (May 2014, 荒之雪原's btnHRAE: activityres/activity140523/hrae) for the 2013 server:
// three 试炼 in turn, then 艾恩 and 烈魄 made one, 辉刃艾恩. HolidayExtension:
//
//   140523HuiRenAyn_panel {}       -> {p, hae, hlp, lt}   the 试炼 now (0 王者之风, 1 神兵之力, 2 辉刃艾恩's
//        最终试炼, 3 all passed, 4 合体 done), an 艾恩 had (艾小恩 or 艾恩), a 烈魄 had (小魄 or 烈魄), the
//        最终试炼's tries left today
//   140523HuiRenAyn_buypass {}     -> {r}   the 试炼 now passed for 星币 (48, 88, 168; 101 too few)
//   140523HuiRenAyn_fuse {ae, lp}  -> {r}   the 艾恩 ae and the 烈魄 lp (the bag's) made one: ae becomes
//        辉刃艾恩, Lv1, 0 学习力, its 性格 and 天赋 kept ("合体产生的辉刃艾恩拥有原艾恩的性格和天赋"); lp is gone
//   startFight(99, {handler: "140523HuiRenAyn_f"})   the 试炼 now:
//        王者之风, 艾恩's 意志不灭 ("第一次被打败时将浴火重生，回复全部体力");
//        神兵之力, 烈魄's 剑魂之怒 ("每5回合发出怒吼，令对方害怕");
//        最终试炼, 辉刃艾恩: "每5回合降低对方的防御、特防等级1级", 浴火重生 once and then 200 体力 back each
//        round; five tries a day.
//
// The 试炼's words and prices are the panels'. The 2014 server is lost. RECONSTRUCTED: the foes' levels,
// the 最终试炼's tries a day.

import { addHandlerFight, type Battle } from "./battle.ts";
import { inFight } from "./fighting.ts";
import { detailOf, learntFor, makePet, statsOf, type PetOwner, type PetRecord, type PetTables } from "./pets.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";
const C = "140523HuiRenAyn";

export const HRAE = {
  aien: [2048, 2049],
  liepo: [2084, 2085],
  fused: 2086,
  /** The 试炼: the foe and its level (RECONSTRUCTED), the 星币 that pass it (the buy panel's). */
  trials: [
    { race: 2049, level: 80, price: 48 },
    { race: 2085, level: 85, price: 88 },
    { race: 2086, level: 100, price: 168 },
  ],
  /** RECONSTRUCTED: the 最终试炼's tries a day. */
  tries: 5,
};

export interface HraeRec {
  /** The 试炼 now (3: all passed, 4: 合体 done). */
  p?: number;
  day?: string;
  left?: number;
}
export interface HraeOwner extends PetOwner {
  xingbi?: number;
  hrae?: HraeRec;
}
export interface HraeDeps {
  load(ctx: XtContext): Promise<HraeOwner>;
  save(o: HraeOwner): Promise<void>;
  today(): string;
  tables(): Promise<PetTables>;
}

export function installHrae(world: World, deps: HraeDeps): void {
  const rec = (o: HraeOwner) => {
    const r = (o.hrae ??= {});
    if (r.day !== deps.today()) Object.assign(r, { day: deps.today(), left: HRAE.tries });
    return r;
  };
  const all = (o: HraeOwner): PetRecord[] => [...(o.pets ?? []), ...(o.storage ?? [])];
  const had = (o: HraeOwner, line: number[]) => all(o).some((p) => line.includes(p.race));

  world.xt(`${H}.${C}_panel`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    await deps.save(o);
    ctx.reply({ p: r.p ?? 0, hae: had(o, HRAE.aien), hlp: had(o, HRAE.liepo), lt: r.left ?? 0 }, `${C}_panel`);
  });
  world.xt(`${H}.${C}_buypass`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const trial = HRAE.trials[r.p ?? 0];
    if (!trial) return ctx.reply({ r: 0 }, `${C}_buypass`);
    if ((o.xingbi ?? 0) < trial.price) return ctx.reply({ r: 101 }, `${C}_buypass`);
    o.xingbi = (o.xingbi ?? 0) - trial.price;
    r.p = (r.p ?? 0) + 1;
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    ctx.reply({ r: 1 }, `${C}_buypass`);
  });
  addHandlerFight(world, `${C}_f`, async (_ctx, owner) => {
    const o = owner as HraeOwner;
    const r = rec(o);
    const p = r.p ?? 0;
    const trial = HRAE.trials[p];
    if (!trial) return "你已经通过了辉刃艾恩的全部试炼！";
    if (p === 2 && (r.left ?? 0) <= 0) return "今天的挑战次数已经用完，明天再来试试吧。";
    // The 最终试炼's tries are counted as it begins (HuiRenAiEnData.decLeftTime, at its end on the client).
    if (p === 2) {
      r.left = (r.left ?? 0) - 1;
      await deps.save(o);
    }
    return {
      race: trial.race,
      level: trial.level,
      boss: p === 1 ? { fearEvery: 5 } : p === 2 ? { downEvery: { every: 5, stats: ["def", "sdef"], delta: -1 }, reviveHeal: 200 } : undefined,
      adjust: p === 1 ? undefined : (b: Battle) => void (b.wild.revive = true),
      onWin: (w) => {
        const x = rec(w as HraeOwner);
        if ((x.p ?? 0) === p) x.p = p + 1;
        return [];
      },
    };
  });
  world.xt(`${H}.${C}_fuse`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const ae = (o.pets ?? []).find((p) => p.id === (Number(ctx.params.ae) | 0) && HRAE.aien.includes(p.race));
    const lp = (o.pets ?? []).find((p) => p.id === (Number(ctx.params.lp) | 0) && HRAE.liepo.includes(p.race));
    // Not in the middle of a battle (its 亚比 would be changed or gone under it).
    if ((r.p ?? 0) !== 3 || !ae || !lp || inFight(world, o.id)) return ctx.reply({ r: 0 }, `${C}_fuse`);
    const t = await deps.tables();
    // "合体产生的辉刃艾恩为1级，0学习力且艾恩固化有效": 艾恩's 性格, 天赋 and 固化 kept; 烈魄 used up.
    const fresh = makePet(t, HRAE.fused, 1, deps.today(), ae.id, ae.character);
    ae.race = HRAE.fused;
    ae.level = 1;
    ae.exp = 0;
    ae.ev = [0, 0, 0, 0, 0, 0];
    ae.skills = fresh.skills;
    ae.learned = learntFor(t, HRAE.fused, 1, fresh.skills);
    ae.hp = statsOf(ae, t)[0];
    o.pets = (o.pets ?? []).filter((p) => p !== lp);
    r.p = 4;
    await deps.save(o);
    ctx.reply({ pm: detailOf(ae, o, t) }, "2201");
    ctx.reply({ r: 1 }, `${C}_fuse`);
  });
}
