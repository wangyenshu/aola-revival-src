// 奥拉星 2013 game server on top of the generic 2013 room protocol.
// Grows command by command as rebuilt and original modules ask for them;
// every unhandled extension call is logged with its parameters.

import { takeWin } from "./wins.ts";
import { keepMoney, MONEY_MAX } from "./money.ts";
import type { Emulator } from "../../core/emulator.ts";
import { installPets, maxHpOf, followVar, newPet, nameOf, speciesOf, detailOf, NO_FOLLOW, type PetRecord, type PetTables, type SpeciesTable } from "./pets.ts";
import { installBattles, gainExp, MEMBER_ARENA_PASS, type WildEntry } from "./battle.ts";
import { installPetDic } from "./petdic.ts";
import { giveAllPetClothes, installPetDress } from "./petdress.ts";
import { installPetItems, type Boosts } from "./petitems.ts";
import {
  checkPass,
  hashPass,
  liveTokens,
  nameFold,
  nameProblem,
  newToken,
  normName,
  passwordProblem,
  tokenHash,
  tokenMatches,
  LOCKED,
  PassGuard,
  SignupGuard,
  TOKENS_MAX,
  WRONG,
  type AccountOptions,
  type PassRec,
  type TokenRec,
} from "./accounts.ts";
import { KeyedLocks } from "../../core/locks.ts";
import { ANCHORED_BEFORE } from "../../core/clock.ts";
import { adoptRecord, fileProblem, jsonBytes, playerFile, rolesOf, SAVE_RECORD_MAX, type SaveFile } from "./saves.ts";
import { installSocial } from "./social.ts";
import { installTasks, isDoing, isQuestItem, questReward, registerTaskTables, robotVar, settleTasks, type QuestReward, type RobotRecord, type TaskTables, type UserTaskRec } from "./tasks.ts";
import { EMPTY_PMDATA, type PmData } from "./pmdata.ts";
import { installPetCards } from "./petcards.ts";
import { installHouse, houseOf, usedUp, type HouseRecord, type Visits } from "./house.ts";
import { installShoot, type CardRow } from "./shoot.ts";
import { PLANTS, buySapling, installPlants, potTrees, type PlantRec } from "./plants.ts";
import { installEggs, type HatchRec } from "./eggs.ts";
import { installZoo, type ZooRec } from "./zoo.ts";
import { installParkour, type ParkourRankRow, type ParkourRec } from "./parkour.ts";
import { installMiniGames, type LimitBombRec, type LimitBombRow } from "./minigames.ts";
import { installPlanetActs } from "./planetacts.ts";
import { installStarshine, STARSHINE_ITEM_ROWS, type StarshineRec } from "./starshine.ts";
import { installXingNuo, XINGNUO_ITEM_ROWS, type XingNuoRec } from "./xingnuo.ts";
import { installLaterQuests } from "./laterquests.ts";
import { installZodiac, type ZodiacRec } from "./zodiac.ts";
import { installYaxi, YAXI_ITEM_ROWS, type BeethovenRec, type MermaidRec, type OdeRec, type TaibaiRec } from "./yaxi.ts";
import { installMajiCorsair, MAJI_ITEM_ROWS, type MajiRec } from "./majicorsair.ts";
import { installNewHeroKing, NEWHERO_ITEM_ROWS, type NewHeroRec } from "./newheroking.ts";
import { installTaolesi, TAOLESI_ITEM_ROWS, type TaolesiRec } from "./taolesi.ts";
import { installChildsDay, type ChildsDayRec } from "./childsday.ts";
import { installMagicCube, type CubeRec } from "./magiccube.ts";
import { installPowerFight, type PowerRec } from "./powerfight.ts";
import { installUnions, type UnionsRec } from "./unions.ts";
import { installLightGym, type LightRec } from "./lightgym.ts";
import { installMSeven, type M7Rec } from "./mseven.ts";
import { BLACKWING_ITEM_ROWS, installBlackWing, type BlackWingRec } from "./blackwing.ts";
import { installWeeklyGames } from "./weeklygames.ts";
import { CASE_KILL_ITEM_ROWS, installCaseKill, type CaseKillRec } from "./casekill.ts";
import { installXieLing, type XieLingRec } from "./xieling.ts";
import { installMeiZi, type MeiZiRec } from "./meizi.ts";
import { GODICE_ITEM_ROWS, installGodice, type GodiceRec } from "./godice.ts";
import { MACROSS_ITEM_ROWS, installMacross, type MacrossRec } from "./macross.ts";
import { HOLYAREA_ITEM_ROWS, installHolyarea, type HolyareaRec } from "./holyarea.ts";
import { APOC_ITEM_ROWS, installApocStars, type ApocStarRec } from "./apocstars.ts";
import { installSihuang, type SihuangRec } from "./sihuang.ts";
import { DSM_ITEM_ROWS, installDragonMaze, type DragonMazeRec } from "./dragonmaze.ts";
import { installReliveMoon, type ReliveMoonRec } from "./relivemoon.ts";
import { DEEPSEA_ITEM_ROWS, installDeepSea, type DeepSeaRec, type NumberMazeRow } from "./deepsea.ts";
import { installHrae, type HraeRec } from "./hrae.ts";
import { installShengYuJianDi, type ShengYuJianDiRec } from "./shengyujiandi.ts";
import { HOLYMELEE_ITEM_ROWS, installHolyMelee, type HolyMeleeRec, type HolyMeleeRow } from "./holymelee.ts";
import { HONGMING_ITEM_ROWS, hongMingGame, installHongMing, type HongMingRec } from "./hongming.ts";
import { TWINMECHA_ITEM_ROWS, installTwinMecha, type TwinMechaRec } from "./twinmecha.ts";
import { installDoubleLive, type TwinRec } from "./doublelive.ts";
import { installAotianSuper, type SatRec } from "./aotiansuper.ts";
import { installBlackDragon } from "./blackdragon.ts";
import { installFourBeasts, FOUR, BEASTS } from "./fourbeasts.ts";
import { installSnowVillage } from "./snowvillage.ts";
import { installYile, type YileRec } from "./yile.ts";
import { installLingShou, LSG_ITEM_ROWS, type LsgRec } from "./lingshou.ts";
import { installHeroTower, type HeroTowerRec, type HeroTowerRow } from "./herotower.ts";
import { installKingTower, type KingTowerRow } from "./kingtower.ts";
import { installPotentialField, type PotentialFieldRow } from "./potentialfield.ts";
import { installVirtualFight, type VirtualFightRow } from "./virtualfight.ts";
import { installWayOfWarrior } from "./wayofwarrior.ts";
import { installYayale } from "./yayale.ts";
import { installPlaneChess } from "./planechess.ts";
import { ALLIANCE_ITEM_ROWS, installAlliance, type AllianceRec, type AllianceRow } from "./alliance.ts";
import { installTrainer, type TrainerRec } from "./trainer.ts";
import { ALCHEMIST_ITEM_ROWS, installAlchemist, type AlchemistRec } from "./alchemist.ts";
import { COMBAT_ITEM_ROWS, installCombat, type CombatRec } from "./combat.ts";
import { installBattleTower, type BattleTowerRec } from "./battletower.ts";
import { installFightXSpace, type XSpaceRec, type XSpaceRow } from "./fightxspace.ts";
import { installWeaponTower, type WeaponTowerRec } from "./weapontower.ts";
import { LEAGUE_ITEM_ROWS, installLeagueChallenge, type LeagueRec } from "./leaguechallenge.ts";
import { installYongYe, type YongYeRec } from "./yongye.ts";
import { installLion, type LionRec } from "./lion.ts";
import { installAotian } from "./aotian.ts";
import { installHdwdsl } from "./hdwdsl.ts";
import { PIRATE_ITEM_ROWS, installPirateKing } from "./pirateking.ts";
import { REBORN_ITEM_ROWS, installRebornStar } from "./rebornstar.ts";
import { installJiuJiTianTian } from "./jiujitiantian.ts";
import { installSilverWind } from "./silverwind.ts";
import { installTianYuLingFeng } from "./tianyulingfeng.ts";
import { YANYANG_ITEM_ROWS, installYanYang, type YanYangRec } from "./yanyang.ts";
import { installKapite, type KapiteRec } from "./kapite.ts";
import { DUODUOLUO_ITEM_ROWS, installDuoduoluo, type DuoduoluoRec } from "./duoduoluo.ts";
import { LIGHTDRAGON_ITEM_ROWS, installLightDragon, type LightDragonRec } from "./lightdragon.ts";
import { installDomain, type DomainRec } from "./domain.ts";
import { installAolaFight, type AolaFightRec } from "./aolafight.ts";
import { installMagicClass, type MagicClassRec } from "./magicclass.ts";
import { installAreaFuncs, type AreaRec } from "./areafuncs.ts";
import { installSuperEvo } from "./superevo.ts";
import { installClockStar, zefenScore } from "./clockstar.ts";
import { tally, tallyExp, tallyGame, tallyTold } from "./tally.ts";
import { fuseCollect, fuseState, installYabiStudy, type LabDeps, type LabRec } from "./yabistudy.ts";
import { endModParty, installMods, stashModPets, type ModRec } from "./mods.ts";
import { sceneOfRoom, World, type XtContext } from "./server.ts";
import { installHonour } from "./honour.ts";
import { installGarden, type Board } from "./garden.ts";
import { installThinkTower, type TowerRec } from "./thinktower.ts";
import { installSevenStar, type SevenStarRec } from "./sevenstar.ts";
import { installKingBosses, type KingRec } from "./kingbosses.ts";
import { installFightKing, type WushenRec } from "./fightking.ts";
import { installGodBosses, SOUL_STONE_PRICE, ABYSS, type GodRec } from "./godbosses.ts";
import { installFinalTemple } from "./finaltemple.ts";
import { installExchanges } from "./exchanges.ts";
import { installRedFeather } from "./redfeather.ts";
import { installGreenDragon, type GreenDragonRec } from "./greendragon.ts";
import { installVipDragons } from "./vipdragons.ts";
import { installKingEpic } from "./kingepic.ts";
import { installZodiacPark, ZODIAC_CLOTHES_ROWS } from "./zodiacpark.ts";
import { installRuiShou } from "./ruishou.ts";
import { PIKAZUO_ITEM_ROWS, installPikaZuo, type PikaZuoRec } from "./pikazuo.ts";
import { installConstellation, type ConstellationRec } from "./constellation.ts";
import { SANGUO2_ITEM_ROWS, installSanguo2, type Sanguo2Rec } from "./sanguo2.ts";
import { SANGUO1_ITEM_ROWS, installSanguo1 } from "./sanguo1.ts";
import { installCreateWorld, type CreateWorldRec } from "./createworld.ts";
import { STORM_ITEM_ROWS, installStormDragon, type StormDragonRec } from "./stormdragon.ts";
import { installLongRen, type LongRenRec } from "./longren.ts";
import { installOutOfPrint, type OutOfPrintRec } from "./outofprintpet.ts";
import { installSevenDragon } from "./sevendragon.ts";
import { installSpacetimeDragon, type SpacetimeDragonRec } from "./spacetimedragon.ts";
import { installFateDoll } from "./fatedoll.ts";
import { installQuestFights } from "./questfights.ts";
import { installWnKing, WNK_ITEM_ROWS, type WnkRec } from "./wnking.ts";
import { isGiftBag, openGiftBag, openHeldGiftBags, BINGE_ITEM_ROWS } from "./giftbags.ts";

export interface UserRecord {
  id: number;
  name: string;
  /** Until when one who is no 蓝宝骑士 may ride (坐骑体验: 欢乐越野's last step). */
  rideTrial?: number;
  /** Worn clothes, as the "avatar" user variable carries them ("id;id;…"). */
  avatar?: string;
  createdAt?: string;
  /** 晶币. */
  score?: number;
  /** Owned materials: type -> id -> quantity (type 0 clothes, 1 furniture, 2 items, …). */
  items?: Record<string, Record<string, number>>;
  /** 亚比 carried (at most 6; the first fights first). */
  pets?: PetRecord[];
  nextPetId?: number;
  followPet?: number;
  /** 亚比 that did not fit in the bag. */
  storage?: PetRecord[];
  /** 放生仓库 (pets.ts): 亚比 let go, kept a while. */
  released?: PetRecord[];
  /** 亚比装扮 owned (petdress.ts): piece id -> how many. */
  petClothes?: Record<string, number>;
  /** 展示 (pets.ts revival_show): the 亚比 shown in the 家园. */
  showPet?: number;
  /** Experience of the 捕捉等级. */
  catchExp?: number;
  /** The starting balls and sweets were given. */
  kit?: boolean;
  /** The home: main house id and what stands in each house. */
  house?: HouseRecord;
  /** Gathering today: {day, item id -> times}. */
  gathered?: { day: string; n: Record<string, number> };
  /** Tasks (TaskExtension): task or step id -> state. */
  tasks?: Record<string, UserTaskRec>;
  /** The HELLO, once the newbie quest has given it. */
  robot?: RobotRecord;
  /** 晶币 won in mini games today. */
  gameCoins?: { day: string; n: number };
  /**
   * Fights asked for today with a 亚比 that comes out once a day only so often (70_6): race -> times;
   * "once<type>" -> 1 for the once-a-day fights of 54e_4 (type 0: 水帘洞's 小鱼儿).
   */
  dailyFights?: { day: string; n: Record<string, number> };
  /** 星币 (UserInfo.xingbi) and 晶豆 (a later currency: 极限轰炸 pays it; the toolbox shows it). */
  xingbi?: number;
  jingdou?: number;
  /** 奥币 (bought with money; the 工具箱 gives them): the 星币 machine makes 星币 of them. */
  aobi?: number;
  /** 蓝宝石 (member), set with the toolbox. */
  vip?: boolean;
  /** 亚比 of the 仓库 the HELLO trains (亚比训练, 2-14 / 2-15 / 2-16): lesson and start (ms). */
  training?: { pi: number; c: number; since: number }[];
  /** Wins against each 守护者, by its name (我的荣誉's 胜利数量, honour.ts). */
  bossWins?: Record<string, number>;
  /** 念之塔 (thinktower.ts): seals opened, 念 beaten, the chests' days. */
  tower?: TowerRec;
  /** 黑暗三连星 and 魔将挑战 (sevenstar.ts). */
  sevenstar?: SevenStarRec;
  /** 修罗, 凯撒 and 召唤奇灵王 of 奇灵神树 (kingbosses.ts). */
  kings?: KingRec;
  /** 武神大陆 (fightking.ts). */
  wushen?: WushenRec;
  /** 天空之神, 施瓦辛格, 波塞冬, 魔龙之战 (godbosses.ts). */
  gods?: GodRec;
  /** 狼王 and 夜王 (wnking.ts). */
  wnk?: WnkRec;
  /** 星辉之城's 火星诺, 水星诺 and 数码星诺 (starshine.ts). */
  starshine?: StarshineRec;
  /** 星辉之城's 圣灵星诺, 木星诺, 机械星诺, 电星诺, 冰星诺 and 星诺守护 (xingnuo.ts). */
  xingnuo?: XingNuoRec;
  /** 天启之心's quests: where their 光明 / 黑暗 scale stands (laterquests.ts). */
  apocScale?: number;
  /** 天界十二宫 (zodiac.ts): the 天神 taken, the week's 试炼. */
  zodiac?: ZodiacRec;
  /** 亚希国 (yaxi.ts): 剑圣太白's challenge, 人鱼国亲卫队. */
  yaxi?: { taibai?: TaibaiRec; mermaid?: MermaidRec; beethoven?: BeethovenRec; ode?: OdeRec };
  maji?: MajiRec;
  newhero?: NewHeroRec;
  taolesi?: TaolesiRec;
  childsday?: ChildsDayRec;
  /** 萨鲁奇的心意's 礼物 wheel, drawn (its 倍数). */
  saluqiGift?: number;
  magiccube?: CubeRec;
  power?: PowerRec;
  lightGym?: LightRec;
  mseven?: M7Rec;
  blackwing?: BlackWingRec;
  weeklyGames?: string[];
  caseKill?: CaseKillRec;
  xieling?: XieLingRec;
  meizi?: MeiZiRec;
  godice?: GodiceRec;
  macross?: MacrossRec;
  holyarea?: HolyareaRec;
  /** 天启七星 (July–September 2014): each star's 星阵 (apocstars.ts). */
  apocStars?: Record<string, ApocStarRec>;
  /** 天启四皇 (August–September 2014): its hub, 白皇挑战, 龙皇挑战 (sihuang.ts). */
  sihuang?: SihuangRec;
  /** 龙魂经验迷宫 (August 2014): dragonmaze.ts. */
  dragonMaze?: DragonMazeRec;
  /** 七天奇迹·复活神武月 (August–September 2014): relivemoon.ts. */
  reliveMoon?: ReliveMoonRec;
  deepSea?: DeepSeaRec;
  hrae?: HraeRec;
  shengYuJianDi?: ShengYuJianDiRec;
  holyMelee?: HolyMeleeRec;
  /** 轰鸣道馆 (hongming.ts): 雷霆挑战, 万钧挑战, 莫奈向前冲, 莫奈的强者之路. */
  hongming?: HongMingRec;
  /** 地盘争夺赛 (domain.ts, January 2013): the 宝箱 of the day, a 超级奖励 to be caught. */
  domain?: DomainRec;
  /** 达斯特要塞's rooms (aolafight.ts). */
  aolafight?: AolaFightRec;
  /** 密语魔法教室's 魔法脆脆多 (magicclass.ts, July 2013): the games of the day, the 密语魔法. */
  magicClass?: MagicClassRec;
  /** 双生王国's 双生机甲 (twinmecha.ts): the free tries used today, 炽天's and 擎空's. */
  twinMecha?: TwinMechaRec;
  twinMechaQk?: TwinMechaRec;
  /** 双生进化 (doublelive.ts): 双生觉醒's and 双生合体's progress and tries. */
  fatherSky?: TwinRec;
  nakedChat?: TwinRec;
  /** 奥天超合体 (aotiansuper.ts): the 挑战 reached, the day's tries, 剑盾之力, 同步能量, the 支线. */
  superAotian?: SatRec;
  /** 黑炎龙 (blackdragon.ts): beaten or bought, its egg had. */
  blackDragon?: boolean;
  /** 四大灵兽 (fourbeasts.ts): the 灵兽 whose egg was had (bits). */
  fourBeasts?: number;
  /** 伊乐's 六龙试炼 (yile.ts). */
  yile?: YileRec;
  /** 灵兽宫主——苍穹圣龙 (lingshou.ts). */
  lsg?: LsgRec;
  /** 火之道馆, 木之道馆, 水之道馆: herotower.ts. */
  heroTower?: HeroTowerRec;
  /** 光翼联盟 (alliance.ts) and its 训练师公会 (trainer.ts). */
  alliance?: AllianceRec;
  trainer?: TrainerRec;
  alchemist?: AlchemistRec;
  combat?: CombatRec;
  /** 勇士之塔 and 英雄之塔 (battletower.ts). */
  battleTower?: BattleTowerRec;
  /** 大战星空间 (fightxspace.ts). */
  xspace?: XSpaceRec;
  /** 无双神兵塔 (weapontower.ts). */
  weaponTower?: WeaponTowerRec;
  /** 龙族力量 (greendragon.ts): 敖光's 小龙人, the 龙泉杯's day. */
  greenDragon?: GreenDragonRec;
  /** 神龙使领取 (vipdragons.ts): the gifts taken (bit n: gift n). */
  vipDragons?: number;
  /** 万王史诗 (kingepic.ts): the 圣王 taken, bit n month n (bit 12 the 万王之王). */
  kingEpic?: number;
  /** 千年瑞兽 (ruishou.ts): the trials passed (bits 0–2) and the egg taken (bit 3). */
  ruishou?: number;
  /** 皮卡与小佐 (October 2013): pikazuo.ts. */
  pikazuo?: PikaZuoRec;
  /** 十二星座绝版回归 and 星座之王——厉轰王 (September 2013): constellation.ts. */
  constellation?: ConstellationRec;
  /** 三国群英会—觉醒吧！卧龙诸葛 (October 2013): sanguo2.ts. */
  sanguo2?: Sanguo2Rec;
  /** 三国群英会—人中吕布，马中赤兔 (October 2013): sanguo1.ts, its state's bits. */
  sanguo1?: number;
  /** 创世星灵 (March 2014): createworld.ts. */
  createWorld?: CreateWorldRec;
  stormDragon?: StormDragonRec;
  longRen?: LongRenRec;
  outOfPrint?: OutOfPrintRec;
  /** 神龙重现 (sevendragon.ts): 1 七星神龙 called, 2 its 终极挑战 won. */
  sevenDragon?: number;
  /** 时空巨龙 (June 2014): spacetimedragon.ts. */
  spacetimeDragon?: SpacetimeDragonRec;
  /** 光翼联盟's 联盟挑战回归 (leaguechallenge.ts): 夜兰's and 啸天侠's egg and 技能石, 帝刃的净化. */
  league?: LeagueRec;
  /** 永夜三巨头 (yongye.ts): the 之石 won, the eggs exchanged and bought. */
  yongye?: YongYeRec;
  /** 炼狱战狮 and 炼狱狮王 (lion.ts): the 回忆 and their rest, the egg, the 超进化. */
  lion?: LionRec;
  /** 希望之神—奥天 (aotian.ts): its three challenges passed, bit by bit. */
  aotian?: number;
  /** 炎龙之子——炎·阳！ (yanyang.ts): the three beaten, the 祝福 had. */
  yanyang?: YanYangRec;
  /** 影龙之子——帝卡降临 (kapite.ts): the 考验 passed, the 祝福, 影龙之身's tries today. */
  kapite?: KapiteRec;
  /** 冰龙之子——冰罗皇 (duoduoluo.ts): the challenges passed, the 冰印 used, 冰龙态's tries, the game's rest. */
  duoduoluo?: DuoduoluoRec;
  /** 光龙之子——圣·天伊 (lightdragon.ts): the egg bought, the challenges passed, the partners, 光龙态's tries. */
  lightdragon?: LightDragonRec;
  /** 时空隧道's wins by floor (battle.ts; 莫奈的强者之路's 试炼). */
  towerWins?: Record<string, number>;
  /** What has been done, counted (tally.ts: the 亚比协会's tasks wait for a count to grow). */
  tally?: Record<string, number>;
  /** The 宇宙职业联盟's 协会 (unions.ts): the 亚比协会's rank, 晋升考验 and day's tasks. */
  unions?: UnionsRec;
  /** Messages left today on others' 留言板 (garden.ts). */
  boardDay?: { day: string; n: number };
  /** Friends and asks to be friends (social.ts), by player id. */
  friends?: number[];
  friendAsks?: number[];
  /** Its times are the real clock's (toRealClock: once moved from the anchored clock's). */
  realClock?: boolean;
  /** A shared server's password (accounts.ts), and the tokens of 记住密码 (their hashes). */
  pass?: PassRec;
  tokens?: TokenRec[];
  /** Mini games that open their levels one by one: game name -> the last level finished. */
  gameLevels?: Record<string, number>;
  /** 大战TT兔's 积分 (game/chocolaterabbit) and whether 糖糖 was taken for them. */
  ttRabbit?: { jifen: number; got?: boolean };
  /** 泽分进化 asked by 飞越时间海, till its score comes (clockstar.ts). */
  zefenAsk?: { pid: number; at: number };
  /** 列卡捕鸟's 积分 (game/eatbird): all, those won on day, the day 列卡 was last taken. */
  eatBird?: { jifen: number; day?: string; today?: number; taken?: string };
  /** Wins left of the 经验器, 学习器, 寻宝雷达 and 自动战斗仪 used (petitems.ts). */
  boosts?: Boosts;
  /** The trees of the 家园 (plants.ts). */
  plants?: PlantRec[];
  nextPlantId?: number;
  /** 树苗 bought and not yet planted (plants.ts). */
  saplings?: Record<string, number>;
  /** The eggs in the 亚比孵化器 of the 家园 (eggs.ts). */
  hatch?: HatchRec;
  /** 保卫战 progress per place (zoo.ts). */
  td?: Record<string, string[]>;
  /** The 动物园 (zoo.ts). */
  zoo?: ZooRec;
  /** 酷跑星世界 (parkour.ts). */
  parkour?: ParkourRec;
  /** 极限轰炸 (minigames.ts). */
  limitBomb?: LimitBombRec;
  /** 黑星堡垒: the highest floor reached and whether it was passed (VipTowerExtension). */
  vipTower?: { fl: number; ps: boolean };
  /** 欢乐岛 today: seconds used, seconds bought (增加时长 bought n times), 双倍经验; the 亚比 that followed into the spring. */
  hotSpring?: { day: string; used: number; extra: number; adds: number; double: boolean; pet?: number };
  /** 财富小管家's boxes: 晶豆 put away (sc) on sd (ms) for d days (jd; boxes without it kept 晶币). */
  fortune?: ({ sc: number; sd: number; d: number; jd?: boolean } | null)[];
  /** 欢乐弹珠机: the day its top prize was last given (once a day). */
  pinballTop?: string;
  /** 礼包 (giftbags.ts): the ones bought at least once, and 经验 waiting for the HELLO. */
  giftBags?: number[];
  helloExp?: number;
  /** The story quests' 亚比 (variant * 10000 + species) last beaten (battle.ts): 修炼台's 赤羽武士 (redfeather.ts). */
  taskPetWon?: number;
}

