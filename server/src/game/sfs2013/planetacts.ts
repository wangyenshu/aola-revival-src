// The activities of the 2012 story planets for the 2013 server: the commands their panels
// (most of them the files of 2011–12, a few later uploads) send, with the reply fields they read.
// Every reply goes out under the request's own cmd unless said otherwise.
//
// 摩么卡的养成 (魔术之星, momekaevolution/momekaevolutionpanel) and 亚伦的养成 (风车城,
// activityres/yalunevolution): the panel fights a task 亚比 (20699, 10895) and after a win asks
//   PetExtension2 54e_20 {pid, t: 1}  -> {res}  0: the 亚比 pid evolves (摩么卡 698 -> 魔幻摩卡 699,
//                                               亚伦 894 -> 利克亚伦 895); else "各种奇奇怪怪的问题"
// 巨锁石灵的机关 (族长之帐, otherpanel/yakestarrarepetpanel):
//   PetExtension2 54e_23 {}  -> {c, t}   locks opened so far, ms until the next may be opened
//   PetExtension2 54e_24 {}  -> {succ}   open one (one every 10 minutes); the fifth of a round brings
//                                         小石灵 (832; GettedPanel shows its egg)
// 达黑黑 (海枯之山, rarepets/raredaheihei: NPC 516's 猜弹珠, GuessBallGameScene):
//   PeriodicActiveExtension 91_47 {}       -> {c}    games won
//   PeriodicActiveExtension 91_46 {num, w} -> {get}  a game: num 弹珠 (item 476) are 达黑黑's, w won;
//                                                    the tenth win brings 小黑黑 (335)
// 白京京之心 (海枯之海, bringupres/fishbringupservice and fishbringuppanel):
//   PeriodicActiveExtension 91_48 {}  -> {c, l}  times said “矮老虎哟”, when last ("Y-M-D H:M:S" or "")
//   PeriodicActiveExtension 91_49 {}  -> {get}   say it again (10 minutes apart); the fourth brings
//                                                 小京京 (336; FishGainPanel shows its egg)
// 粗心的卡索 (索尔石城, activityres/foodball):
//   HolidayExtension 20120914_Fu1 {}  -> {got, sign}         sign: bit i set when stone word i is found
//   HolidayExtension 20120914_Fu2 {}  -> {stone, bn}         break a stone with a 大力锤 (item 590):
//                                                             stone 0–7 the word inside (-1 none left);
//                                                             bn the reward [{type, id, num}] once all
//                                                             eight are found (卡索, 1209)
// 阿莫扭蛋机 (大地迷城, activityres/amomanager, amopanel):
//   HolidayExtension 20121012_A1 {}   -> {state}             bit i: joke i got; 255 all (the joke book)
//   HolidayExtension 20121012_A2 {}   -> {res, joke, bn}     one 扭蛋币 (item 597): a joke (0–7, -1 none)
//                                                             or a bonus bn [{type: 101 经验 | 100 晶币,
//                                                             num}]; the eighth joke brings 阿莫 (1247)
// 钓星星的波波嘟 (海洋幻境, activityres/activity121108/bobodu, bobodures):
//   PeriodicActiveExtension gofish-1 {}     -> {id, bn}   a catch: id 0–5 笑脸星星, 普通亚比球, 晶币,
//                                                          高级体力糖, 经验, 中级活力豆 (6: nothing; after
//                                                          FISH_PER_DAY casts a day, always nothing)
//   PeriodicActiveExtension gofish-2 {}     -> {res}      20 笑脸星星 (item 610) for 波波嘟 (1286), once a day
//   PeriodicActiveExtension gofish-3 {num}  -> {res}      1: num 笑脸星星 bought, 2 星币 each
// The 独角兽 of 独角之星 (unicorn/unicornservice, its panels, unicorn/skyunicornservice):
//   PetExtension2 54e_1 {pid, t}            -> {res}   0: 小独角兽 651 evolves, t 1 先哲 (655; 先哲之书,
//                                                       水晶球, 法杖 458–460 used), 2 铠甲 (656; its four
//                                                       parts 454–457 used)
//   SynthesizeExtension 57_8 {id, num}       -> {res}   1: a 铠甲 part made (186–189 -> 454–457) from 5
//                                                       铠甲碎片 (461)
//   PeriodicActiveExtension 91_31 {id}       -> {res}   the 先哲 treasure id (1–3 -> item 458–460) after
//                                                       the fight with its soul (10655)
//   PeriodicActiveExtension 91_34 {}         -> {c, td} days the 仙林果实 was tended (of 3), today done
//   PeriodicActiveExtension 91_35 {}         -> {res}   tend it today (with a 小独角兽 following)
//   PeriodicActiveExtension 91_36 {id}       -> {res}   仙林独角兽 (654) from the 小独角兽 id after 3 days
//   PeriodicActiveExtension 91_33 {}         -> {es, ad} 小独角兽 got from NPC 459, 飞天 egg adopted
//   PeriodicActiveExtension 91_32 {}         -> {res}   NPC 459's 小独角兽 (651), once
//   PeriodicActiveExtension 91_37 {}         -> {res}   adopt the 飞天独角兽's egg: 2 already adopted,
//                                                       1 now (two of 铠甲/先哲/仙林 raised), 0 not yet
//   PeriodicActiveExtension 91_38 {n}        -> {sum, nl}  the egg of n: 亲密度, "name#nick,…" who played
//   PeriodicActiveExtension 91_39 {n}        -> {res}   play with it: 1 one more, 2 played today, 3 three
//                                                       eggs today
//   PeriodicActiveExtension 91_40 {}         -> {res}   hatch it at 15: 飞天独角兽 (653)
// 贝琪的滑翔翼油箱 (秘密基地's btnBeiqi, activityres/beiqipet; the box hidden once its egg is got):
//   PeriodicActiveExtension beiqi-1 {}  -> {eg}        贝琪 got already
//   PeriodicActiveExtension beiqi-2 {}  -> {oil, lt}   fuel added (0–5), seconds until the next may be
//   PeriodicActiveExtension beiqi-3 {}  -> {ge}        add fuel ("每10分钟为滑翔翼油箱添加一次燃油"); the
//                                                       fifth fills it ("添加5次燃油，油箱会满"): 贝琪 (896)
// 我爱冰凌花 (暴雪冰山's btnBingling, activityres/getdoudoupanel; its 冰凌花花瓣 (483) "圣诞袜小兔系列亚比掉落"):
//   PeriodicActiveExtension beanOwner1 {} -> {c}       冰凌花 open (0–2)
//   PeriodicActiveExtension beanOwner2 {} -> {s, e}    5 花瓣 open one: s its prize (0 100 晶币, 1 200 晶币,
//                                                       2 500 经验); e the third, 萝莉豆 (745), the three closed again
// 小独角兽 (皇宫外城 and 独角兽密林, unicorn/littleunicorncatch: "每五分钟会出现一次", one minute each, at
// the server's minutes 0, 5, 10 …): its fightWithTaskPet(651) is a 小独角兽 to catch then (addRobotCatch).
//
// The 2013 server is lost; RECONSTRUCTED here: the rewards the panels show as eggs (MaterialTypes
// PET_EGG 102: 小石灵, 小黑黑, 小京京, 阿莫, 波波嘟, 卡索, 小独角兽) come as the 亚比 itself at
// Lv1, as no 2013 egg table has them; which reward comes with what chance; once-only and daily
// limits beyond those the panels state; 飞天独角兽's 亲密度 from its owner too (a revival has no
// friends to visit), three times a day; the items the wild 亚比 of the rooms drop (wildDrop, after a
// won fight: 弹珠 from the 海豆 of 海枯之山, 大力锤 from 石苗龟, 扭蛋币 from 火刺球, 铠甲碎片 from the 小玩具马
// line of 皇宫外城 and 皇宫地牢; where is the panels' own word, how many is not).

