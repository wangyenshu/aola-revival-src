// 潜能试炼场 (王者之域, October 2013) for the 2013 server: activityres/potentialfield (its entrance of April 2014, the rest of
// October–November 2013) and its three rooms scene/potentialfield/potentialfield0–2 (November 2013). Three 试炼, 16 场 each:
// 属性试炼 (0), 生存试炼 (1), 突破试炼 (2); each 场 a battle with its 通关条件 (PotentialFieldCondition and the choose panels'
// words), the 亚比 of the 场 standing in the room (potentialfieldnpcview_<type>, the 场's frame). HolidayExtension:
//   APF_panel {} -> {t, r: [{dd, nn, t}]}       the 场 one has passed in all, and everyone's (the entrance's 排行)
//   APF_I {type} -> {a}                         the 场 passed, a digit each, the first 场 last
//   APF_B {type} -> {b, t}                      the 通关奖励 taken (3, 5, 10, 15 场), a digit each, the first last; the 场 passed
//   APF_G {type, f} -> {bn}                     the prize of f 场 passed ("已经达到物品的拥有上限啦！" when empty)
//   APF_inform -> {b}                           sent in the battle: the 通关条件 met
// The battles: startFight 99, handler APF_fightA / APF_fightS / APF_fightU {index: the 场, limit: "n#n#n" (the bag's places
// of the 亚比 chosen, 1 first: "只能选择N只亚比上阵")}. A win with the 条件 passes the 场 ("恭喜你完成了本场试炼！"); one without:
// "虽然战胜了对方，但可惜没有完成通关条件".
//   属性试炼: "5回合内令对方麻痹" … "5回合内令对方同时害怕，麻痹和混乱"; "5回合内干涉对方" (RECONSTRUCTED: a stat of the
//             opponent lowered).
//   生存试炼: "抵御N回合攻击" (5, 8, 12, 15), and "小于N只亚比阵亡", "只能选择3只亚比上阵" or "不能阵亡亚比".
//   突破试炼: "N回合内战胜对手" (20, 15, 10, 5), "只能选择N只亚比上阵并战胜对手" (4 … 1), "每5回合我方亚比麻痹(，束缚，混乱和
//             害怕)情况下战胜对手", "在对手每回合回复N点体力值情况下战胜对手" (500 … 2000).
// The prizes (PotentialFieldBonusPanel): 属性 高级摇摇果实×3, 珍奇之速度护靴 (the 2013 速度之勇者卡, 24), 狂斗志, 雷钢侠亚比蛋;
// 生存 体力果实×20, 珍奇之体力护符 (体力之勇者卡, 16), 圣怒吼, 疾影侠亚比蛋; 突破 随机性格改造卡, 珍奇之龙吟宝刀 (超攻之勇者卡,
// 33), 光之印, 啸天侠亚比蛋. The eggs are of 雷钢小子, 疾影小子 and 啸天小子 (the panel's 亚比 1525, 1527, 1530's line).
//
// The 2013 server is lost. RECONSTRUCTED: the levels and strength of the 场's 亚比 (their species are the room's pictures,
// but one: PF_FOES); 干涉; the 排行 (everyone's, by the 场 passed). Not there: the 特性 狂斗志, 圣怒吼 and 光之印 (no 特性卡: "这个奖励还在修复中哦！").

import { addHandlerFight, hasStatus, type Battle, type Msg } from "./battle.ts";
import type { StatusName } from "./skilltext.ts";
import { statsOf, type PetOwner, type PetRecord, type PetTables } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";
const ITEM = "2";
const CARD = "8";
const MISSIONS = 16;
export const PF_BONUS_AT = [3, 5, 10, 15];

/**
 * The 场's 亚比, by type and 场: those the room shows (potentialfieldnpcview_<type>'s frames, told apart by their pictures
 * against the 亚比's own, peticon/peticon<id>'s); 生存试炼's 14th (a three-headed beast of blue crystals) is none of the
 * icons to 1850: 机械星诺 stands in for it (RECONSTRUCTED).
 */
