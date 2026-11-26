// 莓子的机关大作战 (July 2014: "击退入侵的敌人，我就加入你的亚比队伍啦！") for the 2013 server, on its
// panel (activityres/activity140718/meizi/meizipanel, opened by 天启神界's btnMeiZi), its game
// (meizigame: 莓子's four 机关 against the waves) and HolidayExtension:
//   MGF-140718_p {}    -> {l, c, fp}   the day's free games left, the most waves beaten (the 5, 10 and
//        15 marks), 莓子's egg taken
//   MGF-140718_e {}    -> {r}   a free game begun (true; false none left)
//   MGF-140718_be {}   -> {r}   a game for 5 星币 (1; 101 星币不足)
//   MGF-140718_s {c}   -> {bn}   a game over, c waves beaten: the marks reached the first time give
//        高级摇摇果实 (5) and 莓子's egg (15, of 小莓 2181)
// The 2013 server is lost. RECONSTRUCTED: three free games a day; a game counted when it begins; the
// marks' 奖励 given once each. Lost: the 10 waves' 速度学习力果 and, after the egg, the 15 waves'
// 珍奇强化星砂 (in no table of 2013).

import type { PetOwner } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";
const C = "MGF-140718";

export const MEIZI = { free: 3, price: 5, maxWaves: 15, fruit: 664, egg: 2181, marks: [5, 10, 15] };

export interface MeiZiRec {
  day?: string;
  played?: number;
  best?: number;
  /** A game begun and not yet ended. */
  open?: boolean;
  egg?: boolean;
}
export interface MeiZiOwner extends PetOwner {
  items?: Record<string, Record<string, number>>;
  xingbi?: number;
  meizi?: MeiZiRec;
}
export interface MeiZiDeps {
  load(ctx: XtContext): Promise<MeiZiOwner>;
  save(o: PetOwner): Promise<void>;
  today(): string;
}

export function installMeiZi(world: World, deps: MeiZiDeps): void {
  const rec = (o: MeiZiOwner) => {
    const r = (o.meizi ??= {});
    if (r.day !== deps.today()) {
      r.day = deps.today();
      r.played = 0;
    }
    return r;
  };
  const left = (r: MeiZiRec) => Math.max(0, MEIZI.free - (r.played ?? 0));

  world.xt(`${H}.${C}_p`, async (ctx) => {
    const r = rec(await deps.load(ctx));
    ctx.reply({ l: left(r), c: r.best ?? 0, fp: !!r.egg }, `${C}_p`);
  });
  world.xt(`${H}.${C}_e`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if (left(r) <= 0) return ctx.reply({ r: false }, `${C}_e`);
    r.played = (r.played ?? 0) + 1;
    r.open = true;
    await deps.save(o);
    ctx.reply({ r: true }, `${C}_e`);
  });
  world.xt(`${H}.${C}_be`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    if ((o.xingbi ?? 0) < MEIZI.price) return ctx.reply({ r: 101 }, `${C}_be`);
    o.xingbi = (o.xingbi ?? 0) - MEIZI.price;
    r.open = true;
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    ctx.reply({ r: 1 }, `${C}_be`);
  });
  world.xt(`${H}.${C}_s`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const bn: { type: number; id: number; num: number }[] = [];
    if (r.open) {
      r.open = false;
      const c = Math.max(0, Math.min(MEIZI.maxWaves, Math.trunc(Number(ctx.params.c) || 0)));
      const was = r.best ?? 0;
      if (c > was) r.best = c;
      if (was < MEIZI.marks[0] && c >= MEIZI.marks[0]) {
        const b = ((o.items ??= {})["2"] ??= {});
        b[String(MEIZI.fruit)] = Math.min(9999, (b[String(MEIZI.fruit)] ?? 0) + 1);
        bn.push({ type: 2, id: MEIZI.fruit, num: 1 });
        ctx.reply({ amount: `2_${MEIZI.fruit}_0_1` }, "onAmountUpdated");
      }
      if (c >= MEIZI.marks[2] && !r.egg) {
        r.egg = true;
        for (const [cmd, b] of eggNow(o, MEIZI.egg)) ctx.reply(b, cmd);
        bn.push({ type: 5, id: MEIZI.egg, num: 1 });
      }
      await deps.save(o);
    }
    ctx.reply({ bn }, `${C}_s`);
  });
}