import { takeWin } from "./wins.ts";
import type { World, XtContext } from "./server.ts";
import { followVar, type PetRecord, type PetTables } from "./pets.ts";
import { addRobotCatch, gainExp } from "./battle.ts";
import { sceneOfRoom } from "./server.ts";

type Msg = [string, Record<string, unknown>];

export interface ActsRec {
  /** 巨锁石灵的机关: locks opened, when the next may be (ms). */
  lock?: { c: number; next: number };
  /** 达黑黑's 猜弹珠: games won, 小黑黑 given. */
  /** 猜弹珠: wins towards the egg (w), and of all games played (n) the wins counted (wins). */
  mora?: { w: number; got?: boolean; n?: number; wins?: number };
  /** 白京京之心: times said, last (ms). */
  heart?: { c: number; last: number };
  /** 粗心的卡索: words found (bits), reward given. */
  food?: { sign: number; got?: boolean };
  /** 阿莫扭蛋机: jokes got (bits). */
  amo?: { state: number };
  /** 波波嘟 got on that day. */
  bobodu?: { day: string };
  /** 贝琪的滑翔翼油箱: fuel added, when the next may be (ms), 贝琪 got. */
  beiqi?: { oil: number; next: number; got?: boolean };
  /** 我爱冰凌花: 冰凌花 open (0–2), 萝莉豆 given so far. */
  bean?: { c: number; eggs?: number };
  /** 钓星星: the casts of the day. */
  fish?: { day: string; n: number };
  /** 仙林果实: days tended, the last day. */
  xianlin?: { c: number; day: string };
  /**
   * 飞天独角兽: 小独角兽 from NPC 459, egg adopted, 亲密度, who played with the egg ("name#nick"), who
   * played with it today, how often this player played today (with any egg), hatched.
   */
  sky?: { es?: boolean; ad?: boolean; love: number; nl: string[]; played?: { day: string; names: string[] }; day?: string; plays?: number; hatched?: boolean };
}

export interface ActsOwner {
  name: string;
  score?: number;
  xingbi?: number;
  items?: Record<string, Record<string, number>>;
  pets?: PetRecord[];
  storage?: PetRecord[];
  followPet?: number;
  planetActs?: ActsRec;
}

export interface PlanetActsDeps {
  load: (ctx: XtContext) => Promise<ActsOwner>;
  find: (name: string) => Promise<ActsOwner | undefined>;
  save: (o: ActsOwner) => Promise<void>;
  tables: () => Promise<PetTables>;
  now: () => number;
  today: () => string;
  /** A new 亚比 of that race into the bag (or the 仓库); the replies that tell the client. */
  givePet: (o: ActsOwner, race: number, level: number) => Promise<Msg[]>;
  rng?: () => number;
}

