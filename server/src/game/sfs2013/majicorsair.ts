// 麻吉号 (May 2013) for the 2013 server: 斑比 of 麻吉海盗船 and its three forms, and the bosses of
// the three cities, each won for its 亚比蛋.
//
// 斑比 (activityres/activity130502/banbi: banbimainpanel, howtogetbanbi, eat, mask, fury,
// evolution; 麻吉海盗船), HolidayExtension:
//
//   BanBi_1 {}   -> {got}    斑比亚比蛋 (1556) taken ("免费领取一只斑比")
//   BanBi_2 {}   -> {suc}    斑比亚比蛋, once
//   The evolutions (BanbiEvolutionManager; a 斑比 of the bag, petId): BanBi_6 / 9 / 14 {petId} ->
//        {suc} into 吃货斑比 (1557) / 假面斑比 (1558) / 狂暴斑比 (1559), once each form's task is done;
//        BanBi_10 / 11 {petId} -> {res} the same for 80 星币 (吃货, 假面: "花费80星币可以直接进化")
//   吃货斑比 (eat/banbieatmain): BanBi_3 {} -> {flag, info}   flag 1 evolved, 2 / 4 / 8 the 套餐 A / B / C
//        made, 16 the 福利 taken; info the three machines' dishes (饮料, 主食, 小吃: 0 none, 1–3);
//        BanBi_5 {} -> {suc, bn}   the 福利: 10 美食币 (item 768: 1 星币 each in the shop), once;
//        BanBi_4 {id} -> {res, id, stuff[, bn]}   a 美食币 into machine id: its dish (1–3, by chance);
//        the three alike, a 套餐 (西式 1, 中式 2, 日式 3) and its prize (西式 1000 经验, 日式 500 晶币;
//        中式's "? ×2" is lost: nothing), the machines empty again
//   假面斑比 (mask/maskbanbipanel, maskbanbigame): BanBi_16 {} -> {f}   斑比 with the player;
//        BanBi_17 / 19 {} -> {suc}   take 斑比 along (a 斑比 in the bag) / leave it; BanBi_7 {} ->
//        {evolved, times, cd, left}   the 赞美 (10 to evolve), the seconds 斑比 rests, the 营救 left
//        today; BanBi_18 {} -> {suc}   an 营救 done (天空大陆, 雏菊平原, 内海之域 in turn: the game of
//        maskbanbigame): one 赞美; BanBi_8 {num} -> {res}   num minutes of rest less, 1 星币 each
//   狂暴斑比 (fury/furybanbi): BanBi_12 {} -> {st, left}   0 to beat, 1 beaten, 2 evolved; tries left
//        today (5); BanBi_13 {} -> {res}   a try more for 5 星币, the fight at once; 54_22 {type: 99,
//        handler: "BanBi"}   斑比, then 狂暴斑比 ("打败斑比后，斑比会发怒，变身狂暴斑比"); BanBi_15 {} ->
//        {res}   狂暴斑比亚比蛋 (1559) for 120 星币
//
// 战武罗德降临 (activityres/activity130509/luode: main, game; 樱之刀剑城), HolidayExtension:
//
//   130510roder_panel {}        -> {fight, buff}   the two 分身 beaten (一刀 1, 三刀 2) and the 刀 forged
//        (天炎刀 1, 鬼斩刀 2, 破魂刀 4)
//   130510roder_sword {index}   -> {res}   a 刀 forged, after the panel's game: its materials taken
//        (Config.SWORD_MATERIAL: 天炎刀 闪电石 1, 热能雾 2, 电火石 2; 鬼斩刀 金砂 2, 魔化铜 2, 金块 1;
//        破魂刀 S金属 2, S合金 1, 数据流 2), res 1
//   130510roder_buy {index}     -> {res}   a 分身 beaten for 星币 (一刀 60, 三刀 100: "确定要花费60星币
//        战胜它吗？"); 1, or 101 星币 short
//   54_22 {type: 99, handler: "130510roder", index}   the 分身 (战武罗德 1561); each 刀 forged raises
//        the player's 亚比 a level at the start ("天炎刀 加攻击和特攻各1等级", "鬼斩刀 攻击+1、特防+1、
//        命中+1、暴击+1", 破魂刀 特攻, 防御, 速度 and 闪避). Both beaten: 罗德亚比蛋 (1560: "战胜它的两个
//        分身，就能获得它！")
//
// 钢炮奥斯卡 (activityres/activity130516/oscarfihgt: oscarfightpanel; 钢之枪炮城), HolidayExtension:
//
//   130517Franky_panel {}   -> {franky, buff}   beaten; the weapon drawn (0 none, 1 擎天炮, 2 镭射枪,
//        3 震雷锤, 4 风火轮: "先抽取武器，获得战斗增益，才能挑战它！")
//   130517Franky_again {}   -> {buff}   a weapon drawn (再来一次: drawn again)
//   130517Franky_buy {}     -> {res}    beaten for 160 星币
//   54_22 {type: 99, handler: "130517Franky"}   钢炮奥斯卡 (1573), the weapon's 能力 added to the
//        player's 亚比 (擎天炮 攻击 +180, 特攻 +180; 镭射枪 体力 +250, 速度 +200; 震雷锤 体力 +200, 防御
//        +150; 风火轮 防御 +200, 特防 +200: OFConfig). Beaten: 奥斯卡亚比蛋 (1572)
//
// 旋风桑吉 (activityres/activity130523/fightsangji: fsjpanel; 居酒美食城), HolidayExtension:
//
//   SangJi_1 {}   -> {arr: [tries today, beaten, bought]}   5 tries a day ("今日剩余挑战次数")
//   SangJi_2 {}   -> {res}   桑吉亚比蛋 (1585) for 160 星币, once
//   SangJi_3 {}   -> {res}   one try more for 5 星币 ("使用5星币可再次挑战旋风桑吉"), the fight at once
//   54_22 {type: 99, handler: "SanJi"}   旋风桑吉 (1586): after its 15th round it 秒杀s ("第15回合末
//        做出至尊旋风料理，吃完后进入秒杀状态，释放旋风霹雳腿秒杀一切！"): the player's 亚比 out falls at
//        each round's end from the 16th. Beaten: 桑吉亚比蛋, once
//
// The 2013 server is lost. RECONSTRUCTED: the bosses' levels (分身 Lv60 and Lv70, 钢炮奥斯卡 and
// 旋风桑吉 Lv70, 斑比 Lv60 and 狂暴斑比 Lv80), that the eggs are given once each (a win or the 星币),
// that a weapon may be drawn again for nothing and stays until 奥斯卡 is beaten, that a try bought is
// kept until it is used; 吃货斑比's 福利 (10 美食币), the dishes by chance, the 套餐's prizes each
// time one is made, the 美食币's 1 星币; 假面斑比's 5 营救 a day and 10 minutes' rest
// after each, and that 斑比 taken along is not shown following the player; that each form is
// evolved into once.

