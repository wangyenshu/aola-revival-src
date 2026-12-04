// 双生王国's 双生机甲 (January 2014) for the 2013 server: its two forms, each a 亚比 at three 难度 for a token, the
// token for its egg. Its hub (activity140116/twinmecha/twinmechamain, MainPanel) opens both: 擎空's
// (btnChallenge0) and 炽天's (btnChallenge1).
//
// 炽天's (16 January: activityres/activity140116/twinmecha): "战胜可获 x8 / x12 / x20 源之烙印", "每次挑战失败也能
// 获得源之烙印", 50 of them for 炽天亚比蛋. The 难度, as the panel says them: 简单 "玩家全背包亚比双攻+200" (炽天
// without 狂狼烈焰), 普通 "炽天有可能释放狂狼烈焰", 困难 "挑战120级拥有狂狼烈焰的炽天". HolidayExtension:
//
//   DoubleChallenge2_1 {}        -> {count}   the free tries left today (TwinMechaConfig.FreeTimes 5)
//   DoubleChallenge2_2 {num}     -> {res}   源之烙印 (1042) for 4 星币 each
//   startFight(99, {handler: "DoubleChallenge2", id}): 炽天 at 难度 id (0 简单, 1 普通, 2 困难); a free
//        try, or "你今天的免费次数已经用完了，你确定要消耗15星币进入简单难度的挑战吗？" (DoubleChallenge2_
//        InformBuyResult {res}: 1, 101 too few); its end DoubleChallenge2_InformDrop {win, count}, the
//        源之烙印 given
//   SynthesizeExtension 57_8 {id: 475, num: 1} -> {res}   50 源之烙印 for 炽天亚比蛋 (1901, of 赤天)
//
// 擎空's (9 January: activityres/activity140109/twinmecha, the same in its commands without the 2): "挑战获得
// 源之印记兑换擎空亚比蛋！", "每次挑战失败也能获得源之印记", x8 / x12 / x25 at 简单, 普通, 困难, 60 of them (1038)
// for 擎空亚比蛋 (1892, of 晴空; 57_8 id 474). Its 难度: 简单 "战胜擎空", 普通 "15回合战胜擎空", 困难 "8回合战胜擎空"
// (推荐战斗力 10000–20000, 20001–50000, 50000以上); its round counter (FightInfoPanel, ChallengeTurnList 0, 16, 9)
// shows the rounds left, then "目标未达成": the battle is lost when they are over. Its 克制要点: "擎空会大幅提升自己的
// 命中，暴击和速度，还会给对方暴击同时麻痹对方或提升自己的攻击和暴击。" It sells no token.
//
// The 2014 server is lost. RECONSTRUCTED: 炽天's level at 简单 and 普通 (100), 擎空's at all three (100), the
// token of a loss (a quarter of a win's). The 蓝宝骑士 and 蓝宝王骑士 祝福 the panels show (their 加成 unnamed)
// are not given.

import { addHandlerFight, type Battle, type Msg } from "./battle.ts";
import { eggNow } from "./sevenstar.ts";
import { skillOf, speciesOf, type PetOwner } from "./pets.ts";
import { allSkillsAt } from "./pmdata.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";

/** One form of 双生机甲: its commands' prefix (and handler), the 亚比, its egg, the token and its egg's 57_8. */
export interface TwinMechaForm {
  cmd: string;
  race: number;
  egg: number;
  token: number;
  /** 星币 for a token (DoubleChallenge2_2), if it sells them. */
  tokenPrice?: number;
  free: number;
  price: number;
  exchange: { id: number; need: number };
  /** The 亚比's own skill 简单 leaves out (炽天's 狂狼烈焰), and the points 简单 adds to the player's 双攻. */
  skill?: number;
  flat?: number;
  /** 简单, 普通, 困难: the level, the skill kept, ChallengeTurnList's count (won within one round fewer; 0 none), the
   *  tokens of a win and of a loss. */
  levels: { level: number; fierce: boolean; rounds?: number; win: number; lose: number }[];
}

export const TM: TwinMechaForm = {
  cmd: "DoubleChallenge2",
  race: 1902,
  egg: 1901,
  token: 1042,
  tokenPrice: 4,
  free: 5,
  price: 15,
  exchange: { id: 475, need: 50 },
  /** 狂狼烈焰, 炽天's own; the points 简单 adds to the 双攻 of the player's 亚比. */
  skill: 10335,
  flat: 200,
  levels: [
    { level: 100, fierce: false, win: 8, lose: 2 },
    { level: 100, fierce: true, win: 12, lose: 3 },
    { level: 120, fierce: true, win: 20, lose: 5 },
  ],
};

/** 擎空's (activity140109): no token sold, a round limit at 普通 and 困难. */
export const TM_QK: TwinMechaForm = {
  cmd: "DoubleChallenge",
  race: 1893,
  egg: 1892,
  token: 1038,
  free: 5,
  price: 15,
  exchange: { id: 474, need: 60 },
  levels: [
    { level: 100, fierce: true, win: 8, lose: 2 },
    { level: 100, fierce: true, rounds: 16, win: 12, lose: 3 },
    { level: 100, fierce: true, rounds: 9, win: 25, lose: 6 },
  ],
};

/** The items the January 2013 table lacks (the client's rows are in LaterItems). */
export const TWINMECHA_ITEM_ROWS: Record<string, [number, number, number, number, number, string]> = {
  "1042": [0, 0, 0, 9999, 0, "源之烙印"],
  "1038": [0, 0, 0, 9999, 0, "源之印记"],
};

