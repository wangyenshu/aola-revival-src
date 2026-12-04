// 时空巨龙 (June 2014, 深海秘境: activityres/activity140627/spacetimedragon) for the 2013 server. "战胜时空巨龙，即可获得
// 【时空巨龙】亚比蛋": three 碎片 first, each its holder's, then 时空巨龙 itself, in turn; each passed by a win or for
// 星币 (58, 88, 128, 198: "可利用星币的强大力量帮你战胜…"):
//   火之碎片: 狂战巨人 ("与小黑和夏洛克组队进入挑战狂战巨人")
//   木之碎片: 神盾巨人 ("与球球小黑组队挑战神盾巨人")
//   水之碎片: 数码巨人 ("进入挑战数码巨人")
//   时空巨龙: five tries a day ("今天剩余挑战次数 /5"); its win, the egg (时空龙, 2143)
// The 巨人祝福 of each 碎片's battle: "获得【狂战巨人】激活挑战祝福" (and 神盾巨人, 数码巨人): 攻击, 特攻, 防御, 特防, 体力, 速度
// +100 for whoever has that 巨人.
//   HolidayExtension 140627STD_panel {} -> {lt, b, p}   时空巨龙's tries left today, the three 祝福 (the 巨人 had: any
//        form, bag or 仓库), the 碎片 passed (0–4)
//   HolidayExtension 140627STD_buypass {i} -> {r}   the next one passed for 星币: 1, 101 星币不足
//   54_22 {type: 99, handler "140627STD_f", i}   its battle (the first two a team's, with the panel's partners)
//
// The 2013 server is lost. RECONSTRUCTED: the levels (all 100, the partners too); a try of 时空巨龙 counted as its battle
// begins.

import { addHandlerFight, addTeamFight, type Battle, type Msg, type StatKey } from "./battle.ts";
import { speciesOf, type PetOwner, type PetTables } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { TeamSpec } from "./teambattle.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";
const C = "140627STD";

export const SPACETIME_DRAGON = {
  race: 2144,
  egg: 2143,
  level: 100,
  tries: 5,
  prices: [58, 88, 128, 198],
  /** The three 碎片's holders, each with the partners the panel names. */
  seals: [
    { race: 2119, partners: [{ name: "小黑", race: 2105 }, { name: "夏洛克", race: 2141 }] },
    { race: 2116, partners: [{ name: "球球小黑", race: 2117 }] },
    { race: 2130, partners: [] as { name: string; race: number }[] },
  ],
  blessing: { stats: ["atk", "satk", "def", "sdef", "spd"] as StatKey[], delta: 100, hp: 100 },
};

export interface SpacetimeDragonRec {
  p?: number;
  day?: string;
  used?: number;
}

export interface SpacetimeDragonOwner extends PetOwner {
  xingbi?: number;
  items?: Record<string, Record<string, number>>;
  spacetimeDragon?: SpacetimeDragonRec;
}

export interface SpacetimeDragonDeps {
  load(ctx: XtContext): Promise<SpacetimeDragonOwner>;
  save(o: PetOwner): Promise<void>;
  tables(): Promise<PetTables>;
  today(): string;
}

const rec = (o: SpacetimeDragonOwner) => (o.spacetimeDragon ??= {});
const send = (ctx: XtContext, msgs: Msg[]) => {
  for (const [c, b] of msgs) ctx.reply(b, c);
};

/** Has the player a 亚比 of the 巨人's line (its first form, itself, its 大 form; bag or 仓库)? */
function hasGiant(t: PetTables, o: SpacetimeDragonOwner, race: number): boolean {
  const line = new Set<number>([race]);
  for (const x of (speciesOf(t, race)?.evo ?? "").split("#")) if (Number(x.split("-")[1]) > 0) line.add(Number(x.split("-")[1]));
  const big = Object.entries(t.pm.species).find(([, s]) => s.n === `大${speciesOf(t, race)?.n}`)?.[0];
  if (big) line.add(Number(big));
  return [...(o.pets ?? []), ...(o.storage ?? [])].some((p) => line.has(p.race));
}

