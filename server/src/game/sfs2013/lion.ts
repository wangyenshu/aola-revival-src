// 炼狱战狮 and 炼狱狮王 (April 2013; their panels the copies of January 2014, of the re-run of September
// 2013) for the 2013 server, HolidayExtension.
//
// 唤醒回忆！对决炼狱战狮！ (activityres/activity130418/fightlion): "为了救回辛巴的老爸——炼狱战狮，我们决定和它来一
// 场对决！战胜可以获得战狮亚比蛋。唤醒战狮回忆，它会慢慢苏醒、认出辛巴！每次唤醒都可以降低它的等级（最多降到80级）":
// LV.120, 110, 100, 80 as the three 回忆 (its three little games, fightlion_task_0–2) are done, five minutes'
// rest after each ("辛巴正在休息，待会再带它去唤醒战狮的记忆吧！"), or 1 星币 a minute of it; 购买炼狱战狮 150 星币.
//   20130415lion_get {} -> {ps, cd, bg, fg, act}   the 回忆 done (0–3), the rest left (seconds), the egg
//        bought, 炼狱战狮 beaten, the activity on
//   20130415lion_finish {suc} -> {suc}   a 回忆 done (suc) or left; the rest begins either way (the panel's)
//   20130415lion_clear {wm} -> {res, rm}   wm minutes of the rest for wm 星币
//   20130415lion_buy {} -> {res}   辛巴's egg (战狮亚比蛋, 1537) for 150 星币, once
//   startFight(99, {handler: "20130315LionFight"})   炼狱战狮 (1538); a win brings 辛巴's egg, once
//
// 圣石计划！炼狱战狮超进化！ (activity130425/superlion): "放入辛巴，就可以开启炼狱狮王的挑战啦！战胜炼狱狮王就可以超进
// 化辛巴！"; or the 超进化机会 for 240 星币 ("炼狱狮王进化机会总共只能获得1次哦！"); "超进化后，亚比的等级会变为1级，天赋
// 不变，但学习力会清零": 辛巴 (1537) or 炼狱战狮 (1538) becomes 炼狱狮王 (1539).
//   130426lion_panel {} -> {fight, state, chip}   fight 1 to win, 2 won, 3 evolved; state the 亚比 put
//        (0 none, 1 辛巴, 2 炼狱战狮); chip the 圣石碎片 (the April 2013 stage the re-run's panel skips: 0)
//   130426lion_put {state} -> {state}   辛巴 (1) or 炼狱战狮 (2) put, if the bag has one
//   130426lion_win {} -> {res}   the win for 240 星币
//   130426lion_evo {pId} -> {suc}   the 超进化 (the 亚比's new self as 2201 first)
//   startFight(99, {handler: "130426lion"})   炼狱狮王 (1539)
//
// The 2013 server is lost. RECONSTRUCTED: 炼狱狮王's level (100: the panel shows none).

import { addHandlerFight, type Msg } from "./battle.ts";
import { detailOf, followVar, type PetOwner, type PetRecord, type PetTables } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";
import { rebornAs } from "./superevo.ts";

const H = "HolidayExtension";

export const FIGHTLION = {
  race: 1538,
  /** Its level as the 回忆 are done (sch_0–3). */
  levels: [120, 110, 100, 80],
  memories: 3,
  rest: 5 * 60,
  egg: 1537,
  eggPrice: 150,
};
export const SUPERLION = { race: 1539, level: 100, from: [1537, 1538], to: 1539, price: 240 };

export interface LionRec {
  /** 炼狱战狮: the 回忆 done, the rest's end (ms), the egg bought, it beaten. */
  ps?: number;
  restUntil?: number;
  bought?: boolean;
  won?: boolean;
  /** 炼狱狮王: the 亚比 put (1 辛巴, 2 炼狱战狮), 1 to win / 2 won / 3 evolved. */
  put?: number;
  fight?: number;
}
export interface LionOwner extends PetOwner {
  items?: Record<string, Record<string, number>>;
  xingbi?: number;
  followPet?: number;
  lion?: LionRec;
}
export interface LionDeps {
  load(ctx: XtContext): Promise<LionOwner>;
  save(o: PetOwner): Promise<void>;
  tables(): Promise<PetTables>;
  now(): number;
}

const rec = (o: LionOwner) => (o.lion ??= {});

