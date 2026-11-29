// 天启神界's 天启四皇 (August to September 2014: 白皇星焰, 龙皇辉斗, 雀皇紫辰, 玄皇耀凌, each beside its
// 究极灵兽: 冰魄灵白虎, 凌天霸青龙, 红莲羽朱雀, 断海流玄武) for the 2013 server, on their panels (activityres/
// activity140808/tianqisihuang, whitekingchallenge, activity140822/dragonkingchallenge) and HolidayExtension:
//
// 天启四皇 (TianQiSiHuangMainPanel, 白皇宫殿's and 玄皇's tiles; its 去获得 buttons open the eight activities):
//   140808FKC_panel {}   -> {p, t}   bits: the eight 亚比 had (0 白皇星焰, 1 冰魄灵白虎, 2 龙皇辉斗, 3 凌天霸青龙,
//        4 雀皇紫辰, 5 红莲羽朱雀, 6 玄皇耀凌, 7 断海流玄武; the bag, the 仓库 or its 亚比蛋), the four 天启服装 taken
//   140808FKC_take {i}   -> {suc, bn}   a page's 御天四皇 clothes, its pair of 亚比 had: 白皇's 裂刃 (3333), 龙皇's
//        战甲 and 之眸 (3331, 3330), 雀皇's 飞翼 (3334), 玄皇's 战靴 and 之发 (3332, 3329) (the client's table of
//        2013 has them from LaterClothes)
//
// 白皇挑战 (WKC_Main, WKC_SubPanel): "在自己血量为0前，扣取白皇的4格血量，即可获得白皇亚比蛋":
//   140808WKC_panel {}     -> {pro, p, cd}   白皇's 血量 left (4 … 0), mine (to 30), the seconds before mine
//        gains one (-1 full): "初始情况下我方有20格血量", "每3分钟回复一格血量"
//   startFight(99, {handler: 140808WKC_f}): the stage's fight (the panel asks first that my 血量 is at least
//        the 亚比 standing): 小星焰 in 10 rounds ("阻止其进化"), 白皇星焰, 冰魄灵白虎 then 白皇星焰 in 10
//        rounds ("阻止白皇变身"), 白皇's 分身 then 白皇星焰; won, 白皇 loses one; at its end "根据每次战斗我方
//        死亡亚比数量，结束时扣取我方对应血量"
//   140808WKC_buypass {}   -> {r}   星币扣血: 白皇 one less for 88, 108, 198, 288 星币 by the stage
//   140808WKC_buyonce {}   -> {r}   一键获得: all of it for 468, 428, 398, 288
//   140808WKC_buypower {}  -> {r}   星币加血: mine full for 30
//   at 0, 白皇星焰's egg (小星焰 2202), once
//
// 龙皇挑战 (DragonKingMainPanel: "依次通过四个挑战"):
//   140822DE_panel {}    -> {b, s, t}   龙皇祝福 on, the stage (4 done), the last stage's tries left (5 a day)
//   startFight(99, {handler: 140822DE}): 0 木人桩's 伤害挑战 ("10回合内达到10000伤害"; it heals itself), 1 卡洛纳,
//        索贝克 and 普尼西亚 ("战斗胜利，且至少打倒两只亚比"; the panel counts, then asks 140822DE_stage2 {} -> {suc}),
//        2 暗行罗刹, 3 龙皇辉斗 ("每三个回合…提升双攻一级"); 龙皇祝福 (龙皇祝福石 1552) 全属性+1 for the fight
//   140822DE_bless {}    -> {suc}   a 龙皇祝福石 used
//   140822DE_useN {}, _useO {}  -> {r}   the stage's 通关券 (1568–1571), the 通关券 of all (1572)
//   140822DE_buyN {}     -> {r}   星币过关: 88, 108, 198, 288; 140822DE_buyO {} -> {r}   一键获得: 468, 446, 398, 288
//   at the end 龙皇's egg (小辉斗 2223)
//
// 雀皇紫辰 (UnDeadBirdMain, activity140912/undeadbird: "完成4个封印即可获得雀皇亚比蛋并开启史诗挑战模式，完成史诗
// 挑战获得专属金装"):
//   140912BK_panel {}    -> {ns, t, p}   the 封印 done (4: all, 史诗挑战), each 封印's tries left today (-1 any),
//        its 史诗能量 (to 100)
//   startFight(99, {handler: 140912BK, i}): 封印 i (the next one; in 史诗挑战 any): 水火平衡 焚浪, 光暗平衡 光暗弑神,
//        正邪平衡 无念, 生死平衡 雀皇紫辰; the 4th won, the egg (小紫辰 2258). 史诗挑战 won: 140912BK_win {p, bn},
//        the 史诗能量 gained, at 100 the 封印's 星辉雀皇 装备 (战靴, 护盾, 护符, 法杖: 战术卡 813, 805, 809, 801)
//   140912BK_bs {} -> {r, bn}   星币过关 the next 封印: 48, 98, 178, 268
//   140912BK_is {} -> {r, bn}   its 通关券 (1619–1622); 140912BK_io {} -> {r, bn} the 完美通关券 (1623) for all
//   140912BK_bo {} -> {r, bn}   一键获得 (before the 3rd 封印 is done): 448, 408, 348 星币 by the 封印 done
//   140912BK_bp {i, n} -> {r, bn}   n 史诗能量 for 封印 i, 4 星币 each
//
// 红莲羽朱雀 (RosefinchSuperEvolutionFight, activity140912/rosefinchsuperevolutionfight: 朱雀's 究极进化):
//   URF-140912_p {}   -> {p, t, gp}   the stage (0–4; 5 evolved), the fights lost at it today, 朱雀幼灵 taken
//   startFight(99, {handler: URF-140912}): 0 千钧一发 暗行罗刹 ("保护朱雀10回合": won standing at the 10th round),
//        1 灭罪灵炎 ("控制红莲羽朱雀抵抗天罪的进攻": the player's 亚比 is a 红莲羽朱雀 lent), 2 浴火战歌 飓焰朱雀
//        ("战胜曾经的朱雀"), 3 雀舞九天 红莲羽朱雀 ("每过4回合，灼烧我方亚比"); 2 and 3 99 tries a day
//   URF-140912_bp {} -> {r}   星币过关 the stage: 88, 120, 168, 233; URF-140912_bu {} -> {r} the rest: 430, 410, 360, 233
//   URF-140912_ut {}, _ust {} -> {r}   the stage's 通关券 (1614–1617), the 通关券 of all (1618)
//   URF-140912_evo {pId} -> {r}   the four done: a 朱雀幼灵 or 朱雀灵兽 (bag or 仓库) becomes 红莲羽朱雀 (2256)
//   URF-140912_gainPet {} -> {r, bn}   a 朱雀幼灵 to evolve, once (Lv1: into the bag, or the 仓库 when it is full)
//
// 玄皇挑战 (XhtzDocClass, activity140926/xhtz: "激活寒水、熔火、天雷三个元素，即可开启玄皇耀凌终极挑战"):
//   140926XHC_panel {}    -> {p, lt}   the 封印 done (4 all), the last one's tries left today
//   startFight(99, {handler: 140926XHC_f}): the next 封印: 寒水 幻流, 熔火 幻炎, 天雷 幻雷 (the field's 元素
//        strikes the player's 亚比 now and then: 速度-2, 双防-1, a fifth of its 体力), then 玄皇耀凌 itself (its
//        three 元素 in turn, 5 rounds each, every round); the last won, 玄皇's egg (小耀凌 2272)
//   140926XHC_buypass {} -> {r, bn}   星币通关 the next 封印: 48, 98, 178, 268
//   140926XHC_buyonce {} -> {r, bn}   一键获得 (before the last 封印): 448, 408, 348
//
// 断海流玄武 (ST_Main, activity140926/superturtle: 玄武灵兽's 究极进化 after 4 of 6 试炼 and the 终极试炼):
//   XWU-140926_p {}   -> {p, l, gp}   bits: the six 试炼 (0, 2, 4 问答; 1 挑战玄武, 3 挑战惊涛玄武, 5 挑战究极
//        四灵兽), 6 the 终极试炼, 7 evolved; the free 抽取 left today; 玄武灵兽 taken
//   XWU-140926_rt {}  -> {ti, i}   a free 抽取: the 试炼 (one not done), i the 灵兽 of 5 (0 青龙, 1 白虎, 2 朱雀)
//   XWU-140926_br {}  -> {r, ti, i}   one more for 8 星币
//   XWU-140926_pa {w} -> {}   the 问答 (5 questions, 4 right: the panel counts) passed or not
//   startFight(99, {handler: XWU-140926}): the 试炼 drawn (玄武灵兽, 惊涛玄武, the 灵兽) or, 4 done, the
//        终极试炼 (断海流玄武); lost, it is to be drawn again
//   XWU-140926_bp {} -> {r}   星币通过 the 试炼 drawn (问答 60, 玄武 80, 惊涛 108, 灵兽 168) or the 终极 (248)
//   XWU-140926_be {} -> {r}   一键: all of them for 428
//   XWU-140926_evo {pId} -> {r}   a 玄武灵兽 becomes 断海流玄武 2275 ("为1级，0学习力")
//   XWU-140926_gainPet {} -> {r, bn}   a 玄武灵兽, once (Lv1)
//
// 凌天霸青龙 (UBDragon_MainPanel, activity140822/ultimatebluedragon: 青龙's 究极进化 after four 封印):
//   140822GDEE_panel {}  -> {p, lts, gp}   the 封印 done (4 all, 5 evolved), each one's tries left today (-1
//        any), 青龙幼灵 taken
//   startFight(99, {handler: 140822GDEE_f}): 0 新的力量 ("在与龙皇的战斗中坚持8个回合": a 凌天霸青龙 lent against
//        龙皇辉斗), 1 超越自我 ("伙伴相助": 凌天霸青龙 against the player and the other three 究极灵兽 beside
//        him, a team's battle), 2 雷龙觉醒 (two 凌天霸青龙), 3 天下无双 (凌天霸青龙); 2 and 3 99 tries a day
//   140822GDEE_buypass {} -> {r}   星币通过 the 封印: 88, 120, 168, 233; 140822GDEE_once {} -> {r} the rest: 430,
//        410, 360, 233
//   140822GDEE_lucky {all} -> {r}   the 封印's 幸运通关券 (1563–1566) or the 通关券 of all (1567); r 5 none
//   140822GDEE_evo {pid} -> {suc}   the four done: a 青龙幼灵 or 青龙灵兽 becomes 凌天霸青龙 (2233)
//   140822GDEE_gainPet {} -> {r, bn}   a 青龙幼灵 to evolve, once (Lv1)
//
// The 2014 server is lost. RECONSTRUCTED: the foes' levels, 白皇挑战's 10 rounds of stage 2 too (its panel counts
// them), 龙皇挑战's tries a day; 木人桩's healing (1/8 of its 体力 a round) and its 体力 for the 伤害挑战; 雀皇紫辰's
// tries a day and the 史诗能量 a win brings, 玄皇挑战's (the last 封印's tries a day, how often a 元素
// strikes), 断海流玄武's free 抽取 a day, 凌天霸青龙's tries (as 红莲羽朱雀's) and foes (its panels' pictures; the
// traits they tell of, 雷龙觉醒's "当打败其中一只…重置玩家全场属性" and 天下无双's 麻痹 and 全属性提升, are not
// kept); the 祝福石 and 通关券 came from activities of 2014 not here (none to be
// had). The 星辉雀皇 装备 are 战术卡 of the later four places (亚比 雀皇紫辰's alone): in the 2013 card table they are
// named and not worn (petcards.ts LATER_CARDS).

