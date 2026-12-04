// 风暴龙 (April 2014: activityres/activity140410/stormdragon) for the 2013 server. "通过每关均可获得风暴龙专属装备！全通之后
// 华丽开启免费打造专属紫装！首次战胜关卡：风暴·破宇即可进化小风龙为风暴王者---风暴龙": four 关卡 in turn, each passed by a win
// or for 星币 (56, 98, 148, 248: the panel's 星币通关), each with its 战术卡 (the later PetCardData's):
//   0 风暴·流星: the game gameActRobDragon (game/activitygame/robdragon, a 30-second game): "帮助小风龙收集8个流星能量就可以
//     通关啦！" — 小风龙亚比蛋 and 风暴之靴 ("通关可立刻获得 小风龙亚比蛋和风暴龙专属护靴")
//   1 风暴·永恒: "抽取进入区域，战胜对手即可通关！": 斗魂空间, 巨人山脉, 藤蔓峡谷, 幽暗冥州 (the 区域 drawn, 1–4, in that
//     order: the panel's frames), each with its foe pictured, 星云大圣, 山脉之魂, 鸟族武士, 念 — 风暴护符
//   2 风暴·御龙: 黑炎龙 ("快帮助小风龙战胜黑炎龙通过该关吧！") — 风暴之盾
//   3 风暴·破宇: 风暴龙 — 风暴之刃, and the 超进化 of 小风龙 into 风暴龙 ("通关风暴·破宇开启风暴进化哦！")
// All four passed, each 关卡 gives its 能量 (流星, 永恒, 御龙, 破宇能量: items 1209–1212, "在风暴龙挑战活动中可以打造风暴龙专属
// 紫色护靴" …) with a 评价, whose best (历史最高评价) adds to the 打造 of the 紫装 (SD_Config: 15, 10, 5, 0 %); each 能量 put in
// adds 4 % (3 for 破宇能量; ten at most), or 星币 make it sure (99, 99, 99, 128): 风暴之流星护靴, 风暴之永恒护符, 风暴之御龙护盾,
// 风暴之破宇狂刃.
//   HolidayExtension 140411Storm_panel {} -> {w, t, z}   w the 关卡 passed (0–4), t today's tries left of each, z the 区域
//        drawn for each (永恒's: 1–4, 0 none)
//   HolidayExtension 140411Storm_one1 {} -> {suc}           流星's game begun (a try)
//   HolidayExtension 140411Storm_one2 {n} -> 140411Storm_end {i: 0, w, n, bn, info}   its end, n 流星能量 collected
//   HolidayExtension 140411Storm_two {} -> {z}              永恒's 区域 drawn (a try)
//   HolidayExtension 140411Storm_buyW {i} -> {r, bn}        a 关卡 for 星币: 1 done, 101 星币不足
//   HolidayExtension 140411Storm_evo {pId} -> {suc}         the 超进化
//   HolidayExtension 140411Storm_x {i} -> {max}             the 打造's 历史最高评价 of 关卡 i
//   HolidayExtension 140411Storm_make {i, n} -> {r, bn}     打造 with n 能量: 1 made
//   HolidayExtension 140411Storm_buyE {i} -> {r, bn}        打造 for 星币
//   54_22 {type: 99, handler "140411Storm", i}  -> 140411Storm_end {i, w, n, bn, info: {l, m}} with its end
//   PeriodicActiveExtension 91_10 {ds}                  the game's own (抢龙鳞's, game/robdragon), unanswered
// The foes take the later table's battle rows nearest the 挑战秘籍's words: 星云大圣 100509 (筋斗云: "会先发闪避对方的攻击"),
// 山脉之魂 40418, 念 20604, 黑炎龙 11426, 风暴龙 12033; 鸟族武士's rows have not its 胜利意志 ("消耗自身体力将自身攻击等级提升到最高
// 等级"): four of its own learnset.
//
// The 2014 server is lost. RECONSTRUCTED: the levels (100); ten tries a day of each (the panel's own number); the game's
// 流星能量 given as collected (30 at most), its 关卡 passed at 8; the 评价 (0 best … 3) by the game's 能量 (12, 10, 8) and
// by a battle's rounds (5, 10, 20); a battle's 能量 by its 评价 (4, 3, 2, 1); the 超进化 as other 超进化 (Lv1, 天赋 and 性格
// kept: superevo.ts rebornAs).

import { addHandlerFight, type Battle, type Msg } from "./battle.ts";
import { detailOf, followVar, skillOf, type PetOwner, type PetRecord, type PetTables } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import { rebornAs } from "./superevo.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";
const C = "140411Storm";

