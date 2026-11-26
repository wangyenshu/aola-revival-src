// 神兵浮岛's 神兵合体 (July 2013) for the 2013 server: the four activities of 小盾, 圣盾, 小奇凌 and
// 圣盾奇凌王, on their panels (activityres/activity130711/xiaodun_nurturance, 130718/xiaodun_evolve,
// 130725/xiaoqilingstrongwar, 130725/sdqlw; godice0's tiles and each other's 神兵合体 buttons) and
// HolidayExtension.
//
// 神兵小盾 (小盾养成): six 元素 bring the 小盾 up 10 levels at a time (their need by the level, the
// panel's XDNConfig); at 小盾 Lv0, 30, 50, 60 and 80 its five foes in turn (火焰飞侠, 嘉嘉龙王,
// 猪猪超人, 符文泰坦, 100级小盾); the fifth beaten, 小盾's egg:
//   130712Shield_panel {}          -> {c, l, g}   the foes beaten, 小盾's level, the day's games
//   130712Shield_upgrade {}        -> {res, l}    the 元素 of the level taken, 10 levels up
//   130712Shield_buyToken {id, num} -> {res}      num 星币: 10 of that 元素 each ("1星币=X10")
//   130712Shield_buyGame {num}     -> {res}       another game for 8 星币
//   130712Shield_start {}          (its game, gameXiaoDuoDDP, is lost: nothing counted)
//   startFight(99, {handler: "130712Shield"})     the next foe
// 小盾进化: 圣盾 Lv100, weakened with 神兵之源 (神兵阵's, 1 星币 each); beaten, a 小盾 of the bag
// becomes 圣盾 (twice at most):
//   StShield_1 {} -> {dc, evo}   evo the 圣盾 had (dc: both had)
//   StShield_6 {} -> {yes, egg}  a 小盾 owned, an egg of it
//   StShield_9 {} -> {evo, suc, play, num, flag}   evo 1: a 圣盾 won and not yet taken; the day's
//        神兵阵 left, the 神兵之源, the weakenings bought for the next fight (bits)
//   StShield_7 {id} -> {suc}     a weakening (10, 15, 20, 18 神兵之源): 速度 and 攻击, 防御 and 特防
//        down a level, its level down 20, every 能力 down a level
//   StShield_3 {} -> {suc, map}  神兵阵 entered (one of its five maps)
//   StShield_4 {} -> {suc}       a 神兵之源 found there (its fights: fightWithTaskPet)
//   StShield_2 {num} -> {res}    神兵之源 for 1 星币 each
//   StShield_5 {petId} -> {suc}  the 小盾 chosen becomes 圣盾 (1645)
//   StShield_8 {num} -> {res}    小盾's egg for 70 星币 each (both panels)
//   startFight(99, {handler: "StShield"})   圣盾
// 小奇凌强战: its game (gamestrongwar) against 小奇灵 and 奇灵王, 15 wins for its three 勋章 (2+1,
// 4+1, 6+1), then 小奇凌's egg; eight games a day, one more for 6 星币, or its egg for 88 星币:
//   130726Power_panel {} -> {p, t}   the wins, the day's games left
//   130726Power_start {} -> {l}      a game begun (false: none left)
//   130726Power_end {}   -> {l, bn}  a game won (the 15th: the egg)
//   130726Power_buy {}   -> {r}      a game for 6 星币
//   130726Power_xql {}   -> {r}      小奇凌's egg for 88 星币
// 圣盾奇凌王合体: 圣盾 and 小奇凌 (Lv30 each; or 99 星币 each, or 9 星币 to raise one to Lv30) fight
// 圣盾奇凌王, its 攻击 1802 and 防御 2402 lowered by 红水晶 and 黄水晶 (18 and 24 each; 收集水晶's
// game, game/flyingqiqi, or 2 星币 each); beaten (or 149 星币), the two become 圣盾奇凌王 Lv1:
//   130726Fuse_panel {} -> {xd, l, t, r, y, a, d}   l 0 neither, 1 小奇凌, 2 圣盾, 3 both (t the
//        day's games, r and y the 水晶, a and d those used), 4 beaten, 5 fused
//   130726Fuse_buyPM {index} -> {r}   0 小奇凌, 1 圣盾, Lv30, 99 星币
//   130726Fuse_buyLV {pId, index} -> {r}   that 亚比 to Lv30, 9 星币
//   130726Fuse_check {} -> {xql, sd}   1 an egg of it, 2 one in the 仓库
//   130726Fuse_start / _gain {index} / _end   收集水晶's game: a game counted, a 水晶 caught
//   130726Fuse_weaken {index} -> {u}  the 水晶 of the color used
//   130726Fuse_buyCrystal {index, num} -> {r}   2 星币 each
//   130726Fuse_buyFight {} -> {r}     149 星币 for the fight
//   130726Fuse_fuse {sd, xql} -> {suc}
//   startFight(99, {handler: "130726Fuse"})
//
// The 2013 server is lost. RECONSTRUCTED: the foes' levels (小盾养成 Lv40–100, 圣盾 and 圣盾奇凌王
// Lv100), the day's counts (3 games, 3 神兵阵, 3 收集水晶; 小奇凌强战's 8 as its panel says), the
// weakenings' order, 小奇灵 Lv40 and 奇灵王 Lv60 in the game's foes' place.

