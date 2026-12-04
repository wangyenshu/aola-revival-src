// 龙刃 (December 2013: activityres/activity131219/longrenchallenge) for the 2013 server: 神兵合体 of 帝刃 and 七星神龙.
// The entrance: 融合晶元 ("每点融合晶元增加1点双攻！", 200 at most) from the 交互 game (jiaohu: "键盘控制转盘转动", 30 seconds:
// 神龙's and 帝刃's 能量 one each, 混乱的能量 none) or bought ("每10个消耗：2星币"), 帝刃礼包 ("购买帝刃亚比蛋 需要消耗 200星币";
// with it 20 融合晶元: "X20"), the challenge, 星币战胜 ("消耗 300星币可以直接战胜龙刃"), and once 龙刃 is beaten 神兵合体: "1.本次
// 合体将消耗刚刚选定的帝刃和七星神龙。2.合体产生的龙刃拥有原七星神龙的性格和天赋。3.合体产生的龙刃为1级，0学习力且固化无效。4.原来
// 帝刃和七星神龙的装备会被清除" (七星神龙, 腾云龙 or 小神龙 with 帝刃 or 小刃: ChoosePetPanel's RACE_ID1, RACE_ID2).
// The challenge: three 封印 first if one will (龙刃·圣, 龙刃·龙, 龙刃·刃: "战胜龙刃·圣即可永久封印龙刃·圣", or 40, 30, 30 星币), each
// taking one of 龙刃's 特殊能力 ("每4回合对敌人造成随机不良状态", "每4回合增加双攻1级", "每4回合增加双防1级"), then 龙刃; each
// battle a try of the day ("今日还能挑战 次"), or 20 星币 ("使用星币进入龙刃挑战，需要消耗 20 星币").
//   HolidayExtension 131220FUSE_p {} -> {l, lc, s, p1, p2, n, f}   交互 and 挑战 left today, s 0 / 1 龙刃 beaten / 2 合体 done,
//        p1 a 帝刃 (or 小刃) had, p2 a 七星神龙 (腾云龙, 小神龙) had, n 融合晶元, f the 封印 done (bit i)
//   HolidayExtension 131220FUSE_bp {} -> {r, bn}    帝刃礼包
//   HolidayExtension 131220FUSE_bs {n} -> {r}       n 融合晶元 for 星币
//   HolidayExtension 131220FUSE_e {} -> {}          the 交互 game begun (a try); _s {n} its end (n 融合晶元), no answer
//   HolidayExtension 131220FUSE_bw {} -> {r}        星币战胜
//   HolidayExtension 131220FUSE_bc {i} -> {r}       a battle for 星币 (i 0–2 a 封印, 3 龙刃), beside the day's tries
//   HolidayExtension 131220FUSE_bsl {i} -> {r}      a 封印 for 星币
//   HolidayExtension 131220FUSE_f {p1, p2} -> {r}   神兵合体 (p1 the 帝刃, p2 the 神龙)
//   54_22 {type: 99, handler "131220FUSE_f", i}     the battles (i 0–2 the 封印, 3 龙刃)
// 龙刃 takes the later table's battle rows' skills (all its rows': 帝王翔龙刃, 万丈龙威, 苍雷, 龙战玄黄).
//
// The 2013 server is lost. RECONSTRUCTED: the level (100); five 交互 and five battles a day; a 交互 game's 融合晶元 (30 at most);
// the 融合晶元 as 攻击 and 特攻 points of the player's 亚比 in the battles; the 封印 battles as 龙刃 with that one 特殊能力, and
// the order of the three (as the panel's texts list them); the 不良状态 (麻痹, 冰冻, 睡眠, 烧伤, 中毒); the 星币 of a 封印 battle
// (20, as 龙刃's); the 装备 (战术卡) of the two back into the bag.

import { addHandlerFight, type Battle, type Msg, type StatKey } from "./battle.ts";
import { fusePets } from "./doublelive.ts";
import { skillOf, type PetOwner, type PetRecord, type PetTables } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";
const C = "131220FUSE";

export const LONGREN = {
  race: 1861,
  level: 100,
  skills: [22034, 16309, 16308, 22033],
  dragons: [288, 289, 290],
  blades: [1679, 1680],
  egg: 1679,
  eggPrice: 200,
  eggGift: 20,
  most: 200,
  /** 融合晶元: 2 星币 each ten. */
  tenPrice: 2,
  winPrice: 300,
  enterPrice: 20,
  sealPrices: [40, 30, 30],
  plays: 5,
  battles: 5,
  gameMost: 30,
  every: 4,
  statuses: ["麻痹", "冰冻", "睡眠", "烧伤", "中毒"] as const,
};