type Foe = { race: number; skills: number[] };
export const STORM_DRAGON = {
  egg: 2032,
  from: 2032,
  to: 2033,
  level: 100,
  tries: 10,
  prices: [56, 98, 148, 248],
  makePrices: [99, 99, 99, 128],
  /** The 能量 of each 关卡 (SD_Config.itemId). */
  energy: [1209, 1210, 1211, 1212],
  /** 关卡 passed: 风暴之靴, 风暴护符, 风暴之盾, 风暴之刃; 打造: 风暴之流星护靴, 永恒护符, 御龙护盾, 破宇狂刃. */
  cards: [173, 172, 171, 170],
  purple: [169, 168, 167, 166],
  /** The 打造: the 历史最高评价's 基础成功率 (SD_Config.appraise2probability), each 能量's (addProbability), ten at most. */
  base: [15, 10, 5, 0],
  add: [4, 4, 4, 3],
  most: 10,
  gameNeed: 8,
  gameMost: 30,
  /** 永恒's 区域 1–4: 斗魂空间, 巨人山脉, 藤蔓峡谷, 幽暗冥州. */
  areas: [
    { race: 509, skills: [2204, 2214, 2215, 2217] },
    { race: 418, skills: [6216, 6006, 6217, 6218] },
    { race: 424, skills: [3201, 2225, 1087, 3224] },
    { race: 604, skills: [17018, 17214, 1226, 17215] },
  ] as Foe[],
  black: { race: 1426, skills: [17267, 20050, 1284, 17266] } as Foe,
  storm: { race: 2033, skills: [20075, 13306, 20076, 13307] } as Foe,
  /** 评价 by the game's 能量 and by a battle's rounds (0 best); a battle's 能量 by its 评价. */
  gameGrades: [12, 10, 8],
  roundGrades: [5, 10, 20],
  battleEnergy: [4, 3, 2, 1],
};

export interface StormDragonRec {
  /** The 关卡 passed (0–4). */
  w?: number;
  day?: string;
  /** Today's tries used of each. */
  used?: number[];
  /** 永恒's 区域 drawn (1–4). */
  z?: number;
  /** 流星's game begun. */
  playing?: boolean;
  /** The best 评价 of each (0 best; none 3). */
  best?: number[];
}

export interface StormDragonOwner extends PetOwner {
  xingbi?: number;
  items?: Record<string, Record<string, number>>;
  followPet?: number;
  stormDragon?: StormDragonRec;
}

export interface StormDragonDeps {
  load(ctx: XtContext): Promise<StormDragonOwner>;
  save(o: PetOwner): Promise<void>;
  tables(): Promise<PetTables>;
  today(): string;
  rng?: () => number;
}

type Bonus = { type: number; id: number; num: number };

/** Items "2", cards "8": n more (or fewer), the client told. */
function add(o: StormDragonOwner, type: number, id: number, n: number): Msg {
  const b = ((o.items ??= {})[String(type)] ??= {});
  b[String(id)] = Math.max(0, Math.min(9999, (b[String(id)] ?? 0) + n));
  if (!b[String(id)]) delete b[String(id)];
  return ["onAmountUpdated", { amount: `${type}_${id}_0_${n}` }];
}

export const STORM_ITEM_ROWS: Record<string, [number, number, number, number, number, string]> = {
  "1209": [0, 0, 7, 999, 0, "流星能量"],
  "1210": [0, 0, 7, 999, 0, "永恒能量"],
  "1211": [0, 0, 7, 999, 0, "御龙能量"],
  "1212": [0, 0, 7, 999, 0, "破宇能量"],
};

const send = (ctx: XtContext, msgs: Msg[]) => {
  for (const [c, b] of msgs) ctx.reply(b, c);
};