import { addHandlerFight, gainExp, type Battle, type Msg } from "./battle.ts";
import { expToNext, type PetOwner, type PetRecord, type PetTables } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";
import type { StatKey } from "./skilltext.ts";

const H = "HolidayExtension";

export const GODICE = {
  xiaodun: 1644,
  shengdun: 1645,
  xiaoqiling: 1661,
  sdqlw: 1662,
  eggPrice: 70,
  shield: {
    elements: [818, 819, 820, 821, 822, 823],
    /** XDNConfig.tokenConfig: each 元素's need by 小盾's level / 10. */
    need: {
      818: [3, 6, 9, 13, 16, 19, 24, 27, 27, 27],
      819: [3, 6, 9, 13, 16, 19, 24, 27, 27, 27],
      820: [3, 6, 9, 13, 16, 19, 24, 27, 27, 27],
      821: [3, 7, 12, 16, 21, 23, 30, 34, 34, 34],
      822: [4, 9, 15, 19, 25, 30, 36, 40, 40, 40],
      823: [2, 3, 5, 6, 8, 9, 12, 13, 13, 13],
    } as Record<number, number[]>,
    gate: [0, 30, 50, 60, 80],
    foes: [
      { race: 874, level: 40 },
      { race: 958, level: 50 },
      { race: 884, level: 60 },
      { race: 720, level: 80 },
      { race: 1644, level: 100 },
    ],
    games: 3,
    gamePrice: 8,
  },
  evolve: {
    level: 100,
    weaken: [10, 15, 20, 18],
    plays: 3,
    maps: 5,
    max: 2,
  },
  power: { daily: 8, price: 6, eggPrice: 88, wins: 15 },
  fuse: {
    petPrice: 99,
    levelPrice: 9,
    fightPrice: 149,
    crystalPrice: 2,
    games: 3,
    attack: 1802,
    defend: 2402,
    red: 18,
    yellow: 24,
    stones: 100,
    level: 100,
  },
};

/** The six 元素 of 神兵小盾 (the January 2013 tables lack them; the client's rows: LaterItems). */
export const GODICE_ITEM_ROWS: Record<string, [number, number, number, number, number, string]> = {
  "818": [0, 0, 0, 9999, 0, "烈钢"],
  "819": [0, 0, 0, 9999, 0, "冰钻"],
  "820": [0, 0, 0, 9999, 0, "硬铁"],
  "821": [0, 0, 0, 9999, 0, "暗金"],
  "822": [0, 0, 0, 9999, 0, "青铜"],
  "823": [0, 0, 0, 9999, 0, "白银"],
};

export interface GodiceRec {
  shield?: { day?: string; level?: number; state?: number };
  evolve?: { day?: string; play?: number; num?: number; flag?: number; won?: boolean; evolved?: number };
  power?: { day?: string; used?: number; bought?: number; p?: number; open?: boolean };
  fuse?: { day?: string; games?: number; r?: number; y?: number; a?: number; d?: number; won?: boolean; fused?: boolean; open?: boolean };
}
export interface GodiceOwner extends PetOwner {
  items?: Record<string, Record<string, number>>;
  xingbi?: number;
  godice?: GodiceRec;
}
export interface GodiceDeps {
  load(ctx: XtContext): Promise<GodiceOwner>;
  save(o: PetOwner): Promise<void>;
  today(): string;
  tables(): Promise<PetTables>;
  /** A 亚比 given (the bag, else the 仓库): its replies (game.ts givePetTo). */
  givePet(o: PetOwner, race: number, level: number): Promise<Msg[]>;
  rng?: () => number;
}