export const PF_FOES: number[][] = [
  [601, 931, 899, 768, 1489, 1220, 1471, 111, 903, 589, 1432, 1403, 1436, 1582, 577, 1639],
  [782, 96, 665, 955, 975, 87, 493, 1501, 1559, 1647, 1282, 195, 317, 1483, 1528, 1706],
  [99, 1240, 1714, 1577, 1058, 1734, 418, 976, 1697, 1414, 1657, 1496, 1605, 1530, 1426, 794],
];

/** 属性试炼's 条件: the statuses, all at once, within five rounds ("干涉": a stat lowered). */
export const PF_STATUS: (StatusName | "干涉")[][] = [
  ["麻痹"], ["束缚"], ["害怕"], ["衰弱"], ["寄生"], ["烧伤"], ["冰冻"], ["中毒"], ["混乱"], ["睡眠"], ["干涉"],
  ["束缚", "麻痹"], ["害怕", "冰冻"], ["束缚", "烧伤"], ["中毒", "寄生"], ["害怕", "麻痹", "混乱"],
];

/** 生存试炼's: the rounds to stand, and the falls allowed (fewer than) or the 亚比 chosen. */
export const PF_SURVIVE: { rounds: number; fallsBelow?: number; pick?: number }[] = [
  { rounds: 5 }, { rounds: 8 }, { rounds: 12 }, { rounds: 15 },
  { rounds: 5, fallsBelow: 4 }, { rounds: 8, fallsBelow: 4 }, { rounds: 12, fallsBelow: 3 }, { rounds: 15, fallsBelow: 2 },
  { rounds: 5, pick: 3 }, { rounds: 8, pick: 3 }, { rounds: 12, pick: 3 }, { rounds: 15, pick: 3 },
  { rounds: 5, fallsBelow: 1 }, { rounds: 8, fallsBelow: 1 }, { rounds: 12, fallsBelow: 1 }, { rounds: 15, fallsBelow: 1 },
];

/** 突破试炼's: within so many rounds, with so many 亚比, under the statuses every five rounds, or against its 回复. */
export const PF_BREAK: { within?: number; pick?: number; every5?: StatusName[]; heal?: number }[] = [
  { within: 20 }, { within: 15 }, { within: 10 }, { within: 5 },
  { pick: 4 }, { pick: 3 }, { pick: 2 }, { pick: 1 },
  { every5: ["麻痹"] }, { every5: ["麻痹", "束缚"] }, { every5: ["麻痹", "束缚", "混乱"] }, { every5: ["麻痹", "束缚", "混乱", "害怕"] },
  { heal: 500 }, { heal: 1000 }, { heal: 1500 }, { heal: 2000 },
];

export const PF = {
  /** RECONSTRUCTED: 属性试炼's 亚比 from Lv40, four more each 场. */
  attrLevel: (m: number) => Math.min(100, 40 + 4 * m),
  /** RECONSTRUCTED: 生存试炼's and 突破试炼's by the 场 of its row of four (Lv70, 80, 90, 100); 生存试炼's 体力 ten times. */
  level: (m: number) => 70 + 10 * (m % 4),
  surviveMul: [10, 1, 1, 1, 1, 1],
  /** The prizes by type and 3, 5, 10, 15 场: [kind, id, number]. */
  prizes: [
    [["item", 664, 3], ["card", 24, 1], ["later", 16, 1], ["egg", 1525, 1]],
    [["item", 524, 20], ["card", 16, 1], ["later", 17, 1], ["egg", 1527, 1]],
    [["nature", 0, 1], ["card", 33, 1], ["later", 18, 1], ["egg", 1529, 1]],
  ] as ["item" | "card" | "later" | "egg" | "nature", number, number][][],
  /** 随机性格改造卡: the 2013 性格改造-攻击 … -速度. */
  natureCards: [414, 415, 416, 417, 418],
};

export interface PotentialFieldRec {
  /** By type: the 场 passed. */
  passed?: number[][];
  /** By type: the prizes taken (by their index in PF_BONUS_AT). */
  got?: number[][];
}

export interface PotentialFieldOwner extends PetOwner {
  items?: Record<string, Record<string, number>>;
  potentialField?: PotentialFieldRec;
}

export interface PotentialFieldRow {
  id: number;
  name: string;
  t: number;
}

export interface PotentialFieldDeps {
  load(ctx: XtContext): Promise<PotentialFieldOwner>;
  save(o: PetOwner): Promise<void>;
  rng?: () => number;
  board: {
    get(): Promise<PotentialFieldRow[]>;
    update(f: (rows: PotentialFieldRow[]) => PotentialFieldRow[]): Promise<unknown>;
  };
}