export const ITEM = "2";
/** Special evolutions of 54e_20 t 1 (the panels' own level checks: 摩么卡 50, 亚伦 40). */
export const SPECIAL_EVOLUTION: Record<number, [number, number]> = { 698: [699, 50], 894: [895, 40] };
export const LOCK_WAIT_MS = 10 * 60 * 1000;
export const HEART_WAIT_MS = 10 * 60 * 1000;
export const HEART_TIMES = 4;
export const MORA_WINS = 10;
/** 猜弹珠: wins counted above one in two of the games played, at most (a lucky run). */
export const MORA_LUCK = 4;
export const MARBLE = 476;
export const HAMMER = 590;
export const AMO_COIN = 597;
export const SMILE_STAR = 610;
export const ARMOR_FRAG = 461;
/** 57_8's 铠甲 parts: exchange id -> item. */
export const ARMOR_PARTS: Record<number, number> = { 186: 454, 187: 455, 188: 456, 189: 457 };
export const SAGE_TREASURES = [458, 459, 460];
/** 先哲独角兽的灵魂, the task 亚比 whose defeat brings a treasure. */
export const SAGE_SOUL = 10655;
export const SKY_LOVE = 15;
/** 贝琪的滑翔翼油箱: "每10分钟为滑翔翼油箱添加一次燃油", "添加5次燃油，油箱会满". */
export const BEIQI_WAIT_MS = 10 * 60 * 1000;
export const BEIQI_FILLS = 5;
/** 冰凌花花瓣 (483): five open one 冰凌花, three bring 萝莉豆. */
export const PETAL = 483;
export const PETALS_PER_FLOWER = 5;
export const FLOWERS = 3;
/** GetDoudouPanel's prizes s 0–2: 100 晶币, 200 晶币, 500 经验 (which one: RECONSTRUCTED, alike). */
export const FLOWER_BONUS = [
  { type: 100, num: 100 },
  { type: 100, num: 200 },
  { type: 101, num: 500 },
];
/** 小独角兽: shown at minutes 0, 5, 10 … of the server's clock for one minute (LittleUnicornCatch). */
export const UNICORN_EVERY_MIN = 5;
export const UNICORN_SHOWN_MIN = 1;
export const UNICORN_ROOMS = ["unicornstar1", "unicornstar3"];
/** Its level (RECONSTRUCTED: as the rares of 独角之星's rooms, 22–26). */
export const UNICORN_LEVEL: [number, number] = [22, 26];
export const SKY_PLAYS_PER_DAY = 3;
/** The 亚比 the rewards bring (RECONSTRUCTED: the 亚比 at Lv1, see above). */
export const REWARD_PET = { lock: 832, mora: 335, heart: 336, food: 1209, amo: 1247, bobodu: 1286, unicorn: 651, beiqi: 896, bean: 745 } as const;
/** AmoPanel.bonusArr: the bonuses it knows. */
export const AMO_BONUS = [
  { type: 101, num: 200 },
  { type: 101, num: 500 },
  { type: 100, num: 100 },
  { type: 100, num: 200 },
];
/** Casts a day that can catch something (RECONSTRUCTED). */
export const FISH_PER_DAY = 20;
/** BoboduInteraction's catches 0–5: [type, id, num]; 6 nothing (RECONSTRUCTED amounts and weights). */
export const FISH_CATCH: [number, number, number, number][] = [
  [2, SMILE_STAR, 1, 40],
  [2, 32, 1, 12],
  [100, -1, 50, 12],
  [2, 61, 1, 8],
  [101, -1, 100, 12],
  [2, 103, 1, 8],
  [0, 0, 0, 8],
];

/**
 * Items the wild 亚比 of a room drop after a won fight: room -> race -> [item, count] (RECONSTRUCTED;
 * the panels name where: “与海枯之山的水水海豆和惊惊海豆战斗” (惊惊海豆 more often), “在索尔石城与
 * 石苗龟战斗”, “和火刺球战斗获得扭蛋币”, “铠甲碎片可以通过打败皇宫外城和皇宫地牢的小玩具马系列亚比获得”).
 */
