// 奥天超合体 (超神兵合体, June 2014: activityres/activity140620/aotiansuperheti, its panel the copy of 2020) for the
// 2013 server: "依次完成【剑盾平衡】、【三位一体】、【剑盾归一】，完成奥天的超神兵合体", then 奥天 (or 奥羽), 帝刃 (or 小刃)
// and 圣盾 into 圣帝奥天 (2131, its 圣域 天武 and 圣域技能 无尽曙光: shengyu.ts). HolidayExtension:
//
//   140620SAT_main {} -> {i, t, hp, pp1, pp2, son, p1, p2, t1, t2}   the 挑战 reached (0 剑盾平衡, 1 三位一体,
//        2 剑盾归一, 3 all three, 4 合体 done), its tries left today; the 亚比 of the 合体 had (bits: 奥羽/奥天,
//        小刃/帝刃, 圣盾); 剑盾平衡's 剑之力 and 盾之力 (0–2), 三位一体's 同步能量 (of 6); the 支线 won (bits: 帝刃,
//        圣盾), their 能量 (of 3) and tries left today
//   startFight(99, {handler: "140620SAT", i}): i 0 the 挑战 reached: 剑盾平衡 "帮助奥天与帝刃和圣盾战斗，从中获得剑
//        盾之力" (帝刃 and 圣盾), 三位一体 "与奥天、帝刃、圣盾战斗，帮助他们完成三位一体" (the three), 剑盾归一 "战胜圣帝
//        奥天，最终获得圣帝奥天的认同完成超神兵合体！"; i 1 and 2 the 支线 "战胜帝刃或圣盾即可获得帝刃或圣盾的亚比；战斗
//        失败有一定概率能获得能量，收集满能量获得亚比". Each fight's end 140620SAT_end {n, x, m}: what a loss brought
//        (剑之力 or 盾之力: both pass 剑盾平衡; 同步能量: 6 pass 三位一体; a 支线's 能量), still needed, had
//   140620SAT_buyP {} -> {r}   "星币战胜剑盾平衡 需要80星币", 三位一体's 同步能量 still needed (40 星币 each), "星币战胜
//        剑盾归一 需要298星币"
//   140620SAT_one {} -> {r}   "一键开启超神兵合体": 568 星币 (蓝宝石特惠价 468)
//   140620SAT_evo {in: "a_b_c"} -> {suc}   the three 亚比 into 圣帝奥天: "合体产生的圣帝奥天拥有原奥羽/奥天的性格和天赋，为
//        1级，0学习力且固化有效。原来小刃/帝刃和小盾/圣盾的装备和特性会被清除。"
//   140620SAT_buyW {} -> {r, bn}   "购买武器 圣帝巨刃 需要128星币" (战术卡 498: petcards.ts LATER_CARDS)
//
// The 2014 server is lost. RECONSTRUCTED: the foes' levels (剑盾平衡 90, 三位一体 and 圣帝奥天 100, the 支线 80);
// the tries a day (5: the panel's own figure, of each 支线 too); a loss's chance of 剑之力, 盾之力, 同步能量 or
// 能量 (half); the 帝刃 and 圣盾 of the 支线 at Lv1; 568 星币 for everyone (no 蓝宝石 here). The films of each
// 挑战 passed (atsht_subfinish0–2) are lost: the panels go on without them.

import { addHandlerFight, type Msg } from "./battle.ts";
import { fusePets } from "./doublelive.ts";
import { detailOf, newPet, type PetOwner, type PetRecord, type PetTables } from "./pets.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";
const C = "140620SAT";

export const SAT = {
  final: 2131,
  /** The 合体's three places: 奥羽/奥天, 小刃/帝刃, 圣盾 (ATSHT_FilterFunCallFactory). */
  places: [[1715, 1716], [1679, 1680], [1645]],
  tries: 5,
  /** The three 挑战's foes. */
  foes: [
    [{ race: 1680, level: 90 }, { race: 1645, level: 90 }],
    [{ race: 1716, level: 100 }, { race: 1680, level: 100 }, { race: 1645, level: 100 }],
    [{ race: 2131, level: 100 }],
  ],
  /** The 支线: 帝刃 and 圣盾, the 亚比 they give, the 能量 for it. */
  side: [
    { race: 1680, level: 80, pet: 1680 },
    { race: 1645, level: 80, pet: 1645 },
  ],
  sideNeed: 3,
  /** 剑盾平衡's 剑之力 and 盾之力; 三位一体's 同步能量 (40 星币 each). */
  powers: 2,
  sync: 6,
  syncPrice: 40,
  pass: [80, 0, 298],
  oneKey: 568,
  weapon: { card: 498, price: 128 },
  /** A loss's chance (percent) of what it may bring. */
  chance: 50,
};

