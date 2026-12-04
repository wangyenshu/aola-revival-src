// The reward exchanges of 黑星堡垒 and of the 四大副本 (奥拉战记) for the 2013 server. Both panels send
// SynthesizeExtension 57_8 {id, num: 1}; the other exchanges of 57_8 (installed before) answer their
// own ids.
//
// 黑星堡垒 (viparena/exchangepanel of May 2012: ExchangeOne, Two, Three, opened by 蓝宝卫兵's “我想驯服
// 暗黑系亚比！” in each floor's first room): -> {res} 1 恭喜兑换成功, 3 物品达到上限, 5 你还没有集齐足够
// 的材料哦. The panels say what each 亚比 takes and which 蓝宝石 level (the client checks the level):
//   117 震天石魔 (536): 20 暗黑石块 (351)       118 扭扭暗黑王 (560): 20 暗黑藤蔓 (352)            1级
//   63 SR勇士 (503): 50 SR零件 (268)            70 先锋SR (504): 60 SR零件 and 3 强袭装甲 (269)   2级
//   119 机械八爪鱼 (310): 8 八爪鱼墨水 (353)    140 黑暗守卫 (436): 15 黑暗之刃 (394)             3级
// The materials are the floors' bosses' drops (battle.ts FORTRESS_DROPS).
//
// 四大副本 (fbservice/fbexchange, FbExchangeService; its copy of 2015, whose 传说 战术卡 401–404 are of
// 2015): -> {res, id} 1 done, 302 had already (clothes, once each), 307 no more. What each takes is
// that copy's table (ExchangeMap): the 初级 and 高级 奖章 of each 副本 (fb.ts FB_MEDALS, “奥拉战记中获得，
// 可向卫兵兑换奖励”). And 尤亚's evolution (its 幻影冰宫 panel; the film fbres/fbaixievolutionmovie is of
// March 2012): PetExtension2 54e_1 {pid, t: 1} -> {res: 0, pid, raceId}: the first 亚比, 尤亚 (726) at
// Lv40 or more, and 40 高级冰宫奖章 make 尤莱亚 (249) at Lv1 (“进化后等级将变回1级”).
//
// 时空隧道 (its 星耀 and 月耀): SynthesizeExtension 57_2 {fi, num: 1} -> {res} 1 done, 3 had already (a suit
// or a part of it) or the most one may have, 6 had the suit (StarExchangePanel's word for it too). Both of the
// tunnel's panels send it: the exchange of both (spacetime/spacetimeexchange of April 2012, SpaceTimeExchange-
// PanelNew, its needResMatch and bonusMatch) and 星耀's own (spacetime/spacetimepanel, StarExchangePanel, through
// SpacetimeClient.trade: 21 and 22, the same):
//   21  6 星耀碎片 (112): 星耀套装 (195–198)        22  1 星耀碎片: 中级亚比球 (67)
//   23  6 月耀碎片 (111): 月耀套装 (199–202)        24  1 月耀碎片: 高级亚比球 (68)
//   292 3 时空碎片 (518): 800 经验 (the first 亚比)  293 3 时空碎片: 400 晶币
//   301–305 16, 8, 20, 6, 12 时空碎片: the 刀锋套装's 紫色锋刃头盔, 紫灵短发, 重型锋灵盔甲, 紫灵长裤, 锋刃紫靴 (1374–1378)
//   306 16 时空碎片: 小冰铠亚比蛋 (898)
// The 碎片 are the tunnel's (battle.ts: its BOSS厅's chests).
//
// The 2012 server is lost: the level of the 亚比 given (Lv1, as 尤莱亚 comes back) is RECONSTRUCTED.

import { gainExp, type Msg } from "./battle.ts";
import { inFight } from "./fighting.ts";
import { learntFor, skillOf, speciesOf, statsOf, followVar, type PetRecord, type PetTables } from "./pets.ts";
import { skillsAt } from "./pmdata.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";

export const ITEM = "2";
export const CLOTHES = "0";
/** The level of the 亚比 the exchanges give (RECONSTRUCTED). */
export const EXCHANGE_LEVEL = 1;

