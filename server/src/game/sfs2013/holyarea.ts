// 云空之国's activities of May 2014 (scene/holyarea, 数码迷城 and on). HolidayExtension:
//
// 盼达博士的心愿 (activityres/activity140509/pandadrpray, 数码迷城's btnPanda): the city rebuilt with 数码能源石,
// 10 a day, in four areas (信息塔 30 能源, 供电站 45, 净水站 75, 研究中心 100), each with four 奖品 on the
// way; the rest of an area for 2 星币 each 能源; all 250, 盼达博士's egg; three of its 专属紫装 for 星币 (the
// fourth is 研究中心's last 奖品). PDDPrayClient's commands:
//   PandaDoc_1 {}          -> {prg, f, flag}   each area's 能源, the egg taken, the 紫装 bought (bit i); the
//                                             day's 数码能源石 given first
//   PandaDoc_2 {id}        -> {c, bn}   a 数码能源石 used on area id: the 能源 it brought, the 奖品 reached
//   PandaDoc_3 {id, num}   -> {res, bn}   the rest of area id for 星币 (101 too few)
//   PandaDoc_4 {}          -> {bn}   盼达博士's egg, the city rebuilt
//   PandaDoc_5 {id}        -> {res, bn}   紫装 id (0–2: 盼达钢盾 90, 盼达护符 100, 盼达战靴 90 星币)
//
// 斗士豪达 (activityres/activity140509/haoda, btnhaoda): four 历险 in turn, 奥拉奇遇 (three questions, the
// client's), 圣光血脉 (盼达博士), 迷城之战 (暗影军团: 魔小兵, then 魔大将) and 热血乾坤 (斗士豪达), five tries a
// day at the fights; each passed for 星币 (28, 48, 88, 198); the last won, 斗士豪达's egg (the client shows it):
//   140509FighterHaoDa_panel {}    -> {p, lt}   the 历险 now (4: all), the day's tries left
//   140509FighterHaoDa_answer {}   -> {suc}     奥拉奇遇's questions answered
//   140509FighterHaoDa_buypass {}  -> {r}       the 历险 now passed for 星币 (101 too few)
//   startFight(99, {handler: "140509FighterHaoDa_f"})
//
// 数码迷城大冒险 (activityres/activity140509/roomescape, 盼达科技屋's btnmicheng): 盼达博士's 实验室, three
// floors of puzzles and fights (the room roomescapescene, its floor the scene's exlv), five times a day and
// five more for 10 星币 each; 实验室奖章 for each floor passed and for the 实验室's hidden 奖励, or 3 星币
// each, for 兰斯's egg, its four 专属装备 (once each) and 果实 (three a day):
//   140509DM_main {}     -> {t, b}    the times left today, the buys left
//   140509DM_buyT {}     -> {r}       one more time (101 too few 星币, 0 none left)
//   140509DM_start {i, l} -> {suc}    floor i begun (0: a time used; the next: the floor before passed)
//   140509DM_end {p}     -> {bn}      the 实验室 left (p: all passed), its 奖章
//   140509DM_bonus {}    -> {bn}      the hidden 奖励, once a time
//   140509DM_tip {}      -> {r}       a 解谜提示 for 3 星币
//   140509DM_ep {}       -> {t}       what each 奖励 has left (the first five once, the last two today)
//   140509DM_e {i}       -> {r, bn}   奖励 i for its 奖章 (0 too few, -1 none left)
//   140509DM_buyTo {n}   -> {r, bn}   n 奖章 for 3 星币 each
//
// 艾恩皇子的复国之路 (activityres/activity140430/aienprince, April 2014; opened by 艾恩 in 数码迷城: no room
// of this world has its tile): four 篇章 in turn, each with a 艾恩皇家 战术卡; 艾恩's egg, and an 艾恩
// raised to the level the 篇章 passed allow (30, 60, 80). AEPrinceClient's commands:
//   KingBack140501_p {}      -> {p, lv, lc, l, c, ln}   the 篇章 passed, the level allowed, -, 间章's 搜集 left
//                                today, its three 能量, 终章's waves left
//   startFight(99, {handler: "KingBack140501_jy"})   序章: the 暗黑杀手 (护靴, 2000 晶币)
//   KingBack140501_esw {} / _rsw {r}   次章's 特训 begun and won (护符): {bn}
//   KingBack140501_ebh {}    -> {r}   间章's 搜集 (ten a day): its 能量; all three at 30, 艾恩's egg and 护盾
//   KingBack140501_bebh {}   -> {r}   one more 搜集 for 5 星币
//   startFight(99, {handler: "KingBack140501_jm"})   终章: three waves, ten rounds each (圣剑)
//   KingBack140501_b {bn}    pushed on a fight's win: its 奖励
//   KingBack140501_lu {p}    -> {r}   艾恩 (or 艾小恩) p raised to the level allowed
//
// 极影艾恩 数码爆发 (activityres/activity140509/aynevolution, 数码迷城's btnAyn): 极影之力 (100) from its game,
// ten a day (after the third, three minutes between; or 5 星币 to go at once, 10 for one more); at 25, 60
// and 100 a 试炼 (斗士豪达, 盼达博士, 极影艾恩; or 15, 25, 35 星币): 5000 晶币 and 10000 经验, 极影艾恩's blue
// 战术卡, the 数码进化; then an 艾恩 brings 极影艾恩 (the 艾恩 kept). AynEvolutionClient's commands:
//   140509AynEvo_panel {}        -> {lt, p, st, got, cd}   the day's games left, the 极影之力, the 试炼 passed
//                                     (bit i), 极影艾恩 taken, the seconds to wait
//   140509AynEvo_submit {e, m, p} -> {p}   a game's 经验, 晶币 and 极影之力 (to the next 试炼's mark at most)
//   140509AynEvo_buycd {}        -> {r}    140509AynEvo_buytimes {} -> {r}
//   startFight(99, {handler: "140509AynEvo_f"})   the 试炼 now; 140509AynEvo_notify {win, bn} pushed at its end
//   140509AynEvo_buypass {}      -> {r, bn}   the 试炼 now passed for 星币
//   140509AynEvo_getpet {}       -> {suc, bn}   极影艾恩, for one who has an 艾恩 (or 艾小恩)
//
// 奋起吧，圣纹艾恩！ (activityres/activity140516/ae, 天极之岛's btnAiEn): 艾恩 healed by 昼夜灵力 (100) from its
// game, 飞翔的艾恩 (game/flyaien, 20 at most a game); from 50 the 圣纹爆发: 圣纹艾恩 at the level and 天赋 of
// the 灵力 come to (25: Lv20 十分常见, 50: Lv40 百里挑一, 75: Lv60 千载难逢, 100: Lv80 万众瞩目), for one who has
// an 艾恩 in his bag (the 艾恩 kept), once:
//   140516HolyAyn_panel {}       -> {p, got}
//   140516HolyAyn_submit {p}     -> {p, f}   a game's 灵力 (taken), the 灵力 full
//   140516HolyAyn_pet {}         -> {suc, bn}
//
// 天极宝藏洞 (activityres/activity140516/preciouscave, 天极之岛's btnprecious): a 宝藏洞 of three floors (the room
// preciouscavesc, its floor the scene's pcave_lv), five times a day and five more for 20 星币 each; on each
// floor three 亚比 on the colored 石台 give 宝石之力 (黄, 绿, 红; 10 at most), which break its eight 石板 for
// 天极宝石 and BOSS能量; the BOSS (伊莎女王, 战武巨神, 水魔将卡加) then, for 天极珍贵宝石 and the way down;
// the 宝石 for 水魔将卡加's egg (once) and things each day, or bought (2 星币, the 珍贵 5):
//   140516Hole_panel {}      -> {t, b}    the times left today, the buys left
//   140516Hole_buyT {}       -> {r}
//   140516Hole_start {}      -> {suc}     a time used, floor 1
//   startFight(99, {handler: "140516Hole", i})   i 0–2 a 石台's 亚比 (140516Hole_win {i, n} pushed: the
//                               宝石之力 won), 3 the BOSS
//   140516Hole_open {i}      -> {suc, b, bn}   石板 i (of the floor's NeedMap) broken: BOSS能量, 宝石
//   140516Hole_next {}       -> {r}       2 down a floor, 1 the last, 0 the BOSS not beaten
//   140516Hole_leave {}      -> {}
//   140516Hole_ep {}         -> {t}       what each 奖励 has left;  140516Hole_ex {i} -> {r, bn}
//   140516Hole_buyTo {n: "a:b:c:d"} -> {r, bn}   宝石 bought (黄, 绿, 红, 珍贵)
//
// 上古圣兽！天极鲸！ (activityres/activity140516/whalefight, btnwhale): 天极鲸 in turn as 皓月之眼 (its 月之分身,
// 剑帝修纳 beside the player), 曜日之眼 (as 太阳星诺) and itself, five tries a day, each passed for 星币 (48,
// 88, 198); the last, 小天鲸's egg (the client shows it):
//   140516Whale_panel {}   -> {i, t}   the 考验 passed, the day's tries left
//   140516Whale_buy {}     -> {r}
//   startFight(99, {handler: "140516Whale"})
//
// 荒之雪原大冒险 (activityres/activity140523/adventureofsnowland, 荒之雪原's btnAdventureOfSnowland): its 副本
// (the room snowland), five times a day; its wild 朵朵兔 bring 雪冰晶, 5 of which open a 封印's 镶嵌冰原石 game (a 冰原石碎片
// a row filled, all five rows the 封印 open); the 亚比 of the four 封印 (魔小兵, 魔大将, 魔大将, 魔小兵), then 云空战骑,
// each for 冰原石; 10 碎片 a turn of the 抽奖, 20 冰原石 云空战骑's egg; 碎片 and 冰原石 bought (2 and 8 星币):
//   SnowLand_1 {}            -> {left}          the times left today
//   SnowLand_7 {}            -> {flag, flag2}   the 封印 opened, the 封印 beaten (bits)
//   SnowLand_2 {}            -> {}              a time used, the 封印 closed again
//   SnowLand_3 {id}          -> {res}           1: the game of 封印 id begun, 5 雪冰晶 taken
//   SnowLand_4 {count}       -> {count, bn}     the game's rows filled (game.swf)
//   startFight(99, {handler: "SnowLand", id})  the 亚比 of 封印 id (4: 云空战骑)
//   SnowLand_5 {}            -> {index, bn}     the 抽奖 (LuckyDrawPanel, clockwise from the top)
//   SnowLand_6 {}            -> {bn}            云空战骑's egg
//   SnowLand_8 {id, num}     -> {res}           碎片 (id 0) or 冰原石 (1) bought
//
// 烈魄——剑魄之炼 (activityres/activity140523/liepo, 荒之雪原's btnliepo): 苏醒之力 to 100 from 剑之试炼 drawn in
// turn, five minutes between: 剑之壁 (lp_game0, 5), 剑之灵 (lp_game1, a 剑灵 each, 15 at most), 剑之魂 (the
// sleeping 烈魄, 20), or each passed for 5, 15 and 20 星币; 苏醒之力 also 2 星币 each; at 20 and 60 晶币 and
// 经验, at 100 烈魄's egg, and one more each day after:
//   SoulBlade_1 {}        -> {egg, count, done, flag, cd}   egg taken today, 苏醒之力, 100 reached, 奖励
//                            taken (bits), the seconds to wait
//   SoulBlade_2 {}        -> {id, cd}        a 试炼 drawn (0 剑之壁, 1 剑之灵, 2 剑之魂)
//   SoulBlade_3 {count?}  -> {count}         the 试炼's game won (剑之灵's 剑灵 count)
//   startFight(99, {handler: "SoulBlade"})   剑之魂 (20 a win)
//   SoulBlade_4 {}        -> {res, count}    the 试炼 passed for 星币
//   SoulBlade_5 {}        -> {res, num}      the wait ended for 星币 (1 a minute)
//   SoulBlade_6 {}        -> {egg, bn}       the 奖励 reached
//   SoulBlade_7 {num}     -> {res}           苏醒之力 bought
//
// The 2014 server is lost. RECONSTRUCTED: 1 to 3 能源 a 数码能源石, the day's stones made up to 10 when the
// panel opens (每天登陆都能获得10个), 盼达博士 as its egg; 斗士豪达's levels (盼达博士 Lv80, two 魔小兵 Lv70
// then 魔大将 Lv80, 斗士豪达 Lv100) and its five tries a day; 圣光血脉 and 迷城之战 fought by the player's own
// 亚比, a win passing (the 斗士豪达 lent there, its 体力 to fill and its ten rounds, are not kept); the
// 实验室's times (five, five more), its 奖章 (2 a floor passed, 2 for its hidden 奖励); 艾恩皇子's foes (three
// 魔小兵 Lv30; the waves 魔小兵 Lv50, two Lv60, 魔大将 Lv80), fought by the player's own 亚比 (the 伊乐 and
// 艾恩 lent are not kept), a 搜集 as 3 of each 能量 (its 对对碰 game is lost). Not kept: 供电站's 小能量果 and
// 光之印 (this server keeps no 印); 极影艾恩's 试炼 (斗士豪达 Lv70, 盼达博士 Lv80, 极影艾恩 Lv100, fought by the
// player's own 亚比: the 艾恩 lent is not kept), a game's 经验 and 晶币 (1000 at most), 极影艾恩 at the level
// of one's best 艾恩; 天极宝藏洞's times (five, five more), the 亚比's and BOSS's levels (Lv30–50, Lv50–70,
// Lv70–90 by floor), 2 宝石之力 a win, a 石板's 宝石 as many as it asks of their 力, the BOSS's 珍贵宝石 (1, 2, 3
// by floor), the "?" 果实 as five of the six 学习力果实. Lost: its 兑换 of 10 珍贵宝石 (a purple orb) and of 6
// (a card "?"), their pictures without names; 天极鲸's levels (Lv80, Lv90, Lv100) and its five tries a day,
// 修纳 (剑帝修纳 Lv80); not kept: its 月光's and 日光's 护佑 (免疫 by chance) and their turns every five rounds; 荒之雪原's 朵朵兔 (Lv30–35, one 雪冰晶 a win:
// planetacts.ts WILD_DROPS), the 封印's levels (魔小兵 Lv50, 魔大将 Lv60, 云空战骑 Lv70), 1 冰原石 a 封印 beaten
// and 2 for 云空战骑, the 抽奖's chances (the same for each), the 封印 closed again at each time. Lost: the
// 抽奖's 传说强化星砂 and 珍奇强化星砂 (in no table of 2013); 剑之魂's 烈魄 (Lv70), the five minutes
// between 试炼.

