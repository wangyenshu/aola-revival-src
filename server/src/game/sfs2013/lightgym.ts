// 光明道馆 (huanguang) of November 2012 for the 2013 server: the two trials of 幻光 its map lists,
// "踢馆！挑战幻光、友情的试炼", on the panels that survive (their copies of the 2015 return), and
// PeriodicActiveExtension:
//
// 踢馆！挑战幻光 (activity121122/huanguangchalleng: ChallengePanel, ChallengeListenerInit):
//   20121123light_C1 {}     -> {top}   the 名人榜: the first ten who beat 幻光, "昵称:名字;…"
//   fightWithPetByRaceId(12567, …) (54_2 raceId 12567: the 2015 copy's 幻·耀光; here 幻光 1307, the
//        2012 master, Lv100): a team's battle, the leader taking his team in ("抱歉,抱歉你不是队长！！不能
//        进入战斗"); the panel asks for a team of two ("队伍人数不足": TeamMemberLessPanel)
//   20121123light_C2 {fin}  -> {res}   after a won battle (fin: 灵光 or 幻光 in the team): 1 when it
//        brought 幻光进化石 (621, HuanGuangEvolveStoneGetPanel), 0 when not
//   20121123light_B2 {type} (its 礼包 button does nothing)
//
// 友情的试炼 (activity121122/light/act1): six fights in a row against the 道馆 masters, with up to two
// 伙伴 of the 奥拉星 characters beside the first 亚比 ("每次最多选择2个伙伴"):
//   20121123light_F1 {}             -> {friend}   the 伙伴 bought and their chances left, "id_n;id_n"
//        (芭芭拉, 1, always there: "剩余战斗机会：无限")
//   20121123light_B1 {index, num}   -> {res}   a chance with 伙伴 index (2 小南 2 星币, 3 贝鲁特, 4 泰勒,
//        5 维克 4 星币, 6 拉贝尔 15 星币: the BuyPanel's btnbuy_<price>_<id>_<伙伴>)
//   startFight(89, false, {buddies: "1:3"}) (54_22 type 89): the round's fight; the 伙伴's chances are
//        spent as the run begins; won, the panel asks for the next; at the sixth win the server pushes
//   20121123light_finBattle {isnew, min, now}   the run's seconds (now), the best (min), a new best
//   20121123light_F2 {}             -> {bn}   the run's 奖励 by the fights won (the panel's tips: 1000 经验,
//        摇摇果*2, 3000 经验, 摇摇果*5, 8000 经验, 70级 …), once a run
//
// The 2012 server is lost. RECONSTRUCTED: 幻光's level, the stone's odds (always with 灵光 or 幻光 in
// the team, else STONE_CHANCE), the 名人榜 kept from the revival's own wins; alone, 菲莉 (66, of this
// 道馆) beside the player with her 灵光 (the panel's own check is passed by the rebuilt control: a
// player of the revival is often alone); the 伙伴's 亚比 (each of its 系: 芭芭拉 灵光, 小南 灵流, 贝鲁特
// 灵冥, 泰勒 灵雷, 维克 灵炎, 拉贝尔 灵极), the six rounds (幻光, 幻冥, 幻雷, 幻炎, 幻流, then 幻光 and
// 幻冥 together, Lv70 up to Lv95), the 伙伴's chances given (none), the last 奖励: the copy's
// 70级超光精灵 is of the 超系 era; here 灵光 at Lv70.

import { addTeamFight, gainExp, type Msg } from "./battle.ts";
import type { PetOwner, PetTables } from "./pets.ts";
import type { World, XtContext } from "./server.ts";
import type { TeamSpec } from "./teambattle.ts";

const PA = "PeriodicActiveExtension";

export const LIGHT = {
  boss: { id: 12567, race: 1307, level: 100 },
  stone: 621,
  stoneChance: 0.3,
  ownLine: [1306, 1307],
  topKey: "huanguang/top",
  topMax: 10,
  helper: { name: "菲莉", race: 1306, level: 80 },
};

