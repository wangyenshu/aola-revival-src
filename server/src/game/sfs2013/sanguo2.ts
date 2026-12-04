// 三国群英会—觉醒吧！卧龙诸葛 (October 2013: activityres/activity131024/downdragon) for the 2013 server. "群英令—幻挑战诸葛亮
// 和迷雾龙获得用来兑换诸葛亮和迷雾龙": 闯八阵 战诸葛, a battle in the 卧龙八卦阵, brings a 群英令—幻 (894, "通过“三国群英会—
// 觉醒吧！卧龙诸葛”挑战获得，可用来兑换诸葛亮和迷雾龙的亚比蛋"); three of them make 诸葛亮亚比蛋 (小亮, 974) or, for 蓝宝石
// (蓝宝石专属), 迷雾龙亚比蛋 (1782); or 星币力量 (120 and 150 星币). Each egg once by each way. Before each battle the 八卦阵
// is 幻化 (the first time free, again for 2 星币: "花费2星币，可以重新幻化八卦阵一次，改变战斗中的阵法效果，让挑战更轻松！"):
// 乾 光明系, 巽 飞行系, 坎 水系, 艮 木系, 坤 上古系, 震 电系, 离 火系, 兑 土系 "技能翻倍".
//   HolidayExtension Sanguo2_1 {} -> {s, t, f}   s: bit 0 诸葛亮 exchanged, 1 bought, 2 迷雾龙 exchanged, 3 bought; t the
//        battles left today; f the 阵 (0–7, -1 none)
//   HolidayExtension Sanguo2_2 {} -> {res, money, f}   幻化 (money: paid 2 星币); res 1, 101 星币不足
//   HolidayExtension Sanguo2_3 {id} -> {res}   an egg for 3 群英令—幻 (id 1, 迷雾龙, for 蓝宝石)
//   HolidayExtension Sanguo2_4 {id} -> {res}   an egg for 星币 (120, 150): 1, 101
//   54_22 {type: 99, handler "Sanguo1025"}   诸葛亮, then 迷雾龙, in the 阵: the player's skills of its 属性 twice as strong
// "挑战要点：诸葛亮会额外提升自己技能的威力，还会恢复被削弱的能力等级；迷雾龙会清除自己不良状态，还会牺牲自己降低对方全属性":
// 诸葛亮 with the later table's battle row 20976 (卧龙觉醒, 奇门遁甲, 无明业火, 万箭齐发), 迷雾龙 with its own last four.
//
// The 2013 server is lost. RECONSTRUCTED: the battles a day (5); the foes' levels (100); 迷雾龙 after 诸葛亮; a win's one
// 群英令—幻; the 阵 the player's (its skills of the 属性 twice their power, the whole battle) and gone with the battle.

import { addHandlerFight, type Battle, type Msg } from "./battle.ts";
import { addItem } from "./planetacts.ts";
import { skillOf, type PetOwner, type PetTables } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { Timed } from "./skilltext.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";

export const SANGUO2 = {
  token: 894,
  need: 3,
  eggs: [974, 1782],
  prices: [120, 150],
  rerandom: 2,
  battles: 5,
  /** The 阵 (the panel's frames): the 属性 whose skills it doubles: 光明, 飞行, 水, 木, 上古, 电, 火, 土. */
  formations: [18, 2, 10, 11, 15, 12, 9, 5],
  zhuge: { race: 976, level: 100, skills: [12258, 12259, 12255, 12256] },
  mist: { race: 1782, level: 100, skills: [1223, 16303, 16304, 16305] },
};

export const SANGUO2_ITEM_ROWS: Record<string, [number, number, number, number, number, string]> = {
  "894": [0, 0, 0, 9999, 0, "群英令—幻"],
};

export interface Sanguo2Rec {
  s?: number;
  f?: number;
  day?: string;
  used?: number;
}

export interface Sanguo2Owner extends PetOwner {
  xingbi?: number;
  vip?: boolean;
  items?: Record<string, Record<string, number>>;
  sanguo2?: Sanguo2Rec;
}

export interface Sanguo2Deps {
  load(ctx: XtContext): Promise<Sanguo2Owner>;
  save(o: PetOwner): Promise<void>;
  tables(): Promise<PetTables>;
  today(): string;
  rng?(): number;
}

