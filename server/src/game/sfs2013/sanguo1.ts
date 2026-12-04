// 三国群英会—人中吕布，马中赤兔 (October 2013: activityres/activity131017/riboud) for the 2013 server, the first of the
// 三国群英会 (the second, 卧龙诸葛: sanguo2.ts). "群英令—战 挑战吕布赤兔马获得 用来兑换吕布和赤兔马": a win against 吕布 and
// 赤兔马 brings a 群英令—战 (878, "通过“三国群英会—人中吕布，马中赤兔”挑战获得，可用来兑换吕布和赤兔马的亚比蛋"); five of them
// make 吕布亚比蛋 (吕小布, 1106) or, for 蓝宝石 ("只有蓝宝骑士才可以兑换赤兔马噢！"), 赤兔马亚比蛋 (小红驹, 837); or 星币力量 (120
// and 150: RiboudConfig). Each egg once by each way (RiboudMainPanel's four buttons, the state's four bits).
//   HolidayExtension Sanguo_1 {} -> {status}   bit 0 吕布 exchanged, 1 bought, 2 赤兔马 exchanged, 3 bought
//   HolidayExtension Sanguo_2 {id} -> {res}    an egg for 5 群英令—战 (id 1, 赤兔马, for 蓝宝石): 1 done
//   HolidayExtension Sanguo_3 {id} -> {res}    an egg for 星币: 1 done, 101 星币不足
//   54_22 {type: 99, handler "Sanguo1018"}     吕布 and 赤兔马: a team's battle (the panel asks a leader of two or more:
//        "队长才能控制整个团队参与吕布的挑战哦！")
// The film: "本将收到奥拉星的战书！" … "尔等胆敢一战！！" "一起上吧！！". "挑战要点：吕布会提升自己的攻击和速度，还会攻击对
// 方同时混乱对方；赤兔马会提升自己的速度和闪避，速度越高越容易令对方烧伤": 吕布 with the later table's battle row 11108
// (狂蟒三重击, 方天画戟, 千军万马, 恢复性睡眠), 赤兔马 with 10838 (火烧千里, 风魂, 火烧赤壁); gen_pmdata.py --extra-skills keeps the
// three the 2013 learnsets lack.
//
// The 2013 server is lost. RECONSTRUCTED: the foes' levels (100); a win's one 群英令—战; a player alone (the revival's
// players are often alone; the panel's 挑战 starts it so: PanelPatches) fights 吕布 and then 赤兔马, one after the other.

import { addHandlerFight, addTeamFight, type Battle, type Msg } from "./battle.ts";
import { addItem } from "./planetacts.ts";
import { skillOf, type PetOwner, type PetTables } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { TeamSpec } from "./teambattle.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";

export const SANGUO1 = {
  token: 878,
  need: 5,
  eggs: [1106, 837],
  prices: [120, 150],
  lvbu: { race: 1108, level: 100, skills: [1254, 14303, 1252, 14034] },
  horse: { race: 838, level: 100, skills: [10258, 10257, 10273] },
};

export const SANGUO1_ITEM_ROWS: Record<string, [number, number, number, number, number, string]> = {
  "878": [0, 0, 0, 9999, 0, "群英令—战"],
};

export interface Sanguo1Owner extends PetOwner {
  xingbi?: number;
  vip?: boolean;
  items?: Record<string, Record<string, number>>;
  /** 三国群英会—人中吕布，马中赤兔: the state's bits (Sanguo_1). */
  sanguo1?: number;
}

export interface Sanguo1Deps {
  load(ctx: XtContext): Promise<Sanguo1Owner>;
  save(o: PetOwner): Promise<void>;
  teamOf?(name: string): { members: string[] } | undefined;
}

const send = (ctx: XtContext, msgs: Msg[]) => {
  for (const [c, b] of msgs) ctx.reply(b, c);
};

/** 吕布's and 赤兔马's skills (their battle rows) on the battle's foes. */
function arm(pets: { race: number; skills: unknown[] }[], t: PetTables): void {
  for (const p of pets) {
    const g = p.race === SANGUO1.lvbu.race ? SANGUO1.lvbu : p.race === SANGUO1.horse.race ? SANGUO1.horse : undefined;
    if (g) p.skills = g.skills.map((id) => skillOf(t, id));
  }
}

export function installSanguo1(world: World, deps: Sanguo1Deps): void {
  const G = SANGUO1;

  world.xt(`${H}.Sanguo_1`, async (ctx) => {
    const o = await deps.load(ctx);
    ctx.reply({ status: o.sanguo1 ?? 0 }, "Sanguo_1");
  });
  world.xt(`${H}.Sanguo_2`, async (ctx) => {
    const o = await deps.load(ctx);
    const id = Number(ctx.params.id) | 0;
    const egg = G.eggs[id];
    const s = o.sanguo1 ?? 0;
    if (egg === undefined || (s >> (id * 2)) & 1) return ctx.reply({ res: 0 }, "Sanguo_2");
    if (id === 1 && !o.vip) return ctx.reply({ res: 0 }, "Sanguo_2");
    if ((o.items?.["2"]?.[String(G.token)] ?? 0) < G.need) return ctx.reply({ res: 0 }, "Sanguo_2");
    const msgs = [...addItem(o, G.token, -G.need), ...eggNow(o, egg)];
    o.sanguo1 = s | (1 << (id * 2));
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 1 }, "Sanguo_2");
  });
  world.xt(`${H}.Sanguo_3`, async (ctx) => {
    const o = await deps.load(ctx);
    const id = Number(ctx.params.id) | 0;
    const egg = G.eggs[id];
    const s = o.sanguo1 ?? 0;
    if (egg === undefined || (s >> (id * 2 + 1)) & 1) return ctx.reply({ res: 0 }, "Sanguo_3");
    if ((o.xingbi ?? 0) < G.prices[id]) return ctx.reply({ res: 101 }, "Sanguo_3");
    o.xingbi = (o.xingbi ?? 0) - G.prices[id];
    const msgs = eggNow(o, egg);
    o.sanguo1 = s | (1 << (id * 2 + 1));
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    send(ctx, msgs);
    ctx.reply({ res: 1 }, "Sanguo_3");
  });

  // A team of two or more: 吕布 and 赤兔马 together.
  addTeamFight(world, "handler:Sanguo1018", (ctx, _o, t): TeamSpec | null => {
    if ((deps.teamOf?.(ctx.player.name)?.members.length ?? 0) < 2) return null;
    return {
      foes: [
        { race: G.lvbu.race, level: G.lvbu.level },
        { race: G.horse.race, level: G.horse.level },
      ],
      asked: G.lvbu.race,
      adjust: (b: Battle) => arm((b.all ?? []).filter((f) => f.slot === 1).map((f) => f.pet), t),
      onWin: (w) => addItem(w as Sanguo1Owner, G.token, 1),
    };
  });
  // Alone: 吕布, then 赤兔马.
  addHandlerFight(world, "Sanguo1018", async (_ctx, _owner, t) => ({
    race: G.lvbu.race,
    level: G.lvbu.level,
    team: [{ race: G.horse.race, level: G.horse.level }],
    adjust: (b: Battle) => arm([b.wild.pet, ...(b.foes ?? [])], t),
    onWin: (w: PetOwner) => addItem(w as Sanguo1Owner, G.token, 1),
  }));
}