import { addHandlerFight, gainExp, type Battle, type Msg } from "./battle.ts";
import { followVar, type PetOwner, type PetRecord, type PetTables } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";

export const RODER = {
  egg: 1560,
  race: 1561,
  levels: [60, 70],
  prices: [60, 100],
  swords: [
    [[93, 1], [92, 2], [40, 2]],
    [[41, 2], [84, 2], [87, 1]],
    [[122, 2], [124, 1], [123, 2]],
  ],
  /** The levels each 刀 raises (天炎刀, 鬼斩刀, 破魂刀). */
  stages: [
    ["atk", "satk"],
    ["atk", "sdef", "acc", "crit"],
    ["satk", "def", "spd", "eva"],
  ] as const,
};
export const OSCAR = {
  egg: 1572,
  race: 1573,
  level: 70,
  price: 160,
  /** Each weapon's 能力 (the battle's stats: 体力 攻击 防御 特攻 特防 速度). */
  weapons: [
    [[1, 180], [3, 180]],
    [[0, 250], [5, 200]],
    [[0, 200], [2, 150]],
    [[2, 200], [4, 200]],
  ],
};
export const SANJI = { egg: 1585, race: 1586, level: 70, daily: 5, eggPrice: 160, tryPrice: 5, deadline: 15 };
export const BANBI = {
  race: 1556,
  /** The forms: 吃货斑比, 假面斑比, 狂暴斑比. */
  forms: [1557, 1558, 1559],
  evoPrice: 80,
  coin: 768,
  welfare: 10,
  /** The 套餐's prizes (西式 1000 经验 for the first 亚比, 中式 lost, 日式 500 晶币: the panel's). */
  menus: [{ exp: 1000 }, {}, { coins: 500 }] as { exp?: number; coins?: number }[],
  mask: { need: 10, daily: 5, restS: 600 },
  fury: { level: 60, rage: { race: 1559, level: 80 }, daily: 5, tryPrice: 5, eggPrice: 120 },
};
/** 美食币: 1 星币 in the shop (MaterialExtension.buyMaterial), the row as the server's table has it. */
export const MAJI_ITEM_ROWS: Record<string, [number, number, number, number, number, string]> = {
  "768": [0, 0, 1, 9999, 0, "美食币"],
};

