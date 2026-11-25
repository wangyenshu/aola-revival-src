// 亚希国 (June to September 2013) for the 2013 server: 剑圣太白, 圣剑守护者 of 亚希国 and 人鱼国 (the
// 守护者 calendar's card, dailyactivitybossres/boss1614), from its panel (activityres/mutiweek/taibai/
// taibaitab: 寻找圣剑守护者, the comics of findtaibai; 挑战圣剑守护者, activity130620/taibai; 专属神装
// 最强太白, activity130627/taibaifight). HolidayExtension:
//
//   130621TaiBai_panel {}       -> {w, u, f, gained, l}   w 1 太白 beaten; u 1 the challenge open (20
//        圣剑之力 brought: "集齐20个圣剑之力，可开启圣剑守护者—太白挑战！"); f true the first time it is
//        open (its film); gained / l the 专属神装's (always false / 0 here: the tabs open on the
//        challenge)
//   54_22 {type: 99, handler: "130621TaiBai_jian"}   太白之剑 (1617): a 伤害挑战 (the later hurtFight),
//        its damage the end's hurt
//   130621TaiBai_end {damage}   -> {t}    the 圣剑之力 (item 808) the damage brings: 500 1, 1500 2, 5000
//        3, 10000 4, 20000 5 (the panel's table)
//   54_22 {type: 99, handler: "130621TaiBai_bai"}    剑圣太白, once the challenge is open: the first win
//        gives 太白亚比蛋 (1614, "首次战胜太白，可获得太白亚比蛋！") and puts 1614 in 54_19's list (the
//        panel's 已战胜)
//   130621TaiBai_buy {}         -> {r: -1}   and 54_22 handler "130621TaiBai_equip" refused: the
//        专属神装 (剑圣之盾, 之符, 之靴, 之剑) are 战术卡 of a fourth place and of 太白 alone, which the
//        January 2013 cards do not have
//
// 人鱼国亲卫队 (activityres/activity130613/mermaidguard: mainpanel, game), HolidayExtension:
//
//   20130614_HF1 {}       -> {power, scl, done}   体力 (10 at most, one back a minute: "每在线1分钟回复1点
//        体力"), the attacks held off, done after the seventh
//   20130614_HF2 {}       -> {res}    a game begins: 5 体力 ("每次抵挡需要消耗5点体力值")
//   20130614_HF3 {suc}    -> {bn}     its end; held off: the next rank. 1 亲卫小兵, 3 亲卫队长 (1888 晶币),
//        5 A级军官 (3000 经验 for the first 亚比), 7 S级军官 and 居里公主 (1613, "和居里公主并肩作战")
//   20130614_HF4 {num}    -> {res, realuse}   体力 for 星币, one each, up to 10
//
// 贝克多芬 (activityres/activity130627/beethoven: mainpanel, game; 国王的房间's 命运钢琴), HolidayExtension:
//
//   Beethoven_1 {}        -> {done, flag, left}   贝克多芬 got; the 魔琴's six parts 净化ed, bit by bit;
//        games left today (10 a day: "今天剩余次数：10/10")
//   Beethoven_5 {}        -> {suc}    a game begins (one of the day's)
//   Beethoven_2 {id}      -> {suc}    its level id cleared: 2 净化晶石 (item 812) for the first, 1 for the
//        others (the game's levelGainTicketArr)
//   Beethoven_4 {id}      -> {suc, u, got, bn}    净化 part id for 2, 10, 20, 15, 6, 8 晶石 (needTicketArr);
//        the sixth brings 贝克多芬 (1623: "成功净化魔琴的各个部件，就可以获得亚希国王——贝克多芬！")
//   Beethoven_3 {num}     -> {res}    净化晶石 for 星币, one each ("花费1星币可以购买1个净化晶石")
//
// 音弗欢乐颂 (activityres/activity130613/odetojoy: otjpanel, otjgame; 人鱼国's 欢乐颂 tile), HolidayExtension:
//
//   130614note_panel {}            -> {g, m, n1, n2, n3, n4}   g 音弗 caught today ("你已经获得音弗啦，明天再
//        来吧！"); m the 乐谱's ten places filled, bit by bit; n1–n4 the four 音符 kept
//   130614note_start {}            -> {suc}    the game (收集音符: 60 seconds, bubbles round the 音符)
//   130614note_game {result}       -> {}       its end, "a_b_c_d_": the 音符 of each kind it caught
//   130614note_fill {index}        -> {suc, fur}   a 音符 into its place of the 乐谱 (OTJConfig.MUSICBOOK:
//        the kinds 0 2 3 0 2 2 3 0 1 1); fur, the furniture 581 the full 乐谱 gave, is not in the 2013
//        tables: false
//   130614note_buy {index, num}    -> {res}    音符 for 星币, 2 each (1, or 101 星币 short)
//   54_22 {type: 99, handler: "130614note"}   the full 乐谱's 音弗 (1610), to be caught
//   130614note_catch {} / _cancel {}           caught (the 乐谱 begins again, 音弗 not again today) /
//        the catch given up (the 乐谱 stays full)
//
// The 2013 server is lost. RECONSTRUCTED: 剑圣太白's level (Lv100, the panel asks for a Lv100 亚比),
// 太白之剑's (Lv100) and its 伤害挑战 (10 rounds against 30000 体力), that the 20 圣剑之力 are spent
// when the challenge opens, and that 太白之剑's damage is the server's count of the last 伤害挑战
// (the panel's number at most); 人鱼国亲卫队's ranks for good (not a day's), 1888 晶币 and 3000 经验 as
// the panel's 1888 and 3000 (公主泡泡浴缸 and 守护法杖, not in the 2013 tables, are not given), 居里公主
// at Lv40 (the level 居里丽丽 becomes her), and 体力 back by the minute whether online or not; that a
// part's 净化 brings nothing more than its step to 贝克多芬 (what the panel shows beside the parts,
// 学习力果实 and others, is lost), 贝克多芬 at Lv40, and a level counted once a game; 欢乐颂's 音符 kept
// for good, at most 12 of a kind a game (a round of the game brings 3 of each) and a game's end
// counted 50 seconds at least after the one before (the end panel's 再来一次 starts another without
// asking), the games not limited, 音弗 at Lv20, and that the 乐谱 begins again when 音弗 is caught.