/** 黑星堡垒: exchange id -> the 亚比, its materials [item, count], the 蓝宝石 level the panel asks. */
export const FORTRESS_EXCHANGES: Record<number, { race: number; need: [number, number][]; vip: number }> = {
  117: { race: 536, need: [[351, 20]], vip: 1 },
  118: { race: 560, need: [[352, 20]], vip: 1 },
  63: { race: 503, need: [[268, 50]], vip: 2 },
  70: { race: 504, need: [[268, 60], [269, 3]], vip: 2 },
  119: { race: 310, need: [[353, 8]], vip: 3 },
  140: { race: 436, need: [[394, 15]], vip: 3 },
};

/** 奥拉战记: exchange id -> what it brings ([MaterialTypes, id]: 0 clothes, 102 a 亚比) and its 奖章. */
export const FB_EXCHANGES: Record<number, { type: 0 | 102; id: number; need: [number, number][] }> = {
  // 幻影冰宫: 幻影贝尔风, 冰长袍, 深黑裤, 冰靴; 变异库斯特, 尤亚.
  46: { type: 0, id: 249, need: [[250, 2]] },
  43: { type: 0, id: 250, need: [[249, 3]] },
  44: { type: 0, id: 251, need: [[249, 1]] },
  45: { type: 0, id: 252, need: [[249, 2]] },
  47: { type: 102, id: 463, need: [[250, 30]] },
  275: { type: 102, id: 726, need: [[249, 20]] },
  // 倒立金字塔: the 王族 clothes; 阿努比斯.
  51: { type: 0, id: 337, need: [[252, 2]] },
  48: { type: 0, id: 338, need: [[251, 3]] },
  49: { type: 0, id: 339, need: [[251, 1]] },
  50: { type: 0, id: 340, need: [[251, 2]] },
  52: { type: 102, id: 238, need: [[252, 30]] },
  // 蚁族王朝: the 蚁族斗士 clothes; 蚁族圣斗士, 蚁族魔斗士, 小刀蚁 (蚁将军's first form).
  55: { type: 0, id: 430, need: [[253, 2]] },
  53: { type: 0, id: 431, need: [[253, 3]] },
  54: { type: 0, id: 432, need: [[253, 1]] },
  56: { type: 102, id: 220, need: [[254, 30]] },
  57: { type: 102, id: 221, need: [[254, 30]] },
  307: { type: 102, id: 115, need: [[254, 30]] },
  // 恐龙博物馆: the 恐龙 clothes; 粉嘟嘟 (青翼绿龙's first form).
  81: { type: 0, id: 522, need: [[311, 4], [312, 2]] },
  79: { type: 0, id: 520, need: [[311, 2], [312, 1]] },
  80: { type: 0, id: 521, need: [[311, 4], [312, 3]] },
  77: { type: 0, id: 518, need: [[311, 10]] },
  78: { type: 0, id: 519, need: [[311, 8], [312, 3]] },
  82: { type: 102, id: 406, need: [[312, 30]] },
};

/** 时空隧道: exchange id -> its 碎片 [item, count] and what it brings (MaterialTypes: 0 clothes, 2 item, 100 晶币, 101 经验, 102 亚比蛋). */
export const TUNNEL_EXCHANGES: Record<number, { need: [number, number]; give: [0 | 2 | 100 | 101 | 102, number, number][] }> = {
  21: { need: [112, 6], give: [[0, 195, 1], [0, 196, 1], [0, 197, 1], [0, 198, 1]] },
  22: { need: [112, 1], give: [[2, 67, 1]] },
  23: { need: [111, 6], give: [[0, 199, 1], [0, 200, 1], [0, 201, 1], [0, 202, 1]] },
  24: { need: [111, 1], give: [[2, 68, 1]] },
  292: { need: [518, 3], give: [[101, 0, 800]] },
  293: { need: [518, 3], give: [[100, 0, 400]] },
  301: { need: [518, 16], give: [[0, 1374, 1]] },
  302: { need: [518, 8], give: [[0, 1375, 1]] },
  303: { need: [518, 20], give: [[0, 1376, 1]] },
  304: { need: [518, 6], give: [[0, 1377, 1]] },
  305: { need: [518, 12], give: [[0, 1378, 1]] },
  306: { need: [518, 16], give: [[102, 898, 1]] },
};
/** The most of an item one may have (library/materialdata: the 亚比球 9999). */
const ITEM_MOST = 9999;

