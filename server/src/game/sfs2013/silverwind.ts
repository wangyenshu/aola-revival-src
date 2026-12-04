// 翼龙之子—夜羽银风 (27 February 2014; activityres/activity140227/silverwind: yfcode, yfpanel, yfmovie) for the
// 2013 server, HolidayExtension (the client's YFClient, CMDHEAD "silverwind0228"):
//
//   silverwind0228-0 {}   -> {fl, lv}   fl 1: 夜羽银风 beaten (its egg had); lv: the 银风之力 (of 70: YFConfig.MASPOWER)
//   silverwind0228-1 {}   -> {c, lv}    c: the 收集 fights left today ("今天剩余挑战次数": 5)
//   silverwind0228-2 {}   -> {br, bn}   星币战胜 ("直接战胜夜羽银风需要208星币"; service 2281): the egg; br 101 short of 星币
//   startFight(99, {handler: "SilverWindChallenge0"})   收集银风之力 against 银风: "越少回合战胜银风，获得更多银风之力"
//        (YFFightHelper's rounds 5, 12, 19 and its 18, 14, 10, 6), "即使挑战失败也能获得少量的银风之力" (3)
//   startFight(99, {handler: "SilverWindChallenge1"})   夜羽银风: "夜羽银风每回合会回复一定血量，携带凌风进入挑战可
//        消除银风回血效果！"; the 银风力量 of the 银风之力 on the bag's 亚比 (the panel's bar: 20 1级 "双防+100", 40 2级
//        "双攻+200 双防+100", 70 3级 "体力+300 双攻+200 双防+100"); won: "恭喜你战胜银风 获得 银风亚比蛋" (once)
//
// The 2014 server is lost. RECONSTRUCTED: the levels (银风 Lv50, 夜羽银风 Lv80), 夜羽银风's 体力 back (a tenth a
// round), 凌风 being 凌风 or 圣羽凌风 in the bag, the 收集 fights refused once the 银风之力 is full, the egg the
// 星币战胜 gives (its bonus panel shows the bn).

import { addHandlerFight, type Battle, type Msg } from "./battle.ts";
import type { PetOwner } from "./pets.ts";
import type { World, XtContext } from "./server.ts";
import { eggNow } from "./sevenstar.ts";

const H = "HolidayExtension";
const C = "silverwind0228";

export const SILVER = {
  young: 1971,
  boss: { race: 1972, level: 80 },
  collect: { race: 1971, level: 50 },
  /** The egg: 银风亚比蛋 (银风, 夜羽银风 at Lv40). */
  egg: 1971,
  maxPower: 70,
  daily: 5,
  price: 208,
  /** Won within these rounds: this 银风之力 (YFFightHelper's BOSSBOUT and BOSSPOWER); lost: 3. */
  rounds: [5, 12, 19],
  powers: [18, 14, 10, 6],
  lostPower: 3,
  /** 银风力量 1–3 级 at 20, 40, 70: the bag's 亚比's points (Battle.bagUp). */
  levels: [
    { at: 20, up: [{ stats: ["def", "sdef"], delta: 100, flat: true }] },
    { at: 40, up: [{ stats: ["atk", "satk"], delta: 200, flat: true }, { stats: ["def", "sdef"], delta: 100, flat: true }] },
    { at: 70, up: [{ stats: ["atk", "satk"], delta: 200, flat: true, hp: 300 }, { stats: ["def", "sdef"], delta: 100, flat: true }] },
  ] as { at: number; up: NonNullable<Battle["bagUp"]>[number] }[],
  healFrac: 0.1,
  /** 凌风 and 圣羽凌风: in the bag, 夜羽银风 gets no 体力 back. */
  lingfeng: [1961, 1962],
};

export interface SilverRec {
  lv: number;
  fl?: boolean;
  day?: string;
  used?: number;
}

export interface SilverOwner extends PetOwner {
  silverwind?: SilverRec;
  xingbi?: number;
  items?: Record<string, Record<string, number>>;
}

export interface SilverDeps {
  load(ctx: XtContext): Promise<SilverOwner>;
  save(o: PetOwner): Promise<void>;
  today(): string;
}

export const silverOf = (o: SilverOwner): SilverRec => (o.silverwind ??= { lv: 0 });