export interface SatRec {
  i?: number;
  day?: string;
  /** Tries used today: the 挑战, the two 支线. */
  used?: number[];
  pp1?: number;
  pp2?: number;
  /** The 支线 won (bits) and their 能量. */
  son?: number;
  e?: number[];
}
export interface SatOwner extends PetOwner {
  items?: Record<string, Record<string, number>>;
  xingbi?: number;
  followPet?: number;
  showPet?: number;
  superAotian?: SatRec;
}
export interface SatDeps {
  load(ctx: XtContext): Promise<SatOwner>;
  save(o: PetOwner): Promise<void>;
  today(): string;
  tables(): Promise<PetTables>;
  rng?: () => number;
}

const int = (v: unknown) => Math.trunc(Number(v) || 0);

export function installAotianSuper(world: World, deps: SatDeps): void {
  const rng = deps.rng ?? Math.random;
  const rec = (o: SatOwner): SatRec => {
    const r = (o.superAotian ??= {});
    if (r.day !== deps.today()) {
      r.day = deps.today();
      r.used = [0, 0, 0];
    }
    return r;
  };
  const left = (r: SatRec, k: number) => Math.max(0, SAT.tries - (r.used?.[k] ?? 0));
  const pay = (ctx: XtContext, o: SatOwner, n: number) => {
    if ((o.xingbi ?? 0) < n) return false;
    o.xingbi = (o.xingbi ?? 0) - n;
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    return true;
  };
  const all = (o: SatOwner) => [...(o.pets ?? []), ...(o.storage ?? [])];
  /** A 支线 won: its 亚比 (once), into the bag or the 亚比仓库. */
  const sideWon = (o: SatOwner, t: PetTables, k: number): Msg[] => {
    const r = rec(o);
    if ((r.son ?? 0) & (1 << k)) return [];
    r.son = (r.son ?? 0) | (1 << k);
    const pet = newPet(o, t, SAT.side[k].pet, 1, deps.today());
    if ((o.pets ??= []).length < 6) {
      o.pets.push(pet);
      return [["2201", { pm: detailOf(pet, o, t) }]];
    }
    (o.storage ??= []).push(pet);
    return [];
  };
  const end = (n: number, x = 0, m = 0): Msg => [`${C}_end`, { n, x, m }];

  world.xt(`${H}.${C}_main`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const races = new Set(all(o).map((p) => p.race));
    const hp = SAT.places.reduce((b, line, k) => b | (line.some((x) => races.has(x)) ? 1 << k : 0), 0);
    const e = r.e ?? [0, 0];
    ctx.reply(
      { i: r.i ?? 0, t: left(r, 0), hp, pp1: r.pp1 ?? 0, pp2: r.pp2 ?? 0, son: r.son ?? 0, p1: e[0] ?? 0, p2: e[1] ?? 0, t1: left(r, 1), t2: left(r, 2) },
      `${C}_main`,
    );
  });

  addHandlerFight(world, C, async (ctx, owner, t) => {
    const o = owner as SatOwner;
    const r = rec(o);
    const k = int(ctx.params.i);
    if (k < 0 || k > 2) return "这个挑战现在还不能进行哦！";
    if (k > 0 && (r.son ?? 0) & (1 << (k - 1))) return "你已经战胜过它了！";
    const i = r.i ?? 0;
    if (k === 0 && i >= SAT.foes.length) return "你已经完成了全部挑战，快去进行超神兵合体吧！";
    if (left(r, k) <= 0) return "你今天挑战次数已经用完了，明天再来吧！";
    (r.used ??= [0, 0, 0])[k] = (r.used[k] ?? 0) + 1;
    await deps.save(o);
    const lucky = () => rng() * 100 < SAT.chance;
    if (k > 0) {
      const side = SAT.side[k - 1];
      return {
        race: side.race,
        level: side.level,
        onWin: (w) => [end(0), ...sideWon(w as SatOwner, t, k - 1)],
        onLose: (w) => {
          const rr = rec(w as SatOwner);
          if (!lucky()) return [end(0)];
          const e = (rr.e ??= [0, 0]);
          e[k - 1] = Math.min(SAT.sideNeed, (e[k - 1] ?? 0) + 1);
          const msgs: Msg[] = [end(1, SAT.sideNeed - e[k - 1], e[k - 1])];
          if (e[k - 1] >= SAT.sideNeed) msgs.push(...sideWon(w as SatOwner, t, k - 1));
          return msgs;
        },
      };
    }
    const [first, ...team] = SAT.foes[i];
    const passed = (w: PetOwner) => {
      const rr = rec(w as SatOwner);
      if ((rr.i ?? 0) === i) rr.i = i + 1;
    };
    return {
      race: first.race,
      level: first.level,
      team,
      onWin: (w) => (passed(w), [end(0)]),
      onLose: (w) => {
        const rr = rec(w as SatOwner);
        if (i === 2 || (rr.i ?? 0) !== i || !lucky()) return [end(0)];
        if (i === 0) {
          rr.pp1 = Math.min(SAT.powers, (rr.pp1 ?? 0) + 1);
          if (rr.pp1 >= SAT.powers) passed(w);
          return [end(1)];
        }
        rr.pp2 = Math.min(SAT.sync, (rr.pp2 ?? 0) + 1);
        if (rr.pp2 >= SAT.sync) passed(w);
        return [end(1, SAT.sync - rr.pp2, rr.pp2)];
      },
    };
  });

  world.xt(`${H}.${C}_buyP`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const i = r.i ?? 0;
    if (i >= SAT.foes.length) return ctx.reply({ r: 0 }, `${C}_buyP`);
    const price = i === 1 ? (SAT.sync - (r.pp2 ?? 0)) * SAT.syncPrice : SAT.pass[i];
    if (!pay(ctx, o, price)) return ctx.reply({ r: 101 }, `${C}_buyP`);
    if (i === 1) r.pp2 = SAT.sync;
    r.i = i + 1;
    await deps.save(o);
    ctx.reply({ r: 1 }, `${C}_buyP`);
  });
  world.xt(`${H}.${C}_one`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if ((r.i ?? 0) >= SAT.foes.length) return ctx.reply({ r: 0 }, `${C}_one`);
    if (!pay(ctx, o, SAT.oneKey)) return ctx.reply({ r: 101 }, `${C}_one`);
    r.i = SAT.foes.length;
    await deps.save(o);
    ctx.reply({ r: 1 }, `${C}_one`);
  });
  world.xt(`${H}.${C}_evo`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const ids = String(ctx.params.in ?? "").split("_").map(int);
    const pets = ids.map((id) => all(o).find((p) => p.id === id));
    const fits = pets.every((p, k): p is PetRecord => !!p && (SAT.places[k] ?? []).includes(p.race)) && new Set(ids).size === 3;
    if ((r.i ?? 0) < SAT.foes.length || pets.length !== 3 || !fits) return ctx.reply({ suc: 0 }, `${C}_evo`);
    const [master, ...others] = pets as PetRecord[];
    fusePets(world, ctx, o, await deps.tables(), master, others, SAT.final);
    r.i = SAT.foes.length + 1;
    await deps.save(o);
    ctx.reply({ suc: 1 }, `${C}_evo`);
  });
  world.xt(`${H}.${C}_buyW`, async (ctx) => {
    const o = await deps.load(ctx);
    const { card, price } = SAT.weapon;
    if (!pay(ctx, o, price)) return ctx.reply({ r: 101, bn: [] }, `${C}_buyW`);
    const cards = ((o.items ??= {})["8"] ??= {});
    cards[String(card)] = (cards[String(card)] ?? 0) + 1;
    await deps.save(o);
    ctx.reply({ amount: `8_${card}_0_1` }, "onAmountUpdated");
    ctx.reply({ r: 1, bn: [{ type: 8, id: card, num: 1 }] }, `${C}_buyW`);
  });
}