/** 尤亚's evolution (幻影冰宫's panel). */
export const YOUYA_EVOLUTION = { from: 726, to: 249, level: 40, item: 250, count: 40 };

export interface ExchangeOwner {
  pets?: PetRecord[];
  score?: number;
  items?: Record<string, Record<string, number>>;
  followPet?: number;
  vip?: boolean;
}

export interface ExchangeDeps<O extends ExchangeOwner> {
  load: (ctx: XtContext) => Promise<O>;
  save: (o: O) => Promise<void>;
  tables: () => Promise<PetTables>;
  /** A 亚比 into the bag (or the 仓库 when the bag is full); what tells the client. */
  givePet: (o: O, race: number, level: number) => Promise<Msg[]>;
}

const bag = (o: ExchangeOwner, type = ITEM) => ((o.items ??= {})[type] ??= {});
const enough = (o: ExchangeOwner, need: [number, number][]) => need.every(([id, n]) => (bag(o)[String(id)] ?? 0) >= n);

/** Take the materials; the onAmountUpdated that tell the client. */
function take(o: ExchangeOwner, need: [number, number][]): Msg[] {
  const b = bag(o);
  return need.map(([id, n]) => {
    const left = (b[String(id)] ?? 0) - n;
    if (left > 0) b[String(id)] = left;
    else delete b[String(id)];
    return ["onAmountUpdated", { amount: `${ITEM}_${id}_0_${-n}` }] as Msg;
  });
}

/** 尤亚 into 尤莱亚 at Lv1, with that level's skills, its 学习力 cleared, its 天赋 and 性格 kept. */
export function evolveYouya(t: PetTables, pet: PetRecord): void {
  evolveAtLevel1(t, pet, YOUYA_EVOLUTION.to);
}

/** A 亚比 into another form at Lv1 (“进化后等级将变回1级”): that level's skills, its 学习力 cleared, its 天赋 and 性格 kept. */
export function evolveAtLevel1(t: PetTables, pet: PetRecord, to: number): void {
  pet.race = to;
  pet.level = 1;
  pet.exp = 0;
  pet.ev = [0, 0, 0, 0, 0, 0];
  const sp = speciesOf(t, pet.race);
  if (sp && sp.learn.length) {
    pet.skills = skillsAt(sp, 1).map((id) => skillOf(t, id));
    pet.learned = learntFor(t, pet.race, 1, pet.skills);
  }
  pet.hp = statsOf(pet, t)[0];
}