export const TRIAL = {
  buddies: {
    1: { name: "芭芭拉", race: 1306, level: 70 },
    2: { name: "小南", race: 1297, level: 70 },
    3: { name: "贝鲁特", race: 1308, level: 70 },
    4: { name: "泰勒", race: 1299, level: 70 },
    5: { name: "维克", race: 1295, level: 75 },
    6: { name: "拉贝尔", race: 1327, level: 80 },
  } as Record<number, { name: string; race: number; level: number }>,
  prices: { 2: 2, 3: 4, 4: 4, 5: 4, 6: 15 } as Record<number, number>,
  maxBuddies: 2,
  rounds: [[1307], [1309], [1300], [1296], [1298], [1307, 1309]],
  levels: [70, 75, 80, 85, 90, 95],
  rewards: [
    { exp: 1000 },
    { item: [419, 2] },
    { exp: 3000 },
    { item: [419, 5] },
    { exp: 8000 },
    { pet: [1306, 70] },
  ] as { exp?: number; item?: [number, number]; pet?: [number, number] }[],
  /** The id each round's battle is asked by (2403 reports it; the panel only counts wins). */
  asked: 89,
};

export interface LightRec {
  /** A won 踢馆 not yet asked about (C2). */
  won?: boolean;
  beaten?: boolean;
  /** 伙伴 chances bought, by id. */
  chances?: Record<string, number>;
  /** The 友情的试炼 run: start (ms), fights won, over, its 奖励 taken. */
  run?: { start: number; won: number; over: boolean; paid: boolean } | null;
  best?: number;
}
export interface LightOwner extends PetOwner {
  items?: Record<string, Record<string, number>>;
  xingbi?: number;
  score?: number;
  lightGym?: LightRec;
}
export interface LightDeps {
  load(ctx: XtContext): Promise<LightOwner>;
  save(o: PetOwner): Promise<void>;
  tables(): Promise<PetTables>;
  today(): string;
  now(): number;
  rng?: () => number;
  get?<T>(key: string): Promise<T | undefined>;
  update?<T>(key: string, f: (v: T | undefined) => T): Promise<unknown>;
  /** A 亚比 given (the bag, else the 仓库): its replies (game.ts givePetTo). */
  givePet?(o: PetOwner, race: number, level: number): Promise<Msg[]>;
}

const recOf = (o: object): LightRec => ((o as LightOwner).lightGym ??= {});