import { addHandlerFight, addTeamFight, gainExp, type Msg } from "./battle.ts";
import type { TeamSpec } from "./teambattle.ts";
import { expToNext, type PetOwner, type PetRecord, type PetTables } from "./pets.ts";
import { eggNow } from "./sevenstar.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";

type Prize = { item?: number; n?: number; coins?: number; card?: number } | null;
export const HOLYAREA = {
  panda: {
    stone: 1276,
    daily: 10,
    perStone: [1, 3],
    price: 2,
    egg: 2065,
    /** Each area's 能源 and its 奖品 at so many (null: not kept). */
    areas: [
      { total: 30, prizes: [[5, { item: 419, n: 2 }], [10, { item: 528, n: 3 }], [20, { coins: 20000 }], [30, { item: 416, n: 1 }]] },
      { total: 45, prizes: [[10, { item: 419, n: 3 }], [20, { item: 526, n: 3 }], [30, null], [45, null]] },
      { total: 75, prizes: [[15, { item: 419, n: 4 }], [30, { item: 524, n: 4 }], [50, { item: 506, n: 5 }], [75, { item: 681, n: 1 }]] },
      { total: 100, prizes: [[20, { item: 664, n: 2 }], [40, { item: 527, n: 5 }], [70, { item: 43, n: 1 }], [100, { card: 449 }]] },
    ] as { total: number; prizes: [number, Prize][] }[],
    purple: [
      { card: 450, price: 90 },
      { card: 451, price: 100 },
      { card: 452, price: 90 },
    ],
  },
  haoda: {
    daily: 5,
    prices: [28, 48, 88, 198],
    egg: 2063,
    fights: [
      null,
      { race: 2066, level: 80 },
      { race: 2061, level: 70, team: [{ race: 2061, level: 70 }, { race: 2062, level: 80 }] },
      { race: 2064, level: 100 },
    ] as ({ race: number; level: number; team?: { race: number; level: number }[] } | null)[],
  },
  lab: {
    medal: 1274,
    free: 5,
    buys: 5,
    buyPrice: 10,
    floors: 3,
    perFloor: 2,
    hidden: 2,
    tipPrice: 3,
    medalPrice: 3,
    /** 兑换奖励: the egg of 阿兰, 兰斯之靴, 兰斯之盾, 兰斯之刃, 兰斯护符 (once each), 特攻果实 and 速度果实 (three a day). */
    prizes: [
      { cost: 30, egg: 2068 },
      { cost: 15, card: 444 },
      { cost: 12, card: 442 },
      { cost: 15, card: 441 },
      { cost: 13, card: 443 },
      { cost: 20, item: 527, n: 3, daily: 3 },
      { cost: 20, item: 529, n: 3, daily: 3 },
    ] as { cost: number; egg?: number; card?: number; item?: number; n?: number; daily?: number }[],
  },
  prince: {
    egg: 2048,
    ayn: [2048, 2049],
    /** The level an 艾恩 may be raised to by the 篇章 passed. */
    levels: [0, 0, 30, 60, 80],
    collects: 10,
    collectPrice: 5,
    perCollect: 3,
    full: 30,
    /** 序章's 暗黑杀手, 终章's waves. */
    first: { race: 2061, level: 30, team: [{ race: 2061, level: 30 }, { race: 2061, level: 30 }] },
    waves: [
      { race: 2061, level: 50 },
      { race: 2061, level: 60, team: [{ race: 2061, level: 60 }] },
      { race: 2062, level: 80 },
    ] as { race: number; level: number; team?: { race: number; level: number }[] }[],
    rounds: 10,
    /** Each 篇章's 艾恩皇家 card: 护靴, 护符, 护盾, 圣剑. */
    cards: [384, 378, 382, 380],
    coins: 2000,
  },
  ayn: {
    games: 10,
    freeOfWait: 3,
    waitMs: 3 * 60_000,
    waitPrice: 5,
    gamePrice: 10,
    marks: [25, 60, 100],
    gameMax: 1000,
    foes: [
      { race: 2064, level: 70 },
      { race: 2066, level: 80 },
      { race: 2070, level: 100 },
    ],
    prices: [15, 25, 35],
    /** Each 试炼's 奖励: 5000 晶币 and 10000 经验; 极影艾恩's blue cards; the 数码进化 (nothing given). */
    coins: 5000,
    exp: 10000,
    cards: [461, 462, 463, 464],
    pet: 2070,
    ayn: [2048, 2049],
  },
  cave: {
    free: 5,
    buys: 5,
    buyPrice: 20,
    /** The 宝石 of the 力 of each color (黄, 绿, 红) and the 珍贵. */
    gems: [1278, 1280, 1279, 1281],
    gemPrices: [2, 2, 2, 5],
    perWin: 2,
    full: 10,
    /** Each floor's 石台 亚比 (黄, 绿, 红), their level, its BOSS and the BOSS能量 that calls it. */
    floors: [
      { pets: [153, 24, 15], level: 30, boss: 39, bossLevel: 50, energy: 3, pearls: 1 },
      { pets: [284, 364, 305], level: 50, boss: 1084, bossLevel: 70, energy: 6, pearls: 2 },
      { pets: [1432, 822, 1434], level: 70, boss: 2078, bossLevel: 90, energy: 8, pearls: 3 },
    ],
    /** Each floor's 石板: the 力 it asks ([color, n]), PCaveResConfig.NeedMap. */
    need: [
      [[0, 2], [1, 2], [2, 2], [0, 2], [1, 2], [2, 2], [2, 3], [1, 3]],
      [[0, 2], [1, 2], [2, 2], [0, 2], [1, 2], [2, 2], [2, 3], [1, 3]],
      [[0, 3], [1, 3], [2, 3], [0, 3], [1, 3], [2, 3], [2, 4], [1, 4]],
    ],
    /** The 兑换: the 宝石 asked (黄, 绿, 红, 珍贵), once or a day's times, what it gives (null: lost). */
    prizes: [
      { cost: [15, 15, 15, 0], once: true, egg: 2077 },
      { cost: [10, 0, 0, 0], daily: 2, item: 664, n: 2 },
      { cost: [0, 0, 10, 0], daily: 2, fruits: 5 },
      { cost: [0, 10, 0, 0], daily: 2, coins: 20000 },
      { cost: [0, 0, 0, 10], daily: 1 },
      { cost: [0, 0, 0, 6], daily: 1 },
    ] as { cost: number[]; once?: boolean; daily?: number; egg?: number; item?: number; n?: number; fruits?: number; coins?: number }[],
    fruits: [524, 525, 526, 527, 528, 529],
  },
  whale: {
    daily: 5,
    prices: [48, 88, 198],
    egg: 2075,
    foes: [
      { race: 2076, level: 80, partner: { name: "剑帝修纳", race: 2082, level: 80 } },
      { race: 1501, level: 90 },
      { race: 2076, level: 100 },
    ] as { race: number; level: number; partner?: { name: string; race: number; level: number } }[],
  },
  snow: {
    daily: 5,
    crystal: 1304,
    perGame: 5,
    shard: 1287,
    stone: 1286,
    /** SnowlandSetting.BuyItemIdList and ItemPriceList: 冰原石碎片 2 星币, 冰原石 8. */
    buy: [1287, 1286],
    prices: [2, 8],
    rows: 5,
    draw: 10,
    exchange: 20,
    egg: 2087,
    /** The 封印 (SealNameList: 魔小兵, 魔大将, 魔大将, 魔小兵, 云空战骑): the 亚比, its level, the 冰原石 a win. */
    seals: [
      { race: 2061, level: 50, stones: 1 },
      { race: 2062, level: 60, stones: 1 },
      { race: 2062, level: 60, stones: 1 },
      { race: 2061, level: 50, stones: 1 },
      { race: 2088, level: 70, stones: 2 },
    ],
    /** The 抽奖's eight, clockwise from the top (LuckyDrawPanel's mTips; null: lost). */
    wheel: [
      null,
      { type: 12, id: 10005, num: 1 },
      { type: 2, id: 61, num: 1 },
      { type: 12, id: 10008, num: 1 },
      null,
      { type: 2, id: 1286, num: 1 },
      { type: 100, id: -1, num: 200 },
      { type: 13, id: 5, num: 1 },
    ] as ({ type: number; id: number; num: number } | null)[],
  },
  liepo: {
    full: 100,
    /** Each 试炼's 苏醒之力 (剑之壁, 剑之灵 at most, 剑之魂) and its 星币 to pass it. */
    gains: [5, 15, 20],
    passPrices: [5, 15, 20],
    tokenPrice: 2,
    waitS: 300,
    foe: { race: 2085, level: 70 },
    /** The 奖励 at 20 and 60 苏醒之力: 晶币, 经验; at 100, 烈魄's egg. */
    marks: [
      { at: 20, coins: 4000, exp: 15000 },
      { at: 60, coins: 8000, exp: 30000 },
    ],
    egg: 2085,
  },
  holyAyn: {
    pet: 2079,
    ayn: [2048, 2049],
    perGame: 20,
    full: 100,
    from: 50,
    zones: [25, 50, 75, 100],
    /** By the 灵力's zone: 圣纹艾恩's level and 天赋 (GeniusHelper's frames 1–5: 一无是处 to 万众瞩目). */
    levels: [1, 20, 40, 60, 80],
    ivs: [
      [5, 5, 5, 5, 5, 5],
      [15, 15, 15, 15, 15, 15],
      [25, 25, 25, 25, 25, 25],
      [40, 40, 40, 40, 40, 40],
      [55, 55, 55, 45, 45, 45],
    ],
  },
};

