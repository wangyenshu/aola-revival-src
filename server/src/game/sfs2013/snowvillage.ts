// 雪人村落 and 雪人祭坛 of the 上古神殿 (2012; the era scenes temple13 and temple15) for the 2013 server:
// 雪地探宝 (game/digtreasure, era), 雪人跳舞's 魔力星星 (game/beardance) and the 召唤英雄亚比 of 雪人祭坛
// (whitetiger/snowmanpet, the upload of 2024, and its films whitetiger/snowmanpetres1–4). The 2012 server is lost.
//
//   PeriodicActiveExtension 91_24 {t}   -> 91_24 {res}   a 铲子 bought (t 1 铁铲子 300 晶币, 2 银铲子 1200 晶币, 3 金铲子
//        3 星币: its ConfirmPanel's prices); res "n:item;n:item;…" what each dig of it finds, given at once
//   PeriodicActiveExtension 91_25 {}    -> 91_25 {}      the 铲子 worn out (nothing more)
//   PeriodicActiveExtension 91_26 {st, num} -> 91_26 {res}   熔铸灵石: "3个碎片熔铸出1个" (st 1 黄, 2 红, 3 紫)
//   PeriodicActiveExtension 91_29 {num} -> 91_29 {res}   雪人跳舞 won: 2 魔力星星 (441)
//   PeriodicActiveExtension 91_27 {t}   -> 91_27 {res}   召唤英雄亚比 for its 召唤条件: t 3 冰山修罗 (40 魔力星星, 20 红灵石),
//        1 雪精灵 (5, 5 黄灵石), 2 冰晶女巫 (20, 10 黄灵石), 4 冰蝠侠 (100, 20 紫灵石)
//
// RECONSTRUCTED: what the 铲子 dig ("越好的铲子能挖到越深的雪地里，深层雪地里的灵石更珍贵哦！": 铁 3 digs, 银 4, 金 5;
// a whole 灵石 one dig in six, three and two, else a 碎片), the summoned 亚比's level (1).

import type { Msg } from "./battle.ts";
import type { PetOwner } from "./pets.ts";
import type { World, XtContext } from "./server.ts";

const P = "PeriodicActiveExtension";
const ITEM = "2";

export const SNOW = {
  stars: 441,
  /** 黄, 红, 紫: the 碎片 and the 灵石. */
  shards: [438, 439, 440],
  stones: [435, 436, 437],
  shovels: {
    1: { score: 300, digs: 3, whole: 1 / 6 },
    2: { score: 1200, digs: 4, whole: 1 / 3 },
    3: { xingbi: 3, digs: 5, whole: 1 / 2 },
  } as Record<number, { score?: number; xingbi?: number; digs: number; whole: number }>,
  starsPerDance: 2,
  /** By 91_27's t: the 亚比 and its 召唤条件 [item, num]. */
  heroes: {
    3: { race: 621, need: [[441, 40], [436, 20]] },
    1: { race: 619, need: [[441, 5], [435, 5]] },
    2: { race: 620, need: [[441, 20], [435, 10]] },
    4: { race: 622, need: [[441, 100], [437, 20]] },
  } as Record<number, { race: number; need: [number, number][] }>,
  heroLevel: 1,
};

export interface SnowOwner extends PetOwner {
  items?: Record<string, Record<string, number>>;
  score?: number;
  xingbi?: number;
}
export interface SnowDeps {
  load(ctx: XtContext): Promise<SnowOwner>;
  save(o: PetOwner): Promise<void>;
  rng(): number;
  givePet(o: SnowOwner, race: number, level: number): Promise<Msg[]>;
}

export function installSnowVillage(world: World, deps: SnowDeps): void {
  const bag = (o: SnowOwner) => ((o.items ??= {})[ITEM] ??= {});
  const have = (o: SnowOwner, id: number) => bag(o)[String(id)] ?? 0;
  const change = (o: SnowOwner, id: number, n: number): Msg => {
    const left = have(o, id) + n;
    if (left > 0) bag(o)[String(id)] = left;
    else delete bag(o)[String(id)];
    return ["onAmountUpdated", { amount: `${ITEM}_${id}_0_${n}` }];
  };
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [c, b] of msgs) ctx.reply(b, c);
  };

  world.xt(`${P}.91_24`, async (ctx) => {
    const o = await deps.load(ctx);
    const t = Number(ctx.params.t);
    const s = SNOW.shovels[t];
    if (!s || (s.score && (o.score ?? 0) < s.score) || (s.xingbi && (o.xingbi ?? 0) < s.xingbi)) return ctx.reply({ res: "" }, "91_24");
    const msgs: Msg[] = [];
    if (s.score) {
      o.score = (o.score ?? 0) - s.score;
      msgs.push(["onScoreUpdated", { score: o.score }]);
    } else if (s.xingbi) {
      o.xingbi = (o.xingbi ?? 0) - s.xingbi;
      msgs.push(["onXingBiUpdate", { xingbi: o.xingbi }]);
    }
    const found: number[] = [];
    for (let i = 0; i < s.digs; i++) {
      const colour = Math.min(2, Math.floor(deps.rng() * 3));
      found.push(deps.rng() < s.whole ? SNOW.stones[colour] : SNOW.shards[colour]);
    }
    for (const id of found) msgs.push(change(o, id, 1));
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: found.map((id, i) => `${i}:${id}`).join(";") }, "91_24");
  });

  world.xt(`${P}.91_25`, (ctx) => ctx.reply({}, "91_25"));

  world.xt(`${P}.91_26`, async (ctx) => {
    const o = await deps.load(ctx);
    const st = Number(ctx.params.st);
    const num = Math.max(0, Math.trunc(Number(ctx.params.num) || 0));
    const i = st - 1;
    if (!SNOW.shards[i] || !num || have(o, SNOW.shards[i]) < num * 3) return ctx.reply({ res: false }, "91_26");
    const msgs = [change(o, SNOW.shards[i], -num * 3), change(o, SNOW.stones[i], num)];
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: true }, "91_26");
  });

  world.xt(`${P}.91_29`, async (ctx) => {
    const o = await deps.load(ctx);
    const n = Math.max(0, Math.min(SNOW.starsPerDance, Math.trunc(Number(ctx.params.num) || 0)));
    if (!n) return ctx.reply({ res: false }, "91_29");
    const msg = change(o, SNOW.stars, n);
    await deps.save(o);
    send(ctx, [msg]);
    ctx.reply({ res: true }, "91_29");
  });

  world.xt(`${P}.91_27`, async (ctx) => {
    const o = await deps.load(ctx);
    const h = SNOW.heroes[Number(ctx.params.t)];
    if (!h || h.need.some(([id, n]) => have(o, id) < n)) return ctx.reply({ res: false }, "91_27");
    const msgs = h.need.map(([id, n]) => change(o, id, -n));
    msgs.push(...(await deps.givePet(o, h.race, SNOW.heroLevel)));
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: true }, "91_27");
  });
}