const rec = (o: Sanguo2Owner) => (o.sanguo2 ??= {});
const send = (ctx: XtContext, msgs: Msg[]) => {
  for (const [c, b] of msgs) ctx.reply(b, c);
};

export function installSanguo2(world: World, deps: Sanguo2Deps): void {
  const G = SANGUO2;
  const left = (r: Sanguo2Rec) => Math.max(0, G.battles - (r.day === deps.today() ? (r.used ?? 0) : 0));

  world.xt(`${H}.Sanguo2_1`, async (ctx) => {
    const r = rec(await deps.load(ctx));
    ctx.reply({ s: r.s ?? 0, t: left(r), f: r.f ?? -1 }, "Sanguo2_1");
  });
  world.xt(`${H}.Sanguo2_2`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if (left(r) <= 0) return ctx.reply({ res: 0, money: false, f: r.f ?? -1 }, "Sanguo2_2");
    const paid = (r.f ?? -1) >= 0;
    if (paid && (o.xingbi ?? 0) < G.rerandom) return ctx.reply({ res: 101, money: true, f: r.f }, "Sanguo2_2");
    if (paid) {
      o.xingbi = (o.xingbi ?? 0) - G.rerandom;
      ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    }
    r.f = Math.floor((deps.rng ?? Math.random)() * G.formations.length);
    await deps.save(o);
    ctx.reply({ res: 1, money: paid, f: r.f }, "Sanguo2_2");
  });
  world.xt(`${H}.Sanguo2_3`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const id = Number(ctx.params.id) | 0;
    const egg = G.eggs[id];
    if (egg === undefined || ((r.s ?? 0) >> (id * 2)) & 1) return ctx.reply({ res: 0 }, "Sanguo2_3");
    if (id === 1 && !o.vip) return ctx.reply({ res: 0 }, "Sanguo2_3");
    if ((o.items?.["2"]?.[String(G.token)] ?? 0) < G.need) return ctx.reply({ res: 0 }, "Sanguo2_3");
    const msgs = [...addItem(o, G.token, -G.need), ...eggNow(o, egg)];
    r.s = (r.s ?? 0) | (1 << (id * 2));
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 1 }, "Sanguo2_3");
  });
  world.xt(`${H}.Sanguo2_4`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const id = Number(ctx.params.id) | 0;
    const egg = G.eggs[id];
    if (egg === undefined || ((r.s ?? 0) >> (id * 2 + 1)) & 1) return ctx.reply({ res: 0 }, "Sanguo2_4");
    if ((o.xingbi ?? 0) < G.prices[id]) return ctx.reply({ res: 101 }, "Sanguo2_4");
    o.xingbi = (o.xingbi ?? 0) - G.prices[id];
    const msgs = eggNow(o, egg);
    r.s = (r.s ?? 0) | (1 << (id * 2 + 1));
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    send(ctx, msgs);
    ctx.reply({ res: 1 }, "Sanguo2_4");
  });
  addHandlerFight(world, "Sanguo1025", async (_ctx, owner, t) => {
    const o = owner as Sanguo2Owner;
    const r = rec(o);
    if (left(r) <= 0) return "你今天的挑战次数已经用完了，还是明天再来幻化吧！";
    const f = r.f ?? -1;
    if (f < 0) return "先幻化八卦阵吧！";
    if (r.day !== deps.today()) {
      r.day = deps.today();
      r.used = 0;
    }
    r.used = (r.used ?? 0) + 1;
    r.f = -1;
    await deps.save(o);
    const attr = G.formations[f];
    return {
      race: G.zhuge.race,
      level: G.zhuge.level,
      team: [{ race: G.mist.race, level: G.mist.level }],
      adjust: (b: Battle) => {
        b.wild.pet.skills = G.zhuge.skills.map((id) => skillOf(t, id));
        if (b.foes?.[0]) b.foes[0].skills = G.mist.skills.map((id) => skillOf(t, id));
        b.mineTimed = [{ who: "self", kind: "power", mult: 2, attr, turns: 999 } as Timed];
      },
      onWin: (w: PetOwner) => addItem(w as Sanguo2Owner, G.token, 1),
    };
  });
}
