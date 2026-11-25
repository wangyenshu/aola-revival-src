// 星辉之城's activities of February–March 2013 for the 2013 server: the trials in which a 小星诺
// (1465, the wild 亚比 of 星辉城池) becomes one of the 星诺. Their panels' commands (the later copies of
// 2013–15 in game/; every reply goes out under the request's own cmd):
//
// 燃烧吧！火星诺 (activityres/activity130228/mars: marsmainpanel, marschallengepanel, marsevohandler,
// marsexercisepanel and the 特训 game marsgame/marsgamepanel), HolidayExtension:
//   20130301_FN1 {}       -> {wininfo, rt, hasevo, hasget}   wininfo: bit i set when 火系大师 i is beaten
//        (摩格, 拉格纳罗斯, 火花龙, 幻炎, 超级悟焰); rt 1 in the second round; hasevo the round's 小星诺
//        evolved; hasget the day's 火纹徽章 taken
//   20130301_FN5 {}       -> {bn}   the day's 火纹徽章 (item 711), as [{type: 2, id, num}]
//   20130301_FN2 {num}    -> {bn}   the 特训 game's 火纹徽章 (num, as the game counts them)
//   20130301_FN3 {index}  -> {res}  星币的力量: the 大师 counted beaten for 5, 10, 20, 30, 40 星币 (1; 12
//        the day's limit)
//   20130301_FN4 {pmid}   -> {res}  the 小星诺 pmid (Lv30 or more) evolves, once all five are beaten
//   20130301_FN6 {}       -> {}     a second round (another 小星诺): after the first evolved
//   54_22 {type: 99, handler: "holiday.FireNuoFight", index}   the 大师 (230066, 230601, 230099, 231296,
//        231434); 3, 6, 10, 15, 20 火纹徽章 ("你的火纹徽章不够哦，快去参加特训吧！"), taken on a win
// 水星诺的试炼 (activityres/activity130228/mercury: mercury_main, mercury_challenge, mercury_inter),
// HolidayExtension:
//   ShuiXingNuo_1 {}      -> {flag, done, gotGift, rt}   flag: bit i the 超强水星诺 i beaten (双防, 体力,
//        暴击, 闪避, 攻击); done the round's 小星诺 evolved; gotGift the day's 水纹徽章 taken
//   ShuiXingNuo_5 {}      -> {suc}  the day's 6 水纹徽章 (item 712)
//   ShuiXingNuo_3 {}      -> {suc}  one 水纹徽章 from the 水之魔法阵 game (five yellow 水球 brought)
//   ShuiXingNuo_4 {id}    -> {res}  星币: the 水星诺 id counted beaten for 5, 10, 20, 30, 40 星币 (1; -1
//        beaten already; 101 too few 星币)
//   ShuiXingNuo_2 {petId} -> {suc}  the 小星诺 (Lv30 or more) evolves, once all five are beaten
//   ShuiXingNuo_6 {}      -> {}     a second round
//   54_22 {type: 99, handler: "ShuiXingNuo20130301", id}   3, 6, 10, 15, 20 水纹徽章, taken on a win
// 数码星诺 (activityres/activity130307/datastar/mainpanel), HolidayExtension:
//   20130308_SMN1 {}      -> {buff, scl, evo, rt, hgn}   buff: each opponent's 属性 frame; scl the 数码点
//        (32 to evolve; the panel gives its prizes at 2, 6, 14, 22); evo the round's 小星诺 evolved; rt
//        rounds started again; hgn 数码星诺 got
//   54_22 {type: 99, handler: "holiday.ShuMaNuo", index}   the 星诺 the panel shows ("战胜其它星诺提升资质"):
//        0 小星诺 Lv40, 1 水星诺 Lv60, 2 火星诺, 3 圣灵星诺 Lv80; a win gives 1, 2, 2, 4 数码点
//   20130308_SMN2 {pmid}  -> {res}  the 小星诺 evolves at 32
//   20130308_SMN3 {}      -> {suc}  a second round (once, after one 数码星诺)
//
// A 小星诺 of Lv30 or more becomes the 星诺 itself (火星诺 1467, 水星诺 1469, 数码星诺 1471: the panels'
// "将30级或以上的小星诺烈焰进化成火星诺", "可将小星诺进化成数码星诺"). The 2013 server is lost. RECONSTRUCTED
// here: the 大师' and 水星诺' levels and 火星诺's in the 数码 panel (Lv60, between those it shows); the day's
// 火纹徽章 (6, as the 水星诺 panel gives its own: "每天免费赠送6个水纹徽章"); the 特训 games' yield (as the
// games count it, up to 20 a day); that a win, not a try, costs the 徽章; and that in 数码星诺's fights
// the player's own 亚比 fight (the panel's "控制数码星诺进入战斗": a 数码星诺 lent for the fight). The 数码点
// prizes of furniture and clothes (536, 537, 2125) are not in the 2013 tables and are not given; its
// 3000 经验 is.