/**
 * The 形象 a new 奥拉 is made in (新建奥拉: 我的形象, after the 2013 game's user/selectavatar,
 * the 我的形象 of 百田's 奥拉星注册账号, 2013), in free outfits the client data marks as not for
 * sale: the 酷蓝 boy (clothes 126–132 of the 2013 materialdata: hair, cape, suit, trousers,
 * boots, eyes) and the 粉雪 girl (92–96, with the pink short skirt of 粉樱, 1599, also free: the
 * later copies of her 钻石短裙套装 have lost its skirt). 2013's third, the 炫金 boy (71–76), is
 * left out: its files are later copies drawn as 酷蓝's. Over the bare head and body
 * (BASE_CLOTHES).
 */
export const LOOKS: string[][] = [
  ["126", "127", "129", "130", "131", "132"],
  ["92", "93", "94", "95", "96", "1599"],
];

/** The clothes of 形象 look (LOOKS; another number: the first). */
export const lookAvatar = (look = 0) => ["6", "7", ...(LOOKS[look] ?? LOOKS[0])].join(";");

/** The outfit of an 奥拉 that has none (made before 我的形象): the 酷蓝 boy. */
export const DEFAULT_AVATAR = "6;7;126;127;129;130;131;132";

/**
 * The bare head and body (clothes 6 _底色头部 and 7 _底色身体, hidden from the
 * wardrobe by their "_" names): always worn, under everything. The big
 * avatar of the 形象卡 draws the legs and arms from 7 (its parts
 * DI_SE__QU_GAN_HE_TUI, DI_SE__SHOU_BI_*); without it the trousers float
 * above the shoes.
 */
export const BASE_CLOTHES = ["6", "7"];

/**
 * 晶币 a new player starts with. Not in any surviving file (the 2013 server
 * is lost); enough for a few pieces from the clothes catalog (most cost
 * 300–700), so the shops can be tried at once.
 */
export const START_SCORE = 2000;

/**
 * Items a player starts with: 3 初级体力糖 (RECONSTRUCTED). The first 亚比球
 * are bought from 米娜 in the newbie quest (step 143).
 */
export const START_ITEMS: Record<string, number> = { "30": 3 };

/** 大战TT兔: its game room, the 积分 糖糖 costs (the game's own text) and 糖糖's race. */
export const TT_RABBIT_GAME = "gameChocolateRabbit";
export const TT_RABBIT_COST = 20;
export const TT_RABBIT_PET = 848;

/**
 * 列卡捕鸟 (game/eatbird, a later copy of the September 2012 game): its start panel's 积分 and 列卡
 * (1201, Lv1) for 30 of them, once a day (its own words). How a game's points became 积分 is lost:
 * RECONSTRUCTED as one 积分 per EAT_BIRD_POINTS points, at most EAT_BIRD_PER_GAME a game and
 * EAT_BIRD_PER_DAY a day (its end panel's “每日积分获得上限”).
 */
export const EAT_BIRD_GAME = "gameEatBird";
export const EAT_BIRD_COST = 30;
export const EAT_BIRD_PET = 1201;
export const EAT_BIRD_POINTS = 50;
export const EAT_BIRD_PER_GAME = 10;
export const EAT_BIRD_PER_DAY = 30;

/** Price table written by tools/gen_materials.py: type -> id -> [price, buyback, rmb, maxQ, vip, name]. */
export type MaterialTable = Record<string, Record<string, [number, number, number, number, number, string]>>;

export interface Sfs2013Options {
  /** Read a JSON file next to the game files (www.9aola.com/<path>); used for revival/materials.json. */
  loadJson?: (path: string) => Promise<unknown>;
  /** Test commands for the automated walk-throughs (PocketMonsterExtension.revival_give). Never on for players. */
  dev?: boolean;
  /** A shared server: names with passwords (accounts.ts). Off for the one-player page. */
  accounts?: AccountOptions;
  /**
   * The 工具箱 (晶币, 亚比 … for nothing) and the 亚比 a mod gives: on (default), as in the page's
   * own game; a shared server's owner may close them (fair play: the others, 亚比对战).
   */
  toolbox?: boolean;
  /**
   * A mod played as a game of its own (the page's AOLA_CONFIG.standalone): a new 奥拉 has the
   * newbie quest done (and its HELLO) instead of starting it, so that it does not lead the player
   * into the game's rooms.
   */
  standalone?: boolean;
  /** At most this many in the game at once (a shared server; none: no limit). */
  maxPlayers?: number;
}

/**
 * Inventory requests the original 2013 material services send while the game
 * starts, with the reply field each one reads (from the decompiled 2012/13
 * services). Lists the revival does not keep yet stay empty; each service
 * then finishes its init and the game carries on.
 */
const EMPTY_INVENTORY: Record<string, Record<string, unknown>> = {
  "MaterialExtension.61-8": { cards: [] }, // PetCard2Service
};

/** 欢乐岛: seconds of 冲浪 a day (HotSpringConfig.DefaultLeftTime) and experience every 3 seconds (RECONSTRUCTED). */
export const HOT_SPRING_SECONDS = 900;
export const HOT_SPRING_EXP = 20;

const userKey = (name: string) => `user/${encodeURIComponent(name)}`;

const locks = new WeakMap<Emulator, KeyedLocks>();
/** After an import ends an 奥拉's game: a moment for its requests still running to finish. */
export const IMPORT_SETTLE_MS = 300;
/** On a shared server, a connection that has not logged in within this is closed. */
export const LOGIN_WAIT_MS = 30_000;
/** What a quest's script hands out at once (14_8, 14_6), at most. */
export const QUEST_ITEM_MAX = 99;
/** Wrong passwords per name, whichever way they are tried (accounts.ts PassGuard). */
const guards = new WeakMap<Emulator, PassGuard>();
const guardOf = (emu: Emulator) => {
  let g = guards.get(emu);
  if (!g) guards.set(emu, (g = new PassGuard()));
  return g;
};
/** 注册 per address (accounts.ts SignupGuard). */
const signups = new WeakMap<Emulator, SignupGuard>();
const signupsOf = (emu: Emulator) => {
  let g = signups.get(emu);
  if (!g) signups.set(emu, (g = new SignupGuard()));
  return g;
};
/** The hash a name the server does not have is checked against (as long as a real one takes). */
let madeUp: Promise<PassRec> | undefined;

/**
 * The password of an 奥拉 of a shared server (or, where tokens, a token of its 记住密码), tried
 * from the client address addr: null if right, else what to say. A name the server does not
 * have (rec undefined) is answered as a wrong password, after as long. Wrong ones count towards
 * the lock of that name from that address (PassGuard), right ones clear it.
 */
async function passProblem(
  emu: Emulator,
  name: string,
  rec: UserRecord | undefined,
  pass: string | undefined,
  addr = "",
  tokens = true,
): Promise<string | null> {
  // No password is never right: answered at once, nothing hashed and nothing counted (a request
  // with none would otherwise cost nothing to send and still fill the lock's table).
  if (!pass) return WRONG;
  const g = guardOf(emu);
  const key = `${name}\u0000${addr}`;
  if (g.locked(key)) return LOCKED;
  let ok = false;
  if (rec?.pass && pass) {
    // The tokens' days are real days (the game clock starts again at its anchor: core/clock.ts).
    const now = Date.now();
    ok = (tokens && (await tokenMatches(pass, liveTokens(rec.tokens, now)))) || (await checkPass(pass, rec.pass));
  } else if (pass) {
    await checkPass(pass, await (madeUp ??= hashPass("", "made-up")));
  }
  if (!ok) {
    g.failed(key);
    return WRONG;
  }
  g.passed(key);
  return null;
}

/**
 * The accounts' work, a name at a time (core/locks.ts): one name's login, 注册, rename, import …
 * one after another (two at once could sign one name up twice, or rename an 奥拉 as it logs
 * in); other names' alongside, so a slow one holds up only its own. A rename takes both names.
 */
function locked<T>(emu: Emulator, names: string[], f: () => Promise<T>): Promise<T> {
  let l = locks.get(emu);
  if (!l) locks.set(emu, (l = new KeyedLocks()));
  return l.run(names, f);
}

/**
 * A record everyone writes (a 排行榜, the wishes of the 气球, a home's 足迹): read, changed and
 * written one change at a time (two at once would lose one).
 */
export function updateShared<T>(emu: Emulator, key: string, f: (v: T | undefined) => T | Promise<T>): Promise<T> {
  return locked(emu, [`@${key}`], async () => {
    const v = await f(await emu.store.get<T>(key));
    await emu.store.set(key, v);
    return v;
  });
}

/** A new 奥拉 (注册, a new local 奥拉) in 形象 look (LOOKS): the next id, the defaults; not saved yet. */
async function newUser(emu: Emulator, name: string, look = 0): Promise<UserRecord> {
  // The ids one at a time, whatever names are being worked on.
  const next = await locked(emu, ["#id"], async () => {
    const n = ((await emu.store.get<number>("meta/nextUserId")) ?? 10000) + 1;
    await emu.store.set("meta/nextUserId", n);
    return n;
  });
  return normalise({ id: next, name, avatar: lookAvatar(Number.isInteger(look) ? look : 0), createdAt: emu.clock.now().toISOString(), ...(emu.clock.real ? { realClock: true } : {}) });
}

/** A rename being written (rename): its id's, till the old record is gone. */
const renamingKey = (id: number) => `meta/renaming/${id}`;

/**
 * A rename stopped between its writes (the process ended): finished if the id's name had moved
 * to the new one (the old record goes), else undone (the new record goes). Nothing else is ever
 * deleted here: a record is taken away only when its own rename's marker says it was one.
 */
async function settleRename(emu: Emulator, id: number): Promise<void> {
  const m = await emu.store.get<{ from: string; to: string }>(renamingKey(id));
  if (!m) return;
  const owner = await emu.store.get<string>(`uid/${id}`);
  if (owner === m.to) await emu.store.delete(userKey(m.from));
  else {
    await emu.store.delete(userKey(m.to));
    await emu.store.set(`uid/${id}`, m.from);
  }
  await emu.store.delete(renamingKey(id));
}

/**
 * An 奥拉's record for the accounts' work (undefined for none), its id made its own first:
 *  - a rename stopped between its writes is finished or undone (settleRename);
 *  - a record whose id another 奥拉 here has (a save copied in for --adopt: every server's ids
 *    start at 10001) takes a new id, the next of the server's, and keeps everything else;
 *  - the server's counter of ids is kept past every id it meets.
 */
async function accountRecord(emu: Emulator, name: string): Promise<UserRecord | undefined> {
  let rec = await userRecord(emu, name);
  if (!rec) return undefined;
  if (await emu.store.get(renamingKey(rec.id))) {
    await settleRename(emu, rec.id);
    rec = await userRecord(emu, name);
    if (!rec) return undefined;
  }
  const owner = await emu.store.get<string>(`uid/${rec.id}`);
  if (owner && owner !== rec.name) {
    const other = await emu.store.get<UserRecord>(userKey(owner));
    if (other && other.id === rec.id && other.name === owner) {
      // Another 奥拉's id: this one (not the id's) takes a new one.
      const id = await locked(emu, ["#id"], async () => {
        const n = Math.max((await emu.store.get<number>("meta/nextUserId")) ?? 10000, rec!.id) + 1;
        await emu.store.set("meta/nextUserId", n);
        return n;
      });
      rec.id = id;
      await emu.store.set(userKey(rec.name), rec);
    }
    await emu.store.set(`uid/${rec.id}`, rec.name);
  }
  // Ids copied in from elsewhere: the next new 奥拉 takes one past them.
  await locked(emu, ["#id"], async () => {
    const n = (await emu.store.get<number>("meta/nextUserId")) ?? 10000;
    if (rec!.id > n) await emu.store.set("meta/nextUserId", rec!.id);
  });
  return rec;
}

/**
 * An account by its name as written, if an 奥拉 has exactly that (one kept before names were
 * normalised: a full-width ＡＢＣ whose plain ABC another 奥拉 has since taken still logs in),
 * else by its name as kept (NFKC).
 */
async function findAccount(emu: Emulator, name: string, raw: string): Promise<UserRecord | undefined> {
  if (raw && raw !== name) {
    const exact = await accountRecord(emu, raw);
    if (exact) return exact;
  }
  return accountRecord(emu, name);
}

/** The names of one account's work, its written form too (its lock: locked). */
const namesOf = (name: string, raw = "") => (raw && raw !== name ? [name, raw] : [name]);
/**
 * The lock of all names alike to the eye (nameFold): 注册 and 改名字 take it, so two names alike
 * asked at once are one after the other, and the second finds the first's.
 */
const foldLock = (name: string) => `≈${nameFold(name)}`;

/**
 * The index of names by their form alike to the eye (nameFold): name/<folded> -> the 奥拉's
 * name. One read says whether a name alike is taken (a list of every save would read them all:
 * on Cloudflare a list brings the values).
 */
const nameIndexKey = (name: string) => `name/${encodeURIComponent(nameFold(name))}`;
const NAME_INDEX_MADE = "meta/nameIndex";
const indexing = new WeakMap<Emulator, Promise<void>>();

/** The index made once for the 奥拉 saved before it (the keys only, a page at a time on Cloudflare). */
function nameIndex(emu: Emulator): Promise<void> {
  let made = indexing.get(emu);
  if (!made) {
    made = (async () => {
      if (await emu.store.get(NAME_INDEX_MADE)) return;
      for (const k of await emu.store.keys("user/")) {
        let n: string;
        try {
          n = decodeURIComponent(k.slice("user/".length));
        } catch {
          continue;
        }
        if (!(await emu.store.get(nameIndexKey(n)))) await emu.store.set(nameIndexKey(n), n);
      }
      await emu.store.set(NAME_INDEX_MADE, 1);
    })();
    indexing.set(emu, made);
    made.catch(() => indexing.delete(emu));
  }
  return made;
}

/** An 奥拉 of this name now owns its form alike to the eye. */
async function indexName(emu: Emulator, name: string): Promise<void> {
  await emu.store.set(nameIndexKey(name), name);
}

/** A name gone (renamed away, deleted): its form is nobody's, if it was this one's. */
async function unindexName(emu: Emulator, name: string): Promise<void> {
  if ((await emu.store.get<string>(nameIndexKey(name))) === name) await emu.store.delete(nameIndexKey(name));
}

/** A name an 奥拉 here has, or one alike to the eye (nameFold), but `except`'s own. */
async function nameTaken(emu: Emulator, name: string, except = ""): Promise<boolean> {
  if (name !== except && (await accountRecord(emu, name))) return true;
  await nameIndex(emu);
  const owner = await emu.store.get<string>(nameIndexKey(name));
  if (!owner || owner === except) return false;
  if (await emu.store.get(userKey(owner))) return true;
  // An index of a name no 奥拉 has now: let go.
  await emu.store.delete(nameIndexKey(name));
  return false;
}

async function userRecord(emu: Emulator, name: string): Promise<UserRecord | undefined> {
  const rec = await emu.store.get<UserRecord>(userKey(name));
  if (rec) {
    normalise(rec);
    if (emu.clock.real && !rec.realClock) toRealClock(rec, emu.clock.now().getTime());
  }
  return rec;
}

/**
 * A record saved while the game clock was the anchored one (2012 times, core/clock.ts), the
 * first time the real clock reads it: the times that would lose something 14 years on are now
 * (a 亚比 let go keeps its days in the 放生仓库, a 财富小管家 box starts its term, a timed quest
 * being done its time). What only gets ready (eggs, plants, the zoo) is left: it is ready.
 * Once a record (realClock), and changed in the live record: the next save keeps it.
 */
export function toRealClock(rec: UserRecord, now: number): void {
  const old = (t: unknown) => typeof t === "number" && t > 0 && t < ANCHORED_BEFORE;
  for (const p of (rec as { released?: { relAt?: number }[] }).released ?? []) if (old(p.relAt)) p.relAt = now;
  for (const box of rec.fortune ?? []) if (box && old(box.sd)) box.sd = now;
  for (const t of Object.values(rec.tasks ?? {})) if (t && t.st === 0 && old(t.ad)) t.ad = now;
  rec.realClock = true;
}

/** Older saves predate money and inventory: give them the defaults. */
function normalise(rec: UserRecord): UserRecord {
  if (!rec.avatar) rec.avatar = DEFAULT_AVATAR;
  const wornNow = rec.avatar.split(";").filter(Boolean);
  for (const id of BASE_CLOTHES) if (!wornNow.includes(id)) wornNow.unshift(id);
  rec.avatar = wornNow.join(";");
  if (rec.score == null) rec.score = START_SCORE;
  if (!rec.items) rec.items = {};
  const clothes = (rec.items["0"] ??= {});
  for (const id of rec.avatar.split(";").filter(Boolean)) clothes[id] ??= 1;
  if (!rec.kit) {
    const items = (rec.items["2"] ??= {});
    for (const [id, q] of Object.entries(START_ITEMS)) items[id] = (items[id] ?? 0) + q;
    rec.kit = true;
  }
  houseOf(rec);
  openHeldGiftBags(rec);
  return rec;
}

/** 财富小管家: the interest of a box taken out at now (ms). */
export function fortuneInterest(a: { sc: number; sd: number; d: number }, now: number): number {
  const day = 24 * 3600 * 1000;
  if (now >= a.sd + a.d * day) return Math.floor((a.sc * a.d) / 35);
  // Not below nothing: a box put in late in a game whose clock then started again at its anchor
  // (core/clock.ts) would be taken out "before" it was put in.
  return Math.max(0, Math.floor(a.sc * Math.floor((now - a.sd) / day) * 0.001));
}
/** The 星币 machine's rates (fortunemanager/starcoin's StarCoinConfig). */
export const AO_TO_COIN = 10;
export const PIECES_TO_COIN = 188;
export const PIECES_TO_COIN_VIP = 94;

/**
 * The gather points of the scenes (GatherService's fruit, ore and soil: each scene's own points
 * and their ItemId, read from the scene SWFs of game/; feier4's three of its activity,
 * Feier4.ACT_GATHER_MATERIAL_IDS): what 14_11 gives in which room.
 */
export const GATHER_POINTS: Record<string, number[]> = {
  aixiscene1: [38, 83],
  aixiscene2: [38, 83],
  aixiscene3: [38],
  aixiscene4: [86],
  aquarium: [200],
  bite1: [122, 123, 124],
  bite2: [122, 123],
  bite4: [122],
  feier1: [40],
  feier2: [40, 92],
  feier3: [40, 92],
  feier4: [93, 5394, 5395, 5396],
  haiwen1: [131, 132],
  haiwen2: [131],
  haiwen3: [132],
  haiwen4: [131],
  haiwen5: [133],
  inventisland1: [211, 212],
  inventisland2: [211],
  inventisland4: [211, 212],
  inventisland5: [213],
  leiming1: [165],
  leiming2: [165, 166],
  leiming3: [165, 166],
  leiming4: [167],
  siwude1: [42, 85],
  siwude2: [42, 85],
  siwude3: [42, 88],
  suolide1: [41],
  suolide2: [41, 84],
  suolide3: [41, 84],
  suolide4: [87],
  temple7: [379],
  woerte1: [39, 90],
  woerte2: [39],
  woerte3: [39, 90, 91],
  yishuzhidu1: [198, 199],
  yishuzhidu2: [198],
  yishuzhidu3: [198, 199],
  yishuzhidu4: [200],
};

/** Mini game rates (RECONSTRUCTED): points per 晶币, 晶币 a game at most, 晶币 a day at most. */
export const GAME_SCORE_PER_COIN = 10;
export const GAME_COINS_PER_GAME = 200;
export const GAME_COINS_PER_DAY = 1000;
/** A mini game's name as the record keeps its level (gameMyCat …), and how many names at most. */
export const GAME_NAME = /^[A-Za-z][A-Za-z0-9_]{0,31}$/;
export const GAME_NAMES_KEPT = 200;

