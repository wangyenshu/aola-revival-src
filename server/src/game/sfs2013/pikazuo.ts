// 皮卡与小佐 (October 2013, "10.18-10.31，战胜皮卡小佐就可以获得它们的亚比蛋哦！"; a re-run of 新春 February 2013,
// whose 卡卡修 and 佐罗门 panels kept their activity130207 names) for the 2013 server. Three panels:
//   activity131017/pikaxiaozuo/mainpanel: 挑战皮卡 and 挑战小佐 (each won once: its egg), 购买皮卡 and 购买小佐
//     (50 星币: its egg), 进化-卡卡修 and 进化-佐罗门 (to 奥拉之树);
//   activity130207/kkxiu (卡卡修的超级试炼): "选择首宠，抽取本轮挑战模式；单场伤害越高，纹章碎片越多；单场伤害达到三万，
//     可获得超级之力"; 30 纹章碎片 and 3 超级之力 make 超级纹章, 皮卡's 进化石 (皮卡 into 卡卡修);
//   activity130207/zuoluo (佐罗门伙伴的试炼): "挑战佐罗门，获得英勇之力和伙伴之力，兑换佐罗之力"; 9 伙伴之力 (组队挑战)
//     and 3 英勇之力 (单人挑战) make 佐罗之力, 小佐's 进化石 (小佐 into 佐罗门); and their 兑换奖励.
// Both 试炼 take the four 祝福 (减血, 减攻, 减防, 降级; 3, 3, 3 and 5 星币, the material table's prices), one a battle.
//
//   HolidayExtension 131018PKXZC_1 {} -> {state}   bit 0 皮卡 beaten, bit 1 小佐
//   HolidayExtension 131018PKXZC_2 {index} -> {res, bn}   皮卡 (0) or 小佐 (1) bought: 1, 101 星币不足
//   54_22 {type: 99, handler "131018PKXZC_f", index}   皮卡 or 小佐; a win, the first, brings its egg
//   HolidayExtension 131018KKXC_1 {} -> {lc, kkx}   the 挑战 left today (5, 蓝宝石 7), the round's mode (0 none drawn)
//   HolidayExtension 131018KKXC_2 {} -> {cr, st}    抽取对战模式 (one of the day's 挑战): cr 1, st the mode
//   HolidayExtension 131018KKXC_3 {} -> {buyR, st}  the same for 5 星币 once the day's are spent ("增加一次与卡卡修的对战机会")
//   HolidayExtension 131018KKXC_4 {} -> {buyR}      消除属性 (4 星币): the mode back to 普通模式
//   54_22 {type: 99, handler "131018KKXC_f", di}    卡卡修's 伤害挑战 in the mode drawn (di the 祝福, -1 none)
//   HolidayExtension 131018KKXC_5 {dg} -> {bn}      its damage: 纹章碎片 and 超级之力
//   54_22 {type: 99, handler "131018ZLMC_f", buff}  佐罗门: alone (英勇之力), or a team's (伙伴之力); buff the 祝福 bit
//   SynthesizeExtension 57_8 {id, num} -> {res, id}  365 超级纹章; 358 佐罗之力 and 359–364 the 兑换奖励: 1 done,
//        307 no more (佐罗之力 once, the others three times a day), 0 not enough
// The modes (卡卡修's name frames): 1 普通模式, 2 超强闪避, 3 超强防御, 4 降低防御. Its warning: "卡卡修在第八回合会力量
// 大爆发，要抓紧时间哦！" 佐罗门's 单人挑战: "你将与佐罗门进行单人PK！战斗中TA将变身金翼佐罗门，爆发更强攻击！"
// The foes' skills are the later table's battle rows: 皮卡 11441, 小佐 11439; 卡卡修 11442–41442 (the second's 瞬闪,
// 超强闪避's); 佐罗门 11440 and 金翼佐罗门 21440 (19049 and 19011 kept for it by gen_pmdata.py --extra-skills).
// The 祝福 do what the panels say ("对方血量-500", "对方双攻-200", "对方双防-200", "对方降为90级"; the material
// table's words, -300 and -100, are the February run's).
//
// The 2013 server is lost. RECONSTRUCTED: the levels (皮卡 and 小佐 40, 卡卡修 and 佐罗门 100), 卡卡修's 体力 for its
// 伤害挑战 (99999) and its 力量大爆发 (its levels raised as far as they go from the 8th round), what each mode does
// (超强闪避 闪避+2, 超强防御 双防+2, 降低防御 双防-2), the 纹章碎片 a 挑战 brings (one for each 3000 damage begun, ten
// at most), one 英勇之力 or 伙伴之力 a win, 金翼佐罗门 at half its 体力 (攻击 and 特攻 +2), a mode drawn at random
// and a 挑战 counted as its mode is drawn; a team's 佐罗门 takes no 祝福.

