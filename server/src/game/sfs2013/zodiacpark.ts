// 生肖乐园 (2012–13: the 星座亚比场景 room constellationpark, scene/constellation) for the 2013 server. Its twelve
// 生肖亚比 stand in the room; one who owns the whole 生肖 suit of a 亚比 clicks it, and fights it to catch it
// (fightWithTaskPet(race, -1, true, true): PetExtension 54_2 {raceId}): "穿上整套生肖亚比服装，通过服装店的生肖亚比就
// 可以穿越到生肖乐园，捕捉绝版的生肖亚比哦！" (周刊 99). Without the suit the room offers to buy it (星币: the
// 商城's buy, MaterialExtension).
//   嘉嘉龙 956 (嘉嘉龙王套装 239), 小羽蛇 985 (羽蛇神 252), 皮皮马 1127 (马王子 270), 欧小羊 1171 (火焰欧羊 280),
//   趴趴猴 1216 (骑士猴 287), 圆圆鸡 1251 (羽刃战士 300), 可达犬 1301 (音速战士 309), 猪小芽 1357 (飞天元帅 321),
//   小鼠侠 1458 (飞鼠侠 339), 牛仔宝宝 1487 (帅气牛仔 347), 胖胖虎 1549 (泰格 352), 乖乖兔 1578 (兔兔精灵 360)
// The suits 339–360 (March – June 2013) are in no table of January or February 2013: their rows are the later
// table's (ZODIAC_CLOTHES_ROWS here, control's LaterClothes there), their 星币 prices RECONSTRUCTED (泰格's and
// 兔兔精灵's the later rows' tenth number, the others the era 生肖 suits' by kind).
//
// The 2012 server is lost. RECONSTRUCTED: the 亚比's level (10).

import { addRobotCatch } from "./battle.ts";
import type { World } from "./server.ts";

/** Each 生肖亚比: its suit's pieces (the 2013 and later ClothesData suits). */
export const ZODIAC_PETS: Record<number, { suit: number; pieces: number[] }> = {
  956: { suit: 239, pieces: [1500, 1501, 1502, 1503] },
  985: { suit: 252, pieces: [1577, 1578, 1579, 1580, 1581, 1582] },
  1127: { suit: 270, pieces: [1691, 1692, 1693, 1694, 1695] },
  1171: { suit: 280, pieces: [1752, 1753, 1754, 1755, 1756, 1757] },
  1216: { suit: 287, pieces: [1802, 1803, 1804, 1805, 1806, 1807] },
  1251: { suit: 300, pieces: [1877, 1878, 1879, 1880, 1881, 1882] },
  1301: { suit: 309, pieces: [1935, 1936, 1937, 1938] },
  1357: { suit: 321, pieces: [2006, 2007, 2008, 2009] },
  1458: { suit: 339, pieces: [2148, 2149, 2150, 2151, 2152] },
  1487: { suit: 347, pieces: [2211, 2212, 2213, 2214, 2215, 2216, 2217] },
  1549: { suit: 352, pieces: [2360, 2361, 2362, 2363, 2364, 2365] },
  1578: { suit: 360, pieces: [2391, 2392, 2393, 2394, 2395, 2396, 2397] },
};
export const ZODIAC_PET_LEVEL = 10;

/** The clothes of the suits 339–360 (materials "0": 晶币 price, sell, 星币 price, most, -, name). */
export const ZODIAC_CLOTHES_ROWS: Record<string, [number, number, number, number, number, string]> = {
  "2148": [0, 0, 13, 1, 0, "侠义之发"],
  "2149": [0, 0, 5, 1, 0, "侠义脸妆"],
  "2150": [0, 0, 29, 1, 0, "飞侠侠士装"],
  "2151": [0, 0, 5, 1, 0, "侠义之裤"],
  "2152": [0, 0, 13, 1, 0, "侠士木屐"],
  "2211": [0, 0, 14, 1, 0, "黄金斗牛帽"],
  "2212": [0, 0, 13, 1, 0, "牛仔短发"],
  "2213": [0, 0, 29, 1, 0, "斗牛皮甲"],
  "2214": [0, 0, 5, 1, 0, "斗牛裤"],
  "2215": [0, 0, 13, 1, 0, "黄金斗牛靴"],
  "2216": [0, 0, 29, 1, 0, "黄金左轮枪"],
  "2217": [0, 0, 29, 1, 0, "幽灵小牛仔"],
  "2360": [0, 0, 13, 1, 0, "泰格炫发"],
  "2361": [0, 0, 5, 1, 0, "虎虎生威"],
  "2362": [0, 0, 27, 1, 0, "虎啸战甲"],
  "2363": [0, 0, 5, 1, 0, "虎纹裤"],
  "2364": [0, 0, 13, 1, 0, "虎啸战靴"],
  "2365": [0, 0, 27, 1, 0, "虎啸火刃"],
  "2391": [0, 0, 19, 1, 0, "兔兔精灵耳"],
  "2392": [0, 0, 5, 1, 0, "忽闪忽闪"],
  "2393": [0, 0, 15, 1, 0, "兔兔精灵发"],
  "2394": [0, 0, 29, 1, 0, "兔兔精灵裙"],
  "2395": [0, 0, 13, 1, 0, "兔兔精灵鞋"],
  "2396": [0, 0, 23, 1, 0, "兔兔精灵法杖"],
  "2397": [0, 0, 75, 1, 0, "兔兔精灵翼"]
,
};

export interface ZodiacParkOwner {
  items?: Record<string, Record<string, number>>;
}

export function ownsSuit(o: ZodiacParkOwner, race: number): boolean {
  const z = ZODIAC_PETS[race];
  const clothes = o.items?.["0"] ?? {};
  return !!z && z.pieces.every((id) => (clothes[String(id)] ?? 0) > 0);
}

export function installZodiacPark(world: World): void {
  for (const race of Object.keys(ZODIAC_PETS).map(Number)) {
    addRobotCatch(world, race, (_ctx, o) => (ownsSuit(o as ZodiacParkOwner, race) ? { level: ZODIAC_PET_LEVEL } : undefined));
  }
}