export const WILD_DROPS: Record<string, Record<number, [number, number]>> = {
  // 前进吧！木星诺！'s 果实手套 (717): "与星辉角斗场里的小星诺战斗可以获得果实手套" (xingnuo.ts); in every room of
  // 星辉之城 with 小星诺.
  starshinecity0: { 1465: [717, 1] },
  starshinecity1: { 1465: [717, 1] },
  starshinecity2: { 1465: [717, 1] },
  starshinecity3: { 1465: [717, 1] },
  haikustar4: { 705: [MARBLE, 1], 706: [MARBLE, 2] },
  cloudstar4: { 1203: [HAMMER, 1] },
  mysticearth1: { 1245: [AMO_COIN, 1] },
  mysticearth2: { 1245: [AMO_COIN, 1] },
  mysticearth3: { 1245: [AMO_COIN, 1] },
  mysticearth4: { 1245: [AMO_COIN, 1] },
  unicornstar1: { 645: [ARMOR_FRAG, 1], 646: [ARMOR_FRAG, 1] },
  unicornstar4: { 647: [ARMOR_FRAG, 1] },
  // 小白吐获得 and 骑士王座 (areafuncs.ts): 糖果 (513) “won from the 布布兔”, 骑士卡 (531) from the 小骑兵.
  candystar1: { 844: [513, 1] },
  candystar3: { 844: [513, 1] },
  knightstar1: { 932: [531, 1] },
  // 武神大陆's 黄巾战魂 (fightking.ts): "在恶人山道击败黄巾小兵就有几率获得黄巾战魂" (one a win: RECONSTRUCTED).
  fightkingwar2: { 853: [509, 1] },
  // 小心！桃乐丝！'s 魔法币 (taolesi.ts): "与幻虫战斗有机会获得" (one a win: RECONSTRUCTED), the 幻虫 of
  // 炫光王国 (炫光森林, the activity's room) and of 冰雪之星.
  zodiac2: { 751: [760, 1] },
  // 唤醒传说斗士's 光之能量 (mseven.ts): "想要更多的光之能量，就去击败小黑侠吧！" (one a win: RECONSTRUCTED).
  msevenstar1: { 779: [489, 1] },
  msevenstar2: { 779: [489, 1] },
  msevenstar3: { 779: [489, 1] },
  msevenstar4: { 779: [489, 1] },
  msevenstar5: { 779: [489, 1] },
  msevenstar6: { 779: [489, 1] },
  bingxuestar4: { 751: [760, 1] },
  // 奇怪的机械工厂's 磁铁块 (125, "生产材料，盼盼系列亚比掉落"; its step 432 takes three): 盼盼 of 机械废墟, 铁甲盼盼 of
  // 机械工厂, 铁甲卫士 of 数码研究室 (one a win: RECONSTRUCTED).
  // 小依舞的梦想's (quest 412) 冰冻萝卜 (55, "朵朵兔系列亚比掉落") and 人鱼之泪 (79, "乌拉系列亚比掉落"); its 微型火炉 (78,
  // "小火炉系列亚比掉落") from 费尔区's 炎蘑菇 and 火丁, the 小火炉 line being no longer wild in 2013 (RECONSTRUCTED).
  // Its 金块, 太阳果 and 数据流 are gathered in 索里德区, 思伍德区 and 比特区.
  aixiscene2: { 10: [55, 1] },
  aixiscene4: { 11: [55, 1] },
  woerte1: { 67: [79, 1] },
  woerte2: { 68: [79, 1] },
  // 沃尔特的水怪！闪光的真相's 光片鱼 (59; its step 246 wants three): "与电击河豚或霹雳河豚对战获得" (its panel): the
  // 霹雳河豚 of the 沉船遗迹, the 电击河豚 being no longer wild in 2013 (one a win: RECONSTRUCTED).
  woerte4: { 18: [59, 1] },
  // 理想职业-机工魔导师's 黑玄石 (56, "生产材料，小石怪系列亚比掉落"; its step 304 wants one): 小石怪 of 流沙区域, 震天石人 of
  // 新世界. 理想职业-太空料理师's 常青藤 (58, "生产材料，小角虫系列亚比掉落"; step 317 wants two): 小角虫 of 连接藤蔓, 木角虫 of
  // 原始林地 (one a win: RECONSTRUCTED). Their other things are gathered (炎冰, 硬树胶, 雪盐, 阳光果, 电火石) or 乌拉's 人鱼之泪.
  suolide2: { 34: [56, 1] },
  suolide4: { 36: [56, 1] },
  siwude2: { 40: [58, 1] },
  siwude3: { 41: [58, 1] },
  feier1: { 13: [78, 1], 46: [78, 1] },
  bite1: { 76: [125, 1] },
  bite3: { 77: [125, 1] },
  bite4: { 78: [125, 1] },
  // 天空指针's 绒羽 (134; its step 460 takes three): "可以在毛毛球、绒绒、白古丁身上得到" (its walkthrough of February
  // 2012): 毛毛球 of 天空大陆, 绒绒 and 白古丁 of 晨光大陆, 白古丁 of 永恒之瀑 (one a win: RECONSTRUCTED).
  haiwen1: { 52: [134, 1] },
  haiwen2: { 53: [134, 1], 54: [134, 1] },
  haiwen5: { 54: [134, 1] },
  // 大地符文's 夜明砂 (135) for the 明清之水: "夜明砂可以在小鼠蝠、尖翼蝠、黑蝠王身上获得" (彩虹预言者 in 4399's video
  // 大地符文1; one a win: RECONSTRUCTED); its 永恒泉水 (133) is gathered in 永恒之瀑.
  haiwen3: { 55: [135, 1], 56: [135, 1] },
  haiwen4: { 57: [135, 1] },
  // 我爱冰凌花's 冰凌花花瓣 (483): "与圣诞袜小兔系列场景怪战斗可以获得冰凌花花瓣" (GetDoudouPanel; one a win:
  // RECONSTRUCTED), the 圣诞袜小兔 line of 怀特雪原 and 暴雪冰山.
  bingxuestar1: { 732: [PETAL, 1], 733: [PETAL, 1] },
  bingxuestar3: { 734: [PETAL, 1] },
  // 荒之雪原大冒险's 雪冰晶 (holyarea.ts): "雪冰晶可以通过击败朵朵兔获得" (one a win: RECONSTRUCTED), the 朵朵兔
  // of 荒之雪原.
  snowland: { 10: [1304, 1] },
};

const actsOf = (o: ActsOwner): ActsRec => (o.planetActs ??= {});
const itemsOf = (o: ActsOwner, type = ITEM) => ((o.items ??= {})[type] ??= {});
export const countOf = (o: ActsOwner, id: number) => o.items?.[ITEM]?.[String(id)] ?? 0;

/** Change an item by n (not below 0, not above 9999 by adding); the onAmountUpdated that tells the client, if any. */
export function addItem(o: ActsOwner, id: number, n: number): Msg[] {
  const items = itemsOf(o);
  const before = items[String(id)] ?? 0;
  const after = n > 0 ? Math.min(Math.max(before, 9999), before + n) : Math.max(0, before + n);
  if (after === before) return [];
  if (after) items[String(id)] = after;
  else delete items[String(id)];
  return [["onAmountUpdated", { amount: `${ITEM}_${id}_0_${after - before}` }]];
}

/** The items a won fight against a wild 亚比 of that race in that room brings (WILD_DROPS). */
export function wildDrop(o: ActsOwner, room: string, race: number): Msg[] {
  const d = WILD_DROPS[room]?.[race];
  return d ? addItem(o, d[0], d[1]) : [];
}