import { addHandlerFight, addTeamFight, gainExp, type Battle, type Msg, type StatKey } from "./battle.ts";
import { addItem } from "./planetacts.ts";
import { skillOf, type PetOwner, type PetRecord, type PetTables } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { TeamSpec } from "./teambattle.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";

export const PIKAZUO = {
  /** 皮卡 (index 0) and 小佐 (1): MainPanel's m_raceId; their battle rows' skills. */
  pets: [
    { race: 1441, name: "皮卡", skills: [16281, 1201, 16229, 1223] },
    { race: 1439, name: "小佐", skills: [19069, 1227, 19009, 1224] },
  ],
  petLevel: 40,
  petPrice: 50,
  kakaxiu: {
    race: 1442,
    level: 100,
    hp: 99999,
    burstFrom: 8,
    tries: 5,
    vipTries: 7,
    drawPrice: 5,
    cancelPrice: 4,
    /** By mode (1 普通模式, 2 超强闪避, 3 超强防御, 4 降低防御): the skills (11442–41442) and the levels changed. */
    modes: [
      undefined,
      { skills: [1223, 16229, 16282] },
      { skills: [13230, 16229, 16282], stages: [["eva"], 2] },
      { skills: [1223, 16229, 16282], stages: [["def", "sdef"], 2] },
      { skills: [1223, 16229, 16282], stages: [["def", "sdef"], -2] },
    ] as ({ skills: number[]; stages?: [StatKey[], number] } | undefined)[],
    /** 纹章碎片 (700), one for each `per` damage begun, `most` a 挑战; 超级之力 (701) at `power` damage. */
    pieces: { id: 700, per: 3000, most: 10, max: 30 },
    power: { id: 701, at: 30000, max: 3 },
  },
  zuoluo: {
    race: 1440,
    level: 100,
    skills: [19069, 19070, 19048, 19009],
    golden: { name: "金翼佐罗门", skills: [19069, 19070, 19049, 19011], below: 0.5 },
    partner: 698,
    brave: 699,
  },
  /** The 祝福 (KKXiuConfig.itemIdAry, ZuoLuoMainPanel's itemIds): 减血, 减攻, 减防, 降级. */
  blessings: [694, 695, 696, 697],
  stones: { kakaxiu: 692, zuoluo: 693 },
};

/** SynthesizeExtension 57_8: what each exchange takes [item, count] and brings (MaterialTypes 2 item, 100 晶币, 101 经验). */
export const PIKAZUO_EXCHANGES: Record<number, { need: [number, number][]; give: [2 | 100 | 101, number, number]; once?: boolean; daily?: number }> = {
  // 卡卡修's: "进化皮卡唯一道具只能获得一个！"
  365: { need: [[700, 30], [701, 3]], give: [2, 692, 1], once: true },
  // 佐罗门's (ZuoLuoExchangePanel: exchangeIds, stuffArr [伙伴之力, 英勇之力], bonusArr; 每日3次, 佐罗之力 仅兑1次).
  358: { need: [[698, 9], [699, 3]], give: [2, 693, 1], once: true },
  361: { need: [[698, 1], [699, 1]], give: [2, 258, 2], daily: 3 },
  362: { need: [[698, 3], [699, 1]], give: [2, 261, 2], daily: 3 },
  363: { need: [[698, 2], [699, 1]], give: [2, 529, 4], daily: 3 },
  359: { need: [[698, 2], [699, 1]], give: [101, 0, 9999], daily: 3 },
  360: { need: [[698, 2], [699, 1]], give: [100, 0, 4999], daily: 3 },
  364: { need: [[698, 5], [699, 3]], give: [2, 162, 333], daily: 3 },
};