/**
 * The inverse of the 2013 client's Encrypt.encryptCode (a 7-digit score
 * shuffled, framed and turned into 9 digits).
 */
export function decryptScore(code: number): number {
  const EVEN = [1, 3, 6, 0, 9, 5, 2, 7, 4, 8];
  const ODD = [2, 7, 4, 8, 1, 3, 6, 0, 9, 5];
  const POS = [2, 5, 3, 0, 6, 4, 1];
  const c = String(Math.max(0, Math.floor(code))).padStart(9, "0").slice(-9).split("").map(Number);
  const b = c.map((v, i) => (i % 2 === 1 ? ODD : EVEN).indexOf(v));
  const p: number[] = [];
  p[0] = (b[0] - 7 + 10) % 10;
  for (let i = 1; i < 9; i++) p[i] = (b[i] - p[i - 1] + 10) % 10;
  const a = p.slice(1, 8);
  const d: number[] = new Array(7).fill(0);
  for (let i = 0; i < 7; i++) d[POS[i]] = a[i];
  return Number(d.join(""));
}

/** How long after a table the site did not give it is asked again (siteTable). */
export const TABLE_RETRY_MS = 30_000;

/**
 * A table of the site (revival/*.json), kept once had. One not had (missing, or the site out of
 * reach a moment: the split setup reads the tables over the network) is the empty one meanwhile
 * and is asked again after retryMs, rather than kept empty until the server restarts.
 */
export function siteTable<T>(load: () => Promise<unknown>, empty: T, retryMs = TABLE_RETRY_MS, now = Date.now): () => Promise<T> {
  let kept: T | undefined;
  let asking: Promise<T> | undefined;
  let missedAt = -Infinity;
  return () => {
    if (kept !== undefined) return Promise.resolve(kept);
    if (asking) return asking;
    if (now() - missedAt < retryMs) return Promise.resolve(empty);
    asking = load()
      .then((t) => {
        if (t == null || typeof t !== "object") throw new Error("no table");
        return (kept = t as T);
      })
      .catch(() => {
        missedAt = now();
        return empty;
      })
      .finally(() => (asking = undefined));
    return asking;
  };
}