import { addHandlerFight, gainExp, type Msg } from "./battle.ts";
import { followVar, type PetOwner, type PetRecord, type PetTables } from "./pets.ts";
import type { World, XtContext } from "./server.ts";

export const XIAO_XINGNUO = 1465;
export const EVO_LEVEL = 30;
/** The 星诺 a 小星诺 becomes in each trial. */
export const NUO = { fire: 1467, water: 1469, digital: 1471 } as const;

export const FIRE = {
  item: 711,
  daily: 6,
  bosses: [230066, 230601, 230099, 231296, 231434],
  levels: [30, 35, 40, 45, 50],
  cost: [3, 6, 10, 15, 20],
  price: [5, 10, 20, 30, 40],
};
export const WATER = {
  item: 712,
  daily: 6,
  boss: 1469,
  levels: [30, 35, 40, 45, 50],
  cost: [3, 6, 10, 15, 20],
  price: [5, 10, 20, 30, 40],
};
export const DIGITAL = {
  foes: [1465, 1469, 1467, 1473],
  levels: [40, 60, 60, 80],
  points: [1, 2, 2, 4],
  full: 32,
  prizes: { 6: 3000 } as Record<number, number>,
};
/** The 徽章 the January 2013 material table lacks (the later one's rows; the client's are in LaterItems). */
export const STARSHINE_ITEM_ROWS: Record<string, [number, number, number, number, number, string]> = {
  "711": [0, 0, 0, 9999, 0, "火纹徽章"],
  "712": [0, 0, 0, 9999, 0, "水纹徽章"],
};
/** The 特训 games' 徽章 a day, at most. */
export const GAME_DAILY = 20;

interface Round {
  /** Beaten, bit by bit (火, 水), or the 数码点 (数码). */
  won?: number;
  evo?: boolean;
  rt?: number;
  got?: number;
  /** The day the day's 徽章 was taken, and the game's 徽章 that day. */
  daily?: string;
  gameDay?: string;
  game?: number;
}
export interface StarshineRec {
  fire?: Round;
  water?: Round;
  digital?: Round;
}
export interface StarshineOwner extends PetOwner {
  xingbi?: number;
  items?: Record<string, Record<string, number>>;
  starshine?: StarshineRec;
}
export interface StarshineDeps {
  load(ctx: XtContext): Promise<StarshineOwner>;
  save(o: StarshineOwner): Promise<void>;
  tables(): Promise<PetTables>;
  today(): string;
}

const H = "HolidayExtension";
const bag = (o: StarshineOwner) => ((o.items ??= {})["2"] ??= {});
const have = (o: StarshineOwner, id: number) => bag(o)[String(id)] ?? 0;
function addItem(o: StarshineOwner, id: number, n: number): Msg {
  const b = bag(o);
  b[String(id)] = Math.max(0, (b[String(id)] ?? 0) + n);
  if (!b[String(id)]) delete b[String(id)];
  return ["onAmountUpdated", { amount: `2_${id}_0_${n}` }];
}
const bits = (n: number) => [0, 1, 2, 3, 4].every((i) => (n >> i) & 1);