/** The material table's rows of these items (February 2013): [price, buyback, 星币, most, 蓝宝石 only, name]. */
export const PIKAZUO_ITEM_ROWS: Record<string, [number, number, number, number, number, string]> = {
  "692": [0, 0, 0, 1, 0, "超级纹章"],
  "693": [0, 0, 0, 1, 0, "佐罗之力"],
  "694": [0, 0, 3, 9999, 0, "减血祝福"],
  "695": [0, 0, 3, 9999, 0, "减攻祝福"],
  "696": [0, 0, 3, 9999, 0, "减防祝福"],
  "697": [0, 0, 5, 9999, 0, "降级祝福"],
  "698": [0, 0, 10, 999, 0, "伙伴之力"],
  "699": [0, 0, 20, 999, 0, "英勇之力"],
  "700": [0, 0, 3, 30, 0, "纹章碎片"],
  "701": [0, 0, 20, 3, 0, "超级之力"],
};

export interface PikaZuoRec {
  /** 皮卡 (bit 0) and 小佐 (bit 1) beaten. */
  state?: number;
  /** The round's mode of 卡卡修 (0 none drawn). */
  kkx?: number;
  day?: string;
  /** 挑战 of 卡卡修 drawn today. */
  used?: number;
  /** The last 伤害挑战's damage, for 131018KKXC_5. */
  hurt?: number;
  /** The exchanges done once (超级纹章, 佐罗之力). */
  once?: number[];
  exDay?: string;
  /** Today's exchanges by id. */
  ex?: Record<string, number>;
}

export interface PikaZuoOwner extends PetOwner {
  xingbi?: number;
  score?: number;
  vip?: boolean;
  items?: Record<string, Record<string, number>>;
  pikazuo?: PikaZuoRec;
}

export interface PikaZuoDeps {
  load(ctx: XtContext): Promise<PikaZuoOwner>;
  save(o: PetOwner): Promise<void>;
  tables(): Promise<PetTables>;
  today(): string;
  teamOf?(name: string): { members: string[] } | undefined;
  rng?(): number;
}

const rec = (o: PikaZuoOwner) => (o.pikazuo ??= {});
const have = (o: PikaZuoOwner, id: number) => o.items?.["2"]?.[String(id)] ?? 0;
const send = (ctx: XtContext, msgs: Msg[]) => {
  for (const [c, b] of msgs) ctx.reply(b, c);
};

/** The 祝福 chosen (0 减血, 1 减攻, 2 减防, 3 降级) taken from the bag; undefined when there is none. */
function takeBlessing(o: PikaZuoOwner, i: number): { i: number; msgs: Msg[] } | undefined {
  const id = PIKAZUO.blessings[i];
  if (id === undefined || have(o, id) <= 0) return undefined;
  return { i, msgs: addItem(o, id, -1) };
}

/** A 祝福 on the foe (降级 comes as the level asked): 体力-500, 双攻-200, 双防-200. */
function bless(b: Battle, i: number | undefined): void {
  if (i === 0) b.wild.pet.hp = Math.max(1, b.wild.pet.hp - 500);
  if (i === 1 || i === 2) {
    b.wild.stats = b.wild.stats.slice();
    for (const k of i === 1 ? [1, 3] : [2, 4]) b.wild.stats[k] = Math.max(1, b.wild.stats[k] - 200);
  }
}