export interface LongRenRec {
  n?: number;
  s?: number;
  f?: number;
  day?: string;
  plays?: number;
  battles?: number;
  playing?: boolean;
  /** Battles bought for 星币 (bit i), not counted as a try. */
  paid?: number;
}

export interface LongRenOwner extends PetOwner {
  xingbi?: number;
  items?: Record<string, Record<string, number>>;
  storage?: PetRecord[];
  longRen?: LongRenRec;
}

export interface LongRenDeps {
  load(ctx: XtContext): Promise<LongRenOwner>;
  save(o: PetOwner): Promise<void>;
  tables(): Promise<PetTables>;
  today(): string;
}

const send = (ctx: XtContext, msgs: Msg[]) => {
  for (const [c, b] of msgs) ctx.reply(b, c);
};

export function installLongRen(world: World, deps: LongRenDeps): void {
  const L = LONGREN;
  const rec = (o: LongRenOwner): LongRenRec => {
    const r = (o.longRen ??= {});
    if (r.day !== deps.today()) {
      r.day = deps.today();
      r.plays = 0;
      r.battles = 0;
    }
    return r;
  };
  const all = (o: LongRenOwner) => [...(o.pets ?? []), ...(o.storage ?? [])];
  const has = (o: LongRenOwner, races: number[]) => all(o).some((p) => races.includes(p.race));
  const pay = (ctx: XtContext, o: LongRenOwner, n: number) => {
    if ((o.xingbi ?? 0) < n) return false;
    o.xingbi = (o.xingbi ?? 0) - n;
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    return true;
  };
  const addJy = (r: LongRenRec, n: number) => void (r.n = Math.min(L.most, (r.n ?? 0) + Math.max(0, n)));

  world.xt(`${H}.${C}_p`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    await deps.save(o);
    ctx.reply({
      l: Math.max(0, L.plays - (r.plays ?? 0)),
      lc: Math.max(0, L.battles - (r.battles ?? 0)),
      s: r.s ?? 0,
      p1: has(o, L.blades),
      p2: has(o, L.dragons),
      n: r.n ?? 0,
      f: r.f ?? 0,
    }, `${C}_p`);
  });
  world.xt(`${H}.${C}_bp`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if ((r.s ?? 0) >= 2) return ctx.reply({ r: 0 }, `${C}_bp`);
    if (!pay(ctx, o, L.eggPrice)) return ctx.reply({ r: 101 }, `${C}_bp`);
    const msgs = eggNow(o, L.egg);
    addJy(r, L.eggGift);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ r: 1, bn: [{ type: 5, id: L.egg, num: 1 }] }, `${C}_bp`);
  });
  world.xt(`${H}.${C}_bs`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const n = Math.min(Math.max(0, Number(ctx.params.n) | 0), L.most - (r.n ?? 0));
    if (n <= 0) return ctx.reply({ r: 0 }, `${C}_bs`);
    if (!pay(ctx, o, Math.ceil(n / 10) * L.tenPrice)) return ctx.reply({ r: 101 }, `${C}_bs`);
    addJy(r, n);
    await deps.save(o);
    ctx.reply({ r: 1 }, `${C}_bs`);
  });
  world.xt(`${H}.${C}_e`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if ((r.plays ?? 0) < L.plays && (r.n ?? 0) < L.most) {
      r.plays = (r.plays ?? 0) + 1;
      r.playing = true;
    }
    await deps.save(o);
    ctx.reply({}, `${C}_e`);
  });
  world.xt(`${H}.${C}_s`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if (!r.playing) return;
    r.playing = false;
    addJy(r, Math.min(L.gameMost, Number(ctx.params.n) | 0));
    await deps.save(o);
  });
  world.xt(`${H}.${C}_bw`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if ((r.s ?? 0) >= 1) return ctx.reply({ r: 0 }, `${C}_bw`);
    if (!pay(ctx, o, L.winPrice)) return ctx.reply({ r: 101 }, `${C}_bw`);
    r.s = 1;
    await deps.save(o);
    ctx.reply({ r: 1 }, `${C}_bw`);
  });
  world.xt(`${H}.${C}_bc`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const i = Number(ctx.params.i) | 0;
    if (i < 0 || i > 3 || (i < 3 && ((r.f ?? 0) >> i) & 1)) return ctx.reply({ r: 0 }, `${C}_bc`);
    if (!pay(ctx, o, L.enterPrice)) return ctx.reply({ r: 101 }, `${C}_bc`);
    r.paid = (r.paid ?? 0) | (1 << i);
    await deps.save(o);
    ctx.reply({ r: 1 }, `${C}_bc`);
  });
  world.xt(`${H}.${C}_bsl`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const i = Number(ctx.params.i) | 0;
    if (i < 0 || i > 2 || ((r.f ?? 0) >> i) & 1) return ctx.reply({ r: 0 }, `${C}_bsl`);
    if (!pay(ctx, o, L.sealPrices[i])) return ctx.reply({ r: 101 }, `${C}_bsl`);
    r.f = (r.f ?? 0) | (1 << i);
    await deps.save(o);
    ctx.reply({ r: 1 }, `${C}_bsl`);
  });
  world.xt(`${H}.${C}_f`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const blade = all(o).find((p) => p.id === (Number(ctx.params.p1) | 0) && L.blades.includes(p.race));
    const dragon = all(o).find((p) => p.id === (Number(ctx.params.p2) | 0) && L.dragons.includes(p.race));
    if ((r.s ?? 0) !== 1 || !blade || !dragon) return ctx.reply({ r: 0 }, `${C}_f`);
    const t = await deps.tables();
    // Their 装备 (战术卡) back into the bag; the 龙刃 is 七星神龙's 性格 and 天赋, not 固化.
    const cards = ((o.items ??= {})["8"] ??= {});
    const amounts: string[] = [];
    for (const p of [blade, dragon]) {
      for (const c of p.cards ?? []) {
        if (!c) continue;
        cards[String(c)] = (cards[String(c)] ?? 0) + 1;
        amounts.push(`8_${c}_0_1`);
      }
      p.cards = undefined;
    }
    fusePets(world, ctx, o, t, dragon, [blade], L.race);
    dragon.fixed = undefined;
    r.s = 2;
    await deps.save(o);
    if (amounts.length) ctx.reply({ amount: amounts.join("#") }, "onAmountUpdated");
    ctx.reply({ r: 1 }, `${C}_f`);
  });

  // The 封印 (i 0–2) and 龙刃 (3).
  addHandlerFight(world, `${C}_f`, async (ctx, owner, t) => {
    const o = owner as LongRenOwner;
    const r = rec(o);
    const i = Number(ctx.params.i) | 0;
    if (i < 0 || i > 3) return "这个挑战现在还不能进行哦！";
    if (i < 3 && ((r.f ?? 0) >> i) & 1) return "已经封印了哦！";
    if (i === 3 && (r.s ?? 0) >= 1) return "你已经战胜龙刃了哦！";
    if (((r.paid ?? 0) >> i) & 1) r.paid = (r.paid ?? 0) & ~(1 << i);
    else {
      if ((r.battles ?? 0) >= L.battles) return "你今天的挑战次数已经用完了，明天再来吧！";
      r.battles = (r.battles ?? 0) + 1;
    }
    await deps.save(o);
    // 龙刃's 特殊能力 left: a 封印 battle's own one, 龙刃's those not yet 封印.
    const powers = i < 3 ? [i] : [0, 1, 2].filter((k) => !(((r.f ?? 0) >> k) & 1));
    const up: StatKey[] = [...(powers.includes(1) ? (["atk", "satk"] as StatKey[]) : []), ...(powers.includes(2) ? (["def", "sdef"] as StatKey[]) : [])];
    const jy = r.n ?? 0;
    return {
      race: L.race,
      level: L.level,
      adjust: (b: Battle) => {
        b.wild.pet.skills = L.skills.map((id) => skillOf(t, id));
        if (jy > 0) b.bagUp = [[{ stats: ["atk", "satk"], delta: jy, flat: true }]];
        b.boss = {
          ...(b.boss ?? {}),
          ...(powers.includes(0) ? { statusEvery: { every: L.every, statuses: [...L.statuses] } } : {}),
          ...(up.length ? { upEvery: { every: L.every, stats: up, delta: 1, words: "" } } : {}),
        };
      },
      onWin: (w: PetOwner) => {
        const rw = rec(w as LongRenOwner);
        if (i < 3) rw.f = (rw.f ?? 0) | (1 << i);
        else rw.s = Math.max(rw.s ?? 0, 1);
        return [];
      },
    };
  });
}
