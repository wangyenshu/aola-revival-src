// 时空要塞's activities of April 2014 for the 2013 server, on their panels (the rooms' tiles) and
// HolidayExtension:
//
// 裂空菲洛 (activityres/activity140410/liekongfeinuo; 时空战舰's btnLKFN): 重振之试炼 (菲洛 with 伊乐 beside
// the player, or a 菲洛免战必过牌, or 48 星币), 突破之试炼 (裂空菲洛 with 克丽丝汀 beside him, or 88 星币),
// then 裂空菲洛 itself, five tries a day ("每4回合会转换空间，额外为自己提升属性"), or 198 星币; won, 菲洛's egg:
//   skysplitfl0411-0 {} -> {fl}   the 试炼 passed (3: 裂空菲洛 beaten)
//   skysplitfl0411-1 {} -> {cr}   重振 passed with the 免战牌 (1206) (5: none)
//   skysplitfl0411-2 {} -> {br}   the 试炼 of now passed for 星币 (101 too few)
//   skysplitfl0411-3 {} -> {lt}   the day's tries at 裂空菲洛
//   startFight(99, {handler: "hld.skysplitfl"})   the 试炼 of now (the first two a team's battle)
// 菲洛的迷阵 (activity140403/mazypass, 时空舰桥's btnMazy): mazy.ts's 迷阵, StrongerFeiluo140404_*, for 菲洛好感
// (1207): 菲洛免战必过牌 90 (once), 体力 and 攻击学习力果×2 20 (lost), 晶币×1000 and 经验×1000 10 (10 a day).
// 乐酷乐酷 (activity140403/machinecorplekuleku, btnLekuLeku): 方块能量 (1205) from its game (gamellk) or
// 2 星币 each rebuild 乐酷乐酷's six parts (20, 15, 10, 10, 12, 12), then 乐酷乐酷 joins:
//   140404Cool_panel {} -> {t, body}   the day's games, the parts rebuilt (bits)
//   140404Cool_start {} -> {suc}       a game begun
//   140404Cool_end {n}  -> {suc, bn}   its 方块能量
//   140404Cool_buy {n}  -> {r, bn}     n 方块能量 for 2 星币 each
//   140404Cool_combine {body} -> {suc, bn}   a part rebuilt (0–5), or 乐酷乐酷 (6: its egg)
// 暗影匣 (activity140424/shadowbox, btnShadowBox): its game of 组件, 10 暗影流沙 at most a game, five a day;
// 100 fill the 流光沙漏 for 小暗夜's egg; or 1 星币 each:
//   140425DarkSpirit_panel {} -> {lt, p}   the day's games, the 流沙 in the 沙漏
//   140425DarkSpirit_submit {num} -> {bn}  a game's 流沙 (0: left without)
//   140425DarkSpirit_buy {num} -> {res, num, bn}
//
// 帝夜奇纳 (activity140424/diyeqina, 光影时盘's btnDYQN): 奇纳 in 暗影魔将's 幻境, three of them in turn,
// five tries a day: 荣耀 (暗黑角龙, 奇纳 beside the player; or 48 星币), 夺魂 (暗影魔将 and 黑化奇纳, 裂空菲洛
// beside the player: a loss brings 10 光明能量, a win or 100 of them pass; the 能量 left 1 星币 each), 心魔
// (帝夜奇纳, its 时间力量 every six rounds; or 198 星币); passed, 奇纳's egg:
//   KingNight140425_p {}    -> {p, l, n}   the 幻境 now (3: passed), the day's tries, the 光明能量
//   KingNight140425_bp {i}  -> {r}   the 幻境 i passed for 星币 (101 too few)
//   startFight(99, {handler: "KingNight140425"})
//
// The 2014 server is lost. RECONSTRUCTED: the levels (菲洛 Lv70, 裂空菲洛 Lv80 then Lv100, 伊乐 and 克丽丝汀
// Lv80), the day's counts (5), 帝夜奇纳's 幻境 (暗黑角龙 Lv80 with 奇纳 Lv80, 暗影魔将 Lv90 and 奇纳 Lv80
// with 裂空菲洛 Lv80, 帝夜奇纳 Lv100; its 时间力量 as 害怕 or 混乱), 转换空间 as 攻击, 特攻 and 速度 a level
// each time, that the 突破 is won by
// beating 裂空菲洛 (its 克丽丝汀 healed by the damage is not kept), which of 乐酷乐酷's parts gives which of
// its art's 经验 and 晶币, a game's 流沙 kept as the client counts them. Lost: the two items of 乐酷乐酷's
// parts of 20 and 15 (经验 in their place).