import { addHandlerFight, addTeamFight, fighter, type Battle, type Msg } from "./battle.ts";
import { detailOf, learntFor, makePet, newPet, statsOf, type PetOwner, type PetRecord, type PetTables } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";

/** The eight 亚比 of 天启四皇's panel: each line's races (the 亚比蛋 is the first). */
export const SIHUANG_PETS: number[][] = [
  [2202, 2203, 2204], [2219, 2220], [2223, 2224, 2225], [2233, 2234],
  [2258, 2259, 2260], [2256, 2257], [2272, 2273, 2274], [2275, 2276],
];

/** 天启四皇's pages: the 御天四皇 clothes each gives ("获得龙皇辉斗与凌天霸青龙即可免费领取御天四皇战甲和御天四皇之眸"). */
export const SIHUANG_CLOTHES: number[][] = [[3333], [3331, 3330], [3334], [3332, 3329]];

export const WKC = {
  stages: 4,
  egg: 2202,
  /** The rules' 初始情况下我方有20格血量 (wkc_main's text 198); WKC_Config.myMaxBlood 30 is the most the
   *  panel counts (its 星币加血 shows below it), though its 我的血量 bar has 20 cells (frame 21 full). */
  start: 20,
  max: 30,
  regenMs: 3 * 60_000,
  pass: [88, 108, 198, 288],
  once: [468, 428, 398, 288],
  power: 30,
  /** RECONSTRUCTED: each stage's foes (in turn) and their levels; the stages fought in 10 rounds. */
  foes: [[{ race: 2202, level: 50 }], [{ race: 2203, level: 80 }], [{ race: 2219, level: 80 }, { race: 2203, level: 80 }], [{ race: 2203, level: 80 }, { race: 2204, level: 100 }]],
  timed: [true, false, true, false],
};

export const DE = {
  stages: 4,
  egg: 2223,
  bless: 1552,
  tickets: [1568, 1569, 1570, 1571],
  allTicket: 1572,
  tries: 5,
  pass: [88, 108, 198, 288],
  once: [468, 446, 398, 288],
  hurtNeed: 10000,
  /** RECONSTRUCTED: 木人桩's 体力 for the 伤害挑战 (its own words: it heals itself, 1/8 a round). */
  dummy: { race: 270, level: 60, hp: 99999, rounds: 10, heal: 1 / 8 },
  /** RECONSTRUCTED: the foes' levels. The last is 龙皇辉斗's form of the bosses (its ★ skills), as 白皇星焰's 2204. */
  foes: [[], [{ race: 2222, level: 70 }, { race: 2238, level: 70 }, { race: 2232, level: 70 }], [{ race: 2227, level: 80 }], [{ race: 2225, level: 100 }]],
};

export const BK = {
  seals: 4,
  egg: 2258,
  /** RECONSTRUCTED levels: 焚浪, 光暗弑神, 无念, 雀皇紫辰 (its form of the bosses, ★不朽 ★净世 ★流光). */
  foes: [{ race: 1181, level: 70 }, { race: 1845, level: 80 }, { race: 2020, level: 90 }, { race: 2260, level: 100 }],
  pass: [48, 98, 178, 268],
  bird: [448, 408, 348],
  tickets: [1619, 1620, 1621, 1622],
  allTicket: 1623,
  /** RECONSTRUCTED: each 封印's tries a day (-1 any; the panel counts the last two), 史诗挑战's. */
  tries: [-1, -1, 3, 3],
  epicTries: 3,
  energy: 100,
  energyPrice: 4,
  /** RECONSTRUCTED: the 史诗能量 a 史诗挑战 won brings. */
  energyWin: 15,
  /** 星辉雀皇战靴, 护盾, 护符, 法杖 (UnDeadBirdConfig.BossEquips; live PetCardData). */
  cards: [813, 805, 809, 801],
};