import { addHandlerFight, gainExp, type Msg } from "./battle.ts";
import type { PetOwner, PetTables } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";
export const SWORD_POWER = 808;
export const UNLOCK = 20;
export const TAIBAI = { egg: 1614, race: 1616, level: 100 };
export const SWORD = { race: 1617, level: 100, rounds: 10, hp: 30000 };
/** The damage a 伤害挑战 needs for each 圣剑之力 more (500 -> 1 … 20000 -> 5). */
export const POWER_STEPS = [500, 1500, 5000, 10000, 20000];
export const YAXI_ITEM_ROWS: Record<string, [number, number, number, number, number, string]> = {
  "808": [0, 0, 0, 9999, 0, "圣剑之力"],
  "812": [0, 0, 0, 9999, 0, "净化晶石"],
};
export const BEETHOVEN = {
  crystal: 812,
  daily: 10,
  gain: [2, 1, 1, 1, 1],
  need: [2, 10, 20, 15, 6, 8],
  pet: { race: 1623, level: 40 },
};
export interface BeethovenRec {
  flag?: number;
  got?: boolean;
  day?: string;
  played?: number;
  /** The game going on: the levels counted in it. */
  levels?: number;
}

export interface TaibaiRec {
  won?: boolean;
  open?: boolean;
  /** The challenge's film not yet shown. */
  first?: boolean;
  /** The damage of the last 伤害挑战 not yet counted. */
  hurt?: number;
}
export const MERMAID = {
  max: 10,
  cost: 5,
  /** Ranks at 1, 3, 5 and 7 attacks held off. */
  ranks: [1, 3, 5, 7],
  coins: 1888,
  exp: 3000,
  pet: { race: 1613, level: 40 },
  minuteMs: 60_000,
};
export interface MermaidRec {
  power?: number;
  /** When power was last counted (ms). */
  at?: number;
  held?: number;
  playing?: boolean;
}
export const ODE = {
  /** The 乐谱's places: the kind of 音符 each takes (OTJConfig.MUSICBOOK). */
  book: [0, 2, 3, 0, 2, 2, 3, 0, 1, 1],
  price: 2,
  perGame: 12,
  gameMs: 50_000,
  pet: { race: 1610, level: 20 },
};
export interface OdeRec {
  m?: number;
  notes?: number[];
  /** The day 音弗 was last caught. */
  caught?: string;
  /** When the last game started or ended (ms). */
  at?: number;
  /** A catch of 音弗 going on. */
  fight?: boolean;
}
export interface YaxiOwner extends PetOwner {
  items?: Record<string, Record<string, number>>;
  bossMarks?: number[];
  score?: number;
  xingbi?: number;
  yaxi?: { taibai?: TaibaiRec; mermaid?: MermaidRec; beethoven?: BeethovenRec; ode?: OdeRec };
}
export interface YaxiDeps {
  load(ctx: XtContext): Promise<YaxiOwner>;
  save(o: YaxiOwner): Promise<void>;
  tables?(): Promise<PetTables>;
  now?(): number;
  givePet?(o: YaxiOwner, race: number, level: number): Promise<Msg[]>;
  today?(): string;
}