export function installStormDragon(world: World, deps: StormDragonDeps): void {
  const S = STORM_DRAGON;
  const rng = deps.rng ?? Math.random;
  const rec = (o: StormDragonOwner): StormDragonRec => {
    const r = (o.stormDragon ??= {});
    if (r.day !== deps.today()) {
      r.day = deps.today();
      r.used = [0, 0, 0, 0];
    }
    return r;
  };
  const left = (r: StormDragonRec) => [0, 1, 2, 3].map((i) => Math.max(0, S.tries - (r.used?.[i] ?? 0)));
  const done = (r: StormDragonRec) => (r.w ?? 0) > 3;
  const spend = (r: StormDragonRec, i: number) => void ((r.used ??= [0, 0, 0, 0])[i] = (r.used[i] ?? 0) + 1);
  /** 关卡 i passed (the first time): its card, and 流星's 小风龙亚比蛋. */
  const pass = (o: StormDragonOwner, i: number): { msgs: Msg[]; bn: Bonus[] } => {
    const r = rec(o);
    if ((r.w ?? 0) !== i) return { msgs: [], bn: [] };
    r.w = i + 1;
    const msgs: Msg[] = [add(o, 8, S.cards[i], 1)];
    const bn: Bonus[] = [];
    if (i === 0) {
      msgs.push(...eggNow(o, S.egg));
      bn.push({ type: 5, id: S.egg, num: 1 });
    }
    bn.push({ type: 8, id: S.cards[i], num: 1 });
    return { msgs, bn };
  };
  /** All passed: 关卡 i's 能量 with its 评价, the best kept. */
  const collect = (o: StormDragonOwner, i: number, n: number, grade: number) => {
    const r = rec(o);
    const best = (r.best ??= [3, 3, 3, 3]);
    best[i] = Math.min(best[i] ?? 3, grade);
    const msgs = n > 0 ? [add(o, 2, S.energy[i], n)] : [];
    return { msgs, bn: n > 0 ? [{ type: 2, id: S.energy[i], num: n }] : [], info: { l: grade, m: best[i] } };
  };
  const gradeOf = (x: number, steps: number[], lower: boolean) => {
    const k = steps.findIndex((s) => (lower ? x <= s : x >= s));
    return k < 0 ? 3 : k;
  };

  world.xt(`${H}.${C}_panel`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    await deps.save(o);
    ctx.reply({ w: r.w ?? 0, t: left(r), z: [0, r.z ?? 0, 0, 0] }, `${C}_panel`);
  });

  // 风暴·流星: the game.
  world.xt(`${H}.${C}_one1`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if (left(r)[0] <= 0) return ctx.reply({ suc: false }, `${C}_one1`);
    spend(r, 0);
    r.playing = true;
    await deps.save(o);
    ctx.reply({ suc: true }, `${C}_one1`);
  });
  world.xt(`${H}.${C}_one2`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if (!r.playing) return ctx.reply({ i: 0, w: false, n: 0 }, `${C}_end`);
    r.playing = false;
    const n = Math.max(0, Math.min(S.gameMost, Math.trunc(Number(ctx.params.n) || 0)));
    const msgs: Msg[] = [];
    let bn: Bonus[] = [];
    let info: { l: number; m: number } | undefined;
    let w = false;
    if (done(r)) {
      const c = collect(o, 0, n, gradeOf(n, S.gameGrades, false));
      msgs.push(...c.msgs);
      bn = c.bn;
      info = c.info;
      w = true;
    } else {
      if (n > 0) msgs.push(add(o, 2, S.energy[0], n));
      if ((r.w ?? 0) === 0 && n >= S.gameNeed) {
        const p = pass(o, 0);
        msgs.push(...p.msgs);
        bn = [...p.bn, ...(n > 0 ? [{ type: 2, id: S.energy[0], num: n }] : [])];
        w = true;
      }
    }
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ i: 0, w, n, bn, ...(info ? { info } : {}) }, `${C}_end`);
  });

  // The game's own end message (PeriodicActiveExtension 91_10 {ds: twice its 能量}, kept from game/robdragon, 抢龙鳞, whose
  // code it is) brings nothing here: the panel's 140411Storm_one2 gives the 能量.
  world.xt("PeriodicActiveExtension.91_10", () => {});

  // 风暴·永恒: a 区域 drawn.
  world.xt(`${H}.${C}_two`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if ((r.w ?? 0) < 1 || left(r)[1] <= 0 || r.z) return ctx.reply({ z: r.z ?? 0 }, `${C}_two`);
    spend(r, 1);
    r.z = 1 + Math.min(3, Math.floor(rng() * 4));
    await deps.save(o);
    ctx.reply({ z: r.z }, `${C}_two`);
  });

  world.xt(`${H}.${C}_buyW`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const i = Number(ctx.params.i) | 0;
    if ((r.w ?? 0) !== i || i > 3) return ctx.reply({ r: 0 }, `${C}_buyW`);
    if ((o.xingbi ?? 0) < S.prices[i]) return ctx.reply({ r: 101 }, `${C}_buyW`);
    o.xingbi = (o.xingbi ?? 0) - S.prices[i];
    if (i === 1) r.z = 0;
    const p = pass(o, i);
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    send(ctx, p.msgs);
    ctx.reply({ r: 1, bn: p.bn }, `${C}_buyW`);
  });

  world.xt(`${H}.${C}_evo`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const id = Number(ctx.params.pId) | 0;
    const pet: PetRecord | undefined = (o.pets ?? []).find((p) => p.id === id);
    if (!done(r) || !pet || pet.race !== S.from) return ctx.reply({ suc: false }, `${C}_evo`);
    const t = await deps.tables();
    rebornAs(t, pet, S.to);
    await deps.save(o);
    if (o.followPet === pet.id) world.setUserVarOnce(ctx.session, "p", followVar(pet));
    ctx.reply({ pm: detailOf(pet, o, t) }, "2201");
    ctx.reply({ suc: true }, `${C}_evo`);
  });

  // The 打造.
  world.xt(`${H}.${C}_x`, async (ctx) => {
    const o = await deps.load(ctx);
    const i = Math.max(0, Math.min(3, Number(ctx.params.i) | 0));
    ctx.reply({ max: rec(o).best?.[i] ?? 3 }, `${C}_x`);
  });
  world.xt(`${H}.${C}_make`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const i = Number(ctx.params.i) | 0;
    const n = Number(ctx.params.n) | 0;
    const have = o.items?.["2"]?.[String(S.energy[i])] ?? 0;
    if (!done(r) || i < 0 || i > 3 || n < 1 || n > S.most || have < n) return ctx.reply({ r: 0 }, `${C}_make`);
    const msgs: Msg[] = [add(o, 2, S.energy[i], -n)];
    const chance = S.base[r.best?.[i] ?? 3] + S.add[i] * n;
    const made = rng() * 100 < chance;
    if (made) msgs.push(add(o, 8, S.purple[i], 1));
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply(made ? { r: 1, bn: [{ type: 8, id: S.purple[i], num: 1 }] } : { r: 0 }, `${C}_make`);
  });
  world.xt(`${H}.${C}_buyE`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const i = Number(ctx.params.i) | 0;
    if (!done(r) || i < 0 || i > 3) return ctx.reply({ r: 0 }, `${C}_buyE`);
    if ((o.xingbi ?? 0) < S.makePrices[i]) return ctx.reply({ r: 101 }, `${C}_buyE`);
    o.xingbi = (o.xingbi ?? 0) - S.makePrices[i];
    const msgs = [add(o, 8, S.purple[i], 1)];
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    send(ctx, msgs);
    ctx.reply({ r: 1, bn: [{ type: 8, id: S.purple[i], num: 1 }] }, `${C}_buyE`);
  });

  // 永恒, 御龙 and 破宇's battles (alone: the panels refuse a team).
  addHandlerFight(world, C, async (ctx, owner, t) => {
    const o = owner as StormDragonOwner;
    const r = rec(o);
    const i = Number(ctx.params.i) | 0;
    if (i < 1 || i > 3) return "这个挑战现在还不能进行哦！";
    if ((r.w ?? 0) < i) return "先通过前面的关卡吧！";
    let foe: Foe;
    if (i === 1) {
      if (!r.z) return "先抽取进入的区域吧！";
      foe = S.areas[r.z - 1];
      r.z = 0;
    } else {
      if (left(r)[i] <= 0) return "你今天的挑战次数已经用完了，明天再来吧！";
      spend(r, i);
      foe = i === 2 ? S.black : S.storm;
    }
    await deps.save(o);
    let battle: Battle | undefined;
    return {
      race: foe.race,
      level: S.level,
      adjust: (b: Battle) => {
        battle = b;
        b.wild.pet.skills = foe.skills.map((id) => skillOf(t, id));
      },
      onWin: (w: PetOwner) => {
        const ow = w as StormDragonOwner;
        const rw = rec(ow);
        if (done(rw)) {
          const grade = gradeOf((battle?.turn ?? 0) + 1, S.roundGrades, true);
          const c = collect(ow, i, S.battleEnergy[grade], grade);
          return [...c.msgs, [`${C}_end`, { i, w: true, n: S.battleEnergy[grade], bn: c.bn, info: c.info }]];
        }
        const p = pass(ow, i);
        return [...p.msgs, [`${C}_end`, { i, w: true, n: 0, bn: p.bn }]];
      },
      onLose: () => [[`${C}_end`, { i, w: false, n: 0, bn: [] }]],
    };
  });
}