export const URF = {
  stages: 4,
  evolved: 2256,
  from: [740, 741],
  young: 740,
  pass: [88, 120, 168, 233],
  once: [430, 410, 360, 233],
  tickets: [1614, 1615, 1616, 1617],
  allTicket: 1618,
  /** RSEF_Configs.MAX_FIGHTCHANCE: the last two stages' fights a day (the first two any). */
  tries: [Infinity, Infinity, 99, 99],
  /** RECONSTRUCTED: the foes' levels; stage 1's 红莲羽朱雀 lent (its form with ★燃烧羽翼 and ★瞬杀风暴). */
  foes: [{ race: 2227, level: 80 }, { race: 2227, level: 90 }, { race: 1975, level: 90 }, { race: 2257, level: 100 }],
  lent: { race: 2257, level: 100 },
  hold: 10,
};

export const XHC = {
  seals: 4,
  egg: 2272,
  pass: [48, 98, 178, 268],
  once: [448, 408, 348],
  /** RECONSTRUCTED: the last 封印's tries a day; how often (percent) a 封印's 元素 strikes. */
  tries: 5,
  chance: 50,
  /** RECONSTRUCTED levels: 幻流, 幻炎, 幻雷, 玄皇耀凌 (its form of the bosses: ★修真 ★逢尘化雪 ★元素倾泻). */
  foes: [{ race: 1298, level: 80 }, { race: 1296, level: 80 }, { race: 1300, level: 80 }, { race: 2274, level: 100 }],
  elements: ["寒水", "熔火", "天雷"] as ("寒水" | "熔火" | "天雷")[],
  rotate: 5,
};

export const XWU = {
  trains: 6,
  need: 4,
  final: 6,
  evolvedBit: 7,
  quiz: [0, 2, 4],
  /** RECONSTRUCTED: the free 抽取 a day. */
  lotteries: 3,
  lottery: 8,
  /** 星币通过 by 试炼 (st_train_res's StarPass pages: 问答 60, 玄武 80, 惊涛玄武 108, 灵兽 168, 终极 248). */
  pass: [60, 80, 60, 108, 60, 168, 248],
  all: 428,
  /** RECONSTRUCTED levels: 玄武灵兽, 惊涛玄武, the 究极灵兽 (凌天霸青龙, 冰魄灵白虎, 红莲羽朱雀), 断海流玄武. */
  foes: { 1: { race: 388, level: 80 }, 3: { race: 1752, level: 90 } } as Record<number, { race: number; level: number }>,
  beasts: [{ race: 2234, level: 100 }, { race: 2220, level: 100 }, { race: 2257, level: 100 }],
  last: { race: 2276, level: 100 },
  from: [388],
  evolved: 2275,
};

export const GDEE = {
  seals: 4,
  evolved: 2233,
  from: [214, 215],
  young: 214,
  pass: [88, 120, 168, 233],
  once: [430, 410, 360, 233],
  tickets: [1563, 1564, 1565, 1566],
  allTicket: 1567,
  tries: [-1, -1, 99, 99],
  hold: 8,
  /** RECONSTRUCTED levels: 龙皇辉斗 against the 凌天霸青龙 lent; 凌天霸青龙 (with the 灵兽 beside the player);
   *  the two 凌天霸青龙; 凌天霸青龙's form of the bosses. */
  lent: { race: 2233, level: 100 },
  foes: [[{ race: 2225, level: 100 }], [{ race: 2234, level: 100 }], [{ race: 2233, level: 100 }, { race: 2234, level: 100 }], [{ race: 2234, level: 100 }]],
  beasts: [{ race: 2257, level: 100 }, { race: 2276, level: 100 }, { race: 2220, level: 100 }],
};

export interface SihuangRec {
  /** 天启服装 pages taken (bits). */
  taken?: number;
  wkc?: { stage?: number; blood?: number; at?: number; egg?: boolean };
  de?: { stage?: number; bless?: boolean; day?: string; tries?: number; s1?: boolean; egg?: boolean };
  /** 雀皇紫辰: the 封印 done, the day and its tries left (封印 or 史诗), the 史诗能量, the egg given. */
  bk?: { ns?: number; day?: string; left?: number[]; energy?: number[]; egg?: boolean };
  /** 红莲羽朱雀: the stage (5 evolved), the day and the fights lost at the stage, 朱雀幼灵 taken. */
  urf?: { p?: number; day?: string; lost?: number; gp?: boolean };
  /** 玄皇挑战: the 封印 done, the day and the last 封印's tries left, the egg given. */
  xhc?: { p?: number; day?: string; lt?: number; egg?: boolean };
  /** 凌天霸青龙: the 封印 done (5 evolved), the day and each one's tries left, 青龙幼灵 taken. */
  gdee?: { p?: number; day?: string; lts?: number[]; gp?: boolean };
  /** 断海流玄武: the bits, the day and its free 抽取 left, the 试炼 drawn (and its 灵兽), 玄武灵兽 taken. */
  xwu?: { p?: number; day?: string; l?: number; ti?: number; i?: number; gp?: boolean };
}
export interface SihuangOwner extends PetOwner {
  items?: Record<string, Record<string, number>>;
  xingbi?: number;
  sihuang?: SihuangRec;
}
export interface SihuangDeps {
  load(ctx: XtContext): Promise<SihuangOwner>;
  save(o: PetOwner): Promise<void>;
  today(): string;
  now(): number;
  tables(): Promise<PetTables>;
}

/** 白皇挑战's 血量 now (one back every 3 minutes, to 30) and the seconds before the next. */
export function wkcBlood(w: NonNullable<SihuangRec["wkc"]>, now: number): { blood: number; cd: number } {
  let blood = w.blood ?? WKC.start;
  let at = w.at ?? now;
  if (blood >= WKC.max) return { blood: WKC.max, cd: -1 };
  const gained = Math.floor((now - at) / WKC.regenMs);
  blood = Math.min(WKC.max, blood + gained);
  at += gained * WKC.regenMs;
  w.blood = blood;
  w.at = blood >= WKC.max ? now : at;
  return { blood, cd: blood >= WKC.max ? -1 : Math.max(1, Math.ceil((at + WKC.regenMs - now) / 1000)) };
}

