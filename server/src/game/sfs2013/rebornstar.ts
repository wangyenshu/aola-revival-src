// 重生的星瞬 (24 October 2014; activityres/activity141024/rebornstarmoment: rbsm_main, rbsm_bringup, rbsm_game)
// for the 2013 server, HolidayExtension: "通过收集灵力获得星之魂，可以复活并获得星瞬！通过击退敌人获得瞬之魄，可以强化
// 星瞬的等级、天赋和学习力！"
//
//   Renascence_panel {}     -> {suc, p (the 星瞬: PetDetailedInfo), e (战斗力), o (1: taken out), i (星之魂, of 100),
//                               t (收集 left today), b (fights left today)}
//   Renascence_ge {t}       -> {res}   a 收集 game ended (rbsm_game, the 永吉 game's: its 灵力 / 8 is its 星之魂);
//                                      res 1: another may be played
//   Renascence_buy {num}    -> {r}     星之魂 for 4 星币 each (RBSM_Config.tokenPrice)
//   Renascence_take {}      -> {suc}   the 星瞬 (100 星之魂) into the bag as it is ("领取后，也可以继续培养星瞬哦！")
//   Renascence_put {}       -> {suc}   back from the 亚比仓库 to be raised ("星瞬只能从亚比仓库中放入哦！")
//   Renascence_up1 {i}      -> {r, p}  强化 with 瞬之魄 (item 1662): 0 等级, 1 天赋, 2 学习力 (RBSMB_Config's needs:
//                                      等级 6 … 30 by its tens, 天赋 8, 10, 14, 20, 学习力 6, 6, 8, 8, 12)
//   Renascence_up2 {i}      -> {r, p}  the same for 1 星币 a 瞬之魄
//   startFight(99, {handler: "Renascence"})   "和白皇星焰一起击败来袭的天罪黑骑士吧！胜利的回合数越少，可以获得越多
//                                      瞬之魄！": 白皇星焰 beside the player against 暗行罗刹; then
//   Renascence_fr           <- {bn, l}  the 瞬之魄 brought and the 评价 (0 SS, 1 S, 2 A, 3 B)
//   Renascence_rap / _ra    the 随机 of its 专属紫装 (the later 装备, not in this world): nothing
//
// The 2014 server is lost. RECONSTRUCTED: the 星瞬 at Lv10, 一无是处, no 学习力, when it is raised first; each 强化
// as one of the panel's stars (10 levels; a 天赋 up; 102 学习力, to its two best stats); the 收集 and fights a day
// (5 each), a game's 星之魂 at most 30; the 评价 by rounds (5, 8, 12) and its 瞬之魄 (20, 15, 10, 6; 3 for a
// loss); 白皇星焰 and 暗行罗刹 at Lv100, 暗行罗刹 alone (the panel's picture shows a second foe, not identified).

import { addTeamFight, type Msg } from "./battle.ts";
import { GENIUS_IV, detailOf, makePet, speciesOf, statsOf, type PetOwner, type PetRecord, type PetTables } from "./pets.ts";

export { GENIUS_IV };
import type { World, XtContext } from "./server.ts";
import type { TeamSpec } from "./teambattle.ts";

const H = "HolidayExtension";
export const SOUL = 1662;

export const REBORN_ITEM_ROWS: Record<string, [number, number, number, number, number, string]> = {
  "1662": [0, 0, 1, 9999, 0, "瞬之魄"],
};


export const REBORN = {
  young: 2214,
  tokens: 100,
  tokenPrice: 4,
  gameMax: 30,
  daily: 5,
  fights: 5,
  start: { level: 10, genius: 0 },
  /** RBSMB_Config: the zones and the 瞬之魄 each 强化 needs. */
  zones: [
    [10, 20, 30, 40, 50, 60, 70, 80, 90, 100],
    [0, 1, 2, 3, 4, 5],
    [100, 200, 300, 400, 510],
  ],
  needs: [
    [6, 6, 8, 10, 10, 14, 16, 20, 26, 30],
    [8, 10, 14, 20, Infinity],
    [6, 6, 8, 8, 12],
  ],
  levelStep: 10,
  evStep: 102,
  /** The 评价 by rounds won in (SS, S, A; B beyond) and its 瞬之魄; a loss's. */
  rounds: [5, 8, 12],
  souls: [20, 15, 10, 6],
  lostSouls: 3,
  ally: { name: "白皇星焰", race: 2203, level: 100 },
  /** 天罪's 暗行罗刹, the first of the two the fight panel's picture shows against 白皇星焰 and the player. */
  foe: { race: 2227, level: 100, asked: 2227 },
};

/** NumsZone_Helper.getZone: the first zone the value is below (or at the last). */
export function zoneOf(v: number, zones: number[]): number {
  for (let i = 0; i < zones.length; i++) if (v < zones[i]) return i;
  return zones.length - 1;
}