import { addHandlerFight, addTeamFight, gainExp, type Msg } from "./battle.ts";
import { installMazy, type MazyRec } from "./mazy.ts";
import type { PetOwner, PetTables } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";
import type { TeamSpec } from "./teambattle.ts";

const H = "HolidayExtension";

export const MACROSS = {
  fl: {
    pass: 1206,
    prices: [48, 88, 198],
    daily: 5,
    egg: 2026,
    stages: [
      { race: 2026, level: 70, partner: { name: "伊乐", race: 1884, level: 80 } },
      { race: 2027, level: 80, partner: { name: "克丽丝汀", race: 2031, level: 80 } },
      { race: 2027, level: 100 },
    ],
  },
  maze: {
    item: 1207,
    prizes: [{ cost: 90, once: true, item: 1206 }, { cost: 20 }, { cost: 20 }, { cost: 10, daily: 10, coins: 1000 }, { cost: 10, daily: 10, exp: 1000 }],
  },
  cool: {
    cube: 1205,
    price: 2,
    daily: 5,
    parts: [20, 15, 10, 10, 12, 12],
    /** Each part's 奖励 (its art: 1000 and 1500 经验, 300 and 500 晶币; the 20's and the 15's items are lost: 经验). */
    rewards: [{ exp: 2000 }, { exp: 1500 }, { exp: 1000 }, { coins: 300 }, { coins: 500 }, { exp: 1500 }] as { exp?: number; coins?: number }[],
    egg: 2017,
  },
  dark: { daily: 5, perGame: 10, full: 100, price: 1, egg: 2040 },
  qina: {
    daily: 5,
    egg: 2016,
    prices: [48, 0, 198],
    power: { lose: 10, full: 100 },
    foes: [
      { race: 530, level: 80, partner: { name: "奇纳", race: 2016, level: 80 } },
      { race: 2035, level: 90, with: { race: 2016, level: 80 }, partner: { name: "裂空菲洛", race: 2027, level: 80 } },
      { race: 2039, level: 100 },
    ],
  },
};

/** 菲洛免战必过牌, 菲洛好感 and 方块能量 (the January 2013 tables lack them; the client's rows: LaterItems). */
export const MACROSS_ITEM_ROWS: Record<string, [number, number, number, number, number, string]> = {
  "1205": [0, 0, 0, 9999, 0, "方块能量"],
  "1206": [0, 0, 0, 1, 0, "菲洛免战必过牌"],
  "1207": [0, 0, 0, 9999, 0, "菲洛好感"],
};

export interface MacrossRec {
  fl?: { day?: string; state?: number; used?: number };
  maze?: MazyRec;
  cool?: { day?: string; games?: number; body?: number; open?: boolean };
  dark?: { day?: string; games?: number; sands?: number; open?: boolean; egg?: boolean };
  qina?: { day?: string; used?: number; p?: number; n?: number };
}
export interface MacrossOwner extends PetOwner {
  items?: Record<string, Record<string, number>>;
  xingbi?: number;
  score?: number;
  macross?: MacrossRec;
}
export interface MacrossDeps {
  load(ctx: XtContext): Promise<MacrossOwner>;
  save(o: PetOwner): Promise<void>;
  today(): string;
  now(): number;
  tables(): Promise<PetTables>;
}

