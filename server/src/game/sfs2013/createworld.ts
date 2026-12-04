// 创世星灵 (March 2014: activityres/activity140320/createworld; 加比星's 光翼传说) for the 2013 server. Four 考验 in turn,
// each passed by a win or for 星币 (66, 99, 148, 199: CreateWorldConfig); the last gives 洪荒星灵's egg ("恭喜你将通过创世星灵
// 挑战获得创世星灵！"; CWFightHelper's bonus: PET_EGG 1998):
//   0 加比的考验: 勇气加比, 智慧加比 and 梦想加比, alone ("组队状态下不能挑战噢！"), or three days' 签到 ("再签到N天，也可以通过
//     加比的考验噢！")
//   1 创世之战: a team's battle ("只有与其他小奥拉组成两人或两人以上的队伍才能进行挑战噢！"): "创世星灵使用神之创世，创造出加比星系上
//     的加比和三个守护者"
//   2 光与翼之力 (after 0 and 1; 8 a day): 苍耀光圣 and 断空翼皇
//   3 星灵 (after 2; 5 a day): 创世星灵
//   HolidayExtension 140321Original_panel {} -> {i, d, s, a}   i the 考验 passed (bit n: n), d the days signed, s 1 when
//        signed today, a today's battles of each 考验
//   HolidayExtension 140321Original_sign {} -> {d}            a day's 签到 (d 0: refused, "非法操作！")
//   HolidayExtension 140321Original_buy {i} -> {r}            a 考验 for 星币: 1 done
//   54_22 {type: 99, handler "140321Original", i}
// The foes take the later table's battle rows: 勇气加比 11908, 智慧加比 11899, 梦想加比 11937, 苍耀光圣 21990, 断空翼皇 21985,
// 创世星灵 21999 (星·创世, 翼皇天斩, 光圣穹炮, 创星制裁).
//
// The 2014 server is lost. RECONSTRUCTED: the levels (100); the 加比 one after the other, 苍耀光圣 before 断空翼皇 ("建议首先击破
// 光神为妙"); 创世之战 as 创世星灵 (its 星灵's row: 神之创世's making of the others is not rebuilt) with the 加比 (1826) it made,
// together, which a player alone may fight too (PanelPatches starts it for him); 0 and 1's battles unbounded.

import { addHandlerFight, addTeamFight, type Battle, type Msg } from "./battle.ts";
import { skillOf, type PetOwner, type PetTables } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { TeamSpec } from "./teambattle.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";

export const CREATE_WORLD = {
  egg: 1998,
  prices: [66, 99, 148, 199],
  /** The battles a day of each 考验 (CWLightPanel's and CWGodRevive's limit; 0 none). */
  daily: [0, 0, 8, 5],
  signDays: 3,
  level: 100,
  courage: { race: 1908, skills: [2307, 2303, 2274, 2275] },
  wisdom: { race: 1899, skills: [15215, 15274, 15275, 15245] },
  dream: { race: 1937, skills: [12285, 1223, 12228, 12293] },
  light: { race: 1990, skills: [21051, 21052, 19121, 19122] },
  wing: { race: 1985, skills: [14358, 14359, 21049, 21050] },
  god: { race: 1999, skills: [21053, 14361, 19124, 21054] },
  /** 加比星系's 加比, made by 神之创世 (its own learnset). */
  gabi: { race: 1826, skills: [] as number[] },
};

export interface CreateWorldRec {
  /** The 考验 passed (bit n: 考验 n). */
  i?: number;
  /** The days signed, and the last. */
  d?: number;
  signed?: string;
  /** Today's battles of each 考验. */
  day?: string;
  a?: number[];
}

export interface CreateWorldOwner extends PetOwner {
  xingbi?: number;
  items?: Record<string, Record<string, number>>;
  createWorld?: CreateWorldRec;
}

export interface CreateWorldDeps {
  load(ctx: XtContext): Promise<CreateWorldOwner>;
  save(o: PetOwner): Promise<void>;
  today(): string;
  teamOf?(name: string): { members: string[] } | undefined;
}

const FOES = [CREATE_WORLD.courage, CREATE_WORLD.wisdom, CREATE_WORLD.dream, CREATE_WORLD.light, CREATE_WORLD.wing, CREATE_WORLD.god];

/** The foes' battle-row skills on the battle's 亚比. */
function arm(pets: { race: number; skills: unknown[] }[], t: PetTables): void {
  for (const p of pets) {
    const g = FOES.find((f) => f.race === p.race);
    if (g) p.skills = g.skills.map((id) => skillOf(t, id));
  }
}

const send = (ctx: XtContext, msgs: Msg[]) => {
  for (const [c, b] of msgs) ctx.reply(b, c);
};