const owned = (o: PetOwner) => [...(o.pets ?? []), ...(o.storage ?? [])];
const items = (o: GodiceOwner) => ((o.items ??= {})["2"] ??= {});

export function installGodice(world: World, deps: GodiceDeps): void {
  const rng = deps.rng ?? Math.random;
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [c, b] of msgs) ctx.reply(b, c);
  };
  /** Pays `price` 星币 (false: too few). */
  const pay = (ctx: XtContext, o: GodiceOwner, price: number) => {
    if ((o.xingbi ?? 0) < price) return false;
    o.xingbi = (o.xingbi ?? 0) - price;
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    return true;
  };
  const rec = (o: GodiceOwner) => (o.godice ??= {});

  // ---------------------------------------------------------------- 神兵小盾
  const S = GODICE.shield;
  const shield = (o: GodiceOwner) => {
    const s = (rec(o).shield ??= {});
    if (s.day !== deps.today()) s.day = deps.today();
    s.level ??= 0;
    s.state ??= 0;
    return s;
  };
  const needOf = (id: number, level: number) => S.need[id][Math.min(9, Math.floor(level / 10))];
  world.xt(`${H}.130712Shield_panel`, async (ctx) => {
    const s = shield(await deps.load(ctx));
    ctx.reply({ c: s.state, l: s.level, g: S.games }, "130712Shield_panel");
  });
  world.xt(`${H}.130712Shield_upgrade`, async (ctx) => {
    const o = await deps.load(ctx);
    const s = shield(o);
    const b = items(o);
    const lv = s.level ?? 0;
    if (lv >= 100 || S.elements.some((id) => (b[String(id)] ?? 0) < needOf(id, lv))) return ctx.reply({ res: 0, l: lv }, "130712Shield_upgrade");
    for (const id of S.elements) {
      const n = needOf(id, lv);
      const left = (b[String(id)] ?? 0) - n;
      if (left > 0) b[String(id)] = left;
      else delete b[String(id)];
      ctx.reply({ amount: `2_${id}_0_${-n}` }, "onAmountUpdated");
    }
    s.level = Math.min(100, lv + 10);
    await deps.save(o);
    ctx.reply({ res: 1, l: s.level }, "130712Shield_upgrade");
  });
  world.xt(`${H}.130712Shield_buyToken`, async (ctx) => {
    const o = await deps.load(ctx);
    const id = Math.trunc(Number(ctx.params.id));
    const num = Math.trunc(Number(ctx.params.num));
    if (!S.elements.includes(id) || !(num > 0)) return ctx.reply({ res: 0 }, "130712Shield_buyToken");
    if (!pay(ctx, o, num)) return ctx.reply({ res: 101 }, "130712Shield_buyToken");
    const b = items(o);
    b[String(id)] = Math.min(9999, (b[String(id)] ?? 0) + num * 10);
    await deps.save(o);
    ctx.reply({ amount: `2_${id}_0_${num * 10}` }, "onAmountUpdated");
    ctx.reply({ res: 1 }, "130712Shield_buyToken");
  });
  // The games are never used up (the game is lost): another bought is refused.
  world.xt(`${H}.130712Shield_buyGame`, (ctx) => ctx.reply({ res: 0 }, "130712Shield_buyGame"));
  world.xt(`${H}.130712Shield_start`, (ctx) => ctx.reply({}, "130712Shield_start"));
  addHandlerFight(world, "130712Shield", async (_ctx, owner) => {
    const s = shield(owner as GodiceOwner);
    const i = s.state ?? 0;
    if (i >= S.foes.length) return "你已经获得小盾啦！";
    if ((s.level ?? 0) < S.gate[i]) return "小盾等级不够哦";
    return {
      race: S.foes[i].race,
      level: S.foes[i].level,
      onWin: (w: PetOwner) => {
        const sw = shield(w as GodiceOwner);
        if ((sw.state ?? 0) !== i) return [];
        sw.state = i + 1;
        return sw.state >= S.foes.length ? eggNow(w as GodiceOwner, GODICE.xiaodun) : [];
      },
    };
  });
  world.xt(`${H}.StShield_8`, async (ctx) => {
    const o = await deps.load(ctx);
    const num = Math.trunc(Number(ctx.params.num));
    if (!(num > 0 && num <= 99)) return ctx.reply({ res: 0 }, "StShield_8");
    if (!pay(ctx, o, num * GODICE.eggPrice)) return ctx.reply({ res: 101 }, "StShield_8");
    for (let k = 0; k < num; k++) eggNow(o, GODICE.xiaodun);
    await deps.save(o);
    ctx.reply({ amount: `5_${GODICE.xiaodun}_0_${num}` }, "onAmountUpdated");
    ctx.reply({ res: 1 }, "StShield_8");
  });

  // ---------------------------------------------------------------- 小盾进化
  const E = GODICE.evolve;
  const evolve = (o: GodiceOwner) => {
    const e = (rec(o).evolve ??= {});
    if (e.day !== deps.today()) {
      e.day = deps.today();
      e.play = E.plays;
    }
    e.num ??= 0;
    e.flag ??= 0;
    e.evolved ??= 0;
    return e;
  };
  world.xt(`${H}.StShield_1`, async (ctx) => {
    const e = evolve(await deps.load(ctx));
    ctx.reply({ dc: (e.evolved ?? 0) >= E.max ? 1 : 0, evo: e.evolved }, "StShield_1");
  });
  world.xt(`${H}.StShield_6`, async (ctx) => {
    const o = await deps.load(ctx);
    ctx.reply({ yes: owned(o).some((p) => p.race === GODICE.xiaodun), egg: (o.items?.["5"]?.[String(GODICE.xiaodun)] ?? 0) > 0 }, "StShield_6");
  });
  world.xt(`${H}.StShield_9`, async (ctx) => {
    const e = evolve(await deps.load(ctx));
    const evo = e.won ? 1 : (e.evolved ?? 0) >= E.max ? 2 : 0;
    ctx.reply({ evo, suc: 0, play: e.play, num: e.num, flag: e.flag }, "StShield_9");
  });
  world.xt(`${H}.StShield_7`, async (ctx) => {
    const o = await deps.load(ctx);
    const e = evolve(o);
    const id = Math.trunc(Number(ctx.params.id));
    const need = E.weaken[id];
    if (need === undefined || ((e.flag ?? 0) >> id) & 1 || (e.num ?? 0) < need) return ctx.reply({ suc: false }, "StShield_7");
    e.num = (e.num ?? 0) - need;
    e.flag = (e.flag ?? 0) | (1 << id);
    await deps.save(o);
    ctx.reply({ suc: true }, "StShield_7");
  });
  world.xt(`${H}.StShield_3`, async (ctx) => {
    const o = await deps.load(ctx);
    const e = evolve(o);
    if ((e.play ?? 0) <= 0) return ctx.reply({ suc: false, map: 0 }, "StShield_3");
    e.play = (e.play ?? 0) - 1;
    await deps.save(o);
    ctx.reply({ suc: true, map: Math.floor(rng() * E.maps) }, "StShield_3");
  });
  world.xt(`${H}.StShield_4`, async (ctx) => {
    const o = await deps.load(ctx);
    const e = evolve(o);
    e.num = Math.min(999, (e.num ?? 0) + 1);
    await deps.save(o);
    ctx.reply({ suc: true }, "StShield_4");
  });
  world.xt(`${H}.StShield_2`, async (ctx) => {
    const o = await deps.load(ctx);
    const e = evolve(o);
    const num = Math.trunc(Number(ctx.params.num));
    if (!(num > 0 && num <= 999)) return ctx.reply({ res: 0 }, "StShield_2");
    if (!pay(ctx, o, num)) return ctx.reply({ res: 101 }, "StShield_2");
    e.num = Math.min(999, (e.num ?? 0) + num);
    await deps.save(o);
    ctx.reply({ res: 1 }, "StShield_2");
  });
  world.xt(`${H}.StShield_5`, async (ctx) => {
    const o = await deps.load(ctx);
    const e = evolve(o);
    const pet = (o.pets ?? []).find((p) => p.id === Math.trunc(Number(ctx.params.petId)));
    if (!e.won || !pet || pet.race !== GODICE.xiaodun) return ctx.reply({ suc: false }, "StShield_5");
    pet.race = GODICE.shengdun;
    e.won = false;
    e.evolved = (e.evolved ?? 0) + 1;
    await deps.save(o);
    ctx.reply({ suc: true }, "StShield_5");
  });
  const WEAK: ((b: Battle) => void)[] = [
    (b) => ((b.wild.stages.spd -= 1), (b.wild.stages.atk -= 1)),
    (b) => ((b.wild.stages.def -= 1), (b.wild.stages.sdef -= 1)),
    () => {},
    (b) => {
      for (const k of ["atk", "def", "satk", "sdef", "spd"] as StatKey[]) b.wild.stages[k] -= 1;
    },
  ];
  addHandlerFight(world, "StShield", async (_ctx, owner) => {
    const o = owner as GodiceOwner;
    const e = evolve(o);
    if (e.won) return "先让小盾进化吧！";
    if ((e.evolved ?? 0) >= E.max) return "你已经进化了两只圣盾了哟！";
    if (!(o.pets ?? []).some((p) => p.race === GODICE.xiaodun)) return "你还没把小盾放进背包哦！";
    const flag = e.flag ?? 0;
    e.flag = 0;
    await deps.save(o);
    return {
      race: GODICE.shengdun,
      level: (flag >> 2) & 1 ? E.level - 20 : E.level,
      adjust: (b: Battle) => WEAK.forEach((f, i) => ((flag >> i) & 1 ? f(b) : undefined)),
      onWin: (w: PetOwner) => {
        evolve(w as GodiceOwner).won = true;
        return [];
      },
    };
  });

  // ---------------------------------------------------------------- 小奇凌强战
  const P = GODICE.power;
  const power = (o: GodiceOwner) => {
    const p = (rec(o).power ??= {});
    if (p.day !== deps.today()) {
      p.day = deps.today();
      p.used = 0;
    }
    p.p ??= 0;
    return p;
  };
  const gamesLeft = (p: NonNullable<GodiceRec["power"]>) => Math.max(0, P.daily - (p.used ?? 0)) + (p.bought ?? 0);
  world.xt(`${H}.130726Power_panel`, async (ctx) => {
    const p = power(await deps.load(ctx));
    ctx.reply({ p: p.p, t: gamesLeft(p) }, "130726Power_panel");
  });
  world.xt(`${H}.130726Power_start`, async (ctx) => {
    const o = await deps.load(ctx);
    const p = power(o);
    if ((p.p ?? 0) >= P.wins || gamesLeft(p) <= 0) return ctx.reply({ l: false }, "130726Power_start");
    if ((p.used ?? 0) < P.daily) p.used = (p.used ?? 0) + 1;
    else p.bought = Math.max(0, (p.bought ?? 0) - 1);
    p.open = true;
    await deps.save(o);
    ctx.reply({ l: true }, "130726Power_start");
  });
  world.xt(`${H}.130726Power_end`, async (ctx) => {
    const o = await deps.load(ctx);
    const p = power(o);
    if (!p.open) return ctx.reply({ l: false, bn: [] }, "130726Power_end");
    p.open = false;
    p.p = Math.min(P.wins, (p.p ?? 0) + 1);
    const bn: { type: number; id: number; num: number }[] = [];
    if (p.p >= P.wins) {
      send(ctx, eggNow(o, GODICE.xiaoqiling));
      bn.push({ type: 5, id: GODICE.xiaoqiling, num: 1 });
    }
    await deps.save(o);
    ctx.reply({ l: true, bn }, "130726Power_end");
  });
  world.xt(`${H}.130726Power_buy`, async (ctx) => {
    const o = await deps.load(ctx);
    const p = power(o);
    if (!pay(ctx, o, P.price)) return ctx.reply({ r: 101 }, "130726Power_buy");
    p.bought = (p.bought ?? 0) + 1;
    await deps.save(o);
    ctx.reply({ r: 1 }, "130726Power_buy");
  });
  world.xt(`${H}.130726Power_xql`, async (ctx) => {
    const o = await deps.load(ctx);
    if (!pay(ctx, o, P.eggPrice)) return ctx.reply({ r: 101 }, "130726Power_xql");
    send(ctx, eggNow(o, GODICE.xiaoqiling));
    await deps.save(o);
    ctx.reply({ r: 1 }, "130726Power_xql");
  });

  // ---------------------------------------------------------------- 圣盾奇凌王合体
  const F = GODICE.fuse;
  const fuse = (o: GodiceOwner) => {
    const f = (rec(o).fuse ??= {});
    if (f.day !== deps.today()) {
      f.day = deps.today();
      f.games = F.games;
    }
    for (const k of ["r", "y", "a", "d"] as const) f[k] ??= 0;
    return f;
  };
  const C = "130726Fuse";
  world.xt(`${H}.${C}_panel`, async (ctx) => {
    const o = await deps.load(ctx);
    const f = fuse(o);
    const has = (race: number) => owned(o).some((p) => p.race === race);
    const xd = owned(o).filter((p) => p.race === GODICE.xiaodun).length + (o.items?.["5"]?.[String(GODICE.xiaodun)] ?? 0);
    const l = f.fused ? 5 : f.won ? 4 : (has(GODICE.xiaoqiling) ? 1 : 0) + (has(GODICE.shengdun) ? 2 : 0);
    ctx.reply({ xd, l, t: f.games, r: f.r, y: f.y, a: f.a, d: f.d }, `${C}_panel`);
  });
  world.xt(`${H}.${C}_buyPM`, async (ctx) => {
    const o = await deps.load(ctx);
    const race = [GODICE.xiaoqiling, GODICE.shengdun][Math.trunc(Number(ctx.params.index))];
    if (!race) return ctx.reply({ r: 0 }, `${C}_buyPM`);
    if (!pay(ctx, o, F.petPrice)) return ctx.reply({ r: 101 }, `${C}_buyPM`);
    const msgs = await deps.givePet(o, race, 30);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ r: 1 }, `${C}_buyPM`);
  });
  world.xt(`${H}.${C}_buyLV`, async (ctx) => {
    const o = await deps.load(ctx);
    const pet = owned(o).find((p) => p.id === Math.trunc(Number(ctx.params.pId)));
    if (!pet || (pet.race !== GODICE.shengdun && pet.race !== GODICE.xiaoqiling) || pet.level >= 30) return ctx.reply({ r: 0 }, `${C}_buyLV`);
    if (!pay(ctx, o, F.levelPrice)) return ctx.reply({ r: 101 }, `${C}_buyLV`);
    const t = await deps.tables();
    let need = -pet.exp;
    for (let lv = pet.level; lv < 30; lv++) need += expToNext({ race: pet.race, level: lv }, t);
    const { msgs } = gainExp(t, pet, Math.max(0, need));
    await deps.save(o);
    if ((o.pets ?? []).includes(pet)) send(ctx, msgs);
    ctx.reply({ r: 1 }, `${C}_buyLV`);
  });
  world.xt(`${H}.${C}_check`, async (ctx) => {
    const o = await deps.load(ctx);
    const state = (race: number) =>
      (o.storage ?? []).some((p) => p.race === race) ? 2 : (o.items?.["5"]?.[String(race)] ?? 0) > 0 ? 1 : 0;
    ctx.reply({ xql: state(GODICE.xiaoqiling), sd: state(GODICE.shengdun) }, `${C}_check`);
  });
  world.xt(`${H}.${C}_start`, async (ctx) => {
    const o = await deps.load(ctx);
    const f = fuse(o);
    if ((f.games ?? 0) > 0) {
      f.games = (f.games ?? 0) - 1;
      f.open = true;
      await deps.save(o);
    }
    ctx.reply({}, `${C}_start`);
  });
  world.xt(`${H}.${C}_gain`, async (ctx) => {
    const o = await deps.load(ctx);
    const f = fuse(o);
    if (f.open) {
      if (Math.trunc(Number(ctx.params.index)) === 0) f.r = Math.min(F.stones - (f.a ?? 0), (f.r ?? 0) + 1);
      else f.y = Math.min(F.stones - (f.d ?? 0), (f.y ?? 0) + 1);
      await deps.save(o);
    }
    ctx.reply({ index: ctx.params.index }, `${C}_gain`);
  });
  world.xt(`${H}.${C}_end`, async (ctx) => {
    const o = await deps.load(ctx);
    const f = fuse(o);
    if (f.open) {
      f.open = false;
      await deps.save(o);
    }
    ctx.reply({}, `${C}_end`);
  });
  world.xt(`${H}.${C}_weaken`, async (ctx) => {
    const o = await deps.load(ctx);
    const f = fuse(o);
    const red = Math.trunc(Number(ctx.params.index)) === 0;
    const u = red ? Math.min(f.r ?? 0, F.stones - (f.a ?? 0)) : Math.min(f.y ?? 0, F.stones - (f.d ?? 0));
    if (red) {
      f.r = (f.r ?? 0) - u;
      f.a = (f.a ?? 0) + u;
    } else {
      f.y = (f.y ?? 0) - u;
      f.d = (f.d ?? 0) + u;
    }
    await deps.save(o);
    ctx.reply({ u }, `${C}_weaken`);
  });
  world.xt(`${H}.${C}_buyCrystal`, async (ctx) => {
    const o = await deps.load(ctx);
    const f = fuse(o);
    const red = Math.trunc(Number(ctx.params.index)) === 0;
    const num = Math.trunc(Number(ctx.params.num));
    const room = red ? F.stones - (f.a ?? 0) - (f.r ?? 0) : F.stones - (f.d ?? 0) - (f.y ?? 0);
    if (!(num > 0) || num > room) return ctx.reply({ r: 3 }, `${C}_buyCrystal`);
    if (!pay(ctx, o, num * F.crystalPrice)) return ctx.reply({ r: 101 }, `${C}_buyCrystal`);
    if (red) f.r = (f.r ?? 0) + num;
    else f.y = (f.y ?? 0) + num;
    await deps.save(o);
    ctx.reply({ r: 1 }, `${C}_buyCrystal`);
  });
  world.xt(`${H}.${C}_buyFight`, async (ctx) => {
    const o = await deps.load(ctx);
    const f = fuse(o);
    if (f.won || f.fused) return ctx.reply({ r: 3 }, `${C}_buyFight`);
    if (!pay(ctx, o, F.fightPrice)) return ctx.reply({ r: 101 }, `${C}_buyFight`);
    f.won = true;
    await deps.save(o);
    ctx.reply({ r: 1 }, `${C}_buyFight`);
  });
  world.xt(`${H}.${C}_fuse`, async (ctx) => {
    const o = await deps.load(ctx);
    const f = fuse(o);
    const bag = o.pets ?? [];
    const sd = bag.find((p) => p.id === Math.trunc(Number(ctx.params.sd)));
    const ql = bag.find((p) => p.id === Math.trunc(Number(ctx.params.xql)));
    const ok = (p: PetRecord | undefined, race: number) => p && p.race === race && p.level >= 30;
    if (!f.won || f.fused || !ok(sd, GODICE.shengdun) || !ok(ql, GODICE.xiaoqiling)) return ctx.reply({ suc: false }, `${C}_fuse`);
    o.pets = bag.filter((p) => p !== sd && p !== ql);
    if (o.followPet === sd!.id || o.followPet === ql!.id) o.followPet = 0;
    f.fused = true;
    const msgs = await deps.givePet(o, GODICE.sdqlw, 1);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ suc: true }, `${C}_fuse`);
  });
  addHandlerFight(world, C, async (_ctx, owner) => {
    const f = fuse(owner as GodiceOwner);
    if (f.won || f.fused) return "你已经战胜圣盾奇凌王了！";
    const atk = Math.max(1, F.attack - (f.a ?? 0) * F.red);
    const def = Math.max(1, F.defend - (f.d ?? 0) * F.yellow);
    return {
      race: GODICE.sdqlw,
      level: F.level,
      adjust: (b: Battle) => {
        b.wild.stats[1] = b.wild.stats[3] = atk;
        b.wild.stats[2] = b.wild.stats[4] = def;
      },
      onWin: (w: PetOwner) => {
        fuse(w as GodiceOwner).won = true;
        return [];
      },
    };
  });
}