export function installSpacetimeDragon(world: World, deps: SpacetimeDragonDeps): void {
  const S = SPACETIME_DRAGON;
  const left = (r: SpacetimeDragonRec) => Math.max(0, S.tries - (r.day === deps.today() ? (r.used ?? 0) : 0));
  /** A 碎片 (or 时空巨龙) passed: the last brings the egg. */
  const pass = (o: SpacetimeDragonOwner, i: number): Msg[] => {
    const r = rec(o);
    if ((r.p ?? 0) !== i) return [];
    r.p = i + 1;
    return i === 3 ? eggNow(o, S.egg) : [];
  };
  const blessed = (t: PetTables, o: SpacetimeDragonOwner, i: number) => (i < 3 ? hasGiant(t, o, S.seals[i].race) : false);
  const bless = (b: Battle) => void (b.bagUp = [[{ stats: S.blessing.stats, delta: S.blessing.delta, flat: true, hp: S.blessing.hp }]]);

  world.xt(`${H}.${C}_panel`, async (ctx) => {
    const o = await deps.load(ctx);
    const t = await deps.tables();
    const r = rec(o);
    ctx.reply({ lt: left(r), b: S.seals.map((_, i) => blessed(t, o, i)), p: r.p ?? 0 }, `${C}_panel`);
  });
  world.xt(`${H}.${C}_buypass`, async (ctx) => {
    const o = await deps.load(ctx);
    const i = Number(ctx.params.i) | 0;
    if ((rec(o).p ?? 0) !== i || i > 3) return ctx.reply({ r: 0 }, `${C}_buypass`);
    if ((o.xingbi ?? 0) < S.prices[i]) return ctx.reply({ r: 101 }, `${C}_buypass`);
    o.xingbi = (o.xingbi ?? 0) - S.prices[i];
    const msgs = pass(o, i);
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    send(ctx, msgs);
    ctx.reply({ r: 1 }, `${C}_buypass`);
  });

  // The 碎片 with partners: the player and the panel's partners against the 巨人.
  addTeamFight(world, `handler:${C}_f`, async (ctx, owner, t): Promise<TeamSpec | string | null> => {
    const o = owner as SpacetimeDragonOwner;
    const i = Number(ctx.params.i) | 0;
    const seal = S.seals[i];
    if (!seal || !seal.partners.length || (rec(o).p ?? 0) !== i) return null;
    const good = blessed(t, o, i);
    return {
      foes: [{ race: seal.race, level: S.level }],
      asked: seal.race,
      partners: () => seal.partners.map((p) => ({ name: p.name, pets: [{ race: p.race, level: S.level }] })),
      adjust: good ? bless : undefined,
      onWin: (w) => pass(w as SpacetimeDragonOwner, i),
    };
  });
  addHandlerFight(world, `${C}_f`, async (ctx, owner, t) => {
    const o = owner as SpacetimeDragonOwner;
    const r = rec(o);
    const i = Number(ctx.params.i) | 0;
    if (i < 0 || i > 3) return "这个挑战现在还不能进行哦！";
    if ((r.p ?? 0) > i) return "你已经通过这个挑战了哦！";
    if ((r.p ?? 0) < i) return "先完成前面的挑战吧！";
    if (i === 3) {
      if (left(r) <= 0) return "今天的挑战次数已经用完了，明天再来吧！";
      if (r.day !== deps.today()) {
        r.day = deps.today();
        r.used = 0;
      }
      r.used = (r.used ?? 0) + 1;
      await deps.save(o);
    }
    const good = blessed(t, o, i);
    return {
      race: i === 3 ? S.race : S.seals[i].race,
      level: S.level,
      adjust: good ? bless : undefined,
      onWin: (w: PetOwner) => pass(w as SpacetimeDragonOwner, i),
    };
  });
}