export function installSihuang(world: World, deps: SihuangDeps): void {
  const rec = (o: SihuangOwner) => (o.sihuang ??= {});
  const pay = (o: SihuangOwner, n: number) => {
    if ((o.xingbi ?? 0) < n) return false;
    o.xingbi = (o.xingbi ?? 0) - n;
    return true;
  };
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [c, b] of msgs) ctx.reply(b, c);
  };
  const bag = (o: SihuangOwner, t: string) => ((o.items ??= {})[t] ??= {});
  const has = (o: SihuangOwner, line: number[]) =>
    [...(o.pets ?? []), ...(o.storage ?? [])].some((p: PetRecord) => line.includes(p.race)) || (bag(o, "5")[String(line[0])] ?? 0) > 0;

  // 天启四皇
  world.xt(`${H}.140808FKC_panel`, async (ctx) => {
    const o = await deps.load(ctx);
    const p = SIHUANG_PETS.reduce((a, line, i) => a | (has(o, line) ? 1 << i : 0), 0);
    ctx.reply({ p, t: rec(o).taken ?? 0 }, "140808FKC_panel");
  });
  world.xt(`${H}.140808FKC_take`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const i = Number(ctx.params.i) | 0;
    const page = SIHUANG_CLOTHES[i];
    if (!page || ((r.taken ?? 0) & (1 << i)) || !has(o, SIHUANG_PETS[2 * i]) || !has(o, SIHUANG_PETS[2 * i + 1])) {
      return ctx.reply({ suc: false, bn: [] }, "140808FKC_take");
    }
    r.taken = (r.taken ?? 0) | (1 << i);
    const clothes = bag(o, "0");
    for (const id of page) clothes[String(id)] = (clothes[String(id)] ?? 0) + 1;
    await deps.save(o);
    for (const id of page) ctx.reply({ amount: `0_${id}_0_1` }, "onAmountUpdated");
    ctx.reply({ suc: true, bn: page.map((id) => ({ type: 0, id, num: 1 })) }, "140808FKC_take");
  });

  // 白皇挑战
  const wkc = (o: SihuangOwner) => (rec(o).wkc ??= {});
  const wkcEnd = (o: SihuangOwner): Msg[] => {
    const w = wkc(o);
    if ((w.stage ?? 0) < WKC.stages || w.egg) return [];
    w.egg = true;
    return eggNow(o, WKC.egg);
  };
  world.xt(`${H}.140808WKC_panel`, async (ctx) => {
    const o = await deps.load(ctx);
    const w = wkc(o);
    const { blood, cd } = wkcBlood(w, deps.now());
    await deps.save(o);
    ctx.reply({ pro: WKC.stages - Math.min(WKC.stages, w.stage ?? 0), p: blood, cd }, "140808WKC_panel");
  });
  const wkcBuy = (cmd: string, price: (s: number) => number, apply: (o: SihuangOwner) => Msg[]) =>
    world.xt(`${H}.${cmd}`, async (ctx) => {
      const o = await deps.load(ctx);
      const s = wkc(o).stage ?? 0;
      if (cmd !== "140808WKC_buypower" && s >= WKC.stages) return ctx.reply({ r: 0 }, cmd);
      if (!pay(o, price(s))) return ctx.reply({ r: 101 }, cmd);
      const msgs = apply(o);
      await deps.save(o);
      ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
      send(ctx, msgs);
      ctx.reply({ r: 1 }, cmd);
    });
  wkcBuy("140808WKC_buypass", (s) => WKC.pass[s], (o) => {
    const w = wkc(o);
    w.stage = (w.stage ?? 0) + 1;
    return wkcEnd(o);
  });
  wkcBuy("140808WKC_buyonce", (s) => WKC.once[s], (o) => {
    wkc(o).stage = WKC.stages;
    return wkcEnd(o);
  });
  wkcBuy("140808WKC_buypower", () => WKC.power, (o) => {
    const w = wkc(o);
    w.blood = WKC.max;
    w.at = deps.now();
    return [];
  });
  /** At the fight's end: as much 血量 as 亚比 fell. */
  const bleed = (o: SihuangOwner) => {
    const w = wkc(o);
    const { blood } = wkcBlood(w, deps.now());
    const fallen = (o.pets ?? []).filter((p) => p.hp <= 0).length;
    w.blood = Math.max(0, blood - fallen);
    if (blood >= WKC.max && w.blood < WKC.max) w.at = deps.now();
  };
  addHandlerFight(world, "140808WKC_f", async (_ctx, owner) => {
    const o = owner as SihuangOwner;
    const w = wkc(o);
    const s = w.stage ?? 0;
    if (s >= WKC.stages) return "你已经战胜白皇星焰了！";
    const standing = (o.pets ?? []).filter((p) => p.hp > 0).length;
    if (wkcBlood(w, deps.now()).blood < standing) return "你的血量不足背包亚比数，不能再挑战了！";
    const [first, ...rest] = WKC.foes[s];
    return {
      race: first.race,
      level: first.level,
      asked: first.race,
      team: rest,
      deadline: WKC.timed[s] ? 10 : undefined,
      onWin: (x) => {
        bleed(x as SihuangOwner);
        const ww = wkc(x as SihuangOwner);
        ww.stage = Math.min(WKC.stages, (ww.stage ?? 0) + 1);
        return wkcEnd(x as SihuangOwner);
      },
      onLose: (x) => {
        bleed(x as SihuangOwner);
        return [];
      },
    };
  });

  // 龙皇挑战
  const de = (o: SihuangOwner) => {
    const d = (rec(o).de ??= {});
    if (d.day !== deps.today()) {
      d.day = deps.today();
      d.tries = DE.tries;
    }
    return d;
  };
  const deEnd = (o: SihuangOwner): Msg[] => {
    const d = de(o);
    if ((d.stage ?? 0) < DE.stages || d.egg) return [];
    d.egg = true;
    return eggNow(o, DE.egg);
  };
  const deNext = (o: SihuangOwner, to?: number): Msg[] => {
    const d = de(o);
    d.stage = Math.min(DE.stages, to ?? (d.stage ?? 0) + 1);
    d.s1 = false;
    return deEnd(o);
  };
  world.xt(`${H}.140822DE_panel`, async (ctx) => {
    const o = await deps.load(ctx);
    const d = de(o);
    await deps.save(o);
    const s = d.stage ?? 0;
    ctx.reply({ b: d.bless ? 1 : 0, s, t: s === 3 ? d.tries ?? DE.tries : -1 }, "140822DE_panel");
  });
  world.xt(`${H}.140822DE_bless`, async (ctx) => {
    const o = await deps.load(ctx);
    const d = de(o);
    const items = bag(o, "2");
    if (d.bless || (items[String(DE.bless)] ?? 0) <= 0) return ctx.reply({ suc: false }, "140822DE_bless");
    items[String(DE.bless)] -= 1;
    d.bless = true;
    await deps.save(o);
    ctx.reply({ amount: `2_${DE.bless}_0_-1` }, "onAmountUpdated");
    ctx.reply({ suc: true }, "140822DE_bless");
  });
  const deUse = (cmd: string, item: (s: number) => number, all: boolean) =>
    world.xt(`${H}.${cmd}`, async (ctx) => {
      const o = await deps.load(ctx);
      const s = de(o).stage ?? 0;
      const id = item(s);
      const items = bag(o, "2");
      if (s >= DE.stages || (items[String(id)] ?? 0) <= 0) return ctx.reply({ r: 0 }, cmd);
      items[String(id)] -= 1;
      const msgs = deNext(o, all ? DE.stages : undefined);
      await deps.save(o);
      ctx.reply({ amount: `2_${id}_0_-1` }, "onAmountUpdated");
      send(ctx, msgs);
      ctx.reply({ r: 1 }, cmd);
    });
  deUse("140822DE_useN", (s) => DE.tickets[s], false);
  deUse("140822DE_useO", () => DE.allTicket, true);
  const deBuy = (cmd: string, prices: number[], all: boolean) =>
    world.xt(`${H}.${cmd}`, async (ctx) => {
      const o = await deps.load(ctx);
      const s = de(o).stage ?? 0;
      if (s >= DE.stages) return ctx.reply({ r: 0 }, cmd);
      if (!pay(o, prices[s])) return ctx.reply({ r: 101 }, cmd);
      const msgs = deNext(o, all ? DE.stages : undefined);
      await deps.save(o);
      ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
      send(ctx, msgs);
      ctx.reply({ r: 1 }, cmd);
    });
  deBuy("140822DE_buyN", DE.pass, false);
  deBuy("140822DE_buyO", DE.once, true);
  world.xt(`${H}.140822DE_stage2`, async (ctx) => {
    const o = await deps.load(ctx);
    const d = de(o);
    if ((d.stage ?? 0) !== 1 || !d.s1) return ctx.reply({ suc: false }, "140822DE_stage2");
    const msgs = deNext(o);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ suc: true }, "140822DE_stage2");
  });
  addHandlerFight(world, "140822DE", async (_ctx, owner) => {
    const o = owner as SihuangOwner;
    const d = de(o);
    const s = d.stage ?? 0;
    if (s >= DE.stages) return "你已经通过了龙皇挑战了！";
    if (s === 3 && (d.tries ?? 0) <= 0) return "今天的挑战次数已经用完了，明天再来吧！";
    if (s === 3) d.tries = (d.tries ?? DE.tries) - 1;
    const blessed = !!d.bless;
    d.bless = false;
    const bless = (b: Battle) => {
      if (blessed) (b.bagUp ??= [])[b.mine.slot] = [{ stats: ["atk", "def", "satk", "sdef", "spd"], delta: 1 }];
    };
    if (s === 0) {
      return {
        race: DE.dummy.race,
        level: DE.dummy.level,
        hurt: {
          rounds: DE.dummy.rounds,
          hp: DE.dummy.hp,
          keep: (x, dealt) => {
            if (dealt >= DE.hurtNeed && (de(x as SihuangOwner).stage ?? 0) === 0) deNext(x as SihuangOwner);
          },
        },
        boss: { healFrac: DE.dummy.heal },
        adjust: bless,
      };
    }
    const [first, ...rest] = DE.foes[s];
    return {
      race: first.race,
      level: first.level,
      asked: first.race,
      team: rest,
      boss: s === 3 ? { upEvery: { every: 3, stats: ["atk", "satk"], delta: 1, words: "战斗愈演愈烈，龙皇辉斗的双攻提升了！" } } : undefined,
      adjust: bless,
      onWin: (x) => {
        const dd = de(x as SihuangOwner);
        // The second stage: the panel counts the 亚比 felled and confirms it (140822DE_stage2).
        if (s === 1) {
          dd.s1 = true;
          return [];
        }
        return deNext(x as SihuangOwner);
      },
    };
  });

  // 雀皇紫辰
  const bk = (o: SihuangOwner) => {
    const b = (rec(o).bk ??= {});
    if (b.day !== deps.today()) {
      b.day = deps.today();
      b.left = undefined;
    }
    const epic = (b.ns ?? 0) >= BK.seals;
    b.left ??= epic ? BK.tries.map(() => BK.epicTries) : BK.tries.slice();
    b.energy ??= [0, 0, 0, 0];
    return b;
  };
  /** 封印 passed: the next; the 4th done, the egg (once) and 史诗挑战's tries. */
  const bkPass = (o: SihuangOwner, all = false): { msgs: Msg[]; bn: object[] } => {
    const b = bk(o);
    b.ns = all ? BK.seals : Math.min(BK.seals, (b.ns ?? 0) + 1);
    if (b.ns < BK.seals || b.egg) return { msgs: [], bn: [] };
    b.egg = true;
    b.left = BK.tries.map(() => BK.epicTries);
    return { msgs: eggNow(o, BK.egg), bn: [{ type: 5, id: BK.egg, num: 1 }] };
  };
  /** 史诗能量 for 封印 i; full, its 星辉雀皇 装备. */
  const bkEnergy = (o: SihuangOwner, i: number, n: number): { gained: number; msgs: Msg[]; bn: object[] } => {
    const e = bk(o).energy!;
    const before = e[i] ?? 0;
    e[i] = Math.min(BK.energy, before + n);
    if (before >= BK.energy || e[i] < BK.energy) return { gained: e[i] - before, msgs: [], bn: [] };
    const card = BK.cards[i];
    const cards = bag(o, "8");
    cards[String(card)] = (cards[String(card)] ?? 0) + 1;
    return { gained: e[i] - before, msgs: [["onAmountUpdated", { amount: `8_${card}_0_1` }]], bn: [{ type: 8, id: card, num: 1 }] };
  };
  world.xt(`${H}.140912BK_panel`, async (ctx) => {
    const o = await deps.load(ctx);
    const b = bk(o);
    await deps.save(o);
    ctx.reply({ ns: b.ns ?? 0, t: b.left, p: b.energy }, "140912BK_panel");
  });
  const bkDone = async (ctx: XtContext, o: SihuangOwner, cmd: string, r: { msgs: Msg[]; bn: object[] }, item?: number) => {
    await deps.save(o);
    if (item) ctx.reply({ amount: `2_${item}_0_-1` }, "onAmountUpdated");
    else ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    send(ctx, r.msgs);
    ctx.reply({ r: 1, bn: r.bn }, cmd);
  };
  world.xt(`${H}.140912BK_bs`, async (ctx) => {
    const o = await deps.load(ctx);
    const ns = bk(o).ns ?? 0;
    if (ns >= BK.seals) return ctx.reply({ r: 0, bn: [] }, "140912BK_bs");
    if (!pay(o, BK.pass[ns])) return ctx.reply({ r: 101, bn: [] }, "140912BK_bs");
    await bkDone(ctx, o, "140912BK_bs", bkPass(o));
  });
  world.xt(`${H}.140912BK_bo`, async (ctx) => {
    const o = await deps.load(ctx);
    const ns = bk(o).ns ?? 0;
    if (ns >= BK.bird.length) return ctx.reply({ r: 0, bn: [] }, "140912BK_bo");
    if (!pay(o, BK.bird[ns])) return ctx.reply({ r: 101, bn: [] }, "140912BK_bo");
    await bkDone(ctx, o, "140912BK_bo", bkPass(o, true));
  });
  const bkTicket = (cmd: string, all: boolean) =>
    world.xt(`${H}.${cmd}`, async (ctx) => {
      const o = await deps.load(ctx);
      const ns = bk(o).ns ?? 0;
      const id = all ? BK.allTicket : BK.tickets[ns];
      const items = bag(o, "2");
      if (ns >= BK.seals || (items[String(id)] ?? 0) <= 0) return ctx.reply({ r: 0, bn: [] }, cmd);
      items[String(id)] -= 1;
      await bkDone(ctx, o, cmd, bkPass(o, all), id);
    });
  bkTicket("140912BK_is", false);
  bkTicket("140912BK_io", true);
  world.xt(`${H}.140912BK_bp`, async (ctx) => {
    const o = await deps.load(ctx);
    const b = bk(o);
    const i = Number(ctx.params.i) | 0;
    const n = Number(ctx.params.n) | 0;
    if ((b.ns ?? 0) < BK.seals || i < 0 || i >= BK.seals || n <= 0 || n > BK.energy - (b.energy![i] ?? 0)) return ctx.reply({ r: 0, bn: [] }, "140912BK_bp");
    if (!pay(o, n * BK.energyPrice)) return ctx.reply({ r: 101, bn: [] }, "140912BK_bp");
    const r = bkEnergy(o, i, n);
    await bkDone(ctx, o, "140912BK_bp", r);
  });
  addHandlerFight(world, "140912BK", async (ctx, owner) => {
    const o = owner as SihuangOwner;
    const b = bk(o);
    const ns = b.ns ?? 0;
    const epic = ns >= BK.seals;
    const i = Number(ctx.params.i) | 0;
    if (i < 0 || i >= BK.seals || (!epic && i !== ns)) return "这个封印现在还不能挑战哦！";
    if (epic && (b.energy![i] ?? 0) >= BK.energy) return "你的史诗能量已经满啦，赶紧去其他史诗挑战吧！";
    const left = b.left![i];
    if (left === 0) return "今天已经没有挑战次数了哦！";
    if (left > 0) b.left![i] = left - 1;
    const foe = BK.foes[i];
    return {
      race: foe.race,
      level: foe.level,
      asked: foe.race,
      onWin: (x) => {
        const xo = x as SihuangOwner;
        if (!epic) return (bk(xo).ns ?? 0) === i ? bkPass(xo).msgs : [];
        const r = bkEnergy(xo, i, BK.energyWin);
        return [...r.msgs, ["140912BK_win", { p: r.gained, bn: r.bn }]];
      },
    };
  });

  // 红莲羽朱雀
  const urf = (o: SihuangOwner) => {
    const u = (rec(o).urf ??= {});
    if (u.day !== deps.today()) {
      u.day = deps.today();
      u.lost = 0;
    }
    return u;
  };
  const urfNext = (o: SihuangOwner, all = false) => {
    const u = urf(o);
    u.p = all ? URF.stages : Math.min(URF.stages, (u.p ?? 0) + 1);
    u.lost = 0;
  };
  world.xt(`${H}.URF-140912_p`, async (ctx) => {
    const o = await deps.load(ctx);
    const u = urf(o);
    await deps.save(o);
    ctx.reply({ p: u.p ?? 0, t: u.lost ?? 0, gp: u.gp ? 1 : 0 }, "URF-140912_p");
  });
  const urfBuy = (cmd: string, prices: number[], all: boolean) =>
    world.xt(`${H}.${cmd}`, async (ctx) => {
      const o = await deps.load(ctx);
      const p = urf(o).p ?? 0;
      if (p >= URF.stages) return ctx.reply({ r: 0 }, cmd);
      if (!pay(o, prices[p])) return ctx.reply({ r: 101 }, cmd);
      urfNext(o, all);
      await deps.save(o);
      ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
      ctx.reply({ r: 1 }, cmd);
    });
  urfBuy("URF-140912_bp", URF.pass, false);
  urfBuy("URF-140912_bu", URF.once, true);
  const urfTicket = (cmd: string, all: boolean) =>
    world.xt(`${H}.${cmd}`, async (ctx) => {
      const o = await deps.load(ctx);
      const p = urf(o).p ?? 0;
      const id = all ? URF.allTicket : URF.tickets[p];
      const items = bag(o, "2");
      if (p >= URF.stages || (items[String(id)] ?? 0) <= 0) return ctx.reply({ r: 0 }, cmd);
      items[String(id)] -= 1;
      urfNext(o, all);
      await deps.save(o);
      ctx.reply({ amount: `2_${id}_0_-1` }, "onAmountUpdated");
      ctx.reply({ r: 1 }, cmd);
    });
  urfTicket("URF-140912_ut", false);
  urfTicket("URF-140912_ust", true);
  world.xt(`${H}.URF-140912_evo`, async (ctx) => {
    const o = await deps.load(ctx);
    const u = urf(o);
    const id = Number(ctx.params.pId) | 0;
    const pet = [...(o.pets ?? []), ...(o.storage ?? [])].find((x) => x.id === id);
    if ((u.p ?? 0) !== URF.stages || !pet || !URF.from.includes(pet.race)) return ctx.reply({ r: 0 }, "URF-140912_evo");
    const t = await deps.tables();
    const fresh = makePet(t, URF.evolved, pet.level, deps.today(), pet.id, pet.character);
    pet.race = URF.evolved;
    pet.skills = fresh.skills;
    pet.learned = learntFor(t, URF.evolved, pet.level, fresh.skills);
    u.p = URF.stages + 1;
    await deps.save(o);
    if ((o.pets ?? []).includes(pet)) ctx.reply({ pm: detailOf(pet, o, t) }, "2201");
    ctx.reply({ r: 1 }, "URF-140912_evo");
  });
  world.xt(`${H}.URF-140912_gainPet`, async (ctx) => {
    const o = await deps.load(ctx);
    const u = urf(o);
    if (u.gp) return ctx.reply({ r: 0, bn: [] }, "URF-140912_gainPet");
    const t = await deps.tables();
    const pet = newPet(o, t, URF.young, 1, deps.today());
    u.gp = true;
    const inBag = (o.pets ??= []).length < 6;
    if (inBag) o.pets.push(pet);
    else (o.storage ??= []).push(pet);
    await deps.save(o);
    if (inBag) ctx.reply({ pm: detailOf(pet, o, t) }, "2201");
    else ctx.reply({ msg: "朱雀幼灵已经放进了亚比仓库" }, "2201");
    ctx.reply({ r: 1, bn: [] }, "URF-140912_gainPet");
  });
  addHandlerFight(world, "URF-140912", async (_ctx, owner, t) => {
    const o = owner as SihuangOwner;
    const u = urf(o);
    const p = u.p ?? 0;
    if (p >= URF.stages) return "你已经完成了朱雀的究极挑战！";
    if ((u.lost ?? 0) >= URF.tries[p]) return "今天的挑战次数已经用完了，明天再来吧。";
    const foe = URF.foes[p];
    const won = (x: PetOwner): Msg[] => {
      if ((urf(x as SihuangOwner).p ?? 0) === p) urfNext(x as SihuangOwner);
      return [];
    };
    const lost = (x: PetOwner): Msg[] => {
      const uu = urf(x as SihuangOwner);
      uu.lost = (uu.lost ?? 0) + 1;
      return [];
    };
    const adjust = (b: Battle) => {
      if (p === 0) b.insist = URF.hold;
      if (p === 1) {
        // "控制红莲羽朱雀": a 红莲羽朱雀 lent, full, alone.
        const lent = makePet(t, URF.lent.race, URF.lent.level, deps.today(), -1);
        lent.hp = statsOf(lent, t)[0];
        b.mine = fighter(0, lent, o.id, t);
        b.solo = true;
        b.keep = lent.id;
        b.keepText = "红莲羽朱雀被击败了，挑战失败！";
        b.noAward = true;
      }
    };
    return {
      race: foe.race,
      level: foe.level,
      asked: foe.race,
      boss: p === 3 ? { statusEvery: { every: 4, statuses: ["烧伤"] } } : undefined,
      adjust,
      onWin: won,
      onLose: lost,
    };
  });

  // 玄皇挑战
  const xhc = (o: SihuangOwner) => {
    const x = (rec(o).xhc ??= {});
    if (x.day !== deps.today()) {
      x.day = deps.today();
      x.lt = XHC.tries;
    }
    return x;
  };
  /** 封印 passed: the next; the last, the egg (once). */
  const xhcPass = (o: SihuangOwner, all = false): { msgs: Msg[]; bn: object[] } => {
    const x = xhc(o);
    x.p = all ? XHC.seals : Math.min(XHC.seals, (x.p ?? 0) + 1);
    if (x.p < XHC.seals || x.egg) return { msgs: [], bn: [] };
    x.egg = true;
    return { msgs: eggNow(o, XHC.egg), bn: [{ type: 5, id: XHC.egg, num: 1 }] };
  };
  world.xt(`${H}.140926XHC_panel`, async (ctx) => {
    const o = await deps.load(ctx);
    const x = xhc(o);
    await deps.save(o);
    ctx.reply({ p: x.p ?? 0, lt: x.lt ?? XHC.tries }, "140926XHC_panel");
  });
  const xhcBuy = (cmd: string, prices: number[], all: boolean) =>
    world.xt(`${H}.${cmd}`, async (ctx) => {
      const o = await deps.load(ctx);
      const p = xhc(o).p ?? 0;
      if (p >= XHC.seals || prices[p] === undefined) return ctx.reply({ r: 0, bn: [] }, cmd);
      if (!pay(o, prices[p])) return ctx.reply({ r: 101, bn: [] }, cmd);
      const r = xhcPass(o, all);
      await deps.save(o);
      ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
      send(ctx, r.msgs);
      ctx.reply({ r: 1, bn: r.bn }, cmd);
    });
  xhcBuy("140926XHC_buypass", XHC.pass, false);
  xhcBuy("140926XHC_buyonce", XHC.once, true);
  addHandlerFight(world, "140926XHC_f", async (_ctx, owner) => {
    const o = owner as SihuangOwner;
    const x = xhc(o);
    const p = x.p ?? 0;
    if (p >= XHC.seals) return "你已经战胜玄皇耀凌了！";
    if (p === XHC.seals - 1) {
      if ((x.lt ?? 0) <= 0) return "今天的挑战次数已经用完了，明天再来吧！";
      x.lt = (x.lt ?? XHC.tries) - 1;
    }
    const foe = XHC.foes[p];
    const last = p === XHC.seals - 1;
    return {
      race: foe.race,
      level: foe.level,
      asked: foe.race,
      boss: { element: last ? { kinds: XHC.elements, chance: 100, rotate: XHC.rotate } : { kinds: [XHC.elements[p]], chance: XHC.chance } },
      onWin: (w) => ((xhc(w as SihuangOwner).p ?? 0) === p ? xhcPass(w as SihuangOwner).msgs : []),
    };
  });

  // 断海流玄武
  const xwu = (o: SihuangOwner) => {
    const x = (rec(o).xwu ??= {});
    if (x.day !== deps.today()) {
      x.day = deps.today();
      x.l = XWU.lotteries;
    }
    return x;
  };
  const bit = (x: NonNullable<SihuangRec["xwu"]>, n: number) => ((x.p ?? 0) & (1 << n)) !== 0;
  const trainsDone = (x: NonNullable<SihuangRec["xwu"]>) => [0, 1, 2, 3, 4, 5].filter((n) => bit(x, n)).length;
  /** The 试炼 to pass now: the one drawn, else (4 done) the 终极试炼. */
  const xwuNow = (x: NonNullable<SihuangRec["xwu"]>) =>
    x.ti !== undefined ? x.ti : trainsDone(x) >= XWU.need && !bit(x, XWU.final) ? XWU.final : -1;
  const xwuDone = (x: NonNullable<SihuangRec["xwu"]>, n: number) => {
    x.p = (x.p ?? 0) | (1 << n);
    x.ti = undefined;
    x.i = undefined;
  };
  const draw = (x: NonNullable<SihuangRec["xwu"]>) => {
    const open = [0, 1, 2, 3, 4, 5].filter((n) => !bit(x, n));
    const from = open.length ? open : [0, 1, 2, 3, 4, 5];
    x.ti = from[Math.floor(Math.random() * from.length)];
    x.i = x.ti === 5 ? Math.floor(Math.random() * XWU.beasts.length) : 0;
  };
  world.xt(`${H}.XWU-140926_p`, async (ctx) => {
    const o = await deps.load(ctx);
    const x = xwu(o);
    await deps.save(o);
    ctx.reply({ p: x.p ?? 0, l: x.l ?? XWU.lotteries, gp: x.gp ? 1 : 0 }, "XWU-140926_p");
  });
  world.xt(`${H}.XWU-140926_rt`, async (ctx) => {
    const o = await deps.load(ctx);
    const x = xwu(o);
    if ((x.l ?? 0) <= 0 || bit(x, XWU.final)) return ctx.reply({ ti: x.ti ?? 0, i: x.i ?? 0 }, "XWU-140926_rt");
    x.l = (x.l ?? XWU.lotteries) - 1;
    draw(x);
    await deps.save(o);
    ctx.reply({ ti: x.ti, i: x.i }, "XWU-140926_rt");
  });
  world.xt(`${H}.XWU-140926_br`, async (ctx) => {
    const o = await deps.load(ctx);
    const x = xwu(o);
    if (bit(x, XWU.final)) return ctx.reply({ r: 0 }, "XWU-140926_br");
    if (!pay(o, XWU.lottery)) return ctx.reply({ r: 101 }, "XWU-140926_br");
    draw(x);
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    ctx.reply({ r: 1, ti: x.ti, i: x.i }, "XWU-140926_br");
  });
  world.xt(`${H}.XWU-140926_pa`, async (ctx) => {
    const o = await deps.load(ctx);
    const x = xwu(o);
    if (x.ti !== undefined && XWU.quiz.includes(x.ti)) {
      if (ctx.params.w === true || ctx.params.w === "true" || ctx.params.w === 1) xwuDone(x, x.ti);
      else {
        x.ti = undefined;
        x.i = undefined;
      }
      await deps.save(o);
    }
    ctx.reply({}, "XWU-140926_pa");
  });
  world.xt(`${H}.XWU-140926_bp`, async (ctx) => {
    const o = await deps.load(ctx);
    const x = xwu(o);
    const n = xwuNow(x);
    if (n < 0) return ctx.reply({ r: 0 }, "XWU-140926_bp");
    if (!pay(o, XWU.pass[n])) return ctx.reply({ r: 101 }, "XWU-140926_bp");
    xwuDone(x, n);
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    ctx.reply({ r: 1 }, "XWU-140926_bp");
  });
  world.xt(`${H}.XWU-140926_be`, async (ctx) => {
    const o = await deps.load(ctx);
    const x = xwu(o);
    if (bit(x, XWU.final)) return ctx.reply({ r: 0 }, "XWU-140926_be");
    if (!pay(o, XWU.all)) return ctx.reply({ r: 101 }, "XWU-140926_be");
    for (let n = 0; n <= XWU.final; n++) xwuDone(x, n);
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    ctx.reply({ r: 1 }, "XWU-140926_be");
  });
  world.xt(`${H}.XWU-140926_evo`, async (ctx) => {
    const o = await deps.load(ctx);
    const x = xwu(o);
    const id = Number(ctx.params.pId) | 0;
    const pet = [...(o.pets ?? []), ...(o.storage ?? [])].find((p) => p.id === id);
    if (!bit(x, XWU.final) || bit(x, XWU.evolvedBit) || !pet || !XWU.from.includes(pet.race)) return ctx.reply({ r: 0 }, "XWU-140926_evo");
    const t = await deps.tables();
    // "进化产生的断海流玄武为1级，0学习力": its 性格 and 天赋 kept.
    const fresh = makePet(t, XWU.evolved, 1, deps.today(), pet.id, pet.character);
    pet.race = XWU.evolved;
    pet.level = 1;
    pet.exp = 0;
    pet.ev = [0, 0, 0, 0, 0, 0];
    pet.skills = fresh.skills;
    pet.learned = learntFor(t, XWU.evolved, 1, fresh.skills);
    pet.hp = statsOf(pet, t)[0];
    x.p = (x.p ?? 0) | (1 << XWU.evolvedBit);
    await deps.save(o);
    if ((o.pets ?? []).includes(pet)) ctx.reply({ pm: detailOf(pet, o, t) }, "2201");
    ctx.reply({ r: 1 }, "XWU-140926_evo");
  });
  world.xt(`${H}.XWU-140926_gainPet`, async (ctx) => {
    const o = await deps.load(ctx);
    const x = xwu(o);
    if (x.gp) return ctx.reply({ r: 0, bn: [] }, "XWU-140926_gainPet");
    const t = await deps.tables();
    const pet = newPet(o, t, XWU.from[0], 1, deps.today());
    x.gp = true;
    const inBag = (o.pets ??= []).length < 6;
    if (inBag) o.pets.push(pet);
    else (o.storage ??= []).push(pet);
    await deps.save(o);
    if (inBag) ctx.reply({ pm: detailOf(pet, o, t) }, "2201");
    else ctx.reply({ msg: "玄武灵兽已经放进了亚比仓库" }, "2201");
    ctx.reply({ r: 1, bn: [] }, "XWU-140926_gainPet");
  });
  addHandlerFight(world, "XWU-140926", async (_ctx, owner) => {
    const o = owner as SihuangOwner;
    const x = xwu(o);
    const n = xwuNow(x);
    const foe = n === XWU.final ? XWU.last : n === 5 ? XWU.beasts[x.i ?? 0] : XWU.foes[n];
    if (!foe) return "先抽取一个试炼吧！";
    return {
      race: foe.race,
      level: foe.level,
      asked: foe.race,
      onWin: (w) => {
        const xx = xwu(w as SihuangOwner);
        if (xwuNow(xx) === n) xwuDone(xx, n);
        return [];
      },
      onLose: (w) => {
        // Lost: the 试炼 is to be drawn again ("现在退出就要重新抽取了").
        const xx = xwu(w as SihuangOwner);
        if (n !== XWU.final && xx.ti === n) {
          xx.ti = undefined;
          xx.i = undefined;
        }
        return [];
      },
    };
  });

  // 凌天霸青龙
  const gdee = (o: SihuangOwner) => {
    const g = (rec(o).gdee ??= {});
    if (g.day !== deps.today()) {
      g.day = deps.today();
      g.lts = GDEE.tries.slice();
    }
    g.lts ??= GDEE.tries.slice();
    return g;
  };
  const gdeeNext = (o: SihuangOwner, all = false) => {
    const g = gdee(o);
    g.p = all ? GDEE.seals : Math.min(GDEE.seals, (g.p ?? 0) + 1);
  };
  world.xt(`${H}.140822GDEE_panel`, async (ctx) => {
    const o = await deps.load(ctx);
    const g = gdee(o);
    await deps.save(o);
    ctx.reply({ p: g.p ?? 0, lts: g.lts, gp: g.gp ? 1 : 0 }, "140822GDEE_panel");
  });
  const gdeeBuy = (cmd: string, prices: number[], all: boolean) =>
    world.xt(`${H}.${cmd}`, async (ctx) => {
      const o = await deps.load(ctx);
      const p = gdee(o).p ?? 0;
      if (p >= GDEE.seals) return ctx.reply({ r: 0 }, cmd);
      if (!pay(o, prices[p])) return ctx.reply({ r: 101 }, cmd);
      gdeeNext(o, all);
      await deps.save(o);
      ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
      ctx.reply({ r: 1 }, cmd);
    });
  gdeeBuy("140822GDEE_buypass", GDEE.pass, false);
  gdeeBuy("140822GDEE_once", GDEE.once, true);
  world.xt(`${H}.140822GDEE_lucky`, async (ctx) => {
    const o = await deps.load(ctx);
    const p = gdee(o).p ?? 0;
    const all = ctx.params.all === true || ctx.params.all === "true" || ctx.params.all === 1;
    if (p >= GDEE.seals) return ctx.reply({ r: 0 }, "140822GDEE_lucky");
    const id = all ? GDEE.allTicket : GDEE.tickets[p];
    const items = bag(o, "2");
    if ((items[String(id)] ?? 0) <= 0) return ctx.reply({ r: 5 }, "140822GDEE_lucky");
    items[String(id)] -= 1;
    gdeeNext(o, all);
    await deps.save(o);
    ctx.reply({ amount: `2_${id}_0_-1` }, "onAmountUpdated");
    ctx.reply({ r: 1 }, "140822GDEE_lucky");
  });
  world.xt(`${H}.140822GDEE_evo`, async (ctx) => {
    const o = await deps.load(ctx);
    const g = gdee(o);
    const id = Number(ctx.params.pid) | 0;
    const pet = [...(o.pets ?? []), ...(o.storage ?? [])].find((x) => x.id === id);
    if ((g.p ?? 0) !== GDEE.seals || !pet || !GDEE.from.includes(pet.race)) return ctx.reply({ suc: false }, "140822GDEE_evo");
    const t = await deps.tables();
    const fresh = makePet(t, GDEE.evolved, pet.level, deps.today(), pet.id, pet.character);
    pet.race = GDEE.evolved;
    pet.skills = fresh.skills;
    pet.learned = learntFor(t, GDEE.evolved, pet.level, fresh.skills);
    g.p = GDEE.seals + 1;
    await deps.save(o);
    if ((o.pets ?? []).includes(pet)) ctx.reply({ pm: detailOf(pet, o, t) }, "2201");
    ctx.reply({ suc: true }, "140822GDEE_evo");
  });
  world.xt(`${H}.140822GDEE_gainPet`, async (ctx) => {
    const o = await deps.load(ctx);
    const g = gdee(o);
    if (g.gp) return ctx.reply({ r: 0, bn: [] }, "140822GDEE_gainPet");
    const t = await deps.tables();
    const pet = newPet(o, t, GDEE.young, 1, deps.today());
    g.gp = true;
    const inBag = (o.pets ??= []).length < 6;
    if (inBag) o.pets.push(pet);
    else (o.storage ??= []).push(pet);
    await deps.save(o);
    if (inBag) ctx.reply({ pm: detailOf(pet, o, t) }, "2201");
    else ctx.reply({ msg: "青龙幼灵已经放进了亚比仓库" }, "2201");
    ctx.reply({ r: 1, bn: [] }, "140822GDEE_gainPet");
  });
  const gdeeWon = (p: number) => (x: PetOwner): Msg[] => {
    if ((gdee(x as SihuangOwner).p ?? 0) === p) gdeeNext(x as SihuangOwner);
    return [];
  };
  /** A try of the 封印 (the last two count). */
  const gdeeTry = (g: NonNullable<SihuangRec["gdee"]>, p: number): string | undefined => {
    const left = g.lts![p];
    if (left === 0) return "今天的挑战次数已经用完了，明天再来吧。";
    if (left > 0) g.lts![p] = left - 1;
    return undefined;
  };
  // 超越自我: the other three 究极灵兽 beside the player (a team's battle).
  addTeamFight(world, "handler:140822GDEE_f", async (_ctx, owner) => {
    const o = owner as SihuangOwner;
    const g = gdee(o);
    if ((g.p ?? 0) !== 1) return null;
    const [foe] = GDEE.foes[1];
    return {
      foes: [foe],
      asked: foe.race,
      onWin: gdeeWon(1),
      partners: () => [{ name: "究极灵兽", pets: GDEE.beasts.map((b) => ({ race: b.race, level: b.level })) }],
    };
  });
  addHandlerFight(world, "140822GDEE_f", async (_ctx, owner, t) => {
    const o = owner as SihuangOwner;
    const g = gdee(o);
    const p = g.p ?? 0;
    if (p >= GDEE.seals) return "你已经通过了全部封印了哦。";
    const refused = gdeeTry(g, p);
    if (refused) return refused;
    const [first, ...rest] = GDEE.foes[p];
    return {
      race: first.race,
      level: first.level,
      asked: first.race,
      team: rest,
      onWin: gdeeWon(p),
      adjust: (b: Battle) => {
        if (p !== 0) return;
        // "在与龙皇的战斗中坚持8个回合": a 凌天霸青龙 lent, full, alone.
        b.insist = GDEE.hold;
        const lent = makePet(t, GDEE.lent.race, GDEE.lent.level, deps.today(), -1);
        lent.hp = statsOf(lent, t)[0];
        b.mine = fighter(0, lent, o.id, t);
        b.solo = true;
        b.keep = lent.id;
        b.keepText = "凌天霸青龙被击败了，挑战失败！";
        b.noAward = true;
      },
    };
  });
}