export function installLightGym(world: World, deps: LightDeps): void {
  const rng = deps.rng ?? Math.random;
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [c, b] of msgs) ctx.reply(b, c);
  };

  // ------------------------------------------------------------------ 踢馆！挑战幻光
  world.xt(`${PA}.20121123light_C1`, async (ctx) => {
    const top = (await deps.get?.<[string, string][]>(LIGHT.topKey)) ?? [];
    ctx.reply({ top: top.map(([nick, name]) => `${nick}:${name}`).join(";") }, "20121123light_C1");
  });
  addTeamFight(world, `race:${LIGHT.boss.id}`, (ctx): TeamSpec => ({
    foes: [{ race: LIGHT.boss.race, level: LIGHT.boss.level }],
    asked: LIGHT.boss.id,
    boss: LIGHT.boss.race,
    partners: () => [{ name: LIGHT.helper.name, pets: [{ race: LIGHT.helper.race, level: LIGHT.helper.level }] }],
    onWin: (o) => {
      const r = recOf(o);
      r.won = true;
      if (!r.beaten) {
        r.beaten = true;
        const nick = o.name ?? "";
        void deps.update?.<[string, string][]>(LIGHT.topKey, (all) => {
          const list = all ?? [];
          return list.length >= LIGHT.topMax || list.some(([, n]) => n === nick) ? list : [...list, [nick, nick]];
        });
      }
      return [];
    },
  }));
  world.xt(`${PA}.20121123light_C2`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = recOf(o);
    if (!r.won) return ctx.reply({ res: 0 }, "20121123light_C2");
    r.won = false;
    const own = ctx.params.fin === true || ctx.params.fin === "true" || Number(ctx.params.fin) === 1;
    const msgs: Msg[] = [];
    let res = 0;
    if (own || rng() < LIGHT.stoneChance) {
      const bag = ((o.items ??= {})["2"] ??= {});
      bag[String(LIGHT.stone)] = (bag[String(LIGHT.stone)] ?? 0) + 1;
      msgs.push(["onAmountUpdated", { amount: `2_${LIGHT.stone}_0_1` }]);
      res = 1;
    }
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res }, "20121123light_C2");
  });
  world.xt(`${PA}.20121123light_B2`, (ctx) => ctx.reply({ res: 0 }, "20121123light_B2"));

  // ------------------------------------------------------------------ 友情的试炼
  world.xt(`${PA}.20121123light_F1`, async (ctx) => {
    const r = recOf(await deps.load(ctx));
    const friend = Object.keys(TRIAL.prices).map((id) => `${id}_${r.chances?.[id] ?? 0}`).join(";");
    ctx.reply({ friend }, "20121123light_F1");
  });
  world.xt(`${PA}.20121123light_B1`, async (ctx) => {
    const o = await deps.load(ctx);
    const id = Math.trunc(Number(ctx.params.index));
    const price = TRIAL.prices[id];
    if (!price) return ctx.reply({ res: 0 }, "20121123light_B1");
    if ((o.xingbi ?? 0) < price) return ctx.reply({ res: 101 }, "20121123light_B1");
    o.xingbi = (o.xingbi ?? 0) - price;
    const r = recOf(o);
    (r.chances ??= {})[String(id)] = (r.chances[String(id)] ?? 0) + 1;
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    ctx.reply({ res: 1 }, "20121123light_B1");
  });
  addTeamFight(world, `type:${TRIAL.asked}`, async (ctx, owner): Promise<TeamSpec | string> => {
    const o = owner as LightOwner;
    const r = recOf(o);
    const asked = [...new Set(String(ctx.params.buddies ?? "").split(":").map(Number).filter((n) => TRIAL.buddies[n]))].slice(0, TRIAL.maxBuddies);
    // A run starts again after its end (lost, or all six won); its 伙伴's chances are spent now.
    if (!r.run || r.run.over) {
      for (const id of asked) if (id !== 1 && (r.chances?.[String(id)] ?? 0) <= 0) return "这个伙伴的战斗机会用完了哦！";
      for (const id of asked) if (id !== 1) r.chances![String(id)] -= 1;
      r.run = { start: deps.now(), won: 0, over: false, paid: false };
      await deps.save(o);
    }
    const round = r.run.won;
    const level = TRIAL.levels[round] ?? 95;
    const foes = (TRIAL.rounds[round] ?? TRIAL.rounds[0]).map((race) => ({ race, level }));
    return {
      foes,
      asked: TRIAL.asked,
      partners: asked.length ? () => asked.map((id) => ({ name: TRIAL.buddies[id].name, pets: [{ race: TRIAL.buddies[id].race, level: TRIAL.buddies[id].level }] })) : undefined,
      onWin: (w) => {
        const run = recOf(w).run;
        if (!run || run.over) return [];
        run.won += 1;
        if (run.won < TRIAL.rounds.length) return [];
        run.over = true;
        const rec = recOf(w);
        const now = Math.max(1, Math.round((deps.now() - run.start) / 1000));
        const isnew = !rec.best || now < rec.best;
        if (isnew) rec.best = now;
        return [["20121123light_finBattle", { isnew, min: rec.best ?? now, now }]];
      },
      onLose: (w) => {
        const run = recOf(w).run;
        if (run) run.over = true;
        return [];
      },
    };
  });
  world.xt(`${PA}.20121123light_F2`, async (ctx) => {
    const o = await deps.load(ctx);
    const run = recOf(o).run;
    if (!run || !run.over || run.paid || run.won <= 0) return ctx.reply({ bn: [] }, "20121123light_F2");
    run.paid = true;
    const prize = TRIAL.rewards[Math.min(run.won, TRIAL.rewards.length) - 1];
    const msgs: Msg[] = [];
    const bn: { type: number; id: number; num: number }[] = [];
    if (prize.exp) {
      const pet = o.pets?.[0];
      if (pet && pet.level < 100) msgs.push(...gainExp(await deps.tables(), pet, prize.exp).msgs);
      bn.push({ type: 101, id: -1, num: prize.exp });
    }
    if (prize.item) {
      const bag = ((o.items ??= {})["2"] ??= {});
      bag[String(prize.item[0])] = (bag[String(prize.item[0])] ?? 0) + prize.item[1];
      msgs.push(["onAmountUpdated", { amount: `2_${prize.item[0]}_0_${prize.item[1]}` }]);
      bn.push({ type: 2, id: prize.item[0], num: prize.item[1] });
    }
    if (prize.pet && deps.givePet) {
      msgs.push(...(await deps.givePet(o, prize.pet[0], prize.pet[1])));
      bn.push({ type: 102, id: prize.pet[0], num: 1 });
    }
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ bn }, "20121123light_F2");
  });
}