export function installSfs2013(emu: Emulator, opts: Sfs2013Options = {}): World {
  const site = (path: string): Promise<unknown> => (opts.loadJson ? opts.loadJson(path) : Promise.resolve(undefined));
  // The rows of items the January 2013 table lacks or has otherwise than the activities after it
  // (wnking.ts: the 剑魂 and 封印 of February 2013).
  const table = siteTable<MaterialTable>(
    () =>
      site("revival/materials.json").then((t) => {
        if (t == null || typeof t !== "object") return t;
        const m = t as MaterialTable;
        Object.assign((m["0"] ??= {}), ZODIAC_CLOTHES_ROWS);
        Object.assign((m["2"] ??= {}), WNK_ITEM_ROWS, STARSHINE_ITEM_ROWS, XINGNUO_ITEM_ROWS, YAXI_ITEM_ROWS, MAJI_ITEM_ROWS, NEWHERO_ITEM_ROWS, TAOLESI_ITEM_ROWS, BLACKWING_ITEM_ROWS, CASE_KILL_ITEM_ROWS, GODICE_ITEM_ROWS, MACROSS_ITEM_ROWS, HOLYAREA_ITEM_ROWS, APOC_ITEM_ROWS, DSM_ITEM_ROWS, DEEPSEA_ITEM_ROWS, HOLYMELEE_ITEM_ROWS, HONGMING_ITEM_ROWS, TWINMECHA_ITEM_ROWS, LEAGUE_ITEM_ROWS, YANYANG_ITEM_ROWS, DUODUOLUO_ITEM_ROWS, LIGHTDRAGON_ITEM_ROWS, PIRATE_ITEM_ROWS, REBORN_ITEM_ROWS, LSG_ITEM_ROWS, ALLIANCE_ITEM_ROWS, ALCHEMIST_ITEM_ROWS, COMBAT_ITEM_ROWS, PIKAZUO_ITEM_ROWS, SANGUO2_ITEM_ROWS, SANGUO1_ITEM_ROWS, BINGE_ITEM_ROWS, STORM_ITEM_ROWS);
        return m;
      }),
    {},
  );
  const species = siteTable<SpeciesTable>(() => site("revival/pets.json"), {});
  const pmData = siteTable<PmData>(() => site("revival/pmdata.json"), EMPTY_PMDATA);
  // One object for the 亚比 tables (mods add their species to it, mods.ts), its parts as they come.
  const petTables: PetTables = { species: {}, pm: EMPTY_PMDATA };
  const tables = async (): Promise<PetTables> => {
    petTables.species = await species();
    petTables.pm = await pmData();
    return petTables;
  };
  const wild = siteTable<Record<string, WildEntry[]>>(() => site("revival/wildpets.json"), {});

  const world = new World(emu, {
    login: (zone, user, pass, s) => {
      const name = opts.accounts?.required ? normName(user) : (user || "小奥拉").trim();
      const raw = String(user ?? "").trim();
      return locked(emu, namesOf(name, raw), () => login(zone, name, pass, s.link.remote, raw));
    },
    refuseDelayMs: opts.accounts?.required ? 1000 : 0,
    loginWaitMs: opts.accounts?.required ? LOGIN_WAIT_MS : 0,
    maxPlayers: opts.maxPlayers,
  });
  async function login(_zone: string, name: string, pass: string, addr: string, raw = name) {
    // A shared server (accounts.ts): a name signed up (注册: registerUser) and its password
    // (or a token of its 记住密码); a name it does not have is refused as a wrong password is.
    const acc = opts.accounts;
    let rec: UserRecord | undefined;
    if (acc?.required) {
      const bad = nameProblem(name);
      if (bad) return { id: 0, name, error: bad };
      if (!pass) return { id: 0, name, error: "请输入密码。" };
      rec = await findAccount(emu, name, raw);
      if (rec && !rec.pass) {
        // A save copied in without a password: it takes the first one, where the server lets it.
        if (!acc.adopt) return { id: 0, name, error: "这个奥拉还没有密码，请服务器的主人打开 --adopt 后再登录一次。" };
        rec.pass = await hashPass(pass);
      } else {
        const wrong = await passProblem(emu, name, rec, pass, addr);
        if (wrong || !rec) return { id: 0, name, error: wrong ?? WRONG };
      }
    } else {
      // 单机模式 (and a server without accounts): the first login of a name makes it.
      rec = (await userRecord(emu, name)) ?? (await newUser(emu, name));
    }
    // A mod's own 亚比 and 道具 out when the last session ended (mods.ts party): the player's own
    // back; the mod takes its own out again when it is started.
    endModParty(rec as UserRecord & ModRec);
    // A mod's 亚比 the game does not know now (their mod not started yet in this page): aside.
    const known = await tables();
    stashModPets(rec as UserRecord & ModRec, (race) => !!speciesOf(known, race));
    await emu.store.set(userKey(rec.name), rec);
    // id -> name, for the records that keep other players by id (social.ts friends).
    await emu.store.set(`uid/${rec.id}`, rec.name);
    // The 2013 client reads the worn clothes as "avatar" (SocketClient) and "c" (ClothesService).
    const follow = rec.pets?.find((p) => p.id === rec!.followPet);
    riding.delete(rec.name); // a new login walks
    return {
      id: rec.id,
      name: rec.name,
      vars: { avatar: rec.avatar, c: rec.avatar, nn: rec.name, mtype: rec.vip ? 4 : 0, p: follow ? followVar(follow) : NO_FOLLOW },
    };
  }

  // A following 亚比 whose form changed (a level, an item, an activity): its room sees the new one.
  const syncFollow = (rec: UserRecord) => {
    const s = world.online(rec.name);
    const pet = rec.pets?.find((x) => x.id === rec.followPet);
    const [race, , id] = String(s ? world.player(s)?.vars.get("p")?.value ?? "" : "").split(",").map(Number);
    if (s && pet && id === pet.id && race !== pet.race) world.setUserVarOnce(s, "p", followVar(pet));
  };
  const save = async (rec: UserRecord) => {
    // The money within its bounds, whatever a handler added (money.ts).
    keepMoney(rec as unknown as Record<string, unknown>);
    await emu.store.set(userKey(rec.name), rec);
    syncFollow(rec);
  };
  const me = async (ctx: XtContext) => (await userRecord(emu, ctx.player.name))!;

  for (const [key, reply] of Object.entries(EMPTY_INVENTORY)) {
    world.xt(key, (ctx) => ctx.reply(structuredClone(reply)));
  }

  // ---------------------------------------------------------------- inventory

  // ClothesService: owned clothes as "id,wearing;id,wearing".
  world.xt("MaterialExtension.getUserClothes", async (ctx) => {
    const un = String((ctx.params as { un?: string })?.un ?? ctx.player.name);
    const rec = await userRecord(emu, un);
    const worn = new Set((rec?.avatar ?? DEFAULT_AVATAR).split(";").filter(Boolean));
    const owned = Object.keys(rec?.items?.["0"] ?? {});
    for (const id of worn) if (!owned.includes(id)) owned.push(id);
    ctx.reply({ un, cl: owned.map((id) => `${id},${worn.has(id) ? 1 : 0}`).join(";") });
  });

  // ClothesService.getOthersAvatarInfo for a player not in the room (the 名片 from 好友): {un} -> the
  // clothes he wears ("id;id", as his user variable c).
  world.xt("MaterialExtension.getUserWearingClothes", async (ctx) => {
    const un = String((ctx.params as { un?: string })?.un ?? ctx.player.name).slice(0, 64);
    const rec = await userRecord(emu, un);
    ctx.reply({ un, cl: rec?.avatar ?? DEFAULT_AVATAR });
  });

  // ClothesService.updateMyWearingClothes: {cid: "id,id"} = clothes whose worn state flips.
  world.xt("MaterialExtension.updateMyWearingClothes", async (ctx) => {
    const rec = await me(ctx);
    const worn = new Set(rec.avatar!.split(";").filter(Boolean));
    for (const id of String(ctx.params.cid ?? "").split(",").filter(Boolean).slice(0, 60)) {
      const mine = rec.items!["0"] ?? {};
      if (!/^\d{1,9}$/.test(id) || !Object.hasOwn(mine, id) || !mine[id] || BASE_CLOTHES.includes(id)) continue;
      if (worn.has(id)) worn.delete(id);
      else worn.add(id);
    }
    rec.avatar = [...worn].join(";");
    await save(rec);
    world.setUserVars(ctx.session, { avatar: wornWithRide(rec), c: wornWithRide(rec) });
    ctx.reply({ res: "true", cid: ctx.params.cid });
  });

  // FurnitureService (61_1, {uid}) and ItemService (GatherClient 14_2): owned lists.
  world.xt("MaterialExtension.61_1", async (ctx) => {
    const rec = await me(ctx);
    const f = rec.items!["1"] ?? {};
    const used = usedUp(rec);
    ctx.reply({ furnitures: Object.entries(f).map(([id, q]) => ({ id: Number(id), qt: q, uq: Math.min(q, used[id] ?? 0) })) });
  });
  world.xt("MaterialExtension.14_2", async (ctx) => {
    const rec = await me(ctx);
    const it = rec.items!["2"] ?? {};
    ctx.reply({ userms: Object.entries(it).map(([id, q]) => ({ mi: Number(id), qt: q, uq: 0 })), period: [] });
  });

  // ---------------------------------------------------------------- money

  world.xt("ScoreManager.getTotalScore", async (ctx) => {
    const rec = await me(ctx);
    ctx.reply({ userId: rec.id, totalScore: rec.score });
  });

  // 财富小管家's 晶豆储蓄 (fortunemanager/starcoin, the later module's FortunemanagerPanel, rebuilt on
  // the 2013 libraries): ScoreManager
  //   getAccount {} -> {al: [{id, sc, sd, d}], now, jingdou}
  //   despositAccount {ai, sc, d} -> {b, jingdou}      a box (0–4) of 1000 to 5000 晶豆 for 1–7 days
  //   takeAwawyAccount {ai} -> {res: the interest (-1 none), jingdou}
  // The panel's words: 存储收入 sc * d / 35 when the days are up ("多存一天就能获得多一份晶豆"),
  // taken out sooner sc * whole days * 0.001, none in the first day ("不存满一天是不能赚到更多晶豆的");
  // "要存入1000晶豆以上才行哦", "单笔存款不能超过5000晶豆哦". jingdou, the count, is the revival's
  // (the 2013 UserInfo has no 晶豆).
  // The boxes of the earlier rebuilt panel kept 晶币: they go back as they were put in.
  const oldBoxes = (rec: UserRecord) => {
    let back = 0;
    (rec.fortune ?? []).forEach((a, i) => {
      if (a && !a.jd) {
        back += a.sc;
        rec.fortune![i] = null;
      }
    });
    if (back) rec.score = Math.min(MONEY_MAX, (rec.score ?? 0) + back);
    return back;
  };
  world.xt("ScoreManager.getAccount", async (ctx) => {
    const rec = await me(ctx);
    if (oldBoxes(rec)) {
      await save(rec);
      ctx.reply({ score: rec.score }, "onScoreUpdated");
    }
    const al = (rec.fortune ?? []).map((a, id) => (a ? { id, sc: a.sc, sd: a.sd, d: a.d } : null)).filter(Boolean);
    ctx.reply({ al, now: emu.clock.now().getTime(), jingdou: rec.jingdou ?? 0 });
  });
  world.xt("ScoreManager.despositAccount", async (ctx) => {
    const rec = await me(ctx);
    const ai = Number(ctx.params.ai) | 0;
    const sc = Number(ctx.params.sc) | 0;
    const d = Number(ctx.params.d) | 0;
    const boxes = (rec.fortune ??= []);
    if (ai < 0 || ai > 4 || boxes[ai] || d < 1 || d > 7 || sc < 1000 || sc > 5000 || (rec.jingdou ?? 0) < sc) {
      return ctx.reply({ b: false, jingdou: rec.jingdou ?? 0 });
    }
    rec.jingdou = (rec.jingdou ?? 0) - sc;
    boxes[ai] = { sc, sd: emu.clock.now().getTime(), d, jd: true };
    await save(rec);
    ctx.reply({ b: true, jingdou: rec.jingdou });
  });
  world.xt("ScoreManager.takeAwawyAccount", async (ctx) => {
    const rec = await me(ctx);
    const ai = Number(ctx.params.ai) | 0;
    const a = rec.fortune?.[ai];
    if (!a || !a.jd) return ctx.reply({ res: -1, jingdou: rec.jingdou ?? 0 });
    const now = emu.clock.now().getTime();
    const interest = fortuneInterest(a, now);
    rec.fortune![ai] = null;
    rec.jingdou = Math.min(MONEY_MAX, (rec.jingdou ?? 0) + a.sc + interest);
    await save(rec);
    ctx.reply({ res: interest, jingdou: rec.jingdou });
  });

  // The 星币 machine's other tabs (fortunemanager/starcoin's StarCoinClient), MaterialExtension:
  //   14_21 {} -> {aobi}             the 奥币 had (奥币 were bought with money; here the 工具箱 gives them)
  //   14_20 {aobi} -> {res}          奥币铸造星币: 1 奥币 for 10 星币 (StarCoinConfig.AO_TO_COIN_RATE);
  //                                  res 1, 3 too few 奥币
  //   14_19 {num} -> {result}        碎片铸造星币: 188 流星碎片 (item 162) a 星币, 94 for 蓝宝石
  //                                  (PIECE_TO_COIN_RATE, _RAIE_VIP); result 1, 6 too few 流星碎片
  // The later server's day and month limits (res 4, 5; result 2, 3) are not known: none here.
  world.xt("MaterialExtension.14_21", async (ctx) => {
    const rec = await me(ctx);
    ctx.reply({ aobi: rec.aobi ?? 0 }, "14_21");
  });
  world.xt("MaterialExtension.14_20", async (ctx) => {
    const rec = await me(ctx);
    const n = Math.max(0, Number(ctx.params.aobi) | 0);
    if (n <= 0 || (rec.aobi ?? 0) < n) return ctx.reply({ res: 3 }, "14_20");
    rec.aobi = (rec.aobi ?? 0) - n;
    rec.xingbi = Math.min(MONEY_MAX, (rec.xingbi ?? 0) + n * AO_TO_COIN);
    await save(rec);
    ctx.reply({ xingbi: rec.xingbi }, "onXingBiUpdate");
    ctx.reply({ res: 1 }, "14_20");
  });
  world.xt("MaterialExtension.14_19", async (ctx) => {
    const rec = await me(ctx);
    const n = Math.max(0, Number(ctx.params.num) | 0);
    const need = n * (rec.vip ? PIECES_TO_COIN_VIP : PIECES_TO_COIN);
    const bag = ((rec.items ??= {})["2"] ??= {});
    if (n <= 0 || (bag["162"] ?? 0) < need) return ctx.reply({ result: 6 }, "14_19");
    bag["162"] -= need;
    rec.xingbi = Math.min(MONEY_MAX, (rec.xingbi ?? 0) + n);
    await save(rec);
    ctx.reply({ amount: `2_162_0_-${need}` }, "onAmountUpdated");
    ctx.reply({ xingbi: rec.xingbi }, "onXingBiUpdate");
    ctx.reply({ result: 1 }, "14_19");
  });

  // Mini games: SocketClient.endGame -> ScoreManager.increaseScore {score (encrypted, Encrypt.encryptCode),
  // level, exitWay, gameName} -> increaseScore {scoreAdded, state, got}; the games show scoreAdded as
  // the 晶币 won and a tip for state -1/-2/-3. The 2013 rates are lost: RECONSTRUCTED as one 晶币 per
  // GAME_SCORE_PER_COIN points, at most GAME_COINS_PER_GAME a game and GAME_COINS_PER_DAY a day (then state -1).
  /** A game's points made 晶币 (the day's cap kept): the 晶币 given and the state (1, or -1 at the cap). */
  const payGame = (rec: UserRecord, points: number) => {
    const day = emu.clock.today();
    if (rec.gameCoins?.day !== day) rec.gameCoins = { day, n: 0 };
    let coins = Math.min(GAME_COINS_PER_GAME, Math.floor(points / GAME_SCORE_PER_COIN));
    let state = 1;
    if (rec.gameCoins.n + coins > GAME_COINS_PER_DAY) {
      coins = Math.max(0, GAME_COINS_PER_DAY - rec.gameCoins.n);
      state = -1;
    }
    rec.gameCoins.n += coins;
    rec.score = (rec.score ?? 0) + coins;
    return { coins, state };
  };
  /** 列卡捕鸟's 积分 for a game's points, within the day's cap. */
  const eatBirdJifen = (rec: UserRecord, points: number) => {
    const b = (rec.eatBird ??= { jifen: 0 });
    const day = emu.clock.today();
    if (b.day !== day) Object.assign(b, { day, today: 0 });
    const won = Math.min(EAT_BIRD_PER_GAME, Math.floor(points / EAT_BIRD_POINTS));
    const got = Math.min(won, EAT_BIRD_PER_DAY - (b.today ?? 0));
    b.today = (b.today ?? 0) + got;
    b.jifen += got;
    return { jifen: got, outoflimit: got < won };
  };
  world.xt("ScoreManager.increaseScore", async (ctx) => {
    const rec = await me(ctx);
    const points = Math.max(0, decryptScore(Number(ctx.params.score) || 0));
    const { coins, state } = payGame(rec, points);
    // The level a game ended (or was finished) at, for the games that open their levels one by
    // one (极速3D赛车 gameMyCat: endGame(score, the level finished) when won, 0 when lost; 89_5).
    // A game's name (the record keeps its level by it): the games' own, letters and digits.
    const named = String(ctx.params.gameName ?? "");
    const game = GAME_NAME.test(named) ? named : "";
    const lv = Number(ctx.params.level) | 0;
    const levels = (rec.gameLevels ??= {});
    if (game && lv > 0 && (Object.hasOwn(levels, game) || Object.keys(levels).length < GAME_NAMES_KEPT)) levels[game] = Math.max(levels[game] ?? 0, lv);
    // 大战TT兔: 积分 for the 关 passed, as its end panel counts them (1 + 2 + … + the last 关 passed).
    const jifen = game === TT_RABBIT_GAME && lv > 0 ? (lv * (lv + 1)) / 2 : 0;
    if (jifen) (rec.ttRabbit ??= { jifen: 0 }).jifen += jifen;
    // 列卡捕鸟: its 积分, shown on its end panel (jifen; outoflimit at the day's cap).
    const bird = game === EAT_BIRD_GAME ? eatBirdJifen(rec, points) : undefined;
    // 莫奈的强者之路's 经验 试炼 of this game (hongming.ts).
    hongMingGame(rec, game, points, emu.clock.today());
    // A game played to its end: the 亚比协会's 游戏王亚比特训, the 酷玩协会's 悬赏 (unions.ts).
    tallyGame(rec, game, points);
    // 飞越时间海's 进化泽分模式: its score brings the 泽分 asked of it (clockstar.ts).
    if (rec.zefenAsk) zefenScore(world, ctx, rec, await tables(), game, points, emu.clock.now().getTime());
    await save(rec);
    if (coins > 0) ctx.reply({ score: rec.score }, "onScoreUpdated");
    ctx.reply(
      { scoreAdded: coins, state, got: false, score: rec.score, points, gameName: String(ctx.params.gameName ?? ""), addScore: jifen > 0, ...(bird ?? {}) },
      "increaseScore",
    );
  });

  // 我的伙伴我做主 (game/yabihit, a copy of the 2012-11-23 activity's game, PeriodicActiveExtension):
  // it asks at its start whether this is the first game (20121123light_G5 {} -> {no}: 1 gave a tool
  // to start with; RECONSTRUCTED: never) and waited for the answer with its loading on; at its end
  // it sends the points (20121123light_G4 {score} -> {money}: the 晶币, as any game pays them; -2 at
  // the day's cap, which its panel says).
  world.xt("PeriodicActiveExtension.20121123light_G5", async (ctx) => ctx.reply({ no: 0 }, "20121123light_G5"));
  world.xt("PeriodicActiveExtension.20121123light_G4", async (ctx) => {
    const rec = await me(ctx);
    const { coins, state } = payGame(rec, Math.max(0, Number(ctx.params.score) | 0));
    await save(rec);
    if (coins > 0) ctx.reply({ score: rec.score }, "onScoreUpdated");
    ctx.reply({ money: coins === 0 && state === -1 ? -2 : coins }, "20121123light_G4");
  });
  // Its tools found during a game (20121123light_G2 {index}): nothing is waited for.
  world.xt("PeriodicActiveExtension.20121123light_G2", () => {});

  // MaterialClient.buyBack (61_2) {tp, mi, qt}: the 兜兜回收器 buys things back for their buyback
  // price in 晶币 (the 2013 material data's). Worn clothes and things without a buyback price stay.
  //   -> 61_2 {result (1, -1 cannot, -2 not that many), tp, mi, qt, score (晶币 got)}, onAmountUpdated, onScoreUpdated
  world.xt("MaterialExtension.61_2", async (ctx) => {
    const tp = String(Number(ctx.params.tp ?? 0) | 0);
    const mi = String(Number(ctx.params.mi ?? 0) | 0);
    const qt = Math.max(1, Number(ctx.params.qt ?? 1) | 0);
    const rec = await me(ctx);
    const row = (await table())[tp]?.[mi];
    const fail = (result: number) => ctx.reply({ result, tp: Number(tp), mi: Number(mi), qt, score: 0 });
    const worn = tp === "0" && String(rec.avatar ?? "").split(";").includes(mi);
    if (!row || row[1] <= 0 || worn) return fail(-1);
    const owned = ((rec.items ??= {})[tp] ??= {});
    // Furniture standing in the home, and the house in use, are not for sale (the house would
    // come back on the next load, houseOf, and could be sold again and again).
    const standing = tp === "1" ? (usedUp(rec)[mi] ?? 0) : 0;
    if ((owned[mi] ?? 0) - standing < qt) return fail(-2);
    owned[mi] -= qt;
    if (owned[mi] <= 0) delete owned[mi];
    // Never more than it costs in the shop (a few rows of the 2013 data buy back for more).
    const each = row[0] > 0 ? Math.min(row[1], row[0]) : row[1];
    const got = each * qt;
    rec.score = Math.min(MONEY_MAX, (rec.score ?? 0) + got);
    await save(rec);
    ctx.reply({ amount: `${tp}_${mi}_0_-${qt}` }, "onAmountUpdated");
    ctx.reply({ score: rec.score }, "onScoreUpdated");
    ctx.reply({ result: 1, tp: Number(tp), mi: Number(mi), qt, score: got });
  });

  // MaterialClient.buyMaterial: {tp, mi, qt, ed}. Replies {res} (1 ok, -1 not for sale, -2 too little 晶币,
  // -4 already owned, -5 too little 星币, -6 for 蓝宝石 only); on success pushes onScoreUpdated (or
  // onXingBiUpdate) and onAmountUpdated (the original AmountUpdateService adds the item on the client).
  // Goods of real money (rmb) cost their price in 星币, half for 蓝宝石 (the "蓝宝石价" the era pages
  // print); the 星币 come from the toolbox (RECONSTRUCTED: the 2013 payment server is lost).
  // A 礼包 is opened at once (giftbags.ts): what it held comes through onAmountUpdated and the
  // reply's got ("三倍经验器×2、…") says it.
  world.xt("MaterialExtension.buyMaterial", async (ctx) => {
    // Numbers only, and rows the table has of its own (a "__proto__" is no material type).
    const tp = String(Math.max(0, Number(ctx.params.tp ?? 0) | 0));
    const mi = String(Math.max(0, Number(ctx.params.mi ?? 0) | 0));
    const qt = Math.max(1, Number(ctx.params.qt ?? 1) | 0);
    const tab = await table();
    const row = Object.hasOwn(tab, tp) && Object.hasOwn(tab[tp], mi) ? tab[tp][mi] : undefined;
    const rec = await me(ctx);
    // The 2015 欢乐弹珠机's buy panel (and 召唤奇灵王's of February 2013) reads result where the 2013 panels read res.
    const fail = (res: number) => ctx.reply({ res, result: res, tp: Number(tp), mi: Number(mi), qt });
    if (!row) return fail(-1);
    const owned = (rec.items![tp] ??= {});
    if (tp === "9") {
      // A 树苗 of the 种植手册: kept until it is chosen at the 植树盆 of the 家园 (plants.ts).
      const n = buySapling(rec, Number(mi));
      if (n < 0) return fail(n === -19 ? -1 : n);
      await save(rec);
      ctx.reply({ score: rec.score }, "onScoreUpdated");
      return ctx.reply({ res: 1, tp: 9, mi: Number(mi), qt: 1, score: rec.score, saplings: n });
    }
    const [price, buyback, rmb0, maxQ, vipOnly] = row;
    // The 魂石 of 魔龙之战 (godbosses.ts): "星币获取", a price the 2013 table does not have.
    // The 四大灵兽's 宝玉 (fourbeasts.ts): the re-run's price its panels give, not the 2012 run's of the table.
    const beastItem = tp === "2" && BEASTS.some((b) => b.item?.id === Number(mi));
    const rmb = beastItem ? FOUR.price : rmb0 || (tp === "2" && ABYSS.stones.includes(Number(mi)) ? SOUL_STONE_PRICE : 0);
    const unit = price > 0 ? price : buyback * 2;
    // The bought thing into the bag (a 礼包: what it holds); the onAmountUpdated parts, what a bag gave.
    const deliver = (): { amount: string; got?: string; score?: boolean } => {
      if (!isGiftBag(tp, mi)) {
        owned[mi] = (owned[mi] ?? 0) + qt;
        return { amount: `${tp}_${mi}_0_${qt}` };
      }
      const op = openGiftBag(rec, Number(mi), qt, (t, id) => (t === "2" ? (tab["2"]?.[id]?.[3] ?? 9999) : 9999))!;
      return { amount: op.amounts.join("#"), got: op.got.join("、"), score: op.score };
    };
    // Not for sale: no price in 晶币 (nor a buyback to reckon one by) and none in 星币 (quest and
    // event things, the houses, eggs): given, never bought, as 61_4 has it.
    if (unit <= 0 && rmb <= 0) return fail(-1);
    if (vipOnly && !rec.vip) return fail(-6);
    if ((owned[mi] ?? 0) + qt > Math.max(1, maxQ)) return fail(-4);
    if (unit <= 0 && rmb > 0) {
      const coins = (rec.vip ? Math.ceil(rmb / 2) : rmb) * qt;
      if ((rec.xingbi ?? 0) < coins) return fail(-5);
      rec.xingbi = (rec.xingbi ?? 0) - coins;
      const d = deliver();
      await save(rec);
      ctx.reply({ xingbi: rec.xingbi }, "onXingBiUpdate");
      if (d.score) ctx.reply({ score: rec.score }, "onScoreUpdated");
      if (d.amount) ctx.reply({ amount: d.amount }, "onAmountUpdated");
      return ctx.reply({ res: 1, result: 1, tp: Number(tp), mi: Number(mi), qt, xingbi: rec.xingbi, ...(d.got !== undefined ? { got: d.got } : {}) });
    }
    const cost = unit * qt;
    if (rec.score! < cost) return fail(-2);
    rec.score! -= cost;
    const d = deliver();
    await save(rec);
    ctx.reply({ score: rec.score }, "onScoreUpdated");
    if (d.amount) ctx.reply({ amount: d.amount }, "onAmountUpdated");
    ctx.reply({ res: 1, result: 1, tp: Number(tp), mi: Number(mi), qt, score: rec.score, ...(d.got !== undefined ? { got: d.got } : {}) });
  });

  // MaterialClient.buyBatchMaterial (61_4) {m}: several things at once, a 商品册's 购买全套 (btnSetBuy_<套装>,
  // ClothesData's ClothesSuit). The 2013 catalogservice that sent it is lost: m RECONSTRUCTED as
  // "tp,mi,qt;tp,mi,qt;…". All or none: what one has already is left out, every price is added up
  // (晶币, and 星币 for those of real money as buyMaterial takes them).
  //   -> 61_4 {res (1, -1 not for sale, -2 too little 晶币, -4 nothing left to buy, -5 too little 星币,
  //      -6 蓝宝石 only), m (what was bought), score, xingbi}, onScoreUpdated, onXingBiUpdate, onAmountUpdated
  world.xt("MaterialExtension.61_4", async (ctx) => {
    const rec = await me(ctx);
    const tab = await table();
    const want = String(ctx.params.m ?? "").split(";").slice(0, 40).map((x) => x.split(",").map((n) => Number(n) | 0));
    const fail = (res: number) => ctx.reply({ res, m: "" }, "61_4");
    const buy: { tp: string; mi: string; qt: number }[] = [];
    let score = 0;
    let coins = 0;
    for (const [t, i, q] of want) {
      const tp = String(t), mi = String(i), qt = Math.max(1, q || 1);
      const row = tab[tp]?.[mi];
      if (!row || tp === "9" || isGiftBag(tp, mi)) return fail(-1);
      const [price, buyback, rmb, maxQ, vipOnly] = row;
      if (vipOnly && !rec.vip) return fail(-6);
      if (((rec.items ??= {})[tp]?.[mi] ?? 0) + qt > Math.max(1, maxQ) || buy.some((b) => b.tp === tp && b.mi === mi)) continue;
      const unit = price > 0 ? price : buyback * 2;
      if (unit <= 0 && rmb > 0) coins += (rec.vip ? Math.ceil(rmb / 2) : rmb) * qt;
      else if (unit > 0) score += unit * qt;
      else return fail(-1);
      buy.push({ tp, mi, qt });
    }
    if (!buy.length) return fail(-4);
    if ((rec.score ?? 0) < score) return fail(-2);
    if ((rec.xingbi ?? 0) < coins) return fail(-5);
    rec.score = (rec.score ?? 0) - score;
    rec.xingbi = (rec.xingbi ?? 0) - coins;
    for (const b of buy) {
      const owned = (rec.items![b.tp] ??= {});
      owned[b.mi] = (owned[b.mi] ?? 0) + b.qt;
    }
    await save(rec);
    if (score) ctx.reply({ score: rec.score }, "onScoreUpdated");
    if (coins) ctx.reply({ xingbi: rec.xingbi }, "onXingBiUpdate");
    ctx.reply({ amount: buy.map((b) => `${b.tp}_${b.mi}_0_${b.qt}`).join("#") }, "onAmountUpdated");
    ctx.reply({ res: 1, m: buy.map((b) => `${b.tp},${b.mi},${b.qt}`).join(";"), score: rec.score, xingbi: rec.xingbi }, "61_4");
  });

  // ---------------------------------------------------------------- gathering

  // GatherService (the original gather/gather): fruit, ore and soil points in scenes.
  //   14_14 {ItemId}      -> {ItemId, result}  0 may gather, 1 picked clean for today, 2 owns too many
  //   14_11 {ItemId, iw}  -> {result: 1, itemId, qt}, and the item arrives through onAmountUpdated
  // The 2013 limits are lost: RECONSTRUCTED as GATHER_PER_DAY times per item a day, up to the item's maxQ.
  const GATHER_PER_DAY = 10;
  // 14_11 takes only what a gather point of the player's room gives (GATHER_POINTS), not any 道具.
  const gatherState = (rec: UserRecord) => {
    const day = emu.clock.today();
    if (rec.gathered?.day !== day) rec.gathered = { day, n: {} };
    return rec.gathered;
  };
  const gatherCheck = async (rec: UserRecord, mi: string) => {
    const row = (await table())["2"]?.[mi];
    const maxQ = row ? Math.max(1, row[3]) : 99;
    if ((gatherState(rec).n[mi] ?? 0) >= GATHER_PER_DAY) return 1;
    if ((rec.items!["2"]?.[mi] ?? 0) >= maxQ) return 2;
    return 0;
  };
  world.xt("MaterialExtension.14_14", async (ctx) => {
    const mi = String(Number(ctx.params.ItemId));
    ctx.reply({ ItemId: Number(mi), result: await gatherCheck(await me(ctx), mi) });
  });
  world.xt("MaterialExtension.14_11", async (ctx) => {
    const mi = String(Number(ctx.params.ItemId));
    const rec = await me(ctx);
    // Only what this room's gather points give (a 礼包 grows at none: it would open itself on the next load).
    const here = GATHER_POINTS[sceneOfRoom(ctx.player.room)] ?? [];
    if (!here.includes(Number(mi)) || isGiftBag(2, mi) || (await gatherCheck(rec, mi)) !== 0) return ctx.reply({ result: 2, itemId: Number(mi), qt: 0 });
    const qt = 1;
    const st = gatherState(rec);
    st.n[mi] = (st.n[mi] ?? 0) + 1;
    const items = (rec.items!["2"] ??= {});
    items[mi] = (items[mi] ?? 0) + qt;
    // A quest step waiting for what is gathered finishes (初识异空间's 炎冰); who counts it is told (炼金师日常任务's 雪盐,
    // 阳光果 and 金块: alchemist.ts).
    const done = settleTasks(world, rec, { changes: [] }, emu.clock.now().getTime());
    const told = tallyTold(world, rec, `gather:${mi}`);
    await save(rec);
    ctx.reply({ amount: `2_${mi}_0_${qt}` }, "onAmountUpdated");
    ctx.reply({ result: 1, itemId: Number(mi), qt });
    for (const [cmd, body] of [...done, ...told]) ctx.reply(body, cmd);
  });

  // Items a quest's script hands out or takes (the era GatherClient):
  //   14_8 collectItem {ii, qt}, 14_6 collectItemOnce {ii, qt} (only while the player has none),
  //   14_7 decreaseMyItem {ii, qt}; the items (道具, type 2) arrive through onAmountUpdated, and the
  //   quest steps waiting for them finish (tasks.ts stepsByItems). No reply of the 2013 server to
  //   these survives, and the scripts wait for none. RECONSTRUCTED.
  const questItem = async (ctx: XtContext, once: boolean, sign: number) => {
    const mi = String(Number(ctx.params.ii));
    // A quest hands out a few things at a time, and no 礼包 (it would open itself on the next load).
    const qt = Math.min(QUEST_ITEM_MAX, Math.max(1, Number(ctx.params.qt) | 0));
    // Handed out: only the 道具 the quest steps wait for (the scripts hand out nothing else).
    if (sign > 0 && !isQuestItem(Number(mi))) return;
    const rec = await me(ctx);
    const items = (rec.items!["2"] ??= {});
    const row = (await table())["2"]?.[mi];
    const maxQ = row ? Math.max(1, row[3]) : 999;
    const before = items[mi] ?? 0;
    const after = once && before > 0 ? before : sign > 0 ? Math.min(maxQ, before + qt) : Math.max(0, before - qt);
    if (after !== before) {
      if (after > 0) items[mi] = after;
      else delete items[mi];
      ctx.reply({ amount: `2_${mi}_0_${after - before}` }, "onAmountUpdated");
    }
    // Also when the hand-out changes nothing (the item kept from an attempt dropped, at its most):
    // the step waiting for it finishes all the same.
    const out = settleTasks(world, rec, { changes: [] }, emu.clock.now().getTime());
    for (const [cmd, body] of out) ctx.reply(body, cmd);
    if (after !== before || out.length) await save(rec);
  };
  world.xt("MaterialExtension.14_8", (ctx) => questItem(ctx, false, 1));
  world.xt("MaterialExtension.14_6", (ctx) => questItem(ctx, true, 1));
  world.xt("MaterialExtension.14_7", (ctx) => questItem(ctx, false, -1));

  // ---------------------------------------------------------------- the toolbox (工具箱)
  // Not of 2013: the revival's own panel for testing and for players who want it
  // (rebuilt control, ToolboxPanel). SundriesExtension.revival_toolbox (the client
  // reaches the server only through the extensions it numbers)
  //   {score, xingbi, jingdou, aobi, exp}  adds that much (晶币 at most 9,999,999; exp to the
  //                                  first 亚比 of the bag, with its levels and evolutions)
  //   {raceId, level}                a new 亚比 (to the bag, or the 亚比仓库 when the bag is full)
  //   {tree: "grown"}                the 植树盆's tree at its top level, its fruit all borne (收为家具 may follow)
  //   {petClothes: 1}                one more of every 亚比装扮 piece (petdress.ts)
  //   {item, num}                    num (1 if none) of an item (道具, MaterialTypes 2) of the material table
  //   -> revival_toolbox {score, xingbi, jingdou, aobi, msg}, onScoreUpdated, and the 亚比 replies
  const toolbox = opts.toolbox ?? true;
  world.xt("SundriesExtension.revival_toolbox", async (ctx) => {
    const rec = await me(ctx);
    const p = ctx.params;
    // Closed (a shared server): the totals only (the game asks them at the start), no gifts.
    const gifts = ["score", "xingbi", "jingdou", "aobi", "exp", "raceId", "vip", "tree", "petClothes", "item"].some((k) => p[k] != null && p[k] !== 0 && p[k] !== "");
    if (!toolbox && gifts) {
      return ctx.reply({ score: rec.score ?? 0, xingbi: rec.xingbi ?? 0, jingdou: rec.jingdou ?? 0, aobi: rec.aobi ?? 0, vip: !!rec.vip, msg: "这个服务器关闭了工具箱。" }, "revival_toolbox");
    }
    const t = await tables();
    const add = (v: unknown) => Math.max(0, Math.min(MONEY_MAX, Number(v) | 0));
    const said: string[] = [];
    if (add(p.score)) {
      rec.score = Math.min(MONEY_MAX, (rec.score ?? 0) + add(p.score));
      ctx.reply({ score: rec.score }, "onScoreUpdated");
      said.push(`晶币 +${add(p.score)}`);
    }
    if (add(p.xingbi)) {
      rec.xingbi = Math.min(MONEY_MAX, (rec.xingbi ?? 0) + add(p.xingbi));
      ctx.reply({ xingbi: rec.xingbi }, "onXingBiUpdate");
      said.push(`星币 +${add(p.xingbi)}`);
    }
    if (p.vip != null) {
      // 蓝宝石 (MemberTypes.Member, 4): the user variable "mtype" others see, MemberManager on the client.
      rec.vip = !!p.vip;
      world.setUserVars(ctx.session, { mtype: rec.vip ? 4 : 0 });
      said.push(rec.vip ? "你成为了蓝宝石！" : "你不再是蓝宝石了");
    }
    if (add(p.jingdou)) {
      rec.jingdou = Math.min(MONEY_MAX, (rec.jingdou ?? 0) + add(p.jingdou));
      said.push(`晶豆 +${add(p.jingdou)}`);
    }
    if (add(p.aobi)) {
      rec.aobi = Math.min(MONEY_MAX, (rec.aobi ?? 0) + add(p.aobi));
      said.push(`奥币 +${add(p.aobi)}`);
    }
    if (add(p.item)) {
      const id = add(p.item);
      const row = (await table())["2"]?.[String(id)];
      if (!row) said.push(`没有这种道具（${id}）`);
      else {
        const num = Math.max(1, Math.min(9999, add(p.num) || 1));
        const items = ((rec.items ??= {})["2"] ??= {});
        items[String(id)] = Math.min(row[3] || 9999, (items[String(id)] ?? 0) + num);
        ctx.reply({ amount: `2_${id}_0_${num}` }, "onAmountUpdated");
        said.push(`${row[5]} +${num}`);
      }
    }
    if (add(p.exp)) {
      const pet = rec.pets?.[0];
      if (!pet) said.push("背包里没有亚比，经验没有加上");
      else {
        const r = gainExp(t, pet, add(p.exp));
        for (const [cmd, body] of r.msgs) ctx.reply(body, cmd);
        if (r.evolvedTo && rec.followPet === pet.id) world.setUserVarOnce(ctx.session, "p", followVar(pet));
        said.push(`${nameOf(t, pet.race)} 经验 +${add(p.exp)}（Lv${pet.level}）`);
      }
    }
    if (p.tree === "grown") {
      const tree = potTrees(rec)[0];
      if (!tree) said.push("植树盆里还没有种树");
      else {
        Object.assign(tree, { level: PLANTS[tree.plantId].levels.length - 1, remainFruit: 0, remainProductTime: 0, fruitLeft: 0 });
        said.push(`${PLANTS[tree.plantId].name}长大了`);
      }
    }
    if (p.petClothes) {
      const n = giveAllPetClothes(rec);
      said.push(n ? `得到了亚比装扮（${n}件）` : "亚比装扮已经拿满了");
    }
    const race = Number(p.raceId) | 0;
    if (race > 0) {
      if (!speciesOf(t, race)) said.push(`没有编号为 ${race} 的亚比`);
      else {
        const pet = newPet(rec, t, race, Math.max(1, Math.min(100, Number(p.level) || 5)), today());
        if ((rec.pets ??= []).length < 6) {
          rec.pets.push(pet);
          ctx.reply({ pm: detailOf(pet, rec, t) }, "2201");
          said.push(`得到了 Lv${pet.level} ${nameOf(t, race)}`);
        } else {
          (rec.storage ??= []).push(pet);
          said.push(`得到了 Lv${pet.level} ${nameOf(t, race)}，背包满了，放进了亚比仓库`);
        }
      }
    }
    await save(rec);
    ctx.reply({ score: rec.score ?? 0, xingbi: rec.xingbi ?? 0, jingdou: rec.jingdou ?? 0, aobi: rec.aobi ?? 0, vip: !!rec.vip, msg: said.join("\n") }, "revival_toolbox");
  });

  // ---------------------------------------------------------------- pets

  const today = () => emu.clock.today();
  installPets(world, { load: me, save: (o) => save(o as UserRecord), tables, today, anyPet: toolbox || !!opts.dev, now: () => emu.clock.now().getTime() });
  installPetDic(world, { load: me, save: (o) => save(o as UserRecord), tables });
  installPetDress(world, {
    load: me,
    save: (o) => save(o as UserRecord),
    following: (ctx, o, pet) => {
      if (o.followPet === pet.id) world.setUserVarOnce(ctx.session, "p", followVar(pet));
    },
    nameOf: async (pet) => pet.nick || nameOf(await tables(), pet.race),
  });
  // 组队 (social.ts), which the battles ask for a team's battle (teambattle.ts).
  let social: ReturnType<typeof installSocial> | undefined;
  installBattles(world, {
    load: me,
    fair: !toolbox,
    dev: opts.dev,
    save: (o) => save(o as UserRecord),
    tables,
    wild,
    today,
    now: () => emu.clock.now().getTime(),
    find: (name) => userRecord(emu, name),
    teamOf: (name) => social?.teamOf(name),
  });
  social = installSocial(world, {
    load: me,
    save: (o) => save(o as UserRecord),
    byName: (name) => userRecord(emu, name),
    nameOf: (id) => emu.store.get<string>(`uid/${id}`),
  });
  // 战术卡 (petcards.ts).
  installPetCards(world, {
    load: me,
    save: (o) => save(o as UserRecord),
    maxHp: async (o, pet) => maxHpOf(pet as PetRecord, await tables()),
  });
  installPetItems(world, {
    load: me,
    save: (o) => save(o as UserRecord),
    tables,
    changedRace: (ctx, o, pet) => {
      if (o.followPet === pet.id) world.setUserVarOnce(ctx.session, "p", followVar(pet));
    },
  });

  const taskTables = siteTable<TaskTables>(
    () =>
      site("revival/tasks.json").then((t) => {
        if (t && typeof t === "object") registerTaskTables(t as TaskTables);
        return t;
      }),
    { defines: {}, starters: {} },
  );
  void taskTables();
  // A new 亚比 for the player: into the bag (2201 tells the client), or the 亚比仓库 when it is full.
  const givePetTo = async (rec: UserRecord, race: number, level: number, adjust?: (p: PetRecord) => void): Promise<[string, Record<string, unknown>][]> => {
    const t = await tables();
    if (!speciesOf(t, race)) return [];
    const pet = newPet(rec, t, race, level, today());
    adjust?.(pet);
    if ((rec.pets ??= []).length < 6) {
      rec.pets.push(pet);
      return [["2201", { pm: detailOf(pet, rec, t) }]];
    }
    (rec.storage ??= []).push(pet);
    return [];
  };
  // 大战TT兔 (game/chocolaterabbit, its later copy; 糖果博物馆): "玩小游戏，获得 20 积分，即可兑换暴力萌糖糖哦！"
  //   UserGameExtension 89_6 {name} -> {score, gainEgg}   the 积分, 糖糖 taken
  //   UserGameExtension 89_7 {name} -> {suc}              糖糖 (848) for TT_RABBIT_COST 积分, once
  world.xt("UserGameExtension.89_6", async (ctx) => {
    const r = (await me(ctx)).ttRabbit;
    ctx.reply({ score: r?.jifen ?? 0, gainEgg: !!r?.got }, "89_6");
  });
  world.xt("UserGameExtension.89_7", async (ctx) => {
    const rec = await me(ctx);
    const r = (rec.ttRabbit ??= { jifen: 0 });
    if (r.got || r.jifen < TT_RABBIT_COST) return ctx.reply({ suc: false }, "89_7");
    r.jifen -= TT_RABBIT_COST;
    r.got = true;
    const msgs = await givePetTo(rec, TT_RABBIT_PET, 1);
    await save(rec);
    for (const [c, b] of msgs) ctx.reply(b, c);
    ctx.reply({ suc: true }, "89_7");
  });
  // 列卡捕鸟 (game/eatbird; HolidayExtension, its start panel):
  //   20120907_Y1 {} -> {item}   the 积分
  //   20120907_Y2 {} -> {res}    列卡 for EAT_BIRD_COST 积分, once a day (false: 已经达到每日兑换上限)
  world.xt("HolidayExtension.20120907_Y1", async (ctx) => ctx.reply({ item: (await me(ctx)).eatBird?.jifen ?? 0 }, "20120907_Y1"));
  world.xt("HolidayExtension.20120907_Y2", async (ctx) => {
    const rec = await me(ctx);
    const b = (rec.eatBird ??= { jifen: 0 });
    if (b.taken === today() || b.jifen < EAT_BIRD_COST) return ctx.reply({ res: false }, "20120907_Y2");
    const msgs = await givePetTo(rec, EAT_BIRD_PET, 1);
    b.jifen -= EAT_BIRD_COST;
    b.taken = today();
    await save(rec);
    for (const [c, m] of msgs) ctx.reply(m, c);
    ctx.reply({ res: true }, "20120907_Y2");
  });
  installTasks(world, {
    load: me,
    byName: (name) => userRecord(emu, name),
    save: (o) => save(o as UserRecord),
    now: () => emu.clock.now().getTime(),
    ready: taskTables,
    dev: opts.dev,
    standalone: opts.standalone,
    // A quest finished, however (a step the client names, an item had, a task 亚比 beaten): its
    // 任务奖励 (tasks.ts questReward). The 亚比 tables are in by then (petTables: a quest's steps
    // come after the bag is shown).
    onFinish: (o, task) => {
      const rw = questReward(task);
      return rw ? payReward(o as UserRecord, rw) : [];
    },
  });
  // What a quest's 任务奖励 (or a script's own prize of that kind) gives, as replies [cmd, body].
  function payReward(rec: UserRecord, rw: QuestReward): [string, Record<string, unknown>][] {
    const t = petTables;
    const out: [string, Record<string, unknown>][] = [];
    if (rw.score) {
      rec.score = Math.min(MONEY_MAX, (rec.score ?? 0) + rw.score);
      out.push(["onScoreUpdated", { score: rec.score }]);
    }
    if (rw.jingdou) rec.jingdou = Math.min(MONEY_MAX, (rec.jingdou ?? 0) + rw.jingdou);
    // 坐骑体验: days of riding for one who is no 蓝宝骑士, from now or from the end of those he has.
    if (rw.rideDays) rec.rideTrial = Math.max(rec.rideTrial ?? 0, emu.clock.now().getTime()) + rw.rideDays * 86_400_000;
    const first = rec.pets?.[0];
    if (rw.petExp && first && speciesOf(t, first.race)) {
      out.push(...(gainExp(t, first, rw.petExp).msgs as [string, Record<string, unknown>][]));
    }
    for (const [type, ids] of Object.entries(rw.items ?? {})) {
      const bag = ((rec.items ??= {})[type] ??= {});
      for (const [id, n] of Object.entries(ids)) {
        // Clothes (bag 0) once: 欢乐越野's 乐字帽子 only to one who has none; so the items of a unique reward.
        if ((type === "0" || rw.unique) && (bag[id] ?? 0) > 0) continue;
        bag[id] = (bag[id] ?? 0) + n;
        out.push(["onAmountUpdated", { amount: `${type}_${id}_0_${n}` }]);
      }
    }
    for (const race of [rw.vipPet && rec.vip ? rw.vipPet : 0, rw.pet ?? 0]) {
      if (!race || !speciesOf(t, race)) continue;
      const pet = newPet(rec, t, race, 1, today());
      if ((rec.pets ??= []).length < 6) {
        rec.pets.push(pet);
        out.push(["2201", { pm: detailOf(pet, rec, t) }]);
      } else (rec.storage ??= []).push(pet);
    }
    return out;
  }
  // 萨鲁奇的心意 (taskext/task1619, July 2012): the 礼物 wheel of its last step (GiftPanel). PeriodicActiveExtension
  //   91_15 {} -> {m}: the 倍数, of 1, 2, 5, 10, 15, 20, 25, 50; the panel then shows 666·m 晶币, 888·m 经验, m 中级亚比球
  //   (67) and m 高级体力糖 (61), which are given. Once, while its step 1631 is being done or just done. The 2012
  //   server is lost: RECONSTRUCTED the odds (most often small).
  const ANNIV_WHEEL: [number, number][] = [[1, 40], [2, 25], [5, 15], [10, 8], [15, 5], [20, 4], [25, 2], [50, 1]];
  world.xt("PeriodicActiveExtension.91_15", async (ctx) => {
    const rec = await me(ctx);
    const t = rec.tasks ?? {};
    if (rec.saluqiGift || !t[1631] || t[1631].st === 2) return ctx.reply({ m: 0 }, "91_15");
    let roll = Math.random() * ANNIV_WHEEL.reduce((n, [, w]) => n + w, 0);
    let m = 1;
    for (const [v, w] of ANNIV_WHEEL) {
      if ((roll -= w) < 0) {
        m = v;
        break;
      }
    }
    rec.saluqiGift = m;
    const out = payReward(rec, { score: 666 * m, petExp: 888 * m, items: { "2": { 67: m, 61: m } } });
    await save(rec);
    for (const [c, b] of out) ctx.reply(b, c);
    ctx.reply({ m }, "91_15");
  });

  // 坐骑 (the rebuilt pet/petride; PetClient2): 54_12 {pmId, cId} ride, 54_20 {} get off, 54_11 {pmId}
  // train. The 34 亚比 of the 2013 PetRideInfosMap and the 37 the later one adds up to 2395
  // (race: [ride clothes, speed, level]); only a 蓝宝骑士 rides. The ride clothes join the worn
  // ones in the "avatar" user variable while riding (not saved: a new login walks), and the
  // way of moving is the "ms" user variable the 2013 SocketClient tells as onMovingStateChanged
  // ("ride;<speed>", "walk"), with which every client plays the rider's riding rows.
  const RIDE: Record<number, [number, number, number]> = {
    30: [10049, 1.2, 36], 45: [10047, 1.3, 36], 105: [10048, 1.2, 40], 141: [10051, 1.2, 36], 278: [10052, 1.5, 40], 138: [10050, 1.2, 36],
    198: [10053, 1.3, 36], 300: [10054, 1.2, 36], 189: [10055, 1.2, 40], 299: [10056, 1.3, 40], 153: [10057, 1.2, 40], 24: [10058, 1.2, 32],
    90: [10059, 1.3, 40], 481: [10060, 1.3, 40], 506: [10061, 1.5, 1], 290: [10062, 1.6, 40], 493: [10063, 1.3, 40], 391: [10064, 1.3, 40],
    388: [10065, 1.4, 40], 75: [10066, 1.25, 40], 215: [10067, 1.3, 40], 111: [10068, 1.3, 40], 624: [10069, 1.3, 40], 653: [10070, 1.4, 40],
    654: [10071, 1.3, 36], 741: [10072, 1.3, 40], 775: [10073, 1.3, 40], 794: [10074, 1.5, 40], 180: [10075, 1.3, 40], 838: [10076, 1.4, 40],
    1082: [10077, 1.4, 40], 1126: [10078, 1.4, 40], 1240: [10079, 1.3, 40], 1356: [10080, 1.3, 40],
    // The later client's 坐骑 up to 1651 (the revival's 亚比 go that far: the 工具箱).
    1101: [10089, 1.5, 40], 1122: [10087, 1.5, 42], 1350: [10086, 1.5, 40], 1423: [10083, 1.3, 40], 1426: [10088, 1.5, 40],
    1430: [10081, 1.3, 40], 1448: [10082, 1.3, 40], 1461: [10084, 1.3, 40], 1599: [10085, 1.3, 40],
    // And those of the 亚比 to 2395 and their 超系 forms (the later PetRideInfosMap; the first form of
    // 天极鲸, 苍翼弑龙 and 帝皇真龙, whose second came with a ride card).
    1746: [10090, 1.5, 40], 1777: [10091, 1.5, 40], 1788: [10092, 1.5, 40], 1805: [10093, 1.5, 40], 1824: [10094, 1.5, 20],
    1825: [10094, 1.5, 40], 1860: [10095, 1.5, 40], 1872: [10096, 1.5, 20], 1873: [10096, 1.5, 40], 1871: [10097, 1.5, 40],
    1965: [10097, 1.5, 40], 1905: [10098, 1.5, 40], 1909: [10099, 4, 40], 1869: [10100, 1.5, 40], 1985: [10101, 1.5, 40],
    1990: [10102, 1.5, 40], 2038: [10103, 1.5, 40], 2045: [10104, 1.5, 40], 2054: [10105, 1.5, 40], 2076: [10107, 1.5, 40],
    2150: [10108, 1.5, 40], 2175: [10109, 4, 40], 2226: [10110, 1.5, 40], 2296: [10113, 1.5, 40], 2314: [10114, 1.5, 40],
    2374: [10115, 1.5, 40], 2387: [10116, 1.5, 40], 2531: [10118, 1.5, 40],
  };
  const riding = new Map<string, { pmId: number; cloth: number }>();
  const wornWithRide = (rec: UserRecord) => {
    const r = riding.get(rec.name);
    return r ? `${rec.avatar};${r.cloth}` : (rec.avatar ?? "");
  };
  world.xt("PetExtension.54_12", async (ctx) => {
    const rec = await me(ctx);
    const pet = (rec.pets ?? []).find((p) => p.id === (Number(ctx.params.pmId) | 0));
    const ride = pet ? RIDE[pet.race] : undefined;
    if (!pet || !ride) return ctx.reply({ succ: false, msg: "这只亚比还不能骑乘哦！" }, "54_12");
    if (!rec.vip && !((rec.rideTrial ?? 0) > emu.clock.now().getTime())) return ctx.reply({ succ: false, msg: "只有蓝宝骑士才能骑乘亚比哦！" }, "54_12");
    if (pet.level < ride[2]) return ctx.reply({ succ: false, msg: `要到${ride[2]}级才能骑乘哦！` }, "54_12");
    riding.set(rec.name, { pmId: pet.id, cloth: ride[0] });
    world.setUserVars(ctx.session, { avatar: wornWithRide(rec), c: wornWithRide(rec), ms: `ride;${ride[1]}` });
    ctx.reply({ succ: true, pmId: pet.id, cId: ride[0], sp: ride[1] }, "54_12");
  });
  world.xt("PetExtension.54_20", async (ctx) => {
    const rec = await me(ctx);
    riding.delete(rec.name);
    world.setUserVars(ctx.session, { avatar: rec.avatar, c: rec.avatar, ms: "walk" });
    ctx.reply({ succ: true }, "54_20");
  });
  world.xt("PetExtension.54_11", async (ctx) => ctx.reply({ succ: true, pmId: Number(ctx.params.pmId) | 0 }, "54_11"));

  // 纯白之翼的信念 (taskext/task1652): when its reward panel closes, a 蓝宝骑士 asks for 修普 (190),
  // once: SundriesExtension 70_52 {} -> 70_52 {bn} (the client then shows the 修普 egg).
  world.xt("SundriesExtension.70_52", async (ctx) => {
    const rec = await me(ctx);
    const r = rec as UserRecord & { gifts?: string[] };
    if (!rec.vip || rec.tasks?.["1652"]?.st !== 1 || (r.gifts ?? []).includes("1652")) return ctx.reply({}, "70_52");
    (r.gifts ??= []).push("1652");
    const msgs = await givePetTo(rec, 190, 1);
    await save(rec);
    for (const [cmd, body] of msgs) ctx.reply(body, cmd);
    ctx.reply({ bn: 1 }, "70_52");
  });

  installHouse(world, {
    me,
    find: (name) => userRecord(emu, name),
    save: (o) => save(o as UserRecord),
    visits: {
      get: (id) => emu.store.get<Visits>(`visits/${id}`),
      set: (id, v) => emu.store.set(`visits/${id}`, v),
      nameOf: (id) => emu.store.get<string>(`uid/${id}`),
    },
    now: () => emu.clock.now().getTime(),
  });

  // 我的荣誉 (the 徽章 of honour/honour_res): honour.ts.
  installHonour(world, { find: (name) => userRecord(emu, name) });

  // 念之塔 (黑暗念之塔): thinktower.ts.
  installThinkTower(world, {
    me,
    save: (o) => save(o as UserRecord),
    today,
  });

  // 黑暗三连星 (黑暗星穴) and 魔将挑战 (深渊之门): sevenstar.ts.
  installSevenStar(world, {
    me,
    save: (o) => save(o as UserRecord),
    today,
    now: () => emu.clock.now().getTime(),
  });

  // 修罗, 凯撒 and 召唤奇灵王 (奇灵神树): kingbosses.ts.
  installKingBosses(world, {
    me,
    save: (o) => save(o as UserRecord),
    today,
    now: () => emu.clock.now().getTime(),
  });

  // 武神大陆: fightking.ts.
  installFightKing(world, {
    me,
    save: (o) => save(o as UserRecord),
    today,
    now: () => emu.clock.now().getTime(),
  });

  // The story quests' fights with a character's team (54_22 types 17, 48 and 21): questfights.ts.
  installQuestFights(world);

  // 天空之神, 施瓦辛格, 波塞冬 and 魔龙之战: godbosses.ts.
  installGodBosses(world, {
    me,
    save: (o) => save(o as UserRecord),
    today,
  });

  // 终极神殿: 幻极's 召唤 and 挑战, 签到得小幻 (finaltemple.ts).
  installFinalTemple(world, {
    me,
    save: (o) => save(o as UserRecord),
    today,
    tables,
    petNow: (o, t, race, level) => {
      const rec = o as UserRecord;
      if (!speciesOf(t, race)) return [];
      const pet = newPet(rec, t, race, level, today());
      if ((rec.pets ??= []).length < 6) {
        rec.pets.push(pet);
        return [["2201", { pm: detailOf(pet, rec, t) }]];
      }
      (rec.storage ??= []).push(pet);
      return [];
    },
  });

  // 狼王 and 夜王 (白灵圣殿's 魂塔顶端): wnking.ts.
  installWnKing(world, {
    me,
    save: (o) => save(o as UserRecord),
    today,
  });

  // The 家园's bar and its 友谊留言板: garden.ts.
  installGarden(world, {
    me,
    find: (name) => userRecord(emu, name),
    save: (o) => save(o as UserRecord),
    nameOf: (id) => emu.store.get<string>(`uid/${id}`),
    visits: async (id) => (await emu.store.get<Visits>(`visits/${id}`))?.count ?? 0,
    board: {
      get: (id) => emu.store.get<Board>(`board/${id}`),
      set: (id, b) => emu.store.set(`board/${id}`, b),
    },
    now: () => emu.clock.now().getTime(),
  });

  installPlants(world, {
    me,
    find: (name) => userRecord(emu, name),
    save: (o) => save(o as UserRecord),
    now: () => emu.clock.now().getTime(),
    // The 亚比 the owner 展示 (the 亚比仓库's, pets.ts revival_show): the garden shows it.
    shown: async (o) => {
      const r = o as UserRecord;
      const p = r.showPet ? [...(r.pets ?? []), ...(r.storage ?? [])].find((x) => x.id === r.showPet) : undefined;
      return p ? { i: p.id, r: p.race, lv: p.level, nm: p.nick || nameOf(await tables(), p.race) } : null;
    },
  });

  // The 沙盒's mods: their 亚比, gifts and saved data (mods.ts).
  installMods(world, {
    load: async (ctx) => (await me(ctx)) as UserRecord & ModRec,
    save: (o) => save(o),
    tables,
    today,
    gifts: toolbox,
    isItem: async (id) => Object.hasOwn((await table())["2"] ?? {}, String(id)),
    maxHp: (pet, t) => maxHpOf(pet, t),
    follow: (ctx, rec, pet) => {
      world.setUserVars(ctx.session, { p: pet ? followVar(pet) : NO_FOLLOW });
      if (pet) ctx.broadcast({ name: rec.name, pRId: pet.race, pVId: pet.race, pId: pet.id, dr: "", ind: "", indLv: 0 }, "54_8", true);
      else ctx.broadcast({ name: rec.name }, "54_9", true);
    },
  });

  // 亚比融合 and 天赋启迪 (亚比研究中心): yabistudy.ts.
  const labDeps: LabDeps<UserRecord & LabRec> = {
    load: async (ctx) => (await me(ctx)) as UserRecord & LabRec,
    save: (o) => save(o),
    now: () => emu.clock.now().getTime(),
    today,
    tables,
    get: (k) => emu.store.get(k),
    set: (k, v) => emu.store.set(k, v),
    update: (k, f) => updateShared(emu, k, f),
  };
  installYabiStudy(world, labDeps);

  installEggs(world, {
    me,
    save: (o) => save(o as UserRecord),
    now: () => emu.clock.now().getTime(),
    hatchPet: async (o, race, level) => {
      const pet = newPet(o as UserRecord, await tables(), race, level, today());
      ((o as UserRecord).storage ??= []).push(pet);
      return pet.id;
    },
    fuse: {
      state: (o, st) => fuseState(o as UserRecord & LabRec, st, labDeps),
      collect: (o, id) => fuseCollect(o as UserRecord & LabRec, id),
    },
  });

  installZoo(world, {
    me,
    save: (o) => save(o as UserRecord),
    now: () => emu.clock.now().getTime(),
    byName: (name) => userRecord(emu, name),
    givePet: async (o, race) => {
      const t = await tables();
      if (!t.species[String(race)]) return undefined;
      const pet = newPet(o as UserRecord, t, race, 1, today());
      ((o as UserRecord).storage ??= []).push(pet);
      return t.species[String(race)].n;
    },
  });

  // 酷跑星世界 (game/parkour, HolidayExtension ActKuPaoStarWorld_*): its 金币 are the 晶币; the
  // list of the best runs is kept for everyone under parkour/board.
  installParkour(world, {
    load: me,
    free: toolbox,
    save: (o) => save(o as UserRecord),
    today,
    now: () => emu.clock.now().getTime(),
    board: {
      get: async () => (await emu.store.get<ParkourRankRow[]>("parkour/board")) ?? [],
      set: (rows) => emu.store.set("parkour/board", rows),
      update: (f) => updateShared<ParkourRankRow[]>(emu, "parkour/board", (rows) => f(rows ?? [])),
    },
  });

  // 斑比向前冲 (game/ninja/ninjarush; UserGameExtension 89_bb1 / 89_bb2) and 极限轰炸 (game/limitbomb;
  // 89_18 … 89_23, its 排行榜 kept for everyone under limitbomb/board): minigames.ts.
  installMiniGames(world, {
    load: me,
    save: (o) => save(o as UserRecord),
    now: () => emu.clock.now().getTime(),
    pets: tables,
    board: {
      get: async () => (await emu.store.get<LimitBombRow[]>("limitbomb/board")) ?? [],
      set: (rows) => emu.store.set("limitbomb/board", rows),
      update: (f) => updateShared<LimitBombRow[]>(emu, "limitbomb/board", (rows) => f(rows ?? [])),
    },
  });
  // The activities of the 2012 story planets (摩么卡, 亚伦, 巨锁石灵, 达黑黑, 白京京, 卡索, 阿莫, 波波嘟, 独角兽): planetacts.ts.
  installPlanetActs(world, {
    load: me,
    find: (name) => userRecord(emu, name),
    save: (o) => save(o as UserRecord),
    tables,
    now: () => emu.clock.now().getTime(),
    today,
    givePet: (o, race, level) => givePetTo(o as UserRecord, race, level),
  });
  // 星辉之城's trials of 2013 (火星诺, 水星诺, 数码星诺): starshine.ts.
  installStarshine(world, { load: me, save: (o) => save(o as UserRecord), tables, today });
  // 星辉之城's 星诺 of March 2013 after those (圣灵, 木, 机械, 电, 冰; 太阳 and 月亮): xingnuo.ts.
  installXingNuo(world, { load: me, save: (o) => save(o as UserRecord), tables, today, now: () => emu.clock.now().getTime() });
  // 天启之心's quests' 光明 / 黑暗 scale: laterquests.ts.
  installLaterQuests(world, { load: me, save: (o) => save(o as UserRecord) });
  // 天界十二宫's 天神 and 试炼: zodiac.ts.
  installZodiac(world, { load: me, save: (o) => save(o as UserRecord), tables, today, now: () => emu.clock.now().getTime() });
  // 亚希国's 剑圣太白, 人鱼国亲卫队, 贝克多芬 and 音弗欢乐颂: yaxi.ts.
  installYaxi(world, { load: me, save: (o) => save(o as UserRecord), tables, now: () => emu.clock.now().getTime(), givePet: (o, race, level) => givePetTo(o as UserRecord, race, level), today });
  // 麻吉号's 斑比 and bosses (战武罗德, 钢炮奥斯卡, 旋风桑吉): majicorsair.ts.
  installMajiCorsair(world, { load: me, save: (o) => save(o as UserRecord), today, tables, now: () => emu.clock.now().getTime() });
  installNewHeroKing(world, { load: me, save: (o) => save(o as UserRecord), today, tables, now: () => emu.clock.now().getTime() });
  installTaolesi(world, { load: me, save: (o) => save(o as UserRecord), today, tables });
  installChildsDay(world, { load: me, save: (o) => save(o as UserRecord), today });
  installMagicCube(world, { load: me, save: (o) => save(o as UserRecord), tables, wild });
  installPowerFight(world, { load: me, save: (o) => save(o as UserRecord), today, tables, get: (k) => emu.store.get(k), update: (k, f) => updateShared(emu, k, f) });
  // The 亚比协会 (TrainingExtension cm1024_*) and the other 协会's memberships (AvocationExtension 69_2): unions.ts.
  installUnions(world, { load: me, save: (o) => save(o as UserRecord), today, tables, get: (k) => emu.store.get(k), update: (k, f) => updateShared(emu, k, f),
    givePet: (o, race) => givePetTo(o as UserRecord, race, 1) });
  installMSeven(world, { load: me, save: (o) => save(o as UserRecord), today, tables, now: () => emu.clock.now().getTime() });
  installLightGym(world, {
    load: me, save: (o) => save(o as UserRecord), today, tables, now: () => emu.clock.now().getTime(),
    get: (k) => emu.store.get(k), update: (k, f) => updateShared(emu, k, f),
    givePet: (o, race, level) => givePetTo(o as UserRecord, race, level),
  });
  // The 奥拉周刊's page games (找不同, 涂色, 猜一猜): weeklygames.ts.
  installWeeklyGames(world, { load: me, save: (o) => save(o as UserRecord), tables });
  // 幻象格杀者 (September 2013, 主题公园): casekill.ts.
  installCaseKill(world, { load: me, save: (o) => save(o as UserRecord), today });
  // 魔戒邪灵 (April and September 2013, 魔戒大殿): xieling.ts.
  installXieLing(world, { load: me, save: (o) => save(o as UserRecord), today });
  // 莓子的机关大作战 (July 2014, 天启神界): meizi.ts.
  installMeiZi(world, { load: me, save: (o) => save(o as UserRecord), today });
  // 黑翼社's 道馆 (瞳术道馆 and 纵星道馆, November 2013): blackwing.ts.
  installBlackWing(world, {
    load: me, save: (o) => save(o as UserRecord), today, tables, now: () => emu.clock.now().getTime(),
    get: (k) => emu.store.get(k), update: (k, f) => updateShared(emu, k, f),
    givePet: (o, race, level) => givePetTo(o as UserRecord, race, level),
  });
  // 神兵浮岛's 神兵合体 (July 2013: 小盾, 圣盾, 小奇凌, 圣盾奇凌王): godice.ts.
  installGodice(world, {
    load: me, save: (o) => save(o as UserRecord), today, tables,
    givePet: (o, race, level) => givePetTo(o as UserRecord, race, level),
  });
  // 时空要塞's activities of April 2014 (裂空菲洛, 菲洛的迷阵, 乐酷乐酷, 暗影匣, 帝夜奇纳): macross.ts.
  installMacross(world, { load: me, save: (o) => save(o as UserRecord), today, tables, now: () => emu.clock.now().getTime() });
  // 云空之国's activities of 2014 (盼达博士的心愿, 斗士豪达, 数码迷城大冒险, 艾恩皇子的复国之路, the 艾恩): holyarea.ts.
  installHolyarea(world, {
    load: me, save: (o) => save(o as UserRecord), today, tables, now: () => emu.clock.now().getTime(),
    givePet: (o, race, level, adjust) => givePetTo(o as UserRecord, race, level, adjust),
  });
  // 天启神界's 天启七星 (July–September 2014: 贪狼 … 瑶光): apocstars.ts.
  installApocStars(world, { load: me, save: (o) => save(o as UserRecord), today, tables, now: () => emu.clock.now().getTime() });
  // 天启神界's 天启四皇 (August–September 2014: the hub, 白皇挑战, 龙皇挑战): sihuang.ts.
  installSihuang(world, { load: me, save: (o) => save(o as UserRecord), today, tables, now: () => emu.clock.now().getTime() });
  // 龙魂经验迷宫 (August 2014): dragonmaze.ts.
  installDragonMaze(world, { load: me, save: (o) => save(o as UserRecord), today, tables });
  // 辉刃艾恩！神兵合体！ (May 2014, 荒之雪原): hrae.ts.
  installHrae(world, { load: me, save: (o) => save(o as UserRecord), today, tables });
  // 天极之岛's 圣域剑地 and 圣域大乱斗 (May 2014; 圣域大乱斗's list kept for everyone under holymelee/board).
  installShengYuJianDi(world, { load: me, save: (o) => save(o as UserRecord), today });
  // 黑翼社's 轰鸣道馆 (November 2013): 雷霆挑战, 万钧挑战 (and 轰鸣之力, a team's), 莫奈向前冲, 莫奈的强者之路.
  installHongMing(world, {
    load: me, save: (o) => save(o as UserRecord), today, tables, now: () => emu.clock.now().getTime(),
    teamOf: (name) => social?.teamOf(name),
    givePet: (o, race, level, adjust) => givePetTo(o as UserRecord, race, level, adjust),
  });
  installHolyMelee(world, {
    load: me,
    save: (o) => save(o as UserRecord),
    today,
    tables,
    board: {
      get: async () => (await emu.store.get<HolyMeleeRow[]>("holymelee/board")) ?? [],
      update: (f) => updateShared<HolyMeleeRow[]>(emu, "holymelee/board", (rows) => f(rows ?? [])),
    },
  });
  // 深海秘境's 小黑快跳, 球球小黑奇妙冒险 and 骇客小黑数字迷阵 (June 2014; 2048模式's list kept for everyone
  // under numbermaze/board): deepsea.ts.
  installDeepSea(world, {
    load: me,
    save: (o) => save(o as UserRecord),
    today,
    now: () => emu.clock.now().getTime(),
    tables,
    board: {
      get: async () => (await emu.store.get<NumberMazeRow[]>("numbermaze/board")) ?? [],
      update: (f) => updateShared<NumberMazeRow[]>(emu, "numbermaze/board", (rows) => f(rows ?? [])),
    },
  });
  // 七天奇迹·复活神武月 (August–September 2014): relivemoon.ts.
  installReliveMoon(world, { load: me, save: (o) => save(o as UserRecord), today, now: () => emu.clock.now().getTime() });
  // The world map's 功能 of places (神奇摇摇树, 骑士王座, 星愿气球, 爱心协会 …): areafuncs.ts.
  installAreaFuncs(world, {
    load: async (ctx) => (await me(ctx)) as UserRecord & AreaRec,
    save: (o) => save(o as UserRecord),
    today,
    now: () => emu.clock.now().getTime(),
    get: (k) => emu.store.get(k),
    set: (k, v) => emu.store.set(k, v),
    update: (k, f) => updateShared(emu, k, f),
    pets: tables,
  });
  // 亚比超进化 (the 超进化机, pet/superevolution): the same 54e_1, for the 亚比 that have a fourth form.
  installSuperEvo(world, { load: me, save: (o) => save(o as UserRecord), tables });
  // The reward exchanges of 黑星堡垒 and the 四大副本 (57_8), and 尤亚's evolution (54e_1): exchanges.ts.
  installExchanges(world, { load: me, save: (o) => save(o as UserRecord), tables, givePet: (o, race, level) => givePetTo(o as UserRecord, race, level) });
  // 朱雀神殿's 修炼台 (54e_1), 赤羽神功秘籍 (54e_5), 忍术修炼's 赤羽卷轴 and its 兑换 (57_8): redfeather.ts.
  installRedFeather(world, { load: me, save: (o) => save(o as UserRecord), tables });
  // 上古神殿's 龙族力量 (2011: 敖光's 小龙人, the 龙泉杯, the 龙族战将's evolutions and skills): greendragon.ts.
  // After redfeather.ts: its 54e_1 and 54e_5 pass on what they do not answer.
  installGreenDragon(world, { load: me, save: (o) => save(o as UserRecord), tables, today });
  // 神龙使领取 (November 2012: a 蓝宝石's three 神龙使 eggs): vipdragons.ts.
  installVipDragons(world, { load: me, save: (o) => save(o as UserRecord) });
  // 万王史诗 (2014, 蓝宝乐园): a 圣王 a month for 蓝宝石: kingepic.ts.
  installKingEpic(world, { load: me, save: (o) => save(o as UserRecord) });
  // 生肖乐园 (2012–13): its 生肖亚比 caught by who owns their suits: zodiacpark.ts.
  installZodiacPark(world);
  // 千年瑞兽 (新春, February 2013: its three trials and 召唤瑞兽): ruishou.ts.
  installRuiShou(world, { load: me, save: (o) => save(o as UserRecord) });
  // 皮卡与小佐 (October 2013, 奥拉之树): 卡卡修的超级试炼 and 佐罗门伙伴的试炼.
  installPikaZuo(world, { load: me, save: (o) => save(o as UserRecord), tables, today, teamOf: (name) => social?.teamOf(name) });
  // 十二星座绝版回归 and 星座之王——厉轰王 (September 2013, 神宠殿堂).
  installConstellation(world, { load: me, save: (o) => save(o as UserRecord), tables, today, now: () => emu.clock.now().getTime() });
  // 三国群英会—觉醒吧！卧龙诸葛 (October 2013, 卧龙岗).
  installSanguo2(world, { load: me, save: (o) => save(o as UserRecord), tables, today });
  // 三国群英会—人中吕布，马中赤兔 (October 2013, 卧龙岗 too).
  installSanguo1(world, { load: me, save: (o) => save(o as UserRecord), teamOf: (name) => social?.teamOf(name) });
  // 创世星灵 (March 2014, 加比星's 洪荒大陆).
  installCreateWorld(world, { load: me, save: (o) => save(o as UserRecord), today, teamOf: (name) => social?.teamOf(name) });
  // 风暴龙 (April 2014, 斗魂空间's 环宇核心).
  installStormDragon(world, { load: me, save: (o) => save(o as UserRecord), tables, today });
  // 龙刃 (December 2013, 光翼联盟's room): 神兵合体 of 帝刃 and 七星神龙.
  installLongRen(world, { load: me, save: (o) => save(o as UserRecord), tables, today });
  // 绝版狂欢 (July 2013, 欢乐岛): 飞飞龙 and five more 绝版亚比 for food.
  installOutOfPrint(world, { load: me, save: (o) => save(o as UserRecord), today, now: () => emu.clock.now().getTime() });
  // 神龙重现's 七星神龙 (August 2013, 盘龙池).
  installSevenDragon(world, { load: me, save: (o) => save(o as UserRecord) });
  // 时空巨龙 (June 2014, 深海秘境).
  installSpacetimeDragon(world, { load: me, save: (o) => save(o as UserRecord), tables, today });
  // 地盘争夺赛 (January 2013; its game game/zillionaire2): domain.ts.
  installDomain(world, { load: me, save: (o) => save(o as UserRecord), today, now: () => emu.clock.now().getTime() });
  // 达斯特要塞's rooms (奥拉大战, 2011): aolafight.ts.
  installAolaFight(world, {
    load: me,
    save: (o) => save(o as UserRecord),
    tables,
    today,
    // 扑朔迷离的地图 (973): the 实验室用品 cupboard is the quest's while 974–976 are being done.
    questBusy: (o, id) => id === 2 && [974, 975, 976].some((s) => isDoing(o as UserRecord, s)),
  });
  // 密语魔法教室's 魔法脆脆多 (July 2013; its game game/magicccd): magicclass.ts.
  installMagicClass(world, { load: me, save: (o) => save(o as UserRecord), today, now: () => emu.clock.now().getTime() });
  // 双生王国's 双生机甲 (January 2014; its 兑换 of 57_8): twinmecha.ts.
  installTwinMecha(world, { load: me, save: (o) => save(o as UserRecord), today });
  // 双生进化 (January 2014): 双生觉醒 and 双生合体, doublelive.ts.
  installDoubleLive(world, { load: me, save: (o) => save(o as UserRecord), today, tables });
  // 奥天超合体 (June 2014): aotiansuper.ts.
  installAotianSuper(world, { load: me, save: (o) => save(o as UserRecord), today, tables });
  // 黑炎龙 (January 2013, 夜影之渊; its panel of 2015): blackdragon.ts.
  installBlackDragon(world, { load: me, save: (o) => save(o as UserRecord) });
  // 四大灵兽 (the re-run of September 2013 on the panels of 2012): fourbeasts.ts.
  installFourBeasts(world, { load: me, save: (o) => save(o as UserRecord) });
  // 雪人村落's 雪地探宝 and 雪人跳舞's 魔力星星, 雪人祭坛's 召唤英雄亚比 (2012): snowvillage.ts.
  installSnowVillage(world, { load: me, save: (o) => save(o as UserRecord), rng: Math.random, givePet: (o, race, level) => givePetTo(o as UserRecord, race, level) });
  // 伊乐's 六龙试炼 (December 2013; 圣·天伊's 获得伊乐): yile.ts.
  installYile(world, { load: me, save: (o) => save(o as UserRecord), today });
  // 灵兽宫主——苍穹圣龙 (March 2013): lingshou.ts.
  installLingShou(world, { load: me, save: (o) => save(o as UserRecord), today });
  // 火之道馆, 木之道馆, 水之道馆 (July 2013): 火焰漩涡, 幻木迷宫, 冰晶巨塔, the 神兵, 奖励兑换 and 英雄排行榜 (its board
  // kept for everyone under herotower/board): herotower.ts.
  installHeroTower(world, {
    load: me,
    save: (o) => save(o as UserRecord),
    today,
    now: () => emu.clock.now().getTime(),
    tables,
    givePet: (o, race, level) => givePetTo(o as UserRecord, race, level),
    board: {
      get: async () => (await emu.store.get<HeroTowerRow[]>("herotower/board")) ?? [],
      update: (f) => updateShared<HeroTowerRow[]>(emu, "herotower/board", (rows) => f(rows ?? [])),
    },
  });
  // 光翼联盟's 光翼大联盟 (December 2013; the 排行榜 kept for everyone under alliance/board): alliance.ts.
  installAlliance(world, {
    load: me,
    save: (o) => save(o as UserRecord),
    today,
    now: () => emu.clock.now().getTime(),
    tables,
    givePet: (o, race, level) => givePetTo(o as UserRecord, race, level),
    board: {
      get: async () => (await emu.store.get<AllianceRow[]>("alliance/board")) ?? [],
      update: (f) => updateShared<AllianceRow[]>(emu, "alliance/board", (rows) => f(rows ?? [])),
    },
  });
  // 光翼联盟's 训练师公会 (December 2013): trainer.ts.
  installTrainer(world, {
    load: me,
    save: (o) => save(o as UserRecord),
    today,
    now: () => emu.clock.now().getTime(),
    tables,
    board: {
      get: async () => (await emu.store.get<AllianceRow[]>("alliance/board")) ?? [],
      update: (f) => updateShared<AllianceRow[]>(emu, "alliance/board", (rows) => f(rows ?? [])),
    },
  });
  // 光翼联盟's 炼金师公会 (December 2013): alchemist.ts.
  installAlchemist(world, {
    load: me,
    save: (o) => save(o as UserRecord),
    today,
    now: () => emu.clock.now().getTime(),
    tables,
    givePet: (o, race, level) => givePetTo(o as UserRecord, race, level),
    board: {
      get: async () => (await emu.store.get<AllianceRow[]>("alliance/board")) ?? [],
      update: (f) => updateShared<AllianceRow[]>(emu, "alliance/board", (rows) => f(rows ?? [])),
    },
  });
  // 光翼联盟's 战斗力号 (December 2013 – March 2014): its 经验舱 and 天赋舱 (the 天赋 lists kept for everyone), combat.ts.
  installCombat(world, {
    load: me,
    save: (o) => save(o as UserRecord),
    today,
    now: () => emu.clock.now().getTime(),
    tables,
    top: {
      get: async () => (await emu.store.get<{ top: string[]; top2: string[] }>("combat/genius-top")) ?? { top: [], top2: [] },
      update: (f) => updateShared<{ top: string[]; top2: string[] }>(emu, "combat/genius-top", (t) => f(t ?? { top: [], top2: [] })),
    },
  });
  // 勇士之塔 (试炼平台) and 英雄之塔 (挑战平台), August 2013: their layers, gifts and 亚比, battletower.ts.
  installBattleTower(world, {
    load: me,
    save: (o) => save(o as UserRecord),
    today,
    tables,
    givePet: (o, race, level) => givePetTo(o as UserRecord, race, level),
  });
  // 王者之塔 (王者之域, October 2013): its 极速模式, 兑换 and 排行榜 (kept for everyone), kingtower.ts.
  installKingTower(world, {
    load: me,
    save: (o) => save(o as UserRecord),
    today,
    now: () => emu.clock.now().getTime(),
    board: {
      get: async () => (await emu.store.get<KingTowerRow[]>("kingtower/board")) ?? [],
      update: (f) => updateShared<KingTowerRow[]>(emu, "kingtower/board", (rows) => f(rows ?? [])),
    },
  });
  // 潜能试炼场 (王者之域, October 2013): its three 试炼, 通关奖励 and 排行 (kept for everyone), potentialfield.ts.
  installPotentialField(world, {
    load: me,
    save: (o) => save(o as UserRecord),
    board: {
      get: async () => (await emu.store.get<PotentialFieldRow[]>("potentialfield/board")) ?? [],
      update: (f) => updateShared<PotentialFieldRow[]>(emu, "potentialfield/board", (rows) => f(rows ?? [])),
    },
  });
  // 勇者之路 (试炼平台, March 2014): its first chapter's seven 领主, their 宝藏 and 亚比蛋, 勇者宝箱, wayofwarrior.ts.
  installWayOfWarrior(world, { load: me, save: (o) => save(o as UserRecord), givePet: (o, race, level, adjust) => givePetTo(o as UserRecord, race, level, adjust) });
  // 伢牙乐龙年大庙会 (伢牙乐大庙会, February 2012): its small tasks, 转盘 and 伢牙保卫战 (the room's teeth), yayale.ts.
  installYayale(world, {
    load: me,
    find: (name) => userRecord(emu, name),
    save: (o) => save(o as UserRecord),
    tables,
    today,
  });
  // QQ星酸牛奶飞行棋 (QQ星酸牛奶乐园, 2011): its tables, the game and its 电脑 players, planechess.ts.
  installPlaneChess(world, { find: (name) => userRecord(emu, name), save: (o) => save(o as UserRecord) });
  // 模拟对战 (挑战平台's 模拟空间, 2011–2013): LabExtension 102-*, the battles of type 1024, its 排行榜 (kept for everyone), virtualfight.ts.
  installVirtualFight(world, {
    load: me,
    save: (o) => save(o as UserRecord),
    tables,
    today,
    now: () => emu.clock.now().getTime(),
    board: {
      get: async () => (await emu.store.get<VirtualFightRow[]>("virtualfight/board")) ?? [],
      update: (f) => updateShared<VirtualFightRow[]>(emu, "virtualfight/board", (rows) => f(rows ?? [])),
    },
  });
  // 大战！星空间 (试炼平台, April 2014): its 30 floors, 强化, boxes and 排行榜 (kept for everyone), fightxspace.ts.
  installFightXSpace(world, {
    load: me,
    save: (o) => save(o as UserRecord),
    today,
    tables,
    top: {
      get: async () => (await emu.store.get<XSpaceRow[]>("fightxspace/top")) ?? [],
      update: (f) => updateShared<XSpaceRow[]>(emu, "fightxspace/top", (rows) => f(rows ?? [])),
    },
  });
  // 无双神兵塔 (挑战平台, August 2013): 盾之塔, 刃之塔, their 亚比, 神兵合体 and the 神兵守护, weapontower.ts.
  installWeaponTower(world, { load: me, save: (o) => save(o as UserRecord), today, now: () => emu.clock.now().getTime(), tables });
  // 光翼联盟's 联盟挑战回归 (December 2013): 夜兰, 啸天侠 and 帝刃的净化, leaguechallenge.ts.
  installLeagueChallenge(world, { load: me, save: (o) => save(o as UserRecord), today });
  // 永夜三巨头 (February 2013, again November 2013): yongye.ts.
  installYongYe(world, { load: me, save: (o) => save(o as UserRecord) });
  // 炼狱战狮 and 炼狱狮王 (April 2013, again September 2013): lion.ts.
  installLion(world, { load: me, save: (o) => save(o as UserRecord), tables, now: () => emu.clock.now().getTime() });
  // 希望之神—奥天 (August 2013): aotian.ts.
  installAotian(world, { load: me, save: (o) => save(o as UserRecord) });
  // 海盗王的试炼 (蒙奇 / 王者蒙奇, May 2013): hdwdsl.ts.
  installHdwdsl(world, {
    load: me, save: (o) => save(o as UserRecord), tables, today, dev: opts.dev,
    givePet: (o, race, level, adjust) => givePetTo(o as UserRecord, race, level, adjust),
  });
  // 宇宙海盗王 (May 2013): pirateking.ts.
  installPirateKing(world, { load: me, save: (o) => save(o as UserRecord), tables, today });
  // 重生的星瞬 (幻尊星瞬, October 2014): rebornstar.ts.
  installRebornStar(world, {
    load: me, save: (o) => save(o as UserRecord), tables, today,
    givePet: (o, race, level, adjust) => givePetTo(o as UserRecord, race, level, adjust),
  });
  // 究极天天 (31 October 2014): 鸣天's 试炼 and 梵天, jiujitiantian.ts.
  installJiuJiTianTian(world, { load: me, save: (o) => save(o as UserRecord), tables, today });
  // 翼龙之子—夜羽银风 (February 2014): 银风之力 and 夜羽银风, silverwind.ts.
  installSilverWind(world, { load: me, save: (o) => save(o as UserRecord), today });
  // 天羽凌风 (February 2014): 凌风, 圣羽凌风 and 凌风·翼龙态, tianyulingfeng.ts.
  installTianYuLingFeng(world, { load: me, save: (o) => save(o as UserRecord), today });
  // 炎龙之子——炎·阳！ (September 2013): yanyang.ts.
  installYanYang(world, { load: me, save: (o) => save(o as UserRecord) });
  // 影龙之子——帝卡降临 (October 2013): kapite.ts.
  installKapite(world, { load: me, save: (o) => save(o as UserRecord), today, now: () => emu.clock.now().getTime() });
  // 冰龙之子——冰罗皇 (December 2013): duoduoluo.ts.
  installDuoduoluo(world, { load: me, save: (o) => save(o as UserRecord), today, now: () => emu.clock.now().getTime() });
  // 光龙之子——圣·天伊 (January 2014): lightdragon.ts.
  installLightDragon(world, { load: me, save: (o) => save(o as UserRecord), today, now: () => emu.clock.now().getTime(), rng: Math.random });
  // 时钟大殿's three clocks and 泽秒's 进化 into 泽时: clockstar.ts.
  installClockStar(world, { load: me, save: (o) => save(o as UserRecord), tables, now: () => emu.clock.now().getTime() });

  // 黑星堡垒 (viparena, VipArenaClient, VipTowerExtension): the floors one has reached and passed
  // (VipArenaLevelManager). Floor n is reached on entering its first room (viparena1, 4, 7) and
  // passed by beating its boss; the next one opens once the last is passed.
  //   84_1 {} -> {fl, ps}   84_2 {fl} -> {res, fl}   84_3 {rm} -> {rm: "race:lv:cc#…"}   84_4 {fl} -> {res, fl}
  // The rooms' roaming 亚比 (84_3) are lost with the 2013 server, and the era client places
  // none (VipArenaPetLocationMap is empty): only the floors' bosses fight (54_22 type 12).
  world.xt("VipTowerExtension.84_1", async (ctx) => {
    const rec = await me(ctx);
    ctx.reply({ fl: rec.vipTower?.fl ?? 0, ps: rec.vipTower?.ps ?? false });
  });
  world.xt("VipTowerExtension.84_2", async (ctx) => {
    const rec = await me(ctx);
    const fl = Math.max(1, Math.min(3, Number(ctx.params.fl) | 0));
    const v = (rec.vipTower ??= { fl: 0, ps: false });
    if (fl === v.fl + 1 && (v.fl === 0 || v.ps)) {
      v.fl = fl;
      v.ps = false;
      await save(rec);
    }
    ctx.reply({ res: 1, fl: v.fl });
  });
  world.xt("VipTowerExtension.84_3", async (ctx) => ctx.reply({ rm: "" }));
  world.xt("VipTowerExtension.84_4", async (ctx) => {
    const rec = await me(ctx);
    const fl = Number(ctx.params.fl) | 0;
    const v = (rec.vipTower ??= { fl: 0, ps: false });
    // Passed by the boss of that floor (MEMBER_ARENA_PASS: 54_22 type 12) beaten just now there.
    if (fl === v.fl && !v.ps && takeWin(ctx.session, (w) => (MEMBER_ARENA_PASS[fl] ?? []).includes(w.id) && /^viparena/.test(w.scene))) {
      v.ps = true;
      await save(rec);
    }
    ctx.reply({ res: 1, fl: v.fl });
  });

  // 欢乐岛 (scene summerhotspring, rebuilt; HotSpringExtension, ExtMap 67, the commands of the later
  // HotSpringClient): after the 更衣室 one 冲浪s for 15 minutes a day (HotSpringConfig.DefaultLeftTime
  // 900), gathering experience every 3 seconds, which goes on leaving to the 亚比 following him (the
  // 2012 奥拉周刊's answers: "只要打开背包，把亚比设置成跟随状态，就可以泡温泉，增加经验值哦！"; the
  // later module put it into the HELLO's 经验分配器). Without one following, the spring refuses.
  //   100_10 {id} -> {res (1; 0 no time left; -2 none following), lt, db, msg}   100_5 -> {lt, db}
  //   100_12 {exp, sec} -> {res, exp, pi, nm, lv, up (levels it rose), ev (what it became), lt}; and
  //   the 亚比's 2242 / 2234 as after a battle
  //   100_20 {id} (the revival's purchase: 1 增加时长 +5 min, 3 a day, 2 星币; 2 双倍经验, once, 11 星币,
  //   HotSpringPropConfig's 星币 prices) -> {res (1, -1 used up, -5 星币), id, lt, db}
  // The experience per 3 seconds is RECONSTRUCTED (HOT_SPRING_EXP; the 2020 module gives 1000).
  // While one is in the spring, the user variable hs is his costume (1–5), so the others in the room
  // draw him in it (the scene's code); 100_12 clears it.
  const hotSpring = (rec: UserRecord) => {
    const day = today();
    if (rec.hotSpring?.day !== day) rec.hotSpring = { day, used: 0, extra: 0, adds: 0, double: false };
    return rec.hotSpring!;
  };
  const left = (h: NonNullable<UserRecord["hotSpring"]>) => Math.max(0, HOT_SPRING_SECONDS + h.extra - h.used);
  world.xt("HotSpringExtension.100_10", async (ctx) => {
    const rec = await me(ctx);
    const h = hotSpring(rec);
    const follow = rec.pets?.find((p) => p.id === rec.followPet);
    if (!follow) return ctx.reply({ res: -2, lt: left(h), db: h.double ? 1 : 0, msg: "只要打开背包，把亚比设置成跟随状态，就可以泡温泉，增加经验值哦！" });
    h.pet = follow.id;
    await save(rec);
    // In the spring: the 更衣室's costume (1–5) for the others in the room to see (user variable hs).
    if (left(h) > 0) world.setUserVars(ctx.session, { hs: Math.min(5, Math.max(1, Number(ctx.params.id) | 0)) });
    // 冲浪 begun: counted for the 亚比协会's tasks (去欢乐岛“冲浪”一次: unions.ts).
    if (left(h) > 0) {
      tally(rec, "surf");
      await save(rec);
    }
    ctx.reply({ res: left(h) > 0 ? 1 : 0, lt: left(h), db: h.double ? 1 : 0 });
  });
  world.xt("HotSpringExtension.100_5", async (ctx) => {
    const rec = await me(ctx);
    const h = hotSpring(rec);
    ctx.reply({ lt: left(h), db: h.double ? 1 : 0 });
  });
  world.xt("HotSpringExtension.100_12", async (ctx) => {
    const rec = await me(ctx);
    const h = hotSpring(rec);
    const sec = Math.max(0, Math.min(left(h), Number(ctx.params.sec) | 0));
    const cap = Math.floor(sec / 3) * HOT_SPRING_EXP * (h.double ? 2 : 1);
    let exp = Math.max(0, Math.min(cap, Number(ctx.params.exp) | 0));
    h.used += sec;
    // The 亚比 that followed into the spring (else the one following now).
    const pet = rec.pets?.find((p) => p.id === h.pet) ?? rec.pets?.find((p) => p.id === rec.followPet);
    h.pet = undefined;
    const out: Record<string, unknown> = { res: 1, exp: 0, lt: left(h) };
    if (pet && exp > 0) {
      const t = await tables();
      const lv = pet.level;
      const was = pet.nick || nameOf(t, pet.race);
      const r = gainExp(t, pet, exp);
      for (const [cmd, body] of r.msgs) ctx.reply(body, cmd);
      if (rec.followPet === pet.id) world.setUserVarOnce(ctx.session, "p", followVar(pet));
      Object.assign(out, { exp, pi: pet.id, nm: was, lv: pet.level, up: pet.level - lv, ...(r.evolvedTo ? { ev: nameOf(t, r.evolvedTo) } : {}) });
    } else exp = 0;
    await save(rec);
    world.setUserVars(ctx.session, { hs: null });
    ctx.reply(out);
  });
  world.xt("HotSpringExtension.100_20", async (ctx) => {
    const rec = await me(ctx);
    const h = hotSpring(rec);
    const id = Number(ctx.params.id) | 0;
    const reply = (res: number) => ctx.reply({ res, id, lt: left(h), db: h.double ? 1 : 0, xingbi: rec.xingbi ?? 0 });
    const price = id === 1 ? 2 : id === 2 ? 11 : 0;
    if (!price || (id === 1 && h.adds >= 3) || (id === 2 && h.double)) return reply(-1);
    if ((rec.xingbi ?? 0) < price) return reply(-5);
    rec.xingbi = (rec.xingbi ?? 0) - price;
    if (id === 1) {
      h.adds += 1;
      h.extra += 300;
    } else h.double = true;
    await save(rec);
    ctx.reply({ xingbi: rec.xingbi }, "onXingBiUpdate");
    reply(1);
  });

  // RobotClient.giveExp {pi, e}: the 家园's 经验分配器 hands experience the HELLO
  // keeps (tasks reward it, RobotClient 2-12) to a 亚比 of the bag.
  //   -> "2-13" {res, pi, e, exp} (res 1, -1 no such 亚比, -2 not that much), and the 亚比 replies
  world.xt("RobotExtension.2-13", async (ctx) => {
    const rec = await me(ctx);
    const pi = Number(ctx.params.pi) | 0;
    const want = Math.max(0, Number(ctx.params.e) | 0);
    const pet = (rec.pets ?? []).find((p) => p.id === pi);
    const have = rec.robot?.exp ?? 0;
    if (!pet) return ctx.reply({ res: -1, pi, e: 0, exp: have }, "2-13");
    if (want <= 0 || want > have || !rec.robot) return ctx.reply({ res: -2, pi, e: 0, exp: have }, "2-13");
    const t = await tables();
    rec.robot.exp = have - want;
    // Counted for the 亚比协会's tasks (分配经验, by the amount at once: unions.ts).
    tallyExp(rec, want);
    const r = gainExp(t, pet, want);
    for (const [cmd, body] of r.msgs) ctx.reply(body, cmd);
    if (r.evolvedTo && rec.followPet === pet.id) world.setUserVarOnce(ctx.session, "p", followVar(pet));
    await save(rec);
    ctx.reply({ res: 1, pi, e: want, exp: rec.robot.exp, lv: pet.level }, "2-13");
  });

  // 亚比训练 (the HELLO menu's; era pet/pettraining of 2010 picks a 亚比 of the 亚比仓库 and a
  // lesson, pet/petbetraining shows the ones in training): the HELLO trains at most two at once.
  //   2-15 train {pi, c}    -> 2-15 {res, pi, c}   res 1, -1 no such 亚比 in the 仓库, -2 two in training
  //   2-14 getTrain {}      -> 2-14 {ps: [{pi, c, lt}]}   lt: seconds of the lesson left (0 done)
  //   2-16 trainStop {pi}   -> 2-16 {res, pi, exp, lv}   the experience of the time trained
  // The lessons are the panel's: 一天 (20×经验奖励), 三天 (15×), 五天 (10×) and 七天 (no
  // figure on it). Their experience is lost: RECONSTRUCTED as ten times the figure an hour
  // (七天 eight times).
  const DAY = 24 * 3600;
  const TRAIN_LESSONS: Record<number, [seconds: number, exp: number]> = {
    1: [DAY, 24 * 20 * 10],
    2: [3 * DAY, 72 * 15 * 10],
    3: [5 * DAY, 120 * 10 * 10],
    4: [7 * DAY, 168 * 8 * 10],
  };
  /** The lessons of 亚比 still had (one released or fused since leaves its place free). */
  const training = (rec: UserRecord) => {
    const has = (pi: number) => (rec.storage ?? []).some((p) => p.id === pi) || (rec.pets ?? []).some((p) => p.id === pi);
    return (rec.training = (rec.training ?? []).filter((t) => has(t.pi) && TRAIN_LESSONS[t.c]));
  };
  const trainView = (rec: UserRecord) => {
    const now = emu.clock.now().getTime();
    return training(rec).map((t) => ({ pi: t.pi, c: t.c, lt: Math.max(0, Math.ceil((t.since + TRAIN_LESSONS[t.c][0] * 1000 - now) / 1000)) }));
  };
  world.xt("RobotExtension.2-15", async (ctx) => {
    const rec = await me(ctx);
    const pi = Number(ctx.params.pi) | 0;
    const c = TRAIN_LESSONS[Number(ctx.params.c) | 0] ? Number(ctx.params.c) | 0 : 1;
    const list = training(rec);
    if (!(rec.storage ?? []).some((p) => p.id === pi) || list.some((t) => t.pi === pi)) return ctx.reply({ res: -1, pi, c }, "2-15");
    if (list.length >= 2) return ctx.reply({ res: -2, pi, c }, "2-15");
    list.push({ pi, c, since: emu.clock.now().getTime() });
    // Counted for the 亚比协会's tasks (亚比提高班, 家园修炼: unions.ts).
    tally(rec, "train");
    await save(rec);
    ctx.reply({ res: 1, pi, c }, "2-15");
  });
  world.xt("RobotExtension.2-14", async (ctx) => ctx.reply({ ps: trainView(await me(ctx)) }, "2-14"));
  world.xt("RobotExtension.2-16", async (ctx) => {
    const rec = await me(ctx);
    const pi = Number(ctx.params.pi) | 0;
    const at = training(rec).findIndex((t) => t.pi === pi);
    const pet = (rec.storage ?? []).find((p) => p.id === pi) ?? (rec.pets ?? []).find((p) => p.id === pi);
    if (at < 0 || !pet) {
      await save(rec);
      return ctx.reply({ res: -1, pi, exp: 0 }, "2-16");
    }
    const [t0] = rec.training!.splice(at, 1);
    const [secs, full] = TRAIN_LESSONS[t0.c];
    const done = Math.min(1, (emu.clock.now().getTime() - t0.since) / (secs * 1000));
    const exp = Math.floor(full * done);
    if (exp > 0) gainExp(await tables(), pet, exp);
    await save(rec);
    ctx.reply({ res: 1, pi, exp, lv: pet.level }, "2-16");
  });

  // ---------------------------------------------------------------- the HELLO's things
  // RobotClient (era library) and MaterialClient, for the HELLO's 基本资料 and HELLO物品 panels
  // (robot/robotmes, robot/robotitem; their January 2013 code is lost: these follow the 2015–16
  // copies). The HELLO's 道具 are materials of type 3 (RobotItemData: 1 能量晶石, 2 经验分配晶石,
  // 5 经验加成晶石, 6 亚比训练晶石, 7 技能唤醒晶石), its clothes of type 7 (RobotClothes 40001 …).
  //   2-6 getItems {}            -> {i: [{ItemId, Quantity}]}           RobotItemService at start
  //   61_6 {}                    -> {clothes: [{id, qt, uq}]}            RobotClothesService at start
  //   2-10 reName {n}            -> {res, n}                             1–14 characters
  //   2-5 useItem {ii}           -> {res, ii, e, f, msg}, onAmountUpdated "3_ii_0_-1"
  //   2-17 changeRobotAvatar {clothId} -> {result, clothId}, user variable r (members only, as the
  //                                  2016 RobotClothView: "只有蓝宝骑士才可以使用蓝宝石道具")
  //   2-18 addEnergy {}          -> {res, e, msg}                        the 营养饼干: back to 100
  // RECONSTRUCTED: what each 晶石 does (能量晶石 +20 energy, 技能唤醒晶石 wakes 技能替换, the
  // others are skills every HELLO of 2013 has, so they are not used up) and that 营养饼干 are free.
  const HELLO_ENERGY_ITEM = 20;
  world.xt("RobotExtension.2-6", async (ctx) => {
    const rec = await me(ctx);
    ctx.reply({ i: Object.entries(rec.items?.["3"] ?? {}).filter(([, q]) => q > 0).map(([id, q]) => ({ ItemId: Number(id), Quantity: q })) });
  });
  world.xt("MaterialExtension.61_6", async (ctx) => {
    const rec = await me(ctx);
    const worn = rec.robot?.avatar ?? "";
    ctx.reply({ clothes: Object.entries(rec.items?.["7"] ?? {}).filter(([, q]) => q > 0).map(([id, q]) => ({ id: Number(id), qt: q, uq: id === worn ? 1 : 0 })) });
  });
  world.xt("RobotExtension.2-10", async (ctx) => {
    const rec = await me(ctx);
    const n = String(ctx.params.n ?? "").trim();
    if (!rec.robot || n.length < 1 || [...n].length > 14) return ctx.reply({ res: 0, n: rec.robot?.name ?? "" });
    rec.robot.name = n;
    await save(rec);
    ctx.reply({ res: 1, n });
  });
  world.xt("RobotExtension.2-5", async (ctx) => {
    const rec = await me(ctx);
    const ii = String(Number(ctx.params.ii) | 0);
    const r = rec.robot;
    const have = rec.items?.["3"]?.[ii] ?? 0;
    const view = (res: number, msg: string) => ({ res, ii: Number(ii), e: r?.energy ?? 100, f: "", msg });
    if (!r || have < 1) return ctx.reply(view(0, "你没有这个道具哦。"));
    let msg = "";
    if (ii === "1") {
      if ((r.energy ?? 100) >= 100) return ctx.reply(view(0, "HELLO现在饱饱的，一点儿也不饿哦！"));
      r.energy = Math.min(100, (r.energy ?? 100) + HELLO_ENERGY_ITEM);
      msg = "主人对HELLO最好了，HELLO最喜欢主人了！";
    } else if (ii === "7") {
      const area = ((rec as UserRecord & AreaRec).area ??= {});
      const hello = (area.hello ??= { sc: [], pt: [], woken: [] });
      const woken = (hello.woken ??= []);
      if (woken.includes(4)) return ctx.reply(view(0, "HELLO已经会亚比技能替换了。"));
      woken.push(4);
      msg = "HELLO现在拥有了亚比技能替换了。";
    } else return ctx.reply(view(0, "HELLO已经拥有这个技能了。"));
    rec.items!["3"]![ii] = have - 1;
    if (rec.items!["3"]![ii] <= 0) delete rec.items!["3"]![ii];
    await save(rec);
    ctx.reply({ amount: `3_${ii}_0_-1` }, "onAmountUpdated");
    ctx.reply(view(1, msg));
  });
  world.xt("RobotExtension.2-17", async (ctx) => {
    const rec = await me(ctx);
    const id = String(Number(ctx.params.clothId) | 0);
    if (!rec.robot || !rec.vip || !((rec.items?.["7"]?.[id] ?? 0) > 0)) return ctx.reply({ result: false, clothId: Number(id) });
    rec.robot.avatar = id;
    await save(rec);
    if (rec.robot.follow) world.setUserVars(ctx.session, { r: robotVar(rec.robot) });
    ctx.reply({ result: true, clothId: Number(id) });
  });
  world.xt("RobotExtension.2-18", async (ctx) => {
    const rec = await me(ctx);
    if (!rec.robot) return ctx.reply({ res: 0, e: 0, msg: "你还没有HELLO哦！" });
    if ((rec.robot.energy ?? 100) >= 100) return ctx.reply({ res: 0, e: 100, msg: "HELLO现在饱饱的，一点儿也不饿哦！" });
    rec.robot.energy = 100;
    await save(rec);
    ctx.reply({ res: 1, e: 100 });
  });

  // 命运玩偶 of the 命运道馆 (its panel's turns, the 命运 and their 好运奖励): fatedoll.ts.
  const fate = installFateDoll(world, {
    load: me,
    byName: (name) => userRecord(emu, name),
    save: (o) => save(o as UserRecord),
    tables,
    now: () => emu.clock.now().getTime(),
    rng: Math.random,
    givePet: (o, race, level) => givePetTo(o as UserRecord, race, level),
    gainExp: (t, pet, n) => gainExp(t, pet, n).msgs as [string, Record<string, unknown>][],
  });
  installShoot(world, {
    me,
    save: (o) => save(o as UserRecord),
    cards: async () => ((await table())["4"] ?? {}) as unknown as Record<string, CardRow>,
    onShot: (ctx, o) => fate.shot(ctx, o as UserRecord),
  });

  // ---------------------------------------------------------------- test commands

  if (opts.dev) {
    // revival_give {mi, qt[, t]}: materials (type t, items 2 by default) for a test run, sent through onAmountUpdated.
    world.xt("PocketMonsterExtension.revival_give", async (ctx) => {
      const rec = await me(ctx);
      const mi = String(Number(ctx.params.mi));
      const qt = Math.max(1, Number(ctx.params.qt) || 1);
      const t = String(ctx.params.t === undefined ? 2 : Number(ctx.params.t) | 0);
      const items = ((rec.items ??= {})[t] ??= {});
      items[mi] = (items[mi] ?? 0) + qt;
      await save(rec);
      ctx.reply({ amount: `${t}_${mi}_0_${qt}` }, "onAmountUpdated");
    });
    // revival_tally {key[, n]}: a count of tally.ts grown (the 亚比协会's tasks, for a test run).
    world.xt("PocketMonsterExtension.revival_tally", async (ctx) => {
      const rec = await me(ctx);
      const key = String(ctx.params.key ?? "");
      if (!/^[a-z]+(:[0-9]+)*$/.test(key)) return ctx.reply({ res: 0 }, "revival_tally");
      tally(rec, key, Math.max(1, Number(ctx.params.n) | 0 || 1));
      await save(rec);
      ctx.reply({ res: 1, n: rec.tally?.[key] ?? 0 }, "revival_tally");
    });
  }

  // ---------------------------------------------------------------- misc

  // RobotDataService: days since the account was made.
  // Click counters the 2013 client sends (SundriesExtension 70_8 {id},
  // 70_12 {type}): the server only counted them; nothing comes back.
  world.xt("SundriesExtension.70_8", () => {});
  world.xt("SundriesExtension.70_12", () => {});
  // A mini game started again (70_7 {GameName}) and the later SocketClient's
  // clientDebug: counted on the server only.
  world.xt("SundriesExtension.70_7", () => {});
  // Later games' open and buy counters (酷跑星世界: SundriesClient.logOpen 70_72, logBuy 70_67).
  world.xt("SundriesExtension.70_72", () => {});
  world.xt("SundriesExtension.70_67", () => {});
  world.xt("SurveyExtension.clientDebug", () => {});
  // 建议 (光翼联盟's 公会 建议: SocketClient.addFeedback {content, where}): taken, not kept.
  world.xt("SurveyExtension.addFeedback", (ctx) => ctx.reply({ dataObj: { success: true } }, "addFeedback"));
  // 舞动全星's 冠军榜 (game/dance, 70_5 {} -> {rank: [{sId, dd, un, score}]}): the 2013 server's
  // list is lost; an empty list stops the panel waiting.
  world.xt("SundriesExtension.70_5", (ctx) => ctx.reply({ rank: [] }));
  // 虚无空间's 原子 (scene/emptyspace1 once 遇见小宇宙 is done: the password letters bring him out):
  // 70_6 {raceId: 510} -> {count}, this fight's number today; above 3 he sleeps (250_1038_3time).
  // The 2013 server is lost: RECONSTRUCTED as a count of the times asked today, so three a day.
  world.xt("SundriesExtension.70_6", async (ctx) => {
    const rec = await me(ctx);
    const race = String(Number(ctx.params.raceId) | 0);
    if (rec.dailyFights?.day !== today()) rec.dailyFights = { day: today(), n: {} };
    const count = (rec.dailyFights.n[race] ?? 0) + 1;
    rec.dailyFights.n[race] = count;
    await save(rec);
    ctx.reply({ count });
  });
  // 水帘洞's 小鱼儿 (scene/waterhole LittleFish, once the wild 亚比 module tells it to come out at
  // 19:00): PetExtension2 54e_3 {type: 0} -> {canFight}, whether today's fight is still to be had;
  // 54e_4 {type: 0} as the player clicks it to fight (its "cmdCheckPetFightOneDaily" and
  // "cmdSetPetFightOneDaily"). Once a day ("每天晚上7点…水帘洞", 4399's answer of April 2011).
  world.xt("PetExtension2.54e_3", async (ctx) => {
    const rec = await me(ctx);
    const key = "once" + (Number(ctx.params.type) | 0);
    ctx.reply({ canFight: !(rec.dailyFights?.day === today() && rec.dailyFights.n[key]) });
  });
  world.xt("PetExtension2.54e_4", async (ctx) => {
    const rec = await me(ctx);
    if (rec.dailyFights?.day !== today()) rec.dailyFights = { day: today(), n: {} };
    rec.dailyFights.n["once" + (Number(ctx.params.type) | 0)] = 1;
    await save(rec);
  });
  // 家具店's 安娜 asks whether the 我的荣誉 present is waiting (70_14 {} -> {showup}); the
  // present is given in the 家园's 我的荣誉, so none here. Statistics (HolidayExtension 74_1
  // logEvent {eventId}) are counted on the server only.
  world.xt("SundriesExtension.70_14", (ctx) => ctx.reply({ showup: false }));
  world.xt("HolidayExtension.74_1", () => {});

  // 欢乐弹珠机 (bumpbilliards/bumpbilliards, the 2015 copy; UserGameExtension): 89_2 {} when a game
  // starts, 89_1 {num: 欢乐弹珠 used, lvl} at its end -> {gf: "type:id:num;…"}, the prize of the slot
  // the points reached (lvl 1 for 7 points and more, 2 for 4–6, 3 for 1–3, 0 none). The balls (item
  // 343) go then. The 2013 prize table is lost: RECONSTRUCTED after the 2015 rules panel (things for
  // 1–3 points, better things or a 亚比蛋 for 4–6, rarer ones for 7 and more).
  world.xt("UserGameExtension.89_2", () => {});
  // 极速3D赛车 (game/mycat, GameTable 34 gameMyCat, the 极速俱乐部's btn_mycat): 89_5 {name} -> 89_5
  // {level}, the last of its three tracks open (0 the first; a track finished opens the next).
  world.xt("UserGameExtension.89_5", async (ctx) => {
    const rec = await me(ctx);
    const asked = String(ctx.params.name ?? "");
    const done = rec.gameLevels && Object.hasOwn(rec.gameLevels, asked) ? Number(rec.gameLevels[asked]) || 0 : 0;
    ctx.reply({ level: Math.min(2, done), name: String(ctx.params.name ?? "") }, "89_5");
  });
  world.xt("UserGameExtension.89_1", async (ctx) => {
    const rec = await me(ctx);
    const items = ((rec.items ??= {})["2"] ??= {});
    const used = Math.min(items["343"] ?? 0, Math.max(0, Number(ctx.params.num) | 0));
    if (used > 0) {
      items["343"] -= used;
      if (items["343"] <= 0) delete items["343"];
      ctx.reply({ amount: `2_343_0_${-used}` }, "onAmountUpdated");
    }
    // No 欢乐弹珠 played, no prize.
    // The slot reached is the game's word (its play is not followed here): the top prize (a
    // 亚比蛋, 天赋重组药剂 …) at most once a day, the second one otherwise.
    let lvl = used > 0 ? Number(ctx.params.lvl) | 0 : -1;
    const day = emu.clock.today();
    if (lvl === 1) {
      if (rec.pinballTop === day) lvl = 2;
      else rec.pinballTop = day;
    }
    if (lvl < 0) {
      await save(rec);
      return ctx.reply({ gf: "" });
    }
    const pick = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)];
    const prize: [string, number, number][] =
      lvl === 1 ? [pick([["5", 88, 1], ["2", 178, 1], ["2", 661, 1]] as [string, number, number][])]
      : lvl === 2 ? [pick([["5", 13, 1], ["5", 37, 1], ["2", 120, 1], ["2", 61, 2]] as [string, number, number][])]
      : lvl === 3 ? [pick([["2", 60, 2], ["2", 425, 2], ["2", 426, 2]] as [string, number, number][])]
      : [["2", 30, 1]];
    for (const [t, id, n] of prize) {
      const owned = (rec.items![t] ??= {});
      owned[id] = (owned[id] ?? 0) + n;
      ctx.reply({ amount: `${t}_${id}_0_${n}` }, "onAmountUpdated");
    }
    await save(rec);
    ctx.reply({ gf: prize.map(([t, id, n]) => `${t}:${id}:${n}`).join(";") });
  });

  world.xt("UserExtension.getLifeDay", async (ctx) => {
    const rec = await me(ctx);
    const made = rec?.createdAt ? new Date(rec.createdAt).getTime() : emu.clock.now().getTime();
    ctx.reply({ life: Math.max(1, Math.floor((emu.clock.now().getTime() - made) / 86400000) + 1) });
  });

  return world;
}