type Bonus = { type: number; id: number; num: number };
const bag = (o: MacrossOwner) => ((o.items ??= {})["2"] ??= {});
function addItem(o: MacrossOwner, id: number, n: number): Msg {
  const b = bag(o);
  b[String(id)] = Math.max(0, Math.min(9999, (b[String(id)] ?? 0) + n));
  if (!b[String(id)]) delete b[String(id)];
  return ["onAmountUpdated", { amount: `2_${id}_0_${n}` }];
}
const int = (v: unknown) => Math.trunc(Number(v) || 0);

export function installMacross(world: World, deps: MacrossDeps): void {
  const rec = (o: MacrossOwner) => (o.macross ??= {});
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [c, b] of msgs) ctx.reply(b, c);
  };
  const pay = (ctx: XtContext, o: MacrossOwner, n: number) => {
    if ((o.xingbi ?? 0) < n) return false;
    o.xingbi = (o.xingbi ?? 0) - n;
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    return true;
  };
  const coins = (o: MacrossOwner, n: number, msgs: Msg[], bn: Bonus[]) => {
    o.score = (o.score ?? 0) + n;
    msgs.push(["onScoreUpdated", { score: o.score }]);
    bn.push({ type: 100, id: -1, num: n });
  };
  const exp = async (o: MacrossOwner, n: number, msgs: Msg[], bn: Bonus[]) => {
    const pet = o.pets?.[0];
    bn.push({ type: 101, id: -1, num: n });
    if (!pet || pet.level >= 100) return;
    msgs.push(...gainExp(await deps.tables(), pet, n).msgs);
  };
  const egg = (o: MacrossOwner, id: number, msgs: Msg[], bn: Bonus[]) => {
    msgs.push(...eggNow(o, id));
    bn.push({ type: 5, id, num: 1 });
  };

  // ------------------------------------------------------------ 裂空菲洛
  const F = MACROSS.fl;
  const fl = (o: MacrossOwner) => {
    const f = (rec(o).fl ??= {});
    if (f.day !== deps.today()) {
      f.day = deps.today();
      f.used = 0;
    }
    f.state ??= 0;
    return f;
  };
  /** The 试炼 of now passed; the third brings the egg. */
  const pass = (o: MacrossOwner): Msg[] => {
    const f = fl(o);
    if ((f.state ?? 0) >= 3) return [];
    f.state = (f.state ?? 0) + 1;
    return f.state === 3 ? eggNow(o, F.egg) : [];
  };
  world.xt(`${H}.skysplitfl0411-0`, async (ctx) => {
    ctx.reply({ fl: fl(await deps.load(ctx)).state }, "skysplitfl0411-0");
  });
  world.xt(`${H}.skysplitfl0411-1`, async (ctx) => {
    const o = await deps.load(ctx);
    const f = fl(o);
    if ((f.state ?? 0) !== 0 || (bag(o)[String(F.pass)] ?? 0) < 1) return ctx.reply({ cr: 5 }, "skysplitfl0411-1");
    const msgs = [addItem(o, F.pass, -1), ...pass(o)];
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ cr: 1 }, "skysplitfl0411-1");
  });
  world.xt(`${H}.skysplitfl0411-2`, async (ctx) => {
    const o = await deps.load(ctx);
    const f = fl(o);
    const price = F.prices[f.state ?? 0];
    if (price === undefined) return ctx.reply({ br: 0 }, "skysplitfl0411-2");
    if (!pay(ctx, o, price)) return ctx.reply({ br: 101 }, "skysplitfl0411-2");
    const msgs = pass(o);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ br: 1 }, "skysplitfl0411-2");
  });
  world.xt(`${H}.skysplitfl0411-3`, async (ctx) => {
    const f = fl(await deps.load(ctx));
    ctx.reply({ lt: Math.max(0, F.daily - (f.used ?? 0)) }, "skysplitfl0411-3");
  });
  // The first two 试炼: a team's battle with the 试炼's helper beside the player.
  addTeamFight(world, "handler:hld.skysplitfl", (_ctx, owner): TeamSpec | null => {
    const i = fl(owner as MacrossOwner).state ?? 0;
    const st = F.stages[i];
    if (i > 1 || !st?.partner) return null;
    return {
      foes: [{ race: st.race, level: st.level }],
      asked: st.race,
      partners: () => [{ name: st.partner!.name, pets: [{ race: st.partner!.race, level: st.partner!.level }] }],
      onWin: (w) => (fl(w as MacrossOwner).state === i ? pass(w as MacrossOwner) : []),
    };
  });
  addHandlerFight(world, "hld.skysplitfl", async (_ctx, owner) => {
    const o = owner as MacrossOwner;
    const f = fl(o);
    const i = f.state ?? 0;
    if (i >= 3) return "你已经战胜裂空菲洛啦！";
    const st = F.stages[i];
    if (i === 2) {
      if ((f.used ?? 0) >= F.daily) return "今天的挑战次数用完了，明天再来吧！";
      f.used = (f.used ?? 0) + 1;
      await deps.save(o);
    }
    return {
      race: st.race,
      level: st.level,
      boss: i === 2 ? { upEvery: { every: 4, stats: ["atk", "satk", "spd"], delta: 1, words: "转换了空间！" } } : undefined,
      onWin: (w: PetOwner) => (fl(w as MacrossOwner).state === i ? pass(w as MacrossOwner) : []),
    };
  });

  // ------------------------------------------------------------ 菲洛的迷阵
  installMazy<MacrossOwner>(
    world,
    { cmd: "StrongerFeiluo140404", item: MACROSS.maze.item, maxEnergy: 5, energyMs: 60_000, daily: 10, levels: [[10, 4, 4], [12, 5, 5], [15, 5, 5], [20, 7, 7]], prizes: MACROSS.maze.prizes, end: "e" },
    {
      load: deps.load, save: deps.save, today: deps.today, now: deps.now,
      rec: (o) => (rec(o).maze ??= {}),
      pay, coins, exp, egg, addItem,
      has: (o, id) => bag(o)[String(id)] ?? 0,
    },
  );

  // ------------------------------------------------------------ 乐酷乐酷
  const K = MACROSS.cool;
  const cool = (o: MacrossOwner) => {
    const c = (rec(o).cool ??= {});
    if (c.day !== deps.today()) {
      c.day = deps.today();
      c.games = K.daily;
    }
    c.body ??= 0;
    return c;
  };
  world.xt(`${H}.140404Cool_panel`, async (ctx) => {
    const c = cool(await deps.load(ctx));
    ctx.reply({ t: c.games, body: c.body }, "140404Cool_panel");
  });
  world.xt(`${H}.140404Cool_start`, async (ctx) => {
    const o = await deps.load(ctx);
    const c = cool(o);
    if ((c.games ?? 0) <= 0) return ctx.reply({ suc: false }, "140404Cool_start");
    c.games = (c.games ?? 0) - 1;
    c.open = true;
    await deps.save(o);
    ctx.reply({ suc: true }, "140404Cool_start");
  });
  world.xt(`${H}.140404Cool_end`, async (ctx) => {
    const o = await deps.load(ctx);
    const c = cool(o);
    const n = Math.max(0, Math.min(99, int(ctx.params.n)));
    if (!c.open) return ctx.reply({ suc: false, bn: [] }, "140404Cool_end");
    c.open = false;
    const msgs = n ? [addItem(o, K.cube, n)] : [];
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ suc: true, bn: n ? [{ type: 2, id: K.cube, num: n }] : [] }, "140404Cool_end");
  });
  world.xt(`${H}.140404Cool_buy`, async (ctx) => {
    const o = await deps.load(ctx);
    const n = int(ctx.params.n);
    if (!(n > 0 && n <= 999)) return ctx.reply({ r: 0 }, "140404Cool_buy");
    if (!pay(ctx, o, n * K.price)) return ctx.reply({ r: 0 }, "140404Cool_buy");
    const msgs = [addItem(o, K.cube, n)];
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ r: n, bn: [{ type: 2, id: K.cube, num: n }] }, "140404Cool_buy");
  });
  world.xt(`${H}.140404Cool_combine`, async (ctx) => {
    const o = await deps.load(ctx);
    const c = cool(o);
    const i = int(ctx.params.body);
    const msgs: Msg[] = [];
    const bn: Bonus[] = [];
    const all = (1 << K.parts.length) - 1;
    if (i >= 0 && i < K.parts.length) {
      if ((c.body ?? 0) & (1 << i) || (bag(o)[String(K.cube)] ?? 0) < K.parts[i]) return ctx.reply({ suc: false, bn: [] }, "140404Cool_combine");
      msgs.push(addItem(o, K.cube, -K.parts[i]));
      c.body = (c.body ?? 0) | (1 << i);
      const r = K.rewards[i];
      if (r.exp) await exp(o, r.exp, msgs, bn);
      if (r.coins) coins(o, r.coins, msgs, bn);
    } else if (i === K.parts.length) {
      if (((c.body ?? 0) & all) !== all || (c.body ?? 0) & (1 << i)) return ctx.reply({ suc: false, bn: [] }, "140404Cool_combine");
      c.body = (c.body ?? 0) | (1 << i);
      egg(o, K.egg, msgs, bn);
    } else return ctx.reply({ suc: false, bn: [] }, "140404Cool_combine");
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ suc: true, bn }, "140404Cool_combine");
  });

  // ------------------------------------------------------------ 暗影匣
  const D = MACROSS.dark;
  const dark = (o: MacrossOwner) => {
    const d = (rec(o).dark ??= {});
    if (d.day !== deps.today()) {
      d.day = deps.today();
      d.games = D.daily;
    }
    d.sands ??= 0;
    return d;
  };
  /** Sands into the 沙漏; full, 小暗夜's egg (once). */
  const fill = (o: MacrossOwner, n: number, msgs: Msg[], bn: Bonus[]) => {
    const d = dark(o);
    d.sands = Math.min(D.full, (d.sands ?? 0) + n);
    if (d.sands >= D.full && !d.egg) {
      d.egg = true;
      egg(o, D.egg, msgs, bn);
    }
  };
  world.xt(`${H}.140425DarkSpirit_panel`, async (ctx) => {
    const o = await deps.load(ctx);
    const d = dark(o);
    // A game is counted when its panel is asked for again after one began (the game asks nothing to begin).
    ctx.reply({ lt: d.games, p: d.sands }, "140425DarkSpirit_panel");
  });
  world.xt(`${H}.140425DarkSpirit_submit`, async (ctx) => {
    const o = await deps.load(ctx);
    const d = dark(o);
    const n = Math.max(0, Math.min(D.perGame, int(ctx.params.num)));
    const msgs: Msg[] = [];
    const bn: Bonus[] = [];
    if (n > 0 && (d.games ?? 0) > 0) {
      d.games = (d.games ?? 0) - 1;
      fill(o, n, msgs, bn);
    }
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ bn }, "140425DarkSpirit_submit");
  });
  world.xt(`${H}.140425DarkSpirit_buy`, async (ctx) => {
    const o = await deps.load(ctx);
    const d = dark(o);
    const n = Math.min(int(ctx.params.num), D.full - (d.sands ?? 0));
    if (!(n > 0)) return ctx.reply({ res: 0, num: 0 }, "140425DarkSpirit_buy");
    if (!pay(ctx, o, n * D.price)) return ctx.reply({ res: 101, num: 0 }, "140425DarkSpirit_buy");
    const msgs: Msg[] = [];
    const bn: Bonus[] = [];
    fill(o, n, msgs, bn);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 1, num: n, bn: bn.length ? bn : null }, "140425DarkSpirit_buy");
  });

  // ------------------------------------------------------------ 帝夜奇纳
  const Q = MACROSS.qina;
  const qina = (o: MacrossOwner) => {
    const q = (rec(o).qina ??= {});
    if (q.day !== deps.today()) {
      q.day = deps.today();
      q.used = 0;
    }
    q.p ??= 0;
    q.n ??= 0;
    return q;
  };
  /** The 幻境 now passed; the third brings 奇纳's egg. */
  const qPass = (o: MacrossOwner): Msg[] => {
    const q = qina(o);
    if ((q.p ?? 0) >= 3) return [];
    q.p = (q.p ?? 0) + 1;
    return q.p === 3 ? eggNow(o, Q.egg) : [];
  };
  world.xt(`${H}.KingNight140425_p`, async (ctx) => {
    const q = qina(await deps.load(ctx));
    ctx.reply({ p: q.p, l: Math.max(0, Q.daily - (q.used ?? 0)), n: q.n }, "KingNight140425_p");
  });
  world.xt(`${H}.KingNight140425_bp`, async (ctx) => {
    const o = await deps.load(ctx);
    const q = qina(o);
    const i = int(ctx.params.i);
    if (i !== q.p || i < 0 || i > 2) return ctx.reply({ r: 0 }, "KingNight140425_bp");
    const price = i === 1 ? Math.max(0, Q.power.full - (q.n ?? 0)) : Q.prices[i];
    if (!pay(ctx, o, price)) return ctx.reply({ r: 101 }, "KingNight140425_bp");
    if (i === 1) q.n = Q.power.full;
    const msgs = qPass(o);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ r: 1 }, "KingNight140425_bp");
  });
  /** A try of the day at the 幻境 now (false: none left). */
  const qTry = async (o: MacrossOwner) => {
    const q = qina(o);
    if ((q.used ?? 0) >= Q.daily) return false;
    q.used = (q.used ?? 0) + 1;
    await deps.save(o);
    return true;
  };
  // 荣耀: 暗黑角龙 against the player with 奇纳 beside him; 夺魂: 暗影魔将 and 黑化奇纳, 裂空菲洛 beside him.
  addTeamFight(world, "handler:KingNight140425", async (_ctx, owner): Promise<TeamSpec | string | null> => {
    const o = owner as MacrossOwner;
    const i = qina(o).p ?? 0;
    if (i > 1) return null;
    if (!(await qTry(o))) return "今天的挑战次数用完了，明天再来吧！";
    const f: { race: number; level: number; with?: { race: number; level: number }; partner?: { name: string; race: number; level: number } } = Q.foes[i];
    return {
      foes: [{ race: f.race, level: f.level }, ...(f.with ? [{ race: f.with.race, level: f.with.level }] : [])],
      asked: f.race,
      partners: () => [{ name: f.partner!.name, pets: [{ race: f.partner!.race, level: f.partner!.level }] }],
      onWin: (w) => {
        const q = qina(w as MacrossOwner);
        if (q.p !== i) return [];
        if (i === 1) q.n = Q.power.full;
        return qPass(w as MacrossOwner);
      },
      onLose: (w) => {
        const q = qina(w as MacrossOwner);
        if (i !== 1 || q.p !== 1) return [];
        q.n = Math.min(Q.power.full, (q.n ?? 0) + Q.power.lose);
        return q.n >= Q.power.full ? qPass(w as MacrossOwner) : [];
      },
    };
  });
  addHandlerFight(world, "KingNight140425", async (_ctx, owner) => {
    const o = owner as MacrossOwner;
    const i = qina(o).p ?? 0;
    if (i >= 3) return "奇纳已经被唤醒啦！";
    if (!(await qTry(o))) return "今天的挑战次数用完了，明天再来吧！";
    const f = Q.foes[i];
    return {
      race: f.race,
      level: f.level,
      boss: i === 2 ? { statusEvery: { every: 6, statuses: ["害怕", "混乱"] } } : undefined,
      onWin: (w: PetOwner) => (qina(w as MacrossOwner).p === i ? qPass(w as MacrossOwner) : []),
    };
  });

}