/** "Y-M-D H:M:S" in local time, as FishBringUpService.parseToDate reads it. */
export function clockText(ms: number): string {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

const allPets = (o: ActsOwner) => [...(o.pets ?? []), ...(o.storage ?? [])];
const petById = (o: ActsOwner, id: unknown) => (o.pets ?? []).find((p) => p.id === (Number(id) | 0));

/** Evolve a 亚比 into `to` (its follow variable updated when it follows). */
function evolve(world: World, ctx: XtContext, o: ActsOwner, pet: PetRecord, to: number): void {
  pet.race = to;
  if (o.followPet === pet.id) world.setUserVarOnce(ctx.session, "p", followVar(pet));
}

/** Rewards [{type, id, num}] of 100 (晶币) and 101 (experience for the first 亚比). */
async function payBonus(deps: PlanetActsDeps, o: ActsOwner, bn: { type: number; num: number }[]): Promise<Msg[]> {
  const out: Msg[] = [];
  for (const b of bn) {
    if (b.type === 100) {
      o.score = (o.score ?? 0) + b.num;
      out.push(["onScoreUpdated", { score: o.score }]);
    } else if (b.type === 101 && o.pets?.[0]) {
      out.push(...gainExp(await deps.tables(), o.pets[0], b.num).msgs);
    }
  }
  return out;
}

/** Whether 小独角兽 is out at that time (ms): its minute at 0, 5, 10 … and the one after, while it can be clicked. */
export const unicornShown = (now: number): boolean => Math.floor(now / 60000) % UNICORN_EVERY_MIN <= UNICORN_SHOWN_MIN;

export function installPlanetActs(world: World, deps: PlanetActsDeps): void {
  const rng = deps.rng ?? Math.random;
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [cmd, body] of msgs) ctx.reply(body, cmd);
  };

  // ------------------------------------------------ 摩么卡 and 亚伦: 54e_20
  world.xt("PetExtension2.54e_20", async (ctx) => {
    const o = await deps.load(ctx);
    const pet = petById(o, ctx.params.pid);
    const to = pet ? SPECIAL_EVOLUTION[pet.race] : undefined;
    if (!pet || !to || pet.level < to[1]) return ctx.reply({ res: 1 }, "54e_20");
    evolve(world, ctx, o, pet, to[0]);
    await deps.save(o);
    ctx.reply({ res: 0, pid: pet.id, raceId: pet.race }, "54e_20");
  });

  // ------------------------------------------------ 巨锁石灵的机关: 54e_23, 54e_24
  world.xt("PetExtension2.54e_23", async (ctx) => {
    const lock = actsOf(await deps.load(ctx)).lock ?? { c: 0, next: 0 };
    ctx.reply({ c: lock.c, t: Math.max(0, lock.next - deps.now()) }, "54e_23");
  });
  world.xt("PetExtension2.54e_24", async (ctx) => {
    const o = await deps.load(ctx);
    const a = actsOf(o);
    const lock = (a.lock ??= { c: 0, next: 0 });
    if (deps.now() < lock.next) return ctx.reply({ succ: false }, "54e_24");
    lock.c++;
    lock.next = deps.now() + LOCK_WAIT_MS;
    const succ = lock.c % 5 === 0;
    const msgs = succ ? await deps.givePet(o, REWARD_PET.lock, 1) : [];
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ succ }, "54e_24");
  });

  // ------------------------------------------------ 达黑黑's 猜弹珠: 91_47, 91_46
  world.xt("PeriodicActiveExtension.91_47", async (ctx) => {
    ctx.reply({ c: actsOf(await deps.load(ctx)).mora?.w ?? 0 }, "91_47");
  });
  world.xt("PeriodicActiveExtension.91_46", async (ctx) => {
    const o = await deps.load(ctx);
    const mora = (actsOf(o).mora ??= { w: 0 });
    const num = Math.max(1, Math.min(4, Number(ctx.params.num) | 0));
    if (countOf(o, MARBLE) < num) return ctx.reply({ get: false }, "91_46");
    const msgs = addItem(o, MARBLE, -num);
    // The game rolls its guess on the client (GuessBallGameScene: one in two); its word is taken
    // only as far as the games played allow (MORA_LUCK wins above one in two), so saying "won"
    // every time gains little.
    mora.n = (mora.n ?? 0) + 1;
    const said = ctx.params.w === true || ctx.params.w === "true" || ctx.params.w === 1;
    const won = said && (mora.wins ?? 0) < Math.ceil(mora.n / 2) + MORA_LUCK;
    if (won) {
      mora.w++;
      mora.wins = (mora.wins ?? 0) + 1;
    }
    let get = false;
    if (won && mora.w >= MORA_WINS && !mora.got) {
      mora.got = true;
      get = true;
      mora.w = 0;
      msgs.push(...(await deps.givePet(o, REWARD_PET.mora, 1)));
    }
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ get }, "91_46");
  });

  // ------------------------------------------------ 白京京之心: 91_48, 91_49
  world.xt("PeriodicActiveExtension.91_48", async (ctx) => {
    const h = actsOf(await deps.load(ctx)).heart;
    ctx.reply({ c: h?.c ?? 0, l: h?.last ? clockText(h.last) : "" }, "91_48");
  });
  world.xt("PeriodicActiveExtension.91_49", async (ctx) => {
    const o = await deps.load(ctx);
    const h = (actsOf(o).heart ??= { c: 0, last: 0 });
    if (h.c >= HEART_TIMES || (h.last && deps.now() - h.last < HEART_WAIT_MS)) return ctx.reply({ get: false }, "91_49");
    h.c++;
    h.last = deps.now();
    const get = h.c >= HEART_TIMES;
    const msgs = get ? await deps.givePet(o, REWARD_PET.heart, 1) : [];
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ get }, "91_49");
  });

  // ------------------------------------------------ 粗心的卡索: 20120914_Fu1, _Fu2
  world.xt("HolidayExtension.20120914_Fu1", async (ctx) => {
    const f = actsOf(await deps.load(ctx)).food;
    ctx.reply({ got: !!f?.got, sign: f?.sign ?? 0 }, "20120914_Fu1");
  });
  world.xt("HolidayExtension.20120914_Fu2", async (ctx) => {
    const o = await deps.load(ctx);
    const f = (actsOf(o).food ??= { sign: 0 });
    if (f.got || countOf(o, HAMMER) <= 0) return ctx.reply({ stone: -1, bn: [] }, "20120914_Fu2");
    const msgs = addItem(o, HAMMER, -1);
    // One stone in three holds a word not found yet (RECONSTRUCTED), the others any word.
    const missing = [0, 1, 2, 3, 4, 5, 6, 7].filter((i) => !(f.sign & (1 << i)));
    const stone = missing.length && rng() < 1 / 3 ? missing[Math.floor(rng() * missing.length)] : Math.floor(rng() * 8);
    f.sign |= 1 << stone;
    let bn: { type: number; id: number; num: number }[] = [];
    if (f.sign === 255) {
      f.got = true;
      bn = [{ type: 102, id: REWARD_PET.food, num: 1 }];
      msgs.push(...(await deps.givePet(o, REWARD_PET.food, 1)));
    }
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ stone, bn: bn.length ? bn : null }, "20120914_Fu2");
  });

  // ------------------------------------------------ 阿莫扭蛋机: 20121012_A1, _A2
  world.xt("HolidayExtension.20121012_A1", async (ctx) => {
    ctx.reply({ state: actsOf(await deps.load(ctx)).amo?.state ?? 0 }, "20121012_A1");
  });
  world.xt("HolidayExtension.20121012_A2", async (ctx) => {
    const o = await deps.load(ctx);
    const amo = (actsOf(o).amo ??= { state: 0 });
    if (amo.state === 255 || countOf(o, AMO_COIN) <= 0) return ctx.reply({ res: false, joke: -1, bn: [] }, "20121012_A2");
    const msgs = addItem(o, AMO_COIN, -1);
    let joke = -1;
    let bn: { type: number; num: number }[] = [];
    const missing = [0, 1, 2, 3, 4, 5, 6, 7].filter((i) => !(amo.state & (1 << i)));
    if (rng() < 0.5 && missing.length) {
      joke = missing[Math.floor(rng() * missing.length)];
      amo.state |= 1 << joke;
      if (amo.state === 255) msgs.push(...(await deps.givePet(o, REWARD_PET.amo, 1)));
    } else {
      bn = [AMO_BONUS[Math.floor(rng() * AMO_BONUS.length)]];
      msgs.push(...(await payBonus(deps, o, bn)));
    }
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: true, joke, bn }, "20121012_A2");
  });

  // ------------------------------------------------ 钓星星的波波嘟: gofish-1, gofish-2, gofish-3
  world.xt("PeriodicActiveExtension.gofish-1", async (ctx) => {
    const o = await deps.load(ctx);
    const a = actsOf(o);
    if (a.fish?.day !== deps.today()) a.fish = { day: deps.today(), n: 0 };
    if (a.fish.n >= FISH_PER_DAY) return ctx.reply({ id: FISH_CATCH.length - 1, bn: null }, "gofish-1");
    a.fish.n++;
    const total = FISH_CATCH.reduce((s, c) => s + c[3], 0);
    let r = rng() * total;
    let id = FISH_CATCH.length - 1;
    for (let i = 0; i < FISH_CATCH.length; i++) {
      if ((r -= FISH_CATCH[i][3]) < 0) {
        id = i;
        break;
      }
    }
    const [type, item, num] = FISH_CATCH[id];
    const msgs: Msg[] = [];
    let bn: { type: number; id: number; num: number }[] | null = null;
    if (type === 2) {
      const got = addItem(o, item, num);
      if (got.length) {
        msgs.push(...got);
        bn = [{ type, id: item, num }];
      }
    } else if (type === 100 || type === 101) {
      msgs.push(...(await payBonus(deps, o, [{ type, num }])));
      bn = [{ type, id: item, num }];
    }
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ id, bn }, "gofish-1");
  });
  world.xt("PeriodicActiveExtension.gofish-2", async (ctx) => {
    const o = await deps.load(ctx);
    const a = actsOf(o);
    if (countOf(o, SMILE_STAR) < 20 || a.bobodu?.day === deps.today()) return ctx.reply({ res: false }, "gofish-2");
    const msgs = addItem(o, SMILE_STAR, -20);
    a.bobodu = { day: deps.today() };
    msgs.push(...(await deps.givePet(o, REWARD_PET.bobodu, 1)));
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: true }, "gofish-2");
  });
  world.xt("PeriodicActiveExtension.gofish-3", async (ctx) => {
    const o = await deps.load(ctx);
    const num = Math.max(0, Math.min(99, Number(ctx.params.num) | 0));
    if (!num || (o.xingbi ?? 0) < num * 2) return ctx.reply({ res: 0 }, "gofish-3");
    o.xingbi = (o.xingbi ?? 0) - num * 2;
    const msgs = addItem(o, SMILE_STAR, num);
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    send(ctx, msgs);
    ctx.reply({ res: 1 }, "gofish-3");
  });

  // ------------------------------------------------ 独角兽: 54e_1, 57_8, 91_31, 91_34–36
  world.xt("PetExtension2.54e_1", async (ctx) => {
    const o = await deps.load(ctx);
    const pet = petById(o, ctx.params.pid);
    const t = Number(ctx.params.t) | 0;
    const need = t === 1 ? SAGE_TREASURES : t === 2 ? Object.values(ARMOR_PARTS) : [];
    if (!pet || pet.race !== REWARD_PET.unicorn || !need.length || need.some((id) => countOf(o, id) <= 0)) return ctx.reply({ res: 1 }, "54e_1");
    const msgs: Msg[] = [];
    for (const id of need) msgs.push(...addItem(o, id, -1));
    evolve(world, ctx, o, pet, t === 1 ? 655 : 656);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 0, pid: pet.id, raceId: pet.race }, "54e_1");
  });
  // The other exchanges of 57_8 (installed before: the 魂石's 亚比蛋, 召唤狼王 / 夜王) answer their own ids.
  const before = world.handlers?.get("SynthesizeExtension.57_8");
  world.xt("SynthesizeExtension.57_8", async (ctx, cmd) => {
    const part = ARMOR_PARTS[Number(ctx.params.id) | 0];
    if (!part && before) return before(ctx, cmd);
    const o = await deps.load(ctx);
    if (!part || countOf(o, ARMOR_FRAG) < 5 || countOf(o, part) > 0) return ctx.reply({ res: 0 }, "57_8");
    const msgs = [...addItem(o, ARMOR_FRAG, -5), ...addItem(o, part, 1)];
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: 1 }, "57_8");
  });
  world.xt("PeriodicActiveExtension.91_31", async (ctx) => {
    const o = await deps.load(ctx);
    const item = SAGE_TREASURES[(Number(ctx.params.id) | 0) - 1];
    // After the fight with 先哲's soul (UnicornService.onFightEnd: 10655), won just now.
    if (!item || countOf(o, item) > 0 || !takeWin(ctx.session, (w) => w.id === SAGE_SOUL || w.id === SAGE_SOUL % 10000)) return ctx.reply({ res: false }, "91_31");
    const msgs = addItem(o, item, 1);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: true }, "91_31");
  });
  world.xt("PeriodicActiveExtension.91_34", async (ctx) => {
    const x = actsOf(await deps.load(ctx)).xianlin;
    ctx.reply({ c: x?.c ?? 0, td: x?.day === deps.today() }, "91_34");
  });
  world.xt("PeriodicActiveExtension.91_35", async (ctx) => {
    const o = await deps.load(ctx);
    const x = (actsOf(o).xianlin ??= { c: 0, day: "" });
    const follow = (o.pets ?? []).find((p) => p.id === o.followPet);
    if (x.day === deps.today() || x.c >= 3 || follow?.race !== REWARD_PET.unicorn) return ctx.reply({ res: false, c: x.c }, "91_35");
    x.c++;
    x.day = deps.today();
    await deps.save(o);
    ctx.reply({ res: true, c: x.c }, "91_35");
  });
  world.xt("PeriodicActiveExtension.91_36", async (ctx) => {
    const o = await deps.load(ctx);
    const x = (actsOf(o).xianlin ??= { c: 0, day: "" });
    const pet = petById(o, ctx.params.id);
    if (!pet || pet.race !== REWARD_PET.unicorn || x.c < 3) return ctx.reply({ res: false }, "91_36");
    x.c = 0;
    evolve(world, ctx, o, pet, 654);
    await deps.save(o);
    ctx.reply({ res: true }, "91_36");
  });

  // ------------------------------------------------ 飞天独角兽: 91_32, 91_33, 91_37–40
  const sky = (o: ActsOwner) => (actsOf(o).sky ??= { love: 0, nl: [] });
  world.xt("PeriodicActiveExtension.91_33", async (ctx) => {
    const s = sky(await deps.load(ctx));
    ctx.reply({ es: !!s.es, ad: !!s.ad || !!s.hatched }, "91_33");
  });
  world.xt("PeriodicActiveExtension.91_32", async (ctx) => {
    const o = await deps.load(ctx);
    const s = sky(o);
    if (s.es) return ctx.reply({ res: false }, "91_32");
    s.es = true;
    const msgs = await deps.givePet(o, REWARD_PET.unicorn, 1);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: true }, "91_32");
  });
  world.xt("PeriodicActiveExtension.91_37", async (ctx) => {
    const o = await deps.load(ctx);
    const s = sky(o);
    if (s.ad && !s.hatched) return ctx.reply({ res: 2 }, "91_37");
    const raised = new Set(allPets(o).map((p) => p.race).filter((r) => r === 654 || r === 655 || r === 656));
    if (s.hatched || raised.size < 2) return ctx.reply({ res: 0 }, "91_37");
    s.ad = true;
    await deps.save(o);
    ctx.reply({ res: 1 }, "91_37");
  });
  world.xt("PeriodicActiveExtension.91_38", async (ctx) => {
    const owner = String(ctx.params.n ?? "") || ctx.player.name;
    const o = owner === ctx.player.name ? await deps.load(ctx) : await deps.find(owner);
    const s = o?.planetActs?.sky;
    ctx.reply({ sum: s?.love ?? 0, nl: (s?.nl ?? []).join(",") }, "91_38");
  });
  world.xt("PeriodicActiveExtension.91_39", async (ctx) => {
    const me = await deps.load(ctx);
    const ownerName = String(ctx.params.n ?? "") || me.name;
    const o = ownerName === me.name ? me : await deps.find(ownerName);
    if (!o) return ctx.reply({ res: 0 }, "91_39");
    const s = sky(o);
    const mine = sky(me);
    const today = deps.today();
    if (mine.day !== today) {
      mine.day = today;
      mine.plays = 0;
    }
    if ((mine.plays ?? 0) >= SKY_PLAYS_PER_DAY) return ctx.reply({ res: 3 }, "91_39");
    // Each player once a day with someone else's egg; the owner up to three times (RECONSTRUCTED).
    if (s.played?.day !== today) s.played = { day: today, names: [] };
    if (o !== me && s.played.names.includes(me.name)) return ctx.reply({ res: 2 }, "91_39");
    mine.plays = (mine.plays ?? 0) + 1;
    // The egg's side: its owner's record. Someone else's is changed on a copy read again just
    // before it is saved, with nothing awaited between (a copy read earlier, kept over the save
    // of one's own record, would put back what its owner had changed meanwhile on a server
    // with several players).
    const bump = (egg: ReturnType<typeof sky>): boolean => {
      if (egg.played?.day !== today) egg.played = { day: today, names: [] };
      if (!egg.played.names.includes(me.name)) egg.played.names.push(me.name);
      const counted = !!egg.ad && !egg.hatched && egg.love < SKY_LOVE;
      if (counted) egg.love++;
      const tag = `${me.name}#${me.name}`;
      if (!egg.nl.includes(tag)) egg.nl = [...egg.nl, tag].slice(-10);
      return counted;
    };
    me.score = (me.score ?? 0) + 20;
    let counted: boolean;
    if (o === me) {
      counted = bump(s);
      await deps.save(me);
    } else {
      await deps.save(me);
      const fresh = await deps.find(ownerName);
      counted = fresh ? bump(sky(fresh)) : false;
      if (fresh) await deps.save(fresh);
    }
    ctx.reply({ score: me.score }, "onScoreUpdated");
    ctx.reply({ res: counted ? 1 : 4 }, "91_39");
  });
  world.xt("PeriodicActiveExtension.91_40", async (ctx) => {
    const o = await deps.load(ctx);
    const s = sky(o);
    if (!s.ad || s.hatched || s.love < SKY_LOVE) return ctx.reply({ res: false }, "91_40");
    s.hatched = true;
    s.ad = false;
    const msgs = await deps.givePet(o, 653, 1);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ res: true }, "91_40");
  });

  // ------------------------------------------------ 贝琪的滑翔翼油箱: beiqi-1, beiqi-2, beiqi-3
  const beiqi = (o: ActsOwner) => (actsOf(o).beiqi ??= { oil: 0, next: 0 });
  world.xt("PeriodicActiveExtension.beiqi-1", async (ctx) => {
    ctx.reply({ eg: !!actsOf(await deps.load(ctx)).beiqi?.got }, "beiqi-1");
  });
  world.xt("PeriodicActiveExtension.beiqi-2", async (ctx) => {
    const b = actsOf(await deps.load(ctx)).beiqi;
    ctx.reply({ oil: b?.oil ?? 0, lt: b ? Math.ceil(Math.max(0, b.next - deps.now()) / 1000) : 0 }, "beiqi-2");
  });
  world.xt("PeriodicActiveExtension.beiqi-3", async (ctx) => {
    const o = await deps.load(ctx);
    const b = beiqi(o);
    if (b.got || deps.now() < b.next) return ctx.reply({ ge: false }, "beiqi-3");
    b.oil++;
    b.next = deps.now() + BEIQI_WAIT_MS;
    const ge = b.oil >= BEIQI_FILLS;
    const msgs = ge ? await deps.givePet(o, REWARD_PET.beiqi, 1) : [];
    if (ge) b.got = true;
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ ge }, "beiqi-3");
  });

  // ------------------------------------------------ 我爱冰凌花: beanOwner1, beanOwner2
  world.xt("PeriodicActiveExtension.beanOwner1", async (ctx) => {
    ctx.reply({ c: actsOf(await deps.load(ctx)).bean?.c ?? 0 }, "beanOwner1");
  });
  world.xt("PeriodicActiveExtension.beanOwner2", async (ctx) => {
    const o = await deps.load(ctx);
    // The panel asks only with five 花瓣; without, nothing opens (s -1: the panel shows no prize).
    if (countOf(o, PETAL) < PETALS_PER_FLOWER) return ctx.reply({ s: -1, e: false }, "beanOwner2");
    const bean = (actsOf(o).bean ??= { c: 0 });
    const msgs = addItem(o, PETAL, -PETALS_PER_FLOWER);
    const s = Math.floor(rng() * FLOWER_BONUS.length);
    msgs.push(...(await payBonus(deps, o, [FLOWER_BONUS[s]])));
    bean.c++;
    const e = bean.c >= FLOWERS;
    if (e) {
      bean.c = 0;
      bean.eggs = (bean.eggs ?? 0) + 1;
      msgs.push(...(await deps.givePet(o, REWARD_PET.bean, 1)));
    }
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ s, e }, "beanOwner2");
  });

  // ------------------------------------------------ 小独角兽: its minute in 皇宫外城 and 独角兽密林
  addRobotCatch(world, REWARD_PET.unicorn, (ctx) => {
    if (!UNICORN_ROOMS.includes(sceneOfRoom(ctx.player.room))) return undefined;
    if (!unicornShown(deps.now())) return undefined;
    return { level: UNICORN_LEVEL[0] + Math.floor(rng() * (UNICORN_LEVEL[1] - UNICORN_LEVEL[0] + 1)) };
  });
}