/**
 * Give an 奥拉 another name (the page's start screen: 改名字). The name is the record's key
 * (user/<name>) and the player's name everywhere, so the record moves; the newer social
 * records (friends, visits) keep ids, not names. On a shared server the password must be
 * the account's, and the 奥拉 must not be in the game at the time. null if done, else why not.
 */
export async function renameUser(
  emu: Emulator,
  from: string,
  to: string,
  opts: RenameOptions = {},
): Promise<string | null> {
  return locked(emu, [...namesOf(normName(from), from.trim()), normName(to), foldLock(from), foldLock(to)], () => rename(emu, from, to, opts));
}

export interface RenameOptions {
  pass?: string;
  addr?: string;
  accounts?: AccountOptions;
  online?: (name: string) => boolean;
  /** In the game (the 信息卡's 改名字): its game ends first (whether it was on); else an 奥拉 in the game is not renamed. */
  end?: (name: string) => boolean;
}

async function rename(
  emu: Emulator,
  from: string,
  to: string,
  opts: RenameOptions,
): Promise<string | null> {
  const b = normName(to);
  const bad = nameProblem(b);
  if (bad) return bad;
  const rec = await findAccount(emu, normName(from), from.trim());
  const a = rec?.name ?? normName(from);
  if (a === b) return null;
  if (opts.accounts?.required) {
    const wrong = await passProblem(emu, a, rec, opts.pass, opts.addr);
    if (wrong) return wrong;
  }
  if (!rec) return opts.accounts?.required ? WRONG : "没有这个奥拉。";
  if (await nameTaken(emu, b, a)) return "这个名字已经有奥拉用了，换一个吧。";
  if (opts.end) {
    if (opts.end(a)) await new Promise((ok) => setTimeout(ok, IMPORT_SETTLE_MS));
  } else if (opts.online?.(a)) return "请先退出游戏，再改名字。";
  // A marker first, then the new name's record, the id's name, the old record gone, the marker
  // gone: stopped anywhere between, the next look at either name finishes or undoes it
  // (settleRename), and no other record is touched.
  rec.name = b;
  try {
    await emu.store.set(renamingKey(rec.id), { from: a, to: b });
    await indexName(emu, b);
    await emu.store.set(userKey(b), rec);
    await emu.store.set(`uid/${rec.id}`, b);
  } catch {
    rec.name = a;
    await emu.store.delete(userKey(b)).catch(() => {});
    await emu.store.set(`uid/${rec.id}`, a).catch(() => {});
    await emu.store.delete(renamingKey(rec.id)).catch(() => {});
    return "名字没有改好，请再试一次。";
  }
  await emu.store.delete(userKey(a));
  await emu.store.delete(renamingKey(rec.id));
  if (nameFold(a) !== nameFold(b)) await unindexName(emu, a);
  // The 排行榜 keep names: the new one there too.
  for (const key of RANKED) {
    await updateShared<{ dd?: string; nn?: string }[]>(emu, key, (rows) =>
      (rows ?? []).map((r) => (r && r.dd === a ? { ...r, dd: b, nn: r.nn === a ? b : r.nn } : r)),
    );
  }
  return null;
}