/** The 银风之力 of a 收集 fight won in so many rounds. */
export function powerFor(rounds: number): number {
  const i = SILVER.rounds.findIndex((n) => rounds <= n);
  return SILVER.powers[i < 0 ? SILVER.powers.length - 1 : i];
}

/** The 银风力量 of so much 银风之力: its points, or none below 20. */
export function strengthOf(lv: number): NonNullable<Battle["bagUp"]>[number] | undefined {
  return [...SILVER.levels].reverse().find((l) => lv >= l.at)?.up;
}

export function installSilverWind(world: World, deps: SilverDeps): void {
  const daily = (r: SilverRec) => {
    if (r.day === deps.today()) return;
    r.day = deps.today();
    r.used = 0;
  };
  const left = (r: SilverRec) => (daily(r), Math.max(0, SILVER.daily - (r.used ?? 0)));
  const addPower = (o: SilverOwner, n: number): number => {
    const r = silverOf(o);
    r.lv = Math.min(SILVER.maxPower, r.lv + n);
    return n;
  };

  world.xt(`${H}.${C}-0`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = silverOf(o);
    ctx.reply({ fl: r.fl ? 1 : 0, lv: r.lv }, `${C}-0`);
  });

  world.xt(`${H}.${C}-1`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = silverOf(o);
    const c = left(r);
    await deps.save(o);
    ctx.reply({ c, lv: r.lv }, `${C}-1`);
  });

  world.xt(`${H}.${C}-2`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = silverOf(o);
    if (r.fl) return ctx.reply({ br: 0, bn: [] }, `${C}-2`);
    if ((o.xingbi ?? 0) < SILVER.price) return ctx.reply({ br: 101, bn: [] }, `${C}-2`);
    o.xingbi = (o.xingbi ?? 0) - SILVER.price;
    r.fl = true;
    const msgs: Msg[] = [["onXingBiUpdate", { xingbi: o.xingbi }], ...eggNow(o, SILVER.egg)];
    await deps.save(o);
    for (const [c, b] of msgs) ctx.reply(b, c);
    ctx.reply({ br: 1, bn: [{ type: 102, id: SILVER.egg, num: 1 }] }, `${C}-2`);
  });

  // 收集银风之力: the rounds of the win make its 银风之力 (the panel's count, YFFightHelper).
  addHandlerFight(world, "SilverWindChallenge0", async (_ctx, owner) => {
    const o = owner as SilverOwner;
    const r = silverOf(o);
    if (r.lv >= SILVER.maxPower) return "银风之力已经收集满了哦！";
    if (left(r) <= 0) return "今天的挑战次数已经用完了，明天再来吧！";
    r.used = (r.used ?? 0) + 1;
    await deps.save(o);
    let battle: Battle | undefined;
    return {
      race: SILVER.collect.race,
      level: SILVER.collect.level,
      adjust: (b: Battle) => void (battle = b),
      onWin: (w: PetOwner) => (addPower(w as SilverOwner, powerFor((battle?.turn ?? 0) + 1)), []),
      onLose: (w: PetOwner) => (addPower(w as SilverOwner, SILVER.lostPower), []),
    };
  });

  // 夜羽银风: its 体力 back each round unless a 凌风 is in the bag; the 银风力量 on the bag's 亚比.
  addHandlerFight(world, "SilverWindChallenge1", async (_ctx, owner) => {
    const o = owner as SilverOwner;
    const r = silverOf(o);
    if (r.fl) return "你已经获得银风亚比蛋了哦！";
    const lingfeng = (o.pets ?? []).some((p) => SILVER.lingfeng.includes(p.race));
    const add = strengthOf(r.lv);
    return {
      race: SILVER.boss.race,
      level: SILVER.boss.level,
      ...(lingfeng ? {} : { boss: { healFrac: SILVER.healFrac } }),
      // Each of the player's 亚比 gets its points as it comes out (Battle.bagUp).
      adjust: add ? (b: Battle) => void (b.bagUp = [add, []]) : undefined,
      onWin: (w: PetOwner) => {
        const x = silverOf(w as SilverOwner);
        if (x.fl) return [];
        x.fl = true;
        return eggNow(w as SilverOwner, SILVER.egg);
      },
    };
  });
}