export function installCreateWorld(world: World, deps: CreateWorldDeps): void {
  const G = CREATE_WORLD;
  const rec = (o: CreateWorldOwner): CreateWorldRec => {
    const r = (o.createWorld ??= {});
    if (r.day !== deps.today()) {
      r.day = deps.today();
      r.a = [0, 0, 0, 0];
    }
    return r;
  };
  const passed = (r: CreateWorldRec, n: number) => ((r.i ?? 0) >> n) & 1;
  /** Whether 考验 n is open: 2 after 0 and 1, 3 after 2. */
  const open = (r: CreateWorldRec, n: number) => (n === 2 ? passed(r, 0) && passed(r, 1) : n === 3 ? passed(r, 2) : 1);
  /** 考验 n passed: its bit; the last, 洪荒星灵's egg. */
  const pass = (o: CreateWorldOwner, n: number): Msg[] => {
    const r = rec(o);
    if (passed(r, n)) return [];
    r.i = (r.i ?? 0) | (1 << n);
    return n === 3 ? eggNow(o, G.egg) : [];
  };
  /** A battle of 考验 n begun: refused words, or counted. */
  const begin = (o: CreateWorldOwner, n: number): string | undefined => {
    const r = rec(o);
    if (!open(r, n)) return n === 3 ? "只有通过光与翼之力才能开启噢！" : "只有通过加比的考验和创世之战才能开启噢！";
    if (G.daily[n] && (r.a?.[n] ?? 0) >= G.daily[n]) return "你今天的挑战次数已经用完了哦！";
    (r.a ??= [0, 0, 0, 0])[n] = (r.a[n] ?? 0) + 1;
    return undefined;
  };

  world.xt(`${H}.140321Original_panel`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    await deps.save(o);
    ctx.reply({ i: r.i ?? 0, d: r.d ?? 0, s: r.signed === deps.today() ? 1 : 0, a: (r.a ?? [0, 0, 0, 0]).slice() }, "140321Original_panel");
  });
  world.xt(`${H}.140321Original_sign`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if (r.signed === deps.today() || passed(r, 0) || (r.d ?? 0) >= G.signDays) return ctx.reply({ d: 0 }, "140321Original_sign");
    r.signed = deps.today();
    r.d = (r.d ?? 0) + 1;
    if (r.d >= G.signDays) pass(o, 0);
    await deps.save(o);
    ctx.reply({ d: r.d }, "140321Original_sign");
  });
  world.xt(`${H}.140321Original_buy`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const n = Number(ctx.params.i) | 0;
    const price = G.prices[n];
    if (price === undefined || passed(r, n) || !open(r, n)) return ctx.reply({ r: 0 }, "140321Original_buy");
    if ((o.xingbi ?? 0) < price) return ctx.reply({ r: -1 }, "140321Original_buy");
    o.xingbi = (o.xingbi ?? 0) - price;
    const msgs = pass(o, n);
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    send(ctx, msgs);
    ctx.reply({ r: 1 }, "140321Original_buy");
  });

  // 创世之战 (i 1): a team's, or a player's alone, 创世星灵 and its 加比 together.
  addTeamFight(world, "handler:140321Original", async (ctx, owner, t): Promise<TeamSpec | string | null> => {
    if (Number(ctx.params.i) !== 1) return null;
    const o = owner as CreateWorldOwner;
    const no = begin(o, 1);
    if (no) return no;
    await deps.save(o);
    return {
      foes: [
        { race: G.god.race, level: G.level },
        { race: G.gabi.race, level: G.level },
      ],
      asked: G.god.race,
      solo: true,
      adjust: (b: Battle) => arm((b.all ?? []).filter((f) => f.slot === 1).map((f) => f.pet), t),
      onWin: (w) => pass(w as CreateWorldOwner, 1),
    };
  });
  // 加比的考验 (0), 光与翼之力 (2) and 星灵 (3): alone.
  addHandlerFight(world, "140321Original", async (ctx, owner, t) => {
    const o = owner as CreateWorldOwner;
    const n = Number(ctx.params.i) | 0;
    if (n !== 0 && n !== 2 && n !== 3) return "这只亚比还不能对战哦！";
    const no = begin(o, n);
    if (no) return no;
    await deps.save(o);
    const line = n === 0 ? [G.courage, G.wisdom, G.dream] : n === 2 ? [G.light, G.wing] : [G.god];
    return {
      race: line[0].race,
      level: G.level,
      team: line.slice(1).map((f) => ({ race: f.race, level: G.level })),
      adjust: (b: Battle) => arm([b.wild.pet, ...(b.foes ?? [])], t),
      onWin: (w: PetOwner) => pass(w as CreateWorldOwner, n),
    };
  });
}
