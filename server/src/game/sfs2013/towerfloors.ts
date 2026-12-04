// 时空隧道's floors as players' videos of 2012–13 show them (4399's and others' 时空隧道11至15层, 16层, 21层,
// 25层, 26–29层, 第30站, 31–40层 by 小猪, and 41–45层 with the battle screen of January 2013, "最终之战_时空隧道
// 45层"): each floor's battles (the 亚比 icons on its floor), a battle a group of 亚比 that come out one after
// another, at the floor's level (the battle's level badge, which the 经验 won confirms: floor(208 × level / 7)).
//
// Seen: floors 11–16, 21, 25–45; the BOSS厅 (★, with its chest) every fifth floor; the last floor 45 (its
// chest's title 时空终结者). A few 亚比 the videos do not show clearly are left out (31's first battle, 34's
// second's other, 42's first's archer, 44's 赤?巨蝎, 45's second's last two). The win's 晶币 (56_7) as the
// videos show them: on floors 11–15 half the battle's level less 12 (11: 22 and 20 at Lv68 and Lv64 … 15: 38 at
// Lv100), on 25–40 about 4 a floor (25: 78 and 76, 31: 102, 34: 114, 40: 136). The chests opened alone:
// 15: 2 中级亚比球, 3807 经验 (to the 经验分配器), 836 晶币; 25: 2 高级亚比球, 50 流星碎片, 6138 经验, 1500 晶币;
// 35: 70 流星碎片 (the rest not shown); 40: 4 高级亚比球, 80 流星碎片, 时空断点LV40, 8807 经验, 3354 晶币;
// 45: 2 能源结晶, 4 高级亚比球, 90 流星碎片 (with the title 时空终结者 and another reward of 150, not given).
//
// RECONSTRUCTED: the floors not seen (1–10, 17–20, 22–24): their levels (6 × floor − 1 up to 10; 100 for 17–20;
// 2 × floor + 60 for 22–24, as 21 and 25–30), two to four battles of random 亚比 of the tunnel's pictures, one
// 亚比 each up to floor 16 and one or two after (one battle in a BOSS厅); the 晶币 of floors 1–10 (twice the
// floor at least) and 16–24 (as 25–40); 35's chest beyond its 流星碎片 (between 25's and 40's); the chests of 5
// (a 中级亚比球) and of 10, 20 and 30 (星耀碎片, 月耀碎片, 时空断点LV30: "时空隧道的奖励").

/** The last floor (45: "最终之战", its chest's title 时空终结者). */
export const TOWER_LAST = 45;

/** floor -> its battles: [level, the 亚比 of the battle in their order]. */
export const TOWER_SEEN: Record<number, [number, number[]][]> = {
  11: [[68, [69]], [64, [45]]],
  12: [[72, [9]], [76, [12]]],
  13: [[80, [33]], [84, [72]]],
  14: [[92, [18]], [88, [36]], [95, [69]]],
  15: [[100, [84]]],
  16: [[100, [322]], [100, [6]]],
  21: [[102, [54]], [102, [39, 129]]],
  25: [[110, [66, 123]], [110, [301, 304]]],
  26: [[112, [21, 36]], [112, [87, 90]]],
  27: [[114, [69]], [114, [90]]],
  28: [[116, [54]], [116, [93, 99]]],
  29: [[118, [99, 96]]],
  30: [[120, [96, 105]], [120, [328, 329]]],
  31: [[140, [135, 129, 141]]],
  32: [[141, [222, 223]], [141, [144, 147, 159]]],
  33: [[142, [171, 129, 168]], [142, [224, 225]]],
  34: [[143, [102, 108]], [143, [141]]],
  35: [[144, [219]], [144, [180, 195]]],
  36: [[145, [545, 243]], [145, [147, 135, 165]]],
  37: [[146, [340, 240]], [146, [87, 90, 93]]],
  38: [[147, [249, 227]], [147, [90, 93, 96]]],
  39: [[148, [36, 278]], [148, [93, 96, 99]]],
  40: [[149, [238]], [149, [96, 99, 105]]],
  41: [[100, [223, 225]], [100, [545, 227, 243]]],
  42: [[100, [414, 548]], [100, [655, 654, 653]]],
  43: [[100, [208, 180, 207]], [100, [366, 383, 370]]],
  44: [[100, [296, 293, 299]], [100, [662]]],
  45: [[100, [105]], [100, [220, 221]]],
};

/** A BOSS厅 (★, its chest): every fifth floor. */
export const isBossFloor = (f: number): boolean => f % 5 === 0;

/** The level of a floor's 亚比 where no video shows it. */
export function towerLevelOf(f: number): number {
  if (f <= 10) return 6 * f - 1;
  if (f <= 20) return 100;
  if (f <= 30) return 2 * f + 60;
  if (f <= 40) return f + 109;
  return 100;
}

/** The 晶币 of a battle won (56_7). */
export function towerCoins(f: number, level: number): number {
  if (f <= 10) return Math.max(2 * f, Math.round((level - 24) / 2));
  if (f <= 16) return Math.round((level - 24) / 2);
  return 4 * f - 22;
}

/** A floor's chest opened alone: [MaterialTypes (2 item, 100 晶币, 101 经验), id, num]; `had` an item already had. */
export function towerChest(f: number, had: (id: number) => boolean): [number, number, number][] {
  const BALL = 67, BIG_BALL = 68, SHARD = 162, CRYSTAL = 482, STAR = 112, MOON = 111, BREAK30 = 218, BREAK40 = 219;
  switch (f) {
    case 5: return [[2, BALL, 1]];
    case 10: return [[2, STAR, 1]];
    case 15: return [[2, BALL, 2], [101, 0, 3807], [100, 0, 836]];
    case 20: return [[2, MOON, 1]];
    case 25: return [[2, BIG_BALL, 2], [2, SHARD, 50], [101, 0, 6138], [100, 0, 1500]];
    case 30: return had(BREAK30) ? [] : [[2, BREAK30, 1]];
    case 35: return [[2, BIG_BALL, 3], [2, SHARD, 70], [101, 0, 7917], [100, 0, 2736]];
    case 40: return [[2, BIG_BALL, 4], [2, SHARD, 80], ...(had(BREAK40) ? [] : [[2, BREAK40, 1] as [number, number, number]]), [101, 0, 8807], [100, 0, 3354]];
    case 45: return [[2, CRYSTAL, 2], [2, BIG_BALL, 4], [2, SHARD, 90]];
  }
  return [];
}