/** The records everyone reads that keep players by name (the 排行榜 of the mini games). */
const RANKED = ["parkour/board", "limitbomb/board"];

/**
 * 注册 (the start screen of 联机模式): a new 奥拉 of a shared server, its name and password.
 * Only where the server takes new names (accounts.register), and an address signs up so many a
 * day (accounts.ts SignupGuard). null if done, else why not.
 */
export async function registerUser(
  emu: Emulator,
  name: string,
  pass: string,
  opts: { addr?: string; accounts?: AccountOptions; look?: number },
): Promise<string | null> {
  const acc = opts.accounts;
  if (!acc?.required) return "单机模式不用注册，在选择奥拉里新建一个就好。";
  if (!acc.register) return "这个服务器现在不收新的奥拉。";
  const n = normName(name);
  const bad = nameProblem(n) ?? passwordProblem(pass);
  if (bad) return bad;
  const addr = opts.addr ?? "";
  const guard = signupsOf(emu);
  const busy = guard.tryNow(addr, acc.signupsPerDay);
  if (busy) return busy;
  // The hash before the name's turn (it takes a while; the turn is the name's alone).
  const hash = await hashPass(pass);
  return locked(emu, [n, foldLock(n)], async () => {
    if (await nameTaken(emu, n)) return "这个名字已经有奥拉用了，换一个吧。";
    const rec = await newUser(emu, n, opts.look);
    rec.pass = hash;
    await emu.store.set(userKey(n), rec);
    await indexName(emu, n);
    await emu.store.set(`uid/${rec.id}`, n);
    guard.made(addr);
    return null;
  });
}