export function installStarshine(world: World, deps: StarshineDeps): void {
  const rec = (o: StarshineOwner) => (o.starshine ??= {});
  const round = (o: StarshineOwner, k: keyof StarshineRec) => (rec(o)[k] ??= {});
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [c, b] of msgs) ctx.reply(b, c);
  };
  const pay = (o: StarshineOwner, price: number) => {
    if ((o.xingbi ?? 0) < price) return false;
    o.xingbi = (o.xingbi ?? 0) - price;
    return true;
  };
  /** Evolve the player's 小星诺 pmid: the pet, or a reason it cannot. */
  const evolveNuo = (ctx: XtContext, o: StarshineOwner, pmid: number, to: number): PetRecord | undefined => {
    const pet = o.pets?.find((p) => p.id === pmid);
    if (!pet || pet.race !== XIAO_XINGNUO || pet.level < EVO_LEVEL) return undefined;
    pet.race = to;
    if ((o as { followPet?: number }).followPet === pet.id) world.setUserVarOnce(ctx.session, "p", followVar(pet));
    return pet;
  };
  const secondRound = (r: Round) => {
    if (!r.evo || (r.rt ?? 0) >= 1) return false;
    r.rt = 1;
    r.evo = false;
    r.won = 0;
    return true;
  };
  /** A 特训 game's 徽章, up to GAME_DAILY a day. */
  const gameGain = (r: Round, n: number) => {
    if (r.gameDay !== deps.today()) {
      r.gameDay = deps.today();
      r.game = 0;
    }
    const k = Math.max(0, Math.min(n, GAME_DAILY - (r.game ?? 0)));
    r.game = (r.game ?? 0) + k;
    return k;
  };

  // ------------------------------------------------------------------ 火星诺
  world.xt(`${H}.20130301_FN1`, async (ctx) => {
    const r = round(await deps.load(ctx), "fire");
    ctx.reply({ wininfo: r.won ?? 0, rt: r.rt ?? 0, hasevo: !!r.evo, hasget: r.daily === deps.today() }, "20130301_FN1");
  });
  world.xt(`${H}.20130301_FN5`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = round(o, "fire");
    if (r.daily === deps.today()) return ctx.reply({ bn: [] }, "20130301_FN5");
    r.daily = deps.today();
    const m = addItem(o, FIRE.item, FIRE.daily);
    await deps.save(o);
    send(ctx, [m]);
    ctx.reply({ bn: [{ type: 2, id: FIRE.item, num: FIRE.daily }] }, "20130301_FN5");
  });
  world.xt(`${H}.20130301_FN2`, async (ctx) => {
    const o = await deps.load(ctx);
    const k = gameGain(round(o, "fire"), Math.max(0, Number(ctx.params.num) | 0));
    const msgs = k ? [addItem(o, FIRE.item, k)] : [];
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ bn: k ? [{ type: 2, id: FIRE.item, num: k }] : [] }, "20130301_FN2");
  });
  world.xt(`${H}.20130301_FN3`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = round(o, "fire");
    const i = Number(ctx.params.index) | 0;
    if (!(i in FIRE.price) || ((r.won ?? 0) >> i) & 1 || !pay(o, FIRE.price[i])) return ctx.reply({ res: 0 }, "20130301_FN3");
    r.won = (r.won ?? 0) | (1 << i);
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    ctx.reply({ res: 1 }, "20130301_FN3");
  });
  world.xt(`${H}.20130301_FN4`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = round(o, "fire");
    const pet = !r.evo && bits(r.won ?? 0) ? evolveNuo(ctx, o, Number(ctx.params.pmid), NUO.fire) : undefined;
    if (!pet) return ctx.reply({ res: false }, "20130301_FN4");
    r.evo = true;
    r.got = (r.got ?? 0) + 1;
    await deps.save(o);
    ctx.reply({ res: true, pbi: { id: pet.id, raceId: pet.race } }, "20130301_FN4");
  });
  world.xt(`${H}.20130301_FN6`, async (ctx) => {
    const o = await deps.load(ctx);
    if (secondRound(round(o, "fire"))) await deps.save(o);
    ctx.reply({}, "20130301_FN6");
  });
  addHandlerFight(world, "holiday.FireNuoFight", (ctx, owner) => {
    const o = owner as StarshineOwner;
    const i = Number(ctx.params.index) | 0;
    const asked = FIRE.bosses[i];
    if (asked === undefined) return "这个挑战现在还不能进行哦！";
    if ((round(o, "fire").won ?? 0) >> i & 1) return "你已经战胜它啦！";
    if (have(o, FIRE.item) < FIRE.cost[i]) return "你的火纹徽章不够哦，快去参加特训吧！";
    return {
      race: asked % 10000,
      level: FIRE.levels[i],
      asked,
      onWin: (w) => {
        const k = w as StarshineOwner;
        const r = round(k, "fire");
        r.won = (r.won ?? 0) | (1 << i);
        return [addItem(k, FIRE.item, -FIRE.cost[i])];
      },
    };
  });

  // ------------------------------------------------------------------ 水星诺
  world.xt(`${H}.ShuiXingNuo_1`, async (ctx) => {
    const r = round(await deps.load(ctx), "water");
    ctx.reply({ flag: r.won ?? 0, done: !!r.evo, gotGift: r.daily === deps.today(), rt: r.rt ?? 0, suc: true }, "ShuiXingNuo_1");
  });
  world.xt(`${H}.ShuiXingNuo_5`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = round(o, "water");
    if (r.daily === deps.today()) return ctx.reply({ suc: false }, "ShuiXingNuo_5");
    r.daily = deps.today();
    const m = addItem(o, WATER.item, WATER.daily);
    await deps.save(o);
    send(ctx, [m]);
    ctx.reply({ suc: true }, "ShuiXingNuo_5");
  });
  world.xt(`${H}.ShuiXingNuo_3`, async (ctx) => {
    const o = await deps.load(ctx);
    const k = gameGain(round(o, "water"), 1);
    const msgs = k ? [addItem(o, WATER.item, k)] : [];
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ suc: k > 0 }, "ShuiXingNuo_3");
  });
  world.xt(`${H}.ShuiXingNuo_4`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = round(o, "water");
    const i = Number(ctx.params.id) | 0;
    if (!(i in WATER.price)) return ctx.reply({ res: 0 }, "ShuiXingNuo_4");
    if (((r.won ?? 0) >> i) & 1) return ctx.reply({ res: -1 }, "ShuiXingNuo_4");
    if (!pay(o, WATER.price[i])) return ctx.reply({ res: 101 }, "ShuiXingNuo_4");
    r.won = (r.won ?? 0) | (1 << i);
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    ctx.reply({ res: 1 }, "ShuiXingNuo_4");
  });
  world.xt(`${H}.ShuiXingNuo_2`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = round(o, "water");
    const pet = !r.evo && bits(r.won ?? 0) ? evolveNuo(ctx, o, Number(ctx.params.petId), NUO.water) : undefined;
    if (!pet) return ctx.reply({ suc: false }, "ShuiXingNuo_2");
    r.evo = true;
    r.got = (r.got ?? 0) + 1;
    await deps.save(o);
    ctx.reply({ suc: true }, "ShuiXingNuo_2");
  });
  world.xt(`${H}.ShuiXingNuo_6`, async (ctx) => {
    const o = await deps.load(ctx);
    if (secondRound(round(o, "water"))) await deps.save(o);
    ctx.reply({}, "ShuiXingNuo_6");
  });
  addHandlerFight(world, "ShuiXingNuo20130301", (ctx, owner) => {
    const o = owner as StarshineOwner;
    const i = Number(ctx.params.id) | 0;
    if (!(i in WATER.levels)) return "这个挑战现在还不能进行哦！";
    if ((round(o, "water").won ?? 0) >> i & 1) return "你已经战胜它啦！";
    if (have(o, WATER.item) < WATER.cost[i]) return "你的水纹徽章不够哦，快去参加特训吧！";
    return {
      race: WATER.boss,
      level: WATER.levels[i],
      onWin: (w) => {
        const k = w as StarshineOwner;
        const r = round(k, "water");
        r.won = (r.won ?? 0) | (1 << i);
        return [addItem(k, WATER.item, -WATER.cost[i])];
      },
    };
  });

  // ------------------------------------------------------------------ 数码星诺
  world.xt(`${H}.20130308_SMN1`, async (ctx) => {
    const r = round(await deps.load(ctx), "digital");
    ctx.reply({ buff: [0, 0, 0, 0], scl: r.won ?? 0, evo: !!r.evo, rt: r.rt ?? 0, hgn: r.got ?? 0 }, "20130308_SMN1");
  });
  world.xt(`${H}.20130308_SMN2`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = round(o, "digital");
    const pet = !r.evo && (r.won ?? 0) >= DIGITAL.full ? evolveNuo(ctx, o, Number(ctx.params.pmid), NUO.digital) : undefined;
    if (!pet) return ctx.reply({ res: false }, "20130308_SMN2");
    r.evo = true;
    r.got = (r.got ?? 0) + 1;
    await deps.save(o);
    ctx.reply({ res: true }, "20130308_SMN2");
  });
  world.xt(`${H}.20130308_SMN3`, async (ctx) => {
    const o = await deps.load(ctx);
    const ok = secondRound(round(o, "digital"));
    if (ok) await deps.save(o);
    ctx.reply({ suc: ok }, "20130308_SMN3");
  });
  addHandlerFight(world, "holiday.ShuMaNuo", async (ctx, owner) => {
    const o = owner as StarshineOwner;
    const i = Number(ctx.params.index) | 0;
    if (!(i in DIGITAL.levels)) return "这个挑战现在还不能进行哦！";
    if ((round(o, "digital").won ?? 0) >= DIGITAL.full) return "数码点已经集满啦，快去进化小星诺吧！";
    const t = await deps.tables();
    return {
      race: DIGITAL.foes[i],
      level: DIGITAL.levels[i],
      onWin: (w) => {
        const k = w as StarshineOwner;
        const r = round(k, "digital");
        const was = r.won ?? 0;
        r.won = Math.min(DIGITAL.full, was + DIGITAL.points[i]);
        const out: Msg[] = [];
        for (const [at, exp] of Object.entries(DIGITAL.prizes)) {
          if (was < Number(at) && r.won >= Number(at) && k.pets?.[0]) out.push(...gainExp(t, k.pets[0], exp).msgs);
        }
        return out;
      },
    };
  });
}