export function installExchanges<O extends ExchangeOwner>(world: World, deps: ExchangeDeps<O>): void {
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [cmd, body] of msgs) ctx.reply(body, cmd);
  };

  const before = world.handlers?.get("SynthesizeExtension.57_8");
  world.xt("SynthesizeExtension.57_8", async (ctx, cmd) => {
    const id = Number(ctx.params.id) | 0;
    const fort = FORTRESS_EXCHANGES[id];
    const fb = FB_EXCHANGES[id];
    if (!fort && !fb) return before ? before(ctx, cmd) : ctx.reply({ res: 0 }, "57_8");
    const o = await deps.load(ctx);
    if (fort) {
      // Only a 蓝宝石 tames the 堡垒's 亚比 (ExchangeHelper.checkPow).
      if (!o.vip || !enough(o, fort.need)) return ctx.reply({ res: 5 }, "57_8");
      const msgs = [...take(o, fort.need), ...(await deps.givePet(o, fort.race, EXCHANGE_LEVEL))];
      await deps.save(o);
      send(ctx, msgs);
      return ctx.reply({ res: 1 }, "57_8");
    }
    if (fb.type === 0 && bag(o, CLOTHES)[String(fb.id)]) return ctx.reply({ res: 302, id }, "57_8");
    if (!enough(o, fb.need)) return ctx.reply({ res: 0, id }, "57_8");
    const msgs = take(o, fb.need);
    if (fb.type === 0) {
      bag(o, CLOTHES)[String(fb.id)] = 1;
      msgs.push(["onAmountUpdated", { amount: `${CLOTHES}_${fb.id}_0_1` }]);
    } else msgs.push(...(await deps.givePet(o, fb.id, EXCHANGE_LEVEL)));
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 1, id }, "57_8");
  });

  world.xt("SynthesizeExtension.57_2", async (ctx) => {
    const x = TUNNEL_EXCHANGES[Number(ctx.params.fi) | 0];
    if (!x) return ctx.reply({ res: 0 }, "57_2");
    const o = await deps.load(ctx);
    const clothes = x.give.filter(([type]) => type === 0);
    if (clothes.some(([, id]) => bag(o, CLOTHES)[String(id)])) return ctx.reply({ res: clothes.length > 1 ? 6 : 3 }, "57_2");
    if (x.give.some(([type, id, n]) => type === 2 && (bag(o)[String(id)] ?? 0) + n > ITEM_MOST)) return ctx.reply({ res: 3 }, "57_2");
    if (!enough(o, [x.need])) return ctx.reply({ res: 0 }, "57_2");
    const msgs = take(o, [x.need]);
    for (const [type, id, n] of x.give) {
      if (type === 0 || type === 2) {
        const b = bag(o, String(type));
        b[String(id)] = (b[String(id)] ?? 0) + n;
        msgs.push(["onAmountUpdated", { amount: `${type}_${id}_0_${n}` }]);
      } else if (type === 100) {
        o.score = (o.score ?? 0) + n;
        msgs.push(["onScoreUpdated", { score: o.score }]);
      } else if (type === 101) {
        const pet = o.pets?.[0];
        if (pet && pet.level < 100) msgs.push(...gainExp(await deps.tables(), pet, n).msgs);
      } else msgs.push(...eggNow(o, id));
    }
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 1 }, "57_2");
  });

  const evolution = world.handlers?.get("PetExtension2.54e_1");
  world.xt("PetExtension2.54e_1", async (ctx, cmd) => {
    const o = await deps.load(ctx);
    const pet = o.pets?.find((p) => p.id === (Number(ctx.params.pid) | 0));
    if (!pet || pet.race !== YOUYA_EVOLUTION.from) return evolution ? evolution(ctx, cmd) : ctx.reply({ res: 1 }, "54e_1");
    const no = (msg: string) => ctx.reply({ res: 1, msg }, "54e_1");
    if (inFight(world, (o as { id?: number }).id ?? -1)) return no("战斗还没有结束，现在不能这样做。");
    // The panel's rules: 尤亚 first in the bag, Lv40, 40 高级冰宫奖章.
    if (o.pets![0] !== pet) return no("需要先把尤亚设为主宠才能进化成尤莱亚喔！");
    if (pet.level < YOUYA_EVOLUTION.level) return no("你的尤亚还没达到40级喔，请努力提升它的实力再来吧！");
    const need: [number, number][] = [[YOUYA_EVOLUTION.item, YOUYA_EVOLUTION.count]];
    if (!enough(o, need)) return no("你的高级冰宫奖章还不足够喔，通过幻影冰宫获得更多的奖章吧！");
    const t = await deps.tables();
    if (!speciesOf(t, YOUYA_EVOLUTION.to)) return no("进化失败了！");
    const msgs = take(o, need);
    evolveYouya(t, pet);
    await deps.save(o);
    send(ctx, msgs);
    if (o.followPet === pet.id) world.setUserVarOnce(ctx.session, "p", followVar(pet));
    ctx.reply({ res: 0, pid: pet.id, raceId: pet.race }, "54e_1");
  });
}