/**
 * 记住密码: a token for the page to keep instead of the password (accounts.ts), the password
 * itself asked (not a token: a token does not make more). { token } if done, else { error }.
 */
export async function rememberUser(
  emu: Emulator,
  name: string,
  pass: string,
  opts: { addr?: string; accounts?: AccountOptions },
): Promise<{ token?: string; error?: string }> {
  if (!opts.accounts?.required) return { error: "单机模式没有密码。" };
  const n = normName(name);
  return locked(emu, namesOf(n, name.trim()), async () => {
    const rec = await findAccount(emu, n, name.trim());
    const wrong = await passProblem(emu, n, rec, pass, opts.addr, false);
    if (wrong || !rec) return { error: wrong ?? WRONG };
    const token = newToken();
    const now = Date.now();
    rec.tokens = [...liveTokens(rec.tokens, now), { h: await tokenHash(token), made: now }].slice(-TOKENS_MAX);
    await emu.store.set(userKey(rec.name), rec);
    return { token };
  });
}

/** 记住密码 taken off: that token is the 奥拉's no longer. */
export async function forgetToken(emu: Emulator, name: string, token: string): Promise<void> {
  const n = normName(name);
  await locked(emu, namesOf(n, name.trim()), async () => {
    const rec = await findAccount(emu, n, name.trim());
    if (!rec?.tokens?.length) return;
    const h = await tokenHash(String(token));
    const left = rec.tokens.filter((t) => t.h !== h);
    if (left.length === rec.tokens.length) return;
    rec.tokens = left;
    await emu.store.set(userKey(rec.name), rec);
  });
}