export function installPikaZuo(world: World, deps: PikaZuoDeps): void {
  const rng = () => (deps.rng ?? Math.random)();
  const K = PIKAZUO.kakaxiu;
  const usedToday = (r: PikaZuoRec) => (r.day === deps.today() ? (r.used ?? 0) : 0);
  const left = (o: PikaZuoOwner) => Math.max(0, (o.vip ? K.vipTries : K.tries) - usedToday(rec(o)));
  const draw = () => 1 + Math.floor(rng() * 4);

  // ------------------------------------------------------------ 皮卡与小佐
  world.xt(`${H}.131018PKXZC_1`, async (ctx) => {
    ctx.reply({ state: rec(await deps.load(ctx)).state ?? 0 }, "131018PKXZC_1");
  });
  world.xt(`${H}.131018PKXZC_2`, async (ctx) => {
    const o = await deps.load(ctx);
    const p = PIKAZUO.pets[Number(ctx.params.index) | 0];
    if (!p) return ctx.reply({ res: 0 }, "131018PKXZC_2");
    if ((o.xingbi ?? 0) < PIKAZUO.petPrice) return ctx.reply({ res: 101 }, "131018PKXZC_2");
    o.xingbi = (o.xingbi ?? 0) - PIKAZUO.petPrice;
    const msgs = eggNow(o, p.race);
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    send(ctx, msgs);
    ctx.reply({ res: 1, bn: [{ type: 102, id: p.race, num: 1 }] }, "131018PKXZC_2");
  });
  addHandlerFight(world, "131018PKXZC_f", async (ctx, owner, t) => {
    const i = Number(ctx.params.index) | 0;
    const p = PIKAZUO.pets[i];
    if (!p) return "这个挑战现在还不能进行哦！";
    if (((rec(owner as PikaZuoOwner).state ?? 0) >> i) & 1) return `你已经战胜过${p.name}了哦！`;
    return {
      race: p.race,
      level: PIKAZUO.petLevel,
      adjust: (b: Battle) => void (b.wild.pet.skills = p.skills.map((id) => skillOf(t, id))),
      onWin: (w: PetOwner) => {
        const r = rec(w as PikaZuoOwner);
        if (((r.state ?? 0) >> i) & 1) return [];
        r.state = (r.state ?? 0) | (1 << i);
        return eggNow(w as PikaZuoOwner, p.race);
      },
    };
  });

  // ------------------------------------------------------------ 卡卡修的超级试炼
  world.xt(`${H}.131018KKXC_1`, async (ctx) => {
    const o = await deps.load(ctx);
    ctx.reply({ lc: left(o), kkx: rec(o).kkx ?? 0 }, "131018KKXC_1");
  });
  world.xt(`${H}.131018KKXC_2`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if ((r.kkx ?? 0) > 0 || left(o) <= 0) return ctx.reply({ cr: 0 }, "131018KKXC_2");
    if (r.day !== deps.today()) {
      r.day = deps.today();
      r.used = 0;
    }
    r.used = (r.used ?? 0) + 1;
    r.kkx = draw();
    await deps.save(o);
    ctx.reply({ cr: 1, st: r.kkx }, "131018KKXC_2");
  });
  world.xt(`${H}.131018KKXC_3`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if ((r.kkx ?? 0) > 0) return ctx.reply({ buyR: 0 }, "131018KKXC_3");
    if ((o.xingbi ?? 0) < K.drawPrice) return ctx.reply({ buyR: 101 }, "131018KKXC_3");
    o.xingbi = (o.xingbi ?? 0) - K.drawPrice;
    r.kkx = draw();
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    ctx.reply({ buyR: 1, st: r.kkx }, "131018KKXC_3");
  });
  world.xt(`${H}.131018KKXC_4`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if ((r.kkx ?? 0) <= 1) return ctx.reply({ buyR: 0 }, "131018KKXC_4");
    if ((o.xingbi ?? 0) < K.cancelPrice) return ctx.reply({ buyR: 101 }, "131018KKXC_4");
    o.xingbi = (o.xingbi ?? 0) - K.cancelPrice;
    r.kkx = 1;
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    ctx.reply({ buyR: 1 }, "131018KKXC_4");
  });
  addHandlerFight(world, "131018KKXC_f", async (ctx, owner, t) => {
    const o = owner as PikaZuoOwner;
    const r = rec(o);
    const mode = K.modes[r.kkx ?? 0];
    if (!mode) return "先抽取本轮对战模式吧！";
    r.kkx = 0;
    r.hurt = 0;
    const bl = takeBlessing(o, Number(ctx.params.di));
    await deps.save(o);
    if (bl) send(ctx, bl.msgs);
    return {
      race: K.race,
      level: bl?.i === 3 ? 90 : K.level,
      hurt: { rounds: 999, hp: K.hp, keep: (w: PetOwner, dealt: number) => void (rec(w as PikaZuoOwner).hurt = dealt) },
      // "卡卡修在第八回合会力量大爆发": its levels raised as far as they go at the end of the 7th round.
      boss: { from: K.burstFrom, burst: { stats: ["atk", "def", "sdef", "spd", "crit"] as StatKey[], delta: 6 } },
      adjust: (b: Battle) => {
        b.wild.pet.skills = mode.skills.map((id) => skillOf(t, id));
        if (mode.stages) for (const k of mode.stages[0]) b.wild.stages[k] = mode.stages[1];
        bless(b, bl?.i);
      },
    };
  });
  world.xt(`${H}.131018KKXC_5`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const dg = Math.min(Math.max(0, Math.trunc(Number(ctx.params.dg) || 0)), r.hurt ?? 0);
    r.hurt = 0;
    const msgs: Msg[] = [];
    const bn: { type: number; id: number; num: number }[] = [];
    const give = (id: number, n: number, max: number) => {
      const k = Math.min(n, max - have(o, id));
      if (k <= 0) return;
      msgs.push(...addItem(o, id, k));
      bn.push({ type: 2, id, num: k });
    };
    if (dg > 0) give(K.pieces.id, Math.min(K.pieces.most, Math.ceil(dg / K.pieces.per)), K.pieces.max);
    if (dg >= K.power.at) give(K.power.id, 1, K.power.max);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ bn }, "131018KKXC_5");
  });

  // ------------------------------------------------------------ 佐罗门伙伴的试炼
  const Z = PIKAZUO.zuoluo;
  const wish = (buff: unknown) => {
    const n = Number(buff) | 0;
    return PIKAZUO.blessings.findIndex((_, i) => (n >> i) & 1);
  };
  // A team's (its panel sends it only for a team of two or more; 单人挑战 refuses one in a team): 佐罗门 against the
  // team, a 伙伴之力 each for its win.
  addTeamFight(world, "handler:131018ZLMC_f", (ctx): TeamSpec | null => {
    if ((deps.teamOf?.(ctx.player.name)?.members.length ?? 0) < 2) return null;
    return {
      foes: [{ race: Z.race, level: Z.level }],
      asked: Z.race,
      onWin: (w) => addItem(w as PikaZuoOwner, Z.partner, 1),
    };
  });
  // Alone: 佐罗门, 金翼佐罗门 at half its 体力; its win, a 英勇之力.
  addHandlerFight(world, "131018ZLMC_f", async (ctx, owner, t) => {
    const o = owner as PikaZuoOwner;
    const bl = takeBlessing(o, wish(ctx.params.buff));
    if (bl) {
      await deps.save(o);
      send(ctx, bl.msgs);
    }
    const g = Z.golden;
    return {
      race: Z.race,
      level: bl?.i === 3 ? 90 : Z.level,
      boss: {
        transform: { below: g.below, skills: g.skills, nick: g.name, words: `佐罗门变身${g.name}，爆发更强攻击！`, up: { stats: ["atk", "satk"] as StatKey[], delta: 2 } },
      },
      adjust: (b: Battle) => {
        b.wild.pet.skills = Z.skills.map((id) => skillOf(t, id));
        bless(b, bl?.i);
      },
      onWin: (w: PetOwner) => addItem(w as PikaZuoOwner, Z.brave, 1),
    };
  });

  // ------------------------------------------------------------ 兑换
  const before = world.handlers?.get("SynthesizeExtension.57_8");
  world.xt("SynthesizeExtension.57_8", async (ctx, cmd) => {
    const id = Number(ctx.params.id) | 0;
    const x = PIKAZUO_EXCHANGES[id];
    if (!x) return before ? before(ctx, cmd) : ctx.reply({ res: 0, id }, "57_8");
    const o = await deps.load(ctx);
    const r = rec(o);
    if (r.exDay !== deps.today()) {
      r.exDay = deps.today();
      r.ex = {};
    }
    const [type, gid, n] = x.give;
    if (x.once && ((r.once ?? []).includes(id) || (type === 2 && have(o, gid) > 0))) return ctx.reply({ res: 307, id }, "57_8");
    if (x.daily && (r.ex?.[String(id)] ?? 0) >= x.daily) return ctx.reply({ res: 307, id }, "57_8");
    if (!x.need.every(([item, k]) => have(o, item) >= k)) return ctx.reply({ res: 0, id }, "57_8");
    const msgs: Msg[] = [];
    for (const [item, k] of x.need) msgs.push(...addItem(o, item, -k));
    if (type === 2) msgs.push(...addItem(o, gid, n));
    else if (type === 100) {
      o.score = (o.score ?? 0) + n;
      msgs.push(["onScoreUpdated", { score: o.score }]);
    } else {
      const pet: PetRecord | undefined = o.pets?.[0];
      if (pet && pet.level < 100) msgs.push(...gainExp(await deps.tables(), pet, n).msgs);
    }
    if (x.once) (r.once ??= []).push(id);
    if (x.daily) (r.ex ??= {})[String(id)] = (r.ex?.[String(id)] ?? 0) + 1;
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 1, id }, "57_8");
  });
}
