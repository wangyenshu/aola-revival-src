// 炼火道馆's 最强力量PK战 (November 2012, activity121115/activity_fire/powerfight) for the 2013 server:
// a 伤害挑战 against 幻炎 ("与幻炎PK，拼排行，挑战单场最高伤害值"), PeriodicActiveExtension:
//
//   Fire_1 {}      -> {acc, highest, rank, flag}   the damage counted (to the 奖励), the best of one
//        fight, its place among the players (0: none), the 奖励 taken (one bit each)
//   Fire_2 {}      -> {num}   力量祝福 held
//   Fire_9 {num}   -> {res}   力量祝福 for 3 星币 each (BuyWishPanel: 1, or 101 short)
//   IPetFight.hurtFight(wish): 54_22 {type: 99, handler: "121115Fire_power", wish}   幻炎 (1296) Lv100, a
//        伤害挑战 (rebuilt petfight); a 力量祝福 used adds 200 to the 亚比's 攻击 and 特攻 ("力量祝福：
//        双攻+200")
//   Fire_3 {hurt}  -> {rank, max}   the fight's damage counted (the server's measure), the best and
//        the place
//   Fire_11 {id}   -> {bn}   a 奖励 (ExchangePanel): 10000 摇摇果实 ×2, 30000 2000 晶币, 60000 4000 经验,
//        100000 幻炎进化石 (614); "所有奖励每天只能获得一次哦"
//
// The 2012 server is lost. RECONSTRUCTED: the fight's 10 rounds and 幻炎's level, that the damage
// counted to the 奖励 starts again each day with them, the place among the players' bests.

import { addHandlerFight, gainExp, type Battle, type Msg } from "./battle.ts";
import type { PetOwner, PetTables } from "./pets.ts";
import type { World, XtContext } from "./server.ts";

const PA = "PeriodicActiveExtension";

export const POWER = {
  boss: { race: 1296, level: 100 },
  rounds: 10,
  hp: 999999,
  wishPrice: 3,
  wishAdd: 200,
  rewards: [
    { need: 10000, item: [419, 2] },
    { need: 30000, coins: 2000 },
    { need: 60000, exp: 4000 },
    { need: 100000, item: [614, 1] },
  ] as { need: number; item?: [number, number]; coins?: number; exp?: number }[],
};
const TOP = "powerfight/best";

export interface PowerRec {
  day?: string;
  acc?: number;
  flag?: number;
  highest?: number;
  wish?: number;
  /** The last fight's damage (the server's), until Fire_3 counts it. */
  hurt?: number;
}
export interface PowerOwner extends PetOwner {
  items?: Record<string, Record<string, number>>;
  xingbi?: number;
  score?: number;
  power?: PowerRec;
}
export interface PowerDeps {
  load(ctx: XtContext): Promise<PowerOwner>;
  save(o: PowerOwner): Promise<void>;
  today(): string;
  tables?(): Promise<PetTables>;
  /** The players' bests (a shared record). */
  get?<T>(key: string): Promise<T | undefined>;
  update?<T>(key: string, f: (v: T | undefined) => T): Promise<unknown>;
}