export interface RebornRec {
  i: number;
  level: number;
  genius: number;
  ev: number[];
  character: string;
  /** The 星瞬 taken out: its id. */
  out?: number;
  day?: string;
  t?: number;
  b?: number;
}

export interface RebornOwner extends PetOwner {
  renascence?: RebornRec;
  xingbi?: number;
  items?: Record<string, Record<string, number>>;
}

export interface RebornDeps {
  load(ctx: XtContext): Promise<RebornOwner>;
  save(o: PetOwner): Promise<void>;
  tables(): Promise<PetTables>;
  today(): string;
  givePet(o: PetOwner, race: number, level: number, adjust?: (p: PetRecord) => void): Promise<Msg[]>;
}

export function rebornOf(o: RebornOwner): RebornRec {
  return (o.renascence ??= { i: 0, level: REBORN.start.level, genius: REBORN.start.genius, ev: [0, 0, 0, 0, 0, 0], character: "坦率" });
}

/** The 星瞬 as it is raised: 小星瞬, or 幻尊星瞬 from its evolution on. */
export function starPet(t: PetTables, r: RebornRec, today: string): PetRecord {
  const sp = t.species[String(REBORN.young)];
  const race = sp?.next && sp.e && r.level >= sp.e ? sp.next : REBORN.young;
  const p = makePet(t, race, r.level, today, 0, r.character);
  p.iv = [...GENIUS_IV[r.genius]];
  p.ev = [...r.ev];
  p.hp = statsOf(p, t)[0];
  return p;
}

const souls = (o: RebornOwner) => ((o.items ??= {})["2"] ??= {});
function addSouls(o: RebornOwner, n: number): Msg[] {
  const items = souls(o);
  const before = items[String(SOUL)] ?? 0;
  const after = Math.max(0, Math.min(9999, before + n));
  if (after === before) return [];
  if (after) items[String(SOUL)] = after;
  else delete items[String(SOUL)];
  return [["onAmountUpdated", { amount: `2_${SOUL}_0_${after - before}` }]];
}