/** 数码能源石, 万众天赋果, 实验室奖章, the 天极宝石 and 荒之雪原's 冰原石, 碎片 and 雪冰晶 (the January 2013 tables lack them; the client's rows: LaterItems). */
export const HOLYAREA_ITEM_ROWS: Record<string, [number, number, number, number, number, string]> = {
  "1276": [0, 0, 0, 9999, 0, "数码能源石"],
  "681": [0, 0, 0, 999, 0, "万众天赋果"],
  "1274": [0, 0, 0, 9999, 0, "实验室奖章"],
  "1278": [0, 0, 0, 9999, 0, "天极黄宝石"],
  "1279": [0, 0, 0, 9999, 0, "天极红宝石"],
  "1280": [0, 0, 0, 9999, 0, "天极绿宝石"],
  "1281": [0, 0, 0, 9999, 0, "天极珍贵宝石"],
  "1286": [0, 0, 0, 999, 0, "冰原石"],
  "1287": [0, 0, 0, 999, 0, "冰原石碎片"],
  "1304": [0, 0, 0, 999, 0, "雪冰晶"],
};

export interface HolyareaRec {
  panda?: { day?: string; prg?: number[]; got?: boolean; flag?: number };
  haoda?: { day?: string; used?: number; p?: number };
  lab?: { day?: string; used?: number; bought?: number; floor?: number; hidden?: boolean; got?: number[]; today?: number[] };
  prince?: { day?: string; p?: number; used?: number; bought?: number; c?: number[]; ln?: number };
  ayn?: { day?: string; played?: number; bought?: number; p?: number; st?: number; got?: boolean; waitTo?: number };
  holyAyn?: { p?: number; got?: boolean };
  whale?: { day?: string; used?: number; i?: number };
  /** 荒之雪原: the day's times, the 封印 opened and beaten (bits), the 封印 whose game is on. */
  snow?: { day?: string; used?: number; games?: number; wins?: number; game?: number };
  /** 烈魄: 苏醒之力, the 奖励 taken (bits), the 试炼 drawn, when the next may be (ms), the day of the last egg. */
  liepo?: { p?: number; flag?: number; trial?: number; waitTo?: number; eggDay?: string };
  cave?: {
    day?: string; used?: number; bought?: number; got?: number[]; today?: number[];
    /** The time in the 宝藏洞: its floor, 宝石之力, BOSS能量, 石板 broken (bits), BOSS beaten. */
    run?: { floor: number; power: number[]; energy: number; open: number; boss: boolean };
  };
}
export interface HolyareaOwner extends PetOwner {
  items?: Record<string, Record<string, number>>;
  xingbi?: number;
  score?: number;
  holyarea?: HolyareaRec;
}
export interface HolyareaDeps {
  load(ctx: XtContext): Promise<HolyareaOwner>;
  save(o: PetOwner): Promise<void>;
  today(): string;
  rng?: () => number;
  tables?(): Promise<PetTables>;
  now?(): number;
  /** A 亚比 given (the bag, else the 仓库), changed first by adjust: its replies (game.ts givePetTo). */
  givePet?(o: PetOwner, race: number, level: number, adjust?: (p: PetRecord) => void): Promise<Msg[]>;
}

type Bonus = { type: number; id: number; num: number };
const int = (v: unknown) => Math.trunc(Number(v) || 0);
function add(o: HolyareaOwner, type: number, id: number, n: number): Msg {
  const b = ((o.items ??= {})[String(type)] ??= {});
  b[String(id)] = Math.max(0, Math.min(9999, (b[String(id)] ?? 0) + n));
  if (!b[String(id)]) delete b[String(id)];
  return ["onAmountUpdated", { amount: `${type}_${id}_0_${n}` }];
}