const send = (ctx: XtContext, msgs: Msg[]) => {
  for (const [c, b] of msgs) ctx.reply(b, c);
};
/** Digits of flags, the first last (StringParser reads them from the end). */
const digits = (flags: number[], n: number): string => Array.from({ length: n }, (_, i) => (flags.includes(n - 1 - i) ? "1" : "0")).join("");

export function installPotentialField(world: World, deps: PotentialFieldDeps): void {
  const rng = deps.rng ?? Math.random;
  const rec = (o: PotentialFieldOwner): PotentialFieldRec => {
    const r = (o.potentialField ??= {});
    r.passed ??= [[], [], []];
    r.got ??= [[], [], []];
    return r;
  };
  const typeOf = (ctx: XtContext) => Math.max(0, Math.min(2, Number(ctx.params.type) | 0));
  const total = (r: PotentialFieldRec) => r.passed!.reduce((n, x) => n + x.length, 0);
  const bag = (o: PotentialFieldOwner, t: string) => ((o.items ??= {})[t] ??= {});
  const give = (o: PotentialFieldOwner, t: string, id: number, n: number): Msg => {
    const b = bag(o, t);
    b[String(id)] = (b[String(id)] ?? 0) + n;
    return ["onAmountUpdated", { amount: `${t}_${id}_0_${n}` }];
  };

  world.xt(`${H}.APF_panel`, async (ctx) => {
    const o = await deps.load(ctx);
    const rows = (await deps.board.get()).filter((x) => x.t > 0).sort((a, b) => b.t - a.t).slice(0, 100);
    ctx.reply({ t: total(rec(o)), r: rows.map((x) => ({ dd: x.id, nn: x.name, t: x.t })) }, "APF_panel");
  });
  world.xt(`${H}.APF_I`, async (ctx) => {
    const o = await deps.load(ctx);
    ctx.reply({ a: digits(rec(o).passed![typeOf(ctx)], MISSIONS) }, "APF_I");
  });
  world.xt(`${H}.APF_B`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const type = typeOf(ctx);
    ctx.reply({ b: digits(r.got![type], PF_BONUS_AT.length), t: r.passed![type].length }, "APF_B");
  });
  world.xt(`${H}.APF_G`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const type = typeOf(ctx);
    const i = PF_BONUS_AT.indexOf(Number(ctx.params.f) | 0);
    if (i < 0 || r.got![type].includes(i) || r.passed![type].length < PF_BONUS_AT[i]) return ctx.reply({ bn: [] }, "APF_G");
    const [kind, id, n] = PF.prizes[type][i];
    if (kind === "later") {
      ctx.reply({ msg: "这个奖励还在修复中哦！" }, "2303");
      return ctx.reply({ bn: [] }, "APF_G");
    }
    let msgs: Msg[];
    let bn: { type: number; id: number; num: number };
    if (kind === "egg") {
      msgs = eggNow(o, id);
      bn = { type: 5, id, num: 1 };
    } else if (kind === "card") {
      msgs = [give(o, CARD, id, n)];
      bn = { type: 8, id, num: n };
    } else {
      const item = kind === "nature" ? PF.natureCards[Math.floor(rng() * PF.natureCards.length)] : id;
      msgs = [give(o, ITEM, item, n)];
      bn = { type: 2, id: item, num: n };
    }
    r.got![type].push(i);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ bn: [bn] }, "APF_G");
  });

  /** The 场 passed: kept, and the 排行. */
  const pass = (o: PotentialFieldOwner, type: number, m: number) => {
    const r = rec(o);
    if (r.passed![type].includes(m)) return;
    r.passed![type].push(m);
    const t = total(r);
    void deps.board.update((rows) => {
      const row = rows.find((x) => x.id === o.id);
      if (row) Object.assign(row, { name: o.name, t });
      else rows.push({ id: o.id, name: o.name, t });
      return rows;
    });
  };
  const inform: Msg = ["APF_inform", { b: true }];
  /** "只能选择N只亚比上阵": the bag's 亚比 at those places (1 first), healed, lent for the battle; null when not as many. */
  const chosen = (o: PotentialFieldOwner, ctx: XtContext, n: number, t: PetTables): PetRecord[] | null => {
    const places = String(ctx.params.limit ?? "").split("#").map((x) => Number(x) | 0).filter((x) => x > 0);
    const pets = [...new Set(places)].map((p) => o.pets?.[p - 1]).filter((p): p is PetRecord => !!p);
    if (pets.length !== n) return null;
    return pets.map((p) => {
      const c: PetRecord = structuredClone(p);
      c.hp = statsOf(c, t)[0];
      return c;
    });
  };
  const foeOf = (type: number, m: number): number => PF_FOES[type]?.[m] || 0;
  const missionOf = (ctx: XtContext) => {
    const m = Number(ctx.params.index);
    return Number.isInteger(m) && m >= 0 && m < MISSIONS ? m : -1;
  };

  // ---- 属性试炼 ----
  addHandlerFight(world, "APF_fightA", async (ctx) => {
    const m = missionOf(ctx);
    if (m < 0 || !foeOf(0, m)) return "这场试炼还不能进行哦！";
    const want = PF_STATUS[m];
    let met = false;
    return {
      race: foeOf(0, m),
      level: PF.attrLevel(m),
      asked: foeOf(0, m),
      adjust: (b: Battle) => {
        b.watch = (x) => {
          if (met || x.turn >= 5) return [];
          const f = x.wild;
          const ok = want.every((s) => (s === "干涉" ? Object.values(f.stages).some((v) => v < 0) : hasStatus(f, s)));
          if (!ok) return [];
          met = true;
          return [inform];
        };
      },
      onWin: (x) => {
        if (met) pass(x as PotentialFieldOwner, 0, m);
        return [];
      },
    };
  });

  // ---- 生存试炼 ----
  addHandlerFight(world, "APF_fightS", async (ctx, owner, t) => {
    const o = owner as PotentialFieldOwner;
    const m = missionOf(ctx);
    if (m < 0 || !foeOf(1, m)) return "这场试炼还不能进行哦！";
    const rule = PF_SURVIVE[m];
    const lent = rule.pick ? chosen(o, ctx, rule.pick, t) : null;
    if (rule.pick && !lent) return `请选择${rule.pick}只亚比上阵哦！`;
    let battle: Battle | undefined;
    return {
      race: foeOf(1, m),
      level: PF.level(m),
      asked: foeOf(1, m),
      ...(lent ? { lent } : {}),
      adjust: (b: Battle) => {
        battle = b;
        b.stand = rule.rounds;
        b.wild.pet.mul = PF.surviveMul.slice();
        b.wild.stats = statsOf(b.wild.pet, t);
        b.wild.pet.hp = b.wild.stats[0];
      },
      onWin: (x) => {
        const side = battle?.lent ?? (x as PotentialFieldOwner).pets ?? [];
        const falls = side.filter((p) => p.hp <= 0).length;
        if (rule.fallsBelow !== undefined && falls >= rule.fallsBelow) return [];
        pass(x as PotentialFieldOwner, 1, m);
        return [inform];
      },
    };
  });

  // ---- 突破试炼 ----
  addHandlerFight(world, "APF_fightU", async (ctx, owner, t) => {
    const o = owner as PotentialFieldOwner;
    const m = missionOf(ctx);
    if (m < 0 || !foeOf(2, m)) return "这场试炼还不能进行哦！";
    const rule = PF_BREAK[m];
    const lent = rule.pick ? chosen(o, ctx, rule.pick, t) : null;
    if (rule.pick && !lent) return `请选择${rule.pick}只亚比上阵哦！`;
    return {
      race: foeOf(2, m),
      level: PF.level(m),
      asked: foeOf(2, m),
      ...(lent ? { lent } : {}),
      ...(rule.every5 ? { boss: { statusEvery: { every: 5, statuses: rule.every5, all: true } } } : {}),
      ...(rule.heal ? { boss: { heal: rule.heal } } : {}),
      adjust: (b: Battle) => {
        if (rule.within) {
          b.flee = rule.within;
          b.fleeText = `没能在${rule.within}回合内战胜对手！`;
        }
      },
      onWin: (x) => {
        pass(x as PotentialFieldOwner, 2, m);
        return [inform];
      },
    };
  });
}