export interface MajiRec {
  roder?: { fight?: number; buff?: number; egg?: boolean };
  oscar?: { won?: boolean; buff?: number };
  sanji?: { day?: string; used?: number; paid?: number; won?: boolean; bought?: boolean };
  banbi?: {
    egg?: boolean;
    eat?: { flag?: number; info?: number[] };
    mask?: { follow?: boolean; times?: number; rest?: number; day?: string; used?: number; evolved?: boolean };
    fury?: { st?: number; day?: string; used?: number; paid?: number };
  };
}
export interface MajiOwner extends PetOwner {
  items?: Record<string, Record<string, number>>;
  xingbi?: number;
  score?: number;
  followPet?: number;
  maji?: MajiRec;
}
export interface MajiDeps {
  load(ctx: XtContext): Promise<MajiOwner>;
  save(o: MajiOwner): Promise<void>;
  today(): string;
  now?(): number;
  tables?(): Promise<PetTables>;
  rng?: () => number;
}

const bag = (o: MajiOwner) => ((o.items ??= {})["2"] ??= {});

export function installMajiCorsair(world: World, deps: MajiDeps): void {
  const rng = deps.rng ?? Math.random;
  const rec = (o: MajiOwner) => (o.maji ??= {});
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [c, b] of msgs) ctx.reply(b, c);
  };
  /** 星币 taken: false when there are not enough. */
  const pay = (ctx: XtContext, o: MajiOwner, n: number) => {
    if ((o.xingbi ?? 0) < n) return false;
    o.xingbi = (o.xingbi ?? 0) - n;
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    return true;
  };

  // ------------------------------------------------------------ 斑比
  const now = () => deps.now?.() ?? Date.now();
  const banbi = (o: MajiOwner) => (rec(o).banbi ??= {});
  const hasBanbi = (o: MajiOwner) => (o.pets ?? []).some((p) => p.race === BANBI.race);
  /** The player's 斑比 petId into form f (0 吃货, 1 假面, 2 狂暴): the pet, or undefined. */
  const evolve = (ctx: XtContext, o: MajiOwner, petId: number, f: number): PetRecord | undefined => {
    const pet = o.pets?.find((p) => p.id === petId);
    if (!pet || pet.race !== BANBI.race) return undefined;
    pet.race = BANBI.forms[f];
    if (o.followPet === pet.id) world.setUserVarOnce(ctx.session, "p", followVar(pet));
    return pet;
  };
  world.xt(`${H}.BanBi_1`, async (ctx) => {
    ctx.reply({ got: !!banbi(await deps.load(ctx)).egg }, "BanBi_1");
  });
  world.xt(`${H}.BanBi_2`, async (ctx) => {
    const o = await deps.load(ctx);
    const b = banbi(o);
    if (b.egg) return ctx.reply({ suc: false }, "BanBi_2");
    b.egg = true;
    const msgs = eggNow(o, BANBI.race);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ suc: true }, "BanBi_2");
  });

  // 吃货斑比
  const eat = (o: MajiOwner) => {
    const e = (banbi(o).eat ??= {});
    e.info ??= [0, 0, 0];
    return e;
  };
  const MENUS_DONE = 2 | 4 | 8;
  world.xt(`${H}.BanBi_3`, async (ctx) => {
    const e = eat(await deps.load(ctx));
    ctx.reply({ flag: e.flag ?? 0, info: e.info }, "BanBi_3");
  });
  world.xt(`${H}.BanBi_5`, async (ctx) => {
    const o = await deps.load(ctx);
    const e = eat(o);
    if ((e.flag ?? 0) & 16) return ctx.reply({ suc: false }, "BanBi_5");
    e.flag = (e.flag ?? 0) | 16;
    bag(o)[String(BANBI.coin)] = (bag(o)[String(BANBI.coin)] ?? 0) + BANBI.welfare;
    await deps.save(o);
    ctx.reply({ amount: `2_${BANBI.coin}_0_${BANBI.welfare}` }, "onAmountUpdated");
    ctx.reply({ suc: true, bn: [{ type: 2, id: BANBI.coin, num: BANBI.welfare }] }, "BanBi_5");
  });
  world.xt(`${H}.BanBi_4`, async (ctx) => {
    const o = await deps.load(ctx);
    const e = eat(o);
    const id = Number(ctx.params.id);
    const b = bag(o);
    if (!(id >= 0 && id < 3)) return ctx.reply({ res: 0, id }, "BanBi_4");
    if ((b[String(BANBI.coin)] ?? 0) < 1) return ctx.reply({ res: 2, id }, "BanBi_4");
    b[String(BANBI.coin)] -= 1;
    if (!b[String(BANBI.coin)]) delete b[String(BANBI.coin)];
    const stuff = 1 + Math.floor(rng() * 3);
    e.info![id] = stuff;
    const out: Record<string, unknown> = { res: 1, id, stuff };
    const msgs: Msg[] = [];
    if (e.info!.every((x) => x === stuff)) {
      const prize = BANBI.menus[stuff - 1];
      const bn: { type: number; id: number; num: number }[] = [];
      e.flag = (e.flag ?? 0) | (1 << stuff);
      e.info = [0, 0, 0];
      if (prize.coins) {
        o.score = (o.score ?? 0) + prize.coins;
        msgs.push(["onScoreUpdated", { score: o.score }]);
        bn.push({ type: 100, id: -1, num: prize.coins });
      }
      const pet = o.pets?.[0];
      if (prize.exp && pet && pet.level < 100 && deps.tables) {
        msgs.push(...gainExp(await deps.tables(), pet, prize.exp).msgs);
        bn.push({ type: 101, id: -1, num: prize.exp });
      }
      out.bn = bn;
    }
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ amount: `2_${BANBI.coin}_0_-1` }, "onAmountUpdated");
    ctx.reply(out, "BanBi_4");
  });

  // 假面斑比
  const mask = (o: MajiOwner) => {
    const m = (banbi(o).mask ??= {});
    if (m.day !== deps.today()) {
      m.day = deps.today();
      m.used = 0;
    }
    return m;
  };
  const restLeft = (m: { rest?: number }) => Math.max(0, Math.ceil(((m.rest ?? 0) - now()) / 1000));
  world.xt(`${H}.BanBi_16`, async (ctx) => {
    ctx.reply({ f: !!mask(await deps.load(ctx)).follow }, "BanBi_16");
  });
  world.xt(`${H}.BanBi_17`, async (ctx) => {
    const o = await deps.load(ctx);
    const m = mask(o);
    if (m.evolved || !hasBanbi(o)) return ctx.reply({ suc: false }, "BanBi_17");
    m.follow = true;
    await deps.save(o);
    ctx.reply({ suc: true }, "BanBi_17");
  });
  world.xt(`${H}.BanBi_19`, async (ctx) => {
    const o = await deps.load(ctx);
    mask(o).follow = false;
    await deps.save(o);
    ctx.reply({ suc: true }, "BanBi_19");
  });
  world.xt(`${H}.BanBi_7`, async (ctx) => {
    const m = mask(await deps.load(ctx));
    ctx.reply({ evolved: !!m.evolved, times: m.times ?? 0, cd: restLeft(m), left: Math.max(0, BANBI.mask.daily - (m.used ?? 0)) }, "BanBi_7");
  });
  world.xt(`${H}.BanBi_18`, async (ctx) => {
    const o = await deps.load(ctx);
    const m = mask(o);
    if (!m.follow || m.evolved || (m.times ?? 0) >= BANBI.mask.need || restLeft(m) > 0 || (m.used ?? 0) >= BANBI.mask.daily) {
      return ctx.reply({ suc: false }, "BanBi_18");
    }
    m.times = (m.times ?? 0) + 1;
    m.used = (m.used ?? 0) + 1;
    m.rest = now() + BANBI.mask.restS * 1000;
    await deps.save(o);
    ctx.reply({ suc: true }, "BanBi_18");
  });
  world.xt(`${H}.BanBi_8`, async (ctx) => {
    const o = await deps.load(ctx);
    const m = mask(o);
    const left = restLeft(m);
    const num = Math.max(0, Math.min(Math.ceil(left / 60), Math.trunc(Number(ctx.params.num) || 0)));
    if (num <= 0) return ctx.reply({ res: 0 }, "BanBi_8");
    if (!pay(ctx, o, num)) return ctx.reply({ res: 101 }, "BanBi_8");
    m.rest = Math.max(now(), (m.rest ?? 0) - num * 60_000);
    await deps.save(o);
    ctx.reply({ res: 1 }, "BanBi_8");
  });

  // 狂暴斑比
  const fury = (o: MajiOwner) => {
    const f = (banbi(o).fury ??= {});
    if (f.day !== deps.today()) {
      f.day = deps.today();
      f.used = 0;
    }
    return f;
  };
  world.xt(`${H}.BanBi_12`, async (ctx) => {
    const f = fury(await deps.load(ctx));
    ctx.reply({ st: f.st ?? 0, left: Math.max(0, BANBI.fury.daily - (f.used ?? 0)) }, "BanBi_12");
  });
  world.xt(`${H}.BanBi_13`, async (ctx) => {
    const o = await deps.load(ctx);
    const f = fury(o);
    if (f.st) return ctx.reply({ res: 0 }, "BanBi_13");
    if (!pay(ctx, o, BANBI.fury.tryPrice)) return ctx.reply({ res: 101 }, "BanBi_13");
    f.paid = (f.paid ?? 0) + 1;
    await deps.save(o);
    ctx.reply({ res: 1 }, "BanBi_13");
  });
  addHandlerFight(world, "BanBi", async (_ctx, owner) => {
    const o = owner as MajiOwner;
    const f = fury(o);
    if (f.st) return "你已经成功战胜了狂暴斑比！";
    if ((f.used ?? 0) < BANBI.fury.daily) f.used = (f.used ?? 0) + 1;
    else if ((f.paid ?? 0) > 0) f.paid! -= 1;
    else return "今天的挑战次数已经用完了！";
    await deps.save(o);
    return {
      race: BANBI.race,
      level: BANBI.fury.level,
      team: [BANBI.fury.rage],
      onWin: (w) => {
        const k = fury(w as MajiOwner);
        if (!k.st) k.st = 1;
        return [];
      },
    };
  });

  // The evolutions: the task's (free) and the 星币's.
  const evoDone = (o: MajiOwner, f: number) => {
    if (f === 0) return ((eat(o).flag ?? 0) & 1) !== 0;
    if (f === 1) return !!mask(o).evolved;
    return (fury(o).st ?? 0) >= 2;
  };
  const evoMark = (o: MajiOwner, f: number) => {
    if (f === 0) eat(o).flag = (eat(o).flag ?? 0) | 1;
    else if (f === 1) {
      mask(o).evolved = true;
      mask(o).follow = false;
    } else fury(o).st = 2;
  };
  const evoReady = (o: MajiOwner, f: number) =>
    f === 0 ? ((eat(o).flag ?? 0) & MENUS_DONE) === MENUS_DONE : f === 1 ? (mask(o).times ?? 0) >= BANBI.mask.need : (fury(o).st ?? 0) === 1;
  for (const [cmd, f] of [["BanBi_6", 0], ["BanBi_9", 1], ["BanBi_14", 2]] as const) {
    world.xt(`${H}.${cmd}`, async (ctx) => {
      const o = await deps.load(ctx);
      if (evoDone(o, f) || !evoReady(o, f) || !evolve(ctx, o, Number(ctx.params.petId), f)) return ctx.reply({ suc: false }, cmd);
      evoMark(o, f);
      await deps.save(o);
      ctx.reply({ suc: true }, cmd);
    });
  }
  for (const [cmd, f] of [["BanBi_10", 0], ["BanBi_11", 1]] as const) {
    world.xt(`${H}.${cmd}`, async (ctx) => {
      const o = await deps.load(ctx);
      const pet = o.pets?.find((p) => p.id === Number(ctx.params.petId));
      if (evoDone(o, f) || !pet || pet.race !== BANBI.race) return ctx.reply({ res: 0 }, cmd);
      if (!pay(ctx, o, BANBI.evoPrice)) return ctx.reply({ res: 0 }, cmd);
      evolve(ctx, o, pet.id, f);
      evoMark(o, f);
      await deps.save(o);
      ctx.reply({ res: 1 }, cmd);
    });
  }
  // 狂暴斑比亚比蛋 for 星币 (the fury panel's 星币获得); with a petId, the 斑比 evolved instead.
  world.xt(`${H}.BanBi_15`, async (ctx) => {
    const o = await deps.load(ctx);
    const petId = Number(ctx.params.petId);
    if (petId) {
      const pet = o.pets?.find((p) => p.id === petId);
      if (evoDone(o, 2) || !pet || pet.race !== BANBI.race) return ctx.reply({ res: 0 }, "BanBi_15");
      if (!pay(ctx, o, BANBI.fury.eggPrice)) return ctx.reply({ res: 0 }, "BanBi_15");
      evolve(ctx, o, pet.id, 2);
      evoMark(o, 2);
      await deps.save(o);
      return ctx.reply({ res: 1 }, "BanBi_15");
    }
    if (!pay(ctx, o, BANBI.fury.eggPrice)) return ctx.reply({ res: 0 }, "BanBi_15");
    const msgs = eggNow(o, BANBI.forms[2]);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 1 }, "BanBi_15");
  });

  // ------------------------------------------------------------ 战武罗德
  const roder = (o: MajiOwner) => (rec(o).roder ??= {});
  /** A 分身 beaten: both, and 罗德亚比蛋 (once). */
  const roderBeaten = (o: MajiOwner, index: number): Msg[] => {
    const r = roder(o);
    r.fight = (r.fight ?? 0) | (1 << index);
    if (r.fight !== 3 || r.egg) return [];
    r.egg = true;
    return eggNow(o, RODER.egg);
  };
  world.xt(`${H}.130510roder_panel`, async (ctx) => {
    const r = roder(await deps.load(ctx));
    ctx.reply({ fight: r.fight ?? 0, buff: r.buff ?? 0 }, "130510roder_panel");
  });
  world.xt(`${H}.130510roder_sword`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = roder(o);
    const index = Number(ctx.params.index);
    const need = RODER.swords[index];
    const b = bag(o);
    if (!need || ((r.buff ?? 0) >> index) & 1 || need.some(([id, n]) => (b[String(id)] ?? 0) < n)) return ctx.reply({ res: 0 }, "130510roder_sword");
    const msgs: Msg[] = [];
    for (const [id, n] of need) {
      b[String(id)] -= n;
      if (b[String(id)] <= 0) delete b[String(id)];
      msgs.push(["onAmountUpdated", { amount: `2_${id}_0_${-n}` }]);
    }
    r.buff = (r.buff ?? 0) | (1 << index);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 1 }, "130510roder_sword");
  });
  world.xt(`${H}.130510roder_buy`, async (ctx) => {
    const o = await deps.load(ctx);
    const index = Number(ctx.params.index);
    const price = RODER.prices[index];
    if (price === undefined || ((roder(o).fight ?? 0) >> index) & 1) return ctx.reply({ res: 0 }, "130510roder_buy");
    if (!pay(ctx, o, price)) return ctx.reply({ res: 101 }, "130510roder_buy");
    const msgs = roderBeaten(o, index);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 1 }, "130510roder_buy");
  });
  addHandlerFight(world, "130510roder", (ctx, owner) => {
    const o = owner as MajiOwner;
    const index = Number(ctx.params.index);
    const level = RODER.levels[index];
    if (level === undefined) return "这个挑战现在还不能进行哦！";
    if (((roder(o).fight ?? 0) >> index) & 1) return "你已经战胜它了！";
    const buff = roder(o).buff ?? 0;
    return {
      race: RODER.race,
      level,
      adjust: (b: Battle) => {
        RODER.stages.forEach((keys, i) => {
          if ((buff >> i) & 1) for (const k of keys) b.mine.stages[k] = Math.min(6, (b.mine.stages[k] ?? 0) + 1);
        });
      },
      onWin: (w) => roderBeaten(w as MajiOwner, index),
    };
  });

  // ------------------------------------------------------------ 钢炮奥斯卡
  const oscar = (o: MajiOwner) => (rec(o).oscar ??= {});
  world.xt(`${H}.130517Franky_panel`, async (ctx) => {
    const r = oscar(await deps.load(ctx));
    ctx.reply({ franky: !!r.won, buff: r.buff ?? 0 }, "130517Franky_panel");
  });
  world.xt(`${H}.130517Franky_again`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = oscar(o);
    r.buff = 1 + Math.floor(rng() * OSCAR.weapons.length);
    await deps.save(o);
    ctx.reply({ buff: r.buff }, "130517Franky_again");
  });
  world.xt(`${H}.130517Franky_buy`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = oscar(o);
    if (r.won) return ctx.reply({ res: 0 }, "130517Franky_buy");
    if (!pay(ctx, o, OSCAR.price)) return ctx.reply({ res: 101 }, "130517Franky_buy");
    r.won = true;
    const msgs = eggNow(o, OSCAR.egg);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 1 }, "130517Franky_buy");
  });
  addHandlerFight(world, "130517Franky", (_ctx, owner) => {
    const r = oscar(owner as MajiOwner);
    if (r.won) return "你已经战胜钢炮奥斯卡了！";
    const weapon = OSCAR.weapons[(r.buff ?? 0) - 1];
    if (!weapon) return "先抽取武器，获得战斗增益，才能挑战它！";
    return {
      race: OSCAR.race,
      level: OSCAR.level,
      adjust: (b: Battle) => {
        b.mine.stats = b.mine.stats.slice();
        for (const [i, n] of weapon) {
          b.mine.stats[i] += n;
          if (i === 0) b.mine.pet.hp += n;
        }
      },
      onWin: (w) => {
        const k = oscar(w as MajiOwner);
        if (k.won) return [];
        k.won = true;
        return eggNow(w as MajiOwner, OSCAR.egg);
      },
    };
  });

  // ------------------------------------------------------------ 旋风桑吉
  const sanji = (o: MajiOwner) => {
    const r = (rec(o).sanji ??= {});
    if (r.day !== deps.today()) {
      r.day = deps.today();
      r.used = 0;
    }
    return r;
  };
  world.xt(`${H}.SangJi_1`, async (ctx) => {
    const r = sanji(await deps.load(ctx));
    ctx.reply({ arr: [Math.min(SANJI.daily, r.used ?? 0), !!r.won, !!r.bought] }, "SangJi_1");
  });
  world.xt(`${H}.SangJi_2`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = sanji(o);
    if (r.bought) return ctx.reply({ res: 0 }, "SangJi_2");
    if (!pay(ctx, o, SANJI.eggPrice)) return ctx.reply({ res: 101 }, "SangJi_2");
    r.bought = true;
    const msgs = eggNow(o, SANJI.egg);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 1 }, "SangJi_2");
  });
  world.xt(`${H}.SangJi_3`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = sanji(o);
    if (r.won) return ctx.reply({ res: 0 }, "SangJi_3");
    if (!pay(ctx, o, SANJI.tryPrice)) return ctx.reply({ res: 101 }, "SangJi_3");
    r.paid = (r.paid ?? 0) + 1;
    await deps.save(o);
    ctx.reply({ res: 1 }, "SangJi_3");
  });
  addHandlerFight(world, "SanJi", async (_ctx, owner) => {
    const o = owner as MajiOwner;
    const r = sanji(o);
    if (r.won) return "你已经成功战胜了旋风桑吉！";
    if ((r.used ?? 0) < SANJI.daily) r.used = (r.used ?? 0) + 1;
    else if ((r.paid ?? 0) > 0) r.paid! -= 1;
    else return "你已经没有挑战次数了！";
    await deps.save(o);
    return {
      race: SANJI.race,
      level: SANJI.level,
      deadline: SANJI.deadline,
      onWin: (w) => {
        const k = sanji(w as MajiOwner);
        if (k.won) return [];
        k.won = true;
        return k.bought ? [] : eggNow(w as MajiOwner, SANJI.egg);
      },
    };
  });
}