export interface TwinMechaRec {
  day?: string;
  /** Free tries used today. */
  used?: number;
}
export interface TwinMechaOwner extends PetOwner {
  items?: Record<string, Record<string, number>>;
  xingbi?: number;
  twinMecha?: TwinMechaRec;
  /** 擎空's 双生机甲. */
  twinMechaQk?: TwinMechaRec;
}
export interface TwinMechaDeps {
  load(ctx: XtContext): Promise<TwinMechaOwner>;
  save(o: PetOwner): Promise<void>;
  today(): string;
}

const int = (v: unknown) => Math.trunc(Number(v) || 0);
const bag = (o: TwinMechaOwner) => ((o.items ??= {})["2"] ??= {});
const have = (o: TwinMechaOwner, id: number) => bag(o)[String(id)] ?? 0;
function addItem(o: TwinMechaOwner, id: number, n: number): Msg {
  const b = bag(o);
  b[String(id)] = Math.max(0, (b[String(id)] ?? 0) + n);
  if (!b[String(id)]) delete b[String(id)];
  return ["onAmountUpdated", { amount: `2_${id}_0_${n}` }];
}

export function installTwinMecha(world: World, deps: TwinMechaDeps): void {
  installForm(world, deps, TM, (o) => (o.twinMecha ??= {}));
  installForm(world, deps, TM_QK, (o) => (o.twinMechaQk ??= {}));
}

function installForm(world: World, deps: TwinMechaDeps, F: TwinMechaForm, recOf: (o: TwinMechaOwner) => TwinMechaRec): void {
  const C = F.cmd;
  const rec = (o: TwinMechaOwner): TwinMechaRec => {
    const r = recOf(o);
    if (r.day !== deps.today()) {
      r.day = deps.today();
      r.used = 0;
    }
    return r;
  };
  const left = (o: TwinMechaOwner) => Math.max(0, F.free - (rec(o).used ?? 0));
  const pay = (ctx: XtContext, o: TwinMechaOwner, n: number) => {
    if ((o.xingbi ?? 0) < n) return false;
    o.xingbi = (o.xingbi ?? 0) - n;
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    return true;
  };

  world.xt(`${H}.${C}_1`, async (ctx) => {
    ctx.reply({ count: left(await deps.load(ctx)) }, `${C}_1`);
  });
  const tokenPrice = F.tokenPrice;
  if (tokenPrice)
    world.xt(`${H}.${C}_2`, async (ctx) => {
      const o = await deps.load(ctx);
      const n = Math.min(Math.max(0, int(ctx.params.num)), 9999 - have(o, F.token));
      if (n <= 0) return ctx.reply({ res: 0 }, `${C}_2`);
      if (!pay(ctx, o, n * tokenPrice)) return ctx.reply({ res: 101 }, `${C}_2`);
      const msg = addItem(o, F.token, n);
      await deps.save(o);
      ctx.reply(msg[1], msg[0]);
      ctx.reply({ res: 1 }, `${C}_2`);
    });
  addHandlerFight(world, C, async (ctx, owner, t) => {
    const o = owner as TwinMechaOwner;
    const i = int(ctx.params.id);
    const stage = F.levels[i];
    if (!stage) return "先选中适合自己的挑战吧！";
    const r = rec(o);
    if (left(o) > 0) r.used = (r.used ?? 0) + 1;
    else if (!pay(ctx, o, F.price)) {
      ctx.reply({ res: 101 }, `${C}_InformBuyResult`);
      return "很抱歉，你的星币不足哦！";
    } else ctx.reply({ res: 1 }, `${C}_InformBuyResult`);
    await deps.save(o);
    const drop = (w: PetOwner, win: boolean): Msg[] => {
      const n = Math.min(win ? stage.win : stage.lose, 9999 - have(w as TwinMechaOwner, F.token));
      return [...(n > 0 ? [addItem(w as TwinMechaOwner, F.token, n)] : []), [`${C}_InformDrop`, { win, count: Math.max(0, n) }]];
    };
    // 简单 (炽天's): the 亚比's skills at its level without its own, the player's 亚比 双攻+flat.
    const sp = speciesOf(t, F.race);
    const tame = !stage.fierce && sp && F.skill ? allSkillsAt(sp, stage.level).filter((id) => id !== F.skill).slice(-4).map((id) => skillOf(t, id)) : undefined;
    const flat = F.flat ?? 0;
    // 擎空's 普通 and 困难: the rounds over ("剩余回合" at 0), "目标未达成".
    const rounds = stage.rounds ? stage.rounds - 1 : 0;
    const adjust =
      tame || rounds
        ? (b: Battle) => {
            if (tame) {
              b.wild.pet.skills = tame;
              (b.bagUp ??= [])[b.mine.slot] = [{ stats: ["atk", "satk"], delta: flat, flat: true }];
            }
            if (rounds) {
              b.flee = rounds;
              b.fleeText = "目标未达成，挑战失败！";
            }
          }
        : undefined;
    return { race: F.race, level: stage.level, adjust, onWin: (w) => drop(w, true), onLose: (w) => drop(w, false) };
  });

  const before = world.handlers?.get("SynthesizeExtension.57_8");
  world.xt("SynthesizeExtension.57_8", async (ctx, cmd) => {
    if (int(ctx.params.id) !== F.exchange.id) return before ? before(ctx, cmd) : ctx.reply({ res: 0 }, "57_8");
    const o = await deps.load(ctx);
    if (have(o, F.token) < F.exchange.need) return ctx.reply({ res: 5 }, "57_8");
    const msgs: Msg[] = [addItem(o, F.token, -F.exchange.need), ...eggNow(o, F.egg)];
    await deps.save(o);
    for (const [c, b] of msgs) ctx.reply(b, c);
    ctx.reply({ res: 1 }, "57_8");
  });
}