export function installLion(world: World, deps: LionDeps): void {
  const restLeft = (r: LionRec) => Math.max(0, Math.ceil(((r.restUntil ?? 0) - deps.now()) / 1000));
  const pay = (ctx: XtContext, o: LionOwner, price: number) => {
    if ((o.xingbi ?? 0) < price) return false;
    o.xingbi = (o.xingbi ?? 0) - price;
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    return true;
  };
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [c, b] of msgs) ctx.reply(b, c);
  };

  // ---- 炼狱战狮
  world.xt(`${H}.20130415lion_get`, async (ctx) => {
    const r = rec(await deps.load(ctx));
    ctx.reply({ ps: r.ps ?? 0, cd: restLeft(r), bg: !!r.bought, fg: !!r.won, act: true }, "20130415lion_get");
  });
  world.xt(`${H}.20130415lion_finish`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const asked = ctx.params.suc === true || ctx.params.suc === "true" || ctx.params.suc === 1;
    const suc = asked && (r.ps ?? 0) < FIGHTLION.memories && restLeft(r) === 0;
    if (suc) r.ps = (r.ps ?? 0) + 1;
    r.restUntil = deps.now() + FIGHTLION.rest * 1000;
    await deps.save(o);
    ctx.reply({ suc }, "20130415lion_finish");
  });
  world.xt(`${H}.20130415lion_clear`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const left = restLeft(r);
    const wm = Math.min(Number(ctx.params.wm) | 0, Math.ceil(left / 60));
    if (wm <= 0) return ctx.reply({ res: 0, rm: 0 }, "20130415lion_clear");
    if (!pay(ctx, o, wm)) return ctx.reply({ res: 101, rm: 0 }, "20130415lion_clear");
    r.restUntil = (r.restUntil ?? 0) - wm * 60 * 1000;
    await deps.save(o);
    ctx.reply({ res: 1, rm: wm }, "20130415lion_clear");
  });
  world.xt(`${H}.20130415lion_buy`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if (r.bought) return ctx.reply({ res: 9 }, "20130415lion_buy");
    if (!pay(ctx, o, FIGHTLION.eggPrice)) return ctx.reply({ res: 101 }, "20130415lion_buy");
    r.bought = true;
    const msgs = eggNow(o, FIGHTLION.egg);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 1 }, "20130415lion_buy");
  });
  addHandlerFight(world, "20130315LionFight", async (_ctx, owner) => {
    const r = rec(owner as LionOwner);
    if (r.won) return "你已经战胜炼狱战狮了哦！";
    return {
      race: FIGHTLION.race,
      level: FIGHTLION.levels[Math.min(r.ps ?? 0, FIGHTLION.memories)],
      onWin: (w: PetOwner) => {
        const rw = rec(w as LionOwner);
        if (rw.won) return [];
        rw.won = true;
        return eggNow(w as LionOwner, FIGHTLION.egg);
      },
    };
  });

  // ---- 炼狱狮王
  const fightOf = (r: LionRec) => Math.max(1, r.fight ?? 1);
  world.xt(`${H}.130426lion_panel`, async (ctx) => {
    const r = rec(await deps.load(ctx));
    ctx.reply({ fight: fightOf(r), state: r.put ?? 0, chip: 0 }, "130426lion_panel");
  });
  world.xt(`${H}.130426lion_put`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const state = Number(ctx.params.state) | 0;
    const race = SUPERLION.from[state - 1];
    if (!r.put && race !== undefined && (o.pets ?? []).some((p) => p.race === race)) {
      r.put = state;
      await deps.save(o);
    }
    ctx.reply({ state: r.put ?? 0 }, "130426lion_put");
  });
  world.xt(`${H}.130426lion_win`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if (fightOf(r) >= 2) return ctx.reply({ res: 0 }, "130426lion_win");
    if (!pay(ctx, o, SUPERLION.price)) return ctx.reply({ res: 101 }, "130426lion_win");
    r.fight = 2;
    await deps.save(o);
    ctx.reply({ res: 1 }, "130426lion_win");
  });
  world.xt(`${H}.130426lion_evo`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const id = Number(ctx.params.pId) | 0;
    const pet: PetRecord | undefined = (o.pets ?? []).find((p) => p.id === id);
    if (fightOf(r) !== 2 || !pet || !SUPERLION.from.includes(pet.race)) return ctx.reply({ suc: false }, "130426lion_evo");
    const t = await deps.tables();
    rebornAs(t, pet, SUPERLION.to);
    r.fight = 3;
    await deps.save(o);
    if (o.followPet === pet.id) world.setUserVarOnce(ctx.session, "p", followVar(pet));
    ctx.reply({ pm: detailOf(pet, o, t) }, "2201");
    ctx.reply({ suc: true }, "130426lion_evo");
  });
  addHandlerFight(world, "130426lion", async (_ctx, owner) => {
    const r = rec(owner as LionOwner);
    if (!r.put) return "只有放入辛巴才能挑战";
    if (fightOf(r) >= 2) return "你已经战胜炼狱狮王了哦！";
    return {
      race: SUPERLION.race,
      level: SUPERLION.level,
      onWin: (w: PetOwner) => {
        const rw = rec(w as LionOwner);
        if (fightOf(rw) < 2) rw.fight = 2;
        return [];
      },
    };
  });
}