export function installPowerFight(world: World, deps: PowerDeps): void {
  const rec = (o: PowerOwner) => {
    const p = (o.power ??= {});
    if (p.day !== deps.today()) {
      p.day = deps.today();
      p.acc = 0;
      p.flag = 0;
    }
    return p;
  };
  const rank = async (o: PowerOwner) => {
    const best = rec(o).highest ?? 0;
    if (!best) return 0;
    const all = (await deps.get?.<Record<string, number>>(TOP)) ?? {};
    return 1 + Object.entries(all).filter(([n, v]) => n !== o.name && v > best).length;
  };
  world.xt(`${PA}.Fire_1`, async (ctx) => {
    const o = await deps.load(ctx);
    const p = rec(o);
    ctx.reply({ acc: p.acc ?? 0, highest: p.highest ?? 0, rank: await rank(o), flag: p.flag ?? 0 }, "Fire_1");
  });
  world.xt(`${PA}.Fire_2`, async (ctx) => {
    ctx.reply({ num: rec(await deps.load(ctx)).wish ?? 0 }, "Fire_2");
  });
  world.xt(`${PA}.Fire_9`, async (ctx) => {
    const o = await deps.load(ctx);
    const n = Math.max(0, Math.trunc(Number(ctx.params.num) || 0));
    if (n <= 0) return ctx.reply({ res: 0 }, "Fire_9");
    if ((o.xingbi ?? 0) < n * POWER.wishPrice) return ctx.reply({ res: 101 }, "Fire_9");
    o.xingbi = (o.xingbi ?? 0) - n * POWER.wishPrice;
    const p = rec(o);
    p.wish = (p.wish ?? 0) + n;
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    ctx.reply({ res: 1 }, "Fire_9");
  });
  addHandlerFight(world, "121115Fire_power", async (ctx, owner) => {
    const o = owner as PowerOwner;
    const p = rec(o);
    const wish = Number(ctx.params.wish) === 1 && (p.wish ?? 0) > 0;
    if (wish) {
      p.wish! -= 1;
      await deps.save(o);
    }
    return {
      race: POWER.boss.race,
      level: POWER.boss.level,
      hurt: { rounds: POWER.rounds, hp: POWER.hp, keep: (k, dealt) => void (rec(k as PowerOwner).hurt = dealt) },
      adjust: wish
        ? (b: Battle) => {
            b.mine.stats = b.mine.stats.slice();
            b.mine.stats[1] += POWER.wishAdd;
            b.mine.stats[3] += POWER.wishAdd;
          }
        : undefined,
    };
  });
  world.xt(`${PA}.Fire_3`, async (ctx) => {
    const o = await deps.load(ctx);
    const p = rec(o);
    const hurt = Math.min(Math.max(0, Math.trunc(Number(ctx.params.hurt) || 0)), p.hurt ?? 0);
    p.hurt = 0;
    p.acc = (p.acc ?? 0) + hurt;
    if (hurt > (p.highest ?? 0)) {
      p.highest = hurt;
      await deps.update?.<Record<string, number>>(TOP, (all) => ({ ...(all ?? {}), [o.name]: hurt }));
    }
    await deps.save(o);
    ctx.reply({ rank: await rank(o), max: p.highest ?? 0 }, "Fire_3");
  });
  world.xt(`${PA}.Fire_11`, async (ctx) => {
    const o = await deps.load(ctx);
    const p = rec(o);
    const id = Math.trunc(Number(ctx.params.id));
    const r = POWER.rewards[id];
    if (!r || ((p.flag ?? 0) >> id) & 1 || (p.acc ?? 0) < r.need) return ctx.reply({ bn: [] }, "Fire_11");
    p.flag = (p.flag ?? 0) | (1 << id);
    const msgs: Msg[] = [];
    const bn: { type: number; id: number; num: number }[] = [];
    if (r.item) {
      const bag = ((o.items ??= {})["2"] ??= {});
      bag[String(r.item[0])] = (bag[String(r.item[0])] ?? 0) + r.item[1];
      msgs.push(["onAmountUpdated", { amount: `2_${r.item[0]}_0_${r.item[1]}` }]);
      bn.push({ type: 2, id: r.item[0], num: r.item[1] });
    }
    if (r.coins) {
      o.score = (o.score ?? 0) + r.coins;
      msgs.push(["onScoreUpdated", { score: o.score }]);
      bn.push({ type: 100, id: -1, num: r.coins });
    }
    const pet = o.pets?.[0];
    if (r.exp && pet && pet.level < 100 && deps.tables) {
      msgs.push(...gainExp(await deps.tables(), pet, r.exp).msgs);
      bn.push({ type: 101, id: -1, num: r.exp });
    }
    await deps.save(o);
    for (const [c, b] of msgs) ctx.reply(b, c);
    ctx.reply({ bn }, "Fire_11");
  });
}