/**
 * 导出存档 on a shared server: the 奥拉 as a 存档 file (saves.ts), the password asked. The file is
 * the page's format, so 单机模式 takes it in too. { save } if done, else { error }.
 */
export async function exportSave(
  emu: Emulator,
  name: string,
  opts: { pass?: string; addr?: string; accounts?: AccountOptions },
): Promise<{ save?: SaveFile; error?: string }> {
  const n = normName(name);
  return locked(emu, namesOf(n, name.trim()), async () => {
    const rec = await findAccount(emu, n, name.trim());
    if (opts.accounts?.required) {
      const wrong = await passProblem(emu, n, rec, opts.pass, opts.addr);
      if (wrong) return { error: wrong };
    }
    if (!rec) return { error: opts.accounts?.required ? WRONG : "没有这个奥拉。" };
    return { save: playerFile(rec as UserRecord & Record<string, unknown>, userKey(rec.name), emu.clock.now().toISOString()) };
  });
}

/**
 * 导入存档 on a shared server: an 奥拉 of a 存档 file (either mode's) becomes this 奥拉's game,
 * the password asked. A file of several 奥拉 needs `from` (one of its names: { names } when
 * missing). The 奥拉's game ends first if it is on (end); its id, name, password and friends
 * stay the server's (saves.ts adoptRecord). Allowed only where the server lets players
 * (imports: a file can hold any 亚比 and items, as the 工具箱 gives). {} if done.
 */
export async function importSave(
  emu: Emulator,
  name: string,
  file: unknown,
  opts: { pass?: string; addr?: string; from?: string; accounts?: AccountOptions; imports?: boolean; end?: (name: string) => boolean },
): Promise<{ error?: string; names?: string[] }> {
  if (!opts.imports) return { error: "这个服务器没有打开导入存档。" };
  const bad = fileProblem(file);
  if (bad) return { error: bad };
  const roles = rolesOf(file as SaveFile);
  if (!roles.size) return { error: "这个存档里没有奥拉。" };
  const from = opts.from ? roles.get(opts.from) : roles.size === 1 ? [...roles.values()][0] : undefined;
  if (!from) return { error: opts.from ? `存档里没有${opts.from}。` : "存档里有好几个奥拉，请选一个。", names: [...roles.keys()] };
  if (jsonBytes(from) > SAVE_RECORD_MAX) return { error: "这个存档太大了。" };
  const n = normName(name);
  return locked(emu, namesOf(n, name.trim()), async () => {
    const rec = await findAccount(emu, n, name.trim());
    if (opts.accounts?.required) {
      const wrong = await passProblem(emu, n, rec, opts.pass, opts.addr);
      if (wrong) return { error: wrong };
    }
    if (!rec) return { error: opts.accounts?.required ? WRONG : "没有这个奥拉。" };
    return replaceGame(emu, rec, from, opts.end);
  });
}

/**
 * An 奥拉's game becomes the file's (its id, name, password and friends stay: saves.ts
 * adoptRecord); its game ends first if it is on. {} if done.
 */
async function replaceGame(emu: Emulator, rec: UserRecord, from: Record<string, unknown>, end?: (name: string) => boolean): Promise<{ error?: string }> {
  const { id, name: as } = rec;
  const key = userKey(as);
  // Made and checked before anything changes: a file the game cannot read changes nothing.
  let next: UserRecord;
  try {
    next = normalise(adoptRecord(from, rec as UserRecord & Record<string, unknown>) as unknown as UserRecord);
    if (jsonBytes(next) > SAVE_RECORD_MAX) return { error: "这个存档太大了。" };
  } catch {
    return { error: "这个存档读不了。" };
  }
  // Its game ends (the page reloads after the import and logs in again); what its requests
  // still running do comes first.
  if (end?.(as)) await new Promise((ok) => setTimeout(ok, IMPORT_SETTLE_MS));
  // In place: the live record (store.ts LiveRecordStore) is the object a handler still
  // running for the game just ended holds; its save then writes the imported one. Undone if
  // the write fails, so what is kept and what is live stay one.
  const live = rec as unknown as Record<string, unknown>;
  const before = structuredClone(live);
  const fill = (o: Record<string, unknown>) => {
    for (const k of Object.keys(live)) delete live[k];
    Object.assign(live, o);
  };
  fill(next as unknown as Record<string, unknown>);
  try {
    await emu.store.set(key, live);
  } catch {
    fill(before);
    return { error: "存档没有存好，请再试一次。" };
  }
  await emu.store.set(`uid/${id}`, as);
  return {};
}

/**
 * 改密码 (the 信息卡, in the game): a shared server's 奥拉 takes a new password, its own asked
 * first (wrong ones count towards the lock, as at the login). The game goes on. null if done.
 */
export async function changePassword(
  emu: Emulator,
  name: string,
  pass: string,
  to: string,
  opts: { addr?: string; accounts?: AccountOptions },
): Promise<string | null> {
  if (!opts.accounts?.required) return "单机模式没有密码。";
  const bad = to ? passwordProblem(to) : "请输入新密码。";
  if (bad) return bad;
  const n = normName(name);
  return locked(emu, namesOf(n, name.trim()), async () => {
    const rec = await findAccount(emu, n, name.trim());
    // The password itself (not a token of 记住密码).
    const wrong = await passProblem(emu, n, rec, pass, opts.addr, false);
    if (wrong || !rec) return wrong ?? WRONG;
    // The live record: a game that is on saves it with the new password too. The tokens of
    // 记住密码 end (a page that kept one asks for a new one: saves.js).
    rec.pass = await hashPass(to);
    delete rec.tokens;
    await emu.store.set(userKey(rec.name), rec);
    return null;
  });
}

/** Whether a password may be one (accounts.ts): PASS_MIN to PASS_MAX characters. null if fine. */
export { passwordProblem };

// ---------------------------------------------------------------- the page's own 奥拉 (单机模式)

/** The 奥拉 of a page (单机模式), at most: its 选择奥拉 screen (web/accounts.js). */
export const LOCAL_ROLES_MAX = 3;

export interface LocalRole {
  name: string;
  id: number;
  score: number;
  /** 亚比 in the bag and the 仓库. */
  pets: number;
  /** The first 亚比 of the bag: its race and level (0 none). */
  race: number;
  level: number;
  createdAt?: string;
}

/** The 奥拉 kept here, oldest first. */
export async function listUsers(emu: Emulator): Promise<LocalRole[]> {
  const out: LocalRole[] = [];
  for (const k of await emu.store.keys("user/")) {
    const rec = await emu.store.get<UserRecord>(k);
    if (!rec || typeof rec !== "object" || !rec.name) continue;
    const first = rec.pets?.[0];
    out.push({
      name: rec.name,
      id: rec.id,
      score: rec.score ?? 0,
      pets: (rec.pets?.length ?? 0) + (rec.storage?.length ?? 0),
      race: first?.race ?? 0,
      level: first?.level ?? 0,
      createdAt: rec.createdAt,
    });
  }
  return out.sort((a, b) => a.id - b.id);
}

/**
 * A new 奥拉 of this page in 形象 look (LOOKS): a fit name nobody here has, while there are fewer
 * than max. null if done.
 */
export async function createUser(emu: Emulator, name: string, look = 0, max = LOCAL_ROLES_MAX): Promise<string | null> {
  const n = normName(name);
  const bad = nameProblem(n);
  if (bad) return bad;
  return locked(emu, [n, "#roles"], async () => {
    if (await userRecord(emu, n)) return `已经有一个叫${n}的奥拉了。`;
    if ((await emu.store.keys("user/")).length >= max) return `最多${max}个奥拉，先删除一个吧。`;
    const rec = await newUser(emu, n, look);
    await emu.store.set(userKey(n), rec);
    await emu.store.set(`uid/${rec.id}`, n);
    return null;
  });
}

/** An 奥拉 of this page goes, with its 足迹 (its game ends first if it is on). null if done. */
export async function deleteUser(emu: Emulator, name: string, end?: (name: string) => boolean): Promise<string | null> {
  return locked(emu, [name.trim(), "#roles"], async () => {
    const rec = await userRecord(emu, name.trim());
    if (!rec) return "没有这个奥拉。";
    end?.(rec.name);
    await emu.store.delete(userKey(rec.name));
    await unindexName(emu, rec.name);
    await emu.store.delete(`uid/${rec.id}`);
    await emu.store.delete(`visits/${rec.id}`);
    return null;
  });
}

/**
 * 导入奥拉 (the page's 选择奥拉 screen): an 奥拉 of a 存档 file becomes one of this page's, as
 * `as` (default: its name in the file). A name one here already has is { conflict } unless
 * replace: then that 奥拉's game becomes the file's. A file of several needs `from` ({ names }).
 * Not more than max 奥拉. { name } (the 奥拉 it became) if done.
 */
export async function addUserFromFile(
  emu: Emulator,
  file: unknown,
  opts: { from?: string; as?: string; replace?: boolean; max?: number; end?: (name: string) => boolean } = {},
): Promise<{ name?: string; error?: string; names?: string[]; conflict?: string }> {
  const bad = fileProblem(file);
  if (bad) return { error: bad };
  const roles = rolesOf(file as SaveFile);
  if (!roles.size) return { error: "这个存档里没有奥拉。" };
  const fromName = opts.from ?? (roles.size === 1 ? [...roles.keys()][0] : undefined);
  const from = fromName === undefined ? undefined : roles.get(fromName);
  if (!from || fromName === undefined) return { error: opts.from ? `存档里没有${opts.from}。` : "存档里有好几个奥拉，请选一个。", names: [...roles.keys()] };
  if (jsonBytes(from) > SAVE_RECORD_MAX) return { error: "这个存档太大了。" };
  const as = normName(opts.as ?? fromName);
  const badName = nameProblem(as);
  if (badName) return { error: badName, conflict: as };
  return locked(emu, [as, "#roles"], async () => {
    const here = await userRecord(emu, as);
    if (here) {
      if (!opts.replace) return { conflict: as };
      const r = await replaceGame(emu, here, from, opts.end);
      return r.error ? r : { name: as };
    }
    const max = opts.max ?? LOCAL_ROLES_MAX;
    if ((await emu.store.keys("user/")).length >= max) return { error: `最多${max}个奥拉，先删除一个吧。` };
    const rec = await newUser(emu, as);
    let next: UserRecord;
    try {
      next = normalise(adoptRecord(from, rec as UserRecord & Record<string, unknown>) as unknown as UserRecord);
    } catch {
      return { error: "这个存档读不了。" };
    }
    await emu.store.set(userKey(as), next);
    await emu.store.set(`uid/${next.id}`, as);
    return { name: as };
  });
}