const bag = (o: YaxiOwner) => ((o.items ??= {})["2"] ??= {});
function addItem(o: YaxiOwner, id: number, n: number): Msg {
  const b = bag(o);
  b[String(id)] = Math.max(0, (b[String(id)] ?? 0) + n);
  if (!b[String(id)]) delete b[String(id)];
  return ["onAmountUpdated", { amount: `2_${id}_0_${n}` }];
}
export const powerFor = (damage: number) => POWER_STEPS.filter((d) => damage >= d).length;

export function installYaxi(world: World, deps: YaxiDeps): void {
  const tb = (o: YaxiOwner): TaibaiRec => ((o.yaxi ??= {}).taibai ??= {});
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [c, b] of msgs) ctx.reply(b, c);
  };

  world.xt(`${H}.130621TaiBai_panel`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = tb(o);
    const msgs: Msg[] = [];
    if (!r.open && (bag(o)[String(SWORD_POWER)] ?? 0) >= UNLOCK) {
      msgs.push(addItem(o, SWORD_POWER, -UNLOCK));
      r.open = true;
      r.first = true;
    }
    const f = !!r.first;
    if (r.first) r.first = false;
    if (msgs.length || f) await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ w: r.won ? 1 : 0, u: r.open ? 1 : 0, f, gained: false, l: 0 }, "130621TaiBai_panel");
  });
  world.xt(`${H}.130621TaiBai_end`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = tb(o);
    const damage = Math.min(Math.max(0, Math.trunc(Number(ctx.params.damage) || 0)), r.hurt ?? 0);
    r.hurt = 0;
    const t = powerFor(damage);
    const msgs = t > 0 ? [addItem(o, SWORD_POWER, t)] : [];
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ t }, "130621TaiBai_end");
  });
  world.xt(`${H}.130621TaiBai_buy`, async (ctx) => {
    ctx.reply({ r: -1 }, "130621TaiBai_buy");
  });

  addHandlerFight(world, "130621TaiBai_jian", () => ({
    race: SWORD.race,
    level: SWORD.level,
    hurt: { rounds: SWORD.rounds, hp: SWORD.hp, keep: (w, dealt) => void (tb(w as YaxiOwner).hurt = dealt) },
  }));
  addHandlerFight(world, "130621TaiBai_bai", (_ctx, owner) => {
    const o = owner as YaxiOwner;
    if (!tb(o).open) return "需要20个圣剑之力可开启挑战！先挑战太白之剑，获得圣剑之力！";
    return {
      race: TAIBAI.race,
      level: TAIBAI.level,
      onWin: (w) => {
        const k = w as YaxiOwner;
        const r = tb(k);
        if (r.won) return [];
        r.won = true;
        if (!(k.bossMarks ??= []).includes(TAIBAI.egg)) k.bossMarks.push(TAIBAI.egg);
        return eggNow(k, TAIBAI.egg);
      },
    };
  });
  addHandlerFight(world, "130621TaiBai_equip", () => "剑圣太白的专属神装还在修复中哦！");

  // ------------------------------------------------------------ 人鱼国亲卫队
  const now = () => deps.now?.() ?? Date.now();
  const mermaid = (o: YaxiOwner): MermaidRec => {
    const m = ((o.yaxi ??= {}).mermaid ??= {});
    const t = now();
    if (m.power === undefined || m.at === undefined) {
      m.power = MERMAID.max;
      m.at = t;
    } else if (m.power >= MERMAID.max) m.at = t;
    else {
      const back = Math.floor((t - m.at) / MERMAID.minuteMs);
      if (back > 0) {
        m.power = Math.min(MERMAID.max, m.power + back);
        m.at += back * MERMAID.minuteMs;
      }
    }
    return m;
  };
  world.xt(`${H}.20130614_HF1`, async (ctx) => {
    const o = await deps.load(ctx);
    const m = mermaid(o);
    const held = m.held ?? 0;
    ctx.reply({ power: m.power, scl: held, done: held >= MERMAID.ranks[MERMAID.ranks.length - 1] }, "20130614_HF1");
  });
  world.xt(`${H}.20130614_HF2`, async (ctx) => {
    const o = await deps.load(ctx);
    const m = mermaid(o);
    const done = (m.held ?? 0) >= MERMAID.ranks[MERMAID.ranks.length - 1];
    if (done || (m.power ?? 0) < MERMAID.cost) return ctx.reply({ res: false }, "20130614_HF2");
    m.power! -= MERMAID.cost;
    m.playing = true;
    await deps.save(o);
    ctx.reply({ res: true }, "20130614_HF2");
  });
  world.xt(`${H}.20130614_HF3`, async (ctx) => {
    const o = await deps.load(ctx);
    const m = mermaid(o);
    const bn: { type: number; id: number; num: number }[] = [];
    const msgs: Msg[] = [];
    if (m.playing && ctx.params.suc === true) {
      const held = (m.held = (m.held ?? 0) + 1);
      if (held === MERMAID.ranks[1]) {
        o.score = (o.score ?? 0) + MERMAID.coins;
        msgs.push(["onScoreUpdated", { score: o.score }]);
        bn.push({ type: 100, id: -1, num: MERMAID.coins });
      } else if (held === MERMAID.ranks[2]) {
        const pet = o.pets?.[0];
        if (pet && deps.tables) {
          msgs.push(...gainExp(await deps.tables(), pet, MERMAID.exp).msgs);
          bn.push({ type: 101, id: -1, num: MERMAID.exp });
        }
      } else if (held === MERMAID.ranks[3] && deps.givePet) {
        msgs.push(...(await deps.givePet(o, MERMAID.pet.race, MERMAID.pet.level)));
        bn.push({ type: 102, id: MERMAID.pet.race, num: 1 });
      }
    }
    m.playing = false;
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ bn }, "20130614_HF3");
  });
  world.xt(`${H}.20130614_HF4`, async (ctx) => {
    const o = await deps.load(ctx);
    const m = mermaid(o);
    const want = Math.max(0, Math.trunc(Number(ctx.params.num) || 0));
    const realuse = Math.min(want, MERMAID.max - (m.power ?? 0), o.xingbi ?? 0);
    if (realuse <= 0) return ctx.reply({ res: 0, realuse: 0 }, "20130614_HF4");
    o.xingbi = (o.xingbi ?? 0) - realuse;
    m.power = (m.power ?? 0) + realuse;
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    ctx.reply({ res: 1, realuse }, "20130614_HF4");
  });

  // ------------------------------------------------------------ 贝克多芬
  const today = () => deps.today?.() ?? new Date(now() + 8 * 3600_000).toISOString().slice(0, 10);
  const bee = (o: YaxiOwner): BeethovenRec => {
    const r = ((o.yaxi ??= {}).beethoven ??= {});
    if (r.day !== today()) {
      r.day = today();
      r.played = 0;
    }
    return r;
  };
  const all = (1 << BEETHOVEN.need.length) - 1;
  world.xt(`${H}.Beethoven_1`, async (ctx) => {
    const r = bee(await deps.load(ctx));
    ctx.reply({ done: !!r.got, flag: r.flag ?? 0, left: Math.max(0, BEETHOVEN.daily - (r.played ?? 0)) }, "Beethoven_1");
  });
  world.xt(`${H}.Beethoven_5`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = bee(o);
    if (r.got || (r.played ?? 0) >= BEETHOVEN.daily) return ctx.reply({ suc: false }, "Beethoven_5");
    r.played = (r.played ?? 0) + 1;
    r.levels = 0;
    await deps.save(o);
    ctx.reply({ suc: true }, "Beethoven_5");
  });
  world.xt(`${H}.Beethoven_2`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = bee(o);
    const id = Number(ctx.params.id);
    // The levels of the game going on, in order, each once.
    if (r.levels === undefined || id !== r.levels || id < 0 || id >= BEETHOVEN.gain.length) return ctx.reply({ suc: false }, "Beethoven_2");
    r.levels = id + 1;
    const msgs = [addItem(o, BEETHOVEN.crystal, BEETHOVEN.gain[id])];
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ suc: true }, "Beethoven_2");
  });
  world.xt(`${H}.Beethoven_4`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = bee(o);
    const id = Number(ctx.params.id);
    const need = BEETHOVEN.need[id];
    if (need === undefined || r.got || ((r.flag ?? 0) >> id) & 1 || (bag(o)[String(BEETHOVEN.crystal)] ?? 0) < need) {
      return ctx.reply({ suc: false }, "Beethoven_4");
    }
    const msgs = [addItem(o, BEETHOVEN.crystal, -need)];
    r.flag = (r.flag ?? 0) | (1 << id);
    const bn: { type: number; id: number; num: number }[] = [];
    let got = false;
    if (r.flag === all && deps.givePet) {
      msgs.push(...(await deps.givePet(o, BEETHOVEN.pet.race, BEETHOVEN.pet.level)));
      bn.push({ type: 102, id: BEETHOVEN.pet.race, num: 1 });
      r.got = got = true;
    }
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ suc: true, u: 0, got, bn }, "Beethoven_4");
  });
  world.xt(`${H}.Beethoven_3`, async (ctx) => {
    const o = await deps.load(ctx);
    const num = Math.max(0, Math.min(999, Math.trunc(Number(ctx.params.num) || 0)));
    if (num <= 0 || (o.xingbi ?? 0) < num) return ctx.reply({ res: 0 }, "Beethoven_3");
    o.xingbi = (o.xingbi ?? 0) - num;
    const msgs = [addItem(o, BEETHOVEN.crystal, num)];
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    ctx.reply({ res: 1 }, "Beethoven_3");
  });

  // ------------------------------------------------------------ 音弗欢乐颂
  const ode = (o: YaxiOwner): OdeRec => {
    const r = ((o.yaxi ??= {}).ode ??= {});
    r.notes ??= [0, 0, 0, 0];
    return r;
  };
  const full = (1 << ODE.book.length) - 1;
  world.xt(`${H}.130614note_panel`, async (ctx) => {
    const r = ode(await deps.load(ctx));
    const [n1, n2, n3, n4] = r.notes!;
    ctx.reply({ g: r.caught === today(), m: r.m ?? 0, n1, n2, n3, n4 }, "130614note_panel");
  });
  world.xt(`${H}.130614note_start`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = ode(o);
    if (r.caught === today()) return ctx.reply({ suc: false }, "130614note_start");
    r.at = now();
    await deps.save(o);
    ctx.reply({ suc: true }, "130614note_start");
  });
  world.xt(`${H}.130614note_game`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = ode(o);
    if (r.at !== undefined && now() - r.at >= ODE.gameMs && r.caught !== today()) {
      const got = String(ctx.params.result ?? "").split("_").slice(0, 4).map((x) => Math.max(0, Math.min(ODE.perGame, Math.trunc(Number(x) || 0))));
      got.forEach((n, i) => (r.notes![i] += n));
      r.at = now();
      await deps.save(o);
    }
    ctx.reply({}, "130614note_game");
  });
  world.xt(`${H}.130614note_fill`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = ode(o);
    const index = Number(ctx.params.index);
    const kind = ODE.book[index];
    if (kind === undefined || r.caught === today() || ((r.m ?? 0) >> index) & 1 || r.notes![kind] <= 0) {
      return ctx.reply({ suc: false }, "130614note_fill");
    }
    r.notes![kind]--;
    r.m = (r.m ?? 0) | (1 << index);
    await deps.save(o);
    ctx.reply({ suc: true, fur: false }, "130614note_fill");
  });
  world.xt(`${H}.130614note_buy`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = ode(o);
    const index = Number(ctx.params.index);
    const num = Math.max(0, Math.min(999, Math.trunc(Number(ctx.params.num) || 0)));
    if (!(index >= 0 && index < 4) || num <= 0) return ctx.reply({ res: 0 }, "130614note_buy");
    if ((o.xingbi ?? 0) < num * ODE.price) return ctx.reply({ res: 101 }, "130614note_buy");
    o.xingbi = (o.xingbi ?? 0) - num * ODE.price;
    r.notes![index] += num;
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    ctx.reply({ res: 1 }, "130614note_buy");
  });
  addHandlerFight(world, "130614note", async (_ctx, owner) => {
    const o = owner as YaxiOwner;
    const r = ode(o);
    if (r.caught === today()) return "你已经获得音弗啦，明天再来吧！";
    if ((r.m ?? 0) !== full) return "填满欢乐颂的乐谱，才能捕捉音弗哦！";
    r.fight = true;
    await deps.save(o);
    return { race: ODE.pet.race, level: ODE.pet.level, adjust: (b) => void (b.canCatch = true) };
  });
  world.xt(`${H}.130614note_catch`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = ode(o);
    // The battle's catch put 音弗 in the bag (or the 仓库) today.
    const caught = [...(o.pets ?? []), ...(o.storage ?? [])].some((p) => p.race === ODE.pet.race && p.got === today());
    if (r.fight && caught) {
      r.caught = today();
      r.m = 0;
    }
    r.fight = false;
    await deps.save(o);
    ctx.reply({}, "130614note_catch");
  });
  world.xt(`${H}.130614note_cancel`, async (ctx) => {
    const o = await deps.load(ctx);
    ode(o).fight = false;
    await deps.save(o);
    ctx.reply({}, "130614note_cancel");
  });
}