export function installHolyarea(world: World, deps: HolyareaDeps): void {
  const rng = deps.rng ?? Math.random;
  const rec = (o: HolyareaOwner) => (o.holyarea ??= {});
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [c, b] of msgs) ctx.reply(b, c);
  };
  const pay = (ctx: XtContext, o: HolyareaOwner, n: number) => {
    if ((o.xingbi ?? 0) < n) return false;
    o.xingbi = (o.xingbi ?? 0) - n;
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    return true;
  };

  // ------------------------------------------------------------ 盼达博士的心愿
  const P = HOLYAREA.panda;
  const panda = (o: HolyareaOwner) => {
    const r = (rec(o).panda ??= {});
    r.prg = P.areas.map((_, i) => Math.max(0, Math.min(P.areas[i].total, int(r.prg?.[i]))));
    r.flag ??= 0;
    return r;
  };
  /** Area id's 能源 raised by n: the 奖品 passed on the way, given; their replies. */
  const build = (o: HolyareaOwner, id: number, n: number, msgs: Msg[]): Bonus[] => {
    const r = panda(o);
    const area = P.areas[id];
    const from = r.prg![id];
    const to = Math.min(area.total, from + n);
    r.prg![id] = to;
    const bn: Bonus[] = [];
    for (const [at, prize] of area.prizes) {
      if (at <= from || at > to || !prize) continue;
      if (prize.item) {
        msgs.push(add(o, 2, prize.item, prize.n ?? 1));
        bn.push({ type: 2, id: prize.item, num: prize.n ?? 1 });
      }
      if (prize.card) {
        msgs.push(add(o, 8, prize.card, 1));
        bn.push({ type: 8, id: prize.card, num: 1 });
      }
      if (prize.coins) {
        o.score = (o.score ?? 0) + prize.coins;
        msgs.push(["onScoreUpdated", { score: o.score }]);
        bn.push({ type: 100, id: -1, num: prize.coins });
      }
    }
    return bn;
  };
  world.xt(`${H}.PandaDoc_1`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = panda(o);
    const msgs: Msg[] = [];
    if (r.day !== deps.today()) {
      r.day = deps.today();
      const have = o.items?.["2"]?.[String(P.stone)] ?? 0;
      if (have < P.daily) msgs.push(add(o, 2, P.stone, P.daily - have));
    }
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ prg: r.prg, f: !!r.got, flag: r.flag }, "PandaDoc_1");
  });
  world.xt(`${H}.PandaDoc_2`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = panda(o);
    const id = int(ctx.params.id);
    const area = P.areas[id];
    if (!area || r.prg![id] >= area.total || (o.items?.["2"]?.[String(P.stone)] ?? 0) < 1) return ctx.reply({ c: 0, bn: [] }, "PandaDoc_2");
    const [lo, hi] = P.perStone;
    const c = Math.min(area.total - r.prg![id], lo + Math.floor(rng() * (hi - lo + 1)));
    const msgs: Msg[] = [add(o, 2, P.stone, -1)];
    const bn = build(o, id, c, msgs);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ c, bn }, "PandaDoc_2");
  });
  world.xt(`${H}.PandaDoc_3`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = panda(o);
    const id = int(ctx.params.id);
    const area = P.areas[id];
    const need = area ? area.total - r.prg![id] : 0;
    if (need <= 0) return ctx.reply({ res: 0, bn: [] }, "PandaDoc_3");
    if (!pay(ctx, o, need * P.price)) return ctx.reply({ res: 101, bn: [] }, "PandaDoc_3");
    const msgs: Msg[] = [];
    const bn = build(o, id, need, msgs);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 1, bn }, "PandaDoc_3");
  });
  world.xt(`${H}.PandaDoc_4`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = panda(o);
    const done = P.areas.every((a, i) => r.prg![i] >= a.total);
    if (!done || r.got) return ctx.reply({ bn: [] }, "PandaDoc_4");
    r.got = true;
    const msgs = eggNow(o, P.egg);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ bn: [{ type: 5, id: P.egg, num: 1 }] }, "PandaDoc_4");
  });
  world.xt(`${H}.PandaDoc_5`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = panda(o);
    const id = int(ctx.params.id);
    const it = P.purple[id];
    if (!it || (r.flag! >> id) & 1) return ctx.reply({ res: 0, bn: [] }, "PandaDoc_5");
    if (!pay(ctx, o, it.price)) return ctx.reply({ res: 101, bn: [] }, "PandaDoc_5");
    r.flag = r.flag! | (1 << id);
    const msgs = [add(o, 8, it.card, 1)];
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 1, bn: [{ type: 8, id: it.card, num: 1 }] }, "PandaDoc_5");
  });

  // ------------------------------------------------------------ 斗士豪达
  const D = HOLYAREA.haoda;
  const C = "140509FighterHaoDa";
  const haoda = (o: HolyareaOwner) => {
    const r = (rec(o).haoda ??= {});
    if (r.day !== deps.today()) {
      r.day = deps.today();
      r.used = 0;
    }
    r.p ??= 0;
    return r;
  };
  /** The 历险 now passed; the last brings 斗士豪达's egg. */
  const pass = (o: HolyareaOwner): Msg[] => {
    const r = haoda(o);
    if ((r.p ?? 0) >= 4) return [];
    r.p = (r.p ?? 0) + 1;
    return r.p === 4 ? eggNow(o, D.egg) : [];
  };
  world.xt(`${H}.${C}_panel`, async (ctx) => {
    const r = haoda(await deps.load(ctx));
    ctx.reply({ p: r.p, lt: Math.max(0, D.daily - (r.used ?? 0)) }, `${C}_panel`);
  });
  world.xt(`${H}.${C}_answer`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = haoda(o);
    if (r.p !== 0) return ctx.reply({ suc: false }, `${C}_answer`);
    pass(o);
    await deps.save(o);
    ctx.reply({ suc: true }, `${C}_answer`);
  });
  world.xt(`${H}.${C}_buypass`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = haoda(o);
    const price = D.prices[r.p ?? 0];
    if (price === undefined) return ctx.reply({ r: 0 }, `${C}_buypass`);
    if (!pay(ctx, o, price)) return ctx.reply({ r: 101 }, `${C}_buypass`);
    const msgs = pass(o);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ r: 1 }, `${C}_buypass`);
  });
  addHandlerFight(world, `${C}_f`, async (_ctx, owner) => {
    const o = owner as HolyareaOwner;
    const r = haoda(o);
    const i = r.p ?? 0;
    const f = D.fights[i];
    if (!f) return i >= 4 ? "你已经完成斗士豪达的冒险之旅啦！" : "你需要先完成奥拉奇遇";
    if ((r.used ?? 0) >= D.daily) return "你今天的挑战次数已经用完了哦！";
    r.used = (r.used ?? 0) + 1;
    await deps.save(o);
    return {
      race: f.race,
      level: f.level,
      team: f.team,
      onWin: (w: PetOwner) => (haoda(w as HolyareaOwner).p === i ? pass(w as HolyareaOwner) : []),
    };
  });

  // ------------------------------------------------------------ 数码迷城大冒险
  const L = HOLYAREA.lab;
  const M = "140509DM";
  const lab = (o: HolyareaOwner) => {
    const r = (rec(o).lab ??= {});
    if (r.day !== deps.today()) {
      r.day = deps.today();
      r.used = 0;
      r.bought = 0;
      r.today = [];
    }
    r.got ??= [];
    r.today ??= [];
    return r;
  };
  const timesLeft = (r: NonNullable<HolyareaRec["lab"]>) => Math.max(0, L.free + (r.bought ?? 0) - (r.used ?? 0));
  const medals = (o: HolyareaOwner, n: number, msgs: Msg[], bn: Bonus[]) => {
    if (n <= 0) return;
    msgs.push(add(o, 2, L.medal, n));
    bn.push({ type: 2, id: L.medal, num: n });
  };
  world.xt(`${H}.${M}_main`, async (ctx) => {
    const r = lab(await deps.load(ctx));
    ctx.reply({ t: timesLeft(r), b: Math.max(0, L.buys - (r.bought ?? 0)) }, `${M}_main`);
  });
  world.xt(`${H}.${M}_buyT`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = lab(o);
    if ((r.bought ?? 0) >= L.buys) return ctx.reply({ r: 0 }, `${M}_buyT`);
    if (!pay(ctx, o, L.buyPrice)) return ctx.reply({ r: 101 }, `${M}_buyT`);
    r.bought = (r.bought ?? 0) + 1;
    await deps.save(o);
    ctx.reply({ r: 1 }, `${M}_buyT`);
  });
  world.xt(`${H}.${M}_start`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = lab(o);
    const i = int(ctx.params.i);
    let suc = false;
    if (i === 0 && timesLeft(r) > 0) {
      r.used = (r.used ?? 0) + 1;
      r.floor = 0;
      r.hidden = false;
      suc = true;
    } else if (r.floor !== undefined && i === r.floor + 1 && i < L.floors) {
      r.floor = i;
      suc = true;
    }
    await deps.save(o);
    ctx.reply({ suc }, `${M}_start`);
  });
  world.xt(`${H}.${M}_end`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = lab(o);
    const msgs: Msg[] = [];
    const bn: Bonus[] = [];
    if (r.floor !== undefined) {
      const passed = ctx.params.p === true || ctx.params.p === 1 || ctx.params.p === "true";
      // The floors before this one were passed; this one too when the 实验室 is done.
      const floors = r.floor + (passed && r.floor === L.floors - 1 ? 1 : 0);
      medals(o, floors * L.perFloor, msgs, bn);
      delete r.floor;
    }
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ bn }, `${M}_end`);
  });
  world.xt(`${H}.${M}_bonus`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = lab(o);
    const msgs: Msg[] = [];
    const bn: Bonus[] = [];
    if (r.floor !== undefined && !r.hidden) {
      r.hidden = true;
      medals(o, L.hidden, msgs, bn);
    }
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ bn }, `${M}_bonus`);
  });
  world.xt(`${H}.${M}_tip`, async (ctx) => {
    const o = await deps.load(ctx);
    if (!pay(ctx, o, L.tipPrice)) return ctx.reply({ r: 101 }, `${M}_tip`);
    await deps.save(o);
    ctx.reply({ r: 1 }, `${M}_tip`);
  });
  const prizeLeft = (r: NonNullable<HolyareaRec["lab"]>, i: number) => {
    const p = L.prizes[i];
    return p.daily ? Math.max(0, p.daily - (r.today![i] ?? 0)) : r.got![i] ? 0 : 1;
  };
  world.xt(`${H}.${M}_ep`, async (ctx) => {
    const r = lab(await deps.load(ctx));
    ctx.reply({ t: L.prizes.map((_, i) => prizeLeft(r, i)) }, `${M}_ep`);
  });
  world.xt(`${H}.${M}_e`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = lab(o);
    const i = int(ctx.params.i);
    const p = L.prizes[i];
    if (!p || prizeLeft(r, i) <= 0) return ctx.reply({ r: -1 }, `${M}_e`);
    if ((o.items?.["2"]?.[String(L.medal)] ?? 0) < p.cost) return ctx.reply({ r: 0 }, `${M}_e`);
    const msgs: Msg[] = [add(o, 2, L.medal, -p.cost)];
    const bn: Bonus[] = [];
    if (p.egg) {
      msgs.push(...eggNow(o, p.egg));
      bn.push({ type: 5, id: p.egg, num: 1 });
    }
    if (p.card) {
      msgs.push(add(o, 8, p.card, 1));
      bn.push({ type: 8, id: p.card, num: 1 });
    }
    if (p.item) {
      msgs.push(add(o, 2, p.item, p.n ?? 1));
      bn.push({ type: 2, id: p.item, num: p.n ?? 1 });
    }
    if (p.daily) r.today![i] = (r.today![i] ?? 0) + 1;
    else r.got![i] = 1;
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ r: 1, bn }, `${M}_e`);
  });
  world.xt(`${H}.${M}_buyTo`, async (ctx) => {
    const o = await deps.load(ctx);
    const n = Math.max(0, Math.min(999, int(ctx.params.n)));
    if (n <= 0) return ctx.reply({ r: 0, bn: [] }, `${M}_buyTo`);
    if (!pay(ctx, o, n * L.medalPrice)) return ctx.reply({ r: 101, bn: [] }, `${M}_buyTo`);
    const msgs: Msg[] = [];
    const bn: Bonus[] = [];
    medals(o, n, msgs, bn);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ r: 1, bn }, `${M}_buyTo`);
  });

  // ------------------------------------------------------------ 艾恩皇子的复国之路
  const A = HOLYAREA.prince;
  const K = "KingBack140501";
  const prince = (o: HolyareaOwner) => {
    const r = (rec(o).prince ??= {});
    if (r.day !== deps.today()) {
      r.day = deps.today();
      r.used = 0;
      r.bought = 0;
    }
    r.p ??= 0;
    r.c = [0, 1, 2].map((i) => Math.max(0, Math.min(A.full, int(r.c?.[i]))));
    r.ln ??= A.waves.length;
    return r;
  };
  /** 篇章 i passed: its card (and 序章's 晶币, 间章's egg); the replies and the 奖励 shown. */
  const passChapter = (o: HolyareaOwner, i: number, msgs: Msg[]): Bonus[] => {
    const r = prince(o);
    if (r.p !== i) return [];
    r.p = i + 1;
    const bn: Bonus[] = [];
    if (i === 2) {
      msgs.push(...eggNow(o, A.egg));
      bn.push({ type: 5, id: A.egg, num: 1 });
    }
    msgs.push(add(o, 8, A.cards[i], 1));
    bn.push({ type: 8, id: A.cards[i], num: 1 });
    if (i === 0) {
      o.score = (o.score ?? 0) + A.coins;
      msgs.push(["onScoreUpdated", { score: o.score }]);
      bn.push({ type: 100, id: -1, num: A.coins });
    }
    return bn;
  };
  const collectsLeft = (r: NonNullable<HolyareaRec["prince"]>) => Math.max(0, A.collects + (r.bought ?? 0) - (r.used ?? 0));
  world.xt(`${H}.${K}_p`, async (ctx) => {
    const r = prince(await deps.load(ctx));
    ctx.reply({ p: r.p, lv: A.levels[r.p ?? 0] ?? 80, lc: 0, l: collectsLeft(r), c: r.c, ln: r.ln }, `${K}_p`);
  });
  world.xt(`${H}.${K}_esw`, (ctx) => ctx.reply({}, `${K}_esw`));
  world.xt(`${H}.${K}_rsw`, async (ctx) => {
    const o = await deps.load(ctx);
    const msgs: Msg[] = [];
    const won = ctx.params.r === true || ctx.params.r === 1 || ctx.params.r === "true";
    const bn = won ? passChapter(o, 1, msgs) : [];
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ bn }, `${K}_rsw`);
  });
  world.xt(`${H}.${K}_ebh`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = prince(o);
    if (r.p !== 2 || collectsLeft(r) <= 0) return ctx.reply({ r: false }, `${K}_ebh`);
    r.used = (r.used ?? 0) + 1;
    r.c = r.c!.map((n) => Math.min(A.full, n + A.perCollect));
    const msgs: Msg[] = [];
    if (r.c.every((n) => n >= A.full)) passChapter(o, 2, msgs);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ r: true }, `${K}_ebh`);
  });
  world.xt(`${H}.${K}_sbh`, (ctx) => ctx.reply({ bn: [] }, `${K}_sbh`));
  world.xt(`${H}.${K}_bebh`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = prince(o);
    if (r.p !== 2) return ctx.reply({ r: 0 }, `${K}_bebh`);
    if (!pay(ctx, o, A.collectPrice)) return ctx.reply({ r: 101 }, `${K}_bebh`);
    r.bought = (r.bought ?? 0) + 1;
    await deps.save(o);
    ctx.reply({ r: 1 }, `${K}_bebh`);
  });
  world.xt(`${H}.${K}_lu`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = prince(o);
    const target = A.levels[r.p ?? 0] ?? 0;
    const pet = (o.pets ?? []).find((p) => p.id === int(ctx.params.p));
    if (!pet || !A.ayn.includes(pet.race) || pet.level >= target || !deps.tables) return ctx.reply({ r: false }, `${K}_lu`);
    const t = await deps.tables();
    const msgs: Msg[] = [];
    for (let k = 0; k < 100 && pet.level < target; k++) msgs.push(...gainExp(t, pet, Math.max(1, expToNext(pet, t) - pet.exp)).msgs);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ r: true }, `${K}_lu`);
  });
  addHandlerFight(world, `${K}_jy`, async (_ctx, owner) => {
    const o = owner as HolyareaOwner;
    if (prince(o).p !== 0) return "你已经完成序章啦！";
    const f = A.first;
    return {
      race: f.race,
      level: f.level,
      team: f.team,
      onWin: (w: PetOwner) => {
        const msgs: Msg[] = [];
        const bn = passChapter(w as HolyareaOwner, 0, msgs);
        return [[`${K}_b`, { bn }], ...msgs];
      },
    };
  });
  addHandlerFight(world, `${K}_jm`, async (_ctx, owner) => {
    const o = owner as HolyareaOwner;
    const r = prince(o);
    if (r.p !== 3) return r.p! > 3 ? "你已经完成终章啦！" : "你需要先完成之前的篇章哦！";
    const wave = A.waves[A.waves.length - (r.ln ?? A.waves.length)] ?? A.waves[0];
    return {
      race: wave.race,
      level: wave.level,
      team: wave.team,
      deadline: A.rounds,
      onWin: (w: PetOwner) => {
        const q = prince(w as HolyareaOwner);
        if (q.p !== 3) return [];
        q.ln = Math.max(0, (q.ln ?? A.waves.length) - 1);
        const msgs: Msg[] = [];
        const bn = q.ln === 0 ? passChapter(w as HolyareaOwner, 3, msgs) : [];
        return [[`${K}_b`, { bn }], ...msgs];
      },
    };
  });

  // ------------------------------------------------------------ 极影艾恩 数码爆发
  const Y = HOLYAREA.ayn;
  const E = "140509AynEvo";
  const now = () => deps.now?.() ?? Date.now();
  const ayn = (o: HolyareaOwner) => {
    const r = (rec(o).ayn ??= {});
    if (r.day !== deps.today()) {
      r.day = deps.today();
      r.played = 0;
      r.bought = 0;
    }
    r.p ??= 0;
    r.st ??= 0;
    return r;
  };
  type AynRec = NonNullable<HolyareaRec["ayn"]>;
  const gamesLeft = (r: AynRec) => Math.max(0, Y.games + (r.bought ?? 0) - (r.played ?? 0));
  /** The 试炼 to pass now (3: all passed). */
  const trial = (r: AynRec) => [0, 1, 2].find((i) => !((r.st ?? 0) & (1 << i))) ?? 3;
  /** 试炼 i passed: its 奖励 given (经验 to the first 亚比); its replies and the 奖励 shown. */
  const trialPrize = (o: HolyareaOwner, i: number, t: PetTables | undefined, msgs: Msg[]): Bonus[] => {
    const r = ayn(o);
    r.st = (r.st ?? 0) | (1 << i);
    const bn: Bonus[] = [];
    if (i === 0) {
      o.score = (o.score ?? 0) + Y.coins;
      msgs.push(["onScoreUpdated", { score: o.score }]);
      bn.push({ type: 100, id: -1, num: Y.coins }, { type: 101, id: -1, num: Y.exp });
      const pet = o.pets?.[0];
      if (pet && pet.level < 100 && t) msgs.push(...gainExp(t, pet, Y.exp).msgs);
    }
    if (i === 1)
      for (const c of Y.cards) {
        msgs.push(add(o, 8, c, 1));
        bn.push({ type: 8, id: c, num: 1 });
      }
    return bn;
  };
  world.xt(`${H}.${E}_panel`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = ayn(o);
    await deps.save(o);
    const cd = Math.max(0, Math.ceil(((r.waitTo ?? 0) - now()) / 1000));
    ctx.reply({ lt: gamesLeft(r), p: r.p, st: r.st, got: !!r.got, cd }, `${E}_panel`);
  });
  world.xt(`${H}.${E}_submit`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = ayn(o);
    const msgs: Msg[] = [];
    let gained = 0;
    if (gamesLeft(r) > 0) {
      r.played = (r.played ?? 0) + 1;
      const i = trial(r);
      const mark = Y.marks[Math.min(i, Y.marks.length - 1)];
      gained = Math.max(0, Math.min(int(ctx.params.p), mark - (r.p ?? 0)));
      r.p = (r.p ?? 0) + gained;
      if (gamesLeft(r) < Y.games - Y.freeOfWait + 1) r.waitTo = now() + Y.waitMs;
      const m = Math.max(0, Math.min(Y.gameMax, int(ctx.params.m)));
      if (m) {
        o.score = (o.score ?? 0) + m;
        msgs.push(["onScoreUpdated", { score: o.score }]);
      }
      const e = Math.max(0, Math.min(Y.gameMax, int(ctx.params.e)));
      const pet = o.pets?.[0];
      if (e && pet && pet.level < 100 && deps.tables) msgs.push(...gainExp(await deps.tables(), pet, e).msgs);
    }
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ p: gained }, `${E}_submit`);
  });
  world.xt(`${H}.${E}_buycd`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = ayn(o);
    if ((r.waitTo ?? 0) <= now()) return ctx.reply({ r: 0 }, `${E}_buycd`);
    if (!pay(ctx, o, Y.waitPrice)) return ctx.reply({ r: 101 }, `${E}_buycd`);
    r.waitTo = 0;
    await deps.save(o);
    ctx.reply({ r: 1 }, `${E}_buycd`);
  });
  world.xt(`${H}.${E}_buytimes`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = ayn(o);
    if (!pay(ctx, o, Y.gamePrice)) return ctx.reply({ r: 101 }, `${E}_buytimes`);
    r.bought = (r.bought ?? 0) + 1;
    r.waitTo = 0;
    await deps.save(o);
    ctx.reply({ r: 1 }, `${E}_buytimes`);
  });
  world.xt(`${H}.${E}_buypass`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = ayn(o);
    const i = trial(r);
    if (i > 2 || (r.p ?? 0) < Y.marks[i]) return ctx.reply({ r: 0, bn: [] }, `${E}_buypass`);
    if (!pay(ctx, o, Y.prices[i])) return ctx.reply({ r: 101, bn: [] }, `${E}_buypass`);
    const msgs: Msg[] = [];
    const bn = trialPrize(o, i, deps.tables ? await deps.tables() : undefined, msgs);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ r: 1, bn }, `${E}_buypass`);
  });
  addHandlerFight(world, `${E}_f`, async (_ctx, owner) => {
    const o = owner as HolyareaOwner;
    const r = ayn(o);
    const i = trial(r);
    if (i > 2) return "你已经通过全部试炼啦！";
    if ((r.p ?? 0) < Y.marks[i]) return "极影之力还不够哦！";
    const f = Y.foes[i];
    // The 奖励 is pushed with the win (the client takes it before the battle's end).
    return {
      race: f.race,
      level: f.level,
      onWin: (w: PetOwner, t: PetTables) => {
        const msgs: Msg[] = [];
        const bn = trial(ayn(w as HolyareaOwner)) === i ? trialPrize(w as HolyareaOwner, i, t, msgs) : [];
        return [[`${E}_notify`, { win: true, bn }], ...msgs];
      },
      onLose: () => [[`${E}_notify`, { win: false, bn: [] }]],
    };
  });
  world.xt(`${H}.${E}_getpet`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = ayn(o);
    const ayns = (o.pets ?? []).filter((p) => Y.ayn.includes(p.race));
    if (r.got || trial(r) < 3 || (r.p ?? 0) < Y.marks[2] || !ayns.length || !deps.givePet) return ctx.reply({ suc: false, bn: [] }, `${E}_getpet`);
    r.got = true;
    const msgs = await deps.givePet(o, Y.pet, Math.max(...ayns.map((p) => p.level)));
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ suc: true, bn: [] }, `${E}_getpet`);
  });

  // ------------------------------------------------------------ 奋起吧，圣纹艾恩！
  const V = HOLYAREA.holyAyn;
  const SW = "140516HolyAyn";
  const holyAyn = (o: HolyareaOwner) => (rec(o).holyAyn ??= {});
  world.xt(`${H}.${SW}_panel`, async (ctx) => {
    const r = holyAyn(await deps.load(ctx));
    ctx.reply({ p: r.p ?? 0, got: !!r.got }, `${SW}_panel`);
  });
  world.xt(`${H}.${SW}_submit`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = holyAyn(o);
    const n = r.got ? 0 : Math.max(0, Math.min(V.perGame, int(ctx.params.p), V.full - (r.p ?? 0)));
    r.p = (r.p ?? 0) + n;
    await deps.save(o);
    ctx.reply({ p: n, f: r.p >= V.full }, `${SW}_submit`);
  });
  world.xt(`${H}.${SW}_pet`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = holyAyn(o);
    const p = r.p ?? 0;
    const has = (o.pets ?? []).some((x) => V.ayn.includes(x.race));
    if (r.got || p < V.from || !has || !deps.givePet) return ctx.reply({ suc: false, bn: [] }, `${SW}_pet`);
    const zone = V.zones.filter((z) => p >= z).length;
    r.got = true;
    const msgs = await deps.givePet(o, V.pet, V.levels[zone], (pet) => {
      pet.iv = [...V.ivs[zone]];
    });
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ suc: true, bn: [] }, `${SW}_pet`);
  });

  // ------------------------------------------------------------ 天极宝藏洞
  const P2 = HOLYAREA.cave;
  const HC = "140516Hole";
  type CaveRec = NonNullable<HolyareaRec["cave"]>;
  const cave = (o: HolyareaOwner) => {
    const r = (rec(o).cave ??= {});
    if (r.day !== deps.today()) {
      r.day = deps.today();
      r.used = 0;
      r.bought = 0;
      r.today = [];
    }
    r.got ??= [];
    r.today ??= [];
    return r;
  };
  const caveLeft = (r: CaveRec) => Math.max(0, P2.free + (r.bought ?? 0) - (r.used ?? 0));
  const gem = (o: HolyareaOwner, k: number, n: number, msgs: Msg[], bn: Bonus[]) => {
    if (n <= 0) return;
    msgs.push(add(o, 2, P2.gems[k], n));
    bn.push({ type: 2, id: P2.gems[k], num: n });
  };
  world.xt(`${H}.${HC}_panel`, async (ctx) => {
    const r = cave(await deps.load(ctx));
    ctx.reply({ t: caveLeft(r), b: Math.max(0, P2.buys - (r.bought ?? 0)) }, `${HC}_panel`);
  });
  world.xt(`${H}.${HC}_buyT`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = cave(o);
    if ((r.bought ?? 0) >= P2.buys) return ctx.reply({ r: 0 }, `${HC}_buyT`);
    if (!pay(ctx, o, P2.buyPrice)) return ctx.reply({ r: 101 }, `${HC}_buyT`);
    r.bought = (r.bought ?? 0) + 1;
    await deps.save(o);
    ctx.reply({ r: 1 }, `${HC}_buyT`);
  });
  world.xt(`${H}.${HC}_start`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = cave(o);
    if (caveLeft(r) <= 0) return ctx.reply({ suc: false }, `${HC}_start`);
    r.used = (r.used ?? 0) + 1;
    r.run = { floor: 0, power: [0, 0, 0], energy: 0, open: 0, boss: false };
    await deps.save(o);
    ctx.reply({ suc: true }, `${HC}_start`);
  });
  world.xt(`${H}.${HC}_open`, async (ctx) => {
    const o = await deps.load(ctx);
    const run = cave(o).run;
    const i = int(ctx.params.i);
    const want = run ? P2.need[run.floor]?.[i] : undefined;
    if (!run || !want || run.open & (1 << i) || run.power[want[0]] < want[1]) return ctx.reply({ suc: false, b: 0, bn: [] }, `${HC}_open`);
    run.power[want[0]] -= want[1];
    run.open |= 1 << i;
    run.energy += 1;
    const msgs: Msg[] = [];
    const bn: Bonus[] = [];
    gem(o, want[0], want[1], msgs, bn);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ suc: true, b: 1, bn }, `${HC}_open`);
  });
  world.xt(`${H}.${HC}_next`, async (ctx) => {
    const o = await deps.load(ctx);
    const run = cave(o).run;
    if (!run || !run.boss) return ctx.reply({ r: 0 }, `${HC}_next`);
    if (run.floor >= P2.floors.length - 1) return ctx.reply({ r: 1 }, `${HC}_next`);
    cave(o).run = { floor: run.floor + 1, power: [0, 0, 0], energy: 0, open: 0, boss: false };
    await deps.save(o);
    ctx.reply({ r: 2 }, `${HC}_next`);
  });
  world.xt(`${H}.${HC}_leave`, async (ctx) => {
    const o = await deps.load(ctx);
    delete cave(o).run;
    await deps.save(o);
    ctx.reply({}, `${HC}_leave`);
  });
  addHandlerFight(world, HC, async (ctx, owner) => {
    const o = owner as HolyareaOwner;
    const run = cave(o).run;
    if (!run) return "你现在不在宝藏洞里哦！";
    const i = int(ctx.params.i);
    const fl = P2.floors[run.floor];
    if (i === 3) {
      if (run.boss || run.energy < fl.energy) return "BOSS还没有出现哦！";
      return {
        race: fl.boss,
        level: fl.bossLevel,
        onWin: (w: PetOwner) => {
          const q = cave(w as HolyareaOwner).run;
          if (!q || q.floor !== run.floor || q.boss) return [];
          q.boss = true;
          return [add(w as HolyareaOwner, 2, P2.gems[3], fl.pearls)];
        },
      };
    }
    if (i < 0 || i > 2) return "这个亚比不在这里哦！";
    return {
      race: fl.pets[i],
      level: fl.level,
      onWin: (w: PetOwner) => {
        const q = cave(w as HolyareaOwner).run;
        if (!q) return [];
        const n = Math.max(0, Math.min(P2.perWin, P2.full - q.power[i]));
        q.power[i] += n;
        return [[`${HC}_win`, { i, n }]];
      },
    };
  });
  const caveLeftPrize = (r: CaveRec, i: number) => {
    const p = P2.prizes[i];
    return p.once ? (r.got![i] ? 0 : 1) : Math.max(0, (p.daily ?? 1) - (r.today![i] ?? 0));
  };
  world.xt(`${H}.${HC}_ep`, async (ctx) => {
    const r = cave(await deps.load(ctx));
    ctx.reply({ t: P2.prizes.map((_, i) => caveLeftPrize(r, i)) }, `${HC}_ep`);
  });
  world.xt(`${H}.${HC}_ex`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = cave(o);
    const i = int(ctx.params.i);
    const p = P2.prizes[i];
    if (!p || caveLeftPrize(r, i) <= 0) return ctx.reply({ r: -1 }, `${HC}_ex`);
    if (!p.egg && !p.item && !p.fruits && !p.coins) return ctx.reply({ r: 900 }, `${HC}_ex`);
    const have = (k: number) => o.items?.["2"]?.[String(P2.gems[k])] ?? 0;
    if (p.cost.some((n, k) => have(k) < n)) return ctx.reply({ r: 0 }, `${HC}_ex`);
    const msgs: Msg[] = p.cost.flatMap((n, k) => (n ? [add(o, 2, P2.gems[k], -n)] : []));
    const bn: Bonus[] = [];
    if (p.egg) {
      msgs.push(...eggNow(o, p.egg));
      bn.push({ type: 5, id: p.egg, num: 1 });
    }
    if (p.item) {
      msgs.push(add(o, 2, p.item, p.n ?? 1));
      bn.push({ type: 2, id: p.item, num: p.n ?? 1 });
    }
    for (let k = 0; k < (p.fruits ?? 0); k++) {
      const f = P2.fruits[Math.floor(rng() * P2.fruits.length)];
      msgs.push(add(o, 2, f, 1));
      const had = bn.find((x) => x.id === f);
      if (had) had.num += 1;
      else bn.push({ type: 2, id: f, num: 1 });
    }
    if (p.coins) {
      o.score = (o.score ?? 0) + p.coins;
      msgs.push(["onScoreUpdated", { score: o.score }]);
      bn.push({ type: 100, id: -1, num: p.coins });
    }
    if (p.once) r.got![i] = 1;
    else r.today![i] = (r.today![i] ?? 0) + 1;
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ r: 1, bn }, `${HC}_ex`);
  });
  world.xt(`${H}.${HC}_buyTo`, async (ctx) => {
    const o = await deps.load(ctx);
    const want = String(ctx.params.n ?? "").split(":").map((x) => Math.max(0, Math.min(999, int(x))));
    const price = want.reduce((sum, n, k) => sum + n * (P2.gemPrices[k] ?? 0), 0);
    if (!want.some((n) => n > 0) || want.length > 4) return ctx.reply({ r: 0, bn: [] }, `${HC}_buyTo`);
    if (!pay(ctx, o, price)) return ctx.reply({ r: 101, bn: [] }, `${HC}_buyTo`);
    const msgs: Msg[] = [];
    const bn: Bonus[] = [];
    want.forEach((n, k) => gem(o, k, n, msgs, bn));
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ r: 1, bn }, `${HC}_buyTo`);
  });

  // ------------------------------------------------------------ 上古圣兽！天极鲸！
  const WH = HOLYAREA.whale;
  const WC = "140516Whale";
  const whale = (o: HolyareaOwner) => {
    const r = (rec(o).whale ??= {});
    if (r.day !== deps.today()) {
      r.day = deps.today();
      r.used = 0;
    }
    r.i ??= 0;
    return r;
  };
  /** The 考验 now passed; the last brings 小天鲸's egg. */
  const whalePass = (o: HolyareaOwner): Msg[] => {
    const r = whale(o);
    if ((r.i ?? 0) >= 3) return [];
    r.i = (r.i ?? 0) + 1;
    return r.i === 3 ? eggNow(o, WH.egg) : [];
  };
  world.xt(`${H}.${WC}_panel`, async (ctx) => {
    const r = whale(await deps.load(ctx));
    ctx.reply({ i: r.i, t: Math.max(0, WH.daily - (r.used ?? 0)) }, `${WC}_panel`);
  });
  world.xt(`${H}.${WC}_buy`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = whale(o);
    const price = WH.prices[r.i ?? 0];
    if (price === undefined) return ctx.reply({ r: 0 }, `${WC}_buy`);
    if (!pay(ctx, o, price)) return ctx.reply({ r: 101 }, `${WC}_buy`);
    const msgs = whalePass(o);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ r: 1 }, `${WC}_buy`);
  });
  const whaleTry = async (o: HolyareaOwner): Promise<string | null> => {
    const r = whale(o);
    if ((r.i ?? 0) >= 3) return "你已经战胜天极鲸啦！";
    if ((r.used ?? 0) >= WH.daily) return "你今天的挑战次数已经用完了哦！";
    r.used = (r.used ?? 0) + 1;
    await deps.save(o);
    return null;
  };
  // 皓月之眼: its 月之分身 against the player with 剑帝修纳 beside him.
  addTeamFight(world, `handler:${WC}`, async (_ctx, owner): Promise<TeamSpec | string | null> => {
    const o = owner as HolyareaOwner;
    const f = WH.foes[whale(o).i ?? 0];
    if (!f?.partner) return null;
    const no = await whaleTry(o);
    if (no) return no;
    return {
      foes: [{ race: f.race, level: f.level }],
      asked: f.race,
      partners: () => [{ name: f.partner!.name, pets: [{ race: f.partner!.race, level: f.partner!.level }] }],
      onWin: (w) => (whale(w as HolyareaOwner).i === 0 ? whalePass(w as HolyareaOwner) : []),
    };
  });
  addHandlerFight(world, WC, async (_ctx, owner) => {
    const o = owner as HolyareaOwner;
    const i = whale(o).i ?? 0;
    const no = await whaleTry(o);
    if (no) return no;
    const f = WH.foes[i];
    return {
      race: f.race,
      level: f.level,
      onWin: (w: PetOwner) => (whale(w as HolyareaOwner).i === i ? whalePass(w as HolyareaOwner) : []),
    };
  });

  // ------------------------------------------------------------ 荒之雪原大冒险
  const SN = HOLYAREA.snow;
  const SC = "SnowLand";
  const snow = (o: HolyareaOwner) => {
    const r = (rec(o).snow ??= {});
    if (r.day !== deps.today()) {
      r.day = deps.today();
      r.used = 0;
    }
    r.games ??= 0;
    r.wins ??= 0;
    return r;
  };
  const have = (o: HolyareaOwner, id: number) => o.items?.["2"]?.[String(id)] ?? 0;
  world.xt(`${H}.${SC}_1`, async (ctx) => {
    const r = snow(await deps.load(ctx));
    ctx.reply({ left: Math.max(0, SN.daily - (r.used ?? 0)) }, `${SC}_1`);
  });
  world.xt(`${H}.${SC}_7`, async (ctx) => {
    const r = snow(await deps.load(ctx));
    ctx.reply({ flag: r.games, flag2: r.wins }, `${SC}_7`);
  });
  world.xt(`${H}.${SC}_2`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = snow(o);
    if ((r.used ?? 0) < SN.daily) {
      r.used = (r.used ?? 0) + 1;
      r.games = 0;
      r.wins = 0;
      delete r.game;
      await deps.save(o);
    }
    ctx.reply({}, `${SC}_2`);
  });
  world.xt(`${H}.${SC}_3`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = snow(o);
    const id = int(ctx.params.id);
    if (id < 0 || id >= SN.seals.length - 1 || (r.games! >> id) & 1) return ctx.reply({ res: 0 }, `${SC}_3`);
    if (have(o, SN.crystal) < SN.perGame) return ctx.reply({ res: 2 }, `${SC}_3`);
    const msgs = [add(o, 2, SN.crystal, -SN.perGame)];
    r.game = id;
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 1 }, `${SC}_3`);
  });
  world.xt(`${H}.${SC}_4`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = snow(o);
    const id = r.game;
    if (id === undefined) return ctx.reply({ count: 0, bn: [] }, `${SC}_4`);
    delete r.game;
    const count = Math.max(0, Math.min(SN.rows, int(ctx.params.count)));
    const msgs: Msg[] = [];
    const bn: Bonus[] = [];
    if (count) {
      msgs.push(add(o, 2, SN.shard, count));
      bn.push({ type: 2, id: SN.shard, num: count });
    }
    if (count === SN.rows) r.games! |= 1 << id;
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ count, bn }, `${SC}_4`);
  });
  addHandlerFight(world, SC, async (ctx, owner) => {
    const o = owner as HolyareaOwner;
    const r = snow(o);
    const id = int(ctx.params.id);
    const main = SN.seals.length - 1;
    const seal = SN.seals[id];
    if (!seal) return "这里没有封印哦！";
    if ((r.wins! >> id) & 1) return "你已经打败它啦！";
    if (id === main ? (r.wins! & 15) !== 15 : !((r.games! >> id) & 1)) return "先解开封印吧！";
    return {
      race: seal.race,
      level: seal.level,
      onWin: (w: PetOwner) => {
        const q = snow(w as HolyareaOwner);
        if ((q.wins! >> id) & 1) return [];
        q.wins! |= 1 << id;
        return [add(w as HolyareaOwner, 2, SN.stone, seal.stones)];
      },
    };
  });
  world.xt(`${H}.${SC}_5`, async (ctx) => {
    const o = await deps.load(ctx);
    if (have(o, SN.shard) < SN.draw) return ctx.reply({ index: -1, bn: [] }, `${SC}_5`);
    const kept = SN.wheel.map((p, i) => (p ? i : -1)).filter((i) => i >= 0);
    const index = kept[Math.floor(rng() * kept.length)];
    const p = SN.wheel[index]!;
    const msgs: Msg[] = [add(o, 2, SN.shard, -SN.draw)];
    if (p.type === 100) {
      o.score = (o.score ?? 0) + p.num;
      msgs.push(["onScoreUpdated", { score: o.score }]);
    } else {
      const m = add(o, p.type, p.id, p.num);
      // A 饲料 (type 13): the zoo asks its 仓库 of the server (97_11); the 2013 client's service of
      // them makes no new UserMaterial of an onAmountUpdated.
      if (p.type !== 13) msgs.push(m);
    }
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ index, bn: [p] }, `${SC}_5`);
  });
  world.xt(`${H}.${SC}_6`, async (ctx) => {
    const o = await deps.load(ctx);
    if (have(o, SN.stone) < SN.exchange) return ctx.reply({ bn: [] }, `${SC}_6`);
    const msgs = [add(o, 2, SN.stone, -SN.exchange), ...eggNow(o, SN.egg)];
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ bn: [{ type: 5, id: SN.egg, num: 1 }] }, `${SC}_6`);
  });
  world.xt(`${H}.${SC}_8`, async (ctx) => {
    const o = await deps.load(ctx);
    const i = int(ctx.params.id);
    const num = int(ctx.params.num);
    const id = SN.buy[i];
    if (id === undefined || num < 1 || num > 99) return ctx.reply({ res: 0 }, `${SC}_8`);
    if (have(o, id) + num > 999) return ctx.reply({ res: 3 }, `${SC}_8`);
    if (!pay(ctx, o, SN.prices[i] * num)) return ctx.reply({ res: 101 }, `${SC}_8`);
    const msgs = [add(o, 2, id, num)];
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 1 }, `${SC}_8`);
  });

  // ------------------------------------------------------------ 烈魄——剑魄之炼
  const LP = HOLYAREA.liepo;
  const LC = "SoulBlade";
  const liepo = (o: HolyareaOwner) => {
    const r = (rec(o).liepo ??= {});
    r.p = Math.max(0, Math.min(LP.full, int(r.p)));
    r.flag ??= 0;
    return r;
  };
  const lpWait = (r: NonNullable<HolyareaRec["liepo"]>) => Math.max(0, Math.ceil(((r.waitTo ?? 0) - now()) / 1000));
  /** 苏醒之力 gained (to 100 at most): what it came to. */
  const lpGain = (o: HolyareaOwner, n: number) => {
    const r = liepo(o);
    const before = r.p!;
    r.p = Math.min(LP.full, before + Math.max(0, n));
    return r.p - before;
  };
  world.xt(`${H}.${LC}_1`, async (ctx) => {
    const r = liepo(await deps.load(ctx));
    const eggToday = r.eggDay === deps.today();
    // Full, the egg of each day: its 奖励 open again on a day it has not been taken.
    const flag = r.p! >= LP.full && !eggToday ? r.flag! & 3 : r.flag!;
    ctx.reply({ egg: eggToday ? 1 : 0, count: r.p, done: r.p! >= LP.full, flag, cd: lpWait(r) }, `${LC}_1`);
  });
  world.xt(`${H}.${LC}_2`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = liepo(o);
    if (r.trial === undefined) r.trial = Math.floor(rng() * LP.gains.length);
    if (!lpWait(r)) r.waitTo = now() + LP.waitS * 1000;
    await deps.save(o);
    ctx.reply({ id: r.trial, cd: lpWait(r) }, `${LC}_2`);
  });
  world.xt(`${H}.${LC}_3`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = liepo(o);
    const t = r.trial;
    let count = 0;
    if (t === 0) count = lpGain(o, LP.gains[0]);
    if (t === 1) count = lpGain(o, Math.max(0, Math.min(LP.gains[1], int(ctx.params.count))));
    if (t === 0 || t === 1) delete r.trial;
    await deps.save(o);
    ctx.reply({ count }, `${LC}_3`);
  });
  world.xt(`${H}.${LC}_4`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = liepo(o);
    const t = r.trial;
    if (t === undefined) return ctx.reply({ res: 0, count: 0 }, `${LC}_4`);
    if (!pay(ctx, o, LP.passPrices[t])) return ctx.reply({ res: 101, count: 0 }, `${LC}_4`);
    delete r.trial;
    const count = lpGain(o, LP.gains[t]);
    await deps.save(o);
    ctx.reply({ res: 1, count }, `${LC}_4`);
  });
  world.xt(`${H}.${LC}_5`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = liepo(o);
    const num = Math.ceil(lpWait(r) / 60);
    if (num && !pay(ctx, o, num)) return ctx.reply({ res: 101, num: 0 }, `${LC}_5`);
    r.waitTo = 0;
    await deps.save(o);
    ctx.reply({ res: 1, num }, `${LC}_5`);
  });
  addHandlerFight(world, LC, async (_ctx, owner) => {
    const r = liepo(owner as HolyareaOwner);
    if (r.trial !== 2) return "先抽取剑之试炼吧！";
    return {
      race: LP.foe.race,
      level: LP.foe.level,
      onWin: (w: PetOwner) => {
        const q = liepo(w as HolyareaOwner);
        if (q.trial !== 2) return [];
        delete q.trial;
        lpGain(w as HolyareaOwner, LP.gains[2]);
        return [];
      },
    };
  });
  world.xt(`${H}.${LC}_6`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = liepo(o);
    const msgs: Msg[] = [];
    const bn: Bonus[] = [];
    const t = deps.tables ? await deps.tables() : undefined;
    LP.marks.forEach((m, i) => {
      if (r.p! < m.at || (r.flag! >> i) & 1) return;
      r.flag! |= 1 << i;
      o.score = (o.score ?? 0) + m.coins;
      msgs.push(["onScoreUpdated", { score: o.score }]);
      bn.push({ type: 100, id: -1, num: m.coins }, { type: 101, id: -1, num: m.exp });
      const pet = o.pets?.[0];
      if (pet && pet.level < 100 && t) msgs.push(...gainExp(t, pet, m.exp).msgs);
    });
    if (r.p! >= LP.full && r.eggDay !== deps.today()) {
      r.flag! |= 4;
      r.eggDay = deps.today();
      msgs.push(...eggNow(o, LP.egg));
      bn.push({ type: 5, id: LP.egg, num: 1 });
    }
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ egg: r.eggDay === deps.today() ? 1 : 0, bn }, `${LC}_6`);
  });
  world.xt(`${H}.${LC}_7`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = liepo(o);
    const num = Math.min(int(ctx.params.num), LP.full - r.p!);
    if (num < 1) return ctx.reply({ res: 0 }, `${LC}_7`);
    if (!pay(ctx, o, num * LP.tokenPrice)) return ctx.reply({ res: 101 }, `${LC}_7`);
    lpGain(o, num);
    await deps.save(o);
    ctx.reply({ res: 1 }, `${LC}_7`);
  });
}