export function installRebornStar(world: World, deps: RebornDeps): void {
  const daily = (r: RebornRec) => {
    if (r.day === deps.today()) return;
    r.day = deps.today();
    r.t = 0;
    r.b = 0;
  };
  const view = async (o: RebornOwner, r: RebornRec) => {
    const t = await deps.tables();
    const p = starPet(t, r, deps.today());
    return {
      suc: true,
      p: detailOf(p, o, t),
      e: statsOf(p, t).reduce((a, b) => a + b, 0),
      o: r.out ? 1 : 0,
      i: r.i,
      t: Math.max(0, REBORN.daily - (r.t ?? 0)),
      b: Math.max(0, REBORN.fights - (r.b ?? 0)),
    };
  };
  /** One 强化 (i: 0 等级, 1 天赋, 2 学习力): its 瞬之魄, or null when it is full. */
  const need = (r: RebornRec, i: number): number | null => {
    if (i === 0) return r.level >= 100 ? null : REBORN.needs[0][zoneOf(r.level, REBORN.zones[0])];
    if (i === 1) return r.genius >= 4 ? null : REBORN.needs[1][r.genius];
    const total = r.ev.reduce((a, b) => a + b, 0);
    return total >= 510 ? null : REBORN.needs[2][zoneOf(total, REBORN.zones[2])];
  };
  const raise = async (r: RebornRec, i: number) => {
    if (i === 0) r.level = Math.min(100, r.level + REBORN.levelStep);
    else if (i === 1) r.genius++;
    else {
      // 学习力 to its two best stats (the recommended ability), 255 each.
      const t = await deps.tables();
      const base = statsOf({ race: starPet(t, r, deps.today()).race, level: 100, iv: [0, 0, 0, 0, 0, 0], ev: [0, 0, 0, 0, 0, 0] }, t);
      const order = [1, 2, 3, 4, 5, 0].sort((a, b) => base[b] - base[a]);
      let add = REBORN.evStep;
      for (const k of order) {
        const room = Math.min(255 - r.ev[k], 510 - r.ev.reduce((a, b) => a + b, 0));
        const n = Math.min(add, room);
        r.ev[k] += n;
        add -= n;
        if (!add) break;
      }
    }
  };

  world.xt(`${H}.Renascence_panel`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rebornOf(o);
    daily(r);
    ctx.reply(await view(o, r), "Renascence_panel");
  });

  world.xt(`${H}.Renascence_ge`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rebornOf(o);
    daily(r);
    if ((r.t ?? 0) >= REBORN.daily) return ctx.reply({ res: 0 }, "Renascence_ge");
    r.t = (r.t ?? 0) + 1;
    r.i = Math.min(REBORN.tokens, r.i + Math.max(0, Math.min(REBORN.gameMax, Number(ctx.params.t) | 0)));
    await deps.save(o);
    ctx.reply({ res: r.t < REBORN.daily && r.i < REBORN.tokens ? 1 : 0 }, "Renascence_ge");
  });

  world.xt(`${H}.Renascence_buy`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rebornOf(o);
    const num = Math.max(0, Math.min(REBORN.tokens - r.i, Number(ctx.params.num) | 0));
    if (!num) return ctx.reply({ r: 0 }, "Renascence_buy");
    const price = num * REBORN.tokenPrice;
    if ((o.xingbi ?? 0) < price) return ctx.reply({ r: 101 }, "Renascence_buy");
    o.xingbi = (o.xingbi ?? 0) - price;
    r.i += num;
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    ctx.reply({ r: 1 }, "Renascence_buy");
  });

  world.xt(`${H}.Renascence_take`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rebornOf(o);
    if (r.out || r.i < REBORN.tokens) return ctx.reply({ suc: false }, "Renascence_take");
    const t = await deps.tables();
    const star = starPet(t, r, deps.today());
    if (!speciesOf(t, star.race)) return ctx.reply({ suc: false }, "Renascence_take");
    let id = 0;
    const msgs = await deps.givePet(o, star.race, star.level, (p) => {
      p.iv = [...star.iv!];
      p.ev = [...star.ev!];
      p.character = star.character;
      p.hp = statsOf(p, t)[0];
      id = p.id;
    });
    if (!id) return ctx.reply({ suc: false }, "Renascence_take");
    r.out = id;
    await deps.save(o);
    for (const [c, b] of msgs) ctx.reply(b, c);
    ctx.reply({ suc: true }, "Renascence_take");
  });

  world.xt(`${H}.Renascence_put`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rebornOf(o);
    const store = o.storage ?? [];
    const k = store.findIndex((p) => p.id === r.out);
    if (!r.out || k < 0) return ctx.reply({ suc: false }, "Renascence_put");
    const p = store[k];
    r.level = p.level;
    r.ev = [...(p.ev ?? r.ev)];
    store.splice(k, 1);
    delete r.out;
    await deps.save(o);
    ctx.reply({ suc: true }, "Renascence_put");
  });

  const up = (cmd: string, paid: boolean) =>
    world.xt(`${H}.${cmd}`, async (ctx) => {
      const o = await deps.load(ctx);
      const r = rebornOf(o);
      const i = Number(ctx.params.i) | 0;
      const n = i >= 0 && i <= 2 && !r.out ? need(r, i) : null;
      if (n === null || !Number.isFinite(n)) return ctx.reply({ r: 0 }, cmd);
      const msgs: Msg[] = [];
      if (paid) {
        if ((o.xingbi ?? 0) < n) return ctx.reply({ r: 101 }, cmd);
        o.xingbi = (o.xingbi ?? 0) - n;
        msgs.push(["onXingBiUpdate", { xingbi: o.xingbi }]);
      } else {
        if ((souls(o)[String(SOUL)] ?? 0) < n) return ctx.reply({ r: 0 }, cmd);
        msgs.push(...addSouls(o, -n));
      }
      await raise(r, i);
      await deps.save(o);
      for (const [c, b] of msgs) ctx.reply(b, c);
      const t = await deps.tables();
      ctx.reply({ r: 1, p: detailOf(starPet(t, r, deps.today()), o, t) }, cmd);
    });
  up("Renascence_up1", false);
  up("Renascence_up2", true);

  // The 专属紫装 of its 随机 is of the later 装备.
  world.xt(`${H}.Renascence_rap`, async (ctx) => ctx.reply({ arr: [0, 0, 0] }, "Renascence_rap"));
  world.xt(`${H}.Renascence_ra`, async (ctx) => ctx.reply({ res: 0 }, "Renascence_ra"));

  // 天罪黑骑士: 白皇星焰 beside the player (a team's battle); the day's fights.
  const result = (o: PetOwner, won: boolean, turns: number): Msg[] => {
    const l = won ? REBORN.rounds.findIndex((n) => turns <= n) : -1;
    const level = won ? (l < 0 ? 3 : l) : 3;
    const num = won ? REBORN.souls[level] : REBORN.lostSouls;
    return [...addSouls(o as RebornOwner, num), ["Renascence_fr", { bn: [{ type: 2, id: SOUL, num }], l: level }]];
  };
  const tryFight = (o: RebornOwner): string | null => {
    const r = rebornOf(o);
    daily(r);
    if ((r.b ?? 0) >= REBORN.fights) return "今天的挑战次数用完了，明天再来吧！";
    r.b = (r.b ?? 0) + 1;
    return null;
  };
  addTeamFight(world, "handler:Renascence", async (_ctx, owner): Promise<TeamSpec | string> => {
    const no = tryFight(owner as RebornOwner);
    if (no) return no;
    await deps.save(owner);
    return {
      foes: [{ race: REBORN.foe.race, level: REBORN.foe.level }],
      asked: REBORN.foe.asked,
      partners: () => [{ name: REBORN.ally.name, pets: [{ race: REBORN.ally.race, level: REBORN.ally.level }] }],
      onWin: (w, _t, turns) => result(w, true, turns),
      onLose: (w) => result(w, false, 0),
    };
  });
}
