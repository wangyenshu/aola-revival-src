// What a skill does, read from its description (the 2013 skill rules are lost with the server;
// the descriptions, from the later pet/pmservice tables, are what the player is told). The
// description is read clause by clause: each reader takes the words it understands, and
// unread() gives what is left (tools: the check of every skill of the 图鉴's 亚比).
//
// 1 against 1 (the wild 亚比 of the 2013 game): 全体 / 对方全场 / 自己以外的全场 is the one opponent,
// 我方全体 the user; 攻击全场 / 给全场亚比造成伤害 (千杀水翔, 爆炎龙卷, 躁动冲撞) the opponent and the
// user too, as the descriptions tell them apart from 自己以外的全场 (wholeField); "对守护无效" and the
// like (bosses) are not told apart.

export type StatKey = "atk" | "def" | "satk" | "sdef" | "spd" | "acc" | "eva" | "crit";
export const STATUSES = ["麻痹", "害怕", "冰冻", "睡眠", "烧伤", "中毒", "混乱", "束缚", "衰弱", "寄生"] as const;
export type StatusName = (typeof STATUSES)[number];
/** The statuses "任意一种不良/异常状态" picks from. */
export const BAD_STATUSES: StatusName[] = ["麻痹", "冰冻", "睡眠", "烧伤", "中毒", "混乱"];

/** 属性 numbers (the battle screen's ATTR_NAMES). */
export const ATTRS: Record<string, number> = {
  普通: 0, 格斗: 1, 飞行: 2, 毒: 3, 爬行: 4, 土: 5, 虫: 6, 数码: 7, 机械: 8, 火: 9, 水: 10, 木: 11, 电: 12,
  神秘: 13, 冰: 14, 上古: 15, 暗黑: 16, 光明: 18, 龙: 19, 圣灵: 20, 神兵: 21, 王: 22,
  // The 超系 of 2014 (the later table's 23–34).
  超数码: 23, 超木: 24, 超水: 25, 超火: 26, 超土: 27, 超电: 28, 超光: 29, 超光明: 29, 超暗: 30, 超暗黑: 30, 超龙: 31, 超上古: 32, 超圣灵: 33, 超王: 34,
};

/** 全属性: all eight 属性等级, 攻击 防御 特攻 特防 速度 命中 闪避 暴击. */
export const ALL_STATS: StatKey[] = ["atk", "def", "satk", "sdef", "spd", "acc", "eva", "crit"];
/** The five battle values (双攻、双防和速度). */
export const FIVE_STATS: StatKey[] = ["atk", "def", "satk", "sdef", "spd"];

const STAT_WORDS: Record<string, StatKey[]> = {
  攻击: ["atk"], 普攻: ["atk"], 防御: ["def"], 普防: ["def"], 特攻: ["satk"], 特防: ["sdef"], 速度: ["spd"],
  命中: ["acc"], 闪避: ["eva"], 暴击: ["crit"], 全属性: ALL_STATS, 双攻: ["atk", "satk"], 双防: ["def", "sdef"],
  // The later "X外全属性" (all but X).
  闪避外全属性: ALL_STATS.filter((k) => k !== "eva"), 暴击外全属性: ALL_STATS.filter((k) => k !== "crit"),
  命中外全属性: ALL_STATS.filter((k) => k !== "acc"), 攻击外全属性: ALL_STATS.filter((k) => k !== "atk"),
  双防外全属性: ALL_STATS.filter((k) => k !== "def" && k !== "sdef"), 速度外全属性: ALL_STATS.filter((k) => k !== "spd"),
};
const STAT_RE = "(?:闪避外全属性|暴击外全属性|命中外全属性|攻击外全属性|双防外全属性|速度外全属性|全属性|攻击|普攻|防御|普防|特攻|特防|速度|命中|闪避|暴击|双攻|双防)";
const STAT_LIST = `${STAT_RE}(?:(?:和|、|及|与)${STAT_RE})*`;
const ST = "(?:麻痹|害怕|冰冻|睡眠|烧伤|中毒|混乱|束缚|衰弱|寄生)";

/**
 * 越…越… (the later skills' words give no numbers: RECONSTRUCTED). `by`: what it goes by — the
 * user's or the other's 属性等级 (stage), their values against the other's (value), their 体力
 * (hp), the uses of the skill this battle (uses), the other's 不良状态 (bad); `up`: the more of it
 * (越高/越多/越大) or the less (越低/越少); `on`: what grows — power, the chances, the heals, the
 * 伤害抵抗能力, the hits, the levels it changes; `inc`: grows (越高) or shrinks (越低).
 */
export interface Scale {
  by: { kind: "stage" | "stageDiff" | "value" | "hp" | "uses" | "bad"; who: "self" | "foe"; stats?: StatKey[] };
  up: boolean;
  on: "power" | "chance" | "heal" | "resist" | "hits" | "stages";
  inc: boolean;
}

/** The two halves of an X越高，Y越高 clause: undefined where either is not one known. */
function scaleOf(subject: string, sdir: string, object: string, odir: string): Scale | undefined {
  const who: "self" | "foe" = /对方/.test(subject) && !/双方/.test(subject) ? "foe" : "self";
  const up = /高|多|大/.test(sdir);
  let by: Scale["by"] | undefined;
  // The hits of the blow (命中次数越多，威力越大) are not known before it: not this.
  if (/次数/.test(subject) && !/使用/.test(subject)) return undefined;
  if (/体力|血量/.test(subject)) by = { kind: "hp", who };
  else if (/使用/.test(subject)) by = { kind: "uses", who: "self" };
  else if (/不良状态|异常状态/.test(subject)) by = { kind: "bad", who };
  else {
    const stats = [...new Set([...subject.matchAll(new RegExp(STAT_RE, "g"))].flatMap((x) => STAT_WORDS[x[0]] ?? []))];
    if (/比值/.test(subject) && stats.length) by = { kind: "value", who: "self", stats };
    else if (stats.length && /等级差/.test(subject)) by = { kind: "stageDiff", who: "self", stats };
    else if (stats.length && /等级/.test(subject)) by = { kind: "stage", who, stats };
    else if (stats.length) by = { kind: "value", who, stats };
  }
  if (!by) return undefined;
  let on: Scale["on"] | undefined;
  if (/抵抗|抗性/.test(object)) on = "resist";
  else if (/概率|成功率/.test(object)) on = "chance";
  else if (/回复|偷取|效果/.test(object)) on = "heal";
  else if (/威力|伤害|固伤|附加|扣除/.test(object)) on = "power";
  else if (/次数/.test(object)) on = "hits";
  else if (/等级/.test(object)) on = "stages";
  if (!on) return undefined;
  return { by, up, on, inc: !/低|少/.test(odir) };
}

export interface StageChange {
  self: boolean;
  /** Made at the round's end, by what came in the round (神圣考验, 先发: 若本回合未受到攻击则…). */
  atEnd?: boolean;
  stats: StatKey[];
  delta: number;
  chance: number;
  /** Random stats out of `stats`: how many ([a, b]). */
  pick?: [number, number];
  /** A random delta in [delta, deltaMax]. */
  deltaMax?: number;
  /** The change lasts this many turns, then goes (速战意念). */
  turns?: number;
  /** Only when this holds. */
  cond?: Cond;
  /** Another chance when this holds (霜月流星: 80% on a frozen foe). */
  condChance?: { cond: Cond; chance: number };
  /** Or, half the time it lands, this change instead (提升自己…或削弱对方…). */
  or?: { self: boolean; stats: StatKey[]; delta: number };
  /** One of these groups of values (炎魔闪: 防御+特防 or 攻击+特攻). */
  groups?: StatKey[][];
  /** This many single levels spread at random over `stats` (随机提升…任意项属性共5级). */
  spread?: number;
  /** Its levels double when this holds (若对方冰冻则削弱效果翻倍). */
  doubleIf?: Cond;
  /** One roll for the levels (千吨斩: 50% 1级, 25% 2级 …): each tier's chance and delta. */
  tiers?: { chance: number; delta: number }[];
  /** The user heals this many points for each stat it changed (回复扣除的属性数×100点体力值). */
  healPer?: number;
  /** Half the time this lasting effect instead (本回合锁定对方属性等级或提升自身速度1~2级). */
  orTimed?: Timed;
  /** Half the time the other's raised levels cleared instead (清除对方提升的能力等级或提升自身攻击等级1级). */
  orClear?: boolean;
  /** Its chance: per for each layer of the user's mark (消耗梵印越多概率越高), used up. */
  chanceByMark?: { name: string; per: number; consume?: boolean };
}

export type Cond =
  | { foeStatus: StatusName | "any" }
  | { selfStatus: StatusName[] | "any" }
  | { foeHpBelow: number }
  | { selfHpBelow: number }
  | { selfHpAbove: number }
  | { foeHpMore: true }
  | { foeHpLess: true }
  | { second: true }
  | { faster: true }
  | { slower: true }
  | { crit: true }
  /** The skill's own status landed (冰川崩裂: 造成冰冻时). */
  | { landed: true }
  /** The foe uses no damaging skill this turn. */
  | { foeNoDamage: true }
  /** The user was hurt this turn before it acted (龙怒), or was not (断水). */
  | { hurt: boolean }
  | { hitsMultipleOf: number }
  /** The damage dealt has a 9 in it or is a multiple of 9 (雷动九州). */
  | { nine: true }
  /** It was not hurt while it gathered power (魂葬破). */
  | { chargeUnhurt: true }
  /** The user used that skill and its effect lasts (七星灯 with 卧龙觉醒). */
  | { mark: string }
  /** The foe carries that mark (陶醉). */
  | { foeMark: string }
  /** The blow felled the other (若击败对方 / 若击杀对方). */
  | { killed: true }
  /** The user moved first this turn (若比对方先出手). */
  | { first: true }
  /** The damage of the blow was over / under this (伤害超过N, 伤害低于N). */
  | { dmgOver: number }
  | { dmgUnder: number }
  /** That 圣域 is on the field (阳炎圣域中). */
  | { field: string }
  /** That 圣域 is not on the field (the chance a 圣域 makes sure: 真芒无双's 50% outside 阳炎). */
  | { noField: string }
  /** The user is in that state (若处于风暴状态: a "state" lasting effect of that name). */
  | { state: string }
  /** The hits of a 连击 were from a to b (若攻击次数为7, 若命中次数为5-7). */
  | { hitsIn: [number, number] }
  /** The other's 速度等级 is under the user's (若对方速度等级低于我方). */
  | { foeSpdLower: true }
  /** The other's 体力 is over n (目标体力大于800). */
  | { foeHpOver: number }
  /** The user's share of its 体力 is over the other's (体力比例比对方高). */
  | { hpRatioHigher: true }
  /** The other is a 亚比 of that name (对红莲羽朱雀必定造成4倍伤害). */
  | { foeNamed: string }
  /** The other's 属性等级 of stat is n or less (对防御等级小于等于-2的目标). */
  | { foeStageMax: { stat: StatKey; n: number } }
  /** The other's 属性等级 added up are over the user's (若对方属性等级之和大于我方). */
  | { foeStageSumMore: true }
  /** The damage dealt has this digit in it (伤害数字含7). */
  | { hasDigit: number }
  /** All of these hold (幻灵圣域中秒杀已被混乱的目标: the field and the status). */
  | { all: Cond[] }
  /** This does not hold (若未触发秒杀效果, 否则, 超暗黑系以外). */
  | { not: Cond }
  /** The other is of this 属性 (超暗黑系). */
  | { foeAttr: number }
  /** The user is of this 属性 (全场超暗系亚比: the user, when it is one). */
  | { selfAttr: number }
  /** The skill the user used before this one has this name (使用“飞索追魂”后则必定…). */
  | { usedBefore: string }
  /** The other has raised levels (若无属性提升: not this). */
  | { foeUps: true }
  /** One of the skill's power boosts came this use (若无触发多倍: not this). */
  | { boosted: true }
  /** The user's 属性等级 of stat is over n (当自身速度等级大于3时). */
  | { selfStageOver: { stat: StatKey; n: number } }
  /** The other's levels of these stats come to n or more (双攻等级之和不小于2). */
  | { foeStageSumMin: { stats: StatKey[]; n: number } }
  /** This use is the n-th (2n-th …) of the skill that hit (每第2次命中). */
  | { nthHit: number }
  /** This use is the n-th (2n-th …) of the skill (每第3次使用). */
  | { nthUse: number }
  /** The damage dealt is an even number (造成伤害为偶数). */
  | { dmgEven: true }
  /** The user took more than n damage this round (若本回合受到伤害超过400). */
  | { takenOver: number }
  /** The user's 体力 was under n points as it used the skill (若使用时自身体力值低于400点). */
  | { useHpUnder: number }
  /** The user fell and came back this round (若本回合被对方击败则满状态复活，否则…: not this). */
  | { revived: true }
  // ---- batch H
  /** The other is in that state (具有风暴效果的目标: the 风暴易伤 the user gave it). */
  | { foeState: string }
  /** A skill of the other has no PP left (当对方任意技能PP为0时). */
  | { foePpZero: true }
  /** The user's layers of mark a against those of b (若正电能数量大于负电能). */
  | { markCmp: { a: string; b: string; op: ">" | "<" | "=" } }
  /** The first turn of a skill used several turns in a row (第1回合命中…). */
  | { rolloutFirst: true }
  /** (batch I) The gathering before the blow took this many turns (蓄力1回合攻击则…, 蓄力2回合攻击则…). */
  | { charged: number }
  /** (batch I) As it acted, the other had at least half its 体力 (出手时对方体力值不小于一半则…). */
  | { foeHalfAtUse: true };

export interface Timed {
  who: "self" | "foe" | "both";
  /** typeField: the 属性 it is for. */
  attrs?: number[];
  /** typeField: what blows on a 亚比 of attrs become (0.7: 30% less). */
  res?: number;
  turns: number;
  /** One of the kinds below, with its numbers. */
  kind:
    | "regen" // 每回合回复: n (points) or f (of the most HP) or lost (of what is lost), chance
    | "leech" // 每回合吸取对方: n or f, the user heals it
    | "dot" // 每回合扣除: n, [a, b] or f, chance
    | "gamble" // 哀之章 / 迷之章: chance on the foe (n), else back on the user (self n, or heal)
    | "screen" // 伤害减半 / 只承受: phys, spec (fraction taken)
    | "dodge" // 概率免受 / 闪避: phys, spec chance
    | "reflect" // 反击 / 返击: phys, spec fraction, or n points
    | "absorb" // 每回合可以抵抗 n 点
    | "blockHits" // 抵御对方N次攻击: the next n attacks taken do nothing
    | "typeField" // 提升全场X系技能威力N%，X系亚比伤害抵抗能力N%: on both, by the skill's / the 亚比's 属性 (attrs)
    | "guard" // 属性能力等级不能被削弱
    | "nostatus" // 不会陷入异常状态
    | "trap" // 无法替换亚比
    | "noact" // 每回合 chance 无法行动
    | "power" // 技能威力: add (points) or mult, attr (only that 属性)
    | "crit" // 暴击概率: chance
    | "onhit" // 给对方造成伤害时: flinch chance, or clear chance
    | "statmult" // 防御 / 速度 加倍 (stats: mult)
    | "stagesEachTurn" // 回合结束时: random stat of `stats`, delta, chance (天舞宝轮, 绝对领域)
    | "stackEachTurn" // 每回合(末)获得N~M层X: layers of `mark` at each round's end
    | "stackAt" // 当X达N层时(则)消耗N层…: `then` when the holder has n layers of `mark` (consume)
    | "stackHp" // 当自身体力低于N%时则消耗1层X…: `then` when its 体力 falls under `below` with a layer left
    | "healMult" // 体力回复效果提升N%: the holder's heals times mult
    | "onbreak" // 当护盾被打破时: stages on the holder (selfStage) or a status on the one who broke it
    | "noRise" // 属性不能提升: the holder's stages are not raised
    | "under" // 免疫N点以下伤害: a blow of n or less does nothing
    | "over" // 免疫所有N点以上伤害: a blow of more than n does nothing
    | "ontick" // 对方每次受到X伤害则…: when the holder's `status` hurts it (stats, stealStats, clear, n/a~b PP, anyStatus), chance
    | "pphp" // 曙光: 1 PP of every skill into n HP
    | "ppregen" // 每回合回复全PP N点 / 回合末自身所有技能PP+N: n back to every skill each round
    | "hitHeal" // 吸收漩涡: n HP each hit
    | "extra" // 每次攻击附加 n 点伤害值
    | "sure" // 必定命中
    | "onhurt" // 受到伤害时: chance of stages (on the holder when selfStage), a status on the attacker, its PP
    | "lockStages" // 属性等级无法被提升或降低
    | "drain" // 能将伤害值的 f 转化来回复自己
    | "doom" // 若对方受到伤害，chance 被秒杀
    | "ppdrain" // 每回合扣除对方所有PP n 点
    | "plague" // 回合结束时: chance of status on the holder
    | "painsplit" // 回合结束时: chance to share the HP when the other has more (黄金天秤)
    | "mirror" // the other's raised stages are raised for the holder too (远古记忆)
    | "punish" // 回合结束时: n HP off the holder if it used no damaging skill (战争饥渴)
    | "revert" // when it ends: its stage change is undone (速战意念)
    | "blind" // the holder's 普通攻击 hit by phys % (封魔秘诀: 很难命中)
    | "double" // 有一定概率造成2倍伤害: chance (圣域技能 致命魔炎)
    | "untouchable" // 免疫所有伤害 (圣武霸体)
    | "soak" // 本回合受到的伤害转化回复自己体力值 (万物回春)
    | "upsTwice" // 自己技能的属性提升效果翻2倍 (金甲风暴)
    | "hold" // 受到攻击至少剩余1点体力 (无尽曙光)
    // The 超奥义 and the later skills (2014):
    | "state" // 进入N回合X状态: the holder is in state `mark` (风暴, 巨大化, 狂战 …); onlyAttr: its 属性技能 of other 属性 fail
    | "stateEachTurn" // 每回合概率进入X: at each round's end by chance, `then` (its state for the next round)
    | "onheal" // 每次回复体力值时: chance of stages (selfStage), a 护盾 of f of the heal, `then` (on the other: thenOther)
    | "hurtStack" // 每次受到伤害则回合末获得N层X: n layers of `mark` at the end of a round it was hurt in
    | "hurtPower" // 每当自身体力流失则回合末提升X技能威力N%: a lasting power boost at the end of a round it lost 体力 in
    | "every" // 每N回合再触发1次: `then` every n rounds
    | "onfatal" // 受到致命伤害时N%概率触发X: by chance it keeps 1 体力 and `then` comes
    | "fuse" // 效果结束时引爆对方X: when it runs out, the other's `mark` layers go and `then` comes on it
    | "dotHeal" // 将X燃烧伤害的N倍转化为自身体力值: the other's damage from the lasting effect `mark`, times mult, heals the holder
    | "useHeal" // 全场使用X技能时回复N点体力值: any skill of `attr` used heals the holder n
    | "ppTax" // 非X系技能使用时消耗PP翻倍: skills of another 属性 cost twice the PP (both sides)
    | "healHurt" // 期间对方增加的体力会被扣除: the holder's heals hurt it instead
    | "beforeAct" // 出手前未受到伤害则引爆X吸取…: when it acts unhurt, the other's `mark` goes for `then`
    | "echo" // 使X的技能在回合末概率再触发1次: a skill named `mark`… used this round comes again (not its blow)
    | "stackGain" // 使对方每次获得X翻倍: the holder's gains of `mark` times mult
    | "stackGive" // 每次附带印记时额外多附带N层: the holder's gifts of `mark` to the other, n more
    | "markBreak" // 当X被击破时造成对方N%已损失体力值的伤害: when the other's `mark` is broken, f of what it lost
    | "exposed" // 必定被技能命中: blows on the holder never miss
    | "ptsEachTurn" // 每回合提升技能固伤N点和速度N点: each round n points of `stats`, and add more fixed damage (a)
    | "stealEachTurn" // 每回合吸取抵抗能力N%并概率吸取X1级: each round f of the other's resistance, and by chance its stages
    | "statusHeal" // 自己造成的不良状态造成伤害值的N%转化回复自己: the hurt the other's statuses do heals the holder by f
    | "nextUse" // 下次使用X时…: the holder's next use of the skill named `mark` gives `bad` instead of its own statuses
    | "cleanse" // 每回合(有N%概率)清除自己不良状态: at each round's end, by chance, the holder's status goes
    | "noHeal" // 对方体力无法提升: the holder's heals give nothing
    | "reaper" // 每回合有N%概率令对方被秒杀: at each round's end, by chance, the holder falls
    | "statusEnd" // 对方混乱解除时… / 睡眠解除时…: when `status` leaves the holder (onOther: the other), `then` on the holder
    | "later" // 效果结束时… / 感应结束后… / N回合后触发技能X: `then` on the holder when its turns are over
    | "onfaint" // N回合内被击败则…: `then` (on the other: stages of self false) when the holder falls
    | "nextHit" // 下回合击败对方… / 下回合造成伤害为偶数则…: the holder's first blow of the next round; `then` when `when` holds, shieldDmg
    | "atAct" // 下回合若出手时未受到伤害则…: as the holder acts the next round, `then` when `when` holds
    | "chanceUp" // 下回合使用技能X效果中的概率翻倍: the next round, the chances of the skills named in `mark` (A|B) double
    | "soften" // 超过自己当前体力值N%的部分伤害降低M%: a blow's part over f of the 体力 it has, times mult
    // batch H:
    | "delay" // 延缓自己受到的所有伤害: the blows take nothing, their sum (n) is taken when its turns are over
    | "siphon" // 全场亚比受到的伤害N%转化为自己体力值: f of what either 亚比 loses heals the holder
    | "cut" // 每次受到攻击抵挡N点伤害值: n off each blow
    | "onlowered" // 属性被削弱则…: `then` when the other lowers the holder's levels
    | "maxHp" // 提升自身最大体力值N点: n more 体力 at most (and now), for its turns
    | "shieldHeal" // 回合末将护盾剩余量用于回复自身: at the round's end the 护盾 left heals the holder, and goes
    | "onuse" // 当拥有X的亚比使用特殊攻击时提升自身特防1级: when the holder uses a skill of useKinds, stages on the other, `then` for the other
    | "pts" // 混乱效果存在时对方双攻数值各减少200点: n points of the values of stats
  /** onhurt: the holder's own raised stages go (光明切割: 对方每次受到伤害都有40%概率清除提升的属性等级). */
  clearOwnUps?: boolean;
  /** onhurt: the attacker's raised stages go (皇家救星: 每次受到攻击10%概率清空对方提升的能力等级). */
  clearFoe?: boolean;
  /** ontick: the giver's lowered stages come back (真玄炽炎: 恢复自己被削弱的属性能力等级). */
  restore?: boolean;
  /** stagesEachTurn: half the time this share of the most 体力 healed instead (战雄之王: …或回复最大体力值1/4). */
  orHeal?: number;
  /** stagesEachTurn: only at the end of a round the holder was not hurt in (幻甲: 每回合未受伤害则…). */
  unhurt?: boolean;
  /** Placed only by this chance (50%概率保护自身属性3回合). */
  placeChance?: number;
  /** stackEachTurn: the layers go no higher (同一目标最多叠加6层). */
  max?: number;
  /** screen: f more taken off at each round's end (每回合提升伤害抗性10%). */
  grow?: number;
  /** Half the time this one is placed instead (自身属性不能降低或对方属性不能提升). */
  alt?: Omit<Timed, "alt">;
  /** onhurt: a group of the stats at random (提升特攻1级或双防各1级). */
  groups?: StatKey[][];
  /** onhit: only on a foe with this status (削弱已麻痹的目标…). */
  ifFoeStatus?: StatusName;
  /** nextUse: n 不良或异常状态 at random, by the chance. */
  bad?: { n: number; chance: number };
  n?: number;
  a?: number;
  b?: number;
  f?: number;
  chance?: number;
  phys?: number;
  spec?: number;
  attr?: number;
  mult?: number;
  add?: number;
  lost?: boolean;
  self?: number;
  stats?: StatKey[];
  delta?: number;
  status?: StatusName;
  statusAlt?: StatusName;
  /** One of these at random (烧伤、冰冻或麻痹). */
  statusPick?: StatusName[];
  /** Ends when the 亚比 is switched out (替换亚比解除). */
  endsOnSwitch?: boolean;
  /** onhurt: the stages are the holder's (else the attacker's). */
  selfStage?: boolean;
  /** onhurt: both statuses (饺气: 混乱和中毒), not one of them. */
  bothStatus?: boolean;
  /** Only while the holder has this status (it ends with it). */
  while?: StatusName;
  /** Only while the other 亚比 has this status. */
  whileOther?: StatusName;
  /** stagesEachTurn: random values of `stats`, this many. */
  pick?: number;
  /** Ends after it worked once. */
  once?: boolean;
  /** A trait's boost (闇月马戏团): one at a time. */
  trait?: boolean;
  /** The turns are a random number from turnsMin to turns. */
  turnsMin?: number;
  /** It may be used again while it lasts, up to this many at once (曙光). */
  stack?: number;
  /** revert: how much each of `stats` moved. */
  deltas?: number[];
  /** screen: each turn against 普通 or 特殊攻击, at random (龙之逆鳞). */
  flip?: boolean;
  /** The skill it came from. */
  from?: string;
  /** stack kinds: the mark's name, its layers (a~b), how many go (consume: -1 all), what then comes. */
  mark?: string;
  consume?: number;
  below?: number;
  then?: SkillEffects;
  /** onhurt: only a blow of more than this share of the holder's most 体力; and a layer of this mark used. */
  minFrac?: number;
  useMark?: string;
  /** Only while the holder has a 护盾 (护盾存在时…). */
  whileShield?: boolean;
  /** ontick: the holder's stats of `stats` go to the other (吸取对方双防1级). */
  stealStats?: boolean;
  /** ontick: the holder's raised stages are cleared. */
  clear?: boolean;
  /** ontick: one of the bad statuses on the holder (附加1个负面状态). */
  anyStatus?: boolean;
  /** Placed only when this holds after the blow (若对方已束缚则保护自己属性…). */
  placeIf?: Cond;
  /** nostatus: only these statuses (幻境: 睡眠和害怕). */
  only?: StatusName[];
  /** onhit / onhurt / 圣域技能: the stage change goes up to this (1-2级: a random 1 or 2). */
  deltaMax?: number;
  /** onhurt: the attacker rests this many turns (下回合无法行动). */
  rest?: number;
  /** onhit: this many points of 体力 off the other, back to the holder (狮王之怒). */
  steal?: number;
  /** onhurt: the attacker is knocked out (秒杀). */
  ko?: boolean;
  /** onhurt: the holder gets this much 体力 back. */
  heal?: number;
  /** extra: the fixed damage grows as the holder's 速度等级 falls (100 - 60 × 等级, at least 100). */
  bySpeed?: boolean;
  // ---- the 超奥义 and the later skills (2014)
  /** Only while the holder is in this state (在巨大化状态中…); it does not end meanwhile. */
  whileState?: string;
  /** Only while the holder has this status (对方已冰冻亚比): it does not end meanwhile. */
  ifStatus?: StatusName;
  /** Only while the holder carries this mark (拥有逆甲之印的亚比). */
  whileMark?: string;
  /** onhurt / onhit / dodge: only when the other 亚比 carries this mark (带有冰凤之印的目标). */
  ifFoeMark?: string;
  /** dodge: only blows of a 亚比 whose 双防 together are under the holder's. */
  ifWeaker?: boolean;
  /** onhurt: a blow of at least this share of the 体力 it had (减少大于或等于当前体力值的1/4). */
  minCurFrac?: number;
  /** onhurt: a blow whose damage is a multiple of 2. */
  dmgEven?: boolean;
  /** onhurt: only 普通 or 特殊攻击 (若受到特殊攻击则…). */
  onlyKind?: "phys" | "spec";
  /** onhurt: this share of the attacker's most 体力 off it (扣除对方一定体力值). */
  hurtF?: number;
  /** onhurt: 诅咒 on the attacker; its damage heals the holder (healOther). */
  curse?: boolean;
  healOther?: boolean;
  /** onhurt: the chance is this much for each layer of ifFoeMark on the attacker (印记越多，概率越高). */
  chanceByMark?: number;
  /** onhurt: a layer of this mark on the holder (获得1格正电能). */
  selfStack?: string;
  /** onhurt: a random element of the holder's goes for a status on the attacker (元素领域). */
  elements?: boolean;
  /** onhurt / onheal: `then` at most this many times. */
  cap?: number;
  /** onhit: a 护盾 of this share of the most 体力, this share of it healed, this share of the damage healed; a layer of a mark on the other. */
  shieldF?: number;
  healF?: number;
  healDmg?: number;
  stackFoe?: string;
  /** onheal: `then` comes on the other 亚比. */
  thenOther?: boolean;
  /** leech: of the 体力 it has, not its most. */
  cur?: boolean;
  /** stackEachTurn: one of these marks at random; on either 亚比 at random. */
  pool?: string[];
  eitherSide?: boolean;
  /** stackAt: the layers counted are the other 亚比's. */
  onOther?: boolean;
  /** reflect: more as the holder's 体力 falls (体力值越低反弹伤害越多). */
  byLowHp?: boolean;
  /** stagesEachTurn: when the other's stage is at its lowest, this chance of 诅咒 instead. */
  atMinCurse?: number;
  /** state: its 属性技能 of other 属性 than this one fail (狂战). */
  onlyAttr?: number;
  /** state: the chances of this skill's effects double meanwhile (技能曙光普照效果概率翻倍). */
  doubles?: string;
  /** dot: its turns start over when the giver uses a skill of this 属性 (任意超火系技能均可刷新炽火令的持续回合数). */
  refreshAttr?: number;
  /** stagesEachTurn: 10% more chance for each layer of this mark on the holder (自身魔龙之印越多概率越高). */
  markChance?: string;
  /** stagesEachTurn: this many single levels spread at random over `stats` (任意项属性共5级). */
  spread?: number;
  /** stackEachTurn: on both 亚比 (每回合全场亚比叠加1-2层青龙之印). */
  bothSides?: boolean;
  /** onhurt: only a blow of more than this many points (每次受到伤害超过500则…). */
  minLost?: number;
  /** onhurt: this many points off the attacker (每次受到攻击有40%令对方受到150点固定反伤). */
  hurtN?: number;
  /** stagesEachTurn: pick at random from `pick` to this many (任意1-2项). */
  pickMax?: number;
  // ---- batch G
  /** stateEachTurn / nextHit / atAct: only when this holds (for the holder, of the other). */
  when?: Cond;
  /** onhurt: half the time this instead of `then` (回复自身体力值40%或令对方进入异常状态). */
  orThen?: SkillEffects;
  /** nextHit: a 护盾 of this share of the damage (下回合攻击伤害的一半转化成护盾). */
  shieldDmg?: number;
  /** nextUse: this many more hits (下1回合使用泡泡连环技能可额外提升攻击次数5次). */
  addHits?: number;
  /** dodge: only blows of a skill of this 属性 (免疫超火技能伤害). */
  dodgeAttr?: number;
  /** dodge: not the blows sure to hit (闪避非必中技能). */
  notSure?: boolean;
  /** regen: only while that 圣域 is out (森罗圣域中自己每回合回复…). */
  whileField?: string;
  // ---- batch H
  /** reaper: only when the holder has less 体力 than this (体力低于400则直接死亡). */
  killUnder?: number;
  /** ppdrain: the holder falls when none of its skills has PP left (若对方所有PP值为0则扣除对方所有体力值). */
  zeroKill?: boolean;
  /** onhurt: the lasting effects of the same skill (on both 亚比) last this many rounds more (延长效果1回合). */
  extendAll?: number;
  /** onhurt: those of them that heal or guard grow by their first amount (叠加效果: regen add, screen mult). */
  stackUp?: boolean;
  /** dodge: not the blows of a skill of this 属性 (免疫超上古系以外技能). */
  dodgeNotAttr?: number;
  /** onhit: a heal of as many points as the holder's layers of this mark (回复与坚甲能量等量的体力值). */
  healMark?: string;
  /** onhit: n points healed for each raised level it cleared (根据清除的能力等级回复自身体力值). */
  clearHeal?: number;
  /** onheal: the 护盾 of f of the heal goes to the other 亚比 (当对方回复体力值时自身制造等量护盾). */
  shieldOther?: boolean;
  /** Its turns: the layers of this mark (the user's, or the other's), times mult, used up (持续回合数等于消耗的X数量). */
  turnsByMark?: { name: string; from?: "foe"; mult?: number };
  /** onhurt: only a blow of less than this many points (每次受到伤害低于500点则…). */
  maxLost?: number;
  /** onhurt: the chance is rolled before its useMark is spent (有概率消耗1个X…). */
  rollFirst?: boolean;
  /** onhurt: what comes when the useMark's last layer is spent (当自身的X全被消耗时…). */
  emptyThen?: SkillEffects;
  /** screen: used again while it lasts, f more taken off, at most max, its turns started over (再次使用则抗性效果叠加). */
  stackAdd?: { f: number; max: number };
  /** healMult: f less for each layer of this mark on the holder (每层印记减少对方10%的体力值回复效果). */
  perMarkMult?: { name: string; f: number };
  /** onhurt: the holder's screen of the same skill takes f more off, at most max (每次受到攻击则提升自身10%伤害抵抗能力). */
  screenUp?: { f: number; max: number };
  /** onuse: the kinds of skill (0 普通, 1 特殊, 2 属性). */
  useKinds?: number[];
  // ---- batch I (the 超系 亚比 of 2015–16: tools/data/pets-later.json)
  /** onuse: the holder's skills of this 属性 (自己使用超光技能): stats raised on the holder, by the chance. */
  useAttr?: number;
  /** dot: times the holder's layers of this mark (毒伤可叠加); none without a layer. */
  perMarkOf?: string;
  /** dot: it ends when the 亚比 that gave it leaves the field (自身退场时毒伤消失); its giver's side. */
  giverLeaves?: boolean;
  giverSlot?: 0 | 1;
  /** dot: not on a 亚比 of a 超系 (没有超系力量的亚比). */
  exceptChao?: boolean;
  /** dodge: only while the holder carries none of this mark (不拥有业火之印的亚比). */
  noMark?: string;
  /** onbreak: layers of 毒伤 on the one who broke it (当盾被击破时则为对方叠加2层毒伤). */
  poison?: number;
}

export interface SkillEffects {
  /** 有一定概率召唤X圣域 (shengyu.ts): the field's name and the chance (一定概率: half the time). */
  summon?: { name: string; chance: number };
  status?: StatusRoll;
  /** The statuses of the skill, each rolled apart (穿石之矛: 20%混乱, 20%束缚). */
  statuses: StatusRoll[];
  stages: StageChange[];
  drain?: number;
  drainCond?: Cond;
  /** 溢出的回复量会转化为自己的护盾: what the heal could not give becomes points of 护盾. */
  overShield?: boolean;
  recoil?: number;
  recoilChance?: number;
  /** 攻击全场 / 给全场亚比造成伤害: the whole field, the user too (the same blow on itself). */
  wholeField?: boolean;
  heal?: number;
  hits?: [number, number];
  /** A 连击's secondary effect ("每次攻击有10%概率…", "每次命中都会…") rolls for each hit. */
  perHit?: boolean;
  sure?: boolean;
  /** Sure to hit only when this holds (若对方比自己先出手，则必定命中…). */
  sureIf?: Cond;
  /** protect only by this chance (20%概率本回合无视对方攻击). */
  protectChance?: number;
  /** 一定概率秒杀，初始N%，每使用1次增加N%，成功后重置 (真武绝灭): the chance grows with each use. */
  ohkoGrow?: number;
  highCrit?: boolean;
  first?: boolean;
  /** 后发: moves after the other. */
  last?: boolean;
  recharge?: boolean;
  rechargeChance?: number;
  fixed?: number;
  /** The fixed damage at random up to this (命中后额外随机扣除对方100-300点体力值). */
  fixedMax?: number;
  /** 每次使用增加N点固定伤害，最多叠加M点: n more with each use, at most max. */
  fixedGrow?: { n: number; max: number };
  fixedChance?: number;
  fixedRange?: [number, number];
  ohko?: number;
  /** BOSS绝杀: the other side falls, its whole team, whatever guards it, nothing coming back. */
  bossKill?: boolean;
  /** X越高，Y越高 (雷之终曲: 自己攻击等级越高，成功率越高): what grows with what (RECONSTRUCTED amounts). */
  scale?: Scale[];
  /** The power as a Scale makes it (the engine's, at the time of the blow). */
  powerScale?: number;
  /** 暴击时额外造成N%伤害: a crit's damage times this more. */
  critBoost?: number;
  selfConfuse?: boolean;
  boost?: { chance: number; mult: number; cond?: Cond }[];
  /** The skill's accuracy instead of the table's (八方雷动: 命中很低). */
  acc?: number;
  // ---- the damage itself
  /** The damage, not by the formula: points, the user's or foe's level times, half the foe's HP… */
  dmg?:
    | { kind: "flat"; n: number }
    | { kind: "level"; a: number; b: number }
    | { kind: "foeLevel"; mult: number }
    | { kind: "hpFrac"; f: number }
    | { kind: "maxFrac"; f: number }
    | { kind: "range"; a: number; b: number }
    /** 对对方造成自己当前体力值3/4的伤害 (舍身诀). */
    | { kind: "selfHp"; f: number }
    /** 每个不良状态令对方受到N点伤害 (炎烬归一): n for each of the other's 不良状态. */
    | { kind: "perBad"; n: number }
    /** 消耗自身当前体力值的60%对对方造成与体力和攻击相关的高额伤害: f times the 体力 the user spent. */
    | { kind: "spent"; f: number };
  /** The damage dealt by dmg also heals the user (n points, or all of it). */
  dmgHeals?: number | "all";
  /** When cond holds: power times mult, power set, fixed damage added, or another drain. */
  powerIf?: { cond: Cond; mult?: number; multMax?: number; set?: number; add?: number; addMax?: number; drain?: number; power?: number; heal?: number; chance?: number }[];
  powerRange?: [number, number];
  /** Power by the HP: "low" (the less, the more), "high" (the more, the more), "foeHigh". */
  powerByHp?: "low" | "high" | "foeHigh";
  powerBySpeed?: "fast" | "slow";
  /**
   * 连续攻击N回合: the skill goes on by itself its N turns (min~N), its power growing each turn:
   * double, or +add. A miss takes the growth back to the start (攻击失误则清除加倍效果), save
   * when it grows whether it hits or not (always: 不管命中与否).
   */
  rollout?: { turns: number; add?: number; min?: number; always?: boolean };
  falseSwipe?: boolean;
  endeavor?: boolean;
  painSplit?: boolean;
  painSplitChance?: number;
  swapHp?: boolean;
  ohkoIf?: { chance: number; lowerLevel?: boolean; hpBelow?: number; cond?: Cond; byBase?: "atk" | "satk" };
  ignoreDef?: boolean;
  /** N%概率忽视对方防御/特防数值M%: that share of the defence left out, at that chance. */
  ignoreDefPart?: { chance: number; f: number; cond?: Cond };
  /** 额外扣除对方当前体力值的N% (惩戒): that share of the other's 体力 added to the blow. */
  extraCurFrac?: number;
  /** 若对方X则(…)概率翻倍 (狂狼烈焰, 落月噬星, 神锋裂刃, 赤炎长矛): the skill's chances doubled when cond holds. */
  chanceDoubleIf?: Cond;
  /** N%概率令自己增益属性翻倍 / 使对方的减益属性等级翻倍 (龙威燕颔, 星·翼斩). */
  doubleOwnUps?: number;
  doubleFoeDowns?: number;
  /** 若对方X则额外扣取对方最大体力值的1/2 (天罚雷击): that share of its most 体力 added, when cond holds. */
  extraMaxFrac?: { f: number; cond?: Cond; chance?: number };
  /** 附加对方等级的1到2倍固定伤害值 (乾坤武斗击): the other's level times a to b, added. */
  fixedFoeLevel?: [number, number];
  /** drain grows as the user's 体力 falls, to this share (体力值越低回复比例越高). */
  drainMax?: number;
  /** Nothing stops it: protects, dodges and shields (无法阻挡). */
  pierce?: boolean;
  critIf?: Cond;
  critChance?: number;
  extraHits?: { chance: number; n: number }[];
  /** After the hit: heal a fraction of the most HP (chance). */
  healAfter?: { f: number; chance: number; cond?: Cond };
  /** Before it acts: costs a fraction of the most HP, or points. */
  selfCost?: { f?: number; n?: number; current?: boolean; chance?: number };
  sacrifice?: boolean;
  bothFaint?: boolean;
  /** The foe's defence values lowered (令对方防御值减半: as 2 levels). */
  // ---- PP
  /** The other's PP: n off each skill, "all" of it, or "to1": down to 1 (风起云涌). */
  ppFoe?: { n: number | "all" | "to1"; last?: boolean; chance: number; cond?: Cond };
  ppSelf?: number;
  ppSelfAll?: boolean;
  // ---- healing and statuses of the user
  healFull?: boolean;
  healFlat?: number;
  healChance?: number;
  /**
   * 护盾 made by the skill: of the most 体力 (max), of the damage dealt (dmg), of the 体力 now (hp),
   * of the 体力 lost (lost), of the user's 基础 value of stat (base), or n points; at most cap; part:
   * it takes only that share of each blow (超岩壁存在时可吸收50%的伤害).
   */
  makeShield?: { kind: "max" | "dmg" | "hp" | "lost" | "n" | "base"; f?: number; n?: number; cap?: number; stat?: StatKey; part?: number };
  /** 清空全场X等级: those stages back to 0 on both sides. */
  resetStats?: StatKey[];
  /** 获得N层X (印记, 之印, 古魂 …): layers of a mark on the user, the other, or both. */
  stacks?: { who: "self" | "foe" | "both"; name: string; n: number; nMax?: number; cond?: Cond; chance?: number }[];
  /** 使对方身上古魂印记翻倍: the layers of a mark doubled. */
  stacksDouble?: { who: "self" | "foe"; name: string };
  /** 消耗所有X，每层…: for each layer of a mark (used up), points of values and a heal. */
  perLayer?: {
    name: string;
    /** The other's layers (消耗对方身上所有X); kept, not used up (每层古魂印记额外回复…). */
    from?: "foe";
    keep?: boolean;
    stats?: StatKey[];
    n?: number;
    healF?: number;
    /** 回复扣除的属性数X200点体力值: points a layer; 全技能1点PP a layer. */
    healN?: number;
    pp?: number;
    /** Levels a layer: `pick` of stats each, or `spread` single levels among them (共N级); on the other when foe. */
    ups?: { stats: StatKey[]; delta: number; pick?: number; spread?: number; distinct?: boolean; foe?: boolean };
    /** 每消耗1层印记保护属性1回合: rounds of guard a layer. */
    guard?: number;
    /** Before the blow: more hits, power N% and 秒杀 N% a layer; a status at N layers or more. */
    hits?: number;
    powerPct?: number;
    ohko?: number;
    statusAt?: { n: number; name: StatusName };
    /** 每层印至少保留自身10%体力值1回合: the 体力 kept, f a layer, for holdTurns rounds. */
    holdF?: number;
    holdTurns?: number;
    /** (batch I) 消耗的印越多持续回合中免疫伤害概率越高: a dodge of this chance a layer, for dodgeTurns. */
    dodge?: number;
    dodgeTurns?: number;
    /** (batch I) Only when this holds (若伤害超过600则…，削弱的数量与消耗的X一致). */
    cond?: Cond;
  }[];
  /** 击破X: the other's layers of the mark go (its holder's 当X被击破时… on the user's side). */
  breakMark?: string;
  /** 提升全数值N点 / 吸取对方N点双防数值: points of the battle values (not 等级), on the user or the other, or taken. */
  statPts?: { who: "self" | "foe"; stats: StatKey[]; n: number; steal?: boolean }[];
  statPtsIf?: Cond;
  /** 清空对方身上持续性效果: the other's lasting effects go. */
  clearFoeTimed?: boolean;
  /** 令对方诅咒 (RECONSTRUCTED: the later status as a lasting 1/8 of the most 体力 a round, 3 rounds). */
  curse?: { chance: number; healOther?: boolean; perMark?: { name: string; add: number } };
  /** 自身每拥有1层X则提升5%的转化率: the drain more for each layer of the user's mark. */
  drainPerMark?: { name: string; add: number; consume?: boolean };
  /** 消耗所有X，每层使技能威力提升N / 每个X提升技能威力N点: power per layer of the user's mark (used up). */
  stackPower?: { name: string; per: number; consume: boolean; from?: "foe" };
  /** 斩杀N点体力以下亚比: a foe left with n or less falls (grow more for each round it has been out). */
  execute?: { n: number; grow?: number };
  /** 倒置: the stages turned over (all, or only the raised / lowered ones), on each side. */
  invert?: { self?: "all" | "up" | "down"; foe?: "all" | "up" | "down" };
  /** invert only by this chance. */
  invertChance?: number;
  /** 附加N种不良状态: n of the bad statuses at random, by this chance. */
  badStatuses?: { n: number; chance: number };
  /** PP taken from every skill of the other: a range (吸取对方全部PP值1~3点), the user's back when stolen. */
  ppRange?: { a: number; b: number; steal?: boolean; chance: number; cond?: Cond; healPer?: number; last?: boolean };
  /** The flat heal's chance while this holds (月华圣域中回复概率上升至15%). */
  healChanceIf?: { cond: Cond; chance: number };
  /** A flat heal that comes only when this holds (若已受到伤害则回复300点体力值). */
  healFlatIf?: { n: number; cond: Cond };
  cure?: boolean;
  /** The other's 不良状态 cleared (清除对方不良状态, after the blow). */
  cureFoe?: boolean;
  /** 清除对方X状态 (死之噩梦, 生之极乐): that one status of the other's, at the end of the act. */
  clearFoeStatus?: { name: StatusName; cond?: Cond };
  sleepAfter?: number;
  // ---- stages beside stages[]
  clearFoeUps?: { chance: number; stats?: StatKey[]; cond?: Cond; sureIf?: Cond };
  restoreOwn?: { chance: number; cond?: Cond };
  resetFoe?: boolean;
  /** resetFoe only by this chance (40%概率重置对方能力等级). */
  resetFoeChance?: number;
  resetSelf?: boolean;
  swapStages?: boolean;
  copyFoeUps?: { chance: number };
  passDowns?: boolean;
  /** passDowns only by this chance (25%概率将我方减益能力等级转移给对方). */
  passDownsChance?: number;
  /** 将自己的(负面或)异常状态转移给对方: all the user's statuses (and lowered levels) go to the other. */
  passAll?: { chance: number; downs?: boolean };
  stealStages?: { stats: StatKey[]; delta: number; minDmg?: number; chance?: number; cond?: Cond; pick?: number; perRound?: boolean; deltaMax?: number; doubleIf?: Cond };
  /** 吸取对方N点体力值: after the blow, n off the other and back to the user. */
  stealHp?: { n: number; cond?: Cond; f?: number; chance?: number; perMark?: { name: string; from?: "foe" } };
  /** 防御与攻击，特防与特攻 swap their stages. */
  swapOwnStages?: boolean;
  // ---- lasting things
  timed: Timed[];
  field?: { up: number; upPct: number; down?: number; downPct?: number; turns: number };
  charge?: boolean;
  chargeFirst?: boolean;
  /** 蓄力N回合: the turns of gathering before the blow (1 when not said). */
  chargeTurns?: number;
  lock?: { turns: [number, number]; after: "confuse" | "rest" | "heal" | "none"; healF?: number };
  protect?: boolean;
  endure?: "revive" | "reviveOnce";
  destiny?: boolean;
  /**
   * At the end of a later turn: rebirth is 满状态回复 and the other 害怕 (神圣涅槃), stages its
   * stage change (潜龙勿用), badStatus one of the bad statuses by chance.
   */
  delayed?: {
    who: "self" | "foe";
    turns: number;
    kind: "healFull" | "sleep" | "flat" | "hpFrac" | "maxFrac" | "kill" | "hpTo1" | "rebirth" | "stages" | "badStatus";
    n?: number;
    f?: number;
    stats?: StatKey[];
    delta?: number;
    chance?: number;
    /** flat: from n to max at random (200-350点固定伤害). */
    max?: number;
  };
  /** By this chance the user or the other (half and half) stops its next turn (原子爆裂). */
  eitherStops?: number;
  trap?: [number, number];
  forceSwitch?: boolean;
  /** forceSwitch / swapStages by this chance. */
  forceSwitchChance?: number;
  /** forceSwitch only when this holds (若后手则逼退对方). */
  forceSwitchIf?: Cond;
  swapChance?: number;
  nextFullHeal?: boolean;
  reviveNext?: boolean;
  /** After a KO of the foe: heal this fraction of the most HP. */
  healOnKO?: number;
  /** 解除自己冰冻状态 (or 烧伤). */
  unstatus?: StatusName;
  /** 本回合受到伤害时至少为自己保留1点体力值. */
  hold?: boolean;
  /** Each use in a battle less sure (protect, hold). */
  fade?: boolean;
  /** dmg lands only by this chance (鬼火: 一定概率). */
  dmgChance?: number;
  /** Its stage changes only on a crit (暴击后). */
  stagesIfCrit?: boolean;
  /** 回复敌我双方的体力值. */
  healBoth?: boolean;
  /** 本回合自己若被对方打败，则扣除对方所有技能的PP. */
  grudge?: boolean;
  /** 本回合: the damage taken this turn heals instead (混沌吸收). */
  absorbHit?: boolean;
  /** The user rests this many turns after (霜冻风暴: 3). */
  rechargeTurns?: number;
  ohkoDoubleIf?: Cond;
  /** 重置双方提升的能力等级. */
  clearBothUps?: boolean;
  /** This turn: of the foe's damage the user takes `take` and sends `reflect` back (水晶之镜, 反击). */
  shield?: { take: number; reflect: number; kind?: "phys" | "spec"; ifFirst?: boolean; ifAlive?: boolean; chance?: number; flat?: [number, number] };
  /** 若对方不出手攻击，则技能使用失败 (强袭陷阱). */
  needFoeAttack?: boolean;
  /** 若…则效果翻倍 (狂龙逆袭, 光明漩涡, 圣光气功波): its changes, steals and heals doubled when this holds. */
  effectDoubleIf?: Cond;
  /** 若击败对方则回复满状态 / 恢复初始状态 (原初之一, 源灵镇魂, 舍身诀): when the blow fells the other. */
  onKill?: { heal?: number; pp?: boolean; cure?: boolean; reset?: boolean; restore?: boolean; ifMark?: string };
  /** 每次攻击有N%概率削弱对方双攻或双防数值M% (万界必破): the values cut, for the battle. */
  valueCut?: { chance: number; f: number; sets: StatKey[][]; selfChance?: number };
  /** 对方身上每个不良状态会使伤害增加N点 / 转化效果提升N%: per 不良状态 of the other. */
  perFoeStatus?: { fixed?: number; drain?: number };
  /** A protect that fails heals this much (使用失败则回复). */
  failHeal?: number;
  /** The stages fail by 1 - their chance: then this much HP is lost (七十二变). */
  failCost?: number;
  /** 将自己不良状态转移给对方. */
  passStatus?: boolean;
  /** 按比例调换双方体力 when the user's share is lower: chance. */
  swapHpRatio?: number;
  /** Each crit heals this fraction of the most HP (龙虎乱舞). */
  critHeal?: number;
  /** Heals this fraction of the HP lost (龙神庇护). */
  healLost?: number;
  /** By this chance, heals f of the HP lost (风银破: 30%概率回复已损失血量的80%). */
  healLostIf?: { f: number; chance: number; cond?: Cond };
  /** The heals' chances (healChance, healLostIf) are sure while this holds (若对方已混乱则必定回复). */
  healSure?: Cond;
  /** 束缚 for as many turns as hits (黏黏黏). */
  bindHits?: boolean;
  /** A status by the number of hits (镜像世界). */
  hitStatus?: Record<number, StatusName>;
  /** At the end of the turn the foe heals this much (灵魂超度). */
  healFoeEnd?: number;
  /** 双攻、双防和速度基础数值 up by pct, at most max times a battle. */
  baseUp?: { pct: number; max: number };
  /** The foe's 基础 value lowered by n points. */
  baseDown?: { stat: "atk" | "satk"; n: number };
  /** By this chance the foe's raised defence stages do not count. */
  ignoreUps?: number;
  /** By this chance the stage changes count twice. */
  stageDouble?: number;
  /** More hits when this holds (奥特冰刃: 若对方处于冰冻，可多攻击2次), or this many. */
  hitsIf?: { cond: Cond; add?: number; set?: number; range?: [number, number]; chance?: number };
  /** Copies all the foe's stages (回忆收集), not only its raised ones. */
  copyAll?: boolean;
  /** The stage changes, regen… go to the user by this chance, else to the foe (命运). */
  fate?: number;
  /** Fixed damage, halved when the foe resists the skill's 属性, ×1.5 when weak to it. */
  dmgByType?: boolean;
  /** Its chances grow with each use in a battle. */
  grow?: boolean;
  /** Gives the foe a mark that lowers its 双攻基础数值 by downPct (陶醉). */
  markFoe?: { name: string; downPct: number };
  /** Uses this many PP. */
  ppCost?: number;
  /** Adds half the power of the foe's last skill. */
  copyPower?: boolean;
  /** For each 亚比 in the fight with this trait (马戏团, 超暗黑): its damage times power, its stages. */
  trait?: { name: string; side?: "self" | "all"; power?: number; stats?: StatKey[]; delta?: number; deltaMax?: number; statmult?: { stats: StatKey[]; mult: number; turns: number } };
  /** 秒杀 that fails kills the user (命运硬币). */
  ohkoFailFaint?: boolean;
  /** ppSelf only by this chance. */
  ppSelfChance?: number;
  /** The lasting effects of this skill go when it comes (不能和“X”同时存在). */
  exclusiveWith?: string;
  /** protect only when the user moves first. */
  protectIfFirst?: boolean;
  /** Its damage-power grows by `add` for each hit (大道无形). */
  perHitPower?: number;
  /** The power by the speeds (powerBySpeed) up to this, reached at twice the other's 速度 (神威冲击: 威力最高为500). */
  powerMax?: number;
  /** stageDouble only while this holds (幻灵圣域中有一定概率提升效果翻倍). */
  stageDoubleIf?: Cond;
  /** invert only while this holds (若后手则概率倒置对方增益属性). */
  invertCond?: Cond;
  /** recharge only while this holds (若击杀对方则…，否则下回合停止行动). */
  rechargeIf?: Cond;
  /** 对方已中异常状态则吸收对方体力值N，若没有则附加一个异常状态 (理智崩坏). */
  statusOrSteal?: number;
  /** 扣除自身100-600点体力值作为额外固伤 (狂暴): the cost, the same points added to the blow. */
  selfCostDmg?: [number, number];
  /** 附加我方体力的一定比例作为额外固伤 (圣诞之拳): this share of the user's 体力 added. */
  fixedSelfHp?: number;
  /** 每次回复50-150体力值 (木叶连击): a heal for each hit. */
  healPerHit?: [number, number];
  /** 回复自身200-500点体力值 (撼动大地). */
  healRange?: [number, number];
  /** 伤害的30%-130%用于回复自身 (虎魄寒霜): the drain at random in the range. */
  drainRange?: [number, number];
  /** makeShield only while this holds (若对方已冰冻则制造800点寒霜护盾). */
  makeShieldIf?: Cond;
  /** 复制对方提升的属性，30%效果翻倍 (超·魔能). */
  copyDouble?: number;
  /** 本回合被对方击败则满状态复活并令对方害怕 (不朽之念): with endure, the status on the one who felled it. */
  reviveStatus?: StatusName;
  /** 若速度等级比对方低则交换双方速度 (刃爆): the 速度等级 swapped when the user's is lower. */
  swapSpdIfSlower?: boolean;
  // ---- batch G
  /** 为自己下一只出场的亚比提升全属性1级: the levels of the user's side's next 亚比 out. */
  nextOut?: { stats: StatKey[]; delta: number };
  /** 若伤害超过300超过的部分用来回复自身体力值: the damage over n heals the user. */
  healOver?: number;
  /** 每吸取1级回复自身80点: n for each level the steal takes. */
  stealHeal?: number;
  /** 75%概率扣除对方500点体力值，25%概率回复对方500点体力值: n off the other by the chance, else n back to it. */
  gambleHp?: { n: number; chance: number };
  /** 削弱全场双攻数值50%: the values cut on both, for the battle. */
  valueCutAll?: { stats: StatKey[]; f: number };
  /** 吸取对方攻击数值8%: f of the other's values to the user, for the battle (more when more.cond holds); only when cond holds. */
  valueSteal?: { stats: StatKey[]; f: number; cond?: Cond; more?: { cond: Cond; f: number } };
  /** 清空全场…所有持续技能效果: the lasting effects of both go. */
  clearAllTimed?: boolean;
  /** 保护回合数为清除的等级数/2，至少保护1回合: a guard for half the levels the clearing took. */
  guardByCleared?: boolean;
  /** 每削弱对方3级属性则提升自身攻击1级: delta of stats for each n levels the other lost by the skill. */
  perLowered?: { n: number; stats: StatKey[]; delta: number };
  /** 概率下回合停止对方行动: by this chance the other rests its next round. */
  foeRestNext?: number;
  /** 将攻击等级全部转化为双防等级: the raised 攻击等级 go to 防御 and 特防. */
  atkToDef?: boolean;
  /** The 护盾 made is doubled when this holds (在皓月状态下护盾值翻倍). */
  shieldDoubleIf?: Cond;
  /** 一定概率自己进入异常状态并回复150体力: by this chance one of the bad statuses on the user, and a heal. */
  selfBad?: { chance: number; heal?: number };
  /** The damage not by the formula times mult when cond holds (若我方速度等级高于对方则造成额外伤害). */
  dmgMoreIf?: { cond: Cond; mult: number };
  /** The protect's chance, add more when cond holds (幻灵圣域中无视攻击概率提升20%). */
  protectChanceIf?: { cond: Cond; add: number };
  /** 每第N次命中则永久提升此技能威力M点: its power, for the battle, n more every `every` uses that hit. */
  powerGrow?: { n: number; every: number };
  /** clearFoeTimed only when this holds (若对方体力值大于我方则再清空对方持续技能效果). */
  clearFoeTimedIf?: Cond;
  /** The revive (endure) only by this chance, with this share of the most 体力 (有50%复活并回复自己最大体力值的1/2). */
  reviveChance?: number;
  reviveF?: number;
  /** The revive only once a battle (只能复活1次). */
  reviveOnce?: boolean;
  // ---- batch H
  /** The fixed damage times mult when cond holds (幻灵圣域中附带固伤提升至1.5倍). */
  fixedMultIf?: { cond: Cond; mult: number };
  /** The drain of a skill used several turns in a row halves each turn (每回合回复比例减半). */
  drainHalves?: boolean;
  /** 对有风暴效果的目标连续使用威力叠加，最多叠加4次: power times the uses in a row (at most max), when cond holds. */
  streakPower?: { cond?: Cond; max: number };
  /** 消耗2个水元素…: when the user has n layers of the mark, they go and then comes with this use. */
  spend?: { name: string; n: number; then: SkillEffects }[];
  /** 将身上所有元素融入体内每个元素回复自身15%的最大体力值；若融入了水火雷3种元素则提升…: the user's 元素 used up. */
  fuseElements?: { healF: number; stats: StatKey[]; delta: number };
  /** 扣除全场亚比1~5点PP值，若扣除1~2点PP值则再触发提升效果: PP off every skill of both, the raise again on a low roll. */
  ppBoth?: { a: number; b: number; again?: [number, number]; cond?: Cond };
  /** selfBad only when this holds (若未击败对方则令自身进入异常状态). */
  selfBadIf?: Cond;
  /** 当对方命中等级小于0时附加额外伤害，等级越低伤害越高: per points for each level of the other's stat under 0. */
  fixedByFoeLow?: { stat: StatKey; per: number };
  /** (a mark's then) f of the other's 体力 off it (当叠满3层日光后扣除对方当前体力值的1/2). */
  hurtFoeCur?: number;
  /** 30%概率清除双防等级或为自身叠加1层印: by the chance the other's raised levels of stats go, else layers of a mark on the user. */
  clearOr?: { chance: number; stats: StatKey[]; name: string; n: number };
  /** 若暴击则消耗所有坚甲能量爆发额外固伤: on a crit, fixed damage of the user's layers of the mark, used up. */
  stackFixed?: { name: string };
  /** 概率会被耀光重生重置: the uses of this skill counted from 0 again when the user uses the skill named so. */
  usesResetBy?: string;
  /** 停止行动1~4回合后…: the turns of gathering at random from chargeTurns to this. */
  chargeTurnsMax?: number;
  /** 停止行动越久，秒杀概率越高: 秒杀 by this chance for each turn gathered. */
  ohkoPerCharge?: number;
  /** 若先手则触发技能X的效果: after the blow, by the chance, what the skill named does (its words read), when cond holds. */
  trigger?: { cond?: Cond; chance: number; then: SkillEffects }[];
  // ---- batch I (the 超系 亚比 of 2015–16: tools/data/pets-later.json)
  /** With the revive (endure): the one who felled it falls (若本回合被击杀，则恢复满状态并秒杀对方). */
  reviveKo?: boolean;
  /** 令对方附带毒伤…，毒伤可叠加: layers of 毒伤 on the other, each a share of its 体力 a round (Battle.poison). */
  poison?: number;
  /** 对方每层毒伤额外增加吸取比例5%: the damage's share of the most 体力 more for each layer of the other's mark. */
  dmgPerFoeMark?: { name: string; add: number };
  /** 卧龙状态下吸收本回合受到的伤害作为护盾: while this holds, this round's blows become 护盾 instead. */
  absorbShieldIf?: Cond;
  /** 每箭造成1回合的100点流血效果: n points of bleeding for each hit, for these turns; twice when doubleIf holds. */
  bleed?: { n: number; turns: number; doubleIf?: Cond };
  /** …或…: one of these at random with each use (回复自身一定体力值或提升…). */
  oneOf?: SkillEffects[];
  /** 使用后体力值低于最大体力值80%则可重复触发技能X: what the skill does comes again while cond holds, at most max times. */
  repeatIf?: { cond: Cond; max: number };
  /** 清空超土系以外亚比身上的持续技能效果: the lasting effects of every 亚比 not of this 属性 go. */
  clearTimedNotAttr?: number;
  /** 自身最大体力值越高威力越大: the power by the user's most 体力 (RECONSTRUCTED: a fifth of it, 400 at most). */
  powerByMaxHp?: boolean;
  /** resetFoe only when this holds. */
  resetFoeIf?: Cond;
}

export interface StatusRoll {
  name: StatusName;
  /** One of these at random instead of name (烧伤或麻痹, 束缚、中毒或寄生任意异常状态). */
  pickOf?: StatusName[];
  chance: number;
  turns?: [number, number];
  self?: boolean;
  cond?: Cond;
  /** The chance grows as the user's HP falls (魔电闪). */
  byLowHp?: boolean;
  /** The chance grows with the user's 速度 stage (火烧千里). */
  bySpeed?: boolean;
  /** The chance doubles when this holds (灵冰幻舞). */
  doubleIf?: Cond;
  /** Another chance when this holds (斗破轩辕: 50% on a crit). */
  condChance?: { cond: Cond; chance: number };
  /** 每层X提高6%概率: so much more for each layer of the mark (the other's, or the user's). */
  perMark?: { name: string; add: number; from?: "self" | "foe" };
  /** 每次使用概率提升10%，令对方停止行动后概率重置: so much more for each use since it last landed (more when growIf holds). */
  growBy?: number;
  growIf?: { cond: Cond; n: number };
}

// ---------------------------------------------------------------- reading

const CN: Record<string, string> = { 一: "1", 二: "2", 两: "2", 三: "3", 四: "4", 五: "5", 六: "6", 七: "7", 八: "8", 九: "9", 十: "10" };
const FRACS: Record<string, string> = { 四分之一: "1/4", 三分之一: "1/3", 二分之一: "1/2", 三分之二: "2/3", 八分之一: "1/8" };

/** The description as the readers take it: half-width signs, digits for 一二两三…, the synonyms. */
export function normalise(desc: string): string {
  let d = String(desc || "")
    .replace(/％/g, "%")
    .replace(/[～〜]/g, "~")
    .replace(/(\d)\s*[-－—]\s*(\d)/g, "$1~$2")
    .replace(/[（]/g, "(")
    .replace(/[）]/g, ")")
    .replace(/[：]/g, ":")
    .replace(/[“”"]/g, "")
    .replace(/[３]/g, "3")
    // The names of the skills set off (灵兽之域•南: the table's 灵兽之域·南; 超·磁暴: 超·磁爆).
    .replace(/•/g, "·")
    .replace(/超·磁暴/g, "超·磁爆")
    .replace(/机率/g, "概率")
    .replace(/回避/g, "闪避")
    .replace(/对手/g, "对方")
    .replace(/连续攻击敌人/g, "连续攻击对方")
    .replace(/催眠/g, "睡眠")
    .replace(/先发后至/g, "先发")
    .replace(/普攻攻击/g, "普通攻击")
    .replace(/普通攻击和特殊攻击|特殊攻击和普通攻击|普通和特殊/g, "普通攻击与特殊攻击")
    .replace(/等级的等级/g, "的等级")
    .replace(/(\d)等级/g, "$1级")
    .replace(/(\d)个等级/g, "$1级")
    .replace(/(\d+)\s*个回合/g, "$1回合")
    .replace(/，(?:此)?技能威力(?=加倍|提升至\d)/g, "，威力")
    .replace(/(\d+)%(?=削弱|提升|令|使|降低)/g, "$1%概率")
    .replace(/次回合自己无法行动/g, "下回合自己停止行动")
    .replace(/若暴击，(?:则)?(?=提升)/g, "暴击后")
    // The words of the skills of 2013–14 for what the era's say otherwise.
    .replace(/必中(?!技)/g, "必定命中")
    .replace(/每次被攻击/g, "每次受到攻击")
    .replace(/提高(?=自己|自身|对方)/g, "提升")
    .replace(/恢复(?=\d+点|\d+%|最大体力值)/g, "回复")
    .replace(/(?<!来)转化(?=回复)/g, "转化来")
    .replace(/^(命中后?)?有(?=\d+%)/g, "$1")
    .replace(/(命中后?)有(?=\d+%概率)/g, "$1")
    .replace(/(?<=每次命中|每次攻击|每次受到攻击)有(?=\d+%)/g, "")
    .replace(/(\d+%概率)额外(?=提升|削弱|降低)/g, "$1")
    .replace(/(麻痹|害怕|冰冻|睡眠|烧伤|中毒|混乱|束缚|衰弱|寄生)，(?=(?:麻痹|害怕|冰冻|睡眠|烧伤|中毒|混乱|束缚|衰弱|寄生)(?:、(?:麻痹|害怕|冰冻|睡眠|烧伤|中毒|混乱|束缚|衰弱|寄生))*或)/g, "$1、")
    .replace(/伤害抗性/g, "伤害抵抗能力")
    .replace(/(\d+)回内/g, "$1回合内")
    // 保护属性不被削弱1-2回合: its longer (RECONSTRUCTED); 并有20%吸取 …: 20%概率.
    .replace(/不被削弱(\d+)[-~](\d+)回合/g, "不被削弱$2回合")
    .replace(/有(\d+)%(?=吸取|偷取|倒置)/g, "有$1%概率")
    // 提升1-2级特攻 (混沌侵蚀): the usual order.
    .replace(new RegExp(`提升(\\d+)(?:[-~](\\d+))?级(${STAT_RE})`, "g"), (_w, a: string, b: string | undefined, st: string) => `提升自己${st}${a}${b ? "~" + b : ""}级`)
    .replace(/我方单体(?=攻击|防御|特攻|特防|速度|命中|闪避|暴击)/g, "自己")
    .replace(/我方保护属性/g, "保护自己属性")
    // 对方每受到束缚伤害一次就有 / 每次束缚造成伤害则 / 对方每受寄生或中毒伤害1次，都有: the usual words.
    .replace(new RegExp(`(?:对方)?每受到?(${ST}(?:或${ST})?)伤害(?:一|1)次，?(?:就|都|则)?有`, "g"), "对方每次受到$1伤害则有")
    .replace(new RegExp(`每次(${ST})造成伤害则`, "g"), "对方每次受到$1伤害则")
    .replace(/给对方单体造成一定伤害，/g, "")
    .replace(/先发[（(]\+\d+[)）]/g, "先发")
    .replace(/回合结束时(\d+)%概率额外提升/g, "回合末有$1%概率额外提升")
    .replace(/，免疫效果不能叠加/g, "")
    .replace(/随机(?=提升(?:自己|自身)?[^，。；]{0,16}?各\d+[~-]\d+级)/g, "")
    // 若先手则伤害提升50%并且提升自身闪避2级 (新月破云): both under it.
    .replace(/(若[^，。；则]{1,10}则)((?:伤害|威力)提升\d+%)并且/g, "$1$2，$1")
    .replace(/回复(自己|自身)1半体力值/g, "回复$1一半体力值")
    // 生命值 is 体力值 (幽镜, 天罚雷击); 疾风掠火's own reader keeps its word.
    .replace(/(?<!扣除自身最大)生命值/g, "体力值")
    .replace(/伤害量/g, "伤害")
    .replace(/(\d+)回后内/g, "$1回合内")
    .replace(/任意两项/g, "任意2项")
    .replace(/任意三项/g, "任意3项")
    .replace(/每回合(?=免疫异常状态)/g, "")
    .replace(/(?<=回复(?:自身|自己))(\d+%)的最大体力值/g, "最大体力值的$1")
    // 本回合不会进入异常或不良状态 (魂耀): this round only.
    .replace(/本回合不会(?:进入|陷入)异常或不良状态/g, "1回合内不会陷入异常状态")
    .replace(/不会进入异常或不良状态|免疫异常状态|免疫异常和不良状态|不会陷入异常或不良状态/g, "不会陷入异常状态")
    .replace(/保护(?:自己|自身)?属性(?:等级)?(\d+)回合(?:内)?不被削弱/g, "自己属性能力等级不能被削弱$1回合")
    .replace(/下回合(?:的)?攻击必定命中/g, "下回合必定命中")
    .replace(/(?:将)?(?:给对方)?(?:造成的?)?伤害(?:值)?的?(\d+%|\d+\/\d+)(?:用来|用于|转化为)回复(?:自身|自己)/g, "将伤害值的$1转化来回复自己")
    .replace(/保护(?:自己|自身)?属性不能被(?:降低|削弱)/g, "自己属性能力等级不能被削弱")
    .replace(/对已(麻痹|害怕|冰冻|睡眠|烧伤|中毒|混乱|束缚|衰弱|寄生)的?目标/g, "若对方已$1则")
    // 复制对方提升的能力等级加给自己 (炽龙伐罪, 闪现): the copy is the user's.
    .replace(/(复制对方提升的(?:属性能力|属性|能力)?(?:等级)?)加给自己/g, "$1")
    // 提升自己攻击1级1级 (火尖枪): the level once.
    .replace(/(\d+级)\1/g, "$1")
    // 20%概率提全属性1级 (霸龙超岩击).
    .replace(/概率提(?=全属性|自己|自身)/g, "概率提升").replace(/概率提升全属性/g, "概率提升自己全属性")
    // 命中(后)(有)概率削弱… / 并有概率令对方麻痹 (空间碎裂击, 雷光爆裂, 煜阳神灭): 一定概率 (its growth read apart).
    .replace(/(命中(?:后|则)?|并)有?概率(?=削弱|降低|令|提升)/g, "$1一定概率")
    // 复制 / 清空对方提升的属性等级 (能力侦测): the 能力等级.
    .replace(/对方提升的属性等级/g, "对方提升的能力等级")
    // …，之后必定清除对方提升的属性能力等级 (瞬灵逆转).
    .replace(/(复制对方提升的(?:属性能力|能力)?等级)，之后必定清除/g, "$1，清除")
    // 效果不可叠加: one at a time, as every lasting effect here (秩序之光: 伤害抵抗持续3回合，抵抗效果不可叠加).
    .replace(/，?(?:抵抗)?效果不可叠加/g, "")
    .replace(/，伤害抵抗(?=持续\d+回合)/g, "，")
    // 50%概率提升自己攻击1级，20%概率提升2级 (战怒): the second of the same stat.
    .replace(/(提升自己([^，。；\d]{2,8}?)(?:等级)?\d+级)，(\d+)%概率提升(\d+)级/g, "$1，$3%概率提升自己$2等级$4级")
    // 使用时未受到攻击，则…，否则… (潜行) / 若攻击前未受到伤害则…，否则… (摄魂夺魄): the second under 受到.
    .replace(/(?:若)?(?:使用时|攻击前|出手前)未受到(攻击|伤害)，?则([^，。；]+)，否则/g, "若未受到$1则$2，若受到$1则")
    .replace(/(\d+)%(?:概率)?秒杀已(麻痹|害怕|冰冻|睡眠|烧伤|中毒|混乱|束缚|衰弱|寄生)的目标/g, "若对方已$2则$1%概率秒杀对方")
    .replace(/(?:清空|清除)对方(?:提升|增益)的?属性(?!能力)(?:等级)?/g, "清除对方提升的能力等级")
    .replace(/并有(?=\d+%)/g, "并")
    .replace(/保护自身并属性/g, "保护自身属性")
    .replace(/最大体力(?!值)(\d+%)/g, "最大体力值的$1")
    .replace(/(?<=[，、；]|^)伤害(?:的)?(\d+%)(?:用于)?回复(?:自己|自身)?(?:体力值?)?/g, "将伤害值的$1转化来回复自己")
    .replace(/全场非超?[^，。、\s]{1,3}系(?:以外)?(?:的)?亚比/g, "对方")
    .replace(/全场超?[^，。、\s；]{1,3}系以外(?:的)?亚比/g, "对方")
    .replace(/(?<=自身|自己)添加(?=\d+层)/g, "获得")
    .replace(/以外全属性/g, "外全属性")
    .replace(/(?<=每次受到伤害)有(?=\d+%)/g, "")
    .replace(/对面/g, "对方")
    .replace(/该单位/g, "对方")
    .replace(/敌方1体/g, "对方")
    .replace(/敌方全体/g, "对方全体")
    .replace(/护盾持续时间内/g, "护盾存在时")
    .replace(/(?<=攻击|防御|特攻|特防|速度|命中|闪避|暴击)以外(?=任意)/g, "外")
    .replace(/对方(\d+)回合内属性不能提升/g, "令对方属性不能提升$1回合")
    .replace(new RegExp(`(?<=若[^，。；]{0,12}则)吸取(?=(?:${STAT_RE}))`, "g"), "吸取对方")
    .replace(/提升自己提升(?=伤害)/g, "提升自己")
    .replace(/(\d+%)的概率/g, "$1概率")
    .replace(/(?<=[\u4e00-\u9fa5]{2}外)的(?=全属性)/g, "")
    .replace(/(?:自身|自己)属性(?:等级)?无法被削弱/g, "自己属性能力等级不能被削弱")
    .replace(/，使用次数越多，?成功率越低/g, "，一场战斗使用次数越多，成功率越低")
    .replace(/(?<=状态，)此技能(?=威力|伤害)/g, "")
    .replace(/命中(\d+)次则/g, "若次数为$1则")
    .replace(/(?<![若如果])(?<=^|，|；)对方已(麻痹|害怕|冰冻|睡眠|烧伤|中毒|混乱|束缚|衰弱|寄生)则/g, "若对方已$1则")
    .replace(/附加固定伤害(\d+)点/g, "附加$1点固定伤害")
    .replace(/吸取已(麻痹|害怕|冰冻|睡眠|烧伤|中毒|混乱|束缚|衰弱|寄生)的?目标/g, "若对方已$1则吸取对方")
    .replace(/高概率(?=令|使|(?:麻痹|害怕|冰冻|睡眠|烧伤|中毒|混乱|束缚|衰弱|寄生)对方)/g, "70%概率")
    .replace(/(?<=\d回合)均(?=有\d+%概率免疫)/g, "")
    .replace(/每次命中后(?=有?\d+%|提升|削弱|降低)/g, "每次命中")
    .replace(/一场战斗中(?=使用次数越多)/g, "一场战斗")
    .replace(/随机爆发(\d+)[-~～](\d+)点威力/g, "随机爆发$1~$2威力")
    .replace(/清空(?=对方最后使用的技能PP\d+点)/g, "扣除")
    // 每次攻击或受到攻击X (伏尔甘之咒): X on each blow given and on each taken.
    .replace(/每次攻击或受到攻击((?:有|则)?[^，。；]+)/g, "每次攻击$1，每次受到攻击$1")
    // 回复1/4自己最大体力值 (超钢圣星): the reader's word order.
    .replace(/回复(\d+\/\d+|\d+%)(?:自己|自身)(?:的)?最大体力值/g, "回复自己$1最大体力值")
    // X圣域中命中则必定提升 (真芒无双 in 阳炎): surely, as without the word (sureInField).
    .replace(/(圣域中(?:命中)?(?:则)?)必定(?=提升|削弱|降低)/g, "$1")
    .replace(/(将(?:造成的)?伤害(?:值)?的?\d+%(?:转化)?来?回复)自身(?=并|，|；|$)/g, "$1自己")
    .replace(/(?<=^|，|；)暴击则/g, "若暴击则")
    .replace(/(?<=每次命中)概率(?=削弱|令|提升|降低)/g, "30%概率")
    .replace(/^连续攻击对方(\d+)次/g, "攻击对方单体$1次")
    .replace(/攻击对方全体1次，有(?=\d+%概率)/g, "攻击对方全体，")
    .replace(/吸取对方PP(\d+)-(\d+)点/g, "吸取对方PP$1~$2点")
    .replace(/，?对部分(?:BOSS|boss|Boss)无效/g, "")
    // 使用后5回合内；… (神兵领域), 若只命中1次 (暗念遮天), 攻击2-5次 (恶梦终焉), 转化来回复自身体力值.
    .replace(/(?<=使用后\d+回合内)；/g, "，")
    .replace(/若只若次数为/g, "若次数为")
    .replace(/^攻击(\d+~\d+次)/g, "攻击对方$1")
    .replace(/(?<=转化来回复)自身(?:体力值?)?/g, "自己")
    .replace(/(?<=[，；]|^)必定(?=清除对方提升的能力等级(?:$|[，。；]))/g, "")
    // 一定概率额外提升 (圣刃断云殇), 剑心圣域中有一定概率 (苍焰流空斩), 幻灵圣域内 (幻灵碎炎击) ….
    .replace(/一定概率额外(?=提升|削弱|降低)/g, "一定概率")
    .replace(/(?<=圣域中)有(?=一定概率|\d+%)/g, "")
    .replace(/(?<=圣域)内/g, "中")
    .replace(new RegExp(`概率提(?=${STAT_RE})`, "g"), "概率提升自己")
    .replace(/若暴击则清空对方属性(?=，|$)/g, "若暴击则清除对方提升的能力等级")
    .replace(/对方属性等级(\d+)回合内不能提升/g, "令对方属性不能提升$1回合")
    .replace(/每回合有(\d+)%(?=保护(?:自身|自己)?属性|自己属性能力等级不能被削弱)/g, "每回合有$1%概率")
    .replace(/(?<=，)(\d+)%(?=免疫伤害)/g, "$1%概率")
    .replace(/、有(?=\d+%概率)/g, "，")
    .replace(/提升伤害威力(\d+%)/g, "提升自己技能威力$1")
    .replace(/恢复(?:自身|自己)?被削弱的属性(?!能力|等级)/g, "恢复自己被削弱的属性能力等级")
    .replace(/当(自身|自己)体力值低于最大(?:体力)?值的?(\d+%|\d+\/\d+)时，?(?:则)?/g, "若$1体力值低于$2则")
    .replace(/(?<=若)(?:出手前)?(自身|自己)体力值低于最大值的?(?=\d+%|\d+\/\d+)/g, "$1体力值低于")
    .replace(/(若[^，。；则]{1,10}则)(威力提升至\d+)且/g, "$1$2，$1")
    .replace(/提升我方(?=全属性|攻击|防御|特攻|特防|速度|命中|闪避|暴击)/g, "提升自己")
    .replace(/通过命运的(?:诅咒|捉弄|血脉)，/g, "")
    // 令对方附带火凤之印 / 给对方加上业火标记 / 令对方获得誓月标记: one layer of it; 为自身额外添加1层X.
    .replace(/(?:令对方(?:附带|获得|附加)|给对方加上)(?!陶醉)(?=[^\d，。；、\s]{1,6}?(?:之印|印记|标记)(?!数))/g, "令对方获得1层")
    .replace(/为(?:自身|自己)(?:额外)?添加(?=\d+层)/g, "自身获得")
    .replace(/用于回复自身属性，/g, "用于回复自身，")
    .replace(/(?<=转化来回复自己)属性(?=，)/g, "")
    .replace(/(?<=，)先手则/g, "若先手则")
    .replace(/(\d+)回合内对方属性不能提升/g, "令对方属性不能提升$1回合")
    // 若出手时自己体力低于一半 (狂龙重拳), 固定攻击对方单体10次 (金角泡泡), 使用3回合内 (魂封太古), 15%额外提升 / 伤害用于回复自身 (元素倾泻), 燃烧对方的灵魂.
    .replace(/若出手时(?=自己|自身)/g, "若")
    .replace(/固定攻击对方单体(\d+)次/g, "攻击对方单体$1次")
    .replace(/使用(\d+)回合内/g, "使用后$1回合内")
    .replace(/(?<=[，；：时])(\d+)%额外(?=提升)/g, "$1%概率")
    .replace(/(?<=时，)伤害用于回复(?:自身|自己)(?:体力值?)?/g, "将伤害值的100%转化来回复自己")
    .replace(/燃烧对方的灵魂，/g, "")

    .replace(/(?:自己|自身)属性(?:等级)?不能被降低/g, "自己属性能力等级不能被削弱")
    .replace(/免疫负面状态|不会进入不良或异常状态/g, "不会陷入异常状态")
    // 使用后4回合内造成伤害的20%回复自己，且4回合不会中负面状态 (浴火之灵; 大地战意 the first half): lasting, as
    // 三清神诀's words say it.
    .replace(/(?<=使用后\d+回合内)造成伤害的(?=\d+%回复自己)/g, "造成伤害值的")
    .replace(/(?<=使用后\d+回合内造成伤害值的\d+%)回复自己/g, "转化回复自己")
    .replace(/，且(\d+)回合不会中负面状态/g, "，$1回合内不会陷入异常状态")
    .replace(/倒置对方单体/g, "倒置对方")
    .replace(/我方属性等级无法被削弱/g, "自己属性能力等级不能被削弱")
    .replace(/(?<=每次攻击)对方(?=有?\d+%)/g, "")
    .replace(/每回合威力翻倍/g, "每回合威力加倍")
    .replace(new RegExp(`(?:令|使)对方(${STAT_LIST})(?:等级)?(?:降低|下降)(\\d+)级`, "g"), "降低对方$1等级$2级")
    .replace(/非超?[^，。、\s]{1,3}系亚比/g, "对方")
    .replace(/(?<!最大)生命值/g, "体力值")
    .replace(/扣取/g, "扣除")
    .replace(/(?<=扣除|回复|吸取)(?:自己|自身)?当前血量/g, "自己当前体力值")
    .replace(/(?<![的点])血量/g, "体力值")
    .replace(/(?<!一场战斗)(?<!，)使用次数越多，?成功率越低/g, "一场战斗使用次数越多，成功率越低")
    .replace(/附带(\d+)点固定伤害/g, "附加$1点固定伤害")
    .replace(/(?<![\d%定的高低大小])(?<!暴击|命中)概率(?=令|使|削弱|提升|降低|害怕|麻痹|冰冻|睡眠|烧伤|中毒|混乱|束缚|衰弱|寄生|保护|清空|清除)/g, "一定概率")
    .replace(/(?:并且|并)会将/g, "并将")
    .replace(/(?<=伤害值?的(?:\d+%|\d+\/\d+))用来回复/g, "转化来回复")
    .replace(/保护(?:自己|自身)?属性(?:等级)?(?:不被削弱)?|(?:自己|自身)?属性(?:等级)?不会被削弱/g, "自己属性能力等级不能被削弱");
  for (const [k, v] of Object.entries(FRACS)) d = d.split(k).join(v);
  d = d.replace(/([一二两三四五六七八九十])(级|回合|次|点|倍|种|个)/g, (_m, a: string, b: string) => CN[a] + b);
  d = d
    .replace(new RegExp(`(\\d级)和(?=${STAT_RE})`, "g"), "$1，")
    .replace(/停止1回合|不能行动1回合/g, "停止行动1回合");
  // A list of values written with commas: "特攻，命中，速度和暴击" -> "特攻、命中、速度和暴击".
  for (let i = 0; i < 4; i++) d = d.replace(new RegExp(`(${STAT_RE})[，,](?=${STAT_RE})`, "g"), "$1、");
  return d;
}

const num = (s: string | undefined, dflt = 0) => (s === undefined || s === "" ? dflt : Number(s));
const frac = (s: string) => {
  if (s === "一半" || s === "1/2") return 0.5;
  if (s === "全部" || s === "所有") return 1;
  const m = s.match(/^(\d+)\/(\d+)$/);
  if (m) return Number(m[1]) / Number(m[2]);
  const p = s.match(/^(\d+(?:\.\d+)?)%$/);
  if (p) return Number(p[1]) / 100;
  return Number(s) || 0;
};
const pct = (s: string | undefined) => (s ? Math.min(100, Number(s)) : 100);
const statsOf = (list: string): StatKey[] => [...new Set(list.split(/和|、|及|与/).flatMap((w) => STAT_WORDS[w] ?? []))];
const statusOf = (s: string): StatusName => s as StatusName;

/** Words that only say what kind of skill it is, or where its limits are (bosses, switching). */
const FILLER = [
  /攻击对方(?:单体|全体|全场|随机目标|单个)?(?:亚比)?/g,
  /给对方(?:单体|全体|全场)?(?:亚比)?造成伤害/g,
  /给(?:全场|对方全体)亚比造成伤害/g,
  /攻击(?:自己以外的)?全场(?:亚比)?/g,
  /攻击自己以外的全场亚比/g,
  /对方每个目标均有/g,
  /威力(?:十分)?巨大|破坏力巨大|威力不可小觑|难以想象、极其恐怖的破坏力|威力很大/g,
  /(?:对|对于)?(?:某些|大多数|大部分)?(?:BOSS|boss|守护者?|守护的?)(?:会产生抵抗|无效|效果会削弱|效果减半|的概率和效果会削弱|回复效果减半|效果会减半)/g,
  /(?:可是)?(?:对|对于)(?:某些|大多数|大部分)?(?:BOSS|boss|守护者?)[^，；。]*/g,
  /可是|回复效果减半|当回合|直至病毒死亡|攻击等级越高，概率越高|自己速度等级越高效果越强|若对方是青龙守护，则伤害和效果概率加倍|对对方单体造成伤害/g,
  /(?:替换|交换|更换)亚比(?:有效|无效)/g,
  /对守护(?:者)?无效/g,
  /我方全体(?:亚比|队员)?|我方单个亚比|以后|不需要任何解释的强大|恢复效果不能叠加|自己等级越高(?:伤害|威力)越(?:高|大)|命中次数越多，威力越大|威力递增/g,
  /宁教我负天下人，休教天下人负我|老骥伏枥，志在千里，烈士暮年，壮心不已|向对方全体亚比派发大量福袋|通过命运的力量/g,
  /(?:替换|交换)亚比(?:有效|无效|可解除|解除(?:此)?效果|后(?:效果)?消失)/g,
  /不可叠加(?:使用)?|不能叠加|效果不能叠加|可以叠加使用|可接力/g,
  /(?:持续|5回合)?有效/g,
  /向对方单体扔出两把刷子/g,
  /将周围的水分变为无数根水针来/g,
  /孤好梦中杀人|周公吐哺，天下归心|觉醒技|通过命运的力量|传说中|吞噬对方的时间/g,
  /至少能为对方亚比|再用亚比球捕捉会比较容易成功/g,
  /给对方单体造成巨大伤害|撞击对方全体|对属性攻击无效|保护自己|额外/g,
  /(?:持续|在)?\d+回合(?:内|有效)?/g,
  /对方单体|对方全体|单体/g,
  /(?:对某些守护)?效果较弱|自己速度越快，成功概率越高|使用1次/g,
  // The 战界奥义's field by name (its background shows it): 制造白皇幻境, 展开极龙斗场.
  /(?:制造|展开)[^，。；、\s＿]{2,6}?(?:幻境|斗场|境界|领域)|使用时|无限回合/g,
  /本回合|使用后|命中后|命中则|命中|攻击|并且|并|且|但|同时|另外|则|的|，|；|。|,|;|\.|、|!|！|\s/g,
];

class Reader {
  readonly d: string;
  private left: string;
  constructor(desc: string) {
    this.d = normalise(desc);
    this.left = this.d;
  }

  /** Every match of re in what is left: fn(match); the words are taken (they are read). */
  take(re: RegExp, fn: (m: RegExpMatchArray) => void | false): boolean {
    const g = new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g");
    let any = false;
    for (const m of [...this.left.matchAll(g)]) {
      if (fn(m) === false) continue;
      any = true;
      this.left = this.left.slice(0, m.index!) + "＿".repeat(m[0].length) + this.left.slice(m.index! + m[0].length);
    }
    return any;
  }

  /** The words left (the read ones are ＿). */
  get rest(): string {
    return this.left;
  }

  /** Take n words from i. */
  cut(i: number, n: number): void {
    this.left = this.left.slice(0, i) + "＿".repeat(n) + this.left.slice(i + n);
  }

  /** Is re in the words left? */
  has(re: RegExp): boolean {
    return re.test(this.left);
  }

  /** The words no reader took (fillers aside). */
  unread(): string {
    let s = this.left;
    for (const f of FILLER) s = s.replace(f, "");
    return s.replace(/＿+/g, " ").replace(/\s+/g, " ").trim();
  }
}

/** The spaces of the 超奥义 (天启神界, 冥想空间 …): 在X中 is while the user's own X lasts (its mark). */
const SPACES = "天启神界|冥想空间|元素领域|极龙斗场|白皇幻境|邪念幻境|幻尊之境";

/** The heads of a clause that holds only sometimes (若对方已烧伤，则…), and the condition. */
const COND_HEADS: [RegExp, (m: RegExpMatchArray) => Cond | Cond[]][] = [
  [new RegExp(`(?:若|如果|当)对方(?:已经?|处于|被)?(${ST}(?:(?:或|、)${ST})*)(?:状态)?(?:时|的话)?，?(?:则|就)?`, "g"), (m) => m[1].split(/或|、/).map((x) => ({ foeStatus: statusOf(x) }))],
  [/(?:若|如果|当)对方处于(?:异常|不良)(?:或(?:异常|不良))?状态(?:时)?，?(?:则)?/g, () => ({ foeStatus: "any" })],
  [/(?:若|每次|如果)暴击(?:时|后)?，?(?:则)?|暴击(?:则|时)，?/g, () => ({ crit: true })],
  [/(?:若|如果)(?:自己)?(?:比对方)?先出手(?:时)?，?(?:则)?/g, () => ({ first: true })],
  [/(?:若|如果)(?:对方比自己先出手|对方先出手|(?:自己)?后出手|后手)(?:时)?，?(?:则)?/g, () => ({ second: true })],
  [/(?:若|如果)先手(?:时)?，?(?:则)?/g, () => ({ first: true })],
  [/(?:若|如果)?(?:在)?([^，。、；\s＿]{2})圣域中，?(?:时)?(?:则)?/g, (m) => ({ field: m[1] })],
  [/(?:若|如果)?(?:本回合)?(?:出手时|使用时|使用技能前|使用前|出手前|攻击前)?(?:未|没有)受到?(?:过)?(?:伤害|攻击)(?:时)?，?(?:则)?/g, () => ({ hurt: false })],
  [/(?:若|如果)对方(?:的)?属性等级之和大于我方(?:时)?，?(?:则)?/g, () => ({ foeStageSumMore: true })],
  [/(?:若|如果)对方(?:身上)?(?:有|拥有|带有)([^，。；、\s＿]{1,6}?(?:之印|印记|标记))(?:的话)?，?(?:则)?(?:附加效果)?/g, (m) => ({ foeMark: m[1] })],
  [/(?:若|如果)(?:本回合)?(?:出手前|使用时)?(?:已|已经)?受到(?:过)?(?:伤害|攻击)(?:时)?，?(?:则)?/g, () => ({ hurt: true })],
  [/(?:若|如果)(?:攻击|命中)?次数为(\d+)(?:~(\d+))?(?:次)?(?:时)?，?(?:则)?/g, (m) => ({ hitsIn: [num(m[1]), num(m[2] || m[1])] })],
  [/(?:若|如果)(?:攻击|命中)?次数少于(\d+)(?:次)?(?:时)?，?(?:则)?/g, (m) => ({ hitsIn: [1, num(m[1]) - 1] })],
  [/(?:若|如果)对方速度等级低于我方(?:时)?，?(?:则)?/g, () => ({ foeSpdLower: true })],
  [/(?:若|如果)?(?<=^|[，；。]|若|如果)(?:目标|对方)体力(?:值)?(?:大于|高于|超过)(\d+)(?:点)?(?:时)?，?(?:则)?/g, (m) => ({ foeHpOver: num(m[1]) })],
  [/(?:若|如果)?(?<=^|[，；。]|若|如果)(?:自己|自身)?体力比例比对方高(?:时)?，?(?:则)?/g, () => ({ hpRatioHigher: true })],
  [/(?:若|如果)(?:击败|击杀|打败)对方(?:时)?，?(?:则)?/g, () => ({ killed: true })],
  [/(?:若|如果)?(?<!受到)(?:造成的?)?伤害(?:值)?(?:超过|高于|大于)(\d+)(?:点)?(?:时)?，?(?:则)?/g, (m) => ({ dmgOver: num(m[1]) })],
  [/(?:若|如果)?(?<!受到)(?:造成的?)?伤害(?:值)?(?:低于|小于|不足|未超过)(\d+)(?:点)?(?:时)?，?(?:则)?/g, (m) => ({ dmgUnder: num(m[1]) })],
  [/(?:若|如果)对方(?:剩余)?体力值?(?:低于|小于|少于)(1\/2|1\/3|1\/4|\d+%|一半)(?:时)?，?(?:则)?/g, (m) => ({ foeHpBelow: m[1] === "一半" ? 0.5 : frac(m[1]) })],
  [/(?:若|如果)(?:自己|自身)?(?:剩余)?体力值?(?:低于|小于|少于)(1\/2|1\/3|1\/4|\d+%|一半)(?:时)?，?(?:则)?/g, (m) => ({ selfHpBelow: m[1] === "一半" ? 0.5 : frac(m[1]) })],
  [/(?:若|如果)?(?<=^|[，；。]|若|如果)(?:自己)?(?:比对方)?先出手(?:时)?，?则/g, () => ({ first: true })],
  [/(?<=^|[，；。])(?:自己)?体力(?:值)?(?:低于|小于|少于)(一半|1\/2|1\/3|1\/4|\d+%)时，?(?:则)?/g, (m) => ({ selfHpBelow: m[1] === "一半" ? 0.5 : frac(m[1]) })],
  [/(?<=^|[，；。])(?:若)?(?:自己|自身)?体力(?:值)?(?:大于|高于|多于)(一半|1\/2|\d+%)(?:时)?，?(?:则)?/g, (m) => ({ selfHpAbove: m[1] === "一半" ? 0.5 : frac(m[1]) })],
  [/(?<=^|[，；。])(?:本回合)?(?:击杀|击败)对方(?:则|时)，?/g, () => ({ killed: true })],
  [/(?:若|如果)(?:自己|自身)?处于(?!异常|不良)([^，。；、\s＿]{2,4}?)状态(?:时|中)?，?(?:则)?/g, (m) => ({ state: m[1] })],
  [/(?<=^|[，；])(?!异常|不良)([^，。；、\s＿]{2})状态时，?(?:则)?/g, (m) => ({ state: m[1] })],
  [new RegExp(`(?:若|如果)?(?:在)?(${SPACES})中，?(?:时)?(?:则)?`, "g"), (m) => ({ mark: m[1] })],
];

/** A clause's power under its condition (伤害翻倍, 发动1.5倍威力, 威力提升50%). */
function powerOf(s: string): { mult?: number; multMax?: number; set?: number } | undefined {
  let m: RegExpMatchArray | null;
  if (/^(?:则)?(?:技能)?(?:伤害|威力)(?:翻倍|加倍)$/.test(s)) return { mult: 2 };
  if ((m = s.match(/^(?:则)?(?:发动|造成)(\d+(?:\.\d+)?)倍(?:的)?(?:威力|伤害)$/))) return { mult: Number(m[1]) };
  if ((m = s.match(/^(?:则)?(?:技能)?(?:威力|伤害)(?:提升|增加|提高|上升)(\d+)%$/))) return { mult: 1 + num(m[1]) / 100 };
  if ((m = s.match(/^(?:则)?(?:技能)?(?:威力|伤害)(?:提升|增加|提高)(?:为|至)?(\d+(?:\.\d+)?)倍$/))) return { mult: Number(m[1]) };
  if ((m = s.match(/^(?:则)?(?:技能)?(?:威力|伤害)(?:提升|增加|提高)(?:为|至)(\d+)~(\d+)倍$/))) return { mult: num(m[1]), multMax: num(m[2]) };
  if ((m = s.match(/^(?:则)?(?:技能)?威力(?:提升|变)(?:为|至)(\d+)$/))) return { set: num(m[1]) };
  return undefined;
}

/**
 * What a clause read on its own gives, each part under c, into e; false (e untouched) when a
 * part cannot hold only sometimes.
 */
function underCond(sub: SkillEffects, c: Cond, e: SkillEffects): boolean {
  const after = "crit" in c || "dmgOver" in c || "dmgUnder" in c || "killed" in c || "hitsIn" in c;
  const set = Object.entries(sub).filter(([, v]) => (Array.isArray(v) ? v.length > 0 : v !== undefined && v !== false));
  // status and heal are what statuses and healAfter say (for the shown skill): not kept under c.
  const can = new Set(["stages", "statuses", "timed", "boost", "drain", "healAfter", "ppFoe", "ohko", "fixed", "fixedRange", "restoreOwn", "clearFoeStatus", "forceSwitch", "stealStages", "clearFoeUps", "perHit", "status", "heal", "stealHp", "healFull", "healFlat", "statPts", "ppRange", "stacks", "invert", "invertChance", "ppBoth"]);
  if (!set.length || set.some(([k]) => !can.has(k))) return false;
  // A condition in the clause (战王圣域中，若本回合没有受到伤害则…): both hold; not one that is
  // known only as the statuses land.
  const inner = [...sub.stages.map((x) => x.cond), ...sub.statuses.map((x) => x.cond), ...sub.timed.map((x) => x.placeIf)];
  if (inner.some((x) => x && ("landed" in x || "all" in x))) return false;
  // Only a clause wholly under its own condition: not one that has a part without (神圣考验: …，若受到攻击则…).
  if (inner.some(Boolean) && (!inner.every(Boolean) || set.some(([k]) => !["stages", "statuses", "timed", "perHit", "status"].includes(k)))) return false;
  const and = (x: Cond | undefined): Cond => (x ? { all: [c, x] } : c);
  if (sub.ppRange && (sub.ppRange.cond || e.ppRange)) return false;
  if (sub.stacks?.some((x) => x.cond)) return false;
  if (sub.invert && (e.invert || sub.invertCond)) return false;
  if (sub.boost && (after || sub.boost.some((x) => x.cond))) return false;
  if (sub.drain !== undefined && (sub.drainCond || after)) return false;
  if ((sub.healAfter || sub.healFull) && (sub.healAfter?.cond || e.healAfter || (sub.healAfter && sub.healFull))) return false;
  if (sub.ppFoe && (sub.ppFoe.cond || e.ppFoe)) return false;
  if (sub.ohko !== undefined && (after || e.ohkoIf)) return false;
  if (sub.fixed !== undefined && (after || sub.fixedChance !== undefined)) return false;
  if (sub.fixedRange && (after || sub.fixed !== undefined)) return false;
  if (sub.restoreOwn && (sub.restoreOwn.cond || e.restoreOwn)) return false;
  if (sub.clearFoeStatus && (sub.clearFoeStatus.cond || e.clearFoeStatus)) return false;
  if (sub.forceSwitch && (after || e.forceSwitch || sub.forceSwitchChance !== undefined)) return false;
  if (sub.stealStages && (sub.stealStages.cond || e.stealStages)) return false;
  if (sub.stealHp && (sub.stealHp.cond || e.stealHp)) return false;
  if (sub.healFlat !== undefined && (sub.healChance !== undefined || e.healFlatIf)) return false;
  if (sub.clearFoeUps && e.clearFoeUps) return false;
  if (sub.statPts && (sub.statPtsIf || e.statPtsIf || e.statPts)) return false;
  if (sub.ppBoth && (sub.ppBoth.cond || e.ppBoth)) return false;
  if (sub.statPts) {
    e.statPts = sub.statPts;
    e.statPtsIf = c;
  }
  for (const x of sub.stages) e.stages.push({ ...x, cond: and(x.cond) });
  for (const x of sub.statuses) e.statuses.push({ ...x, cond: and(x.cond) });
  for (const x of sub.timed) e.timed.push({ ...x, placeIf: and(x.placeIf) });
  if (sub.ppRange) e.ppRange = { ...sub.ppRange, cond: c };
  if (sub.stacks) e.stacks = [...(e.stacks ?? []), ...sub.stacks.map((x) => ({ ...x, cond: c }))];
  if (sub.invert) {
    e.invert = sub.invert;
    e.invertCond = c;
    if (sub.invertChance !== undefined) e.invertChance = sub.invertChance;
  }
  for (const x of sub.boost ?? []) (e.boost ??= []).push({ ...x, cond: c });
  if (sub.drain !== undefined) (e.powerIf ??= []).push({ cond: c, drain: sub.drain });
  if (sub.healAfter) e.healAfter = { ...sub.healAfter, cond: c };
  if (sub.healFull) e.healAfter = { f: 1, chance: 100, cond: c };
  if (sub.ppFoe) e.ppFoe = { ...sub.ppFoe, cond: c };
  if (sub.ohko !== undefined) e.ohkoIf = { chance: sub.ohko, cond: c };
  if (sub.fixed !== undefined) (e.powerIf ??= []).push({ cond: c, add: sub.fixed });
  if (sub.fixedRange) (e.powerIf ??= []).push({ cond: c, add: sub.fixedRange[0], addMax: sub.fixedRange[1] });
  if (sub.restoreOwn) e.restoreOwn = { ...sub.restoreOwn, cond: c };
  if (sub.clearFoeStatus) e.clearFoeStatus = { ...sub.clearFoeStatus, cond: c };
  if (sub.forceSwitch) {
    e.forceSwitch = true;
    e.forceSwitchIf = c;
  }
  if (sub.stealStages) e.stealStages = "dmgOver" in c ? { ...sub.stealStages, minDmg: c.dmgOver } : { ...sub.stealStages, cond: c };
  if (sub.stealHp) e.stealHp = { ...sub.stealHp, cond: c };
  if (sub.healFlat !== undefined) e.healFlatIf = { n: sub.healFlat, cond: c };
  if (sub.clearFoeUps) e.clearFoeUps = { ...sub.clearFoeUps, cond: c };
  if (sub.perHit) e.perHit = true;
  if (sub.ppBoth) e.ppBoth = { ...sub.ppBoth, cond: c };
  return true;
}

/** The skills others set off by name (触发技能X): name -> words (the pet table's "named"). */
let NAMED: Record<string, string> = {};
let triggerDepth = 0;

/** Make the skills that others set off by name known to the reader. */
export function nameSkills(words: Record<string, string>): void {
  NAMED = words;
}

/** What a skill set off by name does (not its blow): into e. */
function mergeTriggered(sub: SkillEffects, e: SkillEffects): void {
  e.stages.push(...sub.stages);
  e.statuses.push(...sub.statuses);
  e.timed.push(...sub.timed);
  if (sub.healAfter && !e.healAfter) e.healAfter = sub.healAfter;
  if (sub.healFull) e.healFull = true;
  if (sub.healFlat) e.healFlat = (e.healFlat ?? 0) + sub.healFlat;
  if (sub.resetFoe) e.resetFoe = true;
  if (sub.resetSelf) e.resetSelf = true;
  if (sub.clearBothUps) e.clearBothUps = true;
  if (sub.clearFoeUps && !e.clearFoeUps) e.clearFoeUps = sub.clearFoeUps;
  if (sub.restoreOwn && !e.restoreOwn) e.restoreOwn = sub.restoreOwn;
  if (sub.invert) e.invert = { ...(e.invert ?? {}), ...sub.invert };
  if (sub.cure) e.cure = true;
  if (sub.summon && !e.summon) e.summon = sub.summon;
  if (sub.badStatuses && !e.badStatuses) e.badStatuses = sub.badStatuses;
  if (sub.ppRange && !e.ppRange) e.ppRange = sub.ppRange;
  if (sub.clearFoeTimed) e.clearFoeTimed = true;
  if (sub.curse && !e.curse) e.curse = sub.curse;
  if (sub.statPts) e.statPts = [...(e.statPts ?? []), ...sub.statPts];
  if (sub.stacks) e.stacks = [...(e.stacks ?? []), ...sub.stacks];
  if (sub.absorbHit) e.absorbHit = true;
  if (sub.makeShield && !e.makeShield) e.makeShield = sub.makeShield;
}

/** Read a description: its effects, and the words not read. */
export function readSkill(desc: string): { fx: SkillEffects; unread: string } {
  const plain = readWith(desc, false);
  // The clauses that hold only sometimes are read on their own only where the rest leaves words
  // (the readers of the era's skills keep their words).
  if (!plain.unread || !COND_HEADS.some(([re]) => new RegExp(re.source).test(normalise(desc)))) return plain;
  const conds = readWith(desc, true);
  return endOfRound(desc, sureInField(conds.unread.length < plain.unread.length ? conds : plain));
}

/**
 * 先发，若本回合未受到攻击则…，若受到攻击则… (神圣考验): moving first, it cannot know yet; the
 * changes are made at the round's end, by whether it was hit in the round.
 */
function endOfRound(desc: string, r: { fx: SkillEffects; unread: string }): { fx: SkillEffects; unread: string } {
  if (r.fx.first && /本回合/.test(desc)) for (const x of r.fx.stages) if (x.self && x.cond && "hurt" in x.cond) x.atEnd = true;
  return r;
}

/**
 * X圣域中…必定提升 (真芒无双: 每次攻击有50%概率提升…，阳炎圣域中命中则必定提升…): in the field the
 * change is sure instead of its chance, not a second one; outside, its chance.
 */
function sureInField(r: { fx: SkillEffects; unread: string }): { fx: SkillEffects; unread: string } {
  for (const sure of r.fx.stages) {
    if (!sure.cond || !("field" in sure.cond) || sure.chance < 100) continue;
    const field = sure.cond.field;
    for (const x of r.fx.stages)
      if (!x.cond && x.chance < 100 && x.self === sure.self && x.delta === sure.delta && x.stats.join() === sure.stats.join()) x.cond = { noField: field };
  }
  return r;
}

function readWith(desc: string, conds: boolean): { fx: SkillEffects; unread: string } {
  const r = new Reader(desc);
  const e: SkillEffects = { stages: [], statuses: [], timed: [] };
  // Words that change what another reader made (read at the end): 当速度等级削至最低时…, 受到攻击则叠加效果.
  let atMin: number | undefined;
  let stackUp = false;
  // Words that change what a later reader makes (batch G): run on e at the end.
  const after: ((x: SkillEffects) => void)[] = [];
  // The whole field (not 自己以外的全场, not 对方全场): the user is hit too. The words stay for FILLER.
  if (/攻击全场|给全场亚比造成伤害/.test(desc)) e.wholeField = true;
  const cond = (s: string): Cond | undefined => {
    let m: RegExpMatchArray | null;
    if ((m = s.match(/对方(?:被|处于)?(麻痹|冰冻|睡眠|烧伤|中毒|混乱|束缚|衰弱|寄生)/))) return { foeStatus: statusOf(m[1]) };
    if (/自己(?:中毒、麻痹或烧伤|处于异常状态)/.test(s)) return { selfStatus: /异常/.test(s) ? "any" : ["中毒", "麻痹", "烧伤"] };
    if ((m = s.match(/对方体力值(?:小于|低于|少于)(1\/2|一半|1\/4)/))) return { foeHpBelow: frac(m[1]) };
    if ((m = s.match(/自(?:己|身)(?:剩余)?体力值?(?:小于|低于|少于)(1\/2|一半|1\/4)/))) return { selfHpBelow: frac(m[1]) };
    if ((m = s.match(/自(?:己|身)(?:剩余)?体力值?(?:大于|高于|多于)(1\/2|一半)/))) return { selfHpAbove: frac(m[1]) };
    if (/对方体力值(?:多过|比)自己多|对方体力值多于自己/.test(s)) return { foeHpMore: true };
    if (/对方体力值比自己少/.test(s)) return { foeHpLess: true };
    if (/自己后出手|^后发$/.test(s)) return { second: true };
    if (/自己速度比对方慢/.test(s)) return { slower: true };
    if (/自己(?:出手)?速度(?:快过|比)对方(?:快)?/.test(s)) return { faster: true };
    if (/暴击/.test(s)) return { crit: true };
    return undefined;
  };

  const turnsOf = (s: string, dflt: number) => {
    const m = s.match(/(?:持续|在|接下来)?(\d+)回合|(\d+)回合内|持续(\d+)回合/);
    return m ? num(m[1] ?? m[2] ?? m[3]) : /无限回合/.test(s) ? 99 : dflt;
  };
  // 不能和“X”同时存在: X's lasting effects go when this one comes (正电极盾 and 负电极盾).
  {
    const x = r.d.match(/不能和(?:技能)?(\S{2,6}?)(?:效果)?同时存在/);
    if (x) e.exclusiveWith = x[1];
  }
  // ---- one skill's words, read before the general readers take a part of them
  // 消耗2个水元素倒置对方增益属性；消耗2个火元素… (封尘踏雪, 元素审判; batch H): each part when the user has the 元素.
  r.take(/消耗(\d+)个([水火雷]元素)([^；。]+)/, (m) => {
    const words = m[3]
      .replace(/^伤害(\d+)倍用于回复(?:自身|自己)体力值?/, (_w, k: string) => `将伤害值的${num(k) * 100}%转化来回复自己`)
      .replace(/^(\d+)%再/, "$1%概率")
      .replace(/^再/, "");
    const sub = readWith(words.replace(/^提升(?!自身|自己)/, "提升自己"), true);
    if (sub.unread) return false;
    (e.spend ??= []).push({ name: m[2], n: num(m[1]), then: sub.fx });
  });
  // ---- batch I: the 超系 亚比 of 2015–16 kept besides those to 2395 (tools/data/pets-later.json): 圣·帝伊, 星魔,
  // 弑神者兰斯洛, 神·幻尊星瞬, 蓝宝神将, 卧龙诸葛, 鬼才司马, 神威吕布, 龙胆赵云. Read before the general readers,
  // which take parts of these words for something else (烧伤 given, a heal at once). Amounts the words leave
  // open (一定概率, 大量, 一定体力值) are RECONSTRUCTED as the era's: 30%, a quarter of the most 体力.
  const named0 = (n: string): SkillEffects | undefined => {
    const w = NAMED[n];
    if (!w || triggerDepth > 2) return undefined;
    triggerDepth++;
    try {
      return readWith(w, true).fx;
    } finally {
      triggerDepth--;
    }
  };
  const none0 = (): SkillEffects => ({ stages: [], statuses: [], timed: [] });
  // 若本回合被击杀，则恢复满状态并秒杀对方 (生死逆转).
  r.take(/[，；]?若本回合被击杀，?则恢复满状态并秒杀对方/, () => {
    e.endure = "revive";
    e.reviveKo = true;
  });
  // 拉弓蓄力，蓄力1回合攻击则令对方害怕，蓄力2回合攻击则爆发4倍伤害 (弑神惊弓): it gathers 1 or 2 turns.
  r.take(/拉弓蓄力，蓄力(\d+)回合攻击则令对方(害怕|麻痹|冰冻|睡眠)，蓄力(\d+)回合攻击则爆发(\d+)倍伤害/, (m) => {
    e.charge = true;
    e.chargeTurns = num(m[1]);
    e.chargeTurnsMax = num(m[3]);
    e.statuses.push({ name: statusOf(m[2]), chance: 100, cond: { charged: num(m[1]) } });
    (e.powerIf ??= []).push({ cond: { charged: num(m[3]) }, mult: num(m[4]) });
  });
  // N回合内每回合末对对方全场没有超系力量的亚比造成大量伤害 (逆·星神之域): a quarter of the most 体力.
  r.take(/[，；]?(\d+)回合内每回合末对对方全场没有超系力量的亚比造成大量伤害/, (m) => void e.timed.push({ who: "foe", kind: "dot", turns: num(m[1]), f: 1 / 4, exceptChao: true }));
  // 令对方附带毒伤无限回合，毒伤可叠加，自身退场时毒伤消失 (淬毒魔刃): a layer of 毒伤 (Battle.poison).
  r.take(/[并，]?令对方附带毒伤无限回合，毒伤可叠加，自身退场时毒伤消失/, () => void (e.poison = (e.poison ?? 0) + 1));
  // 当盾被击破时则为对方叠加2层毒伤 (亚诺之魂).
  r.take(/[，；]?当盾被击破时则为对方叠加(\d+)层毒伤/, (m) => void e.timed.push({ who: "self", kind: "onbreak", turns: 99, poison: num(m[1]) }));
  // 制造1个与当前一半体力等量的护盾吸收伤害.
  r.take(/制造1个与当前一半体力等量的护盾吸收伤害/, () => void (e.makeShield = { kind: "hp", f: 0.5 }));
  // 出手时未受伤害则触发技能X (影魂击).
  r.take(/[，；]?出手时未受伤害则触发技能([^，。；、\s]+?)(?:的?效果)?(?=[，。；]|$)/, (m) => {
    const then = named0(m[1]);
    if (!then) return false;
    (e.trigger ??= []).push({ cond: { hurt: false }, chance: 100, then });
  });
  // 对方每层毒伤额外增加吸取比例5% (致命毒杀).
  r.take(/[，；]?对方每层(毒伤|[^，。；、\s]{1,6}?(?:之印|印记|标记))额外增加吸取比例(\d+)%/, (m) => void (e.dmgPerFoeMark = { name: m[1], add: num(m[2]) / 100 }));
  // 回复后体力少于自身最大值60%时，提升全属性1级 (圣光复苏): after the heal.
  r.take(new RegExp(`[，；]?回复后体力少于自身最大值(\\d+)%时，?提升(?:自身|自己)?(${STAT_LIST})(\\d+)级`), (m) =>
    void e.stages.push({ self: true, stats: statsOf(m[2]), delta: num(m[3]), chance: 100, cond: { selfHpBelow: num(m[1]) / 100 } }));
  // 使用后3回合内自己使用超光技能有一定概率提升自己全属性1级 (极限龙光).
  r.take(new RegExp(`[，；]?使用后(\\d+)回合内自己使用(超[^，。；、\\s]{1,3}?)技能有(?:一定|(\\d+)%)概率提升(?:自己|自身)(${STAT_LIST})(\\d+)级`), (m) => {
    const attr = ATTRS[m[2]];
    if (attr === undefined) return false;
    e.timed.push({ who: "self", kind: "onuse", turns: num(m[1]), useAttr: attr, chance: m[3] ? num(m[3]) : 30, stats: statsOf(m[4]), delta: num(m[5]) });
  });
  // 本回合提升60%抗性 (超魂耀): the blows of this round take 60% less.
  r.take(/[，；]?本回合提升(\d+)%抗性/, (m) => void e.timed.push({ who: "self", kind: "screen", turns: 1, phys: 1 - num(m[1]) / 100, spec: 1 - num(m[1]) / 100 }));
  // 若暴击则触发技能X效果 (精灵王之光) / 暴击则触发技能X！ (鬼泣天下).
  r.take(/[，；！]?若?暴击则触发技能([^，。；、！\s]+?)(?:的?效果)?(?=[，。；！]|$)！?/, (m) => {
    const then = named0(m[1]);
    if (!then) return false;
    (e.trigger ??= []).push({ cond: { crit: true }, chance: 100, then });
  });
  r.take(/^爆发惊天鬼泣的威力，/, () => {});
  // 60%概率免疫特殊攻击技能造成的伤害，持续4回合 (龙胆觉醒).
  r.take(/[，；]?(\d+)%概率免疫(普通|特殊)攻击技能造成的伤害，持续(\d+)回合/, (m) =>
    void e.timed.push({ who: "self", kind: "dodge", turns: num(m[3]), ...(m[2] === "普通" ? { phys: num(m[1]) } : { spec: num(m[1]) }) }));
  // 一定概率令对方停止行动1~2回合 (千军破): the era's 30%.
  r.take(/[，；]?一定概率令对方停止行动(\d+)~(\d+)回合/, (m) => void e.statuses.push({ name: "害怕", chance: 30, turns: [num(m[1]), num(m[2])] }));
  // 概率秒杀对方 (倾国龙魂闪): RECONSTRUCTED 10%.
  r.take(/[，；]概率秒杀对方$/, () => void (e.ohko = 10));
  // 自身进入卧龙状态 (白帝卧龙): while it stays out.
  r.take(/[，；]?(?:自身|自己)进入(卧龙)状态/, (m) => void e.timed.push({ who: "self", kind: "state", turns: 99, mark: m[1], endsOnSwitch: true }));
  // 卧龙状态下吸收本回合受到的伤害作为护盾抵挡攻击 (七星孔明灯).
  r.take(/[，；]?([^，。；、\s]{2,4})状态下吸收本回合受到的伤害作为护盾抵挡攻击/, (m) => void (e.absorbShieldIf = { state: m[1] }));
  // 先发，恢复自身被削弱属性 (七星孔明灯): not the era's 30%概率恢复… (theirs the general reader's).
  r.take(/(?<![%率])恢复自身被削弱属性(?=[，；＿\s]|$)/, () => void (e.restoreOwn = { chance: 100 }));
  // 每箭造成1回合的100点流血效果，卧龙状态下流血效果翻倍 (万箭穿心).
  r.take(/[，；]?每箭造成(\d+)回合的(\d+)点流血效果(?:，([^，。；、\s]{2,4})状态下流血效果翻倍)?/, (m) =>
    void (e.bleed = { n: num(m[2]), turns: num(m[1]), ...(m[3] ? { doubleIf: { state: m[3] } } : {}) }));
  // 卧龙状态下令对方获得1层明火标记 (神机明火).
  r.take(/[；，]?([^，。；、\s]{2,4})状态下令对方获得(\d+)层([^，。；、\s]{1,6}?(?:之印|印记|标记))/, (m) =>
    void (e.stacks ??= []).push({ who: "foe", name: m[3], n: num(m[2]), cond: { state: m[1] } }));
  // 若对方有明火标记则引爆标记触发神机明火技能 (卧龙翔空刃): the mark goes, and what that skill does.
  r.take(/[，；]?若对方有([^，。；、\s]{1,6}?(?:之印|印记|标记))则引爆标记触发([^，。；、\s]+?)(?:技能)?(?:的?效果)?$/, (m) => {
    const then = named0(m[2]);
    if (!then) return false;
    (e.trigger ??= []).push({ cond: { foeMark: m[1] }, chance: 100, then: { ...then, breakMark: m[1] } });
  });
  // 提升自身特攻、暴击、命中、速度中三项属性1级和一项属性2级 (业火燃烧): all four, one of them twice.
  r.take(new RegExp(`提升(?:自身|自己)(${STAT_LIST})中三项属性1级和一项属性2级`), (m) => {
    const st = statsOf(m[1]);
    e.stages.push({ self: true, stats: st, delta: 1, chance: 100 });
    e.stages.push({ self: true, stats: st, delta: 1, chance: 100, pick: [1, 1] });
  });
  // 给对方添加业火之印令对方每回合有一定概率烧伤 (业火燃烧).
  r.take(new RegExp(`[并，]?给对方添加([^，。；、\\s]{1,6}?(?:之印|印记|标记))令对方每回合有(?:一定|(\\d+)%)概率(${ST})`), (m) => {
    (e.stacks ??= []).push({ who: "foe", name: m[1], n: 1 });
    e.timed.push({ who: "foe", kind: "plague", turns: 99, status: statusOf(m[3]), chance: m[2] ? num(m[2]) : 30, whileMark: m[1] });
  });
  // 使白天变得昏暗4回合，全场不拥有X的亚比闪避非必定命中攻击，拥有的亚比则必定被击中 (吞天噬日).
  r.take(/[，；]?使白天变得昏暗(\d+)回合，全场不拥有([^，。；、\s]{1,6}?(?:之印|印记|标记))的亚比闪避非必定命中攻击，拥有的亚比则必定被击中/, (m) => {
    const n = num(m[1]);
    e.timed.push({ who: "both", kind: "dodge", turns: n, phys: 100, spec: 100, notSure: true, noMark: m[2] });
    e.timed.push({ who: "both", kind: "exposed", turns: n, whileMark: m[2] });
  });
  // 削弱对方特防数值20%并使对方每次受到烧伤伤害时一定概率清空属性等级，持续3回合 (叠耀皆空).
  r.take(new RegExp(`削弱对方(${STAT_LIST})数值(\\d+)%并使对方每次受到(${ST})伤害时(?:一定|(\\d+)%)概率清空属性等级，持续(\\d+)回合`), (m) => {
    const turns = num(m[5]);
    e.timed.push({ who: "foe", kind: "statmult", turns, stats: statsOf(m[1]), mult: 1 - num(m[2]) / 100 });
    e.timed.push({ who: "foe", kind: "ontick", turns, status: statusOf(m[3]), clear: true, chance: m[4] ? num(m[4]) : 30 });
  });
  // 若击败带有X的目标，则下回合攻击触发技能Y (元灵爆裂).
  r.take(/[，；]?若击败带有([^，。；、\s]{1,6}?(?:之印|印记|标记))的目标，?则下回合攻击触发技能([^，。；、\s]+?)(?:的?效果)?$/, (m) => {
    const then = named0(m[2]);
    if (!then) return false;
    e.timed.push({ who: "self", kind: "nextHit", turns: 2, placeIf: { all: [{ killed: true }, { foeMark: m[1] }] }, then });
  });
  // 回复自身一定体力值或提升特攻外任意属性共3级，使用后体力值低于最大体力值80%则可重复触发技能X (无双战神).
  r.take(/回复(?:自身|自己)一定体力值或提升(?:自身|自己)?([^，。；、\s＿]{1,2})外任意属性共(\d+)级(?:，使用后体力值低于最大体力值(\d+)%则可重复触发技能[^，。；、\s]+)?/, (m) => {
    const ex = STAT_WORDS[m[1]] ?? [];
    const stats = ALL_STATS.filter((k) => !ex.includes(k));
    const spread: StageChange[] = Array.from({ length: num(m[2]) }, () => ({ self: true, stats, delta: 1, chance: 100, pick: [1, 1] as [number, number] }));
    e.oneOf = [{ ...none0(), healAfter: { f: 1 / 4, chance: 100 }, heal: 1 / 4 }, { ...none0(), stages: spread }];
    if (m[3]) e.repeatIf = { cond: { selfHpBelow: num(m[3]) / 100 }, max: 2 };
  });
  // 清空超土系以外亚比身上的持续技能效果，自身最大体力值越高威力越大 (鬼神豪血).
  r.take(/[，；]?清空(超[^，。；、\s]{1,3}?)系以外亚比身上的持续技能效果/, (m) => {
    const attr = ATTRS[m[1]];
    if (attr === undefined) return false;
    e.clearTimedNotAttr = attr;
  });
  r.take(/[，；]?(?:自身|自己)最大体力值越高威力越大/, () => void (e.powerByMaxHp = true));
  // 出手时对方体力值不小于一半则清空对方属性，否则锁定对方属性1回合 (斗魂斩魄).
  r.take(/[，；]?出手时对方体力值不小于一半则清空对方属性，否则锁定对方属性(\d+)回合/, (m) => {
    e.resetFoe = true;
    e.resetFoeIf = { foeHalfAtUse: true };
    e.timed.push({ who: "foe", kind: "lockStages", turns: num(m[1]), placeIf: { not: { foeHalfAtUse: true } } });
  });
  // N回合内受到攻击则回合末获得一层X；当获得N层印后，消耗护印回复自身70%最大体力值 (蓝宝神之力).
  r.take(/[，；]?(\d+)回合内受到攻击则回合末获得一层([^，。；、\s]{1,6}?(?:之印|印记|标记|护印))；当获得(\d+)层印后，消耗护印回复(?:自身|自己)(\d+)%最大体力值/, (m) => {
    const turns = num(m[1]);
    e.timed.push({ who: "self", kind: "hurtStack", turns, mark: m[2], n: 1 });
    e.timed.push({ who: "self", kind: "stackAt", turns: 99, mark: m[2], n: num(m[3]), consume: num(m[3]), then: { ...none0(), healAfter: { f: num(m[4]) / 100, chance: 100 }, heal: num(m[4]) / 100 } });
  });
  // 每第3次使用次技能则爆发2~4倍威力 (蓝宝神之剑; 次: 此).
  r.take(/[，；]?每第(\d+)次使用[次此]技能则爆发(\d+)~(\d+)倍威力/, (m) => void (e.powerIf ??= []).push({ cond: { nthUse: num(m[1]) }, mult: num(m[2]), multMax: num(m[3]) }));
  // 提升自身对超数码技能攻击抗性50%，每次受到超数码系技能攻击时回复一定体力值 (古魂抗今).
  r.take(/提升(?:自身|自己)对(超[^，。；、\s]{1,3}?)技能攻击抗性(\d+)%，每次受到\1系技能攻击时回复一定体力值/, (m) => {
    const attr = ATTRS[m[1]];
    if (attr === undefined) return false;
    e.timed.push({ who: "self", kind: "screen", turns: 99, attr, phys: 1 - num(m[2]) / 100, spec: 1 - num(m[2]) / 100 });
    e.timed.push({ who: "self", kind: "onhurt", turns: 99, attr, selfStage: true, heal: 1 / 8, chance: 100 });
  });
  // 每回合提升自身闪避1级，当闪避为6级时则每回合一定概率使自身进入不败状态 (不败龙枪): 不败 as 免疫所有伤害 that round.
  r.take(new RegExp(`每回合提升(?:自身|自己)(${STAT_LIST})(\\d+)级，当\\1为6级时则每回合(?:一定|(\\d+)%)概率使(?:自身|自己)进入([^，。；、\\s]{2,4})状态`), (m) => {
    const st = statsOf(m[1]);
    e.timed.push({ who: "self", kind: "stagesEachTurn", turns: 99, stats: st, delta: num(m[2]), chance: 100 });
    e.timed.push({ who: "self", kind: "stateEachTurn", turns: 99, chance: m[3] ? num(m[3]) : 30, when: { selfStageOver: { stat: st[0], n: 5 } },
      then: { ...none0(), timed: [{ who: "self", kind: "untouchable", turns: 1 }, { who: "self", kind: "state", turns: 1, mark: m[4] }] } });
  });
  // 4回合内提升自身技能威力并不会陷入异常状态，在白皇幻境或幻尊之境中提升的威力翻倍，双境同时存在时翻倍叠加 (六界混沌):
  // RECONSTRUCTED 30% more, twice that in either 境, four times in both.
  r.take(/[，；]?(\d+)回合内提升(?:自身|自己)技能威力并不会陷入异常状态，在(白皇幻境)或(幻尊之境)中提升的威力翻倍，双境同时存在时翻倍叠加/, (m) => {
    const turns = num(m[1]);
    e.timed.push({ who: "self", kind: "nostatus", turns });
    e.timed.push({ who: "self", kind: "power", turns, mult: 1.3 });
    e.timed.push({ who: "self", kind: "power", turns, mult: 1.3, placeIf: { state: m[2] } });
    e.timed.push({ who: "self", kind: "power", turns, mult: 1.3, placeIf: { state: m[3] } });
  });
  // 消耗自身所有X，消耗的印越多持续回合中免疫伤害概率越高 (神尊领主): 10% a layer, its 3 rounds.
  r.take(/[并，]?消耗(?:自身|自己)所有([^，。；、\s]{1,6}?(?:之印|印记|标记))，消耗的印越多持续回合中免疫伤害概率越高/, (m) => {
    const t = r.d.match(/不能被削弱(\d+)回合/);
    (e.perLayer ??= []).push({ name: m[1], dodge: 10, dodgeTurns: t ? num(t[1]) : 3 });
  });
  // 若伤害超过600则削弱对方防御外任意属性等级，削弱的数量与消耗的X一致 (天罚万劫).
  r.take(/[，；]?若伤害超过(\d+)则削弱对方([^，。；、\s＿]{1,2})外任意属性等级，削弱的数量与消耗的([^，。；、\s]{1,6}?(?:之印|印记|标记))一致/, (m) => {
    const ex = STAT_WORDS[m[2]] ?? [];
    (e.perLayer ??= []).push({ name: m[3], cond: { dmgOver: num(m[1]) }, ups: { stats: ALL_STATS.filter((k) => !ex.includes(k)), delta: -1, spread: 1, foe: true } });
  });
  // 在幻尊之境中每次命中提升自身特攻、双防中任意属性1级 (邪·剑封).
  r.take(new RegExp(`[，；]?在([^，。；、\\s]{2,4}?之境)中每次命中提升(?:自身|自己)(${STAT_LIST})中任意属性(\\d+)级`), (m) => {
    e.stages.push({ self: true, stats: statsOf(m[2]), delta: num(m[3]), chance: 100, pick: [1, 1], cond: { state: m[1] } });
    e.perHit = true;
  });
  // 制造幻尊之境，对方全场每次攻击我方全场任一目标时，有概率将伤害全额反弹给对方 (幻尊之境): the state, and 30% of a blow back.
  r.take(/制造([^，。；、\s]{2,4}?之境)，对方全场每次攻击我方全场任一目标时，有概率将伤害全额反弹给对方/, (m) => {
    e.timed.push({ who: "self", kind: "state", turns: 99, mark: m[1], endsOnSwitch: true });
    e.timed.push({ who: "self", kind: "reflect", turns: 99, phys: 1, spec: 1, chance: 30, whileState: m[1] });
  });
  // 使用后提升自身最大体力值200点，每在场1回合提升值增加100点，返回背包将重置回合数 (歃血为神): while it stays out.
  r.take(/使用后提升(?:自身|自己)最大体力值(\d+)点，每在场1回合提升值增加(\d+)点，返回背包将重置回合数/, (m) =>
    void e.timed.push({ who: "self", kind: "maxHp", turns: 99, n: num(m[1]), grow: num(m[2]), endsOnSwitch: true }));
  // 提升自身特攻外任意3项属性各1级 (天罪之箭).
  r.take(/(?:命中)?提升(?:自身|自己)([^，。；、\s＿]{1,2})外任意(\d+)项属性各(\d+)级/, (m) => {
    const ex = STAT_WORDS[m[1]] ?? [];
    e.stages.push({ self: true, stats: ALL_STATS.filter((k) => !ex.includes(k)), delta: num(m[3]), chance: 100, pick: [num(m[2]), num(m[2])] });
  });
  // 若后手则概率逼退对方 (圣麟裁决, batch H): 30%.
  r.take(/[，；]?若后手，?则(?:一定)?概率逼退对方/, () => {
    e.forceSwitch = true;
    e.forceSwitchIf = { second: true };
    e.forceSwitchChance = 30;
  });
  // 圣域 (2014): 并有一定概率召唤万王圣域 (RECONSTRUCTED 一定概率: half the time).
  r.take(/并?有?(?:一定概率|(\d+)%概率)召唤([^，。、\s]{2})圣域/, (m) => void (e.summon = { name: m[2], chance: m[1] ? num(m[1]) : 50 }));
  // BOSS绝杀: BOSS专有技能，100%秒杀对方全体，无视任何无效效果，不会受到任何反弹伤害，必定命中.
  r.take(/(?:BOSS专有技能，)?(?:100%)?秒杀对方全体，无视任何无效效果(?:，不会受到任何反弹伤害)?/, () => {
    e.bossKill = true;
    e.sure = true;
  });
  // 若对方已X…: what comes only on a foe that has X (not X given: the status readers leave it).
  // 30%概率回复已损失血量的80%，若对方已混乱则必定回复 (风银破), 有40%概率回复500点体力值，若对方已烧伤
  // 则必定回复 (凤舞八方): a chance, sure on such a foe.
  r.take(new RegExp(`(\\d+)%概率回复已损失体力值的?(\\d+)%，若对方已(${ST})则必定回复`), (m) => {
    e.healLostIf = { f: num(m[2]) / 100, chance: num(m[1]) };
    e.healSure = { foeStatus: statusOf(m[3]) };
  });
  r.take(new RegExp(`有?(\\d+)%概率回复(\\d+)点体力值，若?对方已(${ST})则必定回复`), (m) => {
    e.healFlat = num(m[2]);
    e.healChance = num(m[1]);
    e.healSure = { foeStatus: statusOf(m[3]) };
  });
  // 若对方已冰冻，则吸取对方全部PP值1~3点 (灵魂引导); 若对方已冰冻则吸取对方最大体力值的1/2 (冷笑话),
  // 若对方已麻痹则吸取对方20%最大体力值 (万雷天牢引).
  r.take(new RegExp(`若对方已(${ST})，?则吸取对方全部PP值(\\d+)~(\\d+)点`), (m) =>
    void (e.ppRange = { a: num(m[2]), b: num(m[3]), steal: true, chance: 100, cond: { foeStatus: statusOf(m[1]) } }));
  r.take(new RegExp(`若对方已(${ST})，?则吸取对方(?:最大体力值的?(\\d+\\/\\d+|\\d+%)|(\\d+%)最大体力值)`), (m) =>
    void (e.stealHp = { n: 0, f: frac(m[2] ?? m[3]), cond: { foeStatus: statusOf(m[1]) } }));
  // 若对方已烧伤则高概率额外攻击2~4次 (枭凤乱舞): 高概率 RECONSTRUCTED as sure; the more hits, the mean.
  r.take(new RegExp(`若对方已(${ST})则高概率额外攻击(\\d+)~(\\d+)次`), (m) =>
    void (e.hitsIf = { cond: { foeStatus: statusOf(m[1]) }, add: Math.round((num(m[2]) + num(m[3])) / 2) }));
  // ---- later words, all of them (batch A)
  // 使用后自己进入束缚状态 … 下回合释放巨大光芒攻击对方，必定清除对方增益能力效果 (神之惊叹).
  r.take(new RegExp(`使用后自己进入(${ST})状态`), (m) => void e.statuses.push({ name: statusOf(m[1]), chance: 100, self: true }));
  r.take(/下回合释放巨大光芒攻击对方，必定清除对方(?:的)?增益能力效果/, () => {
    e.charge = true;
    e.clearFoeUps = { chance: 100 };
  });
  // N%概率将本回合受到的伤害反击对方 (钻光盾).
  r.take(/(\d+)%概率将本回合受到的?伤害反击对方/, (m) => void (e.shield = { take: 1, reflect: 1, chance: num(m[1]) }));
  // 每次攻击有N%概率令对方或自己混乱 (狂风乱舞): either, half and half.
  r.take(new RegExp(`(?:每次攻击)?有?(\\d+)%概率令对方或自己(${ST})`), (m) => {
    e.statuses.push({ name: statusOf(m[2]), chance: num(m[1]) / 2 }, { name: statusOf(m[2]), chance: num(m[1]) / 2, self: true });
    e.perHit = true;
  });
  // 将一定的伤害值用来回复自己 (御灵枪): RECONSTRUCTED 25%, growing as its words say.
  r.take(/将一定的?伤害值?用来回复自己/, () => void (e.drain = 0.25));
  // 若自己不死则随机扣除全场亚比1-3点PP值 (灵魂燃烧, 灵神燃烧): the other's.
  r.take(/若自己不死，?则?随机扣除全场亚比(\d+)~(\d+)点PP值?/, (m) => void (e.ppRange = { a: num(m[1]), b: num(m[2]), chance: 100 }));
  // 每次攻击有一定概率令自己的体力值(和|、)PP值全满(并清空对方所有PP值) (回光返照, 破邪显正, 曙光普照): 10%.
  r.take(/每次攻击有一定概率令自己的?体力值(?:和|、)PP值全满(并清空对方所有PP值)?/, (m) => {
    e.healAfter = { f: 1, chance: 10 };
    e.ppSelf = 99;
    e.ppSelfChance = 10;
    if (m[1]) e.ppFoe = { n: "all", chance: 10 };
  });
  // 使用后N回合内，回合结束时随机回复我方全体N点体力值或扣除对方全体N点体力值 (时空扭曲).
  r.take(/使用后(\d+)回合内，回合结束时随机回复我方全体(\d+)点体力值或扣除对方全体(\d+)点体力值(?:，不能叠加)?/, (m) =>
    void e.timed.push({ who: "foe", kind: "gamble", turns: num(m[1]), chance: 50, n: num(m[3]), self: num(m[2]) }));
  // 本回合停止行动，下回合结束时给予对方200-350点固定伤害 (预知未来).
  r.take(/本回合停止行动，下回合结束时给予对方(\d+)~(\d+)点固定伤害/, (m) => void (e.delayed = { who: "foe", turns: 1, kind: "flat", n: num(m[1]), max: num(m[2]) }));
  // 对方X越高，威力越大 (月光反射): the other's value.
  r.take(new RegExp(`对方(${STAT_RE})越高，威力越大`), (m) => void (e.scale ??= []).push({ by: { kind: "value", who: "foe", stats: statsOf(m[1]) }, up: true, on: "power", inc: true }));
  // 速度等级越高，令对方害怕概率越高，威力越大 (风暴之瞳): 30%, both growing.
  r.take(new RegExp(`一定概率令对方(${ST})；?((?:自己|自身)?[^，。；＿越]{1,8}?)越(高|低)，令对方\\1概率越高，威力越大`), (m) => {
    const a = scaleOf(m[2], m[3], "概率", "高"), b = scaleOf(m[2], m[3], "威力", "大");
    if (!a || !b) return false;
    e.statuses.push({ name: statusOf(m[1]), chance: 30 });
    (e.scale ??= []).push(a, b);
  });
  // X越高，令对方Y概率越高 (超音速俯冲, 弦月之斩): Y by an unnamed chance (30%), growing with X.
  r.take(new RegExp(`((?:自己|自身|对方)?[^，。；＿越]{1,8}?)越(高|低)，令对方(${ST})(?:的)?概率越高`), (m) => {
    const sc = scaleOf(m[1], m[2], "概率", "高");
    if (!sc) return false;
    e.statuses.push({ name: statusOf(m[3]), chance: 30 });
    (e.scale ??= []).push(sc);
  });
  // 一定概率秒杀对方，初始秒杀概率为N%，每使用1次增加N%概率，秒杀成功后概率重置 (真武绝灭).
  r.take(/一定概率秒杀对方，初始秒杀概率为(\d+)%，每使用1次增加(\d+)%概率，秒杀成功后概率重置/, (m) => {
    e.ohko = num(m[1]);
    e.ohkoGrow = num(m[2]);
  });
  // 若对方比自己先出手，则必定命中且威力提升N% (王者之怒).
  r.take(/若对方比自己先出手，则必定命中且威力提升(\d+)%/, (m) => {
    e.sureIf = { second: true };
    (e.powerIf ??= []).push({ cond: { second: true }, mult: 1 + num(m[1]) / 100 });
  });
  // N%概率本回合无视对方攻击 / 本回合自己不受伤害 (F型导弹, 风木之境).
  r.take(/(\d+)%概率本回合(?:无视对方攻击|自己不受伤害)/, (m) => {
    e.protect = true;
    e.protectChance = num(m[1]);
  });
  // 使用后N回合内，速度等级提升至3级 (火焰冲刺): up to 3, RECONSTRUCTED as +3 (the stages stop at their top).
  r.take(new RegExp(`(?:使用后\\d+回合内，)?(?<!暴击)(速度|攻击|特攻|防御|特防|命中|闪避)等级提升至(\\d+)级`), (m) => void e.stages.push({ self: true, stats: statsOf(m[1]), delta: num(m[2]), chance: 100 }));
  // N%概率令对方害怕且削弱效果翻倍 (天堂契约): the lowering doubled by the same chance.
  r.take(new RegExp(`(\\d+)%概率令对方(${ST})且削弱效果翻倍`), (m) => {
    e.statuses.push({ name: statusOf(m[2]), chance: num(m[1]) });
    e.stageDouble = num(m[1]);
  });
  // 束缚全场亚比 (圣王之域, 战魂领域): both sides.
  r.take(new RegExp(`(${ST})全场亚比(?:，自己(?=每次))?`), (m) => void e.statuses.push({ name: statusOf(m[1]), chance: 100 }, { name: statusOf(m[1]), chance: 100, self: true }));
  // 若暴击则将伤害的一半来回复自己并降低对方全属性1级 (无尽恐惧).
  r.take(/若暴击则将伤害的一半(?:用)?来回复自己并降低对方全属性(\d+)级/, (m) => {
    e.drain = 0.5;
    e.drainCond = { crit: true };
    e.stages.push({ self: false, stats: [...ALL_STATS], delta: -num(m[1]), chance: 100, cond: { crit: true } });
  });
  // 使用后N回合内每次受到攻击额外消耗对方所有PP值N点 (洪荒之刃).
  r.take(/(?:使用后)?(\d+)回合内每次受到攻击额外消耗对方所有PP值(\d+)点/, (m) => void e.timed.push({ who: "self", kind: "onhurt", turns: num(m[1]), chance: 100, n: num(m[2]) }));
  // 一定概率清空对方提升的能力等级 (星光万丈, 战争涡轮): 30%.
  r.take(/一定概率清空对方提升的?(?:属性)?能力等级/, () => void (e.clearFoeUps = { chance: 30 }));
  // 附加一定伤害值 / 附带固定伤害 / 附加固定伤害 (斗王之锤, 苍焰流空斩 …): 100, RECONSTRUCTED.
  r.take(/附(?:加|带)(?:一定(?:的)?伤害值|固定伤害)/, () => void (e.fixed = 100));
  // 提升全场X系和Y系技能威力N%，提升X系和Y系亚比伤害抵抗能力N%，持续N回合 (轰鸣万丈, 炎之域).
  r.take(/(?:先发(?:（\+\d+）)?，)?提升全场((?:超)?[^，、和系]{1,2}系(?:和(?:超)?[^，、和系]{1,2}系)?)(?:技能)?威力(\d+)%[，、](?:提升)?(?:\1|(?:超)?[^，、和系]{1,2}系(?:和(?:超)?[^，、和系]{1,2}系)?)(?:亚比)?伤害抵抗能力(\d+)%/, (m) => {
    const attrs = m[1].split("和").map((w) => ATTRS[w.replace(/系$/, "")]).filter((x) => x !== undefined);
    if (!attrs.length) return false;
    const turns = num(r.d.match(/持续(\d+)回合/)?.[1] ?? "5");
    for (const who of ["self", "foe"] as const) e.timed.push({ who, kind: "typeField", turns, attrs, mult: 1 + num(m[2]) / 100, res: 1 - num(m[3]) / 100 });
  });
  r.take(/提升全场((?:超)?[^，、和系]{1,2}系)(?:亚比)?的?(?:伤害抵抗能力|技能威力)(\d+)%/, (m) => {
    const a = ATTRS[m[1].replace(/系$/, "")];
    if (a === undefined) return false;
    const turns = num(r.d.match(/持续(\d+)回合/)?.[1] ?? "5");
    const res = /抵抗/.test(m[0]);
    for (const who of ["self", "foe"] as const) e.timed.push({ who, kind: "typeField", turns, attrs: [a], ...(res ? { res: 1 - num(m[2]) / 100 } : { mult: 1 + num(m[2]) / 100 }) });
  });
  // ---- batch B
  // 一半的概率提升全属性等级1级，一半的概率提升攻击、暴击、命中和速度等级1级 (星·创世).
  r.take(new RegExp(`(?:使用后提升自己属性，)?一半的?概率提升(?:自己)?(${STAT_LIST})等级(\\d+)级，一半的?概率提升(?:自己)?(${STAT_LIST})等级(\\d+)级`), (m) =>
    void e.stages.push({ self: true, stats: statsOf(m[1]), delta: num(m[2]), chance: 100, or: { self: true, stats: statsOf(m[3]), delta: num(m[4]) } }));
  // (命中有)N%概率扣除对方所有PP值N点来回复自己 (幻曜破邪): the PP the user's.
  r.take(/(?:命中有)?(\d+)%概率扣除对方所有PP值(\d+)点来回复自己/, (m) => void (e.ppRange = { a: num(m[2]), b: num(m[2]), steal: true, chance: num(m[1]) }));
  // 若自己不死则扣除对方所有PP值1点来回复自己，对方阵亡则效果消失 (灵魂吸收): each round while both stand.
  r.take(/若自己不死，?则扣除对方所有PP值(\d+)点来回复自己，对方阵亡则效果消失/, (m) => void e.timed.push({ who: "foe", kind: "ppdrain", turns: 99, n: num(m[1]) }));
  // 若对方不出手攻击，则技能使用失败 (强袭陷阱).
  r.take(/若对方不出手攻击，?则技能使用失败/, () => void (e.needFoeAttack = true));
  // 若自己先出手，则将所受伤害的2倍返击对方 (斗转星移).
  r.take(/若自己先出手，?则将所受(?:的)?伤害的?(\d+)倍返击对方/, (m) => void (e.shield = { take: 1, reflect: num(m[1]), ifFirst: true }));
  // 若本回合受到攻击则令攻击无效并扣除对方200-300点体力值 (时空突袭).
  r.take(/若本回合受到攻击则令攻击无效并扣除对方(\d+)~(\d+)点体力值/, (m) => void (e.shield = { take: 0, reflect: 0, flat: [num(m[1]), num(m[2])] }));
  // 若敌方死亡则自身回复满状态并使自身能力等级恢复初始状态 / 回复自身满生命值和PP值，并恢复被削弱的属性能力等级 (原初之一).
  r.take(/若敌方死亡则自身回复满状态并使自身能力等级恢复初始状态/, () => void (e.onKill = { heal: 1, pp: true, cure: true, reset: true }));
  r.take(/若敌方死亡则回复自身满体力值和PP值，?并恢复被削弱的属性能力等级/, () => void (e.onKill = { heal: 1, pp: true, restore: true }));
  // 若击败对方(则)回复所有状态 / 回复满状态 (源灵镇魂, 舍身诀); 若击败带有X标记的目标，则自己恢复满状态 (叠耀).
  r.take(/若(?:击败|击杀)对方，?则?回复(?:所有|满)状态/, () => void (e.onKill = { heal: 1, pp: true, cure: true }));
  r.take(/若击败带有([^，。；、\s＿]{1,6}?)的目标，?则自己恢复满状态/, (m) => void (e.onKill = { heal: 1, pp: true, cure: true, ifMark: m[1] }));
  // 每次攻击有N%概率削弱对方双攻或双防数值M%(，对部分BOSS无效) (万界必破).
  r.take(/每次攻击有?(\d+)%概率削弱对方双攻或双防数值(\d+)%(?:，对部分BOSS无效)?/, (m) => void (e.valueCut = { chance: num(m[1]), f: num(m[2]) / 100, sets: [["atk", "satk"], ["def", "sdef"]] }));
  // 同时N%概率自己停止行动1回合 (阿姆斯特炮, under its condition: the stop is the user's, by its chance).
  r.take(/同时(\d+)%概率自己停止行动1回合/, (m) => {
    e.recharge = true;
    e.rechargeChance = num(m[1]);
  });
  // 使用后N回合内每回合末均有N%概率复制对方提升的属性等级加给自己 (星系神力).
  r.take(/使用后(\d+)回合内每回合末均有(\d+)%概率复制对方提升的(?:属性|能力)等级(?:加给自己)?/, (m) =>
    void e.timed.push({ who: "self", kind: "stateEachTurn", turns: num(m[1]), chance: num(m[2]), then: { stages: [], statuses: [], timed: [], copyFoeUps: { chance: 100 } } }));
  // 若对方X则Y概率翻倍 (狂狼烈焰: 若对方束缚则烧伤概率翻倍): that status's chance, once it is read.
  let statusDouble: { name: StatusName; cond: Cond } | undefined;
  r.take(new RegExp(`[，；]?若对方(?:已|处于)?(${ST})(?:状态)?，?则(${ST})概率翻倍`), (m) => void (statusDouble = { name: statusOf(m[2]), cond: { foeStatus: statusOf(m[1]) } }));
  // N%的伤害转化回复自己 (玉虹贯日).
  r.take(/^(\d+)%的伤害转化(?:来)?回复(?:自己|自身)/, (m) => void (e.drain = num(m[1]) / 100));
  // (命中则)有N%概率倒置对方(增益 / 减益)属性 (数据流动).
  r.take(/(?:命中则)?有?(\d+)%概率倒置对方(?:的)?(增益|减益)?(?:属性|能力)(?:等级)?/, (m) => {
    e.invert = { ...(e.invert ?? {}), foe: m[2] === "增益" ? "up" : m[2] === "减益" ? "down" : "all" };
    e.invertChance = num(m[1]);
  });
  // N%概率令自己增益属性翻倍 / 使对方的减益属性等级翻倍 (龙威燕颔, 星·翼斩).
  r.take(/(\d+)%概率(?:令|使)(?:自己|自身)(?:的)?增益属性(?:等级)?翻倍/, (m) => void (e.doubleOwnUps = num(m[1])));
  r.take(/(\d+)%概率(?:令|使)对方(?:的)?减益属性(?:等级)?翻倍/, (m) => void (e.doubleFoeDowns = num(m[1])));
  // 造成额外N点伤害 (元魂斩杀, under 目标体力大于800).
  r.take(/(?<!则)造成额外(\d+)点伤害/, (m) => void (e.fixed = num(m[1])));
  // 每回合吸取对方任意属性1级，持续N回合 (数据逆流).
  r.take(/每回合吸取对方任意(?:一项|1项)?属性(\d+)级，持续(\d+)回合/, (m) => void e.timed.push({ who: "self", kind: "stealEachTurn", turns: num(m[2]), stats: [...ALL_STATS], pick: 1, delta: num(m[1]), chance: 100 }));
  // 命中后解除自身冰冻 (热力四射).
  r.take(new RegExp(`(?:命中后)?解除自身(?:的)?(${ST})(?:状态)?`), (m) => void (e.unstatus = statusOf(m[1])));
  // 至少保留对方1点体力值 (水流).
  r.take(/至少保留对方1点体力值?/, () => void (e.falseSwipe = true));
  // 下回合攻击附加N点额外伤害 (摩羯星神).
  r.take(/下回合攻击附(?:加|带)(\d+)点(?:额外|固定)?伤害/, (m) => {
    // Under a condition (龙灵破: 若击败对方，…) the clause reader takes it.
    if (/若[^，。；]*，$/.test(r.rest.slice(0, m.index))) return false;
    e.timed.push({ who: "self", kind: "extra", turns: 2, n: num(m[1]) });
  });
  // (N%概率)清空对方所有技能PP值 (蚀骨之锋) / 清空已X目标所有PP值 (赤焰刃).
  r.take(/(\d+)%概率清空对方所有技能PP值?/, (m) => (/最后使用的技能PP/.test(r.d) ? false : void (e.ppFoe = { n: "all", chance: num(m[1]) })));
  r.take(new RegExp(`清空已(${ST})(?:的)?目标(?:的)?所有PP值?`), (m) => void (e.ppFoe = { n: "all", chance: 100, cond: { foeStatus: statusOf(m[1]) } }));
  // (命中则)逼退对方(亚比) (宿土; 超时空咆哮 under 若后手).
  r.take(/(?<!则)(?:命中则)?逼退对方(?:亚比)?/, () => void (e.forceSwitch = true));
  // (命中)一定概率令对方停止行动1回合 (月神箭): the era's 30%.
  r.take(/(?:命中)?一定概率令对方停止行动1回合/, () => void e.statuses.push({ name: "害怕", chance: 30 }));
  // 使用后N回合内技能必定命中且将伤害的N%转化回复自己的体力值 (自由之翼): both for those rounds.
  r.take(/使用后(\d+)回合内技能必定命中且将伤害的?(\d+)%转化(?:来)?回复自己的?体力值?/, (m) => {
    e.timed.push({ who: "self", kind: "sure", turns: num(m[1]) }, { who: "self", kind: "drain", turns: num(m[1]), f: num(m[2]) / 100 });
  });
  // 若对方X则额外扣取对方最大体力值的1/2 (天罚雷击): added to the blow when it holds.
  r.take(new RegExp(`若对方(?:已)?(${ST})，?则额外扣除对方最大体力值的?(\\d+\\/\\d+|\\d+%)`), (m) => void (e.extraMaxFrac = { f: frac(m[2]), cond: { foeStatus: statusOf(m[1]) } }));
  // 若对方处于X状态则攻击A~B次 (幻灵爆炎斩).
  r.take(new RegExp(`若对方(?:处于|已)?(${ST})(?:状态)?，?则攻击(\\d+)~(\\d+)次`), (m) => void (e.hitsIf = { cond: { foeStatus: statusOf(m[1]) }, range: [num(m[2]), num(m[3])] }));
  // 使用后N回合内每次攻击提升自己任意M项属性等级1级 (八门遁甲), before the plain readers take its words.
  r.take(/(?:使用后)?(\d+)回合内每次攻击提升(?:自己|自身)任意(\d+)项属性(?:等级)?(\d+)级/, (m) => void e.timed.push({ who: "self", kind: "onhit", turns: num(m[1]), chance: 100, stats: [...ALL_STATS], pick: num(m[2]), delta: num(m[3]), selfStage: true }));
  // 使用后N回合末有M%概率再触发提升效果1次 (攻守兼备): its own raise again at the end of those rounds.
  r.take(/(?:使用后(\d+)回合)?(?:末|结束时)有(\d+)%概率再触发提升效果(?:1|一)次/, (m) => {
    const turns = m[1] ?? r.d.match(/使用后(\d+)回合(?:末|结束时)有/)?.[1];
    if (!turns) return false;
    const first = r.d.match(new RegExp(`提升(?:自己|自身)的?(${STAT_LIST})(?:的)?等级各?(\\d+)级`));
    if (!first) return false;
    e.timed.push({ who: "self", kind: "stagesEachTurn", turns: num(turns), chance: num(m[2]), stats: statsOf(first[1]), delta: num(first[2]) });
  });
  // 每回合结束时提升自己X等级N级，有M%概率额外再提升X等级N级 (噬空之灵): the second raise by chance.
  r.take(new RegExp(`(?<=级|＿)，有(\\d+)%概率额外再提升(${STAT_LIST})(?:等级)?(\\d+)级`), (m) => {
    if (!/每回合(?:结束时|末)提升/.test(r.d)) return false;
    e.timed.push({ who: "self", kind: "stagesEachTurn", turns: turnsOf(r.d, 3), chance: num(m[1]), stats: statsOf(m[2]), delta: num(m[3]) });
  });
  // 本回合有N%概率将受到伤害值的M%反还给对方，自己承受K% (圣念破暗).
  r.take(/(?:命中后)?(?:本回合)?有?(\d+)%概率将受到(?:的)?伤害值?(?:的)?(\d+)%反(?:还|弹)给对方，?自己承受(\d+)%/, (m) =>
    void (e.shield = { take: num(m[3]) / 100, reflect: num(m[2]) / 100, chance: num(m[1]) }));
  // 若本回合不死，则将受到的伤害的1.5倍 / 加倍返还给对方 (乾坤霸体, 后发): a counter of what it took this round.
  r.take(/若本回合不死，?则?将受到的?伤害的?(?:(\d+(?:\.\d+)?)倍|(加倍))返还给对方/, (m) => void (e.shield = { take: 1, reflect: m[2] ? 2 : Number(m[1]), ifAlive: true }));
  // 使用后N回合自己造成的不良状态造成伤害值的50%转化回复自己 (自然之魂): a lasting heal by the hurt the
  // other's statuses do (烧伤, 中毒, 衰弱, 寄生, 束缚).
  r.take(/使用后(\d+)回合(?:内)?自己造成的?不良状态造成(?:的)?伤害值(?:的(\d+)%)?转化(?:来)?回复自己/, (m) =>
    void e.timed.push({ who: "self", kind: "statusHeal", turns: num(m[1]), f: m[2] ? num(m[2]) / 100 : 1 }));
  // 命中后3回合对方每次受到伤害都有40%概率清除提升的属性等级 (光明切割).
  r.take(/命中后(\d+)回合(?:内)?对方每次受到伤害都?有(\d+)%概率清除(?:其)?提升的?属性(?:能力)?等级/, (m) =>
    void e.timed.push({ who: "foe", kind: "onhurt", turns: num(m[1]), chance: num(m[2]), clearOwnUps: true }));
  // (使用后)N回合内每次受到伤害都有 / 均有N%概率降低对方… / 提升自身… (月之暗影, 超能激光): on each blow
  // taken for those rounds (read before the plain stage readers take the change as at once).
  r.take(new RegExp(`(?:使用后)?(\\d+)回合内，?每次受到(?:攻击|伤害)(?:都|均)?有?(\\d+)%概率(提升|降低|削弱)(自身|自己|对方)?(${STAT_LIST})(?:等级)?各?(\\d+)级`), (m) => {
    const onUser = m[4] ? m[4] !== "对方" : m[3] === "提升";
    e.timed.push({ who: "self", kind: "onhurt", turns: num(m[1]), chance: num(m[2]), stats: statsOf(m[5]), delta: (m[3] === "提升" ? 1 : -1) * num(m[6]), selfStage: onUser });
  });
  // 15%概率攻击对方2次，5%概率攻击对方4次 (雷劫界离), 10%概率额外再攻击1次 (狂灵): more hits by chance
  // (read before the 连击 reader takes 攻击对方N次 as the hits).
  r.take(/(\d+)%概率攻击对方(\d+)次/, (m) => void (e.extraHits ??= []).push({ chance: num(m[1]), n: num(m[2]) }));
  r.take(/(\d+)%概率(?:额外)?再攻击(\d+)次/, (m) => void (e.extraHits ??= []).push({ chance: num(m[1]), n: 1 + num(m[2]) }));
  // 有40%概率额外提升自己攻击等级2级并令自己束缚 (怒火焚夜): both on the user, by that chance.
  r.take(new RegExp(`有?(\\d+)%概率(?:额外)?提升(?:自己|自身)(${STAT_LIST})(?:等级)?(\\d+)级并令(?:自己|自身)(${ST})`), (m) => {
    if (/回合(?:结束时|末)有?$/.test(r.rest.slice(0, m.index))) return false;
    e.stages.push({ self: true, stats: statsOf(m[2]), delta: num(m[3]), chance: num(m[1]) });
    e.statuses.push({ name: statusOf(m[4]), chance: num(m[1]), self: true });
  });
  // 一定概率令对方混乱和束缚2回合 (噩梦咒): both, by one chance (一定概率: the era's 30%).
  r.take(new RegExp(`(一定概率|(\\d+)%概率)令对方(${ST})和(${ST})(\\d+)回合`), (m) => {
    const chance = m[2] ? num(m[2]) : 30;
    const turns: [number, number] = [num(m[5]), num(m[5])];
    e.statuses.push({ name: statusOf(m[3]), chance, turns }, { name: statusOf(m[4]), chance, turns });
  });
  // 有30%概率回复300点体力值 (凤舞八方): a flat heal by chance.
  r.take(/有(\d+)%概率回复(?:自己|自身)?(\d+)点体力值?(?![，、]若)/, (m) => {
    if (e.healFlat) return false;
    e.healFlat = num(m[2]);
    e.healChance = num(m[1]);
  });
  // 使用后3回合技能必中 (王之凝视).
  r.take(/使用后(\d+)回合(?:内)?(?:技能|攻击)必(?:定命)?中/, (m) => void e.timed.push({ who: "self", kind: "sure", turns: num(m[1]) }));
  // 回合末有30%概率额外提升自己攻击等级1级 (傲世龙啸): at this round's end.
  r.take(new RegExp(`回合末有(\\d+)%概率(?:额外)?提升(?:自己|自身)(${STAT_LIST})(?:等级)?(\\d+)级`), (m) =>
    void e.stages.push({ self: true, stats: statsOf(m[2]), delta: num(m[3]), chance: num(m[1]), atEnd: true }));
  // 下回合攻击将伤害的1/2回复自己的体力值 (北斗之狼).
  r.take(/下回合攻击将伤害的?(\d+\/\d+|\d+%)回复自己的?体力值?/, (m) => void e.timed.push({ who: "self", kind: "drain", turns: 2, f: frac(m[1]) }));
  // N%概率令对方A、B或C: one of them (on each blow given or taken, or at once).
  r.take(new RegExp(`(?:使用后(\\d+)回合内，?)?每次(受到攻击|攻击|命中)(?:有|则)?(\\d+)%概率令对方(${ST})[、，](${ST})或(${ST})`), (m) => {
    const pick = [m[4], m[5], m[6]].map(statusOf);
    e.timed.push({ who: "self", kind: m[2] === "受到攻击" ? "onhurt" : "onhit", turns: m[1] ? num(m[1]) : turnsOf(r.d, 3), chance: num(m[3]), status: pick[0], statusPick: pick });
  });
  // 使用后N回合内每次攻击 / 每次受到攻击有N%概率令对方X: a lasting effect (not a 连击's each hit).
  r.take(new RegExp(`(?:使用后(\\d+)回合内，?)?每次(受到攻击|攻击)(?:有|则)?(\\d+)%概率令对方(${ST})(?![、，或])`), (m) => {
    if (!/\d+回合内/.test(r.d) || /攻击对方(?:单体|全体)?\d/.test(r.d)) return false;
    e.timed.push({ who: "self", kind: m[2] === "受到攻击" ? "onhurt" : "onhit", turns: m[1] ? num(m[1]) : turnsOf(r.d, 3), chance: num(m[3]), status: statusOf(m[4]) });
  });
  r.take(new RegExp(`(\\d+)%概率令对方(${ST})[、，](${ST})或(${ST})`), (m) => {
    for (const n of [m[2], m[3], m[4]]) e.statuses.push({ name: statusOf(n), chance: num(m[1]) / 3 });
  });
  // 每回合提升自己随机一项属性N级，持续N回合 (逆流而上, 回春): one of all at random each round.
  r.take(/每回合(?:有(\d+)%概率)?(?:随机)?(提升|降低|削弱)(自己|自身|对方)(?:的)?(?:随机|任意)(一|\d+)(?:项|种)属性(?:等级)?(\d+)级/, (m) => {
    const self = m[3] !== "对方";
    const delta = (m[2] === "提升" ? 1 : -1) * num(m[5]);
    e.timed.push({ who: self ? "self" : "foe", kind: "stagesEachTurn", turns: turnsOf(r.d, 3), chance: m[1] ? num(m[1]) : 100, stats: [...ALL_STATS], pick: m[4] === "一" ? 1 : num(m[4]), delta });
  });
  // (每次命中/每回合)(N%概率)随机提升/降低X、Y或Z(中)任意N种属性N级 / N%概率提升自己X、Y或Z1级: N of them at random.
  r.take(new RegExp(`(?<!结束时|回合末)(每次命中|每次攻击|每次|每回合)?(?:有)?(?:(\\d+)%概率)?(随机)?(提升|降低|削弱)(自己|自身|对方)?的?(${STAT_RE}(?:(?:、|和)${STAT_RE})*或${STAT_RE})(?:中|等级中|等级)?(?:任意)?(?:(\\d+)(?:种|项))?(?:属性)?(?:能力)?(?:等级)?(?:各)?(\\d+)级`), (m) => {
    // Random by its words (随机, each hit or round), or one of three or more; not under a condition (若先手则…).
    if (!m[3] && !m[1] && !(m[2] && m[6].includes("、"))) return false;
    if (/(?:则|圣域中，?)$/.test(r.rest.slice(0, m.index))) return false;
    const stats = [...new Set(m[6].split(/、|和|或/).flatMap((w) => STAT_WORDS[w] ?? []))];
    const n = m[7] ? num(m[7]) : 1;
    const self = m[5] ? m[5] !== "对方" : m[4] === "提升";
    const delta = (m[4] === "提升" ? 1 : -1) * num(m[8]);
    if (m[1] === "每回合") {
      e.timed.push({ who: self ? "self" : "foe", kind: "stagesEachTurn", turns: turnsOf(r.d, 3), chance: m[2] ? num(m[2]) : 100, stats, pick: n, delta });
      return;
    }
    e.stages.push({ self, stats, delta, chance: m[2] ? num(m[2]) : 100, pick: [n, n] });
    if (m[1]) e.perHit = true;
  });
  // 提升X(N级)，Y或Z N级 (龙怒万丈: 防御或特防2级): one of the two.
  r.take(new RegExp(`(?<=级[，、])(${STAT_RE})或(${STAT_RE})(?:等级)?(?:各)?(\\d+)级`), (m) => {
    e.stages.push({ self: true, stats: [...STAT_WORDS[m[1]], ...STAT_WORDS[m[2]]], delta: num(m[3]), chance: 100, pick: [1, 1] });
  });
  // 若暴击则清除自身不良状态恢复自身最大体力值1/10 (五雷轰顶): the heal under the crit (read before
  // the plain 清除自身不良状态 takes its words).
  r.take(/若暴击(?:则)?清除(?:自身|自己)(?:的)?不良状态(?:并)?(?:回复|恢复)(?:自身|自己)最大体力值(?:的)?(\d+\/\d+|\d+%)/, (m) => void (e.healAfter = { f: frac(m[1]), chance: 100, cond: { crit: true } }));
  // N%概率威力提升至X倍 (双龙集光咒), N%伤害提升至X倍, N%概率(额外消耗…并)威力翻倍: more power by chance.
  r.take(/(?:每次攻击)?(?:有)?(\d+)%(?:概率)?(?:威力|伤害)提升至(\d+(?:\.\d+)?)倍/, (m) => void (e.boost ??= []).push({ chance: num(m[1]), mult: Number(m[2]) }));
  r.take(/(\d+)%概率额外消耗自己所有PP值(\d+)点并威力翻倍/, (m) => void (e.boost ??= []).push({ chance: num(m[1]), mult: 2 }));
  // 使用后2回合末均有一定概率回复200点体力值 (古阳之力): at the end of each of those rounds, by that
  // chance (一定概率: RECONSTRUCTED, as the era's 30%).
  r.take(/使用后(\d+)回合(?:内每回合)?末均?有(一定概率|\d+%概率)回复(?:自己|自身)?(\d+)点体力值?/, (m) =>
    void e.timed.push({ who: "self", kind: "regen", turns: num(m[1]), n: num(m[3]), chance: m[2] === "一定概率" ? 30 : num(m[2]) }));

  // ---- batch C
  // 若本回合未受到伤害，则发动1.5倍威力并令对方冰冻 (苍月龙凝, 后发): both under it.
  r.take(new RegExp(`若本回合未受到(?:伤害|攻击)，?则发动(\\d+(?:\\.\\d+)?)倍威力并令对方(${ST})`), (m) => {
    (e.powerIf ??= []).push({ cond: { hurt: false }, mult: Number(m[1]) });
    e.statuses.push({ name: statusOf(m[2]), chance: 100, cond: { hurt: false } });
  });
  // 若本回合未受到伤害，则回合末额外提升自己闪避等级2级 (影之圣典): at the round's end, by the round.
  r.take(new RegExp(`若本回合未受到(?:伤害|攻击)，?则回合末(?:额外)?提升(?:自己|自身)(${STAT_LIST})(?:等级)?(\\d+)级`), (m) =>
    void e.stages.push({ self: true, stats: statsOf(m[1]), delta: num(m[2]), chance: 100, cond: { hurt: false }, atEnd: true }));
  // N%概率削弱对方X等级N级，若比对方先出手则必定削弱 (断锋).
  r.take(new RegExp(`(\\d+)%概率(?:削弱|降低)对方(${STAT_LIST})(?:等级)?(\\d+)级，若(?:比对方)?先出手，?则必定(?:削弱|降低)`), (m) =>
    void e.stages.push({ self: false, stats: statsOf(m[2]), delta: -num(m[3]), chance: num(m[1]), condChance: { cond: { first: true }, chance: 100 } }));
  // 命中则50%概率削弱对方防御1级，25%概率削2级，15%概率削3级，5%概率削4级 (千吨斩): one roll.
  r.take(new RegExp(`(?:命中则)?(\\d+)%概率(?:削弱|降低)对方(${STAT_LIST})(?:等级)?(\\d+)级((?:，\\d+%概率削\\d+级)+)`), (m) => {
    const tiers = [{ chance: num(m[1]), delta: -num(m[3]) }, ...[...m[4].matchAll(/(\d+)%概率削(\d+)级/g)].map((x) => ({ chance: num(x[1]), delta: -num(x[2]) }))];
    e.stages.push({ self: false, stats: statsOf(m[2]), delta: tiers[0].delta, chance: Math.min(100, tiers.reduce((a, t) => a + t.chance, 0)), tiers });
  });
  // 若命中对方N次或以上则必定令对方X (极空乱舞).
  r.take(new RegExp(`若命中对方(\\d+)次或以上，?则必定令对方(${ST})`), (m) => void e.statuses.push({ name: statusOf(m[2]), chance: 100, cond: { hitsIn: [num(m[1]), 999] } }));
  // 速度值越高，伤害越高，威力最高为500 (神威冲击).
  r.take(/(?:自己)?速度值越高，伤害越高，威力最高为(\d+)/, (m) => {
    e.powerBySpeed = "fast";
    e.powerMax = num(m[1]);
  });
  // 若对方烧伤则秒杀概率上升至6% (真玄风暴).
  r.take(new RegExp(`，?若对方(?:已)?(${ST})，?则秒杀概率上升至(\\d+)%`), (m) => void (e.ohkoIf = { chance: num(m[2]), cond: { foeStatus: statusOf(m[1]) } }));
  // 对方每受到烧伤伤害一次，则回复自己最大体力值1/8并有25%概率恢复自己被削弱的属性能力等级 (真玄炽炎).
  r.take(new RegExp(`对方每(?:次)?受到(${ST})伤害(?:1|一)次，?则回复(?:自己|自身)最大体力值的?(\\d+\\/\\d+|\\d+%)并(?:有)?(\\d+)%概率恢复(?:自己|自身)被削弱的(?:属性)?(?:能力)?等级`), (m) => {
    const st = statusOf(m[1]);
    const base = { who: "foe" as const, kind: "ontick" as const, turns: 99, status: st, while: st };
    e.timed.push({ ...base, chance: 100, healF: frac(m[2]) }, { ...base, chance: num(m[3]), restore: true });
  });
  // 使用后3回合内每次受到攻击10%概率清空对方提升的能力等级 (皇家救星): the attacker's.
  r.take(/使用后(\d+)回合内，?每次受到(?:攻击|伤害)(?:都|均)?有?(\d+)%概率(?:清空|清除)对方提升的(?:属性)?(?:能力)?等级/, (m) =>
    void e.timed.push({ who: "self", kind: "onhurt", turns: num(m[1]), chance: num(m[2]), clearFoe: true }));
  // 若对方提升自身属性等级，则我方也会自动提升 (神兵领域): for the skill's rounds.
  r.take(/[，；]?若对方提升自身(?:的)?属性(?:能力)?等级，?则我方也会自动提升/, () => void e.timed.push({ who: "self", kind: "mirror", turns: turnsOf(r.d, 3) }));
  // 使用后3回合内，每回合结束时提升自己攻击等级1级或回复最大体力值1/4 (战雄之王): one of the two.
  r.take(new RegExp(`使用后(\\d+)回合内，?每回合(?:结束时|末)提升(?:自己|自身)(${STAT_LIST})(?:等级)?(\\d+)级或回复(?:自己|自身)?最大体力值的?(\\d+\\/\\d+|\\d+%)`), (m) =>
    void e.timed.push({ who: "self", kind: "stagesEachTurn", turns: num(m[1]), chance: 100, stats: statsOf(m[2]), delta: num(m[3]), orHeal: frac(m[4]) }));
  // 使用后3回合内每回合未受伤害则提升特攻和闪避1级 (幻甲): at the end of a round it was not hurt in.
  r.take(new RegExp(`使用后(\\d+)回合内，?每回合(?:若)?未受(?:到)?(?:伤害|攻击)，?则提升(?:自己|自身)?(${STAT_LIST})(?:等级)?各?(\\d+)级`), (m) =>
    void e.timed.push({ who: "self", kind: "stagesEachTurn", turns: num(m[1]), chance: 100, stats: statsOf(m[2]), delta: num(m[3]), unhurt: true }));
  // 若伤害超过450则令对方混乱或衰弱 (暗枪断罪): one of them.
  r.take(new RegExp(`若伤害超过(\\d+)，?则令对方(${ST})或(${ST})`), (m) => {
    for (const n of [m[2], m[3]]) e.statuses.push({ name: statusOf(n), chance: 50, cond: { dmgOver: num(m[1]) } });
  });
  // 命中则扣除对方最大体力值的20%转化来回复自己 (圣光气功波): besides the blow, taken.
  r.take(/命中则扣除对方最大体力值的?(\d+%|\d+\/\d+)转化来?回复自己/, (m) => void (e.stealHp = { n: 0, f: frac(m[1]) }));
  // 若速度等级比对方低则交换双方速度 (刃爆).
  r.take(/[，；]?若(?:自己)?速度等级比对方低，?则交换双方(?:的)?速度(?:等级)?/, () => void (e.swapSpdIfSlower = true));
  // 通过命运的力量，令特攻和攻击数值减半，80%概率作用给对方，20%概率作用给自己 (幻灵虚冥印).
  r.take(new RegExp(`(?:通过命运的力量，)?令(${STAT_LIST})数值减半，(\\d+)%概率作用给对方，(\\d+)%概率作用给自己`), (m) =>
    void (e.valueCut = { chance: 100, f: 0.5, sets: [statsOf(m[1])], selfChance: num(m[3]) }));
  // 50%概率伤害翻倍。月华圣域中伤害翻倍概率上升至80% (数码激光): the field's chance in it.
  r.take(/(\d+)%概率伤害翻倍[。，；\s]*([^，。、；\s＿]{2})圣域中伤害翻倍概率上升至(\d+)%/, (m) => {
    (e.boost ??= []).push({ chance: num(m[3]), mult: 2, cond: { field: m[2] } }, { chance: num(m[1]), mult: 2, cond: { noField: m[2] } });
  });
  // X圣域中削弱效果翻倍 (金甲铁拳): the lowerings of the other, read at the end.
  let lowerDoubleField: string | undefined;
  r.take(/[，；]?([^，。、；\s＿]{2})圣域中削弱效果翻倍/, (m) => void (lowerDoubleField = m[1]));
  // 命中则令对方每回合降低速度1级并30%概率无法行动，持续3回合 (混天绫).
  r.take(new RegExp(`(?:命中则)?令对方每回合(?:降低|削弱)(${STAT_LIST})(?:等级)?(\\d+)(?:~(\\d+))?级并(?:有)?(\\d+)%概率无法行动，持续(\\d+)回合`), (m) => {
    const turns = num(m[5]);
    e.timed.push({ who: "foe", kind: "stagesEachTurn", turns, chance: 100, stats: statsOf(m[1]), delta: -num(m[2]), ...(m[3] ? { deltaMax: -num(m[3]) } : {}) }, { who: "foe", kind: "noact", turns, chance: num(m[4]) });
  });
  // 每回合削弱对方双攻1级并35%概率令对方无法行动，持续4回合 (王威): the stop each round too.
  r.take(/(?<=每回合[^，。；]*)并(?:有)?(\d+)%概率令对方无法行动/, (m) => void e.timed.push({ who: "foe", kind: "noact", turns: turnsOf(r.d, 3), chance: num(m[1]) }));
  // (且)有35%概率令对方技能失效，持续4回合 (战皇神威).
  r.take(/[且并]?有?(\d+)%概率令对方技能失效/, (m) => void e.timed.push({ who: "foe", kind: "noact", turns: turnsOf(r.d, 3), chance: num(m[1]) }));
  // 本回合50%概率受到伤害减半 (傲视天下).
  r.take(/本回合(\d+)%概率受到(?:的)?伤害减半/, (m) => void (e.shield = { take: 0.5, reflect: 0, chance: num(m[1]) }));
  // 每回合(有30%概率)清除自己不良 / 异常状态 (炽天使之力, ★霜破苍穹).
  r.take(/(?:并且)?每回合(?:有(\d+)%概率)?清除(?:自己|自身)(?:的)?(?:不良|异常)状态/, (m) => void e.timed.push({ who: "self", kind: "cleanse", turns: turnsOf(r.d, 3), chance: m[1] ? num(m[1]) : 100 }));
  // 每回合令对方有1/3概率害怕，持续5回合 (恐惧梦魇); 对方全场每回合均有50%概率麻痹，持续4回合 (磁暴领域).
  r.take(new RegExp(`(?:每回合令对方有|对方(?:全场)?每回合均?有)(1\\/3|\\d+%)概率(${ST})，持续(\\d+)回合`), (m) =>
    void e.timed.push({ who: "foe", kind: "plague", turns: num(m[3]), chance: Math.round(frac(m[1]) * 100), status: statusOf(m[2]) }));
  // 每次攻击增加60点伤害，最多叠加5次 (满月之环).
  r.take(/每次(?:攻击|使用)增加(\d+)点伤害，最多叠加(\d+)次/, (m) => void (e.fixedGrow = { n: num(m[1]), max: num(m[1]) * num(m[2]) }));
  // 削弱对方防御数值15%，最多叠加3次 (究极龙魂, 凯撒毁灭刃): the cut taken again, to that many.
  let stackMax: number | undefined;
  r.take(/(?<=数值\d+%)，最多叠加(\d+)次/, (m) => void (stackMax = num(m[1])));
  // 体力低于1/3则伤害及回复效果翻倍 (六龙审判).
  r.take(/[，；]?(?:若)?(?:自己|自身)?体力(?:值)?(?:低于|少于)(1\/3|1\/4|一半)，?则伤害及回复效果翻倍/, (m) => {
    const cond = { selfHpBelow: m[1] === "一半" ? 0.5 : frac(m[1]) };
    (e.powerIf ??= []).push({ cond, mult: 2 });
    e.effectDoubleIf = cond;
  });
  // 20%概率额外扣除对方最大体力值的一半 (龙王的叹息): added to the blow, by that chance.
  r.take(/(\d+)%概率额外扣除对方最大体力值的?(一半|\d+\/\d+|\d+%)/, (m) => void (e.extraMaxFrac = { f: frac(m[2]), chance: num(m[1]) }));
  // 对红莲羽朱雀必定造成4倍伤害 (神圣放逐, 武龙极限破; the later bosses are not of this game).
  r.take(/[，；。]?对([^，。；、\s＿]{2,8}?)必定造成(\d+)倍(?:的)?伤害/, (m) => void (e.powerIf ??= []).push({ cond: { foeNamed: m[1] }, mult: num(m[2]) }));
  // 若对方是青龙boss，则发动双倍威力 (斩龙, 追月: the 龙族战将's skills of 龙族力量, 2011): the boss is 青龙灵兽, whom
  // 四大灵兽 fights (fourbeasts.ts).
  r.take(/若对方是青龙boss，?(?:则)?发动双倍威力/, () => void (e.powerIf ??= []).push({ cond: { foeNamed: "青龙灵兽" }, mult: 2 }));
  // 20%概率吸取已麻痹单位500点体力值 (十方雷动; normalised to 若对方已麻痹则吸取对方…).
  r.take(new RegExp(`(\\d+)%概率(?:若对方已(${ST})则吸取对方|吸取已(${ST})(?:的)?(?:单位|目标))(\\d+)点体力值?`), (m) =>
    void (e.stealHp = { n: num(m[4]), cond: { foeStatus: statusOf(m[2] ?? m[3]) }, chance: num(m[1]) }));
  // 保护己方全场属性不被削弱7回合 (赤炎之域).
  r.take(/保护己方全场(?:亚比)?(?:的)?(?:属性|自己属性能力等级不能被削弱)(?:不被削弱)?(\d+)回合/, (m) => void e.timed.push({ who: "self", kind: "guard", turns: num(m[1]) }));
  // 使用后3回合内每次受到伤害超过500则提升自身双防各1级 (修真).
  r.take(new RegExp(`使用后(\\d+)回合内，?每次受到伤害超过(\\d+)(?:点)?，?则提升(?:自身|自己)(${STAT_LIST})(?:等级)?各?(\\d+)级`), (m) =>
    void e.timed.push({ who: "self", kind: "onhurt", turns: num(m[1]), chance: 100, minLost: num(m[2]), stats: statsOf(m[3]), delta: num(m[4]), selfStage: true }));
  // 5回合内反弹所受伤害的30%，自己承受70% (★极玄乾坤).
  r.take(/(\d+)回合内反弹所受(?:的)?伤害的?(\d+)%，自己承受(\d+)%/, (m) => {
    const turns = num(m[1]), back = num(m[2]) / 100, take = num(m[3]) / 100;
    e.timed.push({ who: "self", kind: "reflect", turns, phys: back, spec: back }, { who: "self", kind: "screen", turns, phys: take, spec: take });
  });
  // 技能附带50%伤害转化来回复效果，无限回合 (炎皇觉醒).
  r.take(/技能附带(\d+)%伤害转化来?回复(?:自己)?效果/, (m) => void e.timed.push({ who: "self", kind: "drain", turns: turnsOf(r.d, 99), f: num(m[1]) / 100 }));
  // 伤害低于400提升自己任意3项属性1级，否则削弱对方任意3项属性1级 (乾坤之怒).
  r.take(/伤害低于(\d+)，?(?:则)?提升(?:自己|自身)任意(\d+)项属性(\d+)级，否则削弱对方任意(\d+)项属性(\d+)级/, (m) => {
    const n = num(m[1]);
    e.stages.push(
      { self: true, stats: [...ALL_STATS], delta: num(m[3]), chance: 100, pick: [num(m[2]), num(m[2])], cond: { dmgUnder: n } },
      { self: false, stats: [...ALL_STATS], delta: -num(m[5]), chance: 100, pick: [num(m[4]), num(m[4])], cond: { dmgOver: n - 1 } },
    );
  });
  // 每回合被攻击则削弱对方命中1级，持续4回合 (炫光铠甲): the attacker's, each blow taken.
  r.take(new RegExp(`每回合被攻击(?:则)?(?:削弱|降低)对方(${STAT_LIST})(?:等级)?(\\d+)级，持续(\\d+)回合`), (m) =>
    void e.timed.push({ who: "self", kind: "onhurt", turns: num(m[3]), chance: 100, stats: statsOf(m[1]), delta: -num(m[2]) }));
  // 命中有异常状态的目标则提升自己任意2项属性1级 (霸王箭).
  r.take(/命中有(?:异常|不良)状态的?目标(?:时)?，?则提升(?:自己|自身)任意(\d+)项属性(\d+)级/, (m) =>
    void e.stages.push({ self: true, stats: [...ALL_STATS], delta: num(m[2]), chance: 100, pick: [num(m[1]), num(m[1])], cond: { foeStatus: "any" } }));
  // 造成30点流血效果，持续3回合 (刀割).
  r.take(/造成(\d+)点流血效果，持续(\d+)回合/, (m) => void e.timed.push({ who: "foe", kind: "dot", turns: num(m[2]), n: num(m[1]) }));
  // 使用后5回合受到特攻伤害降低60%，反弹1/3普攻伤害 (超电护盾).
  r.take(/使用后(\d+)回合(?:内)?受到特攻伤害降低(\d+)%，反弹(\d+\/\d+|\d+%)普攻伤害/, (m) => {
    const turns = num(m[1]);
    e.timed.push({ who: "self", kind: "screen", turns, spec: 1 - num(m[2]) / 100 }, { who: "self", kind: "reflect", turns, phys: frac(m[3]) });
  });
  // 给对方造成120点伤害，受系别克制影响 (月光).
  r.take(/[，；]?受系别克制影响/, () => void (e.dmgByType = true));
  // 命中后下次攻击吸取对方80点体力值 (洪荒沉没): on the next blow.
  r.take(/命中后下次攻击吸取对方(\d+)点体力值?/, (m) => void e.timed.push({ who: "self", kind: "onhit", turns: 2, chance: 100, steal: num(m[1]), once: true }));
  // 提升超火系技能伤害30% (炼火之力).
  r.take(/提升(超?[^，。、；\s＿系]{1,2})系技能伤害(\d+)%/, (m) => {
    const attr = ATTRS[m[1]];
    if (attr === undefined) return false;
    e.timed.push({ who: "self", kind: "power", turns: turnsOf(r.d, 3), mult: 1 + num(m[2]) / 100, attr });
  });
  // 使用后4回合内每回合一定概率提升速度和闪避1级 (惊雷之力, 御水之力, 炼火之力): the era's 30%.
  r.take(new RegExp(`(?:使用后(\\d+)回合内，?)?(?:并)?每回合(?:有)?一定概率提升(?:自身|自己)?(${STAT_LIST})(?:等级)?各?(\\d+)级(?:，持续(\\d+)回合)?`), (m) =>
    void e.timed.push({ who: "self", kind: "stagesEachTurn", turns: num(m[1] ?? m[4]) || turnsOf(r.d, 3), chance: 30, stats: statsOf(m[2]), delta: num(m[3]) }));
  // 4回合内自身攻击将伤害值的20%转化来回复自己，效果可叠加 (光明之力).
  r.take(/(\d+)回合内(?:自身|自己)攻击将伤害值?的(\d+%)转化来?回复自己，效果可叠加/, (m) => void e.timed.push({ who: "self", kind: "drain", turns: num(m[1]), f: frac(m[2]), stack: 9 }));
  // 3回合内受到伤害35%返回给对方 (暗影王者).
  r.take(/(\d+)回合内受到(?:的)?伤害(?:的)?(\d+)%返回给对方/, (m) => void e.timed.push({ who: "self", kind: "reflect", turns: num(m[1]), phys: num(m[2]) / 100, spec: num(m[2]) / 100 }));
  // 每回合扣除自己150体力值，持续2回合 (极速爆发).
  r.take(/每回合扣除(?:自己|自身)(\d+)点?体力值?，持续(\d+)回合/, (m) => void e.timed.push({ who: "self", kind: "dot", turns: num(m[2]), n: num(m[1]) }));
  // 对防御等级小于等于-2的目标伤害翻倍 (噬星).
  r.take(new RegExp(`对(${STAT_RE})等级小于等于(-?\\d+)的?目标伤害翻倍`), (m) => {
    const stat = statsOf(m[1])[0];
    if (!stat) return false;
    (e.powerIf ??= []).push({ cond: { foeStageMax: { stat, n: num(m[2]) } }, mult: 2 });
  });
  // 一定概率打出2倍伤害 (天命审判): the era's 30%.
  r.take(/一定概率打出(\d+(?:\.\d+)?)倍(?:的)?伤害/, (m) => void (e.boost ??= []).push({ chance: 30, mult: Number(m[1]) }));
  // 回合末和下回合末额外触发1次 (混沌之躯): its own raise again at those two ends, read at the end.
  let againEnds: { turns: number; chance: number } | undefined;
  r.take(/[，；]?回合末和下回合末(?:额外)?(?:再)?触发(?:1|一)次/, () => void (againEnds = { turns: 2, chance: 100 }));
  // 若出手时未受到伤害则概率均翻倍 (女神裁决).
  r.take(/[，；]?若(?:本回合)?出手时未受到(?:伤害|攻击)，?则概率均?翻倍/, () => void (e.chanceDoubleIf = { hurt: false }));

  // ---- batch D
  // Words that a condition's head before them puts under it (则 …, X圣域中 …, 若…，…): the clause reader's.
  const headed = (m: RegExpMatchArray) => /(?:则|圣域中，?|若[^，。；]*，|状态时，?)$/.test(r.rest.slice(0, m.index));
  // …or later in that clause (出手时未受伤害则保护属性并锁定对方属性4回合).
  const inClause = (m: RegExpMatchArray) => headed(m) || /(?<!命中)则[^，。；＿]*$/.test(r.rest.slice(0, m.index));
  // X圣域中秒杀已被混乱的目标 (幻灵绝杀): sure, on such a foe in the field.
  r.take(new RegExp(`[，；]?([^，。、；\\s＿]{2})圣域中秒杀已被?(${ST})的?目标`), (m) => void (e.ohkoIf = { chance: 100, cond: { all: [{ field: m[1] }, { foeStatus: statusOf(m[2]) }] } }));
  // X圣域中命中已被烧伤目标回复自己200点体力值 / 清空对方PP (炽天九重焰, 焚心烈焰).
  r.take(new RegExp(`[，；]?([^，。、；\\s＿]{2})圣域中命中已被?(${ST})的?目标，?(?:则)?(?:回复(?:自己|自身)(\\d+)点体力值?|(清空对方(?:所有)?PP(?:值)?))`), (m) => {
    const cond: Cond = { all: [{ field: m[1] }, { foeStatus: statusOf(m[2]) }] };
    if (m[3]) e.healFlatIf = { n: num(m[3]), cond };
    else e.ppFoe = { n: "all", chance: 100, cond };
  });
  // X圣域中(，若)击败对方(，则)提升自己攻击数值15% (皇冠之墓, 剑刃归宗): for the battle.
  r.take(new RegExp(`[。，；]?([^，。、；\\s＿]{2})圣域中，?(?:若)?击败对方，?(?:则)?提升(?:自己|自身)(${STAT_LIST})数值(\\d+)%`), (m) =>
    void e.timed.push({ who: "self", kind: "statmult", turns: 99, stats: statsOf(m[2]), mult: 1 + num(m[3]) / 100, placeIf: { all: [{ field: m[1] }, { killed: true }] } }));
  // 天武圣域中，每次受到攻击有40%清除对方所提升的属性等级，持续2回合 (神盾阻灭): the attacker's.
  r.take(/[，；]?([^，。、；\s＿]{2})圣域中，?每次受到攻击有?(\d+)%(?:概率)?清除对方所?提升的(?:属性)?(?:能力)?等级，持续(\d+)回合/, (m) =>
    void e.timed.push({ who: "self", kind: "onhurt", turns: num(m[3]), chance: num(m[2]), clearFoe: true, placeIf: { field: m[1] } }));
  // 幻灵圣域中提升特攻概率上升为100% (神圣凝视), 月华圣域中害怕概率上升至60%，回复概率上升至15% (合金巨炮):
  // the chances in the field (put on what they name at the end).
  let raiseInField: { field: string; stats: StatKey[]; chance: number } | undefined;
  let statusInField: { field: string; name: StatusName; chance: number } | undefined;
  r.take(new RegExp(`[，；]?([^，。、；\\s＿]{2})圣域中提升(${STAT_LIST})(?:的)?概率上升(?:为|至)(\\d+)%`), (m) => void (raiseInField = { field: m[1], stats: statsOf(m[2]), chance: num(m[3]) }));
  r.take(new RegExp(`[。，；\\s]*([^，。、；\\s＿]{2})圣域中(${ST})概率上升至(\\d+)%(?:，回复概率上升至(\\d+)%)?`), (m) => {
    statusInField = { field: m[1], name: statusOf(m[2]), chance: num(m[3]) };
    if (m[4]) e.healChanceIf = { cond: { field: m[1] }, chance: num(m[4]) };
  });
  // 幻灵圣域中属性下降效果为2级 (幻灵碎炎击): the lowering doubled there.
  r.take(/[，；\s]*([^，。、；\s＿]{2})圣域中属性下降效果为\d+级/, (m) => void (lowerDoubleField = m[1]));
  // 使用后4回合内伤害技能威力上升40 (幻灵捷雷破): points; 使用后4回合自身技能属性改变效果翻倍 (in 幻灵圣域).
  r.take(/使用后(\d+)回合内伤害技能威力上升(\d+)(?![\d%])/, (m) => void e.timed.push({ who: "self", kind: "power", turns: num(m[1]), add: num(m[2]) }));
  r.take(/使用后(\d+)回合(?:内)?(?:自身|自己)技能(?:的)?属性(?:改变|提升)效果翻倍/, (m) => (headed(m) ? false : void e.timed.push({ who: "self", kind: "upsTwice", turns: num(m[1]) })));
  // 每回合有50%概率自己属性能力等级不能被削弱 (圣炎觉醒, 幻尊结界): each round by chance (before the guard reader).
  r.take(/每回合有?(\d+)%概率自己属性能力等级不能被削弱/, (m) =>
    void e.timed.push({ who: "self", kind: "stateEachTurn", turns: turnsOf(r.d, 3), chance: num(m[1]), then: { stages: [], statuses: [], timed: [{ who: "self", kind: "guard", turns: 2 }] } }));
  // (每回合)20%概率免疫伤害，持续3回合 (幻尊结界).
  r.take(/[，；]?(\d+)%概率免疫伤害，持续(\d+)回合/, (m) => void e.timed.push({ who: "self", kind: "dodge", turns: num(m[2]), phys: num(m[1]), spec: num(m[1]) }));
  // 每回合自己属性能力等级不能被削弱并60%概率不会陷入异常状态 (交织雷火).
  r.take(/每回合自己属性能力等级不能被削弱并(\d+)%概率不会陷入异常状态/, (m) => {
    const turns = turnsOf(r.d, 3);
    e.timed.push({ who: "self", kind: "guard", turns }, { who: "self", kind: "stateEachTurn", turns, chance: num(m[1]), then: { stages: [], statuses: [], timed: [{ who: "self", kind: "nostatus", turns: 2 }] } });
  });
  // 50%概率自己属性能力等级不能被削弱3回合并令对方烧伤 (神谕烈阳): each by that chance.
  r.take(new RegExp(`(\\d+)%概率自己属性能力等级不能被削弱(\\d+)回合并令对方(${ST})`), (m) => {
    e.timed.push({ who: "self", kind: "guard", turns: num(m[2]), placeChance: num(m[1]) });
    e.statuses.push({ name: statusOf(m[3]), chance: num(m[1]) });
  });
  // 每回合持续倒置自己负面属性并回复200点体力，持续4回合 (★不朽).
  r.take(/每回合(?:持续)?倒置(?:自己|自身)(?:的)?负面属性并回复(\d+)点体力值?，持续(\d+)回合/, (m) => {
    const turns = num(m[2]);
    e.timed.push({ who: "self", kind: "stateEachTurn", turns, chance: 100, then: { stages: [], statuses: [], timed: [], invert: { self: "down" } } }, { who: "self", kind: "regen", turns, n: num(m[1]) });
  });
  // 每回合末50%概率再清空1次，持续3回合 (★净世): the other's raised levels again.
  r.take(/每回合末(\d+)%概率再清空(?:1|一)次，持续(\d+)回合/, (m) =>
    void e.timed.push({ who: "self", kind: "stateEachTurn", turns: num(m[2]), chance: num(m[1]), then: { stages: [], statuses: [], timed: [], clearFoeUps: { chance: 100 } } }));
  // 3回合内，免疫250点以下的伤害；若受到伤害，则提升防御或特防1级 (铠甲之力).
  r.take(new RegExp(`(\\d+)回合内，?免疫(\\d+)点以下的?伤害；若受到伤害，?则提升(${STAT_RE})或(${STAT_RE})(\\d+)级`), (m) => {
    const turns = num(m[1]);
    e.timed.push({ who: "self", kind: "under", turns, n: num(m[2]) }, { who: "self", kind: "onhurt", turns, chance: 100, stats: [...STAT_WORDS[m[3]], ...STAT_WORDS[m[4]]], pick: 1, delta: num(m[5]), selfStage: true });
  });
  // 期间增加的体力会被扣除 (★禅定咒): while the other is stopped.
  r.take(/[，；]?期间增加的体力会被扣除/, () => {
    const t = r.d.match(/停止行动(\d+)(?:~(\d+))?回合/);
    e.timed.push({ who: "foe", kind: "healHurt", turns: t ? num(t[2] ?? t[1]) : 3 });
  });
  // 回合末一定概率重复触发效果 (★旭日初升): its raise again at this round's end, the era's 30%.
  r.take(/[，；]?回合末一定概率重复触发效果/, () => void (againEnds = { turns: 1, chance: 30 }));
  // 使用后3回合每回合攻击必定命中并提升特攻和速度1级 (★王之凝视).
  r.take(new RegExp(`使用后(\\d+)回合(?:内)?每回合攻击必定命中并提升(?:自己|自身)?(${STAT_LIST})(?:等级)?各?(\\d+)级`), (m) => {
    const turns = num(m[1]);
    e.timed.push({ who: "self", kind: "sure", turns }, { who: "self", kind: "stagesEachTurn", turns, chance: 100, stats: statsOf(m[2]), delta: num(m[3]) });
  });
  // 重置双方所有的能力等级 (无尽黑洞).
  r.take(/重置双方所有的?能力等级(?:，(\d+)%概率令对方当回合攻击难以命中)?/, (m) => {
    e.resetFoe = true;
    e.resetSelf = true;
    // As 无尽黑洞 of the era's words (重置双方提升的能力等级，…): a dodge this round by the chance.
    if (m[1]) e.timed.push({ who: "self", kind: "dodge", turns: 1, phys: num(m[1]), spec: num(m[1]) });
  });
  // 不会陷入异常状态并降低对方伤害150点，持续4回合 (龙魂震慑): so much off the blows of each round.
  r.take(/(?:并)?降低对方(?:的)?伤害(\d+)点/, (m) => void e.timed.push({ who: "self", kind: "absorb", turns: turnsOf(r.d, 3), n: num(m[1]) }));
  // 本回合化解所有攻击，回合末提升攻击、速度和暴击2级 (星界护佑).
  r.take(new RegExp(`本回合化解所有攻击，?回合末提升(?:自己|自身)?(${STAT_LIST})(?:等级)?各?(\\d+)级`), (m) => {
    e.protect = true;
    e.stages.push({ self: true, stats: statsOf(m[1]), delta: num(m[2]), chance: 100, atEnd: true });
  });
  // 每次命中提升自身攻击外任意1~2项属性1级 (童心裁决).
  r.take(new RegExp(`每次命中提升(?:自身|自己)(${STAT_RE})外任意(\\d+)~(\\d+)项属性(\\d+)级`), (m) => {
    const not = new Set(statsOf(m[1]));
    e.stages.push({ self: true, stats: ALL_STATS.filter((k) => !not.has(k)), delta: num(m[4]), chance: 100, pick: [num(m[2]), num(m[3])] });
    e.perHit = true;
  });
  // 锁定对方属性2回合 (龙焰火花).
  r.take(/锁定对方(?:的)?(?:属性|能力)(?:能力)?(?:等级)?(\d+)回合/, (m) => (inClause(m) ? false : void e.timed.push({ who: "foe", kind: "lockStages", turns: num(m[1]) })));
  // 连续攻击对方5回合，每回合削弱对方防御1级 (机械转换): five turns of the same blow, not growing.
  r.take(new RegExp(`连续攻击对方(\\d+)回合，每回合(?:削弱|降低)对方(${STAT_LIST})(?:等级)?(\\d+)级`), (m) => {
    e.rollout = { turns: num(m[1]), add: 0 };
    e.stages.push({ self: false, stats: statsOf(m[2]), delta: -num(m[3]), chance: 100 });
  });
  // (天眼圣域中)使用后3回合造成伤害值的30%转化回复自己 (三清神诀): a lasting drain.
  r.take(/使用后(\d+)回合(?:内)?(?:造成|将)?伤害值?的(\d+%)转化来?回复自己/, (m) => (headed(m) ? false : void e.timed.push({ who: "self", kind: "drain", turns: num(m[1]), f: frac(m[2]) })));
  // 2回合对方体力无法提升 (噬灵破).
  r.take(/[，；]?(\d+)回合(?:内)?对方体力(?:值)?无法(?:提升|回复)/, (m) => void e.timed.push({ who: "foe", kind: "noHeal", turns: num(m[1]) }));
  // 对方受到烧伤伤害的2倍用于回复自身体力值 (圣阳耀天), 烧伤的伤害用于回复自身 (灼烧生灵).
  r.take(new RegExp(`[，；]?(?:对方受到)?(${ST})的?伤害(?:的(\\d+)倍)?用于回复(?:自身|自己)(?:体力值?)?`), (m) => void e.timed.push({ who: "self", kind: "statusHeal", turns: 99, f: m[2] ? num(m[2]) : 1 }));
  // 每回合回复自身已损失体力值的1/3 (万物甦醒).
  r.take(/每回合回复(?:自身|自己)已损失体力值的?(\d+\/\d+|\d+%)/, (m) => void e.timed.push({ who: "self", kind: "regen", turns: turnsOf(r.d, 99), lost: true, f: frac(m[1]) }));
  // 若对方已被束缚则必定命中 (灵魂置换).
  r.take(new RegExp(`[，；]?若对方已被?(${ST})，?则必定命中`), (m) => void (e.sureIf = { foeStatus: statusOf(m[1]) }));
  // 吸取对方全PP7点 (星灵审判, under 若使用时未受伤害).
  r.take(/吸取对方全(?:技能)?PP(?:值)?(\d+)点/, (m) => (headed(m) ? false : void (e.ppRange = { a: num(m[1]), b: num(m[1]), steal: true, chance: 100 })));
  // 70%概率无视对方特防等级 (超能火箭炮).
  r.take(/(\d+)%概率无视对方(?:的)?(?:特防|防御)(?:等级)/, (m) => void (e.ignoreUps = num(m[1])));
  // 使用后伤害的1/3返还给对方，受到伤害超过500则令对方害怕或混乱，持续5回合 (乱世枭雄).
  r.take(new RegExp(`使用后(?:受到的?)?伤害的?(\\d+\\/\\d+|\\d+%)返还给对方，?受到伤害超过(\\d+)，?则令对方(${ST})或(${ST})，持续(\\d+)回合`), (m) => {
    const turns = num(m[5]);
    const pick = [statusOf(m[3]), statusOf(m[4])];
    e.timed.push({ who: "self", kind: "reflect", turns, phys: frac(m[1]), spec: frac(m[1]) }, { who: "self", kind: "onhurt", turns, chance: 100, minLost: num(m[2]), status: pick[0], statusPick: pick });
  });
  // 使用后5回合内受到攻击返还1/4伤害给对方，自身承受3/4 (正负电能盾).
  r.take(/使用后(\d+)回合内受到攻击返还(\d+\/\d+|\d+%)伤害给对方，?(?:自身|自己)承受(\d+\/\d+|\d+%)/, (m) => {
    const turns = num(m[1]);
    e.timed.push({ who: "self", kind: "reflect", turns, phys: frac(m[2]), spec: frac(m[2]) }, { who: "self", kind: "screen", turns, phys: frac(m[3]), spec: frac(m[3]) });
  });
  // 扣除自身最大体力值25% / 扣除自身1/4的最大体力值 (逆转命运, 命运诅咒); 并概率复制被清除的属性.
  r.take(/(?<=^|[，；])扣除(?:自身|自己)(?:最大体力值(\d+%)|(\d+\/\d+|\d+%)的最大体力值)/, (m) => void (e.selfCost = { f: frac(m[1] ?? m[2]) }));
  r.take(/(?:并)?(?:一定)?概率复制被清除的?属性/, () => void (e.copyFoeUps = { chance: 30 }));
  // 当对方防御等级小于等于-3则保护自身属性2回合 (冷月春秋).
  r.take(new RegExp(`[，；]?当对方(${STAT_RE})等级小于等于(-?\\d+)(?:时)?，?则自己属性能力等级不能被削弱(\\d+)回合`), (m) => {
    const stat = statsOf(m[1])[0];
    if (!stat) return false;
    e.timed.push({ who: "self", kind: "guard", turns: num(m[3]), placeIf: { foeStageMax: { stat, n: num(m[2]) } } });
  });
  // 伤害数字含7则回复满状态 (七星流云).
  r.take(/伤害数字含(\d)，?则回复满状态/, (m) => void (e.healAfter = { f: 1, chance: 100, cond: { hasDigit: num(m[1]) } }));
  // 本回合被对方击败则满状态复活并令对方害怕 (不朽之念).
  r.take(new RegExp(`(?:若)?本回合被对方(?:击败|打败)，?则满状态复活并令对方(${ST})`), (m) => {
    e.endure = "revive";
    e.reviveStatus = statusOf(m[1]);
  });
  // 使用后3回合内不会被击败 (灭杀意志): at least 1 体力 left for those rounds.
  r.take(/使用后(\d+)回合(?:内)?不会被击败/, (m) => void e.timed.push({ who: "self", kind: "hold", turns: num(m[1]) }));
  // 5回合内保护我方全场亚比属性等级并提升伤害抗性35% (神峰壁垒).
  r.take(/(\d+)回合内保护我方全场(?:亚比)?(?:的)?属性(?:等级)?并提升伤害(?:抵抗能力|抗性)(\d+)%/, (m) => {
    const turns = num(m[1]), f = 1 - num(m[2]) / 100;
    e.timed.push({ who: "self", kind: "guard", turns }, { who: "self", kind: "screen", turns, phys: f, spec: f });
  });

  // ---- batch E: marks with layers of the later skills' families (古魂, 青龙, 玄武, 苍穹, 朱雀, 火凤 …).
  const MK = "([^，。；、\\s＿：:层个]{0,6}?(?:之印|古魂印记|印记|标记|古魂|之灵|印|仁王盾))";
  const MKN = MK.replace("(", "(?:");
  const ofFoe = (w: string | undefined) => /目标|对方/.test(w ?? "");
  // 消耗目标所有古魂印记，每层印记提升自己攻击数值200点 (星辰碎, 苍穹破).
  r.take(new RegExp(`消耗(目标|对方(?:身上)?|自身|自己)?的?所有的?${MK}，?每层(?:印记|${MKN})?提升(?:自己|自身)(${STAT_LIST})数值(\\d+)点?`), (m) =>
    void (e.perLayer ??= []).push({ name: m[2], ...(ofFoe(m[1]) ? { from: "foe" as const } : {}), stats: statsOf(m[3]), n: num(m[4]) }));
  // 消耗自身所有青龙之印，每层提升自身命中、闪避和攻击外任意3项属性各1级 (偃月暴雷).
  r.take(new RegExp(`消耗(?:自身|自己)所有${MK}，?每层(?:${MKN})?提升(?:自身|自己)(${STAT_LIST})外任意(\\d+)项属性各?(\\d+)级`), (m) => {
    const not = new Set(statsOf(m[2]));
    (e.perLayer ??= []).push({ name: m[1], ups: { stats: ALL_STATS.filter((k) => !not.has(k)), delta: num(m[4]), pick: num(m[3]) } });
  });
  // 消耗自身所有玄武之印，每层玄武之印提升自身攻击、双防和暴击中任意属性共3级 (坚如磐石).
  r.take(new RegExp(`消耗(?:自身|自己)所有${MK}，?每层(?:${MKN})?提升(?:自身|自己)(${STAT_LIST})中任意属性共(\\d+)级`), (m) =>
    void (e.perLayer ??= []).push({ name: m[1], ups: { stats: statsOf(m[2]), delta: 1, spread: num(m[3]) } }));
  // 消耗对方身上所有苍穹印，每层印记削弱对方任意属性2级 (破穹之光).
  r.take(new RegExp(`消耗对方(?:身上)?的?所有${MK}，?每层(?:印记|${MKN})?(?:削弱|降低)对方任意属性(\\d+)级`), (m) =>
    void (e.perLayer ??= []).push({ name: m[1], from: "foe", ups: { stats: [...ALL_STATS], delta: -num(m[2]), pick: 1, foe: true } }));
  // 消耗对方身上每层青龙之印提升该技能威力100%，每层印记削弱对方防御外任意属性共2级；若消耗3层或以上则令对方麻痹 (雷龙缚印).
  r.take(new RegExp(`消耗对方(?:身上)?每层${MK}提升该技能威力(\\d+)%，?每层(?:印记)?(?:削弱|降低)对方(${STAT_RE})外任意属性共(\\d+)级(?:；若消耗(\\d+)层或以上，?则令对方(${ST}))?`), (m) => {
    const not = new Set(statsOf(m[3]));
    (e.perLayer ??= []).push({ name: m[1], from: "foe", powerPct: num(m[2]), ups: { stats: ALL_STATS.filter((k) => !not.has(k)), delta: -1, spread: num(m[4]), foe: true }, ...(m[5] ? { statusAt: { n: num(m[5]), name: statusOf(m[6]) } } : {}) });
  });
  // 消耗所有武者标记，每个武者标记提升技能威力10% (双龙武极).
  r.take(new RegExp(`消耗(?:自身|自己)?所有${MK}，?每(?:个|层)(?:${MKN})?提升技能威力(\\d+)%`), (m) => void (e.perLayer ??= []).push({ name: m[1], powerPct: num(m[2]) }));
  // 消耗对方所有的浮云印记，每层浮云印记提升技能威力30点 (云鹤天寻).
  r.take(new RegExp(`消耗对方(?:身上)?的?所有的?${MK}，?每层(?:${MKN})?提升技能威力(\\d+)点?`), (m) => void (e.stackPower = { name: m[1], per: num(m[2]), consume: true, from: "foe" }));
  // (并)消耗所有魔龙之印，每层印记额外多攻击1次 (魔·碎神, 真·武阳升龙).
  r.take(new RegExp(`(?:并)?消耗(?:自身|自己)?所有${MK}，?每(?:消耗1)?层(?:印记|${MKN})?(?:则)?(?:额外)?多攻击(\\d+)次`), (m) => void (e.perLayer ??= []).push({ name: m[1], hits: num(m[2]) }));
  // 消耗自身所有朱雀之印，命中则概率秒杀对方，消耗朱雀之印越多概率越高 (燃烧殆尽): RECONSTRUCTED 10% a layer.
  r.take(new RegExp(`消耗(?:自身|自己)所有${MK}，?(?:命中则)?(?:一定)?概率秒杀对方，?消耗${MKN}越多概率越高`), (m) => void (e.perLayer ??= []).push({ name: m[1], ohko: 10 }));
  // 并消耗自身所有仁王盾，每层仁王盾回复自身10%最大体力值和全技能1点PP (龙之辉).
  r.take(new RegExp(`(?:并)?消耗(?:自身|自己)所有${MK}，?每层(?:${MKN})?回复(?:自身|自己)(\\d+)%(?:的)?最大体力值和全技能(\\d+)点PP`), (m) =>
    void (e.perLayer ??= []).push({ name: m[1], healF: num(m[2]) / 100, pp: num(m[3]) }));
  // 并消耗自身所有幽兰印记，每消耗1层印记保护属性1回合 (十年梦回).
  r.take(new RegExp(`(?:并)?消耗(?:自身|自己)所有${MK}，?每消耗1层(?:印记|${MKN})?(?:保护(?:自身)?属性|自己属性能力等级不能被削弱)(\\d+)回合`), (m) => void (e.perLayer ??= []).push({ name: m[1], guard: num(m[2]) }));
  // 消耗自身所有冥想之印削弱与印数量相等的对方双攻和速度任意属性等级 (神圣裁决).
  r.take(new RegExp(`消耗(?:自身|自己)所有${MK}，?(?:削弱|降低)与印数量相等的对方(${STAT_LIST})任意属性等级`), (m) =>
    void (e.perLayer ??= []).push({ name: m[1], ups: { stats: statsOf(m[2]), delta: -1, spread: 1, foe: true } }));
  // 命中则消耗自身所有白皇之印，随机扣除对方消耗白皇之印数的任意属性，回复扣除的属性数X200点体力值 (天命轮回).
  r.take(new RegExp(`(?:命中则)?消耗(?:自身|自己)所有${MK}，?随机扣除对方消耗${MKN}数的任意属性，?回复扣除的属性数[X×*](\\d+)点体力值?`), (m) =>
    void (e.perLayer ??= []).push({ name: m[1], ups: { stats: [...ALL_STATS], delta: -1, pick: 1, distinct: true, foe: true }, healN: num(m[2]) }));
  // 每层古魂印记额外回复自身最大体力值10% (武神沧月): the other's layers, kept.
  r.take(new RegExp(`[，；]?每层${MK}(?:额外)?回复(?:自身|自己)最大体力值的?(\\d+%)`), (m) => void (e.perLayer ??= []).push({ name: m[1], from: "foe", keep: true, healF: frac(m[2]) }));
  // 每层古魂印记提高6%概率 (苍炎): the status's chance, read at the end.
  let statusPerMark: { name: string; add: number } | undefined;
  r.take(new RegExp(`[，；]?每层${MK}提高(\\d+)%概率`), (m) => void (statusPerMark = { name: m[1], add: num(m[2]) }));
  // 自身每拥有1层幽兰印记则提升5%的转化率 (暗夜梅兰).
  r.take(new RegExp(`[，；]?(?:自身|自己)每拥有1层${MK}，?则?提升(\\d+)%的?转化率`), (m) => void (e.drainPerMark = { name: m[1], add: num(m[2]) / 100 }));
  // 概率令对方诅咒并将诅咒造成的伤害值用于回复自己，自身魔龙之印越多概率越高 (魔·诅咒): 30%, 10% more a layer.
  r.take(new RegExp(`(?:一定)?概率令对方诅咒并将诅咒造成的伤害值用于回复自己，?(?:自身|自己)${MK}越多概率越高`), (m) => void (e.curse = { chance: 30, healOther: true, perMark: { name: m[1], add: 10 } }));
  // 自身不死则每回合令对方附带1-2层古魂印记，同一目标最多叠加6层 (超上古之心).
  r.take(new RegExp(`(?:自身不死，?则)?每回合令对方(?:附带|获得|附加)(\\d+)(?:~(\\d+))?层${MK}(?:，同一目标最多叠加(\\d+)层)?`), (m) =>
    void e.timed.push({ who: "foe", kind: "stackEachTurn", turns: 99, mark: m[3], a: num(m[1]), b: m[2] ? num(m[2]) : num(m[1]), ...(m[4] ? { max: num(m[4]) } : {}) }));
  // 使对方全场亚比不能回复体力值和提升自身属性等级，每回合附加1-2层苍穹印，持续3回合 (天锁连诀).
  r.take(new RegExp(`使对方(?:全场)?(?:亚比)?不能回复体力值和提升自身属性等级，?每回合附加(\\d+)~(\\d+)层${MK}，持续(\\d+)回合`), (m) => {
    const turns = num(m[4]);
    e.timed.push({ who: "foe", kind: "noHeal", turns }, { who: "foe", kind: "noRise", turns }, { who: "foe", kind: "stackEachTurn", turns, mark: m[3], a: num(m[1]), b: num(m[2]) });
  });
  // 击败带印亚比时回复自身所有体力值 (万凤齐鸣): the mark this skill gives.
  r.take(new RegExp(`[，；]?击败带(?:印|${MKN})的?亚比时，?回复(?:自身|自己)所有体力值`), () => {
    const mk = r.d.match(new RegExp(`令对方获得1层${MK}`));
    if (!mk) return false;
    e.onKill = { heal: 1, ifMark: mk[1] };
  });
  // 若对方身上有魂斗之印则回复自身70%已损失体力值 (圣卡沧澜, 光佐星芒).
  r.take(new RegExp(`若对方(?:身上)?(?:有|拥有|带有)${MK}，?则回复(?:自身|自己)(\\d+)%(?:的)?已损失体力值`), (m) => void (e.healLostIf = { f: num(m[2]) / 100, chance: 100, cond: { foeMark: m[1] } }));
  // 30%概率清空对方提升的属性能力等级，若对方带有业火标记则必定清空 (吞日).
  r.take(new RegExp(`(\\d+)%概率(?:清空|清除)对方提升的(?:属性)?(?:能力)?等级，若对方(?:身上)?(?:带有|有)${MK}，?则必定清空`), (m) => void (e.clearFoeUps = { chance: num(m[1]), sureIf: { foeMark: m[2] } }));
  // 使对方特防数值降低30% (界灵业火: with its 业火标记), for the battle.
  r.take(new RegExp(`[，；]?使对方(${STAT_LIST})数值降低(\\d+)%`), (m) => void e.timed.push({ who: "foe", kind: "statmult", turns: 99, stats: statsOf(m[1]), mult: 1 - num(m[2]) / 100 }));
  // 使用后给对方1个致伤标记，4回合内每次攻击此目标额外造成200点伤害 (致命标记).
  r.take(new RegExp(`使用后给对方1个${MK}，?(\\d+)回合内每次攻击此目标额外造成(\\d+)点伤害`), (m) => {
    (e.stacks ??= []).push({ who: "foe", name: m[1], n: 1 });
    e.timed.push({ who: "self", kind: "extra", turns: num(m[2]), n: num(m[3]), ifFoeMark: m[1] });
  });
  // 超火系技能对标记目标威力提升30%-60% (精灵王之怒): on the one with the mark this skill gives.
  r.take(/[，；]?(超?[^，。、；\s＿系]{1,2})系技能对标记目标威力提升(\d+)%[-~](\d+)%/, (m) => {
    const attr = ATTRS[m[1]];
    const mk = r.d.match(new RegExp(`令对方获得1层${MK}`));
    if (attr === undefined || !mk) return false;
    e.timed.push({ who: "self", kind: "power", turns: 99, attr, mult: 1 + (num(m[2]) + num(m[3])) / 200, ifFoeMark: mk[1] });
  });
  // 攻击带有誓月标记的亚比有20%概率提升自身特攻1级 (誓约之月).
  r.take(new RegExp(`[，；]?攻击带有${MK}的?亚比有(\\d+)%概率提升(?:自身|自己)(${STAT_LIST})(\\d+)级`), (m) =>
    void e.timed.push({ who: "self", kind: "onhit", turns: 99, chance: num(m[2]), ifFoeMark: m[1], stats: statsOf(m[3]), delta: num(m[4]), selfStage: true }));
  // 对具有暮年标记的目标概率吸取对方特攻和速度1级 (暮年壮志): the era's 30%.
  r.take(new RegExp(`[，；]?对具有${MK}的目标(?:一定)?概率吸取对方(${STAT_LIST})(\\d+)级`), (m) => void (e.stealStages = { stats: statsOf(m[2]), delta: num(m[3]), chance: 30, cond: { foeMark: m[1] } }));
  // 3回合内受到攻击则令对方附加冰凤之印并提升自身速度1级 (寒霜之舞).
  r.take(new RegExp(`(\\d+)回合内受到攻击则令对方(?:附加|获得)(?:1层)?${MK}并提升(?:自身|自己)(${STAT_LIST})(\\d+)级`), (m) =>
    void e.timed.push({ who: "self", kind: "onhurt", turns: num(m[1]), chance: 100, then: { stages: [{ self: true, stats: statsOf(m[3]), delta: num(m[4]), chance: 100 }], statuses: [], timed: [], stacks: [{ who: "foe", name: m[2], n: 1 }] } }));
  // (命中后)3回合内每回合提升伤害抗性10% (龙卷旋锋, 王者躯体): more each round.
  r.take(/(?:命中后)?(\d+)回合内?每回合提升伤害抵抗能力(\d+)%(?:并回复(?:自身|自己)(\d+)%最大体力值)?/, (m) => {
    const turns = num(m[1]), g = num(m[2]) / 100;
    e.timed.push({ who: "self", kind: "screen", turns, phys: 1 - g, spec: 1 - g, grow: g });
    if (m[3]) e.timed.push({ who: "self", kind: "regen", turns, f: num(m[3]) / 100 });
  });
  r.take(new RegExp(`[且并]每次受到攻击储存(\\d+)个${MK}`), (m) => void e.timed.push({ who: "self", kind: "onhurt", turns: turnsOf(r.d, 3), chance: 100, selfStack: m[2], n: num(m[1]) }));
  // 命中则冰冻对方或为自身叠加1层翡翠之印 (冰封雪原): one or the other.
  r.take(new RegExp(`命中则(${ST})对方或为(?:自身|自己)叠加(\\d+)层${MK}`), (m) => {
    e.statuses.push({ name: statusOf(m[1]), chance: 50 });
    (e.stacks ??= []).push({ who: "self", name: m[3], n: num(m[2]), chance: 50 });
  });

  // ---- batch F
  // 本回合提升自己伤害抵抗能力30% (幻之幕帘): this round.
  r.take(/本回合提升(?:自己|自身)(?:的)?伤害(?:抵抗能力|抗性)(\d+)%/, (m) => void e.timed.push({ who: "self", kind: "screen", turns: 1, phys: 1 - num(m[1]) / 100, spec: 1 - num(m[1]) / 100 }));
  // 回合结束时30%概率额外提升全属性1级并令自己混乱 (君临天下): at this round's end, one roll for both.
  r.take(new RegExp(`回合(?:结束时|末)有?(\\d+)%概率(?:额外)?提升(?:自己|自身)?(${STAT_LIST})(?:等级)?(\\d+)级并令(?:自己|自身)(${ST})`), (m) =>
    void e.timed.push({ who: "self", kind: "stateEachTurn", turns: 1, chance: num(m[1]), then: { stages: [{ self: true, stats: statsOf(m[2]), delta: num(m[3]), chance: 100 }], statuses: [{ name: statusOf(m[4]), chance: 100, self: true }], timed: [] } }));
  // 命中后2回合内自身属性不能降低或对方属性不能提升 (破碎空灵球): one of the two, half and half.
  r.take(/(?:命中后)?(\d+)回合内(?:自身|自己)属性(?:等级)?不能(?:被)?降低或对方属性(?:等级)?不能提升/, (m) => {
    const turns = num(m[1]);
    e.timed.push({ who: "self", kind: "guard", turns, alt: { who: "foe", kind: "noRise", turns } });
  });
  // 幻灵圣域中有一定概率提升效果翻倍 (幻灵结界): 30% (RECONSTRUCTED) in the field.
  r.take(/[，；\s]*([^，。、；\s＿]{2})圣域中(?:有)?一定概率提升效果翻倍/, (m) => {
    e.stageDouble = 30;
    e.stageDoubleIf = { field: m[1] };
  });
  // 命中则一定概率额外附加500点伤害 (韬光灭灵): the era's 30%, grown by what the words say.
  r.take(/(?:命中则)?一定概率(?:额外)?附加(\d+)点(?:固定)?伤害/, (m) => {
    e.fixed = num(m[1]);
    e.fixedChance = 30;
  });
  // 命中则一定概率令对方停止行动若干回合 (时之震慑): 30%, 1–3 rounds (RECONSTRUCTED).
  r.take(/(?:命中则)?一定概率令对方停止行动若干回合/, () => void e.statuses.push({ name: "害怕", chance: 30, turns: [1, 3] }));
  // 命中则额外偷取对方一定体力值回复自己 (空之转换): 1/8 of its most 体力; 额外扣除对方固定体力回复自己
  // (天堂怒涛): 100 points (both RECONSTRUCTED), grown by what the words say.
  r.take(/(?:命中则)?(?:额外)?偷取对方一定体力值?回复自己/, () => void (e.stealHp = { n: 0, f: 1 / 8 }));
  r.take(/(?:额外)?扣除对方固定体力(?:值)?回复自己/, () => void (e.stealHp = { n: 100 }));
  // 每次受到攻击提升任意2项属性1级并有40%概率保护属性不被削弱，持续4回合 (修罗王极阵).
  r.take(new RegExp(`每次受到攻击提升(?:自己|自身)?任意(\\d+)项属性(\\d+)级并(?:有)?(\\d+)%概率(?:保护属性不被削弱|自己属性能力等级不能被削弱)，持续(\\d+)回合`), (m) => {
    const turns = num(m[4]);
    e.timed.push(
      { who: "self", kind: "onhurt", turns, chance: 100, stats: [...ALL_STATS], pick: num(m[1]), delta: num(m[2]), selfStage: true },
      { who: "self", kind: "onhurt", turns, chance: num(m[3]), then: { stages: [], statuses: [], timed: [{ who: "self", kind: "guard", turns: 2 }] } },
    );
  });
  // 每次受到攻击降低对方任意2项属性1级并有40%概率令对方混乱或睡眠，持续4回合 (帝之怒).
  r.take(new RegExp(`每次受到攻击(?:降低|削弱)对方任意(\\d+)项属性(\\d+)级并(?:有)?(\\d+)%概率令对方(${ST})或(${ST})，持续(\\d+)回合`), (m) => {
    const turns = num(m[6]);
    const pick = [statusOf(m[4]), statusOf(m[5])];
    e.timed.push(
      { who: "self", kind: "onhurt", turns, chance: 100, stats: [...ALL_STATS], pick: num(m[1]), delta: -num(m[2]) },
      { who: "self", kind: "onhurt", turns, chance: num(m[3]), status: pick[0], statusPick: pick },
    );
  });
  // 成功斩杀则提升攻击数值300点 (修罗龙魂灭).
  r.take(new RegExp(`[，；]?成功斩杀，?(?:则)?提升(?:自己|自身)?(${STAT_LIST})数值(\\d+)点`), (m) => {
    e.statPts = [{ who: "self", stats: statsOf(m[1]), n: num(m[2]) }];
    e.statPtsIf = { killed: true };
  });
  // 必定清除对方提升的属性等级且本回合 / 2回合无法提升 (创圣逆转).
  r.take(/(?:必定)?(?:清除|清空)对方提升的(?:属性|能力)(?:能力)?等级且(本回合|(\d+)回合)(?:内)?无法提升/, (m) => {
    e.clearFoeUps = { chance: 100 };
    e.timed.push({ who: "foe", kind: "noRise", turns: m[2] ? num(m[2]) + 1 : 1 });
  });
  // 若未触发秒杀效果则提升攻击1级 (龙圣之星): the other still standing.
  r.take(new RegExp(`[，；]?若未触发秒杀(?:效果)?，?则提升(?:自己|自身)?(${STAT_LIST})(?:等级)?(\\d+)级`), (m) =>
    void e.stages.push({ self: true, stats: statsOf(m[1]), delta: num(m[2]), chance: 100, cond: { not: { killed: true } } }));
  // 对方属性提升的效果翻倍复制(加)给我方(，持续3回合) (幻之幕帘).
  r.take(/[，；]?对方属性提升的?效果翻倍复制(?:加)?给我方(?:，持续(\d+)回合)?/, (m) =>
    void e.timed.push({ who: "self", kind: "mirror", turns: m[1] ? num(m[1]) : /本回合/.test(r.d) ? 1 : turnsOf(r.d, 3), mult: 2 }));
  // 护盾存在时(属性不被削弱并)不会陷入异常状态 (光明圣盾).
  r.take(/[，；]?护盾存在时(自己属性能力等级不能被削弱并|属性不被削弱并)?不会陷入异常状态/, (m) => {
    e.timed.push({ who: "self", kind: "nostatus", turns: 99, whileShield: true });
    if (m[1]) e.timed.push({ who: "self", kind: "guard", turns: 99, whileShield: true });
  });
  // 若先手命中吸取对方命中1级，若后手吸取对方闪避1级 (迷踪强拳).
  r.take(new RegExp(`若先手(?:命中)?，?(?:则)?吸取对方(${STAT_RE})(\\d+)级，若后手(?:命中)?，?(?:则)?吸取对方(${STAT_RE})(\\d+)级`), (m) => {
    const steal = (stat: string, n: number, cond: Cond): StageChange[] => [
      { self: false, stats: statsOf(stat), delta: -n, chance: 100, cond },
      { self: true, stats: statsOf(stat), delta: n, chance: 100, cond },
    ];
    e.stages.push(...steal(m[1], num(m[2]), { first: true }), ...steal(m[3], num(m[4]), { second: true }));
  });
  // 根据自己的攻击等级可额外攻击对方 (金角泡泡): more hits by its 攻击等级.
  r.take(new RegExp(`[，；]?根据(?:自己|自身)的?(${STAT_RE})等级可额外攻击对方`), (m) => void (e.scale ??= []).push({ by: { kind: "stage", who: "self", stats: statsOf(m[1]) }, up: true, on: "hits", inc: true }));
  // 命中则30%概率下回合吸收对方造成的伤害转化为自己体力值 (月灵引).
  r.take(/(?:命中则)?(\d+)%概率下回合吸收对方造成的伤害转化为自己体力值/, (m) => void e.timed.push({ who: "self", kind: "soak", turns: 2, placeChance: num(m[1]) }));
  // 使用后自身随机进入寒水、熔火、天雷中的一种状态 (元素召唤): one at random, for the skill's rounds.
  r.take(/使用后(?:自身|自己)随机进入([^，。；]+?)中的?(?:1|一)种状态/, (m) => {
    const pool = m[1].split(/、|和|或/).filter(Boolean);
    e.timed.push({ who: "self", kind: "state", turns: turnsOf(r.d, 3), mark: pool[0], pool });
  });
  // 命中则随机削弱对方全属性中任意4项，若对方处于异常状态，则削弱的属性加到自己身上 (将军破).
  r.take(/(?:命中则)?随机削弱对方全属性中任意(\d+)项，?若对方处于异常状态，?则削弱的属性加到自己身上/, (m) => {
    const n = num(m[1]);
    e.stages.push({ self: false, stats: [...ALL_STATS], delta: -1, chance: 100, pick: [n, n], cond: { not: { foeStatus: "any" } } });
    e.stealStages = { stats: [...ALL_STATS], delta: 1, pick: n, cond: { foeStatus: "any" } };
  });
  // 必定吸取已中异常状态目标全属性1-2级 (★破败烈刃).
  r.take(/(?:必定)?吸取已中异常状态的?目标全属性(\d+)~(\d+)级/, (m) => void (e.stealStages = { stats: [...ALL_STATS], delta: num(m[1]), deltaMax: num(m[2]), cond: { foeStatus: "any" } }));
  // 每次命中有25%概率令对方烧伤或削弱命中1级 (天异狐火): one roll, then one of the two.
  r.take(new RegExp(`每次命中有?(\\d+)%概率令对方(${ST})或(?:削弱|降低)(?:对方)?(${STAT_LIST})(\\d+)级`), (m) => {
    e.statuses.push({ name: statusOf(m[2]), chance: num(m[1]) / 2 });
    e.stages.push({ self: false, stats: statsOf(m[3]), delta: -num(m[4]), chance: num(m[1]) / 2 });
    e.perHit = true;
  });
  // 命中削弱对方双攻和防御若干级，对方命中越低削弱等级越多 (★枯萎): 1 level, more as its 命中等级 is lower.
  r.take(new RegExp(`(?:命中)?(?:削弱|降低)对方(${STAT_LIST})若干级，?对方(${STAT_RE})(?:等级)?越低削弱等级越多`), (m) => {
    e.stages.push({ self: false, stats: statsOf(m[1]), delta: -1, chance: 100 });
    (e.scale ??= []).push({ by: { kind: "stage", who: "foe", stats: statsOf(m[2]) }, up: false, on: "stages", inc: true });
  });
  // 锁定对方能力等级且每回合有30%概率令对方被秒杀，持续2回合 (绝望之焰).
  r.take(/锁定对方能力等级且每回合有?(\d+)%概率令对方被秒杀，持续(\d+)回合/, (m) => {
    const turns = num(m[2]);
    e.timed.push({ who: "foe", kind: "lockStages", turns }, { who: "foe", kind: "reaper", turns, chance: num(m[1]) });
  });
  // 每回合对方受到攻击均有一定概率被秒杀 (命运锁链): 10% a blow (RECONSTRUCTED, as 都可能被秒杀).
  r.take(/[，；]?每回合对方受到攻击均有一定概率被秒杀/, () => void e.timed.push({ who: "foe", kind: "doom", turns: turnsOf(r.d, 3), chance: 10 }));
  // 命中后伤害的15%作为护盾吸收伤害 (灼日斩魄); 命中吸取对方200点体力值作为护盾 (夜袭).
  r.take(/(?:并)?将?伤害的?(\d+%)作为护盾吸收伤害(?:，护盾持续时)?/, (m) => void (e.makeShield = { kind: "dmg", f: frac(m[1]) }));
  r.take(/(?:命中)?吸取对方(\d+)点体力值?作为护盾(?:，护盾持续时)?/, (m) => {
    e.fixed = num(m[1]);
    e.makeShield = { kind: "n", n: num(m[1]) };
  });
  // 若击杀对方则…，否则下回合停止行动 (舍身诀): the rest only when the other stands.
  r.take(/[，；]否则下回合停止行动/, () => {
    if (!/若(?:击杀|击败)对方/.test(r.d)) return false;
    e.recharge = true;
    e.rechargeIf = { not: { killed: true } };
  });
  // 每回合令对方全场任一只亚比获得两个异常状态，持续2回合 (混乱狂祭).
  r.take(/每回合令对方(?:全场)?任一只亚比获得(\d+)个异常状态，持续(\d+)回合/, (m) =>
    void e.timed.push({ who: "self", kind: "stateEachTurn", turns: num(m[2]), chance: 100, then: { stages: [], statuses: [], timed: [], badStatuses: { n: num(m[1]), chance: 100 } } }));
  // 对方亚比已中异常状态，则吸收对方体力值200。若对方亚比没有中异常状态，则附加一个异常状态 (理智崩坏).
  r.take(/(?:若)?对方亚比已中异常状态，?则吸收对方体力值(\d+)[。，；]?若对方亚比没有中异常状态，?则附加1个异常状态/, (m) => void (e.statusOrSteal = num(m[1])));
  // 每次受到攻击提升特攻1级或双防各1级 (魂封太古): one of the two.
  r.take(new RegExp(`每次受到攻击提升(?:自身|自己)?(${STAT_LIST})(\\d+)级或(${STAT_LIST})各?(\\d+)级`), (m) =>
    void e.timed.push({ who: "self", kind: "onhurt", turns: turnsOf(r.d, 3), chance: 100, stats: statsOf(m[1]), groups: [statsOf(m[1]), statsOf(m[3])], delta: num(m[2]), selfStage: true }));
  // 命中后3回合每次受到伤害吸取对方特攻和速度1级 (痛苦链接): the attacker's.
  r.take(new RegExp(`(?:命中后)?(\\d+)回合(?:内)?每次受到(?:伤害|攻击)吸取对方(${STAT_LIST})(\\d+)级`), (m) =>
    void e.timed.push({ who: "self", kind: "onhurt", turns: num(m[1]), chance: 100, stats: statsOf(m[2]), delta: num(m[3]), stealStats: true }));
  // 若后手则概率倒置对方增益属性 (★裂天之剑): the era's 30%.
  r.take(/[，；]?若后手，?则(?:一定)?概率倒置对方(?:的)?增益属性(?:等级)?/, () => {
    e.invert = { foe: "up" };
    e.invertChance = 30;
    e.invertCond = { second: true };
  });
  // 吸取对方双防、速度任意1项1级，附加我方体力的一定比例作为额外固伤 (圣诞之拳): 1/8 of the 体力 it has.
  r.take(new RegExp(`吸取对方(${STAT_LIST})任意(\\d+)项(\\d+)级，?附加我方体力的?一定比例作为(?:额外)?固伤`), (m) => {
    e.stealStages = { stats: statsOf(m[1]), delta: num(m[3]), pick: num(m[2]) };
    e.fixedSelfHp = 1 / 8;
  });
  // 每回合提升目标受到的伤害33%，持续4回合 (龙破): more each round.
  r.take(/每回合提升目标受到的?伤害(\d+)%，持续(\d+)回合/, (m) => {
    const g = num(m[1]) / 100;
    e.timed.push({ who: "foe", kind: "screen", turns: num(m[2]), phys: 1 + g, spec: 1 + g, grow: -g });
  });
  // 每次回复50-150体力值 (木叶连击): each hit.
  r.take(/每次回复(\d+)~(\d+)点?体力值?/, (m) => void (e.healPerHit = [num(m[1]), num(m[2])]));
  // 使用后4回合每次攻击会削弱已麻痹的目标特防和闪避1级 (★狂猛真气).
  r.take(new RegExp(`使用后(\\d+)回合(?:内)?每次攻击会?(?:削弱|降低)已(${ST})的?目标(${STAT_LIST})(\\d+)级`), (m) =>
    void e.timed.push({ who: "self", kind: "onhit", turns: num(m[1]), chance: 100, ifFoeStatus: statusOf(m[2]), stats: statsOf(m[3]), delta: -num(m[4]) }));
  // 复制对方提升的属性，30%效果翻倍 (超·魔能).
  r.take(/复制对方提升的(?:属性|能力)(?:能力)?(?:等级)?，(\d+)%效果翻倍/, (m) => {
    e.copyFoeUps = { chance: 100 };
    e.copyDouble = num(m[1]);
  });
  // 扣除对方最后使用的技能3-5点PP值并回复扣除PP值*100点体力值 (超·冥焰).
  r.take(/扣除对方最后使用的技能(\d+)~(\d+)点PP值?并回复扣除PP值?[*×X](\d+)点体力值?/, (m) => void (e.ppRange = { a: num(m[1]), b: num(m[2]), chance: 100, last: true, healPer: num(m[3]) }));
  // X系以外亚比概率提升20% (超·影炎, 集光神诀): the status's chance on others (read at the end).
  let attrUp: { attr: number; add: number } | undefined;
  r.take(/[，；]?对?(超?[^，。、；\s＿系]{1,3})系以外(?:的)?亚比(?:一定)?概率提升(\d+)%/, (m) => {
    if (ATTRS[m[1]] === undefined) return false;
    attrUp = { attr: ATTRS[m[1]], add: num(m[2]) };
  });
  // 麻痹全场超电系外的亚比 (电磁波); 令对方超土系以外束缚并概率害怕 (撼动大地).
  r.take(new RegExp(`(${ST})全场(超?[^，。、；\\s＿系]{1,3})系外的?亚比`), (m) => {
    if (ATTRS[m[2]] === undefined) return false;
    e.statuses.push({ name: statusOf(m[1]), chance: 100, cond: { not: { foeAttr: ATTRS[m[2]] } } });
  });
  r.take(new RegExp(`令对方(超?[^，。、；\\s＿系]{1,3})系以外(${ST})并(?:一定)?概率(${ST})`), (m) => {
    const attr = ATTRS[m[1]];
    if (attr === undefined) return false;
    e.statuses.push({ name: statusOf(m[2]), chance: 100, cond: { not: { foeAttr: attr } } }, { name: statusOf(m[3]), chance: 30, cond: { not: { foeAttr: attr } } });
  });
  r.take(/(?<!每回合|每回合结束时|每回合末)回复(?:自身|自己)(\d+)~(\d+)点体力值?/, (m) => void (e.healRange = [num(m[1]), num(m[2])]));
  // 使用后5回合50%概率免疫敌方技能，30%概率回复200点体力 (金龙乾坤).
  r.take(/使用后(\d+)回合(?:内)?(\d+)%概率免疫敌方技能，(\d+)%概率回复(\d+)点体力值?/, (m) => {
    const turns = num(m[1]);
    e.timed.push({ who: "self", kind: "dodge", turns, phys: num(m[2]), spec: num(m[2]) }, { who: "self", kind: "regen", turns, n: num(m[4]), chance: num(m[3]) });
  });
  // 命中削弱对方伤害能力25%，持续3回合 (万雷天牢引).
  r.take(/(?:命中)?削弱对方(?:的)?伤害能力(\d+)%，持续(\d+)回合/, (m) => void e.timed.push({ who: "foe", kind: "power", turns: num(m[2]), mult: 1 - num(m[1]) / 100 }));
  // 伤害的30%-130%用于回复自身体力值；若对方已冰冻则制造800点寒霜护盾 (虎魄寒霜).
  r.take(/伤害的?(\d+)%[-~](\d+)%用于回复(?:自身|自己)(?:体力值?)?/, (m) => void (e.drainRange = [num(m[1]) / 100, num(m[2]) / 100]));
  r.take(new RegExp(`若对方已(${ST})，?则制造(\\d+)点[^，。；\\d]{0,4}?护盾(?:，护盾效果可叠加)?`), (m) => {
    e.makeShield = { kind: "n", n: num(m[2]) };
    e.makeShieldIf = { foeStatus: statusOf(m[1]) };
  });
  // 扣除自身100-600点体力值作为额外固伤攻击对方 (狂暴).
  r.take(/扣除(?:自身|自己)(\d+)~(\d+)点体力值?作为(?:额外)?固伤(?:攻击对方)?/, (m) => void (e.selfCostDmg = [num(m[1]), num(m[2])]));

  // ---- batch G
  const none = (): SkillEffects => ({ stages: [], statuses: [], timed: [] });
  // What a skill named does (触发技能X), its words read (not its blow).
  const namedG = (n: string): SkillEffects | undefined => {
    const w = NAMED[n];
    if (!w || triggerDepth > 2) return undefined;
    triggerDepth++;
    try {
      return readWith(w, true).fx;
    } finally {
      triggerDepth--;
    }
  };
  const selfUp = (x: SkillEffects) => x.stages.find((y) => y.self && y.delta > 0 && !y.cond);
  // 攻击自身以外的所有目标 / 全场亚比 (大洪海流, 雄霸地震): 1 against 1, the other.
  r.take(/攻击(?:自身|自己)以外的(?:所有目标|全场亚比)/, () => undefined);
  // 卷起华尔兹 / 爆发巨大威力 / 开始感应: the blow's own words.
  r.take(/卷起华尔兹(?=攻击)|^爆发巨大威力，?/, () => undefined);
  // 使用“飞索追魂”后则必定降低对方闪避和速度等级3级 (星云锁): sure after that skill.
  r.take(new RegExp(`[，；]?使用([^，。；、\\s＿]{2,6}?)后，?则?必定(?:降低|削弱)对方(${STAT_LIST})(?:等级)?(\\d+)级`), (m) => {
    const stats = statsOf(m[2]), delta = -num(m[3]), cond: Cond = { usedBefore: m[1] };
    after.push((x) => {
      const ch = x.stages.find((y) => !y.self && y.delta === delta && y.stats.join() === stats.join() && y.chance < 100);
      if (ch) ch.condChance = { cond, chance: 100 };
      else x.stages.push({ self: false, stats, delta, chance: 100, cond });
    });
  });
  // 为自己下一只出场的亚比提升全属性1级 (圣诞礼物) / 并提升自己下一只上场亚比双防1级 (霜灵破).
  r.take(new RegExp(`(?:并)?(?:为|提升)(?:自己|自身)下一只(?:出场|上场)的?亚比(?:提升)?(${STAT_LIST})(?:等级)?(\\d+)级`), (m) => void (e.nextOut = { stats: statsOf(m[1]), delta: num(m[2]) }));
  // 使用后若本回合被对方击败则满状态复活，否则有50%概率令对方害怕 (无念化境).
  r.take(new RegExp(`(?:使用后)?若?本回合被对方(?:击败|打败)，?则满状态复活，?否则(?:有)?(\\d+)%概率令对方(${ST})`), (m) => {
    e.endure = "revive";
    e.timed.push({ who: "self", kind: "stateEachTurn", turns: 1, chance: num(m[1]), when: { not: { revived: true } }, then: { ...none(), statuses: [{ name: statusOf(m[2]), chance: 100 }] } });
  });
  // 若本回合被对方击败则有50%复活并回复自己最大体力值的1/2 (灵魂祭品).
  r.take(/若?本回合被对方(?:击败|打败)，?则有(\d+)%(?:概率)?复活并回复(?:自己|自身)最大体力值的?(\d+\/\d+|\d+%|一半)/, (m) => {
    e.endure = "revive";
    e.reviveChance = num(m[1]);
    e.reviveF = frac(m[2]);
  });
  // 圣战圣域中伤害超过300则额外再令对方害怕 (灵魂祭品).
  r.take(new RegExp(`[，；。\\s]*([^，。、；\\s＿]{2})圣域中，?伤害超过(\\d+)，?则(?:额外)?(?:再)?令对方(${ST})`), (m) =>
    void e.statuses.push({ name: statusOf(m[3]), chance: 100, cond: { all: [{ field: m[1] }, { dmgOver: num(m[2]) }] } }));
  // 使用后若被对方击败则满状态复活，否则令对方烧伤或麻痹，效果持续2回合，只能复活1次 (雷火涅槃): this round.
  r.take(new RegExp(`使用后若被对方(?:击败|打败)，?则满状态复活，?否则令对方(${ST})或(${ST})，?效果持续(\\d+)回合，?只能复活(?:1|一)次`), (m) => {
    e.endure = "revive";
    e.reviveOnce = true;
    const n = num(m[3]);
    e.timed.push({ who: "self", kind: "stateEachTurn", turns: 1, chance: 100, when: { not: { revived: true } }, then: { ...none(), statuses: [{ name: statusOf(m[1]), pickOf: [statusOf(m[1]), statusOf(m[2])], chance: 100, turns: [n, n] }] } });
  });
  // 5回合内被击败则削弱对方双防和双攻2级 (惊神诀): on the one who felled it.
  r.take(new RegExp(`(\\d+)回合内被(?:对方)?(?:击败|打败)，?则(?:削弱|降低)对方(${STAT_LIST})(?:等级)?各?(\\d+)级`), (m) =>
    void e.timed.push({ who: "self", kind: "onfaint", turns: num(m[1]), then: { ...none(), stages: [{ self: false, stats: statsOf(m[2]), delta: -num(m[3]), chance: 100 }] } }));
  // 命中随机扣除对方1~5项任意属性1级，回复扣除的属性数×100点体力值 (六道轮回).
  r.take(/(?:命中)?随机(?:扣除|削弱|降低)对方(\d+)~(\d+)项任意属性(\d+)级，?回复扣除的?属性数[×X*](\d+)点体力值?/, (m) =>
    void e.stages.push({ self: false, stats: [...ALL_STATS], delta: -num(m[3]), chance: 100, pick: [num(m[1]), num(m[2])], healPer: num(m[4]) }));
  // 命中后吸取对方任意属性1~2级，每吸取1级回复自身80点 (铠之刃).
  r.take(/(?:命中后)?吸取对方任意属性(\d+)~(\d+)级，?每吸取(?:1|一)级回复(?:自身|自己)(\d+)点(?:体力值?)?/, (m) => {
    e.stealStages = { stats: [...ALL_STATS], delta: num(m[1]), deltaMax: num(m[2]), pick: 1 };
    e.stealHeal = num(m[3]);
  });
  // 若伤害超过300超过的部分用来回复自身体力值 (极限武斗击).
  r.take(/[，；]?若伤害超过(\d+)，?(?:则)?超过的部分用来回复(?:自身|自己)体力值?/, (m) => void (e.healOver = num(m[1])));
  // 当自身体力值低于一半时则回复自身已损失体力值70% (神羽斩).
  r.take(/[，；]?当(?:自身|自己)体力值?低于(一半|\d+%)时，?则?回复(?:自身|自己)已损失体力值?(?:的)?(\d+)%/, (m) =>
    void (e.healLostIf = { f: num(m[2]) / 100, chance: 100, cond: { selfHpBelow: m[1] === "一半" ? 0.5 : frac(m[1]) } }));
  // 若自身体力值低于70%则额外再提升双防各1级并保护属性3回合 (天翼巨兽).
  r.take(new RegExp(`[，；]?若(?:自身|自己)体力值?低于(\\d+%)，?则(?:额外)?再?提升(?:自身|自己)?(${STAT_LIST})各?(\\d+)级并自己属性能力等级不能被削弱(\\d+)回合`), (m) => {
    const cond: Cond = { selfHpBelow: frac(m[1]) };
    e.stages.push({ self: true, stats: statsOf(m[2]), delta: num(m[3]), chance: 100, cond });
    e.timed.push({ who: "self", kind: "guard", turns: num(m[4]), placeIf: cond });
  });
  // 若无属性提升则回复自身一定体力值 (亘古怒嚎): the other with no raised levels (1/4, as 一定体力值 here).
  r.take(/[，；]?若(?:对方)?无属性提升，?则回复(?:自身|自己)一定体力值?/, () => void (e.healAfter = { f: 0.25, chance: 100, cond: { not: { foeUps: true } } }));
  // 若无触发多倍则使对方束缚并提升自身特攻1级 (源龙神光咒).
  r.take(new RegExp(`[，；]?若无触发多倍，?则使对方(${ST})并提升(?:自身|自己)(${STAT_LIST})(?:等级)?(\\d+)级`), (m) => {
    const cond: Cond = { not: { boosted: true } };
    e.statuses.push({ name: statusOf(m[1]), chance: 100, cond });
    e.stages.push({ self: true, stats: statsOf(m[2]), delta: num(m[3]), chance: 100, cond });
  });
  // 当自身速度等级大于3时，则额外多攻击2次 (旋风龙卷腿).
  r.take(new RegExp(`[，；]?当(?:自身|自己)(${STAT_RE})等级大于(\\d+)时，?则?(?:额外)?多攻击(\\d+)次`), (m) => {
    const stat = statsOf(m[1])[0];
    if (!stat) return false;
    e.hitsIf = { cond: { selfStageOver: { stat, n: num(m[2]) } }, add: num(m[3]) };
  });
  // 被击中亚比的双攻等级之和不小于2则清空对方双攻等级 (雄霸地震).
  r.take(new RegExp(`[，；]?被击中亚比的?(${STAT_LIST})等级之和不小于(\\d+)，?则清空对方(${STAT_LIST})等级`), (m) =>
    void (e.clearFoeUps = { chance: 100, stats: statsOf(m[3]), cond: { foeStageSumMin: { stats: statsOf(m[1]), n: num(m[2]) } } }));
  // 若我方速度等级高于对方则造成额外伤害 (御海巨浪): half more (RECONSTRUCTED).
  r.take(/[，；]?若我方速度等级高于对方，?则造成额外伤害/, () => void (e.dmgMoreIf = { cond: { foeSpdLower: true }, mult: 1.5 }));
  // 对方冰冻则转化比例和翻倍概率翻倍 (真寒之噬).
  r.take(new RegExp(`[，；]?(?:若)?对方(?:已)?(${ST})，?则转化比例和翻倍概率翻倍`), (m) => {
    const cond: Cond = { foeStatus: statusOf(m[1]) };
    e.chanceDoubleIf = cond;
    after.push((x) => void (x.drain !== undefined && (x.powerIf ??= []).push({ cond, drain: x.drain * 2 })));
  });
  // 若回复后自身体力值低于最大值40%则获得2层童心之印 (仙境童梦).
  r.take(/[，；]?若回复后(?:自身|自己)体力值?低于(?:最大值)?(\d+%)，?则获得(\d+)层([^，。；、\s＿]{1,6}?之印)/, (m) =>
    void (e.stacks ??= []).push({ who: "self", name: m[3], n: num(m[2]), cond: { selfHpBelow: frac(m[1]) } }));
  // 20%概率爆发2倍威力；若斩杀对方则保护属性5回合 (超神罗鬼斧).
  r.take(/(\d+)%概率爆发(\d+)倍威力/, (m) => void (e.boost ??= []).push({ chance: num(m[1]), mult: num(m[2]) }));
  r.take(/[，；]?若斩杀对方，?则自己属性能力等级不能被削弱(\d+)回合/, (m) => void e.timed.push({ who: "self", kind: "guard", turns: num(m[1]), placeIf: { killed: true } }));
  // 每次命中永久提升技能威力50点 / 每第2次命中则永久提升此技能威力50点 (大道天行, 凌魄天玄).
  r.take(/每(?:第(\d+)次|次)命中，?则?永久提升此?技能威力(\d+)点/, (m) => void (e.powerGrow = { n: num(m[2]), every: m[1] ? num(m[1]) : 1 }));
  // 必定命中拥有逆甲之印的目标 (大道天行).
  r.take(/[，；]?必定命中拥有([^，。；、\s＿]{1,6}?之印)的目标/, (m) => void (e.sureIf = { foeMark: m[1] }));
  // 每第2次命中则额外吸取对方20%的最大体力值 (魂斗舞影).
  r.take(/[，；]?每第(\d+)次命中，?则?(?:额外)?吸取对方(\d+%)的?最大体力值?/, (m) => void (e.stealHp = { n: 0, f: frac(m[2]), cond: { nthHit: num(m[1]) } }));
  // 进入皓月状态每回合回复自身最大体力值10% (皓月当空): the whole battle.
  r.take(/(?:并)?进入([^，。；、\s＿]{2,4}?)状态，?每回合回复(?:自身|自己)最大体力值(?:的)?(\d+%)/, (m) =>
    void e.timed.push({ who: "self", kind: "state", turns: 99, mark: m[1] }, { who: "self", kind: "regen", turns: 99, f: frac(m[2]), whileState: m[1] }));
  // 将攻击等级全部转化为双防等级，并制造一个200点的护盾，在皓月状态下护盾值翻倍 (月满晴空).
  r.take(/将攻击等级全部转化为双防等级/, () => void (e.atkToDef = true));
  r.take(/(?:，)?(?:并)?制造(?:1|一)个(\d+)点的?护盾(?:抵挡伤害)?/, (m) => void (e.makeShield = { kind: "n", n: num(m[1]) }));
  r.take(/[，；]?在([^，。；、\s＿]{2,4}?)状态下护盾值翻倍/, (m) => void (e.shieldDoubleIf = { state: m[1] }));
  // 皓月状态下提升技能威力40点 (秋华明月拳).
  r.take(/[，；]?([^，。；、\s＿]{2,4}?)状态下提升技能威力(\d+)点/, (m) => void (e.powerIf ??= []).push({ cond: { state: m[1] }, power: num(m[2]) }));
  // 开启虐杀死神模式 (虐杀死神): a state for the battle.
  r.take(/(?:并)?开启([^，。；、\s＿]{2,6}?模式)/, (m) => void e.timed.push({ who: "self", kind: "state", turns: 99, mark: m[1] }));
  // 若在虐杀死神模式中则4回合内受到攻击概率回合末秒杀对方 (碎魂刹): the attacker, at the round's end (30%).
  r.take(/[，；]?若在([^，。；、\s＿]{2,6}?模式)中，?则(\d+)回合内受到攻击(?:一定)?概率回合末秒杀对方/, (m) =>
    void e.timed.push({ who: "self", kind: "onhurt", turns: num(m[2]), chance: 30, placeIf: { state: m[1] }, then: { ...none(), timed: [{ who: "foe", kind: "reaper", turns: 1, chance: 100 }] } }));
  // 若在虐杀死神模式则必定秒杀已混乱的(非超数码系)对方 (无极乱舞).
  r.take(new RegExp(`[，；]?若在([^，。；、\\s＿]{2,6}?模式)中?，?则必定秒杀已(${ST})的(?:对方|目标)`), (m) => {
    const all: Cond[] = [{ state: m[1] }, { foeStatus: statusOf(m[2]) }];
    const x = desc.match(/非(超?[^，。、；\s＿系]{1,3})系/);
    if (x && ATTRS[x[1]] !== undefined) all.push({ not: { foeAttr: ATTRS[x[1]] } });
    e.ohkoIf = { chance: 100, cond: { all } };
  });
  // 使用后4回合提升我方全体伤害抗性35%，每回合提升速度、特攻、命中和暴击任意3项属性1级 (超·银龙领域).
  r.take(new RegExp(`使用后(\\d+)回合提升我方全体伤害抵抗能力(\\d+)%，?每回合提升(${STAT_LIST})任意(\\d+)项属性(\\d+)级`), (m) => {
    const turns = num(m[1]), f = 1 - num(m[2]) / 100;
    e.timed.push({ who: "self", kind: "screen", turns, phys: f, spec: f }, { who: "self", kind: "stagesEachTurn", turns, chance: 100, stats: statsOf(m[3]), pick: num(m[4]), delta: num(m[5]) });
  });
  // 3回合内70%概率闪避非必中技能，若回合内未受到直接伤害则回合末提升自身双防中任意一项1级 (燃烧的天翼).
  r.take(new RegExp(`(\\d+)回合内(\\d+)%概率闪避非必中技能，?若回合内未受到直接伤害，?则回合末提升(?:自身|自己)(${STAT_LIST})中任意(?:一|1)项(\\d+)级`), (m) => {
    const turns = num(m[1]);
    e.timed.push({ who: "self", kind: "dodge", turns, phys: num(m[2]), spec: num(m[2]), notSure: true }, { who: "self", kind: "stagesEachTurn", turns, chance: 100, stats: statsOf(m[3]), pick: 1, delta: num(m[4]), unhurt: true });
  });
  // 5回合内每回合若未受到直接伤害则概率重新触发此技能 (皇龙天域): its raise again (30%).
  r.take(/(\d+)回合内每回合若未受到直接伤害，?则(?:一定)?概率重新触发此技能/, (m) => {
    const turns = num(m[1]);
    after.push((x) => {
      const up = selfUp(x);
      if (up) x.timed.push({ who: "self", kind: "stagesEachTurn", turns, chance: 30, stats: up.stats, delta: up.delta, unhurt: true });
    });
  });
  // 4回合内每回合额外提升1次或回复自身35%体力值并不会陷入异常状态 (远古圣魂).
  r.take(/(\d+)回合内每回合(?:额外)?提升(?:1|一)次或回复(?:自身|自己)(\d+%)体力值?并不会陷入异常状态/, (m) => {
    const turns = num(m[1]), h = frac(m[2]);
    e.timed.push({ who: "self", kind: "nostatus", turns });
    after.push((x) => {
      const up = selfUp(x);
      if (up) x.timed.push({ who: "self", kind: "stagesEachTurn", turns, chance: 100, stats: up.stats, delta: up.delta, orHeal: h });
    });
  });
  // 使用后4回合内受到直接攻击则提升自身双防1级并概率回复20%体力值 (巨斧沉壁).
  r.take(new RegExp(`使用后(\\d+)回合内受到直接攻击，?则提升(?:自身|自己)(${STAT_LIST})(?:等级)?各?(\\d+)级并(?:一定)?概率回复(\\d+%)体力值?`), (m) => {
    const turns = num(m[1]);
    e.timed.push({ who: "self", kind: "onhurt", turns, chance: 100, stats: statsOf(m[2]), delta: num(m[3]), selfStage: true }, { who: "self", kind: "onhurt", turns, chance: 30, then: { ...none(), healAfter: { f: frac(m[4]), chance: 100 } } });
  });
  // 每回合受到攻击则回复自身体力值40%或令对方进入异常状态 (上古防御盾): one of the two.
  r.take(/[，；]?每回合受到攻击，?则回复(?:自身|自己)体力值?(\d+%)或令对方进入异常状态/, (m) =>
    void e.timed.push({ who: "self", kind: "onhurt", turns: turnsOf(r.d, 4), chance: 100, then: { ...none(), healAfter: { f: frac(m[1]), chance: 100 } }, orThen: { ...none(), badStatuses: { n: 1, chance: 100 } } }));
  // 复制对方增益属性并清空 / 并一定概率保护属性2回合 (天下归心).
  r.take(/复制对方增益属性并清空/, () => {
    e.copyFoeUps = { chance: 100 };
    e.clearFoeUps = { chance: 100 };
  });
  r.take(/并一定概率自己属性能力等级不能被削弱(\d+)回合/, (m) => void e.timed.push({ who: "self", kind: "guard", turns: num(m[1]), placeChance: 30 }));
  // 2回合内对方属性无法提升并保护我方属性，若先手则效果延长1回合 (异次元切割).
  r.take(/(\d+)回合内对方属性无法提升并保护我方属性，?若先手，?则效果延长(\d+)回合/, (m) => {
    const n = num(m[1]), k = num(m[2]);
    for (const [turns, placeIf] of [[n, { not: { first: true } }], [n + k, { first: true }]] as [number, Cond][])
      e.timed.push({ who: "foe", kind: "noRise", turns, placeIf }, { who: "self", kind: "guard", turns, placeIf });
  });
  // 吸取对方35%的伤害能力持续3回合 (佐罗门的协力) / 每回合吸取对方伤害能力15%，持续5回合 (转乾坤): more each round.
  r.take(/吸取对方(\d+)%的?伤害能力，?持续(\d+)回合/, (m) => {
    const f = num(m[1]) / 100, turns = num(m[2]);
    e.timed.push({ who: "foe", kind: "power", turns, mult: 1 - f }, { who: "self", kind: "power", turns, mult: 1 + f });
  });
  r.take(/每回合吸取对方伤害能力(\d+)%，持续(\d+)回合/, (m) => {
    const f = num(m[1]) / 100, turns = num(m[2]);
    e.timed.push({ who: "foe", kind: "power", turns, mult: 1 - f, grow: -f }, { who: "self", kind: "power", turns, mult: 1 + f, grow: f });
  });
  // 每回合末降低对方全场速度1级并扣除固定体力值，对方速度等级越低扣除越多 (战龙领域).
  r.take(new RegExp(`每回合末降低对方(?:全场)?(${STAT_LIST})(\\d+)级并扣除固定体力值，?对方速度等级越低扣除越多`), (m) => {
    const turns = turnsOf(r.d, 4);
    e.timed.push({ who: "foe", kind: "stagesEachTurn", turns, chance: 100, stats: statsOf(m[1]), delta: -num(m[2]) }, { who: "foe", kind: "dot", turns, n: 100, bySpeed: true });
  });
  // 使用后全场每回合扣除300点体力值，持续5回合 / 森罗圣域中自己每回合回复200点体力值，持续5回合 (风木之境).
  r.take(/使用后全场每回合扣除(\d+)点体力值?，持续(\d+)回合/, (m) => void e.timed.push({ who: "both", kind: "dot", turns: num(m[2]), n: num(m[1]) }));
  r.take(/[，；\s]*([^，。、；\s＿]{2})圣域中(?:自己|自身)每回合回复(\d+)点体力值?，持续(\d+)回合/, (m) =>
    void e.timed.push({ who: "self", kind: "regen", turns: num(m[3]), n: num(m[2]), whileField: m[1] }));
  // 40%概率回合末令对方害怕 (永夜天堂): this round's end.
  r.take(new RegExp(`(\\d+)%概率回合末令对方(${ST})`), (m) =>
    void e.timed.push({ who: "self", kind: "stateEachTurn", turns: 1, chance: num(m[1]), then: { ...none(), statuses: [{ name: statusOf(m[2]), chance: 100 }] } }));
  // 战王圣域中，对方削弱的属性转化为自己的属性等级 (永夜天堂): the levels the other loses, the user's.
  r.take(/[，；\s]*([^，。、；\s＿]{2})圣域中，?对方削弱的属性转化为自己的属性等级/, (m) => {
    const cond: Cond = { field: m[1] };
    after.push((x) => {
      for (const y of [...x.stages]) if (!y.self && y.delta < 0 && !y.cond) x.stages.push({ self: true, stats: y.stats, delta: -y.delta, chance: y.chance, cond });
    });
  });
  // 自己每次受到伤害则提升…1级，并回复100体力值，持续3回合 战王圣域中，回复体力值上升至250点 (战魂领域).
  r.take(new RegExp(`(?:自己)?每次受到伤害，?则提升(?:自己|自身)(${STAT_LIST})(?:等级)?(\\d+)级，?并回复(\\d+)点?体力值?，持续(\\d+)回合[，；\\s]*([^，。、；\\s＿]{2})圣域中，?回复体力值?上升至(\\d+)点`), (m) => {
    const base = { who: "self" as const, kind: "onhurt" as const, turns: num(m[4]), chance: 100, stats: statsOf(m[1]), delta: num(m[2]), selfStage: true };
    e.timed.push({ ...base, placeIf: { not: { field: m[5] } }, then: { ...none(), healFlat: num(m[3]) } }, { ...base, placeIf: { field: m[5] }, then: { ...none(), healFlat: num(m[6]) } });
  });
  // 回合末一定概率令超电系以外亚比麻痹 (雷电神境): this round's end, 30%.
  r.take(new RegExp(`回合末(?:一定|(\\d+)%)概率令(超?[^，。、；\\s＿系]{1,3})系以外(?:的)?亚比(${ST})`), (m) => {
    const attr = ATTRS[m[2]];
    if (attr === undefined) return false;
    e.timed.push({ who: "self", kind: "stateEachTurn", turns: 1, chance: m[1] ? num(m[1]) : 30, then: { ...none(), statuses: [{ name: statusOf(m[3]), chance: 100, cond: { not: { foeAttr: attr } } }] } });
  });
  // 持续回合内每回合末若速度等级比对方高则清空对方所有增益属性和持续技能效果 (杀意无双).
  r.take(/持续回合内每回合末若速度等级比对方高，?则清空对方所有增益属性和持续技能效果/, () =>
    void e.timed.push({ who: "self", kind: "stateEachTurn", turns: turnsOf(r.d, 5), chance: 100, when: { foeSpdLower: true }, then: { ...none(), clearFoeUps: { chance: 100 }, clearFoeTimed: true } }));
  // 每回合回复全场超暗系亚比380点体力值，持续3回合 (暗黑血脉): the user and the other, when of that 属性.
  r.take(/每回合回复全场(超?[^，。、；\s＿系]{1,3})系亚比(\d+)点体力值?，持续(\d+)回合/, (m) => {
    const attr = ATTRS[m[1]];
    if (attr === undefined) return false;
    const turns = num(m[3]), n = num(m[2]);
    e.timed.push({ who: "self", kind: "regen", turns, n, placeIf: { selfAttr: attr } }, { who: "foe", kind: "regen", turns, n, placeIf: { foeAttr: attr } });
  });
  // 并保护属性，保护回合数为清除的等级数/2，至少保护1回合 (天冕涤尘).
  r.take(/(?:并)?自己属性能力等级不能被削弱，?保护回合数为清除的等级数\/2，?至少保护(?:1|一)回合/, () => void (e.guardByCleared = true));
  // 每削弱对方3级属性则提升自身攻击1级 (乾坤逆转).
  r.take(new RegExp(`[，；]?每(?:削弱|降低)对方(\\d+)级属性，?则提升(?:自身|自己)(${STAT_LIST})(?:等级)?(\\d+)级`), (m) => void (e.perLowered = { n: num(m[1]), stats: statsOf(m[2]), delta: num(m[3]) }));
  // 并暴露对方的剑术弱点 (木面剑术) / 并概率击中对方的剑术弱点造成双倍伤害 (藤鞭剑击, 30%).
  r.take(/(?:并)?暴露对方的?(剑术弱点)/, (m) => void (e.stacks ??= []).push({ who: "foe", name: m[1], n: 1 }));
  r.take(/(?:并)?(?:一定)?概率击中对方的?(剑术弱点)造成双倍伤害/, (m) => void (e.boost ??= []).push({ chance: 30, mult: 2, cond: { foeMark: m[1] } }));
  // 超过自己当前体力值10%的部分伤害降低50%，持续10回合 (百战不殆).
  r.take(/超过(?:自己|自身)当前体力值?(\d+%)的部分伤害降低(\d+)%，持续(\d+)回合/, (m) =>
    void e.timed.push({ who: "self", kind: "soften", turns: num(m[3]), f: frac(m[1]), mult: 1 - num(m[2]) / 100 }));
  // 3回合内免疫超火技能伤害 (冰月涅槃).
  r.take(/(\d+)回合内免疫(超?[^，。、；\s＿系]{1,3}?)(?:系)?技能(?:的)?伤害/, (m) => {
    if (ATTRS[m[2]] === undefined) return false;
    e.timed.push({ who: "self", kind: "dodge", turns: num(m[1]), phys: 100, spec: 100, dodgeAttr: ATTRS[m[2]] });
  });
  // 万王圣域中吸取对方攻击数值8% (神凌抹杀) / 命中则吸取对方全属性数值15% 天眼圣域中吸取比例上升10% (八九元功).
  r.take(new RegExp(`[，；\\s]*([^，。、；\\s＿]{2})圣域中，?吸取对方(${STAT_LIST})数值(\\d+)%`), (m) =>
    void (e.valueSteal = { stats: statsOf(m[2]).filter((k) => FIVE_STATS.includes(k)), f: num(m[3]) / 100, cond: { field: m[1] } }));
  r.take(new RegExp(`(?:命中则)?吸取对方(${STAT_LIST})数值(\\d+)%(?:[，；\\s]*([^，。、；\\s＿]{2})圣域中，?吸取比例上升(\\d+)%)?`), (m) =>
    void (e.valueSteal = { stats: statsOf(m[1]).filter((k) => FIVE_STATS.includes(k)), f: num(m[2]) / 100, ...(m[3] ? { more: { cond: { field: m[3] }, f: num(m[4]) / 100 } } : {}) }));
  // 并概率下回合停止对方行动 (东海神针): 30%, as its 速度 says.
  r.take(/(?:并)?(?:一定)?概率下回合停止对方行动/, () => void (e.foeRestNext = 30));
  // 回复自身体力值并… (海流共鸣): 1/4 of the most 体力 (RECONSTRUCTED, as 一定体力值).
  r.take(/^回复(?:自身|自己)体力值?(?=并)/, () => void (e.healAfter = { f: 0.25, chance: 100 }));
  // 将一定的伤害值用来回复自身 (御灵磁电): a quarter (RECONSTRUCTED).
  r.take(/(?:将)?一定的?伤害值?用来回复(?:自身|自己)/, () => void (e.drain = 0.25));
  // 30%概率清空对方所有技能PP值 (★蚀骨之锋).
  r.take(/(\d+)%概率清空对方所有技能PP值?/, (m) => void (e.ppRange = { a: 999, b: 999, chance: num(m[1]) }));
  // 攻击目标1~3次，对已冰冻亚比伤害翻倍；若次数为1则清空目标所有PP，命中2次清空对方最后使用的技能PP (怒涛涤尘).
  r.take(/攻击目标(\d+)~(\d+)次/, (m) => void (e.hits = [num(m[1]), num(m[2])]));
  r.take(new RegExp(`[，；]?对已(${ST})的?亚比伤害翻倍`), (m) => void (e.powerIf ??= []).push({ cond: { foeStatus: statusOf(m[1]) }, mult: 2 }));
  r.take(/[，；]?若次数为(\d+)，?则清空目标所有PP，?(?:命中)?(\d+)次清空对方最后使用的技能PP/, (m) => {
    e.ppFoe = { n: "all", chance: 100, cond: { hitsIn: [num(m[1]), num(m[1])] } };
    e.ppRange = { a: 999, b: 999, chance: 100, last: true, cond: { hitsIn: [num(m[2]), num(m[2])] } };
  });
  // 若只命中一次令对方进入束缚、中毒或寄生任意异常状态 (森罗华尔兹): one of them.
  r.take(new RegExp(`[，；]?若只命中(\\d+)次，?(?:则)?令对方进入((?:${ST})(?:[、或](?:${ST}))+)任意异常状态`), (m) => {
    const pool = m[2].split(/[、或]/).map(statusOf);
    e.statuses.push({ name: pool[0], pickOf: pool, chance: 100, cond: { hitsIn: [num(m[1]), num(m[1])] } });
  });
  // 一定概率自己进入异常状态并回复150体力 (超岩破碎): one roll for both (30%).
  r.take(/(?:一定|(\d+)%)概率(?:自己|自身)进入异常状态并回复(\d+)点?体力值?/, (m) => void (e.selfBad = { chance: m[1] ? num(m[1]) : 30, heal: num(m[2]) }));
  // 每回合提升全属性数值20%，最多提升60% (★龙血沸腾).
  r.take(/每回合提升全属性数值(\d+)%，?最多提升(\d+)%/, (m) => {
    const g = num(m[1]) / 100;
    e.timed.push({ who: "self", kind: "statmult", turns: turnsOf(r.d, 3), stats: [...FIVE_STATS], mult: 1 + g, grow: g, max: 1 + num(m[2]) / 100 });
  });
  // 本回合反弹所有伤害，使用越多成功概率越低 君芒圣域中反弹伤害翻倍 (王·盾).
  r.take(/本回合反弹所有伤害，?使用越多成功概率越低(?:[，；\s]*([^，。、；\s＿]{2})圣域中，?反弹伤害翻倍)?/, (m) => {
    e.fade = true;
    if (!m[1]) return void e.timed.push({ who: "self", kind: "reflect", turns: 1, phys: 1, spec: 1 });
    e.timed.push({ who: "self", kind: "reflect", turns: 1, phys: 1, spec: 1, placeIf: { not: { field: m[1] } } }, { who: "self", kind: "reflect", turns: 1, phys: 2, spec: 2, placeIf: { field: m[1] } });
  });
  // 50%概率本回合无视所有攻击 … 幻灵圣域中无视攻击一定概率提升20% (死神之触).
  r.take(/(\d+)%概率本回合无视所有攻击/, (m) => {
    e.protect = true;
    e.protectChance = num(m[1]);
  });
  r.take(/[，；\s]*([^，。、；\s＿]{2})圣域中，?无视攻击(?:一定)?概率提升(\d+)%/, (m) => void (e.protectChanceIf = { cond: { field: m[1] }, add: num(m[2]) }));
  r.take(/每回合(?:自己|自身)回复(\d+)点体力，持续(\d+)回合/, (m) => void e.timed.push({ who: "self", kind: "regen", turns: num(m[2]), n: num(m[1]) }));
  // 若对方体力值大于我方则再清空对方持续技能效果 (超神道化).
  r.take(/[，；]?若对方体力值?大于我方，?则再?清空对方(?:身上)?持续技能效果/, () => {
    e.clearFoeTimed = true;
    e.clearFoeTimedIf = { foeHpMore: true };
  });
  // 在天启神界中，保护自身属性和免疫异常状态3回合 (超神道化): while its 超奥义's space is out.
  r.take(new RegExp(`[，；]?在(${SPACES})中，?自己属性能力等级不能被削弱和不会陷入异常状态(\\d+)回合`), (m) => {
    const turns = num(m[2]), placeIf: Cond = { mark: m[1] };
    e.timed.push({ who: "self", kind: "guard", turns, placeIf }, { who: "self", kind: "nostatus", turns, placeIf });
  });
  // 在冥想空间中3回合内均有50%概率再清空1次 (惊雷净世).
  r.take(new RegExp(`[，；]?在(${SPACES})中，?(\\d+)回合内均有(\\d+)%概率再清空(?:1|一)次`), (m) =>
    void e.timed.push({ who: "self", kind: "stateEachTurn", turns: num(m[2]), chance: num(m[3]), placeIf: { mark: m[1] }, then: { ...none(), clearFoeUps: { chance: 100 } } }));
  // 在冥想空间中再提升自身特攻、命中和速度1级 (永垂不朽).
  r.take(new RegExp(`[，；]?在(${SPACES})中，?再提升(?:自身|自己)(${STAT_LIST})(?:等级)?各?(\\d+)级`), (m) =>
    void e.stages.push({ self: true, stats: statsOf(m[2]), delta: num(m[3]), chance: 100, cond: { mark: m[1] } }));
  // 下回合使用超电系(攻击)技能威力翻倍 (机甲巨兽) / 下回合提升属性等级时提升效果翻倍 (逸仙剑·银河).
  r.take(/[，；]?下回合使用(超?[^，。、；\s＿系]{1,3})系(?:攻击)?技能威力翻倍/, (m) => {
    if (ATTRS[m[1]] === undefined) return false;
    e.timed.push({ who: "self", kind: "power", turns: 2, mult: 2, attr: ATTRS[m[1]] });
  });
  r.take(/[，；]?下回合提升属性等级时提升效果翻倍/, () => void e.timed.push({ who: "self", kind: "upsTwice", turns: 2 }));
  // 战王圣域中锁定时间内自己提升属性效果翻倍 (天阳神域): for the rounds of its lock.
  r.take(/[，；]?([^，。、；\s＿]{2})圣域中，?锁定时间内(?:自己|自身)提升属性效果翻倍/, (m) => void e.timed.push({ who: "self", kind: "upsTwice", turns: turnsOf(r.d, 2), placeIf: { field: m[1] } }));
  // 4回合内倒置自身负面属性并回复400点体力值 (永垂不朽): each round's end.
  r.take(/(\d+)回合内倒置(?:自身|自己)负面属性并回复(\d+)点体力值?/, (m) =>
    void e.timed.push({ who: "self", kind: "stateEachTurn", turns: num(m[1]), chance: 100, then: { ...none(), invert: { self: "down" }, healFlat: num(m[2]) } }));
  // 在极龙斗场中暴击则吸取效果翻倍 (灼曜龙拳).
  r.take(new RegExp(`[，；]?在(${SPACES})中，?暴击则吸取效果翻倍`), (m) => {
    const cond: Cond = { all: [{ mark: m[1] }, { crit: true }] };
    after.push((x) => void (x.stealStages && (x.stealStages.doubleIf = cond)));
  });
  // 在极龙斗场中使用后4回合每次攻击则提升命中或速度1级，每次受到攻击则提升命中或速度1级 (极限斗士).
  r.take(new RegExp(`[，；]?在(${SPACES})中，?使用后(\\d+)回合每次攻击，?则提升(${STAT_RE})或(${STAT_RE})(\\d+)级，?每次受到攻击，?则提升(${STAT_RE})或(${STAT_RE})(\\d+)级`), (m) => {
    const turns = num(m[2]), placeIf: Cond = { mark: m[1] };
    e.timed.push(
      { who: "self", kind: "onhit", turns, chance: 100, stats: [...statsOf(m[3]), ...statsOf(m[4])], pick: 1, delta: num(m[5]), selfStage: true, placeIf },
      { who: "self", kind: "onhurt", turns, chance: 100, stats: [...statsOf(m[6]), ...statsOf(m[7])], pick: 1, delta: num(m[8]), selfStage: true, placeIf },
    );
  });
  // 在元素领域中4回合内每次受到伤害超过500则提升自身双防各1级 (盛世修真).
  r.take(new RegExp(`[，；]?在(${SPACES})中，?(\\d+)回合内每次受到伤害超过(\\d+)，?则提升(?:自身|自己)(${STAT_LIST})各?(\\d+)级`), (m) =>
    void e.timed.push({ who: "self", kind: "onhurt", turns: num(m[2]), chance: 100, minLost: num(m[3]), stats: statsOf(m[4]), delta: num(m[5]), selfStage: true, placeIf: { mark: m[1] } }));
  // 当对方惊醒时候吸取对方全技能PP3点 (魔念入梦): the PP the readers take, then (not at once) / 在邪念幻境中睡眠概率翻倍.
  r.take(/[，；]?当对方(?:惊醒|醒来)时候?，?(?=吸取对方全技能PP\d+点|＿)/, () => {
    after.push((x) => {
      if (!x.ppRange) return;
      x.timed.push({ who: "self", kind: "statusEnd", turns: 99, status: "睡眠", onOther: true, then: { ...none(), ppRange: x.ppRange } });
      x.ppRange = undefined;
    });
  });
  r.take(new RegExp(`[，；]?在(${SPACES})中，?(${ST})概率翻倍`), (m) => {
    const name = statusOf(m[2]), cond: Cond = { mark: m[1] };
    after.push((x) => {
      for (const y of x.statuses) if (y.name === name && y.chance < 100) y.doubleIf = cond;
    });
  });
  // 冰冻效果消失时扣除所有PP值 (★霜刃).
  r.take(new RegExp(`[，；]?(${ST})效果消失时扣除所有PP值?`), (m) =>
    void e.timed.push({ who: "self", kind: "statusEnd", turns: 99, status: statusOf(m[1]), onOther: true, then: { ...none(), ppRange: { a: 999, b: 999, chance: 100 } } }));
  // 立刻进入2回合睡眠，睡眠解除时回复所有体力值并提升全属性1级 (冥想).
  r.take(new RegExp(`立刻进入(\\d+)回合(睡眠)，?(?:睡眠)?解除时回复所有体力值?并提升(?:自身|自己)?(${STAT_LIST})(?:等级)?(\\d+)级`), (m) => {
    e.sleepAfter = num(m[1]);
    e.timed.push({ who: "self", kind: "statusEnd", turns: 99, status: "睡眠", then: { ...none(), healFull: true, stages: [{ self: true, stats: statsOf(m[3]), delta: num(m[4]), chance: 100 }] } });
  });
  // 对方混乱解除时回复我方最大体力值30% (胜利微笑).
  r.take(new RegExp(`[，；]?对方(${ST})解除时回复(?:我方|自身|自己)最大体力值?(?:的)?(\\d+%)`), (m) =>
    void e.timed.push({ who: "self", kind: "statusEnd", turns: 99, status: statusOf(m[1]), onOther: true, then: { ...none(), healAfter: { f: frac(m[2]), chance: 100 } } }));
  // 开始感应不会陷入异常状态2回合，感应结束后保护属性4回合并提升自身暴击2~4级 (灵光感应).
  r.take(new RegExp(`开始感应，?不会陷入异常状态(\\d+)回合，?感应结束后自己属性能力等级不能被削弱(\\d+)回合并提升(?:自身|自己)(${STAT_LIST})(\\d+)~(\\d+)级`), (m) => {
    const n = num(m[1]);
    e.timed.push({ who: "self", kind: "nostatus", turns: n }, { who: "self", kind: "later", turns: n, then: { ...none(), timed: [{ who: "self", kind: "guard", turns: num(m[2]) }], stages: [{ self: true, stats: statsOf(m[3]), delta: num(m[4]), deltaMax: num(m[5]), chance: 100 }] } });
  });
  // 幻灵圣域中效果结束时回复自己一定体力值 (幻灵意志): at the end of its rounds, in the field (1/4).
  r.take(/[，；]?([^，。、；\s＿]{2})圣域中，?效果结束时回复(?:自己|自身)一定体力值?/, (m) => {
    const cond: Cond = { field: m[1] };
    after.push((x) => {
      const h = x.timed.find((y) => y.kind === "hold");
      if (h) x.timed.push({ who: "self", kind: "later", turns: h.turns, when: cond, then: { ...none(), healAfter: { f: 0.25, chance: 100 } } });
    });
  });
  // 3回合内提升我方全体抗性30%并且回复体力时获得回复值一半的护盾，效果结束时提升自身命中1级 (幻影境地).
  r.take(new RegExp(`(\\d+)回合内提升我方全体抗性(\\d+)%并且回复体力时获得回复值一半的护盾，?效果结束时提升(?:自身|自己)(${STAT_LIST})(?:等级)?(\\d+)级`), (m) => {
    const turns = num(m[1]), f = 1 - num(m[2]) / 100;
    e.timed.push({ who: "self", kind: "screen", turns, phys: f, spec: f }, { who: "self", kind: "onheal", turns, chance: 100, f: 0.5 }, { who: "self", kind: "later", turns, then: { ...none(), stages: [{ self: true, stats: statsOf(m[3]), delta: num(m[4]), chance: 100 }] } });
  });
  // 3回合内，不会陷入异常状态并回合末回复一定体力值；3回合后触发技能神峰壁垒 (气旋山河): 1/8 each round.
  r.take(/(\d+)回合内，?不会陷入异常状态并回合末回复一定体力值?[；，]?(\d+)回合后触发(?:技能)?([^，。；、\s＿]+)/, (m) => {
    const then = namedG(m[3]);
    if (!then) return false;
    const turns = num(m[1]);
    e.timed.push({ who: "self", kind: "nostatus", turns }, { who: "self", kind: "regen", turns, f: 1 / 8 }, { who: "self", kind: "later", turns: num(m[2]), then });
  });
  // 下回合若出手时未受到伤害则回复自身最大体力值的40% (逸仙剑·轩辕).
  r.take(/下回合若出手时未受到伤害，?则回复(?:自身|自己)最大体力值的?(\d+%)/, (m) =>
    void e.timed.push({ who: "self", kind: "atAct", turns: 2, when: { hurt: false }, then: { ...none(), healAfter: { f: frac(m[1]), chance: 100 } } }));
  // 下回合击败对方提升自己全属性1级并回复400体力值 (战神烈阳).
  r.take(new RegExp(`[，；]?下回合击败对方，?则?提升(?:自己|自身)(${STAT_LIST})(?:等级)?(\\d+)级并回复(\\d+)点?体力值?`), (m) =>
    void e.timed.push({ who: "self", kind: "nextHit", turns: 2, when: { killed: true }, then: { ...none(), stages: [{ self: true, stats: statsOf(m[1]), delta: num(m[2]), chance: 100 }], healFlat: num(m[3]) } }));
  // 下回合造成伤害为偶数则5回合内保护属性并回复15%的最大体力值 (逸仙剑·金月).
  r.take(/[，；]?下回合造成伤害为偶数，?则(\d+)回合内自己属性能力等级不能被削弱并回复(\d+%)的?最大体力值?/, (m) =>
    void e.timed.push({ who: "self", kind: "nextHit", turns: 2, when: { dmgEven: true }, then: { ...none(), timed: [{ who: "self", kind: "guard", turns: num(m[1]) }], healAfter: { f: frac(m[2]), chance: 100 } } }));
  // 下回合攻击伤害的一半转化成护盾抵挡伤害 (夜庭思).
  r.take(/[，；]?下回合攻击伤害的?一半转化成护盾抵挡伤害/, () => void e.timed.push({ who: "self", kind: "nextHit", turns: 2, shieldDmg: 0.5 }));
  // 下回合使用技能超神罗鬼斧效果中的概率翻倍 (神罗爆发) / 下回合效果使技能A和B效果中的概率翻倍 (逸仙剑·侠客).
  r.take(/[，；]?下回合(?:效果)?(?:使用技能|使技能)([^，。；、\s＿]+?)(?:和([^，。；、\s＿]+?))?效果中的?概率翻倍/, (m) =>
    void e.timed.push({ who: "self", kind: "chanceUp", turns: 2, mark: [m[1], m[2]].filter(Boolean).join("|") }));
  // 下1回合使用泡泡连环技能可额外提升攻击次数5次 (蓄势待发).
  r.take(/[，；]?下(?:1|一)?回合使用([^，。；、\s＿]+?)技能可额外提升攻击次数(\d+)次/, (m) => void e.timed.push({ who: "self", kind: "nextUse", turns: 2, mark: m[1], addHits: num(m[2]) }));
  // 本回合所受伤害高于450则下回合伤害抵抗能力提升99% (万寿无疆).
  r.take(/本回合所受伤害高于(\d+)，?则下回合伤害抵抗能力提升(\d+)%/, (m) => {
    const f = 1 - num(m[2]) / 100;
    e.timed.push({ who: "self", kind: "stateEachTurn", turns: 1, chance: 100, when: { takenOver: num(m[1]) }, then: { ...none(), timed: [{ who: "self", kind: "screen", turns: 2, phys: f, spec: f }] } });
  });
  // 若本回合受到伤害超过400则回合末再提升双防各1级并触发技能碧水涤尘 (碧海凝波).
  r.take(new RegExp(`[，；]?若本回合受到伤害超过(\\d+)，?则回合末再?提升(?:自身|自己)?(${STAT_LIST})各?(\\d+)级并触发(?:技能)?([^，。；、\\s＿]+)`), (m) => {
    const sub = namedG(m[4]);
    if (!sub) return false;
    const then = { ...sub, stages: [{ self: true, stats: statsOf(m[2]), delta: num(m[3]), chance: 100 }, ...sub.stages] };
    e.timed.push({ who: "self", kind: "stateEachTurn", turns: 1, chance: 100, when: { takenOver: num(m[1]) }, then });
  });
  // 若回合末体力值少于60%则触发技能凝神剑技 (疾风横空): each of its rounds.
  r.take(/[，；]?若回合末体力值?少于(\d+%)，?则触发(?:技能)?([^，。；、\s＿]+)/, (m) => {
    const then = namedG(m[2]);
    if (!then) return false;
    e.timed.push({ who: "self", kind: "stateEachTurn", turns: turnsOf(r.d, 3), chance: 100, when: { selfHpBelow: frac(m[1]) }, then });
  });
  // 回复自身50%的已损失体力值，若使用时自身体力值低于400点则回合末再触发1次效果 (春沐之心).
  r.take(/回复(?:自身|自己)(\d+%)的已损失体力值?/, (m) => void (e.healLost = frac(m[1])));
  r.take(/[，；]?若使用时(?:自身|自己)体力值?低于(\d+)点，?则回合末再触发(?:1|一)次效果/, (m) => {
    const n = num(m[1]);
    after.push((x) => {
      const up = selfUp(x);
      x.timed.push({ who: "self", kind: "stateEachTurn", turns: 1, chance: 100, when: { useHpUnder: n }, then: { ...none(), stages: up ? [{ ...up }] : [], ...(x.healLost ? { healLost: x.healLost } : {}) } });
    });
  });
  // 提升自身150点攻击基础数值并回复自身已损失体力值35%；若回合末自身体力值低于最大体力值50%则再触发影劫杀效果.
  r.take(new RegExp(`提升(?:自身|自己)(\\d+)点(${STAT_RE})基础数值并回复(?:自身|自己)已损失体力值(\\d+)%[；，]?若回合末(?:自身|自己)体力值?低于最大体力值(\\d+)%，?则再触发[^，。；、\\s＿]+?效果`), (m) => {
    const statPts = [{ who: "self" as const, stats: statsOf(m[2]), n: num(m[1]) }];
    e.statPts = statPts;
    e.healLost = num(m[3]) / 100;
    e.timed.push({ who: "self", kind: "stateEachTurn", turns: 1, chance: 100, when: { selfHpBelow: num(m[4]) / 100 }, then: { ...none(), statPts, healLost: e.healLost } });
  });
  // 回复指定友方目标1/3体力，若目标被攻击则回合末额外触发1次 (超光祝福): in a team battle the teammate chosen.
  r.take(/回复指定友方目标(\d+\/\d+|\d+%)体力值?，?若目标被攻击，?则回合末(?:额外)?触发(?:1|一)次/, (m) => {
    const f = frac(m[1]);
    e.healAfter = { f, chance: 100 };
    e.timed.push({ who: "self", kind: "stateEachTurn", turns: 1, chance: 100, when: { hurt: true }, then: { ...none(), healAfter: { f, chance: 100 } } });
  });
  // 削弱全场双攻数值50% (命运之力) / 75%概率扣除对方500点体力值，25%概率回复对方500点体力值 (虚冥捉弄).
  r.take(new RegExp(`削弱全场(${STAT_LIST})数值(\\d+)%`), (m) => void (e.valueCutAll = { stats: statsOf(m[1]), f: num(m[2]) / 100 }));
  r.take(/(\d+)%概率扣除对方(\d+)点体力值，?(\d+)%概率回复对方(\d+)点体力值/, (m) => void (e.gambleHp = { n: num(m[2]), chance: num(m[1]) }));
  // 清空全场提升的属性等级和所有持续技能效果 (耀光重生) / 重置全场持续技能效果和属性等级并令全场非超暗黑亚比本回合混乱 (无间混沌).
  r.take(/清空全场提升的属性等级和所有持续技能效果/, () => {
    e.clearBothUps = true;
    e.clearAllTimed = true;
  });
  r.take(new RegExp(`重置全场持续技能效果和属性等级并令全场非(超?[^，。、；\\s＿系]{1,3}?)(?:系)?亚比本回合(${ST})`), (m) => {
    const attr = ATTRS[m[1]];
    if (attr === undefined) return false;
    e.clearAllTimed = true;
    e.resetFoe = true;
    e.resetSelf = true;
    e.statuses.push({ name: statusOf(m[2]), chance: 100, turns: [1, 1], cond: { not: { foeAttr: attr } } });
  });

  // ---- batch H
  const MKH = "[^，。；、\\s＿]{1,6}?(?:之印|印记|标记)";
  // What a skill named does (触发技能X的效果), after the blow, by a chance, when cond holds.
  const trig = (n: string, cond: Cond | undefined, chance = 100): boolean => {
    const sub = namedG(n.replace(/(?:的)?(?:技能)?效果$/, ""));
    if (!sub) return false;
    (e.trigger ??= []).push({ ...(cond ? { cond } : {}), chance, then: sub });
    return true;
  };
  // 使用后束缚自己4回合，4回合内延缓自己受到的所有伤害；4回合后回合结束时将自己承受的总伤害直接扣除当前体力 (神谕盾).
  r.take(new RegExp(`使用后(${ST})自己(\\d+)回合，?(\\d+)回合内延缓自己受到的所有伤害；?\\3回合后回合结束时将自己承受的总伤害直接扣除当前体力`), (m) => {
    const n = num(m[2]);
    e.statuses.push({ name: statusOf(m[1]), chance: 100, self: true, turns: [n, n] });
    e.timed.push({ who: "self", kind: "delay", turns: num(m[3]) });
  });
  // 若暴击则临时提升自己全属性等级2级持续3回合且2回合内属性不可被削弱 (紫·炎).
  r.take(new RegExp(`[，；]?若暴击，?则临时提升(?:自己|自身)(${STAT_LIST})(?:等级)?(\\d+)级持续(\\d+)回合且(\\d+)回合内属性不可被削弱`), (m) => {
    const cond: Cond = { crit: true };
    e.stages.push({ self: true, stats: statsOf(m[1]), delta: num(m[2]), chance: 100, cond, turns: num(m[3]) });
    e.timed.push({ who: "self", kind: "guard", turns: num(m[4]), placeIf: cond });
  });
  // 若击败带有业火标记的目标，则下回合攻击令对方获得1层业火标记 (灵爆).
  r.take(new RegExp(`[，；]?若击败带有(${MKH})的目标，?则下回合攻击令对方获得(\\d+)层\\1`), (m) =>
    void e.timed.push({ who: "self", kind: "nextHit", turns: 2, placeIf: { all: [{ killed: true }, { foeMark: m[1] }] }, then: { ...none(), stacks: [{ who: "foe", name: m[1], n: num(m[2]) }] } }));
  // 剑心圣域中对方攻击无效时提升自己特攻和暴击1级 (剑灵幻无壁): when its 光影神盾 stops a blow.
  r.take(new RegExp(`[，；。\\s]*([^，。、；\\s＿]{2})圣域中，?对方攻击无效时提升(?:自己|自身)(${STAT_LIST})(?:等级)?各?(\\d+)级`), (m) => {
    const then: SkillEffects = { ...none(), stages: [{ self: true, stats: statsOf(m[2]), delta: num(m[3]), chance: 100 }] };
    const when: Cond = { field: m[1] };
    after.push((x) => {
      for (const y of x.timed) if (y.kind === "blockHits") Object.assign(y, { then, when });
    });
  });
  // 自己与对方双防等级比值越大则伤害越大 (幻灵灭流咒): the 比值 reader's; 幻灵圣域中附带固伤提升至1.5倍.
  r.take(/自己与对方(?=(?:双防|双攻|防御|特防|攻击|特攻|速度)等级比值)/, () => undefined);
  r.take(/[，；\s]*([^，。、；\s＿]{2})圣域中，?附带固伤提升至(\d+(?:\.\d+)?)倍/, (m) => void (e.fixedMultIf = { cond: { field: m[1] }, mult: Number(m[2]) }));
  // 命中20%概率令对方停止行动2回合，每次使用概率提升10%，令对方停止行动后概率重置 君芒圣域中每次使用概率提升15% (天·斩).
  r.take(/(?:命中)?(\d+)%概率令对方停止行动(\d+)回合，?每次使用一定概率提升(\d+)%，?令对方停止行动后概率重置(?:[，；\s]*([^，。、；\s＿]{2})圣域中，?每次使用一定概率提升(\d+)%)?/, (m) => {
    const n = num(m[2]);
    e.statuses.push({ name: "害怕", chance: num(m[1]), turns: [n, n], growBy: num(m[3]), ...(m[4] ? { growIf: { cond: { field: m[4] }, n: num(m[5]) } } : {}) });
  });
  // 附加固定伤害，对方双防等级越高伤害越高 (狮王之戟): the other's levels.
  r.take(new RegExp(`(?:若)?对方(${STAT_LIST})等级越高，?(?:则)?伤害越高`), (m) =>
    void (e.scale ??= []).push({ by: { kind: "stage", who: "foe", stats: statsOf(m[1]) }, up: true, on: "power", inc: true }));
  // 命中后额外扣除对方一定固定体力值 (万物之力: 100, as 附加固定伤害), 森罗圣域中一定概率额外再扣除1次固定体力值 (50%).
  r.take(/(?:命中后)?(?:额外)?扣除对方一定固定体力值/, () => void (e.fixed = 100));
  r.take(/[，；\s]*([^，。、；\s＿]{2})圣域中，?一定概率(?:额外)?再扣除(?:1|一)次固定体力值/, (m) => void (e.powerIf ??= []).push({ cond: { field: m[1] }, add: 100, chance: 50 }));
  // 万王圣域中首次命中已被麻痹的目标削弱对方防御数值40% (雷镇山河).
  r.take(new RegExp(`[，；\\s]*([^，。、；\\s＿]{2})圣域中，?首次命中已被(${ST})的目标(?:削弱|降低)对方(${STAT_LIST})数值(\\d+)%`), (m) =>
    void e.timed.push({ who: "foe", kind: "statmult", turns: 99, stats: statsOf(m[3]).filter((k) => FIVE_STATS.includes(k)), mult: 1 - num(m[4]) / 100, placeIf: { all: [{ field: m[1] }, { foeStatus: statusOf(m[2]) }] } }));
  // 50%概率重置对方属性 (圣王裁决); 万王圣域中成功触发逼退效果则提升自己攻击和暴击2级.
  r.take(/(\d+)%概率重置对方属性(?!能力|等级)/, (m) => {
    e.resetFoe = true;
    e.resetFoeChance = num(m[1]);
  });
  r.take(new RegExp(`[，；\\s]*([^，。、；\\s＿]{2})圣域中，?成功触发逼退效果，?则提升(?:自己|自身)(${STAT_LIST})(?:等级)?各?(\\d+)级`), (m) => {
    const stats = statsOf(m[2]), delta = num(m[3]);
    after.push((x) => void x.stages.push({ self: true, stats, delta, chance: 100, cond: { all: [{ field: m[1] }, ...(x.forceSwitchIf ? [x.forceSwitchIf] : [])] } }));
  });
  // 2回合内全场亚比受到的伤害20%转化为自己体力值 (神照之域) / 双方停止行动2回合，全场造成的伤害的2倍转化为自己体力值 (镇魔焰).
  r.take(/(\d+)回合内全场亚比受到的伤害(\d+%)转化为(?:自己|自身)体力值?/, (m) => void e.timed.push({ who: "self", kind: "siphon", turns: num(m[1]), f: frac(m[2]) }));
  r.take(/双方停止行动(\d+)回合，?全场造成的伤害的(\d+)倍转化为(?:自己|自身)体力值?/, (m) => {
    const n = num(m[1]);
    e.statuses.push({ name: "害怕", chance: 100, turns: [n, n] }, { name: "害怕", chance: 100, turns: [n, n], self: true });
    e.timed.push({ who: "self", kind: "siphon", turns: n + 1, f: num(m[2]) });
  });
  // 5回合内双方亚比每回合减去自身最大体力值的1/16，对部分系别无效；土系亚比特防提升为1.5倍 (时之沙漏): 土系 not hurt.
  r.take(new RegExp(`(\\d+)回合内双方亚比每回合减去自身最大体力值的(\\d+\\/\\d+)，?对部分系别无效；?(超?[^，。、；\\s＿系]{1,3})系亚比(${STAT_LIST})提升为(\\d+(?:\\.\\d+)?)倍`), (m) => {
    const attr = ATTRS[m[3]];
    if (attr === undefined) return false;
    const turns = num(m[1]), stats = statsOf(m[4]), mult = Number(m[5]);
    e.timed.push({ who: "both", kind: "dot", turns, f: frac(m[2]), attr }, { who: "self", kind: "statmult", turns, stats, mult, placeIf: { selfAttr: attr } }, { who: "foe", kind: "statmult", turns, stats, mult, placeIf: { foeAttr: attr } });
  });
  // 若对方所有PP值为0则扣除对方所有体力值 (暗尘弥散).
  r.take(/[，；]?若对方所有PP值为0，?则扣除对方所有体力值/, () => void after.push((x) => x.timed.forEach((y) => y.kind === "ppdrain" && (y.zeroKill = true))));
  // 连续攻击对方4回合，造成伤害值200%回复自己，每回合回复比例减半，命中则伤害加倍 (焚灵狂焰).
  r.take(/连续攻击对方(\d+)回合，?造成伤害值?的?(\d+)%回复(?:自己|自身)，?每回合回复比例减半，?命中则伤害加倍/, (m) => {
    e.rollout = { turns: num(m[1]) };
    e.drain = num(m[2]) / 100;
    e.drainHalves = true;
  });
  // 每次受到攻击抵挡100点伤害值并有一定概率令对方被秒杀，持续6回合 (月光圣盾): 10% (RECONSTRUCTED).
  r.take(/每次受到攻击抵挡(\d+)点伤害值?并?有?一定概率令对方被秒杀，?持续(\d+)回合/, (m) => {
    const turns = num(m[2]);
    e.timed.push({ who: "self", kind: "cut", turns, n: num(m[1]) }, { who: "self", kind: "onhurt", turns, chance: 10, ko: true });
  });
  // 每回合令对方烧伤并30%概率重生，持续5回合 (远古意志): a fall it would not survive, by the chance, all its 体力 back.
  r.take(/并(\d+)%概率重生/, (m) => void e.timed.push({ who: "self", kind: "onfatal", turns: turnsOf(r.d, 5), chance: num(m[1]), then: { ...none(), healFull: true } }));
  // 提升伤害抵抗能力20%并每回合回复100点体力值，效果持续回合内受到攻击则叠加效果并延长效果1回合，持续3回合 (冥王霸体).
  r.take(/提升伤害抵抗能力(\d+)%并每回合回复(\d+)点体力值?，?效果持续回合内受到攻击，?则叠加效果并延长效果(\d+)回合，?持续(\d+)回合/, (m) => {
    const f = 1 - num(m[1]) / 100, n = num(m[2]), turns = num(m[4]);
    e.timed.push({ who: "self", kind: "screen", turns, phys: f, spec: f, mult: f }, { who: "self", kind: "regen", turns, n, add: n }, { who: "self", kind: "onhurt", turns, chance: 100, extendAll: num(m[3]), stackUp: true });
  });
  // 锁定全场属性3回合，每次受到攻击则延长效果1回合 (圣洁躯体).
  r.take(/锁定全场属性(?:等级)?(\d+)回合，?每次受到攻击，?则延长效果(\d+)回合/, (m) => {
    const turns = num(m[1]);
    e.timed.push({ who: "both", kind: "lockStages", turns }, { who: "self", kind: "onhurt", turns, chance: 100, extendAll: num(m[2]) });
  });
  // 风暴 (龙魂佑, 暴风之翼, 蚀魂之风, 圣·羽): 给对方全场加上风暴易伤效果 — the other in the state 风暴 (5 rounds, RECONSTRUCTED).
  r.take(/给对方(?:全场)?加上风暴易伤效果/, () => void e.timed.push({ who: "foe", kind: "state", turns: 5, mark: "风暴" }));
  r.take(/无视具有风暴效果的目标(\d+)%的(?:防御|特防)值?/, (m) => void (e.ignoreDefPart = { chance: 100, f: num(m[1]) / 100, cond: { foeState: "风暴" } }));
  r.take(/[，；]?带有风暴效果的目标体力(?:值)?低于(\d+)，?则直接死亡/, (m) => void e.timed.push({ who: "foe", kind: "reaper", turns: turnsOf(r.d, 10), chance: 100, killUnder: num(m[1]), whileState: "风暴" }));
  r.take(/[，；]?对有风暴效果的目标连续使用威力叠加，?最多叠加(\d+)次/, (m) => void (e.streakPower = { cond: { foeState: "风暴" }, max: num(m[1]) }));
  // 若伤害超过1500则额外吸取对方全属性1级和400体力值 (绝迹寒冬).
  r.take(new RegExp(`[，；]?若伤害超过(\\d+)，?则(?:额外)?吸取对方(${STAT_LIST})(\\d+)级和(\\d+)点?体力值?`), (m) => {
    const n = num(m[1]);
    e.stealStages = { stats: statsOf(m[2]), delta: num(m[3]), minDmg: n };
    e.stealHp = { n: num(m[4]), cond: { dmgOver: n } };
  });
  // 命中后3回合不会陷入异常状态，属性被削弱则削弱对方全属性1级 (剑影无痕).
  r.take(new RegExp(`[，；]?属性被削弱，?则(?:削弱|降低)对方(${STAT_LIST})(\\d+)级`), (m) =>
    void e.timed.push({ who: "self", kind: "onlowered", turns: turnsOf(r.d, 3), then: { ...none(), stages: [{ self: false, stats: statsOf(m[1]), delta: -num(m[2]), chance: 100 }] } }));
  // 4回合内概率免疫超上古系以外技能 (星神之域): half the blows (RECONSTRUCTED).
  r.take(/(\d+)回合内(?:一定)?概率免疫(超?[^，。、；\s＿系]{1,3})系以外(?:的)?技能/, (m) => {
    if (ATTRS[m[2]] === undefined) return false;
    e.timed.push({ who: "self", kind: "dodge", turns: num(m[1]), phys: 50, spec: 50, dodgeNotAttr: ATTRS[m[2]] });
  });
  // 创造出500点体力的超岩壁，超岩壁存在时可吸收50%的伤害 (超岩壁).
  r.take(/创造出(\d+)点体力的([^，。；、\s＿]{2,4})，?\2存在时可吸收(\d+)%的?伤害/, (m) => void (e.makeShield = { kind: "n", n: num(m[1]), part: num(m[3]) / 100 }));
  // 出手时未受伤害则威力翻倍并触发炽火令效果 (无极炎).
  r.take(/[，；]?出手时未受伤害，?则威力翻倍并触发(?:技能)?([^，。；、\s＿]+)/, (m) => {
    const cond: Cond = { hurt: false };
    if (!trig(m[1], cond)) return false;
    (e.powerIf ??= []).push({ cond, mult: 2 });
  });
  // 停止行动2回合，2回合后提升自己全属性3级，停止期间体力低于1/2则触发技能金龙乾坤 (龙傲众生).
  r.take(/^停止行动(\d+)回合，?(?=\d+回合后)/, (m) => {
    e.recharge = true;
    e.rechargeTurns = num(m[1]);
  });
  r.take(/[，；]?停止期间体力(?:值)?低于(1\/2|一半|\d+%)，?则触发(?:技能)?([^，。；、\s＿]+)/, (m) => {
    const then = namedG(m[2].replace(/(?:的)?(?:技能)?效果$/, ""));
    if (!then) return false;
    e.timed.push({ who: "self", kind: "onhurt", turns: (e.rechargeTurns ?? 2) + 1, chance: 100, once: true, when: { selfHpBelow: frac(m[1]) }, then });
  });
  // 2回合内当对方回复体力值时自身制造1个等量护盾抵挡攻击；护盾效果可叠加，护盾被击破时提升自身闪避外全属性1级 (镇世神光).
  r.take(new RegExp(`(\\d+)回合内当对方回复体力值时(?:自身|自己)制造(?:1|一)个等量护盾抵挡攻击；?护盾效果可叠加，?护盾被击破时提升(?:自身|自己)(${STAT_LIST})(?:等级)?(\\d+)级`), (m) => {
    const turns = num(m[1]);
    e.timed.push({ who: "foe", kind: "onheal", turns, chance: 100, f: 1, shieldOther: true }, { who: "self", kind: "onbreak", turns, stats: statsOf(m[2]), delta: num(m[3]) });
  });
  // 使用时和回合末分别提升自身速度1级并饮血回复自己体力，体力越低效果越强 (饮血回天): 1/8 (RECONSTRUCTED), more when low.
  r.take(new RegExp(`使用时和回合末分别提升(?:自身|自己)(${STAT_LIST})(\\d+)级并饮血回复(?:自己|自身)体力，?体力越低效果越强`), (m) => {
    const up: StageChange = { self: true, stats: statsOf(m[1]), delta: num(m[2]), chance: 100 };
    e.stages.push(up);
    e.healAfter = { f: 1 / 8, chance: 100 };
    e.timed.push({ who: "self", kind: "stateEachTurn", turns: 1, chance: 100, then: { ...none(), stages: [{ ...up }], healAfter: { f: 1 / 8, chance: 100 } } });
    (e.scale ??= []).push({ by: { kind: "hp", who: "self" }, up: false, on: "heal", inc: true });
  });
  // 并本回合锁定对方属性等级或提升自身速度1~2级 (影幻交织).
  r.take(new RegExp(`并本回合锁定对方属性等级或提升(?:自身|自己)(${STAT_LIST})(\\d+)~(\\d+)级`), (m) =>
    void e.stages.push({ self: true, stats: statsOf(m[1]), delta: num(m[2]), deltaMax: num(m[3]), chance: 100, orTimed: { who: "foe", kind: "lockStages", turns: 1 } }));
  // 坚甲能量 (巨浪之力, 神海漫游, 深海制霸): a mark of points.
  r.take(/(\d+)回合内每回合受到攻击，?则回合末提升(?:自身|自己)([^，。；、\s＿]{2,4}能量)(\d+)点/, (m) => void e.timed.push({ who: "self", kind: "hurtStack", turns: num(m[1]), mark: m[2], n: num(m[3]) }));
  r.take(new RegExp(`提升(?:自身|自己)(${STAT_LIST})中任意属性共(\\d+)级`), (m) => void e.stages.push({ self: true, stats: statsOf(m[1]), delta: 1, chance: 100, spread: num(m[2]) }));
  r.take(/(\d+)回合内每次攻击回复与([^，。；、\s＿]{2,4}能量)等量的体力值?/, (m) => void e.timed.push({ who: "self", kind: "onhit", turns: num(m[1]), chance: 100, healMark: m[2] }));
  r.take(/[，；]?若暴击，?则消耗所有([^，。；、\s＿]{2,4}能量)爆发额外固伤/, (m) => void (e.stackFixed = { name: m[1] }));
  // 锁定自身当前体力值3回合 (仁王圣盾): no blow takes it, no heal gives it; 每次使用成功则获得一层仁王盾.
  r.take(/锁定(?:自身|自己)当前体力值(\d+)回合/, (m) => {
    const turns = num(m[1]);
    e.timed.push({ who: "self", kind: "untouchable", turns }, { who: "self", kind: "noHeal", turns });
  });
  r.take(/[，；]?每次使用成功，?则获得(?:一|1)层([^，。；、\s＿]{2,4})/, (m) => void (e.stacks ??= []).push({ who: "self", name: m[1], n: 1 }));
  // 消耗自身当前体力值的60%对对方造成与体力和攻击相关的高额伤害，若未击败对方则令自身进入异常状态 (汉中双刃剑): twice the 体力 spent (RECONSTRUCTED).
  r.take(/消耗(?:自身|自己)当前体力值的?(\d+%)对对方造成与体力和攻击相关的高额伤害/, (m) => {
    e.selfCost = { f: frac(m[1]), current: true };
    e.dmg = { kind: "spent", f: 2 };
  });
  r.take(/[，；]?若未击败对方，?则令(?:自身|自己)进入异常状态/, () => {
    e.selfBad = { chance: 100 };
    e.selfBadIf = { not: { killed: true } };
  });
  // 回复自身400点体力值并令自身睡眠，当自身在睡眠状态中则每回合有概率秒杀具有暮年标记的目标 (孤魂梦嗜): 20% (RECONSTRUCTED).
  r.take(new RegExp(`并令(?:自身|自己)(${ST})(?=[，；]?当(?:自身|自己)在)`), (m) => void e.statuses.push({ name: statusOf(m[1]), chance: 100, self: true }));
  r.take(new RegExp(`[，；]?当(?:自身|自己)在(${ST})状态中，?则每回合有?(?:一定)?概率秒杀具有(${MKH})的目标`), (m) =>
    void e.timed.push({ who: "foe", kind: "reaper", turns: 99, chance: 20, whileOther: statusOf(m[1]), whileMark: m[2] }));
  // 当对方命中等级小于0时附加额外伤害，等级越低伤害越高 (噬月碎星): 100 a level (RECONSTRUCTED).
  r.take(new RegExp(`[，；]?当对方(${STAT_RE})等级小于0时附加额外伤害，?等级越低伤害越高`), (m) => {
    const stat = statsOf(m[1])[0];
    if (!stat) return false;
    e.fixedByFoeLow = { stat, per: 100 };
  });
  // 消耗自身所有白皇之印…，持续回合数等于消耗的白皇之印数量 (神启白煞) / 回合数为消耗对方身上的冥想印数X2 (紫金流光).
  r.take(new RegExp(`消耗(?:自身|自己)所有(${MKH})，?(?=.*持续回合数等于消耗的\\1数量)`), () => undefined);
  r.take(new RegExp(`[，；]?持续回合数等于消耗的(${MKH})数量`), (m) => void after.push((x) => x.timed.forEach((y) => (y.turnsByMark = { name: m[1] }))));
  r.take(/[，；]?回合数为消耗对方身上的([^，。；、\s＿]{1,6}?印)数[X×*](\d+)/, (m) => void after.push((x) => x.timed.forEach((y) => (y.turnsByMark = { name: m[1], from: "foe", mult: num(m[2]) }))));
  // 使用后4回合内，每次攻击对方有一定概率清除对方提升的能力等级并根据清除的能力等级回复自身体力值 (英雄变身): 30%, 50 a level (RECONSTRUCTED).
  r.take(/使用后(\d+)回合内，?每次攻击对方有?一定概率清除对方提升的能力等级并根据清除的能力等级回复(?:自身|自己)体力值?/, (m) =>
    void e.timed.push({ who: "self", kind: "onhit", turns: num(m[1]), chance: 30, n: 2, clearHeal: 50 }));
  // 元素 (元素觉醒, 封尘踏雪, 元素审判): the 水 火 雷 元素 of the 元素领域.
  r.take(new RegExp(`将身上所有元素融入体内，?每个元素回复(?:自身|自己)(\\d+%)的最大?体力值；?若融入了水火雷(?:3|三)种元素，?则提升(?:自身|自己)(${STAT_LIST})(\\d+)级`), (m) =>
    void (e.fuseElements = { healF: frac(m[1]), stats: statsOf(m[2]), delta: num(m[3]) }));
  // 消耗自身所有龙皇之印，每1层印记使技能获得伤害10%转化来回复自己的效果并可叠加 (真武龙魂拳).
  r.take(new RegExp(`消耗(?:自身|自己)所有(${MKH})，?每(?:1|一)层印记使技能获得伤害(\\d+)%转化来回复自己的效果并?可叠加`), (m) => {
    e.drain = 0;
    e.drainPerMark = { name: m[1], add: num(m[2]) / 100, consume: true };
  });
  // 在天启神界中消耗自身所有梵印概率再提升1次属性，消耗梵印越多概率越高 (超启觉醒): 20% a layer (RECONSTRUCTED).
  r.take(new RegExp(`[，；]?在(${SPACES})中消耗(?:自身|自己)所有([^，。；、\\s＿]{1,4}?印)(?:一定)?概率再提升(?:1|一)次属性，?消耗\\2越多概率越高；?`), (m) => {
    const cond: Cond = { mark: m[1] };
    after.push((x) => {
      const up = selfUp(x);
      if (up) x.stages.push({ ...up, cond, chanceByMark: { name: m[2], per: 20, consume: true } });
    });
  });
  // 攻击2次，每次命中一定概率提升自身双防1级或削弱对方双攻1级；在天启神界中概率额外多攻击1次 (超星王者): 30%, 50%.
  r.take(new RegExp(`^攻击(\\d+)次，?(?=每次命中)`), (m) => void (e.hits = [num(m[1]), num(m[1])]));
  r.take(new RegExp(`每次命中一定概率提升(?:自身|自己)(${STAT_LIST})(\\d+)级或(?:削弱|降低)对方(${STAT_LIST})(\\d+)级`), (m) => {
    e.stages.push({ self: true, stats: statsOf(m[1]), delta: num(m[2]), chance: 30, or: { self: false, stats: statsOf(m[3]), delta: -num(m[4]) } });
    e.perHit = true;
  });
  r.take(new RegExp(`[，；]?在(${SPACES})中(?:一定)?概率额外多攻击(\\d+)次；?`), (m) => void (e.hitsIf = { cond: { mark: m[1] }, add: num(m[2]), chance: 50 }));
  // 当对方任意技能PP为0时则额外再吸取300点体力值和任意4项属性1级；我方退场则效果消失 (源灵吸收): the 体力 and levels are the user's (gone with it anyway).
  r.take(/[，；]?当对方任意技能PP为0时，?则(?:额外)?再吸取(\d+)点体力值和任意(\d+)项属性(\d+)级；?(?:我方退场则效果消失)?/, (m) => {
    const cond: Cond = { foePpZero: true };
    e.stealHp = { n: num(m[1]), cond };
    e.stealStages = { stats: [...ALL_STATS], delta: num(m[3]), pick: num(m[2]), cond };
  });
  // 先发，无视保护属性重置全场亚比能力等级 (魔王领域): the reset is not stopped by 保护 anyway.
  r.take(/无视自己属性能力等级不能被削弱(?=重置)/, () => undefined);
  r.take(new RegExp(`(\\d+)回合内每次受到伤害低于(\\d+)点，?则提升(?:自身|自己)(${STAT_LIST})各?(\\d+)级，?否则提升(?:自身|自己)?(${STAT_LIST})各?(\\d+)级`), (m) => {
    const turns = num(m[1]), n = num(m[2]);
    e.timed.push({ who: "self", kind: "onhurt", turns, chance: 100, maxLost: n, stats: statsOf(m[3]), delta: num(m[4]), selfStage: true }, { who: "self", kind: "onhurt", turns, chance: 100, minLost: n - 1, stats: statsOf(m[5]), delta: num(m[6]), selfStage: true });
  });
  // 每次命中随机提升攻击、命中、暴击和速度任意项属性共2级；概率额外再攻击1次 (亡命断罪): 30%.
  r.take(new RegExp(`每次命中随机提升(${STAT_LIST})任意项属性共(\\d+)级`), (m) => {
    e.stages.push({ self: true, stats: statsOf(m[1]), delta: 1, chance: 100, spread: num(m[2]) });
    e.perHit = true;
  });
  r.take(/[，；]?(?:一定)?概率(?:额外)?再攻击(\d+)次/, (m) => {
    const k = num(m[1]);
    after.push((x) => void (x.extraHits = [{ chance: 30, n: (x.hits?.[1] ?? 1) + k }]));
  });
  // 自身不死则扣除全场亚比1~5点PP值，若扣除1~2点PP值则再触发提升效果 (灵魂升华).
  r.take(/[，；]?(?:自身)?不死，?则扣除全场亚比(\d+)~(\d+)点PP值，?若扣除(\d+)~(\d+)点PP值，?则再触发提升效果/, (m) =>
    void (e.ppBoth = { a: num(m[1]), b: num(m[2]), again: [num(m[3]), num(m[4])] }));
  // 清除对方持续技能效果 (净羽真言); 每次受到攻击有一定概率清除对方提升的能力等级 (30%).
  r.take(/清除对方(?:身上)?持续技能效果/, () => void (e.clearFoeTimed = true));
  r.take(/(?:并且|并)?每次受到攻击有?一定概率清除对方提升的能力等级/, () => void e.timed.push({ who: "self", kind: "onhurt", turns: turnsOf(r.d, 4), chance: 30, clearFoe: true }));
  // 每次攻击有一定概率令自己的体力值、PP值全满、清空对方所有PP值 (曙光普照): with the same chance.
  r.take(/、?清空对方所有PP值(?=，)/, () => void after.push((x) => void (x.ppFoe = { n: "all", chance: x.healAfter?.chance ?? 10 })));
  // 使用后4回合内每次受到攻击一定概率令对方烧伤，当自身体力值低于40%时免疫450点以上的伤害 (高温抵御).
  r.take(new RegExp(`使用后(\\d+)回合内每次受到攻击有?一定概率令对方(${ST})，?当(?:自身|自己)体力值?低于(\\d+%)时免疫(\\d+)点以上的?伤害`), (m) => {
    const turns = num(m[1]);
    e.timed.push({ who: "self", kind: "onhurt", turns, chance: 30, status: statusOf(m[2]) }, { who: "self", kind: "over", turns, n: num(m[4]), when: { selfHpBelow: frac(m[3]) } });
  });
  // 万物感召: 提升自身随机2项属性各1级令对方获得1层感召印记和1种异常状态；当印记叠加至2层时触发2层令对方诅咒.
  r.take(/提升(?:自身|自己)随机(\d+)项属性各?(\d+)级/, (m) => void e.stages.push({ self: true, stats: [...ALL_STATS], delta: num(m[2]), chance: 100, pick: [num(m[1]), num(m[1])] }));
  r.take(new RegExp(`令对方获得(\\d+)层(${MKH})和(\\d+)种异常状态`), (m) => {
    (e.stacks ??= []).push({ who: "foe", name: m[2], n: num(m[1]) });
    e.badStatuses = { n: num(m[3]), chance: 100 };
  });
  r.take(/[；，]?当印记叠加至(\d+)层时触发\1层令对方诅咒/, (m) => {
    const n = num(m[1]);
    after.push((x) => {
      const mk = x.stacks?.find((y) => y.who === "foe")?.name;
      if (mk) x.timed.push({ who: "self", kind: "stackAt", turns: 99, onOther: true, mark: mk, n, consume: n, then: { ...none(), curse: { chance: 100 } } });
    });
  });
  // 出手前受到直接伤害则保护属性3回合并触发技能万物感召技能效果 (神风箭灵).
  r.take(/[，；]?出手前受到直接伤害，?则自己属性能力等级不能被削弱(\d+)回合并触发(?:技能)?([^，。；、\s＿]+)/, (m) => {
    const cond: Cond = { hurt: true };
    if (!trig(m[2], cond)) return false;
    e.timed.push({ who: "self", kind: "guard", turns: num(m[1]), placeIf: cond });
  });
  // 若先手则触发技能狼尊炽焰的效果 (神域天炎) / 若处于风暴状态则有一定概率触发超·磁爆效果 (超·破宇, 30%).
  r.take(/[，；]?若先手，?则触发(?:技能)?([^，。；、\s＿]+)/, (m) => (trig(m[1], { first: true }) ? undefined : false));
  r.take(/[，；]?若处于([^，。；、\s＿]{2,4}?)状态，?则有?一定概率触发(?:技能)?([^，。；、\s＿]+)/, (m) => (trig(m[2], { state: m[1] }, 30) ? undefined : false));
  // 若使用时自身体力值低于300点则触发云仙圣体 (浮云心法).
  r.take(/[，；]?若(?:使用时)?(?:自身|自己)体力值?低于(\d+)点，?则触发(?:技能)?([^，。；、\s＿]+)/, (m) => (trig(m[2], { useHpUnder: num(m[1]) }) ? undefined : false));
  r.take(/回复(?:自身|自己)所有体力值和PP值/, () => {
    e.healFull = true;
    e.ppSelf = 99;
  });
  // 4回合内每回合被攻击概率触发万凤齐鸣 (红莲飞升): 30%.
  r.take(/(\d+)回合内每回合(?:被|受到)攻击(?:一定)?概率触发(?:技能)?([^，。；、\s＿]+)/, (m) => {
    const then = namedG(m[2].replace(/(?:的)?(?:技能)?效果$/, ""));
    if (!then) return false;
    e.timed.push({ who: "self", kind: "onhurt", turns: num(m[1]), chance: 30, then });
  });
  // 当对方拥有风灵标记的亚比在场时，若体力未满每回合末恢复自身一定体力值 (精灵王之风): 1/8.
  r.take(new RegExp(`[，；]?当对方拥有(${MKH})的亚比在场时，?若体力未满，?每回合末(?:恢复|回复)(?:自身|自己)一定体力值?`), (m) =>
    void e.timed.push({ who: "self", kind: "regen", turns: 99, f: 1 / 8, ifFoeMark: m[1] }));
  // 若正电能数量大于负电能则削弱对方特攻1~2级，若小于则削弱对方攻击1~2级，若等于则提升自身攻击1~2级 (雷霆加农炮).
  r.take(new RegExp(`若([^，。；、\\s＿]{2,3}能)数量大于([^，。；、\\s＿]{2,3}能)，?则(?:削弱|降低)对方(${STAT_LIST})(\\d+)~(\\d+)级，?若小于，?则(?:削弱|降低)对方(${STAT_LIST})(\\d+)~(\\d+)级，?若等于，?则提升(?:自身|自己)(${STAT_LIST})(\\d+)~(\\d+)级`), (m) => {
    const cmp = (op: ">" | "<" | "="): Cond => ({ markCmp: { a: m[1], b: m[2], op } });
    e.stages.push(
      { self: false, stats: statsOf(m[3]), delta: -num(m[4]), deltaMax: -num(m[5]), chance: 100, cond: cmp(">") },
      { self: false, stats: statsOf(m[6]), delta: -num(m[7]), deltaMax: -num(m[8]), chance: 100, cond: cmp("<") },
      { self: true, stats: statsOf(m[9]), delta: num(m[10]), deltaMax: num(m[11]), chance: 100, cond: cmp("=") },
    );
  });
  // 混乱效果存在时对方双攻数值各减少200点 (焰翼之风) / 麻痹效果存在时对方防御数值减少400点 (雷音王谕).
  r.take(new RegExp(`[，；]?(${ST})效果存在时对方(${STAT_LIST})数值各?减少(\\d+)点`), (m) => {
    const st = statusOf(m[1]);
    e.timed.push({ who: "foe", kind: "pts", turns: 99, stats: statsOf(m[2]).filter((k) => FIVE_STATS.includes(k)), n: -num(m[3]), while: st, placeIf: { foeStatus: st } });
  });
  r.take(new RegExp(`[；，]?攻击基础数值越高，?(?:${ST})概率越高`), () =>
    void (e.scale ??= []).push({ by: { kind: "value", who: "self", stats: ["atk"] }, up: true, on: "chance", inc: true }));
  // 提升自身最大体力值300点，持续3回合 (王之血统).
  r.take(/提升(?:自身|自己)最大体力值(\d+)点，?持续(\d+)回合/, (m) => void e.timed.push({ who: "self", kind: "maxHp", turns: num(m[2]), n: num(m[1]) }));
  // 根据自身攻击基础数值制造一个护盾；回合末将护盾剩余量用于回复自身，若护盾被击破则保护自身属性5回合并概率再次触发提升效果 (圣冕天下).
  r.take(new RegExp(`根据(?:自身|自己)(${STAT_RE})基础数值制造(?:1|一)个护盾`), (m) => {
    const stat = statsOf(m[1])[0];
    if (!stat) return false;
    e.makeShield = { kind: "base", stat, f: 1 };
  });
  r.take(/[；，]?回合末将护盾剩余量用于回复(?:自身|自己)/, () => void e.timed.push({ who: "self", kind: "shieldHeal", turns: 1 }));
  r.take(/[，；]?若护盾被击破，?则自己属性能力等级不能被削弱(\d+)回合并(?:一定)?概率再次触发提升效果/, (m) => {
    const turns = num(m[1]);
    after.push((x) => {
      const up = selfUp(x);
      x.timed.push({ who: "self", kind: "onbreak", turns: 1, then: { ...none(), timed: [{ who: "self", kind: "guard", turns }], stages: up ? [{ ...up, chance: 30 }] : [] } });
    });
  });
  // 清除对方提升的能力等级或提升自身攻击等级1级，若后手则概率逼退对方 (圣麟裁决): half and half; 30%.
  r.take(new RegExp(`清除对方提升的能力等级或提升(?:自身|自己)(${STAT_RE})(?:等级)?(\\d+)级`), (m) => void e.stages.push({ self: true, stats: statsOf(m[1]), delta: num(m[2]), chance: 100, orClear: true }));
  // 当拥有凌魄之印的亚比使用特殊攻击时提升自身特防1级、使用属性攻击时提升自身攻击1级 (超级力量·魄, 星之光辉·魂).
  r.take(new RegExp(`[，；]?当拥有(${MKH})的亚比使用(普通|特殊|属性)攻击时提升(?:自身|自己)(${STAT_LIST})(\\d+)级、?使用(普通|特殊|属性)攻击时提升(?:自身|自己)(${STAT_LIST})(\\d+)级`), (m) => {
    const kind = (w: string) => (w === "普通" ? 0 : w === "特殊" ? 1 : 2);
    for (const [k, st, d] of [[m[2], m[3], m[4]], [m[5], m[6], m[7]]]) e.timed.push({ who: "foe", kind: "onuse", turns: 99, whileMark: m[1], useKinds: [kind(k)], stats: statsOf(st), delta: num(d) });
  });
  // 使用后3回合内每回合回复自身一定体力值，受到攻击时令对方获得1层逆甲之印并将伤害的1/5返还对方，自身承受4/5 (麒麟逆甲).
  r.take(new RegExp(`使用后(\\d+)回合内每回合回复(?:自身|自己)一定体力值，?受到攻击时令对方获得(\\d+)层(${MKH})并将伤害的(\\d+\\/\\d+)返还对方，?(?:自身|自己)承受(\\d+\\/\\d+)`), (m) => {
    const turns = num(m[1]), back = frac(m[4]), take = frac(m[5]);
    e.timed.push(
      { who: "self", kind: "regen", turns, f: 1 / 8 },
      { who: "self", kind: "onhurt", turns, chance: 100, stackFoe: m[3] },
      { who: "self", kind: "screen", turns, phys: take, spec: take },
      // Of what it takes (4/5), the part that is 1/5 of the blow.
      { who: "self", kind: "reflect", turns, phys: back / take, spec: back / take },
    );
  });
  // 并恢复自身被削弱的能力等级，若对方拥有逆甲之印则概率翻倍并击破逆甲之印 (奉祥承天).
  r.take(/并恢复自身被削弱的(?:属性)?能力等级(?=，若对方拥有)/, () => void after.push((x) => void (x.restoreOwn = { chance: x.clearFoeUps?.chance ?? 100 })));
  r.take(new RegExp(`[，；]?若对方拥有(${MKH})，?则概率翻倍并击破\\1`), (m) => {
    e.chanceDoubleIf = { foeMark: m[1] };
    e.breakMark = m[1];
  });
  // 攻击对方2回合，第1回合命中提升自身攻击和防御各1级，第2回合命中造成双倍伤害 (神峰震慑).
  r.take(new RegExp(`^攻击对方(\\d+)回合，?第(?:1|一)回合命中提升(?:自身|自己)(${STAT_LIST})各?(\\d+)级，?第(?:2|二)回合命中造成双倍伤害`), (m) => {
    e.rollout = { turns: num(m[1]) };
    e.stages.push({ self: true, stats: statsOf(m[2]), delta: num(m[3]), chance: 100, cond: { rolloutFirst: true } });
  });
  // 4回合提升自身伤害抗性10%，当受到攻击则令对方附加1层浮云印记；再次使用则抗性效果叠加且持续回合延长至4回合，抗性最多可叠加至40% (云仙圣体).
  r.take(new RegExp(`(\\d+)回合提升(?:自身|自己)伤害抵抗能力(\\d+)%，?当受到攻击，?则令对方(?:附加|获得)(\\d+)层(${MKH})；?再次使用则抗性效果叠加且持续回合延长至\\1回合，?抗性最多可叠加至(\\d+)%`), (m) => {
    const turns = num(m[1]), f = num(m[2]) / 100;
    e.timed.push({ who: "self", kind: "screen", turns, phys: 1 - f, spec: 1 - f, stackAdd: { f, max: num(m[5]) / 100 } }, { who: "self", kind: "onhurt", turns, chance: 100, stackFoe: m[4] });
  });
  // 5回合内每回合减少全场亚比体力值400~600点并令具有浮云印记的亚比降低体力值回复效果，每层印记减少对方10%的体力值回复效果 (吞天浮云).
  r.take(new RegExp(`(\\d+)回合内每回合减少全场亚比体力值(\\d+)~(\\d+)点并令具有(${MKH})的亚比降低体力值回复效果，?每层印记减少对方(\\d+)%的?体力值回复效果`), (m) => {
    const turns = num(m[1]);
    e.timed.push({ who: "both", kind: "dot", turns, a: num(m[2]), b: num(m[3]) }, { who: "foe", kind: "healMult", turns, mult: 1, perMarkMult: { name: m[4], f: num(m[5]) / 100 } });
  });
  // 每次受到攻击则提升自身10%伤害抵抗能力，最高提升至50%；每回合末概率回复自身所有体力值，体力值越低概率越高；持续5回合 (乐天美梦).
  r.take(/每次受到攻击，?则提升(?:自身|自己)(\d+)%伤害抵抗能力，?最高提升至(\d+)%；?每回合末(?:一定)?概率回复(?:自身|自己)所有体力值，?体力值?越低概率越高；?持续(\d+)回合/, (m) => {
    const turns = num(m[3]);
    e.timed.push({ who: "self", kind: "screen", turns, phys: 1, spec: 1 }, { who: "self", kind: "onhurt", turns, chance: 100, screenUp: { f: num(m[1]) / 100, max: num(m[2]) / 100 } }, { who: "self", kind: "regen", turns, f: 1, byLowHp: true });
  });
  // 每回合令对方扣除全技能PP值2点或睡眠，当对方其中1个技能PP值为0时则吸取对方20%最大体力值并令对方睡眠，持续5回合 (睡意不散).
  r.take(new RegExp(`每回合令对方扣除全技能PP值(\\d+)点或(${ST})，?当对方其中(?:1|一)个技能PP值为0时，?则吸取对方(\\d+%)最大体力值并令对方(${ST})，?持续(\\d+)回合`), (m) => {
    const turns = num(m[5]), n = num(m[1]), zero: Cond = { foePpZero: true };
    e.timed.push(
      { who: "self", kind: "stateEachTurn", turns, chance: 100, when: { not: zero }, then: { ...none(), ppRange: { a: n, b: n, chance: 100 } }, orThen: { ...none(), statuses: [{ name: statusOf(m[2]), chance: 100 }] } },
      { who: "self", kind: "stateEachTurn", turns, chance: 100, when: zero, then: { ...none(), stealHp: { n: 0, f: frac(m[3]) }, statuses: [{ name: statusOf(m[4]), chance: 100 }] } },
    );
  });
  // 进入2回合睡眠且睡眠中受到普通技能攻击则提升防御1级，受到特殊技能攻击则提升特防1级 (睡意杀拳).
  r.take(new RegExp(`；?进入(\\d+)回合(睡眠)且\\2中受到普通技能攻击，?则提升(?:自身|自己)?(${STAT_LIST})(\\d+)级，?受到特殊技能攻击，?则提升(?:自身|自己)?(${STAT_LIST})(\\d+)级`), (m) => {
    e.sleepAfter = num(m[1]);
    e.timed.push({ who: "self", kind: "onhurt", turns: 99, chance: 100, while: "睡眠", onlyKind: "phys", stats: statsOf(m[3]), delta: num(m[4]), selfStage: true }, { who: "self", kind: "onhurt", turns: 99, chance: 100, while: "睡眠", onlyKind: "spec", stats: statsOf(m[5]), delta: num(m[6]), selfStage: true });
  });
  // 天神之灵 (天神归宗, 奥林匹斯之日).
  r.take(/并?随机召唤(\d+)~(\d+)个([^，。；、\s＿]{2,4}之灵)/, (m) => void (e.stacks ??= []).push({ who: "self", name: m[3], n: num(m[1]), nMax: num(m[2]) }));
  r.take(new RegExp(`[，；]?每次受到攻击有?(?:一定)?概率消耗(\\d+)个([^，。；、\\s＿]{2,4}之灵)令对方进入异常状态，?当(?:自身|自己)的\\2全被消耗时提升(?:自身|自己)?(${STAT_LIST})(\\d+)级`), (m) =>
    void e.timed.push({ who: "self", kind: "onhurt", turns: 99, chance: 30, useMark: m[2], rollFirst: true, then: { ...none(), badStatuses: { n: 1, chance: 100 } }, emptyThen: { ...none(), stages: [{ self: true, stats: statsOf(m[3]), delta: num(m[4]), chance: 100 }] } }));
  r.take(/消耗(?:自身|自己)(\d+)个([^，。；、\s＿]{2,4}之灵)令对方(?:附加|获得)(\d+)层([^，。；、\s＿]{1,4})，?当叠满(\d+)层\4后扣除对方当前体力值的(\d+\/\d+)；?若(?:自身|自己)无\2，?则无法附加\4/, (m) => {
    const n = num(m[5]);
    (e.spend ??= []).push({ name: m[2], n: num(m[1]), then: { ...none(), stacks: [{ who: "foe", name: m[4], n: num(m[3]) }] } });
    e.timed.push({ who: "self", kind: "stackAt", turns: 99, onOther: true, mark: m[4], n, consume: n, then: { ...none(), hurtFoeCur: frac(m[6]) } });
  });
  // 5回合内锁定全场超水亚比属性，超水以外亚比每回合倒置增益属性 (灵兽之域·西).
  r.take(/(\d+)回合内锁定全场(超?[^，。、；\s＿系]{1,3})亚比属性，?\2以外(?:的)?亚比每回合倒置增益属性/, (m) => {
    const attr = ATTRS[m[2]];
    if (attr === undefined) return false;
    const turns = num(m[1]);
    e.timed.push(
      { who: "self", kind: "lockStages", turns, placeIf: { selfAttr: attr } },
      { who: "foe", kind: "lockStages", turns, placeIf: { foeAttr: attr } },
      { who: "self", kind: "stateEachTurn", turns, chance: 100, when: { not: { foeAttr: attr } }, then: { ...none(), invert: { foe: "up" } } },
      { who: "self", kind: "stateEachTurn", turns, chance: 100, when: { not: { selfAttr: attr } }, then: { ...none(), invert: { self: "up" } } },
    );
  });
  // 30%概率清除对方双攻等级，30%概率清除双防等级或为自身叠加1层印 (寒灵沉冰: the 翡翠之印).
  r.take(new RegExp(`(\\d+)%概率清除对方(${STAT_LIST})等级，?(\\d+)%概率清除(?:对方)?(${STAT_LIST})等级或为(?:自身|自己)叠加(\\d+)层印`), (m) => {
    e.clearFoeUps = { chance: num(m[1]), stats: statsOf(m[2]) };
    e.clearOr = { chance: num(m[3]), stats: statsOf(m[4]), name: "印", n: num(m[5]) };
  });
  // 每第3次使用提升自身全属性1级 …，每层印额外吸取50点体力 (天地乾坤: the other's 苍穹印).
  r.take(new RegExp(`每第(\\d+)次使用提升(?:自身|自己)(${STAT_LIST})(\\d+)级`), (m) => void e.stages.push({ self: true, stats: statsOf(m[2]), delta: num(m[3]), chance: 100, cond: { nthUse: num(m[1]) } }));
  r.take(/[，；]?每层印(?:额外)?吸取(\d+)点体力值?/, (m) => void (e.stealHp = { n: num(m[1]), perMark: { name: "印", from: "foe" } }));
  // 消耗所有翡翠之印并每层印至少保留自身10%体力值1回合 (翡翠玉身).
  r.take(new RegExp(`[，；]?消耗所有(${MKH})并每层印至少保留(?:自身|自己)(\\d+%)体力值?(\\d+)回合`), (m) =>
    void (e.perLayer ??= []).push({ name: m[1], holdF: frac(m[2]), holdTurns: num(m[3]) }));
  // 出手前未受到伤害或受到伤害低于500点则伤害翻倍并概率秒杀对方，每次使用提升概率秒杀后重置 (泰山玄武拳): 10%, 10% more a use.
  r.take(/[，；]?出手前未受到伤害或受到伤害低于(\d+)点，?则伤害翻倍并(?:一定)?概率秒杀对方，?每次使用提升概率，?秒杀后重置/, (m) => {
    const cond: Cond = { not: { takenOver: num(m[1]) - 1 } };
    (e.powerIf ??= []).push({ cond, mult: 2 });
    e.ohkoIf = { chance: 10, cond };
    e.ohkoGrow = 10;
  });
  // 攻击对方若干次 (杀戮盛宴: 2 to 5), …且伤害40%转化为体力值，体力比对方低则转化比例翻倍.
  r.take(/(?:攻击对方)?若干次/, () => void (e.hits = [2, 5]));
  r.take(/[且，]?伤害(\d+)%转化为体力值，?体力比对方低，?则转化比例翻倍/, (m) => {
    const f = num(m[1]) / 100;
    e.drain = f;
    (e.powerIf ??= []).push({ cond: { foeHpMore: true }, drain: f * 2 });
    e.perHit = true;
  });
  // 无视保护倒置对方增益属性等级 (真·碎灵咆哮: the turning is not stopped by 保护 anyway), 回合结束时高概率消耗自己体力值到1点 (70%).
  r.take(/无视保护(?=倒置)/, () => undefined);
  r.take(/[，；]?回合结束时高概率消耗(?:自己|自身)体力值?到1点/, () => void (e.delayed = { who: "self", turns: 0, kind: "hpTo1", chance: 70 }));
  // 提升自己的伤害抵抗能力 (幻幕杀机: 20%, RECONSTRUCTED)，…在白皇幻境或幻尊之境中提升的抗性翻倍，双境同时存在时翻倍叠加.
  r.take(/提升(?:自己|自身)的?伤害抵抗能力(?![\d一])/, () => void e.timed.push({ who: "self", kind: "screen", turns: turnsOf(r.d, 3), phys: 0.8, spec: 0.8 }));
  r.take(new RegExp(`[，；]?在(${SPACES})或(${SPACES})中提升的抗性翻倍，?双境同时存在时翻倍叠加`), (m) => {
    const A: Cond = { mark: m[1] }, B: Cond = { mark: m[2] };
    after.push((x) => {
      const sc = x.timed.find((y) => y.kind === "screen" && y.phys === 0.8 && !y.placeIf);
      if (!sc) return;
      x.timed.splice(x.timed.indexOf(sc), 1);
      const r1 = 1 - sc.phys!;
      for (const [k, placeIf] of [[1, { all: [{ not: A }, { not: B }] }], [2, { all: [A, { not: B }] }], [2, { all: [{ not: A }, B] }], [4, { all: [A, B] }]] as [number, Cond][])
        x.timed.push({ ...sc, phys: Math.max(0, Math.round((1 - r1 * k) * 100) / 100), spec: Math.max(0, Math.round((1 - r1 * k) * 100) / 100), placeIf });
    });
  });
  // 使用次数越多削弱对方特防1级的概率越高，概率会被耀光重生重置 (流光之矛): from 20% (RECONSTRUCTED).
  r.take(new RegExp(`使用次数越多(?:削弱|降低)对方(${STAT_LIST})(\\d+)级的概率越高，?概率会被([^，。；、\\s＿]+)重置`), (m) => {
    e.stages.push({ self: false, stats: statsOf(m[1]), delta: -num(m[2]), chance: 20 });
    (e.scale ??= []).push({ by: { kind: "uses", who: "self" }, up: true, on: "chance", inc: true });
    e.usesResetBy = m[3];
  });
  // 停止行动1~4回合后刺向对方，停止行动越久，秒杀概率越高 (天芒之刺): 15% a round (RECONSTRUCTED).
  r.take(/停止行动(\d+)~(\d+)回合后刺向对方，?停止行动越久，?秒杀概率越高/, (m) => {
    e.charge = true;
    e.chargeTurns = num(m[1]);
    e.chargeTurnsMax = num(m[2]);
    e.ohkoPerCharge = 15;
  });
  // 吸取对方最大体力值10%和10%伤害抗性，且对方使用属性技能则再吸取10%最大体力、使用攻击技能则再吸取10%伤害抗性，持续4回合，可叠加使用 (致命龙影).
  r.take(/吸取对方最大体力值(\d+%)和(\d+)%伤害抵抗能力，?且对方使用属性技能，?则再吸取(\d+%)最大体力值?、使用攻击技能，?则再吸取(\d+)%伤害抵抗能力，?持续(\d+)回合，?可叠加使用/, (m) => {
    const turns = num(m[5]);
    const steal = (p: number): Timed[] => [{ who: "self", kind: "screen", turns, phys: 1 - p, spec: 1 - p, stack: 9 }, { who: "foe", kind: "screen", turns, phys: 1 + p, spec: 1 + p, stack: 9 }];
    e.stealHp = { n: 0, f: frac(m[1]) };
    e.timed.push(...steal(num(m[2]) / 100));
    e.timed.push({ who: "foe", kind: "onuse", turns, useKinds: [2], stack: 9, then: { ...none(), stealHp: { n: 0, f: frac(m[3]) } } }, { who: "foe", kind: "onuse", turns, useKinds: [0, 1], stack: 9, then: { ...none(), timed: steal(num(m[4]) / 100) } });
  });
  // ---- 若/每次 <a condition>，则 <words>: the words read on their own, each part under it.
  if (conds)
    for (const [re, toCond] of COND_HEADS)
      for (const m of [...r.rest.matchAll(re)]) {
        const at = m.index!;
        if (r.rest.slice(at, at + m[0].length).includes("＿")) continue;
        const body = r.rest.slice(at + m[0].length).split(/[；。＿]/)[0];
        const parts = body.split("，");
        for (let k = parts.length; k > 0; k--) {
          const clause = parts.slice(0, k).join("，");
          if (!clause) continue;
          const cs = ([] as Cond[]).concat(toCond(m));
          const pw = powerOf(clause);
          let ok = false;
          if (pw) {
            if (!cs.some((c) => "crit" in c || "dmgOver" in c || "dmgUnder" in c)) {
              for (const c of cs) (e.powerIf ??= []).push({ cond: c, ...pw });
              ok = true;
            }
          } else {
            const sub = readWith(clause, true);
            // 若对方已混乱或睡眠: the same under each (a 亚比 has one status at a time).
            ok = !sub.unread && cs.every((c) => underCond(structuredClone(sub.fx), c, structuredClone(e)));
            if (ok) for (const c of cs) underCond(structuredClone(sub.fx), c, e);
          }
          if (ok) {
            r.cut(at, m[0].length + clause.length);
            break;
          }
        }
      }

  // (对方)每次受到X伤害则…: on the foe while it has X, each time X hurts it (冰冻: each round's end).
  r.take(new RegExp(`(?:对方)?每次(?:受到)?(${ST})(?:或(${ST}))?(?:受到)?(?:伤害(?:则|时)?|时)，?((?:(?:并|，)?有?(?:\\d+%)?(?:一定)?(?:概率)?(?:(?:提升|削弱|降低)(?:自己|自身|我方|对方)?${STAT_LIST}(?:等级)?各?\\d+(?:~\\d+)?级|(?:将|吸取)对方${STAT_LIST}(?:等级)?各?\\d+级(?:转化给自己)?|扣除全PP\\d+(?:~\\d+)?点|(?:清除对方提升的(?:属性)?(?:能力)?等级|清空增益属性|清除对方增益属性)|附加1个负面状态|(?:自身|自己)获得\\d+层[^，。；、\\s＿]{1,6}?(?:之印|印记|印)))+)`), (m) => {
    const sts = [m[1], m[2]].filter(Boolean).map(statusOf);
    const parts = m[3].split(/(?:并|，)(?=有?(?:\d+%)?(?:一定)?(?:概率)?(?:提升|削弱|降低|将|吸取|扣除|清除|清空|附加|自身获得|自己获得))/);
    const out: Timed[] = [];
    for (const st of sts) {
      for (const p of parts) {
        const base = { who: "foe" as const, kind: "ontick" as const, turns: 99, status: st, while: st };
        const ch = p.match(/^有?(\d+)%/);
        // 一定概率: as the era's (30%).
        const chance = ch ? num(ch[1]) : /^有?(?:一定)?概率/.test(p) ? 30 : 100;
        let x: RegExpMatchArray | null;
        if ((x = p.match(new RegExp(`(提升|削弱|降低)(自己|自身|我方|对方)?(${STAT_LIST})(?:等级)?各?(\\d+)(?:~(\\d+))?级`)))) {
          const user = x[2] ? x[2] !== "对方" : x[1] === "提升";
          const sign = x[1] === "提升" ? 1 : -1;
          out.push({ ...base, chance, stats: statsOf(x[3]), delta: sign * num(x[4]), ...(x[5] ? { deltaMax: sign * num(x[5]) } : {}), selfStage: !user });
        } else if ((x = p.match(new RegExp(`(?:将|吸取)对方(${STAT_LIST})(?:等级)?各?(\\d+)级`)))) out.push({ ...base, chance, stats: statsOf(x[1]), delta: num(x[2]), stealStats: true });
        else if ((x = p.match(/扣除全PP(\d+)(?:~(\d+))?点/))) out.push({ ...base, chance, a: num(x[1]), b: num(x[2] || x[1]) });
        else if (/清除|清空/.test(p)) out.push({ ...base, chance, clear: true });
        else if (/负面状态/.test(p)) out.push({ ...base, chance, anyStatus: true });
        // 并自身添加1层朱雀之印: a layer of a mark on the one who gave the status.
        else if ((x = p.match(/(?:自身|自己)获得(\d+)层([^，。；、\s＿]{1,6}?(?:之印|印记|印))/))) out.push({ ...base, chance, selfStack: x[2], n: num(x[1]) });
        else return false;
      }
    }
    e.timed.push(...out);
  });

  // N%概率提升自己…或削弱对方…: one roll, then one of the two.
  r.take(new RegExp(`(?:(\\d+)%概率)?(提升|削弱|降低)(自己|自身|对方)?(${STAT_LIST})(?:等级)?各?(\\d+)级或(提升|削弱|降低)(自己|自身|对方)?(${STAT_LIST})(?:等级)?各?(\\d+)级`), (m) => {
    const side = (verb: string, who: string | undefined) => (who ? who !== "对方" : verb === "提升");
    const sign = (verb: string) => (verb === "提升" ? 1 : -1);
    e.stages.push({ self: side(m[2], m[3]), stats: statsOf(m[4]), delta: sign(m[2]) * num(m[5]), chance: pct(m[1]), or: { self: side(m[6], m[7]), stats: statsOf(m[8]), delta: sign(m[6]) * num(m[9]) } });
  });
  // 下回合(攻击)将伤害值的N%转化来回复自己 / 下回合每次攻击N%概率令对方X: for the next turn.
  r.take(/下回合必定命中并将(?:造成)?(?:的)?伤害值?的(\d+%|\d+\/\d+)转化来?回复自己(?:体力值?)?/, (m) => {
    e.timed.push({ who: "self", kind: "sure", turns: 2 }, { who: "self", kind: "drain", turns: 2, f: frac(m[1]) });
  });
  r.take(/下回合(?:攻击)?(?:将)?(?:造成)?(?:的)?伤害值?的(\d+%|\d+\/\d+)转化来?回复自己(?:体力值?)?/, (m) => void e.timed.push({ who: "self", kind: "drain", turns: 2, f: frac(m[1]) }));
  r.take(new RegExp(`下回合(?:每次)?攻击(?:有)?(\\d+)%概率令对方(${ST})`), (m) => void e.timed.push({ who: "self", kind: "onhit", turns: 2, chance: num(m[1]), status: statusOf(m[2]) }));
  // 吸取对方N点体力值 / (N%概率)吸取对方X(和Y)N级 / N%概率强制对方替换 / N%概率交换双方的能力等级.
  r.take(/(?:额外)?吸取对方(\d+)点体力值?/, (m) => void (e.stealHp = { n: num(m[1]) }));
  r.take(new RegExp(`(?:(\\d+)%概率)?(?:额外)?(?:吸取|偷取)对方(?:单体)?(${STAT_LIST})(?:等级)?各?(\\d+)(?:~(\\d+))?级`), (m) => void (e.stealStages = { stats: statsOf(m[2]), delta: num(m[3]), ...(m[4] ? { deltaMax: num(m[4]) } : {}), ...(m[1] ? { chance: num(m[1]) } : {}) }));
  r.take(/(\d+)%概率(?:强制)?(?:令)?对方(?:单体)?(?:强制)?替换亚比(?:战斗)?/, (m) => {
    e.forceSwitch = true;
    e.forceSwitchChance = num(m[1]);
  });
  r.take(/(\d+)%概率交换(?:双方|敌我双方)的?(?:属性)?能力(?:的)?等级/, (m) => {
    e.swapStages = true;
    e.swapChance = num(m[1]);
  });
  // N%概率扣除自己N点体力值 (命中后).
  r.take(/(\d+)%概率扣除自己(\d+)点体力值?/, (m) => void (e.selfCost = { n: num(m[2]), chance: num(m[1]) }));

  r.take(/(\d+)%概率(?:伤害|威力)(?:翻倍|加倍)/, (m) => void (e.boost ??= []).push({ chance: num(m[1]), mult: 2 }));
  r.take(/(\d+)%概率打出(\d+(?:\.\d+)?)倍的伤害/, (m) => void (e.boost ??= []).push({ chance: num(m[1]), mult: Number(m[2]) }));
  r.take(new RegExp(`(\\d+)%概率(?:令对方)?(${ST})或(${ST})(?!状态)`), (m) => {
    for (const n of [m[2], m[3]]) e.statuses.push({ name: statusOf(n), chance: num(m[1]) / 2 });
  });

  // 护盾: 获得最大体力值N%的护盾 / 与伤害等额 / 与当前体力等量 (上限N) / 2X已损失体力值 / N点体力护盾 / 消耗当前体力一半….
  r.take(/(?:使用时)?获得(?:(?:一|1)个)?(?:相当于)?(?:自身)?最大体力值(?:的)?(一半|\d+%|\d+\/\d+)的?(?:体力)?护盾/, (m) => void (e.makeShield = { kind: "max", f: m[1] === "一半" ? 0.5 : frac(m[1]) }));
  r.take(/制造(?:一|1)个与伤害等额的护盾/, () => void (e.makeShield = { kind: "dmg", f: 1 }));
  r.take(/制造(?:一|1)个与当前体力(?:值)?等量的护盾(?:吸收伤害)?/, () => void (e.makeShield = { kind: "hp", f: 1 }));
  r.take(/(?:，)?护盾值?上限(\d+)/, (m) => void (e.makeShield && (e.makeShield.cap = num(m[1]))));
  r.take(/制造(?:一|1)个护盾值为(\d+)[X×*]已损失体力值的护盾(?:抵挡伤害)?/, (m) => void (e.makeShield = { kind: "lost", f: num(m[1]) }));
  r.take(/(?:并)?获得(\d+)点(?:体力)?护盾/, (m) => void (e.makeShield = { kind: "n", n: num(m[1]) }));
  r.take(/消耗(?:自己|自身)当前体力值?(?:的)?一半制造(?:一|1)个等量的护盾(?:吸收伤害)?/, () => {
    e.selfCost = { f: 0.5, current: true };
    e.makeShield = { kind: "hp", f: 1 };
  });
  // 护盾存在时(回合末)提升自身全属性1级 / 提升自身伤害抗性N%.
  r.take(new RegExp(`护盾存在时(?:每?回合末)?提升(?:自己|自身)(${STAT_LIST})(?:等级)?(\\d+)级`), (m) => void e.timed.push({ who: "self", kind: "stagesEachTurn", turns: 99, chance: 100, stats: statsOf(m[1]), delta: num(m[2]), whileShield: true }));
  r.take(/护盾存在时提升(?:自己|自身)(?:的)?伤害(?:抵抗能力|抗性)(\d+)%/, (m) => void e.timed.push({ who: "self", kind: "screen", turns: 99, phys: 1 - num(m[1]) / 100, spec: 1 - num(m[1]) / 100, whileShield: true }));
  // 当护盾被打破(击破)时(，打破时该回合内)提升自身全属性1级 / 对方(全体)被冰冻 / 麻痹….
  r.take(new RegExp(`当护盾被(?:打|击)破时(?:则)?，?(?:打破时该回合内)?(?:提升(?:自己|自身)(${STAT_LIST})(?:等级)?(\\d+)级|(?:令|使)?(?:对方|全场)(?:全体|非超电系亚比)?(?:被)?(冰冻|麻痹|睡眠|烧伤|中毒|混乱|害怕))`), (m) => {
    if (m[1]) e.timed.push({ who: "self", kind: "onbreak", turns: 99, stats: statsOf(m[1]), delta: num(m[2]), selfStage: true });
    else e.timed.push({ who: "self", kind: "onbreak", turns: 99, status: statusOf(m[3]) });
  });
  // 斩杀N点体力以下亚比(，每在场1回合提升斩杀能力N点(，返回背包将重置)).
  r.take(/斩杀(\d+)点体力(?:值)?以下(?:的)?亚比(?:，?每在场1回合提升斩杀能力(\d+)点)?(?:，?返回背包将重置)?/, (m) => void (e.execute = { n: num(m[1]), ...(m[2] ? { grow: num(m[2]) } : {}) }));
  const battleLong0 = (dflt = 99) => { const m = r.d.match(/持续(\d+)回合/); return m ? num(m[1]) : /无限回合/.test(r.d) ? 99 : dflt; };
  // ---- 印记 / 层: marks with layers (the later skills' 复原印记, 星神古魂, 逆火之印 …).
  const MARK = "([^，。；、\s＿：:层个]{0,6}?(?:之印|印记|标记|古魂|之灵|印|仁王盾))";
  const thenOf = (words: string) => {
    if (!words) return undefined;
    const sub = readWith(words, true);
    return sub.unread ? undefined : sub.fx;
  };
  // 当(自身)X达(到)N层时(则)消耗N层(X)(，)<…>.
  r.take(new RegExp(`当(?:自身)?(?:身上)?${MARK}(?:印记)?(?:达|达到|获得)(\\d+)层时(?:，)?(?:则)?(?:消耗(\\d+|所有)层?(?:${MARK.replace("(", "(?:")})?(?:印记)?)?，?([^；。＿]*)`), (m) => {
    const clause = m[4].replace(/，$/, "");
    const then = thenOf(clause);
    if (clause && !then) return false;
    e.timed.push({ who: "self", kind: "stackAt", turns: 99, mark: m[1], n: num(m[2]), consume: m[3] === "所有" ? -1 : m[3] ? num(m[3]) : 0, ...(then ? { then } : {}) });
  });
  // 当自身体力低于N%时(则)消耗1层X…
  r.take(new RegExp(`当(?:自身|自己)体力(?:值)?低于(\\d+)%时(?:，)?(?:则)?消耗1层${MARK}，?([^；。＿]*)`), (m) => {
    const then = thenOf(m[3]);
    if (m[3] && !then) return false;
    e.timed.push({ who: "self", kind: "stackHp", turns: 99, mark: m[2], below: num(m[1]) / 100, consume: 1, ...(then ? { then } : {}) });
  });
  // (使用后)(自身)每回合(末)获得N(~M)层X / (使用时)自身获得N层X / 令对方(全场亚比)获得(附加)N层X.
  r.take(new RegExp(`(?:使用后，?)?(?:自身)?每回合(?:末|结束时)?(?:均)?(?:自身|自己)?获得(?:一|1)?(\\d+)?(?:~(\\d+))?层${MARK}(?:并提升(?:自身|自己)?(${STAT_LIST})(?:等级)?(\\d+)级)?`), (m) => {
    const a = m[1] ? num(m[1]) : 1;
    e.timed.push({ who: "self", kind: "stackEachTurn", turns: 99, mark: m[3], a, b: m[2] ? num(m[2]) : a });
    // 每回合自身添加1层玄武之印并提升双防1级: the stages each round too.
    if (m[4]) e.timed.push({ who: "self", kind: "stagesEachTurn", turns: 99, chance: 100, stats: statsOf(m[4]), delta: num(m[5]) });
  });
  r.take(new RegExp(`(?:使用时)?(?:使)?(?:自身|自己)获得(\\d+)层${MARK}`), (m) => void (e.stacks ??= []).push({ who: "self", name: m[2], n: num(m[1]) }));
  r.take(new RegExp(`(?:令|使)?对方(?:全场)?(?:亚比)?(?:获得|附加)(\\d+)层${MARK}`), (m) => void (e.stacks ??= []).push({ who: "foe", name: m[2], n: num(m[1]) }));
  // 消耗自身所有X，每层使技能威力提升N / 每个X提升技能威力N点.
  r.take(new RegExp(`消耗(?:自身|自己)?所有${MARK}，?每层使技能威力提升(\\d+)`), (m) => void (e.stackPower = { name: m[1], per: num(m[2]), consume: true }));
  r.take(new RegExp(`每(?:个|层)${MARK}提升技能威力(\\d+)点?`), (m) => void (e.stackPower = { name: m[1], per: num(m[2]), consume: false }));

  // More of the 超奥义's words.
  // 自身无敌N回合，效果结束后自身体力值变为1点 (极限躯体): no damage nor 异常状态 for N rounds
  // (this one, 先发, and the next), its 体力 down to 1 at the end of the last.
  r.take(/(?:并)?(?:自身|自己)无敌(\d+)回合(，?效果结束后(?:自身|自己)体力值?变为1点?)?/, (m) => {
    const n = num(m[1]);
    e.timed.push({ who: "self", kind: "untouchable", turns: n }, { who: "self", kind: "nostatus", turns: n });
    if (m[2]) e.delayed = { who: "self", turns: n - 1, kind: "hpTo1" };
  });
  // 令对方束缚与寄生，直至对方体力为0 (木纹缠绕): the 束缚 lasting till it falls.
  r.take(/令对方束缚与寄生，?直至对方体力为0/, () => void e.statuses.push({ name: "束缚", chance: 100, turns: [99, 99] }, { name: "寄生", chance: 100 }));
  // 将对方单体所有PP值降为1 (风起云涌) / 下次使用“X”时100%使对手中任意一种不良或异常状态 (玩偶之家).
  r.take(/将对方(?:单体)?所有(?:技能)?PP值?降为1点?/, () => void (e.ppFoe = { n: "to1", chance: 100 }));
  r.take(/下次使用([^，。；、\s＿]{1,8}?)时(\d+)%概率(?:使|令)对方(?:中|处于)任意(\d+)种不良或异常状态/, (m) => {
    e.timed.push({ who: "self", kind: "nextUse", turns: 99, mark: m[1], bad: { n: num(m[3]), chance: num(m[2]) } });
  });
  // 若暴击则将伤害(值)的N%(转化来)回复自己 (帝皇能量炮): the drain only on a 暴击.
  r.take(/若暴击则将伤害(?:值)?的?(\d+%|一半)(?:转化)?来?回复自己(?:的)?(?:体力值)?(?=，|；|。|$)/, (m) => {
    e.drain = m[1] === "一半" ? 0.5 : parseInt(m[1], 10) / 100;
    e.drainCond = { crit: true };
  });
  // 使用后每回合吸取对方PP N-M点 (暗尘弥散) / N回合内N%概率X对方 (雷能禁锢).
  r.take(/(?:使用后)?每回合吸取对方PP(\d+)~(\d+)点/, (m) => void e.timed.push({ who: "foe", kind: "ppdrain", turns: battleLong0(99), a: num(m[1]), b: num(m[2]) }));
  r.take(new RegExp(`(\\d+)回合内(\\d+)%概率(${ST})对方`), (m) => void e.timed.push({ who: "foe", kind: "plague", turns: num(m[1]), chance: num(m[2]), status: statusOf(m[3]) }));
  // 令自己X / 同时X自己 (魂封, 魂爆): the status on the user, before the reader of 令X takes it for the other.
  // (Not under a chance or a round's end: the era's readers take those.)
  r.take(new RegExp(`(?<=^|，|；)(?:令|使)(?:自己|自身)(${ST})(?=，|；|$)|同时(${ST})(?:自己|自身)`), (m) => void e.statuses.push({ name: statusOf(m[1] ?? m[2]), chance: 100, self: true }));
  // 令双方X (磁爆漩涡): before the reader of 令X takes the status for the other alone.
  r.take(new RegExp(`(?:并)?令双方(${ST})`), (m) => void e.statuses.push({ name: statusOf(m[1]), chance: 100 }, { name: statusOf(m[1]), chance: 100, self: true }));
  r.take(/(?:使用后)?(?:自身|自己)的?体力回复效果提升(\d+)%/, (m) => void e.timed.push({ who: "self", kind: "healMult", turns: battleLong0(), mult: 1 + num(m[1]) / 100 }));
  r.take(/(?:瞬间)?爆发(\d+)[-~](\d+)次攻击/, (m) => void (e.hits = [num(m[1]), num(m[2])]));
  r.take(new RegExp(`每回合(?:使|令)对方(?:全场)?(?:的)?(?:亚比)?进入(${ST})或(${ST})(?:状态)?`), (m) => void e.timed.push({ who: "foe", kind: "plague", turns: battleLong0(), chance: 100, status: statusOf(m[1]), statusAlt: statusOf(m[2]) }));
  r.take(/提升(?:自己|自身)(\d+)%的?伤害(?:抗性|抵抗能力)和伤害能力/, (m) => {
    e.timed.push({ who: "self", kind: "screen", turns: battleLong0(), phys: 1 - num(m[1]) / 100, spec: 1 - num(m[1]) / 100 }, { who: "self", kind: "power", turns: battleLong0(), mult: 1 + num(m[1]) / 100 });
  });
  r.take(/(?:每回合(?:末)?)回复(?:自己|自身)?一定(?:的)?体力值?/, () => void e.timed.push({ who: "self", kind: "regen", turns: battleLong0(), f: 1 / 8 }));
  // (使用后N回合内，)每回合回复(自己)最大体力值的1/6 (灵风拂面): for those rounds, else the battle.
  r.take(/每回合回复(?:自己|自身)?最大体力值的?(\d+%|\d+\/\d+)/, (m) => {
    const within = r.d.match(/(\d+)回合内/);
    e.timed.push({ who: "self", kind: "regen", turns: within ? num(within[1]) : battleLong0(), f: frac(m[1]) });
  });
  r.take(/每回合(?:结束时)?回复(?:自己|自身)?(\d+)~(\d+)点体力值?/, (m) => void e.timed.push({ who: "self", kind: "regen", turns: battleLong0(), a: num(m[1]), b: num(m[2]) }));
  r.take(/每回合回复(?:自己|自身)?(\d+)点体力值?/, (m) => {
    // 使用后3回合内每回合回复100点体力值 (魂封太古): for those rounds.
    const within = r.d.match(/使用后(\d+)回合内/);
    e.timed.push({ who: "self", kind: "regen", turns: within && !/持续\d+回合|无限回合/.test(r.d) ? num(within[1]) : battleLong0(), n: num(m[1]) });
  });
  // 清空全场双攻等级 / (自身在场时)全场双攻等级无法提升.
  r.take(new RegExp(`清空全场(${STAT_LIST})(?:等级)?`), (m) => void (e.resetStats = statsOf(m[1])));
  r.take(new RegExp(`(?:自身在场时)?全场(${STAT_LIST})(?:等级)?无法提升`), () => void e.timed.push({ who: "both", kind: "noRise", turns: 99 }));
  // 当受到攻击伤害大于自身最大体力值N%时，(则)消耗1层X(，)提升….
  r.take(new RegExp(`当受到(?:攻击)?伤害大于(?:自身|自己)最大体力值(?:的)?(\\d+)%时，?(?:则)?消耗1层([^，。；、\\s＿]{1,6}?(?:之印|印记|印))，?提升(?:自己|自身)(${STAT_LIST})(?:等级)?(\\d+)级`), (m) => {
    e.timed.push({ who: "self", kind: "onhurt", turns: 99, chance: 100, minFrac: num(m[1]) / 100, useMark: m[2], stats: statsOf(m[3]), delta: num(m[4]), selfStage: true });
  });

  // ---- More of the 超奥义 and the later skills (2014): states, the marks the 亚比's other skills
  // give, heals, 诅咒. RECONSTRUCTED where the words give no number: 一定概率 30%, 一定体力值 1/8
  // of the most 体力, 一定的护盾 1/10 of it.
  const chanceOf = (s: string | undefined) => (s ? num(s) : 30);
  const namedFx = (n: string): SkillEffects | undefined => {
    const w = NAMED[n];
    if (!w || triggerDepth > 2) return undefined;
    triggerDepth++;
    try {
      return readWith(w, true).fx;
    } finally {
      triggerDepth--;
    }
  };
  const noFx = (): SkillEffects => ({ stages: [], statuses: [], timed: [] });
  // Before the era's status readers take their chance: 每回合(末)(都)有N%概率令对方X / N回合内每次受到攻击可以抵抗N点.
  r.take(new RegExp(`每回合(?:末)?都?有(\\d+)%概率令对方(${ST})`), (m) => void e.timed.push({ who: "foe", kind: "plague", turns: battleLong0(turnsOf(r.d, 3)), chance: num(m[1]), status: statusOf(m[2]) }));
  r.take(/(?:使用后|命中后)?(\d+)回合内每次受到攻击(?:自己)?可以抵抗(\d+)点伤害值?/, (m) => void e.timed.push({ who: "self", kind: "absorb", turns: num(m[1]), n: num(m[2]) }));
  r.take(new RegExp(`(?:使用后)?(\\d+)回合内每次受到攻击有(\\d+)%概率令对方((?:${ST})(?:[，、或](?:${ST}))+)`), (m) => {
    const pool = m[3].split(/[，、或]/).map((w) => statusOf(w));
    e.timed.push({ who: "self", kind: "onhurt", turns: num(m[1]), chance: num(m[2]), pool });
  });
  // The skills the 超奥义 set off: 灵兽之域·北 / 东, 焚羽新生, 不朽圣体, 天尊圣魂, 超·幻翼, 魔·啸傲, 玄王甲, 炽火令, 上古逆鳞.
  r.take(/每回合受到攻击(?:则)?令对方受到(\d+)点伤害/, (m) => void e.timed.push({ who: "self", kind: "reflect", turns: battleLong0(), n: num(m[1]) }));
  r.take(new RegExp(`(?<=\\d+%)受到攻击有?(\\d+)%概率令对方(${ST})`), (m) => void e.timed.push({ who: "self", kind: "onhurt", turns: battleLong0(), chance: num(m[1]), status: statusOf(m[2]) }));
  r.take(new RegExp(`每回合全场(?:亚比)?(?:叠加|获得)(\\d+)(?:~(\\d+))?层${MARK}`), (m) => void e.timed.push({ who: "self", kind: "stackEachTurn", turns: battleLong0(), mark: m[3], a: num(m[1]), b: m[2] ? num(m[2]) : num(m[1]), bothSides: true }));
  r.take(/重置全场(?:亚比)?(?:的)?状态/, () => {
    e.resetFoe = true;
    e.resetSelf = true;
  });
  r.take(new RegExp(`提升全场(?:亚比)?(?:的)?(${STAT_LIST})(?:等级)?(\\d+)级`), (m) => void e.stages.push({ self: true, stats: statsOf(m[1]), delta: num(m[2]), chance: 100 }, { self: false, stats: statsOf(m[1]), delta: num(m[2]), chance: 100 }));
  r.take(/提升(?:自身|自己)(\d+)回合(\d+)%(?:的)?伤害(?:抗性|抵抗能力)/, (m) => void e.timed.push({ who: "self", kind: "screen", turns: num(m[1]), phys: 1 - num(m[2]) / 100, spec: 1 - num(m[2]) / 100 }));
  r.take(/本回合受到伤害则(?:有)?(\d+)%(?:概率)?回复所有体力值?/, (m) => void e.timed.push({ who: "self", kind: "onhurt", turns: 1, chance: num(m[1]), once: true, then: { ...noFx(), healFull: true } }));
  r.take(new RegExp(`(?:并且|并)?受到攻击则(?:有)?(?:(\\d+)%|一定)?概率提升(?:自身|自己)(${STAT_LIST})(?:等级)?(\\d+)级`), (m) => void e.timed.push({ who: "self", kind: "onhurt", turns: battleLong0(), chance: chanceOf(m[1]), stats: statsOf(m[2]), delta: num(m[3]), selfStage: true }));
  r.take(/每回合提升(?:自身|自己)?技能固伤(\d+)点和(速度|攻击|特攻|防御|特防)(\d+)点/, (m) => void e.timed.push({ who: "self", kind: "ptsEachTurn", turns: turnsOf(r.d, 3), add: num(m[1]), stats: statsOf(m[2]), n: num(m[3]) }));
  r.take(new RegExp(`随机提升(?:自身|自己)(${STAT_LIST})(?:中)?任意(?:项)?属性共(\\d+)级(?:，?回合末(?:有)?(?:一定)?概率(?:额外)?提升1次(?:，?(?:自身)?([^，。；、\\s＿]{1,6}?)越多，?概率越高)?)?`), (m) => {
    e.stages.push({ self: true, stats: statsOf(m[1]), delta: 1, chance: 100, spread: num(m[2]) });
    if (/回合末/.test(m[0])) e.timed.push({ who: "self", kind: "stagesEachTurn", turns: 1, chance: 30, stats: statsOf(m[1]), delta: 1, spread: num(m[2]), ...(m[3] ? { markChance: m[3] } : {}) });
  });
  r.take(new RegExp(`(?:且)?每次受到伤害(\\d+)%概率(?:削弱|降低)对方(${STAT_LIST})(?:等级)?(\\d+)级`), (m) => void e.timed.push({ who: "self", kind: "onhurt", turns: turnsOf(r.d, 99), chance: num(m[1]), stats: statsOf(m[2]), delta: -num(m[3]) }));
  r.take(/(?:，)?(?:自身|自己)?体力(?:值)?低于最大值(?:的)?(\d+)%(?:时)?则?触发(?:技能)?([^，。；、\s＿]+)/, (m) => {
    const then = namedFx(m[2]);
    if (!then) return false;
    e.timed.push({ who: "self", kind: "onhurt", turns: 99, chance: 100, below: num(m[1]) / 100, once: true, then });
  });
  r.take(/(?:(\d+)回合内)?每回合燃烧对方最大体力值(?:的)?(\d+%)/, (m) => void e.timed.push({ who: "foe", kind: "dot", turns: m[1] ? num(m[1]) : turnsOf(r.d, 5), f: frac(m[2]) }));
  r.take(/(?:，)?任意([^，。；、\s＿]{1,3}?)系技能均可刷新([^，。；、\s＿]{2,4}?)的?持续回合数/, (m) => {
    const d = e.timed.find((x) => x.kind === "dot" && x.who === "foe");
    if (!d || ATTRS[m[1]] === undefined) return false;
    d.refreshAttr = ATTRS[m[1]];
  });
  r.take(new RegExp(`每回合吸取(?:对方)?(?:伤害)?抵抗能力(\\d+)%(?:并(?:有)?(?:一定)?概率吸取(?:对方)?(${STAT_LIST})(?:等级)?(\\d+)级)?`), (m) => {
    e.timed.push({ who: "self", kind: "stealEachTurn", turns: battleLong0(), f: num(m[1]) / 100, ...(m[2] ? { stats: statsOf(m[2]), delta: num(m[3]), chance: 30 } : {}) });
  });
  // 进入N回合(的)X状态 / 进入无限回合X状态; 在X状态中….
  r.take(/(?:并)?(?:使)?(?:自身|自己)?进入(无限|\d+)回合(?:的)?([^，。；、\s＿]{2,4}?)状态/, (m) => void e.timed.push({ who: "self", kind: "state", turns: m[1] === "无限" ? 99 : num(m[1]), mark: m[2] }));
  r.take(/在([^，。；、\s＿]{2,4}?)状态中(?:，)?提升(?:自身|自己)(?:伤害)?抗性(\d+)%(?:但)?(必定被技能命中)?/, (m) => {
    const turns = e.timed.find((x) => x.kind === "state" && x.mark === m[1])?.turns ?? 99;
    e.timed.push({ who: "self", kind: "screen", turns, phys: 1 - num(m[2]) / 100, spec: 1 - num(m[2]) / 100, whileState: m[1] });
    if (m[3]) e.timed.push({ who: "self", kind: "exposed", turns, whileState: m[1] });
  });
  r.take(/在([^，。；、\s＿]{2,4}?)状态中每回合(?:再)?回复(?:自身|自己)最大体力值(?:的)?(\d+%)/, (m) => void e.timed.push({ who: "self", kind: "regen", turns: 99, f: frac(m[2]), whileState: m[1] }));
  r.take(/(?:使用后)?每回合(?:末)?提升(?:自身|自己)任意(?:1项)?属性(\d+)级/, (m) => void e.timed.push({ who: "self", kind: "stagesEachTurn", turns: battleLong0(), chance: 100, stats: [...ALL_STATS], pick: 1, delta: num(m[1]) }));
  // 每回合概率进入狂战，在狂战回合将无法使用X系以外的大部分属性技能 (RECONSTRUCTED: 大部分 as all).
  r.take(/(?:使用后)?每回合(?:有)?(?:(\d+)%|一定)?概率进入([^，。；、\s＿:]{2,6}?)(?:状态)?，?在\2回合(?:将)?无法使用([^，。；、\s＿]{1,3}?)系以外的?(?:大部分)?属性技能/, (m) => {
    e.timed.push({ who: "self", kind: "stateEachTurn", turns: 99, chance: chanceOf(m[1]), then: { ...noFx(), timed: [{ who: "self", kind: "state", turns: 2, mark: m[2], onlyAttr: ATTRS[m[3]] }] } });
  });
  // 概率进入希望曙光状态：至少保留1点体力值并且技能X效果概率翻倍.
  r.take(/(?:并)?(?:每回合)?(?:有)?(?:(\d+)%|一定)?概率进入([^，。；、\s＿:]{2,6}?)状态:至少保留1点体力值?(?:并且|并)?(?:技能)?([^，。；、\s＿]{2,6}?)效果概率翻倍/, (m) => {
    const then = { ...noFx(), timed: [{ who: "self" as const, kind: "state" as const, turns: 2, mark: m[2], doubles: m[3] }, { who: "self" as const, kind: "hold" as const, turns: 2 }] };
    e.timed.push({ who: "self", kind: "stateEachTurn", turns: 99, chance: chanceOf(m[1]), then });
  });
  r.take(/(?:本回合)?完全吸收对方(?:的)?攻击伤害值?来?回复(?:自身|自己)(?:的)?体力(?:值)?/, () => void (e.absorbHit = true));
  // 每次(自身)回复体力值时….
  r.take(new RegExp(`(?:使用后)?每次(?:自身|自己)回复体力值?时(?:有)?(?:(\\d+)%|一定)?概率提升(?:自身|自己)(${STAT_LIST})(?:等级)?(\\d+)级`), (m) => void e.timed.push({ who: "self", kind: "onheal", turns: battleLong0(), chance: chanceOf(m[1]), stats: statsOf(m[2]), delta: num(m[3]), selfStage: true }));
  r.take(/每次回复体力值?时将回复值的(\d+%)用于制造护盾(?:抵挡伤害)?/, (m) => void e.timed.push({ who: "self", kind: "onheal", turns: battleLong0(), chance: 100, f: frac(m[1]) }));
  r.take(/(?:并且|并)?对方每次回复体力值?时我方(?:有)?(?:(\d+)%|一定)?概率触发(?:技能)?([^，。；、\s＿]+)/, (m) => {
    const then = namedFx(m[2]);
    if (!then) return false;
    e.timed.push({ who: "foe", kind: "onheal", turns: battleLong0(), chance: chanceOf(m[1]), then, thenOther: true });
  });
  // The marks: 使对方每次获得X翻倍 / 使对方身上X印记翻倍并每次附带印记时额外多附带N层.
  r.take(/使对方每次获得([^，。；、\s＿]{1,6}?)翻倍/, (m) => void e.timed.push({ who: "foe", kind: "stackGain", turns: 99, mark: m[1], mult: 2 }));
  r.take(/使对方身上([^，。；、\s＿]{1,6}?)印记翻倍(?:并)?(?:每次附带印记时额外多附带(\d+)层)?/, (m) => {
    e.stacksDouble = { who: "foe", name: m[1] };
    if (m[2]) e.timed.push({ who: "self", kind: "stackGive", turns: 99, mark: m[1], n: num(m[2]) });
  });
  r.take(/攻击附带(\d+%)伤害转化来?回复体力效果/, (m) => void e.timed.push({ who: "self", kind: "drain", turns: 99, f: frac(m[1]) }));
  r.take(/提升(?:自身|自己)([^，。；、\s＿]{1,3}?)系抗性(\d+)%/, (m) => {
    if (ATTRS[m[1]] === undefined) return false;
    e.timed.push({ who: "self", kind: "screen", turns: battleLong0(), phys: 1 - num(m[2]) / 100, spec: 1 - num(m[2]) / 100, attr: ATTRS[m[1]] });
  });
  // The other's marks: 每次受到带有X的目标攻击… / 每次攻击带有X的目标… / 免疫拥有X的亚比的…攻击.
  r.take(/(?:使用后)?每次受到带有([^，。；、\s＿]{1,6}?)的目标攻击则扣除对方一定体力值/, (m) => void e.timed.push({ who: "self", kind: "onhurt", turns: battleLong0(), chance: 100, ifFoeMark: m[1], hurtF: 1 / 8 }));
  r.take(/(?:使用后)?每次攻击带有([^，。；、\s＿]{1,6}?)的目标则获得一定的?(?:[^，。；、\s＿]{0,4}?)护盾(?:并(?:有)?(?:(\d+)%|一定)?概率回复(?:自身|自己)(\d+%)最大体力值)?/, (m) => {
    e.timed.push({ who: "self", kind: "onhit", turns: battleLong0(), chance: 100, ifFoeMark: m[1], shieldF: 0.1 });
    if (m[3]) e.timed.push({ who: "self", kind: "onhit", turns: battleLong0(), chance: chanceOf(m[2]), ifFoeMark: m[1], healF: frac(m[3]) });
  });
  r.take(/每回合(?:有)?(?:(\d+)%|一定)?概率免疫拥有([^，。；、\s＿]{1,6}?)的?亚比的(普通|特殊)攻击/, (m) => {
    const c = chanceOf(m[1]);
    e.timed.push({ who: "self", kind: "dodge", turns: battleLong0(), ...(m[3] === "普通" ? { phys: c } : { spec: c }), ifFoeMark: m[2] });
  });
  r.take(/每回合(?:有)?(?:(\d+)%|一定)?概率免疫双防数值之和低于我方的?亚比(?:的)?技能/, (m) => void e.timed.push({ who: "self", kind: "dodge", turns: battleLong0(), phys: chanceOf(m[1]), spec: chanceOf(m[1]), ifWeaker: true }));
  r.take(new RegExp(`每次受到具有([^，。；、\\s＿]{1,6}?)的亚比攻击时(?:有)?(?:一定)?概率提升(?:自身|自己)(${STAT_LIST})(?:等级)?(\\d+)级[；，]?(?:对方身上印记越多，?概率越高)?`), (m) => {
    e.timed.push({ who: "self", kind: "onhurt", turns: battleLong0(), chance: 0, chanceByMark: 20, ifFoeMark: m[1], stats: statsOf(m[2]), delta: num(m[3]), selfStage: true });
  });
  // 每次受到伤害则回合末获得N层X / 每当自身体力流失则回合末提升X技能威力N%.
  r.take(new RegExp(`每次受到伤害则?回合末获得(\\d+)层${MARK}`), (m) => void e.timed.push({ who: "self", kind: "hurtStack", turns: battleLong0(), mark: m[2], n: num(m[1]) }));
  r.take(/(?:使用后)?每当(?:自身|自己)体力流失，?则?回合末提升(?:自身|自己)([^，。；、\s＿]{1,3}?)技能威力(\d+)%/, (m) => void e.timed.push({ who: "self", kind: "hurtPower", turns: battleLong0(), attr: ATTRS[m[1]], mult: 1 + num(m[2]) / 100 }));
  // 每回合使全场任一亚比获得X N层 / 当Y以外亚比身上X达N层时则令对方Z.
  r.take(/每回合使全场任一亚比获得([^，。；、\s＿]{1,6}?)(\d+)层/, (m) => void e.timed.push({ who: "self", kind: "stackEachTurn", turns: battleLong0(), mark: m[1], a: num(m[2]), b: num(m[2]), eitherSide: true }));
  r.take(new RegExp(`当[^，。；、\\s＿]{1,8}?以外亚比身上([^，。；、\\s＿]{1,6}?)达(\\d+)层时则?令对方(${ST})`), (m) => {
    e.timed.push({ who: "self", kind: "stackAt", turns: battleLong0(), mark: m[1], n: num(m[2]), consume: num(m[2]), onOther: true, then: { ...noFx(), statuses: [{ name: statusOf(m[3]), chance: 100 }] } });
  });
  r.take(/下回合令对方作用于我方身上的?技能无效/, () => void e.timed.push({ who: "self", kind: "untouchable", turns: 2 }, { who: "self", kind: "nostatus", turns: 2 }, { who: "self", kind: "guard", turns: 2 }));
  // 每次攻击令对方附加X且概率Y / 出手前未受到伤害则引爆X吸取对方N点Z数值.
  r.take(new RegExp(`(?:使用后)?每次攻击令对方附加([^，。；、\\s＿]{1,6}?)且(?:有)?(?:(\\d+)%|一定)?概率(${ST})`), (m) => {
    e.timed.push({ who: "self", kind: "onhit", turns: battleLong0(), chance: 100, stackFoe: m[1] }, { who: "self", kind: "onhit", turns: battleLong0(), chance: chanceOf(m[2]), status: statusOf(m[3]) });
  });
  r.take(new RegExp(`出手前未受到伤害则引爆([^，。；、\\s＿]{1,6}?)吸取对方(\\d+)点(${STAT_LIST})数值`), (m) => {
    e.timed.push({ who: "self", kind: "beforeAct", turns: battleLong0(), mark: m[1], then: { ...noFx(), statPts: [{ who: "foe", stats: statsOf(m[3]), n: num(m[2]), steal: true }] } });
  });
  // 提升(自身)全数值N点 / 提升自身X数值N点: points of the values (not 等级).
  r.take(new RegExp(`提升(?:自身|自己)?(全|${STAT_LIST})数值(\\d+)点`), (m) => void (e.statPts ??= []).push({ who: "self", stats: m[1] === "全" ? [...FIVE_STATS] : statsOf(m[1]), n: num(m[2]) }));
  // 吸取X外任意属性N级，每在场1回合额外再吸取1次，返回背包将重置.
  r.take(/吸取(?:对方)?([^，。；、\s＿]{1,2})外任意属性(\d+)级(?:，?每在场1回合额外再吸取1次)?(?:，?返回背包将重置)?/, (m) => {
    const ex = STAT_WORDS[m[1]] ?? [];
    e.stealStages = { stats: ALL_STATS.filter((k) => !ex.includes(k)), delta: num(m[2]), pick: 1, perRound: /每在场1回合/.test(m[0]) };
  });
  r.take(/期间对方增加的?体力(?:值)?会被扣除/, () => void e.timed.push({ who: "foe", kind: "healHurt", turns: 3 }));
  // 诅咒: on the attacker each blow taken (its damage healing the holder); the user's heal each blow given.
  r.take(/(?:使用后)?每次受到攻击则?(?:有)?(?:(\d+)%|一定)?概率令对方诅咒并将诅咒造成的伤害值?用于回复(?:自身|自己)/, (m) => void e.timed.push({ who: "self", kind: "onhurt", turns: battleLong0(), chance: chanceOf(m[1]), curse: true, healOther: true }));
  r.take(/每次攻击则?回复(?:自身|自己)【(\d+)%最大体力值\+(\d+)%伤害值】/, (m) => void e.timed.push({ who: "self", kind: "onhit", turns: battleLong0(), chance: 100, healF: num(m[1]) / 100, healDmg: num(m[2]) / 100 }));
  r.take(/当速度等级削至最低时(?:则)?效果变为(\d+)%概率令对方诅咒/, (m) => void (atMin = num(m[1])));
  r.take(/(?:并)?(?:有)?(?:(\d+)%|一定)?概率令对方诅咒|令对方诅咒/, (m) => void (e.curse = { chance: m[1] ? num(m[1]) : /概率/.test(m[0]) ? 30 : 100 }));
  // 每回合末吸取对方已X亚比N%当前体力值和全技能PPa~b点.
  r.take(new RegExp(`每回合末吸取对方已(${ST})的?亚比(\\d+%)当前体力值和全技能PP(\\d+)~(\\d+)点`), (m) => {
    const st = statusOf(m[1]);
    e.timed.push({ who: "foe", kind: "leech", turns: battleLong0(), f: frac(m[2]), cur: true, ifStatus: st }, { who: "foe", kind: "ppdrain", turns: battleLong0(), a: num(m[3]), b: num(m[4]), ifStatus: st });
  });
  // 将X燃烧伤害的N倍转化为自身体力值 / 效果结束时，引爆对方全场X扣除目标a~b点全技能PP值.
  r.take(/(?:并)?将([^，。；、\s＿]{2,4}?)燃烧伤害的(\d+)倍转化为(?:转化为)?(?:自身|自己)(?:的)?体力值?/, (m) => void e.timed.push({ who: "self", kind: "dotHeal", turns: battleLong0(), mark: m[1], mult: num(m[2]) }));
  r.take(/效果结束时，?引爆对方(?:全场)?([^，。；、\s＿]{1,6}?)扣除目标(\d+)~(\d+)点全技能PP值?/, (m) => void e.timed.push({ who: "self", kind: "fuse", turns: battleLong0(), mark: m[1], then: { ...noFx(), ppRange: { a: num(m[2]), b: num(m[3]), chance: 100 } } }));
  // 受到致命伤害时N%概率触发技能X (before the skills set off at once).
  r.take(/受到致命伤害时(?:有)?(\d+)%概率触发(?:技能)?([^，。；、\s＿]+)/, (m) => {
    const then = namedFx(m[2]);
    if (!then) return false;
    e.timed.push({ who: "self", kind: "onfatal", turns: 99, chance: num(m[1]), then });
  });
  // 降低对方全场拥有X的亚比N%伤害抗性 / 当X被击破时造成对方N%已损失体力值的伤害 / 击破X.
  r.take(/降低对方(?:全场)?拥有([^，。；、\s＿]{1,6}?)的亚比(\d+)%伤害(?:抗性|抵抗能力)/, (m) => void e.timed.push({ who: "foe", kind: "screen", turns: 99, phys: 1 + num(m[2]) / 100, spec: 1 + num(m[2]) / 100, whileMark: m[1] }));
  r.take(/当([^，。；、\s＿]{1,6}?)被击破时造成对方(\d+)%已损失体力值的伤害/, (m) => void e.timed.push({ who: "self", kind: "markBreak", turns: 99, mark: m[1], f: num(m[2]) / 100 }));
  r.take(/(?:并)?击破([^，。；、\s＿]{1,6}?之印)/, (m) => void (e.breakMark = m[1]));
  // (制造神峰山脉，)当自身受到伤害则反弹伤害，自身只承受N%；当自身体力值越低反弹伤害越多.
  r.take(/(?:制造[^，。；、\s＿]{2,4}?，)?当(?:自身|自己)受到伤害则反弹伤害，?(?:自身|自己)只承受(\d+)%[；，]?(?:当(?:自身|自己)体力值越低反弹伤害越多)?/, (m) => {
    const take = num(m[1]) / 100;
    e.timed.push({ who: "self", kind: "screen", turns: 99, phys: take, spec: take }, { who: "self", kind: "reflect", turns: 99, phys: (1 - take) / take, spec: (1 - take) / take, ...(/越低/.test(m[0]) ? { byLowHp: true } : {}) });
  });
  // 当盾被击破时则使全场获得N层X并麻痹对方.
  r.take(new RegExp(`当(?:护)?盾被(?:打|击)破时(?:则)?，?使全场获得(\\d+)层${MARK}(?:并(?:令)?(?:对方)?(${ST})(?:对方)?)?`), (m) => {
    e.timed.push({ who: "self", kind: "onbreak", turns: 99, then: { ...noFx(), statuses: m[3] ? [{ name: statusOf(m[3]), chance: 100 }] : [], stacks: [{ who: "both", name: m[2], n: num(m[1]) }] } });
  });
  // 电能: 若受到特殊(普通)攻击则获得1格正(负)电能 / 将所有电能充入体内，每1格….
  r.take(/若受到(特殊|普通)攻击则获得1格(正电能|负电能)/, (m) => void e.timed.push({ who: "self", kind: "onhurt", turns: battleLong0(), chance: 100, onlyKind: m[1] === "特殊" ? "spec" : "phys", selfStack: m[2] }));
  r.take(new RegExp(`(?:将)?所有电能充入体内，?每1格正电能提升(?:自身|自己)(\\d+)点(${STAT_RE})数值，?每1格负电能提升(?:自身|自己)(\\d+)点(${STAT_RE})数值[；，]?(?:每格电能回复(?:自身|自己)(\\d+%)最大体力值)?`), (m) => {
    const h = m[5] ? frac(m[5]) : undefined;
    e.perLayer = [{ name: "正电能", stats: statsOf(m[2]), n: num(m[1]), healF: h }, { name: "负电能", stats: statsOf(m[4]), n: num(m[3]), healF: h }];
  });
  // 当受到的伤害为2的倍数时，消耗1层X触发技能Y并永久提升自身N%的伤害抗性.
  r.take(/当受到的?伤害为2的倍数时，?消耗1层([^，。；、\s＿]{1,6}?)触发(?:技能)?([^，。；、\s＿]+?)并永久提升(?:自身|自己)(\d+)%的?伤害(?:抗性|抵抗能力)/, (m) => {
    const fx = namedFx(m[2]);
    if (!fx) return false;
    const then = { ...fx, timed: [...fx.timed, { who: "self" as const, kind: "screen" as const, turns: 99, phys: 1 - num(m[3]) / 100, spec: 1 - num(m[3]) / 100 }] };
    e.timed.push({ who: "self", kind: "onhurt", turns: 99, chance: 100, dmgEven: true, useMark: m[1], then });
  });
  // 每当自身体力值减少大于或等于当前体力值的1/N时，则概率触发技能X.
  r.take(/每当(?:自身|自己)体力值?减少大于或等于当前体力值的(\d+\/\d+)时，?则?(?:有)?(?:(\d+)%|一定)?概率触发(?:技能)?([^，。；、\s＿]+)/, (m) => {
    const then = namedFx(m[3]);
    if (!then) return false;
    e.timed.push({ who: "self", kind: "onhurt", turns: 99, chance: chanceOf(m[2]), minCurFrac: frac(m[1]), then });
  });
  r.take(/(?:对方全场)?每次攻击我方全场任一目标时，?(?:有)?(?:(\d+)%|一定)?概率将伤害全额用于回复目标/, (m) => void e.timed.push({ who: "self", kind: "soak", turns: 99, chance: chanceOf(m[1]) }));
  // 全场使用X技能时则回复自身N点体力值 / 非X系技能使用时消耗PP翻倍.
  r.take(/全场(?:每次)?使用([^，。；、\s＿]{1,3}?)(?:系)?技能(?:时)?(?:则)?回复(?:自身|自己)(\d+)点体力值?/, (m) => {
    if (ATTRS[m[1]] === undefined) return false;
    e.timed.push({ who: "self", kind: "useHeal", turns: 99, attr: ATTRS[m[1]], n: num(m[2]) });
  });
  r.take(/非([^，。；、\s＿]{1,3}?)系技能使用时消耗PP翻倍/, (m) => {
    if (ATTRS[m[1]] === undefined) return false;
    e.timed.push({ who: "self", kind: "ppTax", turns: 99, attr: ATTRS[m[1]] });
  });
  r.take(/使([^，。；、\s＿]{2,6}?)的技能在回合末(?:有)?(?:(\d+)%|一定)?概率再触发(?:1次|一次)/, (m) => void e.timed.push({ who: "self", kind: "echo", turns: 99, mark: m[1].replace(/法$/, ""), chance: chanceOf(m[2]) }));
  // 元素领域: 每回合使自身获得水火雷三种元素中的任意一种，每次被攻击有概率消耗1个元素….
  r.take(/每回合使(?:自身|自己)获得水火雷3种元素中的?任意1种/, () => void e.timed.push({ who: "self", kind: "stackEachTurn", turns: 99, mark: "元素", pool: ["水元素", "火元素", "雷元素"], a: 1, b: 1 }));
  r.take(/每次受到攻击有?(?:(\d+)%|一定)?概率消耗1个元素，?令对方进入冰冻、烧伤或麻痹/, (m) => void e.timed.push({ who: "self", kind: "onhurt", turns: 99, chance: chanceOf(m[1]), elements: true }));
  r.take(/[，；]?受到攻击则叠加效果/, () => void (stackUp = true));
  // 清空对方身上持续性效果 / 出手时若自身低于最大体力值N%则概率秒杀对方，攻击基础数值越高概率越高.
  r.take(/清空对方身上(?:的)?持续(?:性|技能)?(?:的)?效果/, () => void (e.clearFoeTimed = true));
  r.take(/出手时若(?:自身|自己)(?:体力值?)?低于最大体力值(?:的)?(\d+%)则(?:有)?(?:一定)?概率秒杀对方，?(攻击|特攻)基础数值越高概率越高/, (m) => void (e.ohkoIf = { chance: 0, cond: { selfHpBelow: frac(m[1]) }, byBase: m[2] === "特攻" ? "satk" : "atk" }));

  r.take(/(?:使用后)?(?:(\d+)回合)?提升(?:自身|自己)?抗性(\d+)%/, (m) => void e.timed.push({ who: "self", kind: "screen", turns: m[1] ? num(m[1]) : turnsOf(r.d, 99), phys: 1 - num(m[2]) / 100, spec: 1 - num(m[2]) / 100 }));

  // ---- the lasting effects in the words of 2013–14 (one rule for each shape, before the
  // stage changes of the moment would take their words)
  const ST_ACT = `(?:提升|削弱|降低)(?:自己|自身|对方)?${STAT_LIST}(?:等级)?各?\\d+(?:~\\d+)?级`;
  const HEAL_ACT = `回复(?:自己|自身)?\\d+点?体力值?`;
  const STATUS_ACT = `令对方(?:麻痹|冰冻|睡眠|烧伤|中毒|混乱|束缚|衰弱|寄生|害怕)`;
  const ACT = `(?:${ST_ACT}|${HEAL_ACT}|${STATUS_ACT})`;
  const ACTS = `${ACT}(?:(?:并|，|、|和|且)${ACT})*`;
  const turnsIn = (s: string | undefined, dflt: number) => (s ? num(s) : (() => { const m = r.d.match(/持续(\d+)回合/); return m ? num(m[1]) : dflt; })());
  /** The parts of an act: stage changes (on whom), a heal, a status on the other. */
  const acts = (s: string, self: boolean) => {
    const out: { stats?: StatKey[]; delta?: number; deltaMax?: number; selfStage?: boolean; heal?: number; status?: StatusName }[] = [];
    for (const m of s.matchAll(new RegExp(`(提升|削弱|降低)(自己|自身|对方)?(${STAT_LIST})(?:等级)?各?(\\d+)(?:~(\\d+))?级`, "g"))) {
      const on = m[2] ? m[2] !== "对方" : m[1] === "提升";
      out.push({ stats: statsOf(m[3]), delta: (m[1] === "提升" ? 1 : -1) * num(m[4]), ...(m[5] ? { deltaMax: (m[1] === "提升" ? 1 : -1) * num(m[5]) } : {}), selfStage: self ? on : !on });
    }
    for (const m of s.matchAll(/回复(?:自己|自身)?(\d+)点?体力值?/g)) out.push({ heal: num(m[1]) });
    for (const m of s.matchAll(/令对方(麻痹|冰冻|睡眠|烧伤|中毒|混乱|束缚|衰弱|寄生|害怕)/g)) out.push({ status: statusOf(m[1]) });
    return out;
  };
  // 提升自己技能威力N%(，持续N回合) / N%概率将伤害提升至N倍 / (每回合)N%概率免疫伤害(，持续N回合).
  r.take(/(?:使用后(\d+)回合内，?)?提升(?:自己|自身)的?技能威力(\d+)%/, (m) => void e.timed.push({ who: "self", kind: "power", turns: turnsIn(m[1], 3), mult: 1 + num(m[2]) / 100 }));
  r.take(/(\d+)%概率将伤害提升至(\d+(?:\.\d+)?)倍/, (m) => void (e.boost ??= []).push({ chance: num(m[1]), mult: Number(m[2]) }));
  r.take(/(?:使用后(\d+)回合内?，?)?(?:每回合)?有?(\d+)%概率免疫(?:所有)?伤害/, (m) => void e.timed.push({ who: "self", kind: "dodge", turns: turnsIn(m[1], 1), phys: num(m[2]), spec: num(m[2]) }));

  // 使用后N回合内(每次)受到攻击(则)(N%概率)…: on each blow it takes (onhurt; 本回合: this round).
  r.take(new RegExp(`(?:使用后|命中后)?(?:(\\d+)回合内?，?)?(?:命中后)?(?:本回合)?(?:每次|若)?受到攻击(?:则|都|时)?(?:(\\d+)%概率)?(${ACTS})`), (m) => {
    for (const a of acts(m[3], true)) e.timed.push({ who: "self", kind: "onhurt", turns: turnsIn(m[1], 1), chance: pct(m[2]), ...a });
  });
  // (使用后N回合内)每次攻击(对方)(N%概率)提升…，持续N回合: on each blow it lands, for its turns.
  r.take(new RegExp(`(?:使用后(\\d+)回合内，?)?每次攻击对方(?:(\\d+)%概率)?(${ACTS})`), (m) => {
    for (const a of acts(m[3], true)) e.timed.push({ who: "self", kind: "onhit", turns: turnsIn(m[1], 3), chance: pct(m[2]), ...a });
  });
  // 使用后N回合内(，)每次攻击(造成)伤害的N%转化(来)回复自己: a drain for its turns.
  r.take(/使用后(\d+)回合内，?每次攻击(?:造成)?(?:的)?伤害(?:值)?的(\d+)%转化来回复自己(?:体力值?)?/, (m) => void e.timed.push({ who: "self", kind: "drain", turns: num(m[1]), f: num(m[2]) / 100 }));
  // (使用后N回合内，)每回合结束时 回复 / N%概率令对方… / 降低对方…: at each round's end.
  r.take(/(?:使用后(\d+)回合内?，?)?(?:每回合结束时|每?回合末)(\d+)%概率令对方(?:进入)?(麻痹|冰冻|睡眠|烧伤|中毒|混乱|异常状态)/, (m) => {
    const st = m[3] === "异常状态" ? undefined : statusOf(m[3]);
    e.timed.push({ who: "foe", kind: "plague", turns: turnsIn(m[1], 3), chance: num(m[2]), ...(st ? { status: st } : { status: "麻痹", statusAlt: "混乱" }) });
  });
  // 攻击对方(单体)N次: N hits.
  r.take(/(?:攻击|撞击)对方(?:单体|全体|全场)?(\d+)次(?!数)/, (m) => (Number(m[1]) > 1 ? void (e.hits ??= [num(m[1]), num(m[1])]) : false));
  r.take(/1\/3概率秒杀对方单体，2\/3自己死亡/, () => {
    e.ohkoIf = { chance: 100 / 3 };
    e.ohkoFailFaint = true;
  });
  r.take(new RegExp(`^(提升|削弱)(自己|对方单体)(${STAT_LIST})等级(\\d+)级，持续(\\d+)回合$`), (m) => {
    e.stages.push({ self: m[2] === "自己", stats: statsOf(m[3]), delta: (m[1] === "提升" ? 1 : -1) * num(m[4]), chance: 100, turns: num(m[5]) });
  });
  r.take(/(\d+)%概率回复自己所有PP(\d+)点/, (m) => {
    e.ppSelf = num(m[2]);
    e.ppSelfChance = num(m[1]);
  });
  r.take(/(\d+)回合内附加(\d+)~(\d+)点伤害值?/, (m) => void e.timed.push({ who: "self", kind: "extra", turns: num(m[1]), a: num(m[2]), b: num(m[3]) }));
  r.take(/令对方衰弱，对方损失的体力值会逐渐增加(?:，持续(\d+)回合)?/, (m) => void e.statuses.push({ name: "衰弱", chance: 100, ...(m[1] ? { turns: [num(m[1]), num(m[1])] as [number, number] } : {}) }));
  r.take(/若对方体力值比自己多，则有(\d+)%概率平分双方体力值，持续(\d+)回合/, (m) => void e.timed.push({ who: "self", kind: "painsplit", turns: num(m[2]), chance: num(m[1]) }));
  r.take(/我方全体(数码)系亚比防御值增加(\d+)%，特防值增加\d+%，持续(\d+)回合/, (m) => {
    e.trait = { name: m[1] + "系", side: "self", statmult: { stats: ["def", "sdef"], mult: 1 + num(m[2]) / 100, turns: num(m[3]) } };
  });
  r.take(/使用后(\d+)回合内，每回合将自己所有PP值1点转化来回复(\d+)点体力值，可以叠加使用，最多叠加(\d+)次/, (m) => void e.timed.push({ who: "self", kind: "pphp", turns: num(m[1]), n: num(m[2]), stack: num(m[3]) }));
  r.take(/(\d+)回合内，对方提升能力等级也会给自己提升/, (m) => void e.timed.push({ who: "self", kind: "mirror", turns: num(m[1]) }));
  r.take(/持续(\d+)回合，自己属性能力等级不能被削弱；若对方提升它的属性能力等级，同样也会加给自己/, (m) => {
    e.timed.push({ who: "self", kind: "guard", turns: num(m[1]) });
    e.timed.push({ who: "self", kind: "mirror", turns: num(m[1]) });
  });
  r.take(/(?:使用后)?自身战斗力瞬间破表，额外增强自己双攻、双防和速度基础数值的(\d+)%，持续(\d+)回合/, (m) => void e.timed.push({ who: "self", kind: "statmult", turns: num(m[2]), stats: FIVE_STATS, mult: 1 + num(m[1]) / 100 }));
  r.take(new RegExp(`(\\d+)%概率令对方(${ST})，若暴击则(\\d+)%概率令对方(?:${ST})`), (m) => void e.statuses.push({ name: statusOf(m[2]), chance: num(m[1]), condChance: { cond: { crit: true }, chance: num(m[3]) } }));
  r.take(/使用后(\d+)回合内，若当回合对方不使用攻击技能，则当回合结束时扣除对方(\d+)点体力值/, (m) => void e.timed.push({ who: "foe", kind: "punish", turns: num(m[1]), n: num(m[2]) }));
  r.take(/恢复自己所有被削弱的属性能力等级并清除自己的不良状态，且(\d+)~(\d+)回合内不受不良状态影响/, (m) => {
    e.restoreOwn = { chance: 100 };
    e.cure = true;
    e.timed.push({ who: "self", kind: "nostatus", turns: num(m[2]), turnsMin: num(m[1]) });
  });
  r.take(/(?:使用后，)?(\d+)%概率闪避特殊攻击技能造成的伤害，持续(\d+)~(\d+)回合/, (m) => void e.timed.push({ who: "self", kind: "dodge", turns: num(m[3]), turnsMin: num(m[2]), spec: num(m[1]) }));
  r.take(/连续攻击对方(\d+)~(\d+)回合，威力每回合递增/, (m) => void (e.rollout = { turns: num(m[2]), min: num(m[1]) }));
  r.take(new RegExp(`(\\d+)%概率令对方(${ST})同时(${ST})`), (m) => {
    e.statuses.push({ name: statusOf(m[2]), chance: num(m[1]) }, { name: statusOf(m[3]), chance: 100, cond: { landed: true } });
  });
  // Skills that work with another one (its name: the user used it, and its effect lasts).
  const mk = (n: string): Cond => ({ mark: n.replace(/[“”"]/g, "") });
  r.take(/若存在技能(\S+?)的效果，此技能威力可以再增加(\d+)/, (m) => void (e.powerIf ??= []).push({ cond: mk(m[1]), power: num(m[2]) }));
  r.take(/使用后能给\S+?类的技能附加特殊效果|并且下次使用\S+?技能效果提升/, () => undefined);
  r.take(/有(\S+?)效果存在的话，能将伤害值的(1\/3)转化来回复自己体力值/, (m) => void (e.powerIf ??= []).push({ cond: mk(m[1]), drain: frac(m[2]) }));
  r.take(/有(\S+?)效果存在的话，有一定概率令对方处于各种异常状态/, (m) => {
    for (const st of BAD_STATUSES) e.statuses.push({ name: st, chance: 30 / BAD_STATUSES.length, cond: mk(m[1]) });
  });
  r.take(/恢复被降低的属性/, () => void (e.restoreOwn = { chance: 100 }));
  r.take(/有(\S+?)存在的话，回复效果提升至(1\/2)/, (m) => void (e.powerIf ??= []).push({ cond: mk(m[1]), heal: frac(m[2]) }));
  r.take(new RegExp(`(\\d+)%概率削弱对方(${STAT_LIST})(\\d+)级；有(\\S+?)存在的话，额外增加(\\d+)%概率`), (m) => {
    e.stages.push({ self: false, stats: statsOf(m[2]), delta: -num(m[3]), chance: num(m[1]), condChance: { cond: mk(m[4]), chance: num(m[1]) + num(m[5]) } });
  });
  r.take(/有(\S+?)存在的话，增加(\d+)次攻击/, (m) => void (e.hitsIf = { cond: mk(m[1]), add: num(m[2]) }));
  r.take(/消耗(\d+)倍的技能PP提升\S+的效果/, (m) => void (e.ppCost = num(m[1])));
  r.take(/使用(\S+?)后技能威力可提升至(\d+)/, (m) => void (e.powerIf ??= []).push({ cond: mk(m[1]), set: num(m[2]) }));
  r.take(/使用技能(\S+?)后，本技能威力提升(\d+)%/, (m) => void (e.powerIf ??= []).push({ cond: mk(m[1]), mult: 1 + num(m[2]) / 100 }));
  r.take(/命中则令对方获得(陶醉)标记，对方双攻基础数值减少(\d+)%；若对方已陶醉则(?:(\d+)%概率(提升自身双防等级1级|令对方混乱)|将伤害值的(\d+)%转化来回复自己)/, (m) => {
    e.markFoe = { name: m[1], downPct: num(m[2]) };
    const c: Cond = { foeMark: m[1] };
    if (m[5]) (e.powerIf ??= []).push({ cond: c, drain: num(m[5]) / 100 });
    else if (/混乱/.test(m[4])) e.statuses.push({ name: "混乱", chance: num(m[3]), cond: c });
    else e.stages.push({ self: true, stats: ["def", "sdef"], delta: 1, chance: num(m[3]), cond: c });
  });
  r.take(/先复制对方上回合使用的技能的威力的一半，加上本技能的威力/, () => void (e.copyPower = true));
  r.take(/削弱对方全体(光明)与(暗黑)技能威力的(\d+)%，效果持续(\d+)回合/, (m) => {
    for (const a of [m[1], m[2]]) e.timed.push({ who: "foe", kind: "power", turns: num(m[4]), mult: 1 - num(m[3]) / 100, attr: ATTRS[a] });
  });
  r.take(/使用后，下次出手攻击对方时，吸取(\d+)%体力值用来回复自己/, (m) => void e.timed.push({ who: "self", kind: "drain", turns: 99, f: num(m[1]) / 100, once: true }));
  r.take(/若自己速度快过对方，则无视对方本回合攻击/, () => {
    e.protect = true;
    e.protectIfFirst = true;
  });
  r.take(/(?:使用后)?受到伤害则减半，并额外提升自己伤害能力(\d+)%，持续(\d+)回合/, (m) => {
    e.timed.push({ who: "self", kind: "screen", turns: num(m[2]), phys: 0.5, spec: 0.5 });
    e.timed.push({ who: "self", kind: "power", turns: num(m[2]), mult: 1 + num(m[1]) / 100 });
  });
  r.take(/使用后受到伤害则减半，每次受到伤害都有(\d+)%概率削弱对方全属性(\d+)级，持续(\d+)回合/, (m) => {
    e.timed.push({ who: "self", kind: "screen", turns: num(m[3]), phys: 0.5, spec: 0.5 });
    e.timed.push({ who: "self", kind: "onhurt", turns: num(m[3]), chance: num(m[1]), stats: ALL_STATS, delta: -num(m[2]) });
  });
  r.take(/使用后(\d+)回合内，?自己受到特殊攻击时伤害减半；若受到普通攻击，则将受到伤害的(\d+\/\d+)返击对方/, (m) => {
    e.timed.push({ who: "self", kind: "screen", turns: num(m[1]), spec: 0.5 });
    e.timed.push({ who: "self", kind: "reflect", turns: num(m[1]), phys: frac(m[2]) });
  });
  r.take(/使用后(\d+)回合内受到普通或特殊攻击，都有(\d+)%概率令对方(烧伤)或者(睡眠)/, (m) => void e.timed.push({ who: "self", kind: "onhurt", turns: num(m[1]), chance: num(m[2]), status: statusOf(m[3]), statusAlt: statusOf(m[4]) }));
  r.take(/扣除对方单体(\d+)点体力值，自己回复(\d+)点体力值/, (m) => {
    e.dmg = { kind: "flat", n: num(m[1]) };
    e.dmgHeals = num(m[2]);
  });
  r.take(/若对方(烧伤)，自己回复(\d+\/\d+)体力值/, (m) => void (e.healAfter = { f: frac(m[2]), chance: 100, cond: { foeStatus: statusOf(m[1]) } }));
  r.take(/提升我方全体伤害(\d+)%，闪避等级(\d+)级/, (m) => {
    e.timed.push({ who: "self", kind: "power", turns: turnsOf(r.d, 3), mult: 1 + num(m[1]) / 100 });
    e.stages.push({ self: true, stats: ["eva"], delta: num(m[2]), chance: 100 });
  });
  r.take(new RegExp(`使用后，每回合提升自己(?:的)?(${STAT_LIST})(?:的)?等级各?(\\d+)级(?:，并提升自己伤害抵抗能力(\\d+)%)?，持续(\\d+)回合`), (m) => {
    e.timed.push({ who: "self", kind: "stagesEachTurn", turns: num(m[4]), stats: statsOf(m[1]), delta: num(m[2]), chance: 100 });
    if (m[3]) e.timed.push({ who: "self", kind: "screen", turns: num(m[4]), phys: 1 - num(m[3]) / 100, spec: 1 - num(m[3]) / 100 });
  });
  r.take(/(?:使用后接下来(\d+)回合，)?(?:自己|我方全体)?(光明|飞行)系技能威力提升(\d+)%，伤害抵抗(?:能力)?提升(\d+)%(?:，持续(\d+)回合)?/, (m) => {
    const turns = num(m[1] || m[5], turnsOf(r.d, 3));
    e.timed.push({ who: "self", kind: "power", turns, mult: 1 + num(m[3]) / 100, attr: ATTRS[m[2]] });
    e.timed.push({ who: "self", kind: "screen", turns, phys: 1 - num(m[4]) / 100, spec: 1 - num(m[4]) / 100 });
  });
  r.take(/(\d+)%概率作用给自己，(\d+)%概率作用给对方/, (m) => void (e.fate = num(m[1])));
  r.take(/每回合恢复(\d+)体力值，持续(\d+)回合/, (m) => void e.timed.push({ who: "self", kind: "regen", turns: num(m[2]), n: num(m[1]) }));
  r.take(/我方剩余体力值越少，对方剩余体力值越多，威力越大/, () => void (e.powerByHp = "low"));
  r.take(/对方剩余体力值越多，?威力越大/, () => void (e.powerByHp = "foeHigh"));
  r.take(/(?:本回合不行动|本回合停止行动|本回合休息，提升暴击率)，下回合(先发)?(?:自动)?攻击对方(?:单体)?/, (m) => {
    e.charge = true;
    if (m[1]) e.chargeFirst = true;
    if (/暴击/.test(m[0])) e.highCrit = true;
  });
  r.take(/下回合攻击对方(\d+)~(\d+)次/, (m) => {
    e.charge = true;
    e.hits = [num(m[1]), num(m[2])];
  });
  r.take(/给(?:自己的伤害|每次攻击)附加(\d+)点伤害值，持续(\d+)(?:回合|次攻击|次)/, (m) => void e.timed.push({ who: "self", kind: "extra", turns: num(m[2]), n: num(m[1]) }));
  r.take(/使用后(\d+)回合内，每回合将自己所有PP值1点转化来回复(\d+)点体力值(?:，可以叠加使用)?(?:，最多叠加\d+次)?/, (m) => void e.timed.push({ who: "self", kind: "pphp", turns: num(m[1]), n: num(m[2]) }));
  r.take(/若暴击，(?:则)?令对方(麻痹|害怕|混乱)/, (m) => void e.statuses.push({ name: statusOf(m[1]), chance: 100, cond: { crit: true } }));
  r.take(new RegExp(`若暴击，每次暴击提升自身(${STAT_LIST})(\\d+)级`), (m) => void e.stages.push({ self: true, stats: statsOf(m[1]), delta: num(m[2]), chance: 100, cond: { crit: true } }));
  r.take(/若造成的伤害值含9或为9的倍数，则(?:将伤害值的(\d+)%转化来回复自己|必定令对方(混乱))/, (m) => {
    if (m[1]) {
      e.drain = num(m[1]) / 100;
      e.drainCond = { nine: true };
    } else e.statuses.push({ name: statusOf(m[2]), chance: 100, cond: { nine: true } });
  });
  r.take(/若自己处于(束缚)状态，则将造成伤害的(1\/2)转化来回复自己/, (m) => {
    e.drain = frac(m[2]);
    e.drainCond = { selfStatus: [statusOf(m[1])] };
  });
  r.take(/若对方处于(烧伤)状态，则威力提升为(\d+(?:\.\d+)?)倍/, (m) => void (e.powerIf ??= []).push({ cond: { foeStatus: statusOf(m[1]) }, mult: num(m[2]) }));
  r.take(/(?:使用后)?自身战斗力瞬间破表，额外增强自己双攻、双防和速度基础数值的(\d+)%/, (m) => void (e.baseUp = { pct: num(m[1]), max: 1 }));
  r.take(/无视对方本回合攻击|无视当回合对方的伤害|闪避对方的攻击/, () => void (e.protect = true));
  r.take(/本回合若被对方打败，则立即恢复到生命最大值/, () => void (e.endure = "revive"));
  r.take(/使用后防御与攻击、特防与特攻属性等级交换/, () => void (e.swapOwnStages = true));
  r.take(/一场战斗使用次数越高，成功率越高/, () => void (e.grow = true));
  r.take(/扣除对方剩余体力值的(1\/2)来转化回复自己的体力值/, (m) => {
    e.dmg = { kind: "hpFrac", f: frac(m[1]) };
    e.dmgHeals = "all";
  });
  r.take(/(\d+)\/(\d+)概率令对方(害怕|麻痹|混乱)/, (m) => void e.statuses.push({ name: statusOf(m[3]), chance: (num(m[1]) * 100) / num(m[2]) }));
  r.take(/(?:并)?解除自己(冰冻|烧伤)状态/, (m) => void (e.unstatus = statusOf(m[1])));
  r.take(/给对方单体造成(\d+)伤害值；微弱伤害减半，克制伤害变为原来的(\d+(?:\.\d+)?)倍/, (m) => {
    e.dmg = { kind: "flat", n: num(m[1]) };
    e.dmgByType = true;
  });
  r.take(/持续(\d+)回合进入隐身状态，(\d+)%概率无视对方的特殊攻击，自己攻击等级下降(\d+)级，但受到普通攻击的伤害会加倍/, (m) => {
    e.timed.push({ who: "self", kind: "dodge", turns: num(m[1]), spec: num(m[2]) });
    e.timed.push({ who: "self", kind: "screen", turns: num(m[1]), phys: 2 });
    e.stages.push({ self: true, stats: ["atk"], delta: -num(m[3]), chance: 100 });
  });
  r.take(/替换亚比则会立即解除隐身状态/, () => undefined);
  r.take(/使用后(\d+)回合内，若受到伤害，则将伤害的(1\/3)返还给对方，并有(1\/3)的概率令对方(害怕)/, (m) => {
    e.timed.push({ who: "self", kind: "reflect", turns: num(m[1]), phys: frac(m[2]), spec: frac(m[2]) });
    e.timed.push({ who: "self", kind: "onhurt", turns: num(m[1]), chance: frac(m[3]) * 100, status: statusOf(m[4]) });
  });
  r.take(/令自身束缚(\d+)回合，\d+回合内每回合回复自身(\d+)点体力值/, (m) => {
    e.statuses.push({ name: "束缚", chance: 100, turns: [num(m[1]), num(m[1])], self: true });
    e.timed.push({ who: "self", kind: "regen", turns: num(m[1]), n: num(m[2]) });
  });
  r.take(/若对方烧伤，则将对方烧伤的体力值用来回复自己/, () => void e.timed.push({ who: "foe", kind: "leech", turns: 99, f: 1 / 8, while: "烧伤" }));
  r.take(/若对方害怕则吸取对方体力最大值的(1\/10)用来回复自己体力值/, () => undefined);
  r.take(/发动时此技能威力提升至(\d+)倍，但是命中很低/, (m) => {
    (e.boost ??= []).push({ chance: 100, mult: num(m[1]) });
    e.acc = 30;
  });
  r.take(/但是只有一半的命中率/, () => void (e.acc = 50));
  r.take(/自己速度比对方(慢|快)，则威力加倍，否则减半/, (m) => {
    const slow = m[1] === "慢";
    (e.powerIf ??= []).push({ cond: slow ? { slower: true } : { faster: true }, mult: 2 }, { cond: slow ? { faster: true } : { slower: true }, mult: 0.5 });
  });
  r.take(/若对方体力值比自己多，则发动2倍威力；若对方体力值比自己少，则发动1\/2倍威力/, () => {
    (e.powerIf ??= []).push({ cond: { foeHpMore: true }, mult: 2 }, { cond: { foeHpLess: true }, mult: 0.5 });
  });
  r.take(/自己体力值少于一半时，威力加倍；自己体力值小于1\/4时，威力提升至4倍/, () => {
    (e.powerIf ??= []).push({ cond: { selfHpBelow: 0.25 }, mult: 4 }, { cond: { selfHpBelow: 0.5 }, mult: 2 });
  });
  r.take(/(\d+)%概率秒杀对方，若对方处于(烧伤)状态，则秒杀概率翻倍/, (m) => {
    e.ohko = num(m[1]);
    e.ohkoDoubleIf = { foeStatus: statusOf(m[2]) };
  });
  r.take(/若对方处于(烧伤|冰冻|麻痹|睡眠)状态，有(\d+)%概率秒杀对方/, (m) => void (e.ohkoIf = { chance: num(m[2]), cond: { foeStatus: statusOf(m[1]) } }));
  r.take(/命中后(\d+)%概率秒杀对方且停止行动1回合|(\d+)%概率秒杀对方，秒杀后停止行动1回合/, (m) => {
    e.ohko = num(m[1] ?? m[2]);
    e.recharge = true;
  });
  r.take(/每次攻击都有(\d+)%的?概率直接秒杀对方/, (m) => void (e.ohko = num(m[1])));
  r.take(/秒杀体力值少于(\d+)点的对方/, (m) => void (e.ohkoIf = { chance: 100, hpBelow: num(m[1]) }));
  r.take(/回复自己全部体力值和技能PP/, () => {
    e.healFull = true;
    e.ppSelf = 99;
  });
  r.take(/消耗自己所有PP值，完全回复自己体力值并清除所有不良状态和被削弱的属性能力等级/, () => {
    e.ppSelfAll = true;
    e.healFull = true;
    e.cure = true;
    e.restoreOwn = { chance: 100 };
  });
  r.take(/恢复自己所有被削弱的属性能力等级并清除自己的不良状态，且(\d+)~(\d+)回合内不受不良状态影响/, (m) => {
    e.restoreOwn = { chance: 100 };
    e.cure = true;
    e.timed.push({ who: "self", kind: "nostatus", turns: num(m[2]) });
  });
  r.take(/若自己受到对方攻击，则令对方(混乱)和(中毒)/, (m) => void e.timed.push({ who: "self", kind: "onhurt", turns: 1, chance: 100, status: statusOf(m[1]), statusAlt: statusOf(m[2]), bothStatus: true }));
  r.take(/自己(?:速度|速度值)与对方(?:速度|速度值)比值越(大|小)，威力越(大|小)/, (m) => void (e.powerBySpeed = (m[1] === "大") === (m[2] === "大") ? "fast" : "slow"));
  r.take(/(?:(\d+)%概率)?复制对方(?:提升的)?(?:属性)?能力等级(?:效果)?(?:给自己)?/, (m) => void (e.copyFoeUps = { chance: pct(m[1]) }));
  r.take(/复制对方的能力等级/, () => {
    e.copyFoeUps = { chance: 100 };
    e.copyAll = true;
  });
  r.take(/(\d+)%概率夺取对方提升的属性能力等级加给自己，之后必定清除对方提升的属性能力等级/, (m) => {
    e.copyFoeUps = { chance: num(m[1]) };
    e.clearFoeUps = { chance: 100 };
  });
  r.take(/回合结束时为自己回复(\d+)(?:点)?体力值/, (m) => void e.timed.push({ who: "self", kind: "regen", turns: 1, n: num(m[1]) }));
  r.take(/一场战斗使用(?:多次|越多)，?则?(?:闪避)?成功率(?:会下降|逐渐降低)/, () => void (e.fade = true));
  r.take(new RegExp(`极大概率能够成功提升自己(${STAT_LIST})的等级各(\\d+)级，失败则扣除自己(\\d+)点体力值`), (m) => {
    e.stages.push({ self: true, stats: statsOf(m[1]), delta: num(m[2]), chance: 90 });
    e.failCost = num(m[3]);
  });
  r.take(/(?:先发；)?自己若受到伤害，则对方所有PP减少(\d+)点，持续(\d+)回合/, (m) => void e.timed.push({ who: "self", kind: "onhurt", turns: num(m[2]), chance: 100, n: num(m[1]) }));
  r.take(/若自己受到(?:伤害|攻击)，(?:有(\d+)%概率)?(?:则)?扣除对方(?:全部技能PP|所有PP)(\d+)点，持续(\d+)回合/, (m) => void e.timed.push({ who: "self", kind: "onhurt", turns: num(m[3]), chance: pct(m[1]), n: num(m[2]) }));
  r.take(/每回合扣除自己体力值(\d+)点，随机削弱对方1种属性的等级(\d+)级，持续(\d+)回合/, (m) => {
    e.timed.push({ who: "self", kind: "dot", turns: num(m[3]), n: num(m[1]) });
    e.timed.push({ who: "foe", kind: "stagesEachTurn", turns: num(m[3]), stats: ALL_STATS, delta: -num(m[2]), chance: 100, pick: 1 });
  });
  r.take(/清除双方所有的?(?:属性)?能力等级/, () => {
    e.resetFoe = true;
    e.resetSelf = true;
  });
  r.take(/将自己不良状态转移给对方/, () => void (e.passStatus = true));
  r.take(/若自己剩余体力值与满体力的比值小于对方，有(\d+)%概率按比例调换双方体力/, (m) => void (e.swapHpRatio = num(m[1])));
  r.take(/若对方处于(烧伤)状态，每回合削弱对方(攻击)等级(\d+)级，持续削弱回合数=烧伤回合数/, (m) => void e.timed.push({ who: "foe", kind: "stagesEachTurn", turns: 99, stats: statsOf(m[2]), delta: -num(m[3]), chance: 100, while: statusOf(m[1]) }));
  r.take(/若当回合抵挡对方伤害，并将对方造成伤害值的(1\/2)反击对方|若先发，当回合抵挡对方伤害，并将对方造成伤害值的(1\/2)反击对方/, (m) => void (e.shield = { take: 0, reflect: frac(m[1] ?? m[2]), ifFirst: true }));
  r.take(/(?:本回合)?(?:命中则)?(?:本回合)?(?:自己)?(?:承受|受到)伤害减半/, () => void (e.shield = { take: 0.5, reflect: 0 }));
  r.take(/此回合自己免受(普通攻击与特殊攻击|特殊攻击|普通攻击)造成的伤害/, (m) => void (e.shield = { take: 0, reflect: 0, ...(m[1] === "特殊攻击" ? { kind: "spec" as const } : m[1] === "普通攻击" ? { kind: "phys" as const } : {}) }));
  r.take(/若本回合受到攻击则令对方攻击无效/, () => void (e.shield = { take: 0, reflect: 0 }));
  r.take(/下回合(?:先发)?(?:自动)?攻击对方(?:单体)?(?![\d~])/, (m) => {
    e.charge = true;
    if (/先发/.test(m[0])) e.chargeFirst = true;
  });
  r.take(/使用后进入装弹状态，停止行动1回合，然后发射威力巨大的子弹攻击对方/, () => void (e.charge = true));
  r.take(/令冰冻中的对方所有技能PP每回合减少(\d+)点，持续到冰冻效果解除/, (m) => void e.timed.push({ who: "foe", kind: "ppdrain", turns: 99, n: num(m[1]), while: "冰冻" }));
  r.take(/束缚时每回合所有技能PP值-(\d+)/, (m) => void e.timed.push({ who: "foe", kind: "ppdrain", turns: 99, n: num(m[1]), while: "束缚" }));
  r.take(new RegExp(`(\\d+)%概率削弱对方(?:单体)?(${STAT_LIST})(?:的)?等级各?(\\d+)级，(?:若)?对方(冰冻|烧伤)(?:时)?，?削弱概率(?:会)?增加至(\\d+)%`), (m) => {
    e.stages.push({ self: false, stats: statsOf(m[2]), delta: -num(m[3]), chance: num(m[1]), condChance: { cond: { foeStatus: statusOf(m[4]) }, chance: num(m[5]) } });
  });
  r.take(new RegExp(`对方(麻痹|冰冻|烧伤|睡眠|混乱)时，(\\d+)%概率削弱对方(${STAT_LIST})(\\d+)级`), (m) => {
    e.stages.push({ self: false, stats: statsOf(m[3]), delta: -num(m[4]), chance: num(m[2]), cond: { foeStatus: statusOf(m[1]) } });
  });
  r.take(new RegExp(`(\\d+)%概率削弱对方(?:单体)?(${STAT_LIST})(?:等级)?(\\d+)级；?，?若(暴击|自己速度快过对方)(?:，)?(?:命中)?则?(\\d+)%(?:概率)?削弱对方(?:单体)?(?:${STAT_LIST})(?:等级)?\\d+级`), (m) => {
    const c: Cond = m[4] === "暴击" ? { crit: true } : { faster: true };
    e.stages.push({ self: false, stats: statsOf(m[2]), delta: -num(m[3]), chance: num(m[1]), condChance: { cond: c, chance: num(m[5]) } });
  });
  r.take(new RegExp(`(\\d+)%概率令对方(${ST})，若暴击则(\\d+)%概率令对方(?:${ST})`), (m) => {
    e.statuses.push({ name: statusOf(m[2]), chance: num(m[1]), doubleIf: { crit: true } });
  });
  r.take(new RegExp(`(\\d+)%概率令对方(${ST})并束缚对方(\\d+)~(\\d+)回合；若对方处于(冰冻)状态，则概率翻倍`), (m) => {
    e.statuses.push({ name: statusOf(m[2]), chance: num(m[1]), doubleIf: { foeStatus: statusOf(m[5]) } });
    e.statuses.push({ name: "束缚", chance: num(m[1]), turns: [num(m[3]), num(m[4])], doubleIf: { foeStatus: statusOf(m[5]) } });
  });
  r.take(new RegExp(`(\\d+)%概率令对方单体(冰冻)，造成冰冻时自己回复(\\d+\\/\\d+)体力值`), (m) => {
    e.statuses.push({ name: statusOf(m[2]), chance: num(m[1]) });
    e.healAfter = { f: frac(m[3]), chance: 100, cond: { landed: true } };
  });
  r.take(new RegExp(`(\\d+)%概率令对方睡眠，若成功令对方睡眠则提升自身(${STAT_LIST})等级各(\\d+)级`), (m) => {
    e.statuses.push({ name: "睡眠", chance: num(m[1]) });
    e.stages.push({ self: true, stats: statsOf(m[2]), delta: num(m[3]), chance: 100, cond: { landed: true } });
  });
  r.take(new RegExp(`若对方处于(?:不良|异常)状态，有?(\\d+)%概率令对方(${ST})`), (m) => void e.statuses.push({ name: statusOf(m[2]), chance: num(m[1]), cond: { foeStatus: "any" } }));
  r.take(new RegExp(`若对方(?:已)?(麻痹|束缚)，(?:则)?额外提升自己(${STAT_LIST})等级(\\d+)级`), (m) => void e.stages.push({ self: true, stats: statsOf(m[2]), delta: num(m[3]), chance: 100, cond: { foeStatus: statusOf(m[1]) } }));
  r.take(new RegExp(`如果对方处于(混乱|烧伤)状态，则削弱对方(${STAT_LIST})的等级各(\\d+)级`), (m) => void e.stages.push({ self: false, stats: statsOf(m[2]), delta: -num(m[3]), chance: 100, cond: { foeStatus: statusOf(m[1]) } }));
  r.take(/(?:若|如果)对方处于(烧伤)状态，则扣除对方所有技能(?:的)?PP(?:值)?(\d+)点/, (m) => void (e.ppFoe = { n: num(m[2]), chance: 100, cond: { foeStatus: statusOf(m[1]) } }));
  r.take(/若对方(?:已)?(麻痹)则附加(\d+)点固定伤害/, (m) => void (e.powerIf ??= []).push({ cond: { foeStatus: statusOf(m[1]) }, add: num(m[2]) }));
  r.take(/若对方处于(睡眠)状态，(\d+)%概率发动(\d+(?:\.\d+)?)倍威力/, (m) => void (e.boost ??= []).push({ chance: num(m[2]), mult: num(m[3]), cond: { foeStatus: statusOf(m[1]) } }));
  r.take(/如果对方处于(混乱)状态，则发动(\d+(?:\.\d+)?)倍伤害/, (m) => void (e.powerIf ??= []).push({ cond: { foeStatus: statusOf(m[1]) }, mult: num(m[2]) }));
  r.take(/若对方此回合不使用伤害型技能，则可发动(\d+(?:\.\d+)?)倍威力/, (m) => void (e.powerIf ??= []).push({ cond: { foeNoDamage: true }, mult: num(m[1]) }));
  r.take(/若本回合受到伤害则必定令对方(混乱)/, (m) => void e.statuses.push({ name: statusOf(m[1]), chance: 100, cond: { hurt: true } }));
  r.take(new RegExp(`若本回合未受到伤害，则降低对方单体(${STAT_LIST})各(\\d+)级`), (m) => void e.stages.push({ self: false, stats: statsOf(m[1]), delta: -num(m[2]), chance: 100, cond: { hurt: false } }));
  r.take(/若本回合未受到伤害，则回合结束时扣除对方(\d+)点体力值/, (m) => void (e.delayed = { who: "foe", turns: 0, kind: "flat", n: num(m[1]) }));
  r.take(/若对方处于(冰冻|混乱|麻痹)(?:状态)?，?(?:则)?可多攻击(\d+)次/, (m) => void (e.hitsIf = { cond: { foeStatus: statusOf(m[1]) }, add: num(m[2]) }));
  r.take(/若对方(束缚)，则必定攻击(\d+)次/, (m) => void (e.hitsIf = { cond: { foeStatus: statusOf(m[1]) }, set: num(m[2]) }));
  r.take(/若暴击，每次暴击均回复自身体力最大值的(\d+\/\d+)/, (m) => void (e.critHeal = frac(m[1])));
  r.take(/自己剩余体力值越少回复体力值越多/, () => void (e.healLost = 0.5));
  r.take(/并束缚对方，束缚回合数等于黏住的次数/, () => {
    e.statuses.push({ name: "束缚", chance: 100 });
    e.bindHits = true;
  });
  r.take(/随机召唤1~10块数码幻镜攻击对方单体；召唤幻镜数量为3时，令对方害怕；召唤幻镜数量为6时，令对方混乱；召唤幻镜数量为9时，令对方麻痹/, () => {
    e.hits = [1, 10];
    e.hitStatus = { 3: "害怕", 6: "混乱", 9: "麻痹" };
  });
  r.take(/向敌方扔出(\d+)~(\d+)个气球爆弹|射出(\d+)支毒箭攻击对方单体/, (m) => void (e.hits = m[3] ? [num(m[3]), num(m[3])] : [num(m[1]), num(m[2])]));
  r.take(/每支毒箭有/, () => void (e.perHit = true));
  r.take(/回合结束时回复对方体力值(\d+)点/, (m) => void (e.healFoeEnd = num(m[1])));
  r.take(/(?:使用后)?额外增强自己双攻、双防和速度基础数值的?(\d+)%，1场战斗最多增强(\d+)次/, (m) => void (e.baseUp = { pct: num(m[1]), max: num(m[2]) }));
  r.take(/令对方单体基础(攻击|特攻)值减少(\d+)点/, (m) => void (e.baseDown = { stat: m[1] === "攻击" ? "atk" : "satk", n: num(m[2]) }));
  r.take(/(\d+)%概率无视对方(?:防御|特防)提升的等级/, (m) => void (e.ignoreUps = num(m[1])));
  r.take(/一定概率令提升效果翻倍/, () => void (e.stageDouble = 30));
  r.take(/(\d+)%概率令自己或对方下回合停止行动1回合，若对方麻痹则自己下回合不会停止行动(?:，若对方害怕则对方下回合不会停止行动)?/, (m) => void (e.eitherStops = num(m[1])));
  r.take(/每次攻击威力增加(\d+)/, (m) => void (e.perHitPower = num(m[1])));
  r.take(/(?:先发；)?(?:连续攻击对方(?:单体)?(\d+)回合)，每回合威力增加(\d+)/, (m) => void (e.rollout = { turns: num(m[1]), add: num(m[2]) }));
  r.take(/每回合末均有(\d+)%概率令自己(混乱)/, (m) => void e.statuses.push({ name: statusOf(m[2]), chance: num(m[1]), self: true }));
  r.take(/连续(\d+)~(\d+)回合攻击对方(?:单体)?(?!随机)/, (m) => void (e.lock = { turns: [num(m[1]), num(m[2])], after: "none" }));
  r.take(/连续(?:攻击对方(?:单体)?(\d+)回合|(\d+)回合攻击对方(?:单体)?)，(?:威力十分巨大，)?之后自己(?:休息|停止行动)1回合/, (m) => void (e.lock = { turns: [num(m[1] ?? m[2]), num(m[1] ?? m[2])], after: "rest" }));
  r.take(/连续攻击对方单体(\d+)回合，(?=每次攻击)/, (m) => void (e.lock = { turns: [num(m[1]), num(m[1])], after: "none" }));
  // N回合自己停止行动，N回合后…: the user stops those turns; what comes after, at their end.
  r.take(/(\d+)回合自己停止行动，(\d+)回合后提升自己全属性(\d+)级/, (m) => {
    e.recharge = true;
    e.rechargeTurns = num(m[1]);
    e.delayed = { who: "self", turns: num(m[2]), kind: "stages", stats: ALL_STATS, delta: num(m[3]) };
  });
  r.take(/(先回复自己所有体力值，)?(\d+)回合自己停止行动，(\d+)回合后满状态回复并令对方害怕/, (m) => {
    if (m[1]) e.healFull = true;
    e.recharge = true;
    e.rechargeTurns = num(m[2]);
    e.delayed = { who: "self", turns: num(m[3]), kind: "rebirth" };
  });
  r.take(/(\d+)%概率(?:会)?使自己下回合处于异常状态/, (m) => void (e.delayed = { who: "self", turns: 0, kind: "badStatus", chance: num(m[1]) }));
  r.take(new RegExp(`(?:受到伤害|每回合受到伤害|每次受到伤害)(?:时|则)?，?(?:都有)?(?:(\\d+)%概率)?(提升|削弱)(自己|自身|对方)?(?:的)?(${STAT_LIST})(?:的)?(?:等级)?(?:各)?(\\d+)级(?:，持续(\\d+)回合)?`), (m) => {
    const self = m[3] !== "对方";
    e.timed.push({ who: "self", kind: "onhurt", turns: m[6] ? num(m[6]) : turnsOf(r.d, 5), chance: pct(m[1]), stats: statsOf(m[4]), delta: (m[2] === "提升" ? 1 : -1) * num(m[5]), selfStage: self });
  });
  r.take(new RegExp(`(?:(\\d+)回合内)?受到伤害(?:时)?，(?:(\\d+)%概率)?(?:提升自己)?(${STAT_LIST})(?:和(${STAT_LIST}))?的?等级(?:各)?提升(\\d+)级(?:，持续(\\d+)回合)?`), (m) => {
    e.timed.push({ who: "self", kind: "onhurt", turns: num(m[6] || m[1], 5), chance: pct(m[2]), stats: statsOf(m[3] + (m[4] ? "和" + m[4] : "")), delta: num(m[5]), selfStage: true });
  });
  r.take(new RegExp(`(?:受到伤害|每次受到伤害)(?:时)?(?:都有)?(\\d+)%概率(提升自己)(${STAT_LIST})等级(\\d+)级，持续(\\d+)回合`), (m) => {
    e.timed.push({ who: "self", kind: "onhurt", turns: num(m[5]), chance: num(m[1]), stats: statsOf(m[3]), delta: num(m[4]), selfStage: true });
  });
  r.take(new RegExp(`(?:使用后(\\d+)回合内，)?(?:每次)?受到伤害(?:时|都有)?(\\d+)%概率令对方(?:进入)?(${ST}|异常状态)`), (m) => {
    const any = m[3] === "异常状态";
    e.timed.push({ who: "self", kind: "onhurt", turns: num(m[1], turnsOf(r.d, 5)), chance: num(m[2]), status: any ? "麻痹" : statusOf(m[3]), ...(any ? { statusAlt: "睡眠" as StatusName } : {}) });
  });
  r.take(/使用后(\d+)回合内每次受到攻击则返还(\d+)点伤害给对方/, (m) => void e.timed.push({ who: "self", kind: "reflect", turns: num(m[1]), n: num(m[2]) }));
  r.take(/使用后(\d+)回合内，若受到伤害，则将伤害的(1\/3)返还给对方/, (m) => void e.timed.push({ who: "self", kind: "reflect", turns: num(m[1]), phys: frac(m[2]), spec: frac(m[2]) }));
  r.take(/使用后(\d+)回合内，将受到伤害的(\d+\/\d+)返还给对方，自身承受(\d+\/\d+)/, (m) => {
    e.timed.push({ who: "self", kind: "reflect", turns: num(m[1]), phys: frac(m[2]), spec: frac(m[2]) });
    e.timed.push({ who: "self", kind: "screen", turns: num(m[1]), phys: frac(m[3]), spec: frac(m[3]) });
  });
  r.take(/使用后接下来(\d+)回合，反击受到伤害的(\d+\/\d+)给对方，若自己被击败则无法反击/, (m) => void e.timed.push({ who: "self", kind: "reflect", turns: num(m[1]), phys: frac(m[2]), spec: frac(m[2]) }));
  r.take(/(?:额外)?提升(?:自己|自身)?(?:的)?(?:抵抗伤害能力|伤害抵抗能力|伤害抵抗)(\d+)%/, (m) => void e.timed.push({ who: "self", kind: "screen", turns: turnsOf(r.d, 3), phys: 1 - num(m[1]) / 100, spec: 1 - num(m[1]) / 100 }));
  r.take(/(?:额外)?提升(?:自己|我方全体)(?:的)?(?:伤害值的|伤害能力|伤害)(\d+)%/, (m) => void e.timed.push({ who: "self", kind: "power", turns: turnsOf(r.d, 3), mult: 1 + num(m[1]) / 100 }));
  r.take(/提升(水)系、(火)系技能威力(\d+)%/, (m) => {
    for (const a of [m[1], m[2]]) e.timed.push({ who: "self", kind: "power", turns: turnsOf(r.d, 3), mult: 1 + num(m[3]) / 100, attr: ATTRS[a] });
  });
  r.take(/(?:使用后)?(?:接下来的?(\d+)回合，)?给?(?:技能糖果炮弹的)?(?:下个回合的)?每次攻击附加(\d+)点伤害(?:值)?(?:和(\d+)%概率(害怕))?(?:，持续(\d+)回合)?/, (m) => {
    const turns = m[1] ? num(m[1]) : m[5] ? num(m[5]) : 2;
    e.timed.push({ who: "self", kind: "extra", turns, n: num(m[2]) });
    if (m[3]) e.timed.push({ who: "self", kind: "onhit", turns, chance: num(m[3]), n: 1 });
  });
  r.take(/每次暴击附加(\d+)点伤害值/, (m) => void e.timed.push({ who: "self", kind: "extra", turns: 1, n: num(m[1]), chance: -1 }));
  r.take(/接下来(\d+)回合，每回合攻击对方时均有(\d+)%概率令对方(麻痹)/, (m) => void e.timed.push({ who: "self", kind: "onhit", turns: num(m[1]), chance: num(m[2]), n: 3, status: statusOf(m[3]) }));
  r.take(/使用后(\d+)回合内，每回合有(\d+)%概率令对方单体(害怕)/, (m) => void e.timed.push({ who: "foe", kind: "plague", turns: num(m[1]), chance: num(m[2]), status: statusOf(m[3]) }));
  r.take(/使用后每次攻击有(\d+)%概率令对方害怕，并将伤害值的(\d+)%转化来回复自己，每回合结束时扣除自己(\d+)点体力值，持续(\d+)回合/, (m) => {
    const turns = num(m[4]);
    e.timed.push({ who: "self", kind: "onhit", turns, chance: num(m[1]), n: 1 });
    e.timed.push({ who: "self", kind: "drain", turns, f: num(m[2]) / 100 });
    e.timed.push({ who: "self", kind: "dot", turns, n: num(m[3]) });
  });
  r.take(new RegExp(`使用后(\\d+)回合内，提升自己(${STAT_LIST})等级各(\\d+)级，使用任何技能必定命中，每回合末扣除自己体力值(\\d+)点`), (m) => {
    const turns = num(m[1]);
    e.stages.push({ self: true, stats: statsOf(m[2]), delta: num(m[3]), chance: 100 });
    e.timed.push({ who: "self", kind: "sure", turns });
    e.timed.push({ who: "self", kind: "dot", turns, n: num(m[4]) });
  });
  r.take(new RegExp(`使用后，每回合提升自己(?:的)?(${STAT_LIST})(?:的)?等级各?(\\d+)级(?:，并提升自己伤害抵抗能力(\\d+)%)?，持续(\\d+)回合`), (m) => {
    e.timed.push({ who: "self", kind: "stagesEachTurn", turns: num(m[4]), stats: statsOf(m[1]), delta: num(m[2]), chance: 100 });
    if (m[3]) e.timed.push({ who: "self", kind: "screen", turns: num(m[4]), phys: 1 - num(m[3]) / 100, spec: 1 - num(m[3]) / 100 });
  });
  r.take(new RegExp(`且对方(束缚)时，每回合提升自己(${STAT_LIST})等级(\\d+)级`), (m) => void e.timed.push({ who: "self", kind: "stagesEachTurn", turns: 99, stats: statsOf(m[2]), delta: num(m[3]), chance: 100, whileOther: statusOf(m[1]) }));
  r.take(new RegExp(`且(衰弱)时对方每回合随机下降(\\d+)种属性`), (m) => void e.timed.push({ who: "foe", kind: "stagesEachTurn", turns: 99, stats: ALL_STATS, delta: -1, chance: 100, pick: num(m[2]), while: statusOf(m[1]) }));
  r.take(new RegExp(`(?:令对方(?:单体)?)?(\\d+)~(\\d+)回合(${ST})`), (m) => void e.statuses.push({ name: statusOf(m[3]), chance: 100, turns: [num(m[1]), num(m[2])] }));
  r.take(new RegExp(`(\\d+)%概率束缚对方(?:单体)?(?:(\\d+)~(\\d+)回合)?`), (m) => void e.statuses.push({ name: "束缚", chance: num(m[1]), ...(m[2] ? { turns: [num(m[2]), num(m[3])] as [number, number] } : {}) }));
  r.take(/一定概率麻痹对方单体，自己剩余体力值越少概率越高/, () => void e.statuses.push({ name: "麻痹", chance: 20, byLowHp: true }));
  r.take(/自己体力值越低，睡眠成功率越高/, () => void e.statuses.push({ name: "睡眠", chance: 20, byLowHp: true }));
  r.take(new RegExp(`自己损失体力越多，令对方(${ST})的概率越大`), (m) => void e.statuses.push({ name: statusOf(m[1]), chance: 10, byLowHp: true }));
  r.take(/令对方单体烧伤，自己速度提升的等级越高，烧伤对方的概率越高/, () => void e.statuses.push({ name: "烧伤", chance: 30, bySpeed: true }));
  r.take(new RegExp(`(?:(\\d+)%概率|一定概率)令对方(?:单体)?(?:处于)?(${ST})(?:、(${ST}))?(?:、(${ST}))?(?:或者|或)(${ST})`), (m) => {
    const names = [m[2], m[3], m[4], m[5]].filter(Boolean) as StatusName[];
    const chance = m[1] ? num(m[1]) : 30;
    for (const n of names) e.statuses.push({ name: n, chance: chance / names.length });
  });
  r.take(new RegExp(`(?:(\\d+)%概率|一定概率)(?:令|使)?对方(?:单体|全体|全场)?(?:处于|进入)?(?:任意1种|各种)?(?:不良或异常|不良|异常)状态`), (m) => {
    const chance = m[1] ? num(m[1]) : 30;
    for (const s of BAD_STATUSES) e.statuses.push({ name: s, chance: chance / BAD_STATUSES.length });
  });
  r.take(new RegExp(`(\\d+)%概率随机削弱对方(${STAT_RE})、(${STAT_RE})或(${STAT_RE})等级(\\d+)级`), (m) => {
    e.stages.push({ self: false, stats: statsOf(`${m[2]}和${m[3]}和${m[4]}`), delta: -num(m[5]), chance: num(m[1]), pick: [1, 1] });
  });
  r.take(/(\d+)%概率(?:削弱|降低)对方防御\+特防或攻击\+特攻(\d+)级/, (m) => {
    e.stages.push({ self: false, stats: [], delta: -num(m[2]), chance: num(m[1]), groups: [["def", "sdef"], ["atk", "satk"]] });
  });
  r.take(/(\d+)%概率扣光对方所有技能(?:的)?PP(?:点数)?|(\d+)%概率清除对方所有技能PP值/, (m) => void (e.ppFoe = { n: "all", chance: num(m[1] ?? m[2]) }));
  r.take(/(\d+)%概率清除对方所有技能PP(\d+)点/, (m) => void (e.ppFoe = { n: num(m[2]), chance: num(m[1]) }));
  r.take(/命中后消耗自己所有技能的PP/, () => void (e.ppSelfAll = true));
  r.take(/额外消耗自身所有技能PP值(\d+)点/, (m) => void (e.ppSelf = -num(m[1])));
  r.take(/回复自己所有PP值(\d+)点和(\d+)点体力值/, (m) => {
    e.ppSelf = num(m[1]);
    e.healFlat = num(m[2]);
  });
  r.take(/随机扣除对方单体的体力值和所有技能PP/, () => {
    e.dmg = { kind: "range", a: 50, b: 300 };
    e.ppFoe = { n: 2, chance: 100 };
  });
  r.take(/(?:先发；)?使用后接下来(\d+)回合，自己技能暴击概率提升至(\d+)%/, (m) => void e.timed.push({ who: "self", kind: "crit", turns: num(m[1]), chance: num(m[2]) }));
  // 使用后接下来2个回合有50%概率发动暴击 (赤影之镖).
  r.take(/使用后接下来(\d+)回合，?有(\d+)%概率发动暴击/, (m) => void e.timed.push({ who: "self", kind: "crit", turns: num(m[1]), chance: num(m[2]) }));
  r.take(/(\d+)回合内，?(?:自己的)?(?:属性)?(?:能力)?等级不会被削弱|(?:接下来)?(\d+)回合内?，自己的能力等级不会被削弱/, (m) => void e.timed.push({ who: "self", kind: "guard", turns: num(m[1] ?? m[2]) }));
  r.take(/持续(\d+)回合，自己属性能力等级不能被削弱(?:；若对方提升它的属性能力等级，同样也会加给自己)?/, (m) => void e.timed.push({ who: "self", kind: "guard", turns: num(m[1]) }));
  r.take(/(\d+)回合内，对方提升能力等级也会给自己提升/, () => void (e.copyFoeUps = { chance: 100 }));
  r.take(/(?:\d+回合内对方|两回合内对方)属性等级无法被提升或降低/, () => void e.timed.push({ who: "foe", kind: "lockStages", turns: 2 }));
  r.take(/(\d+)回合内对方属性等级无法被提升或降低/, (m) => void e.timed.push({ who: "foe", kind: "lockStages", turns: num(m[1]) }));
  r.take(/全场属性等级无法被提升或降低，持续(\d+)回合/, (m) => void e.timed.push({ who: "both", kind: "lockStages", turns: num(m[1]) }));
  r.take(/(?:若自己不死，则)?每回合扣除对方(\d+)点体力值/, (m) => void e.timed.push({ who: "foe", kind: "dot", turns: 99, n: num(m[1]) }));
  r.take(/(?:若|另外，)?自身不死，每回合扣除对方所有PP值(\d+)(?:~(\d+))?点|若自己不死，每回合扣除对方所有PP值(\d+)点/, (m) => void e.timed.push({ who: "foe", kind: "ppdrain", turns: 99, n: num(m[1] ?? m[3]) }));
  r.take(/(\d+)%概率令对方(?:单体)?害怕，对方害怕的同时，会吸取(1\/2)伤害值来回复自己/, (m) => {
    e.statuses.push({ name: "害怕", chance: num(m[1]) });
    e.drain = frac(m[2]);
    e.drainCond = { landed: true };
  });
  r.take(/若对方处于(麻痹)状态，将伤害值的(\d+)%转化来回复自己体力值/, (m) => {
    e.drain = num(m[2]) / 100;
    e.drainCond = { foeStatus: statusOf(m[1]) };
  });
  r.take(/若对方(睡眠)则将伤害值的(\d+)%转化来回复自己体力值/, (m) => {
    e.drain = num(m[2]) / 100;
    e.drainCond = { foeStatus: statusOf(m[1]) };
  });
  r.take(/将伤害值的(\d+)%转化来回复自己；若对方已(麻痹)则将伤害值的(\d+)%转化来回复自己/, (m) => {
    e.drain = num(m[1]) / 100;
    (e.powerIf ??= []).push({ cond: { foeStatus: statusOf(m[2]) }, drain: num(m[3]) / 100 });
  });
  r.take(/自己速度越快，给对方单体造成的伤害越多，自己回复的体力值也越多/, () => {
    e.powerBySpeed = "fast";
    e.drain = 0.5;
  });
  r.take(/(?:使用后，)?(\d+)%概率闪避(?:特殊攻击与普通攻击|普通攻击与特殊攻击)技能造成的伤害，持续(\d+)回合/, (m) => void e.timed.push({ who: "self", kind: "dodge", turns: num(m[2]), phys: num(m[1]), spec: num(m[1]) }));
  r.take(/持续(\d+)回合进入隐身状态，(\d+)%概率无视对方的特殊攻击/, (m) => void e.timed.push({ who: "self", kind: "dodge", turns: num(m[1]), spec: num(m[2]) }));
  r.take(/使用后自己进入隐身状态，(\d+)%概率闪避对方的伤害/, (m) => void e.timed.push({ who: "self", kind: "dodge", turns: turnsOf(r.d, 3), phys: num(m[1]), spec: num(m[1]) }));
  r.take(/(\d+)%概率令自己停止行动1回合|(\d+)%概率自己停止行动1回合/, (m) => {
    e.recharge = true;
    e.rechargeChance = num(m[1] ?? m[2]);
  });
  r.take(/命中后自己停止行动1回合/, () => void (e.recharge = true));
  r.take(/若击败对方，回合结束时回复自己(一半|\d+\/\d+)的?体力值/, (m) => void (e.healOnKO = frac(m[1])));
  r.take(/造成伤害等于自己等级的(\d+(?:\.\d+)?)倍/, (m) => void (e.dmg = { kind: "level", a: num(m[1]), b: num(m[1]) }));
  r.take(/(?:自己|自身)?(?:需要)?承受伤害值的(\d+\/\d+)/, (m) => void (e.recoil = frac(m[1])));
  r.take(/自己承受(\d+\/\d+)伤害/, (m) => void (e.recoil = frac(m[1])));
  r.take(/(?<!每回合)(?:自己|自身)(?:回复|恢复)(\d+\/\d+)(?:的)?体力值/, (m) => void (e.healAfter = { f: frac(m[1]), chance: 100 }));
  // 回复自己N点体力值和M点PP值 (冰灵新星).
  r.take(/(?:命中后)?回复(?:自己|自身)(\d+)点体力值和(\d+)点PP值?/, (m) => {
    e.healFlat = num(m[1]);
    e.ppSelf = num(m[2]);
  });
  r.take(/(?<!每回合|否则)(?:自己|自身)(?:回复|恢复)(\d+)点体力值/, (m) => void (e.healFlat = num(m[1])));
  r.take(/(\d+)%概率回复自己(\d+)点体力值/, (m) => {
    e.healFlat = num(m[2]);
    e.healChance = num(m[1]);
  });
  r.take(/回复最大体力值(\d+\/\d+)/, (m) => {
    e.heal = frac(m[1]);
    e.healAfter = { f: frac(m[1]), chance: 100 };
  });
  r.take(/每回合结束时扣除自己(\d+)点体力值，持续(\d+)回合/, (m) => void e.timed.push({ who: "self", kind: "dot", turns: num(m[2]), n: num(m[1]) }));
  r.take(/(?:自己|自身)(?:剩余)?体力值越多造成的伤害值越高|自己最大体力值越高则造成伤害越大/, (m) => {
    if (/剩余/.test(m[0])) e.powerByHp = "high";
  });
  r.take(/自身体力值越少威力越高/, () => void (e.powerByHp = "low"));
  r.take(/对方(攻击)和(特攻)等级越低，威力越大/, () => void (e.scale ??= []).push({ by: { kind: "stage", who: "foe", stats: ["atk", "satk"] }, up: false, on: "power", inc: true }));
  r.take(/自己双防越高，伤害越高，令对方害怕的概率越高|并有一定概率令对方害怕/, (m) => (/并有/.test(m[0]) ? void e.statuses.push({ name: "害怕", chance: 30 }) : undefined));
  r.take(/(?:在)?自己危在旦夕的时候，能发挥秒杀对方单体的巨大威力/, () => void (e.powerByHp = "low"));
  r.take(/1回合内攻击对方(?:单体)?(\d+)~(\d+)次，?(?:威力递增)?/, (m) => void (e.hits = [num(m[1]), num(m[2])]));
  r.take(/(?:自己|我方全体)?(?:“)?(光明|飞行)系(?:”)?技能威力提升(\d+)%，伤害抵抗(?:能力)?提升(\d+)%(?:，持续(\d+)回合)?/, (m) => {
    const turns = num(m[4], turnsOf(r.d, 3));
    e.timed.push({ who: "self", kind: "power", turns, mult: 1 + num(m[2]) / 100, attr: ATTRS[m[1]] });
    e.timed.push({ who: "self", kind: "screen", turns, phys: 1 - num(m[3]) / 100, spec: 1 - num(m[3]) / 100 });
  });
  r.take(/下回合使用(火|木)系技能威力(?:增加|上升)(\d+)%/, (m) => void e.timed.push({ who: "self", kind: "power", turns: 2, mult: 1 + num(m[2]) / 100, attr: ATTRS[m[1]] }));
  r.take(/接下来(\d+)回合提升我方全体队员抵抗普通攻击伤害的(\d+)%/, (m) => void e.timed.push({ who: "self", kind: "screen", turns: num(m[1]), phys: 1 - num(m[2]) / 100 }));
  r.take(/提升我方全体伤害(\d+)%，闪避等级(\d+)级/, (m) => {
    e.timed.push({ who: "self", kind: "power", turns: turnsOf(r.d, 3), mult: 1 + num(m[1]) / 100 });
    e.stages.push({ self: true, stats: ["eva"], delta: num(m[2]), chance: 100 });
  });
  // 全场 with a trait: each 亚比 in the fight that has it (the user, the foe, or both).
  r.take(/提升全场(超暗黑)亚比闪避(\d+)~(\d+)级/, (m) => void (e.trait = { name: m[1], stats: ["eva"], delta: num(m[2]), deltaMax: num(m[3]) }));
  r.take(/全场具有(\S+?)特性的亚比伤害增加(\d+)%，速度增加(\d+)级/, (m) => void (e.trait = { name: m[1], power: 1 + num(m[2]) / 100, stats: ["spd"], delta: num(m[3]) }));
  r.take(/(?:(\d+)%概率)?令对方停止行动1回合/, (m) => void e.statuses.push({ name: "害怕", chance: pct(m[1]) }));
  r.take(/使用后直到自己受到伤害，才削弱对方(攻击和特攻)的等级各(\d+)级/, (m) => void e.timed.push({ who: "self", kind: "onhurt", turns: 99, chance: 100, stats: statsOf(m[1]), delta: -num(m[2]), selfStage: false, n: 0, once: true }));
  r.take(/若自己出手速度快过对方，则恢复自己体力最大值的(\d+\/\d+)/, (m) => void (e.healAfter = { f: frac(m[1]), chance: 100, cond: { faster: true } }));
  r.take(/使用后防御与攻击，特防与特攻属性等级交换/, () => void (e.swapOwnStages = true));
  r.take(/若攻击次数为3的倍数，则提升自己(攻击和命中)等级各(\d+)级/, (m) => void e.stages.push({ self: true, stats: statsOf(m[1]), delta: num(m[2]), chance: 100, cond: { hitsMultipleOf: 3 } }));
  r.take(/若伤害超过(\d+)，则将对方的(防御和特防)的等级各(\d+)级转化给自己/, (m) => void (e.stealStages = { stats: statsOf(m[2]), delta: num(m[3]), minDmg: num(m[1]) }));

  // ---- order and accuracy
  r.take(/本回合休息，提升暴击率，下回合攻击对方单体/, () => {
    e.charge = true;
    e.highCrit = true;
  });
  r.take(/下回合必定命中(?:对方单体)?/, () => void e.timed.push({ who: "self", kind: "sure", turns: 2 }));
  r.take(/^先发|先发(?=；|，|;|,)/, () => void (e.first = true));
  r.take(/(?:^|；|;|，)后发(?=；|，|;|,|$)/, () => void (e.last = true));
  r.take(/必定命中|必中技除外/, (m) => (m[0] === "必定命中" ? void (e.sure = true) : undefined));
  r.take(/容易暴击|本回合提升暴击概率|暴击概率提升|自己提升暴击等级|提升暴击率/, () => void (e.highCrit = true));
  r.take(/一场战斗使用(?:次数越多|多次)，?(?:则)?成功率(?:会)?(?:越低|降低)(?:；使用失败则回复自己(\d+)点体力值?)?/, (m) => {
    e.fade = true;
    if (m[1]) e.failHeal = num(m[1]);
  });
  r.take(/(?:本回合)?受到伤害时至少为自己保留1点体力值/, () => void (e.hold = true));
  r.take(/无视对方攻击/, () => void (e.protect = true));

  // ---- power by circumstances
  r.take(/(?:若|当)?([^，；]*?)(?:时|的话)?，?(?:则|可)?(?:发动|威力)?(?:加倍|(\d+(?:\.\d+)?)倍威力|提升至(\d+(?:\.\d+)?)倍|威力加倍|威力提升至(\d+)|可发动(\d+(?:\.\d+)?)倍(?:威力|伤害))/, (m) => {
    const c = cond(m[1]);
    if (!c) return false;
    const mult = m[2] ? num(m[2]) : m[3] ? num(m[3]) : m[5] ? num(m[5]) : m[4] ? undefined : 2;
    (e.powerIf ??= []).push(m[4] ? { cond: c, set: num(m[4]) } : { cond: c, mult });
  });
  r.take(/若对方体力值比自己多，则发动2倍威力；若对方体力值比自己少，则发动1\/2倍威力/, () => {
    (e.powerIf ??= []).push({ cond: { foeHpMore: true }, mult: 2 }, { cond: { foeHpLess: true }, mult: 0.5 });
  });
  r.take(/自己体力值少于一半时，威力加倍；自己体力值小于1\/4时，威力提升至4倍/, () => {
    (e.powerIf ??= []).push({ cond: { selfHpBelow: 0.25 }, mult: 4 }, { cond: { selfHpBelow: 0.5 }, mult: 2 });
  });
  r.take(/令被束缚中的对方，承受(\d+(?:\.\d+)?)倍的伤害/, (m) => void (e.powerIf ??= []).push({ cond: { foeStatus: "束缚" }, mult: num(m[1]) }));
  r.take(/若对方处于(麻痹|烧伤)状态，(?:则)?必定暴击对方/, (m) => void (e.critIf = { foeStatus: statusOf(m[1]) }));
  // 对方体力值越低，威力越大 (幻化无常): by the other's 体力, not the user's.
  r.take(/对方(?:剩余)?体力值?越(低|少)，?(?:技能)?(威力|伤害)越(大|高)/, (m) => void (e.scale ??= []).push({ by: { kind: "hp", who: "foe" }, up: false, on: "power", inc: true }));
  r.take(/(?:自己)?(?:剩余)?(?:体力值?|损伤的体力值|损失体力)越(?:少|多|高|低)，?(?:技能)?(?:威力|附加伤害)越(?:大|高|多|低)|自己体力越少，威力越低|自己危在旦夕的时候，能发挥秒杀对方单体的巨大威力|自己当前的体力值越高，威力越大/, (m) => {
    const t = m[0];
    if (/秒杀/.test(t)) e.powerByHp = "low";
    // 损失的体力 grows as the HP falls: 损失越多 is the HP less, 损失越少 the HP more.
    else if (/损伤|损失/.test(t)) e.powerByHp = /越多/.test(t) ? "low" : "high";
    else if (/越(?:少|低)，(?:技能)?(?:威力|附加伤害)越(?:大|高|多)/.test(t)) e.powerByHp = "low";
    else e.powerByHp = "high";
  });
  r.take(/对方剩余体力值越多(?:威力越大)?|我方剩余体力值越少，对方剩余体力值越多，威力越大/, (m) => void (e.powerByHp = /我方/.test(m[0]) ? "low" : "foeHigh"));
  r.take(/(?:自己)?(?:与对方)?的?速度(?:比值|越快|等级越高|与对方速度比值越大)[^，；]*?(?:威力|伤害)越(?:大|高|多|小)|自己速度越快，爆发的威力也越大|我方速度等级与对方速度等级之差越大，伤害越高|对方速度等级越低，威力越大/, (m) => {
    e.powerBySpeed = /越小(?:威力越大)?$|比值越小威力越大/.test(m[0]) && !/越大，威力越小/.test(m[0]) ? "slow" : /越大，威力越小/.test(m[0]) ? "slow" : "fast";
  });
  r.take(/自己与对方的速度比值越小威力越大/, () => void (e.powerBySpeed = "slow"));
  // 自己攻击越高，伤害越大 and the like: a Scale (they did nothing before).
  r.take(/(?:自己|我方)?(?:的)?(?:攻击|特攻|双防等级|双防)(?:与对方(?:攻击|特攻))?(?:比值)?越(?:大|高)，?(?:则)?(?:威力|伤害)?越(?:大|高)|自己(?:当前)?(?:普通)?攻击越高(?:则)?造成伤害越大|自己特攻越高，伤害越高/, (m) => {
    const x = m[0].match(/^(.*?)越(高|大)，?(?:则)?(.*?)越(高|大)$/);
    const sc = x ? scaleOf(x[1], x[2], x[3] || "威力", x[4]) : undefined;
    if (sc) (e.scale ??= []).push(sc);
  });
  r.take(/(\d+)%概率(?:本回合)?(?:忽视|无视)对方(?:的)?(?:防御|特防)数值(?:的)?(\d+)%/, (m) => void (e.ignoreDefPart = { chance: num(m[1]), f: num(m[2]) / 100 }));
  r.take(/无视对方(?:防御|特防)/, () => void (e.ignoreDef = true));
  // 回复己方全体N点体力值 (比力闪光弹): the user's.
  r.take(/回复己方全体(\d+)点体力值?/, (m) => void (e.healFlat = num(m[1])));
  // 回复自身体力值200点 (天启之力) / 回复自身体力值的70% (元素之书).
  r.take(/回复(?:自身|自己)体力值(\d+)点/, (m) => void (e.healFlat = num(m[1])));
  r.take(/回复(?:自身|自己)体力值的(\d+)%/, (m) => void (e.healAfter = { f: num(m[1]) / 100, chance: 100 }));
  // 额外扣除对方当前体力值的30% (惩戒).
  r.take(/额外扣除对方当前体力值的(\d+)%/, (m) => void (e.extraCurFrac = num(m[1]) / 100));
  // 附加对方等级的1到2倍固定伤害值 (乾坤武斗击).
  r.take(/附加对方等级的(\d+)到(\d+)倍固定伤害值?/, (m) => void (e.fixedFoeLevel = [num(m[1]), num(m[2])]));
  // 对对方造成自己当前体力值3/4的伤害 (舍身诀).
  r.take(/对对方造成(?:自己|自身)当前体力值(?:的)?(\d+\/\d+|\d+%)的?伤害/, (m) => void (e.dmg = { kind: "selfHp", f: frac(m[1]) }));
  // (先发,)清除对方不良状态,每个不良状态令对方受到N点伤害 (炎烬归一).
  r.take(/清除对方(?:的)?不良状态[，,]每个不良状态令对方受到(\d+)点伤害/, (m) => {
    e.dmg = { kind: "perBad", n: num(m[1]) };
    e.cureFoe = true;
  });
  // (命中则)每回合扣除对方N(点)体力值(回复自己)，持续N回合 (引燃, 蚀魂之风).
  r.take(/(?:命中则)?每回合扣除对方(\d+)点?体力值?(回复自己)?，持续(\d+)回合/, (m) =>
    void e.timed.push({ who: "foe", kind: m[2] ? "leech" : "dot", turns: num(m[3]), n: num(m[1]) }));
  // 每回合回复全PP N点 (千里单骑) / 回合末自身所有技能PP+N (远古满月).
  r.take(/每回合回复(?:\d+点体力值?和)?全PP(\d+)点/, (m) => void e.timed.push({ who: "self", kind: "ppregen", turns: turnsOf(r.d, 3), n: num(m[1]) }));
  r.take(/(?<=体力值?|＿)和全PP(\d+)点/, (m) => (/每回合回复/.test(r.d) ? void e.timed.push({ who: "self", kind: "ppregen", turns: turnsOf(r.d, 3), n: num(m[1]) }) : false));
  r.take(/回合末自身所有技能PP\+(\d+)/, (m) => void e.timed.push({ who: "self", kind: "ppregen", turns: turnsOf(r.d, 3), n: num(m[1]) }));
  // 若体力比对方低则多攻击N次 (天芒击).
  r.take(/若(?:自己)?体力(?:值)?比对方低，?则?多攻击(\d+)次/, (m) => void (e.hitsIf = { cond: { foeHpMore: true }, add: num(m[1]) }));
  // 使用后N回合内技能伤害提升M% (龙皇之荣光).
  r.take(/使用后(\d+)回合内(?:技能)?(?:伤害|威力)提升(\d+)%/, (m) => void e.timed.push({ who: "self", kind: "power", turns: num(m[1]), mult: 1 + num(m[2]) / 100 }));
  // 扣除N点体力值 of the user (扬威天下: 先发，扣除300点体力值，…).
  r.take(/(?<=^|[，、])扣除(\d+)点体力值(?=，|$)/, (m) => void (e.selfCost = { n: num(m[1]) }));
  // N%概率回复(自己)最大体力值M% (无限冰龙魂).
  r.take(/(\d+)%概率回复(?:自己|自身)?(?:的)?最大体力值(?:的)?(\d+%|\d+\/\d+)/, (m) => void (e.healAfter = { f: frac(m[2]), chance: num(m[1]) }));
  // 命中则提升自己任意N项属性M级 (王之恩泽): N of all at random, once.
  r.take(/(?<!每回合|每次攻击|每次命中)提升(?:自己|自身)任意(\d+)项属性(?:等级)?(\d+)级/, (m) => void e.stages.push({ self: true, stats: [...ALL_STATS], delta: num(m[2]), chance: 100, pick: [num(m[1]), num(m[1])] }));
  // 爆发1~600点威力 (剑刃归宗).
  r.take(/(?:随机)?爆发(\d+)~(\d+)点?的?威力/, (m) => void (e.powerRange = [num(m[1]), num(m[2])]));
  // 提升自己攻击及任意2种属性能力等级各1级 (愿望烛光): 攻击 and 2 of the others at random.
  r.take(new RegExp(`提升(?:自己|自身)(${STAT_RE})及任意(\\d+)种属性(?:能力)?(?:等级)?各?(\\d+)级`), (m) => {
    const first = statsOf(m[1]);
    e.stages.push({ self: true, stats: first, delta: num(m[3]), chance: 100 });
    e.stages.push({ self: true, stats: ALL_STATS.filter((k) => !first.includes(k)), delta: num(m[3]), chance: 100, pick: [num(m[2]), num(m[2])] });
  });
  // (每次命中)随机提升攻击，命中，暴击和速度任意2种属性能力等级1级 (断罪十字).
  r.take(new RegExp(`(每次命中|每次攻击)?随机提升(?:自己|自身)?(${STAT_RE}(?:(?:、|，|和)${STAT_RE})+)(?:中)?任意(\\d+)(?:种|项)(?:的)?属性(?:能力)?(?:等级)?(\\d+)级`), (m) => {
    const stats = [...new Set(m[2].split(/、|，|和/).flatMap((w) => STAT_WORDS[w] ?? []))];
    e.stages.push({ self: true, stats, delta: num(m[4]), chance: 100, pick: [num(m[3]), num(m[3])] });
  });
  // (使用后N回合内)每回合末提升自己X、Y、Z中任意N项(的)属性等级1级 (王骑虎跃).
  r.take(new RegExp(`(?:使用后(\\d+)回合内)?每回合(?:末|结束时)提升(?:自己|自身)(${STAT_RE}(?:(?:、|，|和)${STAT_RE})+)中任意(\\d+)项(?:的)?属性(?:能力)?(?:等级)?(\\d+)级`), (m) => {
    const stats = [...new Set(m[2].split(/、|，|和/).flatMap((w) => STAT_WORDS[w] ?? []))];
    e.timed.push({ who: "self", kind: "stagesEachTurn", turns: m[1] ? num(m[1]) : turnsOf(r.d, 3), chance: 100, stats, pick: num(m[3]), delta: num(m[4]) });
  });
  // (命中则N回合内)提升自己X和Y数值N%(，持续N回合) (王之军势, 银光镭射): the values, not the levels.
  r.take(new RegExp(`(?:命中则)?(?:(\\d+)回合内)?提升(?:自己|自身)(${STAT_LIST})数值(\\d+)%`), (m) => {
    const turns = m[1] ? num(m[1]) : num(r.d.match(/持续(\d+)回合/)?.[1] ?? "3");
    e.timed.push({ who: "self", kind: "statmult", turns, stats: statsOf(m[2]), mult: 1 + num(m[3]) / 100 });
  });
  // 将对方(的)X和Y(的)等级(各)1级转化给自己, with no chance (炎能转化, under its condition).
  r.take(new RegExp(`(?<!%概率)将对方(?:的)?(${STAT_LIST})(?:的)?等级各?(\\d+)级转化给自己`), (m) => void (e.stealStages = { stats: statsOf(m[1]), delta: num(m[2]) }));
  // 清除对方X状态 (死之噩梦, 生之极乐: under 若对方X则…).
  r.take(new RegExp(`清除对方(?:的)?(${ST})状态`), (m) => void (e.clearFoeStatus = { name: statusOf(m[1]) }));
  // 使用后N回合内抵御对方M次攻击(，不能叠加) (气流护甲) / 令自己附加一层光影神盾，无效受到的2次攻击 (剑灵幻无壁).
  r.take(/(?:使用后(\d+)回合内)?抵御对方(\d+)次攻击(?:，不能叠加)?/, (m) => void e.timed.push({ who: "self", kind: "blockHits", turns: m[1] ? num(m[1]) : 99, n: num(m[2]) }));
  r.take(/令自己附加一层光影神盾，无效受到的?(\d+)次攻击/, (m) => void e.timed.push({ who: "self", kind: "blockHits", turns: 99, n: num(m[1]) }));
  // 吸取对方任意N项属性M级 (极龙引).
  r.take(/(?:(\d+)%概率)?吸取对方任意(\d+)项属性(?:等级)?(\d+)级/, (m) => void (e.stealStages = { stats: [...ALL_STATS], delta: num(m[3]), pick: num(m[2]), ...(m[1] ? { chance: num(m[1]) } : {}) }));
  // 释放强大的声波攻击全场6~30次 (咕咕咕咕).
  r.take(/(?:释放强大的声波)?攻击全场(\d+)~(\d+)次/, (m) => void (e.hits = [num(m[1]), num(m[2])]));
  // 命中则随机扣除对方全PP1-3点，并回复自己对方被扣除的PP数×100点体力值 (神翼净化).
  r.take(/(?:命中则)?随机扣除对方全PP(\d+)~(\d+)点，?并?回复自己对方被扣除的PP数[×xX*](\d+)点体力值/, (m) =>
    void (e.ppRange = { a: num(m[1]), b: num(m[2]), chance: 100, healPer: num(m[3]) }));
  // 每回合吸取对方80-150点体力，持续N回合 (龙耀).
  r.take(/每回合吸取对方(\d+)~(\d+)点体力值?，持续(\d+)回合/, (m) => void e.timed.push({ who: "foe", kind: "leech", turns: num(m[3]), a: num(m[1]), b: num(m[2]) }));
  // (并且)提升(自己)任意一项属性N级 (礼物之海, 逐莲): one of all at random.
  r.take(/(?<!每回合|每次攻击|每次命中)提升(?:自己|自身)?任意(?:一项|1项)?属性(\d+)级/, (m) => void e.stages.push({ self: true, stats: [...ALL_STATS], delta: num(m[1]), chance: 100, pick: [1, 1] }));
  // 造成我方等级2倍的固定伤害 (御海巨浪).
  r.take(/造成(?:我方|自己)等级(\d+)倍的?固定伤害/, (m) => void (e.dmg = { kind: "level", a: num(m[1]), b: num(m[1]) }));
  // 吸取对方当前体力的1/3 (森罗奥义).
  r.take(/吸取对方当前体力值?的(\d+\/\d+)/, (m) => {
    e.dmg = { kind: "hpFrac", f: frac(m[1]) };
    e.dmgHeals = "all";
  });
  // 命中后3回合内给对方造成流血效果，每回合扣除50点体力值 (次元斩).
  r.take(/(?:命中后)?(\d+)回合内给对方造成流血效果，每回合扣除(\d+)点体力值/, (m) => void e.timed.push({ who: "foe", kind: "dot", turns: num(m[1]), n: num(m[2]) }));
  // N%概率令对方停止行动 (日芒): 1 round.
  r.take(/(\d+)%概率令对方停止行动(?=$|，)/, (m) => void e.statuses.push({ name: "害怕", chance: num(m[1]) }));
  // 恢复我方被削弱的属性 (极光斩).
  r.take(/(?:(\d+)%概率)?(?:恢复|回复)(?:我方|自身)被削弱的属性(?:能力)?(?:等级)?/, (m) => void (e.restoreOwn = { chance: pct(m[1]) }));
  // 对方身上每个不良 / 负面状态会使(该技能)伤害增加N点 (轮回, 龙流破碎) / 转化效果提升N% (乾坤炮).
  r.take(/对方身上每个(?:不良|负面|异常)状态会使(?:该技能)?(?:的)?伤害增加(\d+)点?/, (m) => void (e.perFoeStatus = { ...e.perFoeStatus, fixed: num(m[1]) }));
  r.take(/对方身上每个(?:不良|负面|异常)状态会使转化效果提升(\d+)%/, (m) => void (e.perFoeStatus = { ...e.perFoeStatus, drain: num(m[1]) / 100 }));
  // 扣取当前体力值的1/4 (新月骑士): its cost, of the 体力 it has.
  r.take(/扣除(?:自己|自身)?当前体力值(?:的)?(\d+\/\d+)/, (m) => void (e.selfCost = { f: frac(m[1]), current: true }));
  // 扣取对方N点体力值 of a skill that does not attack (天神涤尘, 龙云): that much, fixed.
  r.take(/(?<=^|[，、])扣除对方(?:全体|单体)?(\d+)点体力值?(?=$|[，。])/, (m) => {
    if (/攻击/.test(r.d) || e.dmg) return false;
    e.dmg = { kind: "flat", n: num(m[1]) };
  });
  // 若未击杀对方则对方回复N体力值 (龙云): it heals the other at the round's end, if it stands.
  r.take(/(?:，)?若未击杀对方(?:，)?则对方回复(\d+)点?体力值?/, (m) => void (e.healFoeEnd = num(m[1])));
  // 命中后造成N-M点额外伤害 (沙尘暴; 每次攻击: each blow).
  r.take(/(?:命中后|每次攻击)?造成(\d+)[~-](\d+)点额外伤害/, (m) => void (e.fixedRange = [num(m[1]), num(m[2])]));
  r.take(/(\d+)%概率无视对方(?:防御|特防)提升的等级/, () => undefined);
  r.take(/连续(?:攻击对方(?:单体)?)?(\d+)回合(?:攻击对方(?:单体)?)?，?(?:每(?:回合|次)威力加倍|威力(?:每回合)?(?:增加|递增)|不管命中与否，每回合威力增加(\d+))/, (m) => void (e.rollout = { turns: num(m[1]), add: m[2] ? num(m[2]) : undefined, ...(/不管命中与否/.test(m[0]) ? { always: true } : {}) }));
  r.take(/连续攻击对方(\d+)~(\d+)回合，威力每回合递增/, (m) => void (e.rollout = { turns: num(m[2]) }));
  // After the user's own 元素庇护 or 千军万马 in this battle (RECONSTRUCTED: 大大提升 as double).
  r.take(/(?:使用(?:技能)?)?(元素庇护)后?威力(?:再)?加倍|使用(千军万马)后威力大大提升/, (m) => void (e.powerIf ??= []).push({ cond: mk(m[1] ?? m[2]), mult: 2 }));
  // The default of 连续攻击N回合 (rollout).
  r.take(/攻击失误则清除加倍效果/, () => undefined);
  r.take(/至少(?:能)?为(?:对方亚比|其)保留1点体力值/, () => void (e.falseSwipe = true));
  r.take(/若对方体力值多过自己，则将对方的体力值减为与自己相同/, () => void (e.endeavor = true));
  r.take(/(?:若对方体力值比自己多，则有(\d+)%概率)?平分(?:自己和对方单体|双方)的?(?:当前)?体力值/, (m) => {
    e.painSplit = true;
    if (m[1]) e.painSplitChance = num(m[1]);
  });
  r.take(/调换双方的体力值/, () => void (e.swapHp = true));

  // ---- lasting effects
  const endsOnSwitch = (s: string) => /(?:替换|交换)亚比(?:可)?解除|交换亚比解除效果|替换亚比后消失/.test(r.d) || /解除/.test(s);
  r.take(/下回合自己使用(\S{1,2}?)系技能威力加倍/, (m) => void e.timed.push({ who: "self", kind: "power", turns: 2, mult: 2, attr: ATTRS[m[1]] }));
  r.take(/给(?:自己的伤害|每次攻击)附加(\d+)点伤害值，持续(\d+)(?:回合|次攻击|次)/, (m) => void e.timed.push({ who: "self", kind: "extra", turns: num(m[2]), n: num(m[1]) }));
  r.take(/自己受到伤害则自动提升(速度)等级(\d+)级(?:，持续(\d+)回合)?/, (m) => void e.timed.push({ who: "self", kind: "onhurt", turns: m[3] ? num(m[3]) : 5, stats: statsOf(m[1]), delta: num(m[2]), chance: 100, selfStage: true }));
  r.take(/(\d+)%概率令攻击自己的对方进入(睡眠)状态/, (m) => void e.timed.push({ who: "self", kind: "onhurt", turns: 3, chance: num(m[1]), status: statusOf(m[2]) }));
  r.take(/(?:使用后)?受到伤害则减半，并额外提升自己伤害能力(\d+)%，持续(\d+)回合/, (m) => {
    e.timed.push({ who: "self", kind: "screen", turns: num(m[2]), phys: 0.5, spec: 0.5 });
    e.timed.push({ who: "self", kind: "power", turns: num(m[2]), mult: 1 + num(m[1]) / 100 });
  });
  r.take(/提升自己伤害抵抗能力(\d+)%，每回合回复自己(\d+)点体力值，持续(\d+)回合/, (m) => {
    e.timed.push({ who: "self", kind: "screen", turns: num(m[3]), phys: 1 - num(m[1]) / 100, spec: 1 - num(m[1]) / 100 });
    e.timed.push({ who: "self", kind: "regen", turns: num(m[3]), n: num(m[2]) });
  });
  r.take(/下回合先发攻击，扣除对方单体(\d+)点体力值/, (m) => {
    e.charge = true;
    e.chargeFirst = true;
    e.dmg = { kind: "flat", n: num(m[1]) };
  });
  r.take(/连续攻击对方(\d+)回合，之后提升自己/, (m) => {
    e.lock = { turns: [num(m[1]), num(m[1])], after: "none" };
    return false;
  });
  r.take(/连续攻击对方(\d+)回合，之后/, (m) => void (e.lock = { turns: [num(m[1]), num(m[1])], after: "none" }));
  r.take(/(?:本回合)?自己回复(\d+)点体力值保护自己/, (m) => void (e.healFlat = num(m[1])));
  r.take(/一定概率扣除对方单体(1\/4)体力值/, (m) => {
    e.dmg = { kind: "hpFrac", f: frac(m[1]) };
    e.dmgChance = 50;
  });
  r.take(/自己速度比对方慢，则威力加倍，否则减半/, () => void (e.powerIf ??= []).push({ cond: { slower: true }, mult: 2 }, { cond: { faster: true }, mult: 0.5 }));
  r.take(/每次受到攻击都有(\d+)%概率令对方(睡眠)，持续(\d+)回合/, (m) => void e.timed.push({ who: "self", kind: "onhurt", turns: num(m[3]), chance: num(m[1]), status: statusOf(m[2]) }));
  r.take(/使用后(\d+)回合内受到普通或特殊攻击，都有(\d+)%概率令对方(烧伤)或者(睡眠)/, (m) => void e.timed.push({ who: "self", kind: "onhurt", turns: num(m[1]), chance: num(m[2]), status: statusOf(m[3]), statusAlt: statusOf(m[4]) }));
  r.take(/暴击后(?=提升)/, () => void (e.stagesIfCrit = true));
  r.take(/回复敌我双方的体力值/, () => void (e.healBoth = true));
  r.take(/重置双方提升的能力等级，(\d+)%概率令对方当回合攻击难以命中/, (m) => {
    e.clearBothUps = true;
    e.timed.push({ who: "self", kind: "dodge", turns: 1, phys: num(m[1]), spec: num(m[1]) });
  });
  r.take(/(?:使用后)?接下来(\d+)回合，能将伤害值的(\d+)%转化来回复自己|使用后(\d+)回合内，能将伤害值的(\d+)%转化来回复自己/, (m) => void e.timed.push({ who: "self", kind: "drain", turns: num(m[1] ?? m[3]), f: num(m[2] ?? m[4]) / 100 }));
  r.take(/每回合扣除对方单体最大体力值的(\d+\/\d+)，持续(\d+)回合/, (m) => void e.timed.push({ who: "foe", kind: "dot", turns: num(m[2]), f: frac(m[1]) }));
  r.take(/接下来(\d+)回合若对方受到伤害，都可能被秒杀/, (m) => void e.timed.push({ who: "foe", kind: "doom", turns: num(m[1]), chance: 10 }));
  r.take(new RegExp(`对方每受到(烧伤|冰冻|束缚)伤害1次，就(提升自己|降低对方)(${STAT_LIST})(?:的)?等级(?:各)?(\\d+)级`), (m) => {
    const up = m[2] === "提升自己";
    e.timed.push({ who: up ? "self" : "foe", kind: "stagesEachTurn", turns: 99, stats: statsOf(m[3]), delta: (up ? 1 : -1) * num(m[4]), chance: 100, ...(up ? { whileOther: statusOf(m[1]) } : { while: statusOf(m[1]) }) });
  });
  r.take(/若对方处于(烧伤)状态，秒杀概率翻倍/, (m) => void (e.ohkoDoubleIf = { foeStatus: statusOf(m[1]) }));
  r.take(/(?:本回合)?自己若被对方打败，则扣除对方所有技能的PP/, () => void (e.grudge = true));
  r.take(/连续攻击对方(?:单体)?(\d+)回合，(?=每回合均有)/, (m) => void (e.lock = { turns: [num(m[1]), num(m[1])], after: "none" }));
  r.take(/每回合均有(?=\d+%概率令对方)/, () => undefined);
  r.take(/使用后本回合自己只承受对方一半的伤害，反击另一半伤害；?自己被击败(?:则)?无法反击/, () => void (e.shield = { take: 0.5, reflect: 0.5, ifAlive: true }));
  r.take(/提升我方全体伤害(\d+)%，(?=闪避)/, (m) => void e.timed.push({ who: "self", kind: "power", turns: turnsOf(r.d, 3), mult: 1 + num(m[1]) / 100 }));
  r.take(/若对方(烧伤)，自己回复(\d+\/\d+)体力值/, (m) => void (e.healAfter = { f: frac(m[2]), chance: 100, cond: { foeStatus: statusOf(m[1]) } }));
  r.take(/(\d+)回合内自己不受(睡眠)和(害怕)的状态影响/, (m) => void e.timed.push({ who: "self", kind: "nostatus", turns: num(m[1]), only: [statusOf(m[2]), statusOf(m[3])] }));
  r.take(/回合结束时消耗自己体力值到1点/, () => void (e.delayed = { who: "self", turns: 0, kind: "hpTo1" }));
  r.take(/但是必定能被普通系技能攻击命中且伤害加倍/, () => undefined);
  r.take(/(?:另外，)?自身不死，每回合扣除对方所有PP值(\d+)点/, (m) => void e.timed.push({ who: "foe", kind: "ppdrain", turns: 99, n: num(m[1]) }));
  r.take(/然后连续攻击对方(?:单体)?(\d+)回合/, (m) => void (e.lock = { turns: [num(m[1]), num(m[1])], after: "none" }));
  r.take(/被冰冻时，速度等级每回合削弱(\d+)级/, (m) => void e.timed.push({ who: "foe", kind: "stagesEachTurn", turns: 99, stats: ["spd"], delta: -num(m[1]), chance: 100, while: "冰冻" }));
  r.take(/随机攻击对方(\d+)~(\d+)回合/, (m) => void (e.lock = { turns: [num(m[1]), num(m[2])], after: "none" }));
  r.take(/完全吸收对方的伤害值来回复自己体力/, () => void (e.absorbHit = true));
  r.take(/使用后自己停止行动(\d+)回合/, (m) => {
    e.recharge = true;
    e.rechargeTurns = num(m[1]);
  });
  // regen
  r.take(/(?:3回合内|使用后3回合内)?每回合(?:自己)?(?:为我方全体|自己|自动)?(?:回复|恢复)(?:自己|该亚比|亚比)?(?:(\d+)点|最大体力值的(\d+\/\d+)|(\d+)点体力值|(\d+)体力值|(\d+\/\d+)体力值)?(?:体力值)?(?:，?(?:持续)?(\d+)回合(?:有效)?)?/, (m) => {
    const n = m[1] ?? m[3] ?? m[4];
    const turns = m[6] ? num(m[6]) : turnsOf(r.d, /无限/.test(r.d) ? 999 : 5);
    const f = m[2] ?? m[5];
    e.timed.push({ who: "self", kind: "regen", turns, ...(n ? { n: num(n) } : { f: f ? frac(f) : 1 / 16 }), endsOnSwitch: endsOnSwitch(m[0]) });
  });
  r.take(/(?:持续(\d+)回合)?(?:回复|恢复)(\d+)点体力值/, () => false);
  r.take(/每?回合结束时(?:回复|恢复)(?:最大体力值的)?(\d+\/\d+)(?:最大体力值?)?/, (m) => void e.timed.push({ who: "self", kind: "regen", turns: turnsOf(r.d, 3), f: frac(m[1]) }));
  r.take(/每回合结束时回复1\/10最大体力/, () => void e.timed.push({ who: "self", kind: "regen", turns: 5, f: 0.1 }));
  r.take(/(?:回合末回复的体力值=已损失体力值\/8|自己体力值损失越多回复越多|每回合结束时回复自己的体力值，自己的剩余体力值越少，回复量越多)，?(?:持续(\d+)回合)?/, (m) => void e.timed.push({ who: "self", kind: "regen", turns: m[1] ? num(m[1]) : turnsOf(r.d, 5), f: 1 / 8, lost: true }));
  r.take(/每回合均有(\d+)%概率回复自己所有体力值/, (m) => void e.timed.push({ who: "self", kind: "regen", turns: turnsOf(r.d, 5), f: 1, chance: num(m[1]) }));
  r.take(/每回合恢复(\d+)体力值，持续(\d+)回合，75%概率作用给自己，25%概率作用给对方/, (m) => void e.timed.push({ who: "self", kind: "regen", turns: num(m[2]), n: num(m[1]), chance: 75 }));
  r.take(/持续(\d+)回合回复(\d+)点体力值/, (m) => void e.timed.push({ who: "self", kind: "regen", turns: num(m[1]), n: num(m[2]) }));
  r.take(/(\d+)回合内每回合回复自身(\d+)点体力值/, (m) => void e.timed.push({ who: "self", kind: "regen", turns: num(m[1]), n: num(m[2]) }));
  r.take(/回合结束时恢复一定体力值/, () => void e.timed.push({ who: "self", kind: "regen", turns: 5, f: 1 / 16 }));
  r.take(/回合结束时(?:为自己|回复对方体力值)(?:回复)?(\d+)点体力值?/, (m) => (/对方/.test(m[0]) ? undefined : void e.timed.push({ who: "self", kind: "regen", turns: 1, n: num(m[1]) })));
  // leech
  r.take(/每回合(?:吸取|扣除)对方单体(?:最大体力值的(\d+\/\d+)|(\d+)点体力值)用来回复自己(?:体力值)?(?:，?持续(\d+)回合)?(?:，对木系无效)?/, (m) => {
    e.timed.push({ who: "foe", kind: "leech", turns: m[3] ? num(m[3]) : 99, ...(m[2] ? { n: num(m[2]) } : { f: frac(m[1]) }), ...(/木系无效/.test(m[0]) ? { attr: ATTRS.木 } : {}) });
  });
  r.take(/扣除对方(\d+\/\d+)的最大体力值来回复自己体力值，持续(\d+)回合/, (m) => void e.timed.push({ who: "foe", kind: "leech", turns: num(m[2]), f: frac(m[1]) }));
  r.take(/若对方处于睡眠中，夺取(\d+\/\d+)体力值用来回复自己/, (m) => {
    e.dmg = { kind: "hpFrac", f: frac(m[1]) };
    e.dmgHeals = "all";
    (e.powerIf ??= []).push({ cond: { foeStatus: "睡眠" }, mult: 1 });
  });
  // damage over time on the foe (or both)
  r.take(/(?:令对方单体)?(\d+)~(\d+)回合无法替换亚比，且每回合(?:扣除|损伤)最大体力值的(\d+\/\d+)/, (m) => {
    e.trap = [num(m[1]), num(m[2])];
    e.timed.push({ who: "foe", kind: "dot", turns: num(m[2]), f: frac(m[3]) });
  });
  r.take(/(?:令对方单体)?无法替换亚比，每回合扣除最大体力值的(\d+\/\d+)/, (m) => {
    e.trap = [5, 5];
    e.timed.push({ who: "foe", kind: "dot", turns: 5, f: frac(m[1]) });
  });
  r.take(/使用后(\d+)~(\d+)回合对方不能替换亚比，且每回合损伤最大体力值的(\d+\/\d+)/, (m) => {
    e.trap = [num(m[1]), num(m[2])];
    e.timed.push({ who: "foe", kind: "dot", turns: num(m[2]), f: frac(m[3]) });
  });
  r.take(/束缚对方单体，禁止对方替换亚比|束缚对方(?=$|，)/, () => {
    e.statuses.push({ name: "束缚", chance: 100 });
    e.trap = [4, 5];
  });
  r.take(/(?:若自己不死，)?每回合给对方(?:单体)?造成(\d+)点伤害值?(?:，持续(\d+)回合)?/, (m) => void e.timed.push({ who: "foe", kind: "dot", turns: m[2] ? num(m[2]) : 99, n: num(m[1]) }));
  r.take(/令对方单体每回合随机损失(\d+)~(\d+)点体力值，持续(\d+)回合/, (m) => void e.timed.push({ who: "foe", kind: "dot", turns: num(m[3]), a: num(m[1]), b: num(m[2]) }));
  r.take(/每回合结束时，均有(\d+)%概率令扣除对方单体最大体力值的(\d+)%，持续(\d+)回合/, (m) => void e.timed.push({ who: "foe", kind: "dot", turns: num(m[3]), f: num(m[2]) / 100, chance: num(m[1]) }));
  r.take(/令睡眠中的对方每回合扣除最大体力值的(\d+\/\d+)/, (m) => void e.timed.push({ who: "foe", kind: "dot", turns: 99, f: frac(m[1]), while: "睡眠" }));
  r.take(/(?:数码系亚比扣除自己最大体力值的1\/2，)?对方单体每回合扣除最大体力值的(\d+\/\d+)/, (m) => {
    e.timed.push({ who: "foe", kind: "dot", turns: 5, f: frac(m[1]) });
    if (/数码系/.test(m[0])) e.selfCost = { f: 0.5 };
  });
  r.take(/每回合扣除对方单体最大体力值的(\d+\/\d+)，无限回合/, (m) => void e.timed.push({ who: "foe", kind: "dot", turns: 999, f: frac(m[1]) }));
  r.take(/双方每回合均扣除自己最大体力值的(\d+\/\d+)，持续(\d+)回合/, (m) => void e.timed.push({ who: "both", kind: "dot", turns: num(m[2]), f: frac(m[1]) }));
  r.take(/每回合扣除双方体力值(\d+)点，持续(\d+)回合/, (m) => void e.timed.push({ who: "both", kind: "dot", turns: num(m[2]), n: num(m[1]) }));
  r.take(/(\d+)回合，(\d+)%概率扣除对方单体(\d+)点体力值，否则扣除自己(\d+)点体力值/, (m) => void e.timed.push({ who: "foe", kind: "gamble", turns: num(m[1]), chance: num(m[2]), n: num(m[3]), self: -num(m[4]) }));
  r.take(/(\d+)%概率扣除对方单体(\d+)点体力值，否则自己回复(\d+)点体力值，持续(\d+)回合/, (m) => void e.timed.push({ who: "foe", kind: "gamble", turns: num(m[4]), chance: num(m[1]), n: num(m[2]), self: num(m[3]) }));
  r.take(/(\d+)%概率扣除对方单体一半的体力值，否则扣除自己一半的体力值/, (m) => {
    e.dmg = { kind: "hpFrac", f: 0.5 };
    e.painSplitChance = num(m[1]); // used as the gamble's chance (死神镰刀)
  });
  r.take(/每回合扣除自己体力值(\d+)点，随机削弱对方一种属性的等级(\d+)级，持续(\d+)回合/, (m) => {
    e.timed.push({ who: "self", kind: "dot", turns: num(m[3]), n: num(m[1]) });
    e.timed.push({ who: "foe", kind: "stagesEachTurn", turns: num(m[3]), stats: ALL_STATS, delta: -num(m[2]), chance: 100 });
  });
  r.take(/回合结束时随机提升自己(防御或特防)等级(\d+)级(?:，持续(\d+)回合)?/, (m) => void e.timed.push({ who: "self", kind: "stagesEachTurn", turns: m[3] ? num(m[3]) : turnsOf(r.d, 4), stats: statsOf(m[1].replace("或", "和")), delta: num(m[2]), chance: 100 }));
  r.take(/(\d+)回合内双方亚比每回合随机下降全属性1级/, (m) => void e.timed.push({ who: "both", kind: "stagesEachTurn", turns: num(m[1]), stats: ALL_STATS, delta: -1, chance: 100 }));
  r.take(/(?:回合结束时有一定几率|一定几率)扣除自身最大生命值(\d+\/\d+)/, (m) => void e.timed.push({ who: "self", kind: "dot", turns: 1, f: frac(m[1]), chance: 30 }));
  r.take(/使用后(\d+)回合内，每回合将自己所有PP值1点转化来回复(\d+)点体力值(?:，最多叠加\d+次)?/, (m) => void e.timed.push({ who: "self", kind: "pphp", turns: num(m[1]), n: num(m[2]) }));
  r.take(/(?:使用后)?(\d+)回合内，每攻击对方1次，就回复自己(\d+)点体力值/, (m) => void e.timed.push({ who: "self", kind: "hitHeal", turns: num(m[1]), n: num(m[2]) }));
  r.take(/扔出骰子的点数越大，给对方造成伤害越大，自己回复的体力值也越多，持续(\d+)回合/, (m) => void e.timed.push({ who: "foe", kind: "gamble", turns: num(m[1]), chance: 100, a: 20, b: 120, self: 1 }));
  // screens, dodges, reflections, absorbs
  r.take(/我方全体受到(普通|特殊)攻击的伤害减半，持续(\d+)回合/, (m) => void e.timed.push({ who: "self", kind: "screen", turns: num(m[2]), ...(m[1] === "普通" ? { phys: 0.5 } : { spec: 0.5 }) }));
  r.take(/(?:自己受到普通或特殊攻击时伤害减半|自己只承受一半普通攻击与特殊攻击造成的伤害|抵抗普通攻击与特殊攻击类型造成伤害的一半)/, () => void e.timed.push({ who: "self", kind: "screen", turns: turnsOf(r.d, 3), phys: 0.5, spec: 0.5 }));
  r.take(/(?:接下来\d+个回合)?提升我方全体队员抵抗普通攻击伤害的(\d+)%/, (m) => void e.timed.push({ who: "self", kind: "screen", turns: turnsOf(r.d, 4), phys: 1 - num(m[1]) / 100 }));
  r.take(/自己抵抗对方造成伤害的(\d+)%，甚至抵抗秒杀/, (m) => void e.timed.push({ who: "self", kind: "screen", turns: turnsOf(r.d, 3), phys: 1 - num(m[1]) / 100, spec: 1 - num(m[1]) / 100 }));
  r.take(/连续攻击对方单体2回合，期间只承受对方2\/3的伤害/, () => {
    e.lock = { turns: [2, 2], after: "none" };
    e.timed.push({ who: "self", kind: "screen", turns: 2, phys: 2 / 3, spec: 2 / 3 });
  });
  r.take(/(?:使用后)?(\d+)回合内，自己受到特殊攻击时伤害减半；若受到普通攻击，则将受到伤害的(\d+\/\d+)返击对方/, (m) => {
    e.timed.push({ who: "self", kind: "screen", turns: num(m[1]), spec: 0.5 });
    e.timed.push({ who: "self", kind: "reflect", turns: num(m[1]), phys: frac(m[2]) });
  });
  r.take(/使用后(\d+)回合内，将对方(特殊|普通)攻击(\d+\/\d+)的伤害反击回去，自己只承受伤害的(\d+\/\d+)(?:；不能和.*同时存在(?:效果)?.*)?/, (m) => {
    const k = m[2] === "普通" ? "phys" : "spec";
    e.timed.push({ who: "self", kind: "reflect", turns: num(m[1]), [k]: frac(m[3]) });
    e.timed.push({ who: "self", kind: "screen", turns: num(m[1]), [k]: frac(m[4]) });
  });
  r.take(/使用后(\d+)回合内，将所受伤害的(\d+\/\d+)返还给对方，自身承受(\d+\/\d+)/, (m) => {
    e.timed.push({ who: "self", kind: "reflect", turns: num(m[1]), phys: frac(m[2]), spec: frac(m[2]) });
    e.timed.push({ who: "self", kind: "screen", turns: num(m[1]), phys: frac(m[3]), spec: frac(m[3]) });
  });
  r.take(/(\d+)回合内将受到的伤害值的(\d+)%反击对方单体/, (m) => void e.timed.push({ who: "self", kind: "reflect", turns: num(m[1]), phys: num(m[2]) / 100, spec: num(m[2]) / 100 }));
  r.take(/反弹受到普通攻击的(\d+(?:\.\d+)?)倍伤害给对方/, (m) => void e.timed.push({ who: "self", kind: "reflect", turns: 5, phys: num(m[1]) }));
  r.take(/若5回合内不受普通攻击，浑天.*$/, () => undefined);
  r.take(/自己受到伤害则反弹(\d+)点伤害给对方，持续(\d+)回合/, (m) => void e.timed.push({ who: "self", kind: "reflect", turns: num(m[2]), n: num(m[1]) }));
  r.take(/每回合自己可以抵抗(\d+)点伤害值，持续(\d+)回合/, (m) => void e.timed.push({ who: "self", kind: "absorb", turns: num(m[2]), n: num(m[1]) }));
  r.take(/(\d+)%概率自己免受(普通|特殊)攻击造成的伤害，持续(\d+)回合(?:，不能和技能.*效果同时存在)?/, (m) => void e.timed.push({ who: "self", kind: "dodge", turns: num(m[3]), ...(m[2] === "普通" ? { phys: num(m[1]) } : { spec: num(m[1]) }) }));
  r.take(/(?:使用后，)?(\d+)%概率(?:闪避|躲过)(特殊攻击与普通攻击技能|特殊攻击技能|对方的攻击)(?:造成的伤害)?，持续(\d+)(?:~(\d+))?回合/, (m) => {
    const both = !/^特殊攻击技能$/.test(m[2]);
    e.timed.push({ who: "self", kind: "dodge", turns: num(m[4] || m[3]), spec: num(m[1]), ...(both ? { phys: num(m[1]) } : {}) });
  });
  r.take(/使用后(?:3回合内)?(\d+)%概率令对方的攻击无效/, (m) => void e.timed.push({ who: "self", kind: "dodge", turns: 3, phys: num(m[1]), spec: num(m[1]) }));
  r.take(/使用后3回合内30%概率令对方的攻击无效/, () => void e.timed.push({ who: "self", kind: "dodge", turns: 3, phys: 30, spec: 30 }));
  r.take(/使用后自己进入隐身状态，(\d+)%概率闪避对方的伤害，但是必定能被普通系技能攻击命中/, (m) => void e.timed.push({ who: "self", kind: "dodge", turns: 3, phys: num(m[1]), spec: num(m[1]) }));
  r.take(/每回合自动随机产生对普通攻击或者特殊攻击的抵抗/, () => void e.timed.push({ who: "self", kind: "screen", turns: 5, phys: 0.5, flip: true }));
  // stage guards, no statuses
  r.take(/(?:保护我方全体，)?(?:持续)?(\d+)回合(?:内)?(?:，)?(?:自己)?(?:属性能力等级|全属性)(?:不能|不可|不会)被削弱|自己属性能力等级不会被削弱，持续(\d+)回合|(?:接下来)?(\d+)回合(?:自己)?全属性不(?:能|可)被削弱/, (m) => void e.timed.push({ who: "self", kind: "guard", turns: num(m[1] ?? m[2] ?? m[3]) }));
  r.take(/持续(\d+)回合，自己属性能力等级不能被削弱(?:；若对方提升它的属性能力等级，同样也会加给自己)?/, (m) => void e.timed.push({ who: "self", kind: "guard", turns: num(m[1]) }));
  r.take(/两回合内对方属性等级无法被提升或降低/, () => undefined);
  r.take(/使用后自己不会陷入异常状态，持续(\d+)回合/, (m) => void e.timed.push({ who: "self", kind: "nostatus", turns: num(m[1]) }));
  // 每回合(结束时) …: at each round's end for its turns (the later words; after the era's).
  r.take(new RegExp(`(?:使用后(\\d+)回合内?，?)?(?:每回合(?:结束时|末)?|回合末)(?:(\\d+)%概率)?令对方(?:全场|全体)?(${ST})`), (m) => void e.timed.push({ who: "foe", kind: "plague", turns: turnsIn(m[1], 3), chance: pct(m[2]), status: statusOf(m[3]) }));
  r.take(/(?:使用后(\d+)回合内?，?)?(?:每回合(?:结束时|末)?|回合末)(?:回复|恢复)(?:自己|我方全体)?(\d+)点体力值?/, (m) => void e.timed.push({ who: "self", kind: "regen", turns: turnsIn(m[1], 3), n: num(m[2]) }));
  r.take(/(?:使用后(\d+)回合内?，?)?(?:每回合(?:结束时|末)?|回合末)(?:回复|恢复)(?:自己|自身|我方全体)?(?:最大体力值的?)?(\d+\/\d+|\d+%)(?:的)?(?:最大)?(?:体力值?)?/, (m) => void e.timed.push({ who: "self", kind: "regen", turns: turnsIn(m[1], 3), f: frac(m[2]) }));
  r.take(new RegExp(`(?:使用后(\\d+)回合内?，?)?(?:每回合(?:结束时|末)?|回合末)(?:(\\d+)%概率)?提升(?:自己|自身)?(${STAT_LIST})(?:等级)?各?(\\d+)级`), (m) => void e.timed.push({ who: "self", kind: "stagesEachTurn", turns: turnsIn(m[1], 3), chance: pct(m[2]), stats: statsOf(m[3]), delta: num(m[4]) }));
  r.take(new RegExp(`(?:使用后(\\d+)回合内?，?)?(?:每回合(?:结束时|末)?|回合末)(?:(\\d+)%概率)?(?:降低|削弱)对方(?:全体)?(${STAT_LIST})(?:等级)?各?(\\d+)(?:~(\\d+))?级`), (m) => void e.timed.push({ who: "foe", kind: "stagesEachTurn", turns: turnsIn(m[1], 3), chance: pct(m[2]), stats: statsOf(m[3]), delta: -num(m[4]), ...(m[5] ? { deltaMax: -num(m[5]) } : {}) }));
  // The later words of the same two (保护自己属性 / 免疫异常状态, with or without 持续N回合).
  const lastFor = (...xs: (string | undefined)[]) => { const x = xs.find((v) => v); if (x) return num(x); const m = r.d.match(/持续(\d+)回合/) ?? r.d.match(/^使用后(\d+)回合内，/) ?? r.d.match(/^自己属性能力等级不能被削弱并锁定对方属性(\d+)回合$/); return m ? num(m[1]) : 3; };
  r.take(/(?:使用后(\d+)回合内，?)?(?:自己|自身)?属性能力等级不能被削弱(?:(\d+)回合)?(?:，持续(\d+)回合)?/, (m) => void e.timed.push({ who: "self", kind: "guard", turns: lastFor(m[1], m[2], m[3]) }));
  r.take(/(?:使用后(\d+)回合内，?|(\d+)回合内)?(?:自己|自身)?不会陷入异常状态(?:(\d+)回合)?(?:，持续(\d+)回合)?/, (m) => void e.timed.push({ who: "self", kind: "nostatus", turns: lastFor(m[1], m[2], m[3], m[4]) }));

  r.take(/免疫烧伤/, () => undefined);
  // power and crit boosts of the user
  r.take(/给自己的普通攻击与特殊攻击技能附加(\d+)威力，持续(\d+)回合/, (m) => void e.timed.push({ who: "self", kind: "power", turns: num(m[2]), add: num(m[1]) }));
  r.take(/提升自身所有技能威力(\d+)点，持续(\d+)回合/, (m) => void e.timed.push({ who: "self", kind: "power", turns: num(m[2]), add: num(m[1]) }));
  r.take(/(?:技能)?威力提升至(\d+(?:\.\d+)?)倍/, (m) => void e.timed.push({ who: "self", kind: "power", turns: turnsOf(r.d, 4), mult: num(m[1]) }));
  r.take(/(?:使用后接下来(\d+)回合，)?(?:我方全体)?(光明|飞行)系技能威力提升(\d+)%，伤害抵抗(?:能力)?提升(\d+)%(?:，持续(\d+)回合)?/, (m) => {
    const turns = num(m[1] || m[5], 3);
    e.timed.push({ who: "self", kind: "power", turns, mult: 1 + num(m[3]) / 100, attr: ATTRS[m[2]] });
    e.timed.push({ who: "self", kind: "screen", turns, phys: 1 - num(m[4]) / 100, spec: 1 - num(m[4]) / 100 });
  });
  r.take(/下回合使用(木)系技能威力上升(\d+)%/, (m) => void e.timed.push({ who: "self", kind: "power", turns: 2, mult: 1 + num(m[2]) / 100, attr: ATTRS[m[1]] }));
  r.take(/使用后(\d+)回合内，使得自己的每次攻击均有(\d+)%概率暴击对方/, (m) => void e.timed.push({ who: "self", kind: "crit", turns: num(m[1]), chance: num(m[2]) }));
  r.take(/使用后接下来(\d+)回合，自己技能暴击概率提升至(\d+)%/, (m) => void e.timed.push({ who: "self", kind: "crit", turns: num(m[1]), chance: num(m[2]) }));
  r.take(/使用后，接下来(\d+)个?回合暴击等级提升至6级/, (m) => void e.timed.push({ who: "self", kind: "crit", turns: num(m[1]), chance: 50 }));
  r.take(/使用后接下来(\d+)回合，给对方造成伤害时附加(\d+)%概率害怕效果/, (m) => void e.timed.push({ who: "self", kind: "onhit", turns: num(m[1]), chance: num(m[2]), n: 1 }));
  r.take(/使用后(\d+)回合内，自己给对方造成伤害时，都有(\d+)%概率清除对方提升的属性能力等级/, (m) => void e.timed.push({ who: "self", kind: "onhit", turns: num(m[1]), chance: num(m[2]), n: 2 }));
  r.take(/使用后(\d+)回合内，自己的(防御和速度)加倍/, (m) => void e.timed.push({ who: "self", kind: "statmult", turns: num(m[1]), stats: statsOf(m[2]), mult: 2 }));
  r.take(/(?:使用后)?(\d+)回合内，受到伤害则提升自身(防御和特防)的等级各(\d+)级/, (m) => void e.timed.push({ who: "self", kind: "onhurt", turns: num(m[1]), stats: statsOf(m[2]), delta: num(m[3]), chance: 100, selfStage: true }));
  r.take(/若自己受到(?:伤害|攻击)，(?:有(\d+)%概率)?(?:则)?扣除对方(?:全部技能PP|所有PP)(\d+)点，持续(\d+)回合/, () => undefined);
  r.take(/(?:使用后)?(\d+)回合内，?若当回合对方不使用攻击技能，则当回合结束时扣除对方(\d+)点体力值/, () => undefined);
  // no acting
  r.take(/令对方单体每回合均有(\d+)%概率无法进行攻击，持续(\d+)回合/, (m) => void e.timed.push({ who: "foe", kind: "noact", turns: num(m[2]), chance: num(m[1]) }));
  r.take(/(\d+)回合内，每回合均有(\d+\/\d+)概率令对方单体无法使用技能/, (m) => void e.timed.push({ who: "foe", kind: "noact", turns: num(m[1]), chance: frac(m[2]) * 100 }));
  r.take(/令对方单体(\d+)~(\d+)回合内使用普通攻击技能必定很难命中/, (m) => void e.timed.push({ who: "foe", kind: "blind", turnsMin: num(m[1]), turns: num(m[2]), phys: 25 }));
  // field
  r.take(/(?:全场|10回合内，全场)(\S{1,3}?)系(?:技能)?威力(?:提升|上升)(\d+)%(?:，(\S{1,2}?)系威力削弱(\d+)%)?(?:，(?:持续)?(\d+)回合(?:有效)?)?/, (m) => {
    const up = ATTRS[m[1]];
    if (up === undefined) return false;
    e.field = { up, upPct: num(m[2]), ...(m[3] && ATTRS[m[3]] !== undefined ? { down: ATTRS[m[3]], downPct: num(m[4]) } : {}), turns: m[5] ? num(m[5]) : turnsOf(r.d, 5) };
  });
  r.take(/每回合结束时(\d+)%概率令对方全场(麻痹)/, (m) => void e.timed.push({ who: "foe", kind: "plague", turns: turnsOf(r.d, 5), chance: num(m[1]), status: statusOf(m[2]) }));
  // multi-turn skills
  r.take(/(?:本回合不行动，下回合自动攻击对方单体|本回合停止行动，下回合先发攻击对方单体|本回合聚集能量，下回合给予对方致命打击|蓄力(\d+)回合下回合爆发出无法阻挡的伤害)/, (m) => {
    if (m[1] && num(m[1]) > 1) e.chargeTurns = num(m[1]);
    if (/无法阻挡/.test(m[0])) {
      e.sure = true;
      e.pierce = true;
    }
    e.charge = true;
    if (/先发/.test(m[0])) e.chargeFirst = true;
  });
  r.take(/若蓄力时未受到伤害则伤害翻倍/, () => void (e.powerIf ??= []).push({ cond: { chargeUnhurt: true }, mult: 2 }));
  r.take(/连续(\d+)~(\d+)个?回合攻击对方随机目标(?:，命中后自己陷入混乱|，之后自己陷入混乱)?|连续攻击对方随机单体(\d+)~(\d+)回合，之后自己陷入混乱/, (m) => void (e.lock = { turns: [num(m[1] ?? m[3]), num(m[2] ?? m[4])], after: "confuse" }));
  r.take(/连续(\d+)回合(?:向敌方扔出威力巨大的飞刀|攻击对方(?:单体)?)?，?(?:威力十分巨大)?，?之后自己(?:休息|停止行动)1回合/, (m) => void (e.lock = { turns: [num(m[1]), num(m[1])], after: "rest" }));
  r.take(/连续攻击对方单体2回合，第2回合结束时回复自己(\d+\/\d+)体力值/, (m) => void (e.lock = { turns: [2, 2], after: "heal", healF: frac(m[1]) }));
  r.take(/连续3回合攻击对方单体，威力每回合增加/, () => void (e.rollout = { turns: 3 }));
  // this turn
  r.take(/本回合闪避对方的攻击|当回合闪避对方的攻击|本回合闪避对方攻击/, () => void (e.protect = true));
  r.take(/一场战斗使用次数越多，成功率越低(?:；使用失败则回复自己(\d+)点体力值?)?/, (m) => (m[1] ? void (e.failHeal = num(m[1])) : undefined));
  r.take(/若自己速度快过对方，则无视对方本回合攻击/, () => void (e.protect = true));
  r.take(/将本回合受到对方(特殊|普通)攻击的伤害，加倍反击对方/, (m) => void (e.shield = { take: 1, reflect: 2, kind: m[1] === "普通" ? "phys" : "spec" }));
  r.take(/若(?:没死亡|自己不死)，(?:则)?将(?:承受的伤害|本回合承受伤害的|本回合受到的伤害)(加倍|(\d+(?:\.\d+)?)倍)反击(?:给)?对方/, (m) => void (e.shield = { take: 1, reflect: m[2] ? num(m[2]) : 2, ifAlive: true }));
  r.take(/若自己先出手，则将本回合受到攻击的(\d+(?:\.\d+)?)倍，反击对方/, (m) => void (e.shield = { take: 1, reflect: num(m[1]), ifFirst: true }));
  r.take(/将自己受到伤害的(\d+(?:\.\d+)?)倍反击对方全体/, (m) => void (e.shield = { take: 1, reflect: num(m[1]) }));
  r.take(/本回合自己若被对方打败，则双方同归于尽/, () => void (e.destiny = true));
  r.take(/自己本回合若死亡，则自己满状态复活/, () => void (e.endure = "revive"));
  r.take(/使用后被对方打败则满状态复活/, () => void (e.endure = "reviveOnce"));
  // later turns
  r.take(/(?:令对方单体)?下回合结束时睡眠/, () => void (e.delayed = { who: "foe", turns: 1, kind: "sleep" }));
  r.take(/下回合结束时，?(?:回复自己所有体力值|完全回复自己体力值)/, () => void (e.delayed = { who: "self", turns: 1, kind: "healFull" }));
  r.take(/下回合结束时，对方体力值减少(\d+)点/, (m) => void (e.delayed = { who: "foe", turns: 1, kind: "flat", n: num(m[1]) }));
  r.take(/(\d+)回合后，扣除对方(?:亚比)?(1\/2)的体力值/, (m) => void (e.delayed = { who: "foe", turns: num(m[1]), kind: "hpFrac", f: frac(m[2]) }));
  r.take(/(\d+)回合后，对方全体扣除最大体力值的(1\/2)/, (m) => void (e.delayed = { who: "foe", turns: num(m[1]), kind: "maxFrac", f: frac(m[2]) }));
  r.take(/(\d+)回合后，对方单体将因为时间被完全吞噬而死亡/, (m) => void (e.delayed = { who: "foe", turns: num(m[1]), kind: "kill" }));
  r.take(/下回合结束时，自己体力值降为1点/, () => void (e.delayed = { who: "self", turns: 1, kind: "hpTo1" }));
  r.take(/(\d+)回合后提升自己全属性(\d+)级/, (m) => void (e.delayed = { who: "self", turns: num(m[1]), kind: "stages", stats: ALL_STATS, delta: num(m[2]) }));
  // switching
  r.take(/强制对方单体替换亚比战斗|若本回合未受到伤害则强制对方单体替换亚比战斗/, () => void (e.forceSwitch = true));
  r.take(/(?:令对方单体)?(\d+)~(\d+)回合无法替换亚比|使用后无法替换亚比/, (m) => (m[1] ? void (e.trap = [num(m[1]), num(m[2])]) : undefined));
  r.take(/使用后无法替换亚比/, () => undefined);
  // the turn after
  r.take(/(?:(\d+)%概率|一定概率|有一定概率)?(?:令)?(?:自己)?下回合(?:自己)?(?:停止行动|无法行动)(?:1回合)?|命中后(?:有一定概率)?自己停止行动(?:1回合)?|使用后(?:自己)?停止行动1回合|之后自己停止行动1回合/, (m) => {
    e.recharge = true;
    if (m[1]) e.rechargeChance = num(m[1]);
    else if (/一定概率/.test(m[0])) e.rechargeChance = 30;
  });
  r.take(/(\d+)%概率下回合自己停止?行?动?|(\d+)%概率(?:会)?使自己下回合.*$/, (m) => {
    e.recharge = true;
    e.rechargeChance = num(m[1] ?? m[2]);
  });
  r.take(/(\d+)%概率令自己或对方下回合停止行动1回合，若对方麻痹则自己下回合不会停止行动/, (m) => void (e.eitherStops = num(m[1])));
  r.take(/(\d+)%概率扣除自己(\d+)体力值/, (m) => void (e.selfCost = { n: num(m[2]), chance: num(m[1]) }));
  r.take(new RegExp(`若对方(混乱)则额外提升自己(${STAT_LIST})等级(\\d+)级`), (m) => void e.stages.push({ self: true, stats: statsOf(m[2]), delta: num(m[3]), chance: 100, cond: { foeStatus: statusOf(m[1]) } }));
  r.take(new RegExp(`(\\d+)%概率会使自己处于(${ST})或(${ST})状态`), (m) => {
    e.statuses.push({ name: statusOf(m[2]), chance: num(m[1]) / 2, self: true }, { name: statusOf(m[3]), chance: num(m[1]) / 2, self: true });
  });

  // What only names the kind of skill or its art, and words that change nothing in a 1 against 1.
  r.take(/(?:以后)?每回合回复该亚比最大体力值的(\d+\/\d+)，持续(\d+)回合/, (m) => void e.timed.push({ who: "self", kind: "regen", turns: num(m[2]), f: frac(m[1]) }));
  r.take(/无限回合，直至病毒死亡|无限回合/, () => undefined);
  r.take(/将束缚时造成的伤害值用来回复自己/, () => void e.timed.push({ who: "foe", kind: "leech", turns: 5, f: 1 / 16 }));

  // ---- 秒杀 and sure kills
  r.take(/(\d+)%概率秒杀(?:对方)?/, (m) => void (e.ohko = num(m[1])));
  r.take(/(?:一定概率)?秒杀(?:对|对方)?(?:同等级或低等级|等级小于或等于自己)的(?:对方|亚比)?/, () => void (e.ohkoIf = { chance: 30, lowerLevel: true }));
  r.take(/秒杀体力值小于(\d+)的对方/, (m) => void (e.ohkoIf = { chance: 100, hpBelow: num(m[1]) }));
  r.take(/若对方体力值少于(\d+)，则直接秒杀/, (m) => void (e.ohkoIf = { chance: 100, hpBelow: num(m[1]) }));
  r.take(/命中后敌我双方同归于尽/, () => void (e.bothFaint = true));
  r.take(/牺牲(?:自己|当前亚比)/, () => void (e.sacrifice = true));
  r.take(/令自己以外的亚比防御值减半/, () => void e.stages.push({ self: false, stats: ["def"], delta: -2, chance: 100 }));
  r.take(/为自己下一只出场的亚比满状态回复/, () => void (e.nextFullHeal = true));

  // ---- the damage, when it is not the formula's
  r.take(/(?:给对方(?:单体)?)?造成(?:的)?伤害(?:=|为|是)?(?:自己|我方)等级(?:×|\*|的)(\d+(?:\.\d+)?)(?:~(\d+(?:\.\d+)?))?倍?(?:的伤害)?/, (m) => void (e.dmg = { kind: "level", a: num(m[1]), b: num(m[2] || m[1]) }));
  r.take(/给对方单体造成自己等级(\d+(?:\.\d+)?)倍的伤害/, (m) => void (e.dmg = { kind: "level", a: num(m[1]), b: num(m[1]) }));
  r.take(/造成(?:的)?伤害(?:是|为|=)?对方等级的(\d+)倍/, (m) => void (e.dmg = { kind: "foeLevel", mult: num(m[1]) }));
  r.take(/(?:给对方(?:单体)?)?造成(\d+)(?:点)?伤害值?/, (m) => void (e.dmg = { kind: "flat", n: num(m[1]) }));
  r.take(/(?:50%概率)?扣除对方(?:单体|全体)?(?:剩余)?(?:的)?(一半|1\/2|1\/4|\d+%)(?:的)?体力值(?:来转化回复自己的体力值|来回复自己)?/, (m) => {
    const f = frac(m[1]);
    e.dmg = { kind: "hpFrac", f };
    if (/回复/.test(m[0])) e.dmgHeals = "all";
  });
  r.take(/扣除对方(?:单体|全体)?剩余体力值的(\d+%)/, (m) => void (e.dmg = { kind: "hpFrac", f: frac(m[1]) }));
  r.take(/扣除对方单体最大体力值的(\d+\/\d+)转化来回复自己体力值/, (m) => {
    e.dmg = { kind: "maxFrac", f: frac(m[1]) };
    e.dmgHeals = "all";
  });
  r.take(/扣除对方单体(\d+)点体力值，自己回复(\d+)点体力值/, (m) => {
    e.dmg = { kind: "flat", n: num(m[1]) };
    e.dmgHeals = num(m[2]);
  });
  r.take(/随机扣除对方(?:单体)?(\d+)~(\d+)的?体力值(用来回复自己)?/, (m) => {
    e.dmg = { kind: "range", a: num(m[1]), b: num(m[2]) };
    if (m[3]) e.dmgHeals = "all";
  });
  r.take(/(?:附加|随机附加)(\d+)~(\d+)点(?:固定)?伤害值?/, (m) => void (e.fixedRange = [num(m[1]), num(m[2])]));
  r.take(/(?:(\d+)%概率)?附加(\d+)点伤害值?/, (m) => {
    e.fixed = num(m[2]);
    if (m[1]) e.fixedChance = num(m[1]);
  });
  r.take(/若自己速度比对方快，则必定附加(\d+)点固定伤害/, () => undefined);
  r.take(/(?:(\d+)%概率)?附加(\d+)点固定伤害值?/, (m) => {
    e.fixed = num(m[2]);
    if (m[1]) e.fixedChance = num(m[1]);
  });
  r.take(/(?:随机爆发|威力)(\d+)~(\d+)(?:点?的?威力)?/, (m) => void (e.powerRange = [num(m[1]), num(m[2])]));
  r.take(/随机爆发1~500的威力/, () => void (e.powerRange = [1, 500]));

  // ---- chances of more damage or hits
  r.take(/(\d+)%概率(?:发动|打出|发挥|造成)(\d+(?:\.\d+)?)倍(?:威力|伤害)?/, (m) => void (e.boost ??= []).push({ chance: num(m[1]), mult: num(m[2]) }));
  r.take(/一定概率发动1\.2倍威力，或者2倍威力，甚至3倍威力/, () => void (e.boost ??= []).push({ chance: 20, mult: 1.2 }, { chance: 10, mult: 2 }, { chance: 5, mult: 3 }));
  r.take(/发动时此技能威力提升至(\d+)倍，但是命中很低|发动时此威力提升至(\d+)倍，但是命中很低/, (m) => void (e.boost ??= []).push({ chance: 100, mult: num(m[1]) }));
  r.take(/但是只有一半的命中率/, () => undefined);
  r.take(/(\d+)%概率(?:1回合内)?发动(\d+)次攻击(?:效果)?/, (m) => void (e.extraHits ??= []).push({ chance: num(m[1]), n: num(m[2]) }));
  r.take(/1回合内，一定概率发动多次攻击效果，每次威力减半/, () => void (e.extraHits ??= []).push({ chance: 30, n: 2 }));
  r.take(/(\d+)%概率暴击(?:对方单体)?/, (m) => void (e.critChance = num(m[1])));

  // ---- 连击 (as before)
  {
    const h = r.d;
    if (!/下回合(?:内)?攻击/.test(h) && !/%概率\d*回合内?发动/.test(h)) {
      r.take(/(?:\d+回合内?)?(?:连续)?(?:攻击|撞击)对方(?:单体|全体|全场)?(\d+)~(\d+)次/, (m) => void (e.hits = [num(m[1]), num(m[2])]));
      r.take(/(?:\d+回合内?)?(?:爆发|发动)(\d+)~(\d+)次(?:攻击)?/, (m) => void (e.hits ??= [num(m[1]), num(m[2])]));
      r.take(/\d+回合内?(?:攻击|撞击)对方(?:单体|全体|全场)?(\d+)次/, (m) => (Number(m[1]) > 1 ? void (e.hits ??= [num(m[1]), num(m[1])]) : false));
      r.take(/\d+回合内?发动(\d+)次攻击/, (m) => (Number(m[1]) > 1 ? void (e.hits ??= [num(m[1]), num(m[1])]) : false));
    }
    if (e.hits && /每次(?:攻击|命中)/.test(h)) e.perHit = true;
  }
  r.take(/每次(?:攻击|命中)?(?:均|都)?(?:会|有|可以)?/, () => undefined);

  // ---- drain, recoil, heal after the hit
  r.take(/(?:若暴击，则|自己体力值少于一半时，会|对方被冰冻时，|如果对方处于睡眠状态，则|若对方处于睡眠状态，则)?(?:吸取|将|给对方)?(?:造成(?:的)?)?(?:伤害值?|攻击值|对敌人造成伤害|全部伤害值)(?:的)?(一半|\d+\/\d+|\d+%|4倍)?(?:转化来|用来|来)?回复(?:自己)?(?:的)?(?:体力值?)?/, (m) => {
    const t = m[0];
    const f = m[1] === "4倍" ? 4 : m[1] ? frac(m[1]) : 1;
    const c = /暴击/.test(t) ? ({ crit: true } as Cond) : /少于一半/.test(t) ? ({ selfHpBelow: 0.5 } as Cond) : /冰冻/.test(t) ? ({ foeStatus: "冰冻" } as Cond) : /睡眠/.test(t) ? ({ foeStatus: "睡眠" } as Cond) : undefined;
    if (c && e.drain !== undefined && /如果/.test(t)) {
      // A second, better drain under a condition (幽夜玫瑰: 30%, 60% on a sleeping foe).
      e.healAfter = undefined;
      (e.powerIf ??= []).push({ cond: c, drain: f });
      return;
    }
    e.drain = f;
    if (c) e.drainCond = c;
  });
  r.take(/伤害的(\d+%)转化回复自己/, (m) => void (e.drain = frac(m[1])));
  r.take(/回复对敌人造成伤害的一半的体力值/, () => void (e.drain = 0.5));
  r.take(/溢出的回复量会转化为自己的护盾/, () => void (e.overShield = true));
  r.take(/(?:(\d+)%概率)?(?:自身|自己)承受(?:造成|给)?(?:伤害值?|伤害)的(\d+\/\d+)/, (m) => {
    e.recoil = frac(m[2]);
    if (m[1]) e.recoilChance = num(m[1]);
  });
  r.take(/自己承受(\d+\/\d+)的伤害/, (m) => void (e.recoil = frac(m[1])));
  r.take(/命中后扣除自己(\d+\/\d+)体力值/, (m) => void (e.selfCost = { f: frac(m[1]), current: true }));
  r.take(/(?:先)?扣除(?:自己|自身)(?:最大体力值的?)?(\d+\/\d+|一半)(?:最大体力值)?/, (m) => void (e.selfCost = { f: frac(m[1]) }));
  r.take(/(?:先)?扣除(?:自己|自身)当前体力值的?(\d+%)/, (m) => void (e.selfCost = { f: frac(m[1]), current: true }));
  r.take(/扣除自身当前体力值(\d+\/\d+)/, (m) => void (e.selfCost = { f: frac(m[1]), current: true }));
  r.take(/(?:先)?扣除自己(\d+)(?:点)?体力值|扣除自己体力值(\d+)点/, (m) => void (e.selfCost = { n: num(m[1] ?? m[2]) }));
  r.take(/消耗自己最大体力值的(\d+\/\d+)/, (m) => void (e.selfCost = { f: frac(m[1]) }));
  r.take(/(?:(\d+)%概率)?(?:回复|恢复)(?:自己|自身)?(?:体力最大值的|最大体力值的)?(\d+\/\d+|一半|\d+%)(?:(?:最大)?(?:的)?体力值?)?/, (m) => {
    const f = frac(m[2]);
    e.healAfter = { f, chance: pct(m[1]) };
    if (!m[1]) e.heal = f;
  });
  r.take(/若自己出手速度快过对方，则恢复自己体力最大值的(\d+\/\d+)/, (m) => void (e.healAfter = { f: frac(m[1]), chance: 100, cond: { faster: true } }));
  r.take(/(\d+)%概率回复自己所有体力值/, (m) => void (e.healAfter = { f: 1, chance: num(m[1]) }));
  r.take(/(?:回复|恢复|完全回复)(?:自己|我方全体|自身)?(?:所有|全部)体力值?/, () => void (e.healFull = true));
  r.take(/回复自己全部体力值和技能PP/, () => {
    e.healFull = true;
    e.ppSelf = 99;
  });
  r.take(/(?:回复|恢复)(?:自己|我方全体(?:亚比)?|自身|其)?(\d+)(?:点)?体力值?/, (m) => void (e.healFlat = num(m[1])));
  r.take(/治愈我方(?:全体|单个亚比)，?(?:回复(?:亚比|其)?(一半)体力值)?/, (m) => {
    e.cure = true;
    if (m[1]) e.healAfter = { f: 0.5, chance: 100 };
  });
  r.take(/(\d+)回合进入睡眠状态|自己进入睡眠状态/, (m) => void (e.sleepAfter = m[1] ? num(m[1]) : 2));
  r.take(/(?:清除|净化)(?:我方全体|自己)(?:所有)?(?:异常|不良)状态|清除自己烧伤、冰冻、寄生和中毒的状态|并清除自己不良状态|清除所有不良状态/, () => void (e.cure = true));
  r.take(/若对方死亡则自己满状态回复/, () => void (e.healOnKO = 1));
  r.take(/若击败对方，回合结束时回复自己(一半|\d+\/\d+)的?体力值/, (m) => void (e.healOnKO = frac(m[1])));

  // ---- PP
  r.take(/(?:若对方处于(睡眠|衰弱|烧伤)(?:状态)?，(?:则|可|有)?)?(?:(\d+)%概率)?(?:扣光对方所有技能的PP|扣除(?:睡眠中的)?对方(?:单体)?(?:所有|全部)?(?:技能)?PP(?:值)?(\d+)点|令对方单体所有技能的PP减少(\d+)点|扣除对方全部技能PP(\d+)点|扣除对方所有PP(\d+)点)/, (m) => {
    const n = m[3] ?? m[4] ?? m[5] ?? m[6];
    const c: Cond | undefined = m[1] ? { foeStatus: statusOf(m[1]) } : /睡眠中的/.test(m[0]) ? { foeStatus: "睡眠" } : undefined;
    e.ppFoe = { n: n ? num(n) : "all", chance: pct(m[2]), cond: c };
  });
  r.take(/(?:(\d+)%概率)?(?:令|扣除)?对方(?:单体)?(?:最后使用(?:的)?技能的?)PP(?:值)?(?:减少)?(\d+)点/, (m) => void (e.ppFoe = { n: num(m[2]), last: true, chance: pct(m[1]) }));
  r.take(/(?:并)?(?:扣除)?(?:对方)?最后使用技能的PP值(\d+)点/, (m) => void (e.ppFoe = { n: num(m[1]), last: true, chance: 100 }));
  r.take(/(?:(\d+)%概率)?(?:自己)?(?:增加|回复|恢复)(?:自己|我方全体亚比)?(?:所有)?(?:技能)?PP值?(\d+)点/, (m) => void (e.ppSelf = num(m[2])));
  r.take(/我方全体亚比回复PP值(\d+)点/, (m) => void (e.ppSelf = num(m[1])));
  r.take(/(?:消耗|额外消耗)(?:自己|自身)?(?:所有|全部)(?:技能)?PP值?(?:(\d+)点)?/, (m) => (m[1] ? void (e.ppSelf = -num(m[1])) : void (e.ppSelfAll = true)));
  r.take(/如果对方睡眠，则清除对方上次使用的技能的全部PP/, () => void (e.ppFoe = { n: "all", last: true, chance: 100, cond: { foeStatus: "睡眠" } }));

  // ---- statuses
  r.take(/(?:令)?(?:自身|自己)束缚(\d+)回合/, () => undefined);
  r.take(/令对方衰弱，对方损失的体力值会逐渐增加/, () => void e.statuses.push({ name: "衰弱", chance: 100 }));
  r.take(/(?:如果对方攻击自己，)?有(\d+)%概率也陷入睡眠/, (m) => void e.timed.push({ who: "self", kind: "onhurt", turns: 3, chance: num(m[1]), status: "睡眠" }));
  r.take(/(?:(\d+)%概率)?(?:令)?(?:自己|自身)(?:陷入|处于)?(混乱|睡眠|麻痹)/, (m) => void e.statuses.push({ name: statusOf(m[2]), chance: pct(m[1]), self: true }));
  r.take(/(\d+)%概率(混乱)自己/, (m) => void e.statuses.push({ name: "混乱", chance: num(m[1]), self: true }));
  r.take(/(?:之后)?自己陷入混乱|命中后自己(?:陷入)?混乱/, () => void (e.selfConfuse = true));
  r.take(/(?:(\d+)%概率|一定概率)?(?:令|使)?对方(?:单体|全体|全场)?(?:处于)?(?:任意一种|各种)(?:不良|异常|不良或异常)状态/, (m) => {
    const chance = m[1] ? num(m[1]) : 30;
    for (const s of BAD_STATUSES) e.statuses.push({ name: s, chance: chance / BAD_STATUSES.length });
  });
  r.take(new RegExp(`(\\d+)%概率令对方(?:单体)?(${ST})或(${ST})`), (m) => {
    e.statuses.push({ name: statusOf(m[2]), chance: num(m[1]) / 2 }, { name: statusOf(m[3]), chance: num(m[1]) / 2 });
  });
  r.take(/附加一定概率的(中毒)、(冰冻)或者(烧伤)/, (m) => {
    for (const s of [m[1], m[2], m[3]]) e.statuses.push({ name: statusOf(s), chance: 10 });
  });
  r.take(new RegExp(`(?:(\\d+)%(?:的)?(?:概率)?|一定概率|必定|命中则)?(?:令|使|让)?(?:对方)?(?:单体|全体|全场)?(?:处于|进入|陷入)?(${ST})(?:状态)?(?:对方)?(?:单体)?(?:(\\d+)~(\\d+)回合|(\\d+)回合)?`), (m) => {
    // Not "若对方处于睡眠状态" / "若对方已冰冻" / "当对方烧伤时" (a condition), nor "免疫烧伤" or "清除…状态".
    const before = r.d.slice(Math.max(0, m.index! - 3), m.index!);
    if (/若|当|处|被|疫|除|化|已|于$/.test(before) && !m[1]) return false;
    const name = statusOf(m[2]);
    const turns: [number, number] | undefined = m[3] ? [num(m[3]), num(m[4])] : m[5] ? [num(m[5]), num(m[5])] : undefined;
    const chance = m[1] ? num(m[1]) : /一定概率/.test(m[0]) ? 30 : 100;
    e.statuses.push({ name, chance, ...(turns ? { turns } : {}) });
  });
  r.take(/(?:30%概率)?令对方停止行动(\d+)(?:~(\d+))?回合/, (m) => void e.statuses.push({ name: "害怕", chance: /30%/.test(m[0]) ? 30 : 100, turns: [num(m[1]), num(m[2] || m[1])] }));
  r.take(/(\d+)%概率令对方停止行动1回合/, (m) => void e.statuses.push({ name: "害怕", chance: num(m[1]) }));
  r.take(/能令对方惊醒/, () => undefined);
  r.take(/一定概率麻痹对方单体，自己剩余体力值越少概率越高/, () => void e.statuses.push({ name: "麻痹", chance: 30 }));
  r.take(/自己体力值越低，睡眠成功率越高/, () => void e.statuses.push({ name: "睡眠", chance: 60 }));

  // ---- stages
  r.take(/(?:(\d+)%概率)?(?:清除|消除|清空)对方(?:单体|全体)?(?:所有能力的|提升的|增益)?(防御和特防|攻击和特攻|防御|特防|攻击)?(?:提升)?(?:的)?(?:属性能力|能力|属性)?(?:等级|能力效果)(?:效果)?/, (m) => {
    const stats = m[2] ? statsOf(m[2]) : undefined;
    e.clearFoeUps = { chance: pct(m[1]), stats };
  });
  r.take(/(?:(\d+)%概率)?(?:恢复|回复|清除)(?:自己|我方全体)被削弱的(?:属性)?(?:能力)?等级/, (m) => void (e.restoreOwn = { chance: pct(m[1]) }));
  r.take(/将对方属性等级重置为0/, () => void (e.resetFoe = true));
  r.take(/将自己的能力等级重置为0/, () => void (e.resetSelf = true));
  r.take(/交换(?:双方|敌我双方)的?(?:属性)?能力(?:的)?等级/, () => void (e.swapStages = true));
  r.take(/(?:(\d+)%概率)?复制对方(?:提升的)?(?:能力等级|属性)(?:给自己)?/, (m) => void (e.copyFoeUps = { chance: pct(m[1]) }));
  r.take(/将自己被削弱的(?:属性)?能力等级转移给对方/, () => void (e.passDowns = true));
  r.take(/(\d+)%概率将(?:我方|自己)(?:的)?减益(?:属性)?(?:能力)?等级转移给对方/, (m) => {
    e.passDowns = true;
    e.passDownsChance = num(m[1]);
  });
  // (N%概率)将自己的(负面或)异常状态转移给对方 (夜火之拥, 绝凌之星).
  r.take(/(?:(\d+)%概率)?将(?:自己|自身|我方)(?:的)?(负面或)?(?:异常|不良)状态转移给对方/, (m) => void (e.passAll = { chance: pct(m[1]), ...(m[2] ? { downs: true } : {}) }));
  r.take(/将对方(攻击和命中)的等级各1级转化给自己/, (m) => void (e.stealStages = { stats: statsOf(m[1]), delta: 1 }));
  r.take(/令对方单体(防御|特防)值减半/, (m) => void e.stages.push({ self: false, stats: statsOf(m[1]), delta: -2, chance: 100 }));
  r.take(/随机提升自己任意(\d+)种属性能力等级(\d+)级/, (m) => void e.stages.push({ self: true, stats: ALL_STATS, delta: num(m[2]), chance: 100, pick: [num(m[1]), num(m[1])] }));
  r.take(/随机提升自己(特攻和速度)各(\d+)~(\d+)级/, (m) => void e.stages.push({ self: true, stats: statsOf(m[1]), delta: num(m[2]), deltaMax: num(m[3]), chance: 100 }));
  r.take(/(?:(\d+)%概率)?削弱对方(?:单体)?(?:攻击、特攻、防御和特防中的)?任意(\d+)(?:~(\d+))?种属性(\d+)级/, (m) => void e.stages.push({ self: false, stats: m[0].includes("攻击、特攻") ? ["atk", "satk", "def", "sdef"] : ALL_STATS, delta: -num(m[4]), chance: pct(m[1]), pick: [num(m[2]), num(m[3] || m[2])] }));
  r.take(/(\d+)%概率提升自己速度等级(\d+)~(\d+)级/, (m) => void e.stages.push({ self: true, stats: ["spd"], delta: num(m[2]), deltaMax: num(m[3]), chance: num(m[1]) }));
  r.take(/(?:削弱|降低)双方的(防御|特防)等级(\d+)级/, (m) => {
    e.stages.push({ self: false, stats: statsOf(m[1]), delta: -num(m[2]), chance: 100 });
    e.stages.push({ self: true, stats: statsOf(m[1]), delta: -num(m[2]), chance: 100 });
  });
  r.take(/(?:削弱|降低)全场(?:亚比)?(命中)等级(\d+)级/, (m) => {
    e.stages.push({ self: false, stats: statsOf(m[1]), delta: -num(m[2]), chance: 100 });
    e.stages.push({ self: true, stats: statsOf(m[1]), delta: -num(m[2]), chance: 100 });
  });
  {
    let lastSelf: boolean | undefined;
    let lastUp: boolean | undefined;
    let lastChance: number | undefined;
    const stageRe = new RegExp(
      `(?:(\\d+)%概率|(\\d+)\\/(\\d+)概率|(一定概率))?(?:令)?(提升|削弱|降低|提高|增加|削减)?(自己|自身|对方单体|对方全体|对方|其|我方全体|全场)?的?(${STAT_LIST})(?:的)?(?:等级)?(?:各)?(下降|提升|上升|削弱)?(\\d+)(?:~(\\d+))?级`,
    );
    r.take(stageRe, (m) => {
      const [, p1, p2, p3, some, verb, who, list, after, n, nMax] = m;
      if (!verb && !after && lastUp === undefined) return false;
      const up = verb ? verb !== "削弱" && verb !== "降低" && verb !== "削减" : after ? after !== "下降" && after !== "削弱" : lastUp!;
      const self = who ? who === "自己" || who === "自身" || who === "我方全体" : (lastSelf ?? up);
      const chance = p1 ? num(p1) : p2 ? (num(p2) * 100) / num(p3) : some ? 30 : (lastChance ?? 100);
      e.stages.push({ self, stats: statsOf(list), delta: (up ? 1 : -1) * num(n), chance, ...(nMax ? { deltaMax: num(nMax) } : {}) });
      lastSelf = self;
      lastUp = up;
      if (p1 || p2 || some) lastChance = chance;
    });
  }
  // ---- More words of the later skills (last: only words no reader of the era's took).
  // 触发技能X: what the skill named does is done too (its words read; not its blow).
  r.take(/(?:并|，)?触发(?:技能)?([^，。；、\s【】＿]+?)(?=[，。；、＿]|且|并|$)(?:且每(\d+)回合再触发1次)?/, (m) => {
    const words = NAMED[m[1]];
    if (!words || triggerDepth > 2) return false;
    triggerDepth++;
    try {
      const fx = readWith(words, true).fx;
      mergeTriggered(fx, e);
      // 且每N回合再触发1次: again every n rounds.
      if (m[2]) e.timed.push({ who: "self", kind: "every", turns: 99, n: num(m[2]), then: fx, from: m[1] });
    } finally {
      triggerDepth--;
    }
  });
  const battleLong = (dflt = 99) => { const m = r.d.match(/持续(\d+)回合/); return m ? num(m[1]) : /无限回合/.test(r.d) ? 99 : dflt; };
  // 伤害抵抗能力 / 伤害能力 N%: the blows it takes / gives (the whole battle unless 持续N回合).
  r.take(/(?:提升|提高|增加)(?:自己|自身)?的?伤害抵抗(?:能力)?和伤害能力(\d+)%/, (m) => {
    e.timed.push({ who: "self", kind: "screen", turns: battleLong(), phys: 1 - num(m[1]) / 100, spec: 1 - num(m[1]) / 100 }, { who: "self", kind: "power", turns: battleLong(), mult: 1 + num(m[1]) / 100 });
  });
  r.take(/(?:提升|提高|增加)(?:自己|自身)?的?技能威力和(?:自己|自身)?的?伤害抵抗(?:能力)?(\d+)%/, (m) => {
    e.timed.push({ who: "self", kind: "power", turns: battleLong(), mult: 1 + num(m[1]) / 100 }, { who: "self", kind: "screen", turns: battleLong(), phys: 1 - num(m[1]) / 100, spec: 1 - num(m[1]) / 100 });
  });
  r.take(/(?:(?:提升|提高|增加)(?:自己|自身)?的?(\d+)%的?伤害抵抗(?:能力)?|(?:自己|自身)?的?伤害抵抗(?:能力)?(?:提升|提高|增加)了?(\d+)%|(?:提升|提高|增加)(?:自己|自身)?的?伤害抵抗(?:能力)?(\d+)%)(?:，?最高(?:可)?提升至(\d+)%)?/, (m) => {
    const n = num(m[1] ?? m[2] ?? m[3]);
    e.timed.push({ who: "self", kind: "screen", turns: battleLong(), phys: 1 - n / 100, spec: 1 - n / 100 });
  });
  r.take(/(?:降低|削弱)对方的?(\d+)%的?伤害抵抗(?:能力)?|对方的?伤害抵抗(?:能力)?(?:降低|削弱)(\d+)%/, (m) => {
    const n = num(m[1] ?? m[2]);
    e.timed.push({ who: "foe", kind: "screen", turns: battleLong(), phys: 1 + n / 100, spec: 1 + n / 100 });
  });
  r.take(/(?:提升|提高|增加)(?:自己|自身)?的?(\d+)%的?伤害能力|(?:自己|自身)?的?伤害能力(?:提升|提高|增加)(\d+)%/, (m) => void e.timed.push({ who: "self", kind: "power", turns: battleLong(), mult: 1 + num(m[1] ?? m[2]) / 100 }));
  // 下回合(使用X系技能)(的)威力/伤害翻倍 / 提升N%: the next turn's blow.
  r.take(/下回合(?:自己)?(?:使用)?(?:([^，。、\s＿]{1,3})系)?(?:技能)?的?(?:攻击)?(?:威力|伤害)(?:翻倍|(?:提升|提高|增加|上升)(\d+)%)/, (m) => {
    e.timed.push({ who: "self", kind: "power", turns: 2, mult: m[2] ? 1 + num(m[2]) / 100 : 2, ...(m[1] && ATTRS[m[1]] !== undefined ? { attr: ATTRS[m[1]] } : {}) });
  });
  // 全场 of a battle of two: 重置 / 锁定 / 倒置 / 清除增益 of both sides.
  r.take(/重置全场(?:亚比)?的?(?:属性|能力)(?:能力)?等级/, () => {
    e.resetFoe = true;
    e.resetSelf = true;
  });
  r.take(/锁定全场(?:亚比)?的?(?:属性)?(?:能力)?(?:等级)?/, () => void e.timed.push({ who: "both", kind: "lockStages", turns: battleLong(3) }));
  r.take(/清除全场(?:亚比)?的?增益属性(?:等级)?/, () => void (e.clearBothUps = true));
  r.take(/倒置全场(?:亚比)?的?(增益|减益)?(?:属性|能力)?(?:能力)?等级/, (m) => {
    const w = m[1] === "增益" ? "up" : m[1] === "减益" ? "down" : "all";
    e.invert = { self: w, foe: w };
  });
  r.take(/倒置(?:自己|自身)的?(增益|减益)?(?:属性|能力)?(?:能力)?等级/, (m) => void (e.invert = { ...(e.invert ?? {}), self: m[1] === "增益" ? "up" : m[1] === "减益" ? "down" : "all" }));
  r.take(/倒置对方的?(增益|减益)?(?:属性|能力)?(?:能力)?等级/, (m) => void (e.invert = { ...(e.invert ?? {}), foe: m[1] === "增益" ? "up" : m[1] === "减益" ? "down" : "all" }));
  // (令)对方(全场)?(的)?属性(等级)?不能提升 / 自己以外全场亚比能力无法提升.
  r.take(/(?:令)?(?:对方|自己以外全场亚比)的?(?:属性|能力)(?:能力)?(?:等级)?(?:不能|无法)(?:被)?提升/, () => void e.timed.push({ who: "foe", kind: "noRise", turns: battleLong(3) }));
  // (每回合有)N%概率无法被击中 / 无法行动 / 免疫N点以下(以上)伤害 / 反弹所受伤害N% / 受到伤害降低N%.
  r.take(/(?:每回合)?有?(\d+)%概率无法被击中/, (m) => void e.timed.push({ who: "self", kind: "dodge", turns: battleLong(1), phys: num(m[1]), spec: num(m[1]) }));
  r.take(/(?:令对方)?(?:每回合)?有?(\d+)%概率无法行动/, (m) => void e.timed.push({ who: "foe", kind: "noact", turns: battleLong(1), chance: num(m[1]) }));
  r.take(/(?:(\d+)回合内|本回合)?免疫(?:所有)?(\d+)点以下的?伤害/, (m) => void e.timed.push({ who: "self", kind: "under", turns: m[1] ? num(m[1]) : battleLong(1), n: num(m[2]) }));
  r.take(/(?:(\d+)回合内|本回合)?免疫(?:所有)?(\d+)点以上的?伤害/, (m) => void e.timed.push({ who: "self", kind: "over", turns: m[1] ? num(m[1]) : battleLong(1), n: num(m[2]) }));
  r.take(/反弹(?:所受|受到的?)伤害(?:的)?(\d+)%/, (m) => void e.timed.push({ who: "self", kind: "reflect", turns: battleLong(1), phys: num(m[1]) / 100, spec: num(m[1]) / 100 }));
  r.take(/受到(?:的)?伤害降低(\d+)%/, (m) => void e.timed.push({ who: "self", kind: "screen", turns: battleLong(1), phys: 1 - num(m[1]) / 100, spec: 1 - num(m[1]) / 100 }));
  // 吸取对方最大体力值N/N(N%) / N%概率扣除对方最大体力值一半 / 扣除自己N点体力.
  r.take(/吸取对方最大体力值的?(\d+\/\d+|\d+%)/, (m) => {
    e.dmg ??= { kind: "maxFrac", f: frac(m[1]) };
    e.dmgHeals ??= "all";
  });
  r.take(/(?:(\d+)%概率)?扣除对方最大体力值的?(一半|\d+\/\d+|\d+%)/, (m) => {
    e.dmg ??= { kind: "maxFrac", f: m[2] === "一半" ? 0.5 : frac(m[2]) };
    if (m[1]) e.dmgChance = num(m[1]);
  });
  r.take(/扣除(?:自己|自身)(\d+)点?体力值?/, (m) => void (e.selfCost ??= { n: num(m[1]) }));
  // PP: 吸取对方全部PP值N~N点 / 扣除对方全部技能PPN~N点 / 每回合吸取对方N~N点PP值.
  r.take(/每回合(?:吸取|扣除)对方(?:全部|所有)?(?:技能)?的?(\d+)(?:~(\d+))?点PP值?/, (m) => void e.timed.push({ who: "foe", kind: "ppdrain", turns: battleLong(3), n: num(m[1]), ...(m[2] ? { a: num(m[1]), b: num(m[2]) } : {}) }));
  r.take(/(?:(\d+)%概率)?(吸取|扣除)对方(?:全部|所有)?(?:技能)?的?PP值?(\d+)(?:~(\d+))?点|(?:(\d+)%概率)?(吸取|扣除)对方(?:全部|所有)?(?:技能)?的?(\d+)(?:~(\d+))?点PP值?/, (m) => {
    const steal = (m[2] ?? m[6]) === "吸取";
    const a = num(m[3] ?? m[7]);
    const b = num(m[4] ?? m[8] ?? m[3] ?? m[7]);
    e.ppRange = { a, b, steal, chance: pct(m[1] ?? m[5]) };
  });
  // 给对方附加N种(个)不良(异常)状态.
  r.take(/(?:(\d+)%概率)?(?:给对方|令对方|使对方)附加(\d+)(?:种|个)(?:不良|异常)状态/, (m) => void (e.badStatuses = { n: num(m[2]), chance: pct(m[1]) }));
  // 回合结束时有N%(概率)回复满自己体力值 / (N%概率)回复(自身)一定体力值 (一定: a quarter, RECONSTRUCTED).
  r.take(/(?:每)?回合(?:结束时|末)有?(\d+)%(?:概率)?回复满(?:自己|自身)的?体力值?/, (m) => void e.timed.push({ who: "self", kind: "regen", turns: battleLong(1), f: 1, chance: num(m[1]) }));
  r.take(/(?:(\d+)%概率)?回复(?:自己|自身)?一定(?:的)?体力值?/, (m) => {
    e.healAfter ??= { f: 0.25, chance: pct(m[1]) };
  });
  // 下回合必定暴击 / 先手(先发).
  r.take(/下回合(?:攻击)?必定暴击/, () => void e.timed.push({ who: "self", kind: "crit", turns: 2, chance: 100 }));
  // More of the later skills' shapes.
  // 随机提升自己X、Y…其中N项能力等级M级 / 每回合随机提升自己…任意N种属性能力等级M级.
  r.take(new RegExp(`(每回合)?随机提升(?:自己|自身)的?(${STAT_LIST})(?:其中|中)?(?:任意)?(\\d+)(?:项|种)(?:能力|属性)?(?:能力)?(?:等级)?(\\d+)级`), (m) => {
    const stats = statsOf(m[2]);
    if (m[1]) e.timed.push({ who: "self", kind: "stagesEachTurn", turns: battleLong(3), chance: 100, stats, pick: num(m[3]), delta: num(m[4]) });
    else e.stages.push({ self: true, stats, delta: num(m[4]), chance: 100, pick: [num(m[3]), num(m[3])] });
  });
  // (削弱|降低)双方X等级(各)N级.
  r.take(new RegExp(`(?:削弱|降低)双方(?:的)?(${STAT_LIST})(?:的)?(?:等级)?各?(\\d+)级`), (m) => void e.stages.push({ self: true, stats: statsOf(m[1]), delta: -num(m[2]), chance: 100 }, { self: false, stats: statsOf(m[1]), delta: -num(m[2]), chance: 100 }));
  // N%概率(提升|削弱)(自己|对方)X或Y(或Z)等级M级: one of them.
  r.take(new RegExp(`(\\d+)%概率(提升|削弱|降低)(自己|自身|对方)?(${STAT_RE}(?:或${STAT_RE})+)(?:等级)?(\\d+)级`), (m) => {
    const groups = m[4].split("或").map((w) => STAT_WORDS[w] ?? []).filter((g) => g.length);
    const self = m[3] ? m[3] !== "对方" : m[2] === "提升";
    e.stages.push({ self, stats: groups[0], delta: (m[2] === "提升" ? 1 : -1) * num(m[5]), chance: num(m[1]), groups });
  });
  // (自己)速度等级越高，(令对方X)(成功率|概率)越高: the status grows with the user's 速度等级.
  r.take(/(?:，)?(?:自己)?速度(?:等级)?越高，?(?:令对方[^，。；、\s＿]{2}概率|成功率|概率)越高/, () => {
    const st = [...e.statuses].reverse().find((x) => !x.self && x.chance < 100);
    if (st) st.bySpeed = true;
    else return false;
  });
  r.take(/一场战斗(?:中)?使用次数越多，?(?:概率|成功率)越高/, () => void (e.grow = true));
  // (则)自己阵亡 / 回合结束时(有N%概率)消耗自己体力值到1点.
  r.take(/(?:则|并)?自己阵亡/, () => void (e.sacrifice = true));
  r.take(/回合结束时(?:有)?(?:(\d+)%概率)?消耗(?:自己|自身)(?:的)?体力值?到1点/, (m) => void (e.delayed = { who: "self", turns: 0, kind: "hpTo1", ...(m[1] ? { chance: num(m[1]) } : {}) }));
  r.take(/清除(?:自己|自身)(?:身上)?的?(?:不良|异常)状态/, () => void (e.cure = true));
  // 下回合自己技能的属性提升效果和伤害效果翻倍 / (使用后)N回合内提升属性效果翻倍.
  r.take(/下回合(?:自己)?(?:技能)?的?属性提升效果和伤害效果翻倍/, () => void e.timed.push({ who: "self", kind: "upsTwice", turns: 2 }, { who: "self", kind: "power", turns: 2, mult: 2 }));
  r.take(/(?:使用后)?(\d+)回合内提升属性效果翻倍/, (m) => void e.timed.push({ who: "self", kind: "upsTwice", turns: num(m[1]) }));
  // N回合内提升自身X数值N%.
  r.take(new RegExp(`(?:命中后)?(\\d+)回合内提升(?:自身|自己)(${STAT_RE})数值(\\d+)%`), (m) => void e.timed.push({ who: "self", kind: "statmult", turns: num(m[1]), stats: statsOf(m[2]), mult: 1 + num(m[3]) / 100 }));
  // 每次暴击将伤害的N%转化为体力值.
  r.take(/每次暴击将伤害的?(\d+%)转化(?:来|为)?(?:回复)?(?:自己的?)?体力值?/, (m) => void (e.powerIf ??= []).push({ cond: { crit: true }, drain: frac(m[1]) }));
  // (使用后N回合内)每次攻击提升自己任意N项属性等级M级.
  r.take(/(?:使用后)?(\d+)回合内每次攻击提升(?:自己|自身)任意(\d+)项属性(?:等级)?(\d+)级/, (m) => void e.timed.push({ who: "self", kind: "onhit", turns: num(m[1]), chance: 100, stats: [...ALL_STATS], pick: num(m[2]), delta: num(m[3]), selfStage: true }));
  // 本回合每次受到攻击则返还N点伤害给对方 / N回合内N%概率令对方的攻击无效 / N%概率本回合无视对方攻击 / 无视对方攻击.
  r.take(/本回合每次受到攻击则?返还(\d+)点伤害给对方/, (m) => void e.timed.push({ who: "self", kind: "reflect", turns: 1, n: num(m[1]) }));
  r.take(/(?:使用后)?(?:(\d+)回合内)?(\d+)%概率令对方的?攻击无效/, (m) => void e.timed.push({ who: "self", kind: "dodge", turns: m[1] ? num(m[1]) : 1, phys: num(m[2]), spec: num(m[2]) }));
  r.take(/(\d+)%概率本回合无视对方(?:的)?攻击/, (m) => void e.timed.push({ who: "self", kind: "dodge", turns: 1, phys: num(m[1]), spec: num(m[1]) }));
  r.take(/(?:本回合)?无视对方(?:的)?攻击/, () => void e.timed.push({ who: "self", kind: "untouchable", turns: 1 }));
  r.take(/(?:则)?回合末(?=＿)/, () => undefined);
  // 若对方(已)X则(Y)概率翻倍 / 若对方体力值少于一半则必定令对方Y: the status's chance then.
  r.take(new RegExp(`若对方(?:已|处于)?(${ST})(?:状态)?(?:则)?(?:${ST})?概率翻倍`), (m) => {
    const st = [...e.statuses].reverse().find((x) => !x.self);
    const cond: Cond = { foeStatus: statusOf(m[1]) };
    if (st) st.doubleIf = cond;
    else {
      const chs = e.stages.filter((x) => x.chance < 100);
      if (!chs.length) return false;
      for (const x of chs) x.condChance = { cond, chance: Math.min(100, x.chance * 2) };
    }
  });
  r.take(new RegExp(`若对方体力值?(?:少于|低于|小于)(一半|1\\/2)(?:时)?(?:则)?必定令对方(${ST})`), (m) => {
    const st = e.statuses.find((x) => x.name === statusOf(m[2]));
    if (!st) return false;
    st.condChance = { cond: { foeHpBelow: 0.5 }, chance: 100 };
  });
  r.take(/(\d+)%概率复制对方(?:所)?提升的?(?:属性|能力)等级/, (m) => void (e.copyFoeUps = { chance: num(m[1]) }));
  r.take(/(\d+)%概率创造分身(?:额外)?(?:攻击)?1次/, (m) => void (e.extraHits ??= []).push({ chance: num(m[1]), n: 2 }));
  r.take(/(\d+)%概率(?:攻击对方|发动)(\d+)次(?:攻击)?/, (m) => void (e.extraHits ??= []).push({ chance: num(m[1]), n: num(m[2]) }));
  // 每回合有N%概率清除自己不良状态 / 每回合有N%概率保护属性.
  r.take(/每回合有?(\d+)%概率清除(?:自己|自身)(?:的)?(?:不良|异常)状态/, (m) => void e.timed.push({ who: "self", kind: "stateEachTurn", turns: battleLong(3), chance: num(m[1]), then: { stages: [], statuses: [], timed: [], cure: true } }));
  r.take(/每回合有?(\d+)%概率自己属性能力等级不能被削弱/, (m) => void e.timed.push({ who: "self", kind: "stateEachTurn", turns: battleLong(3), chance: num(m[1]), then: { stages: [], statuses: [], timed: [{ who: "self", kind: "guard", turns: 2 }] } }));
  r.take(/(\d+)%概率(?:提升)?效果翻倍/, (m) => void (e.stageDouble = num(m[1])));
  r.take(/命中较低/, () => void (e.acc = 70));
  // 提升双防1级，伤害抵抗能力N% (水源壁障): its own, after the levels (taken before this, ＿ now).
  r.take(/伤害抵抗能力(\d+)%/, (m) => {
    if (!new RegExp(`级[，、]${m[0]}`).test(r.d)) return false;
    e.timed.push({ who: "self", kind: "screen", turns: battleLong(3), phys: 1 - num(m[1]) / 100, spec: 1 - num(m[1]) / 100 });
  });
  r.take(/将伤害的?(\d+)%[-~](\d+)%转化来?回复自己/, (m) => void (e.drain = (num(m[1]) + num(m[2])) / 200));
  // 造成伤害值的N%-M%回复自己，体力值越低回复比例越高 (究极噬灵击): from N% at full 体力 to M% near none.
  r.take(/造成伤害值?(?:的)?(\d+)%[-~](\d+)%回复自己(?:，体力值?越低回复比例越高)?/, (m) => {
    e.drain = num(m[1]) / 100;
    e.drainMax = num(m[2]) / 100;
  });
  // 一定概率秒杀对方 (RECONSTRUCTED: 10%).
  r.take(/一定概率秒杀对方/, () => void (e.ohko = 10));
  r.take(/(\d+)%概率伤害和回复效果翻倍/, (m) => void (e.boost ??= []).push({ chance: num(m[1]), mult: 2 }));
  r.take(new RegExp(`(\\d+)%概率将对方的?(${STAT_LIST})(?:的)?(?:等级)?各?(\\d+)级转化给自己`), (m) => void (e.stealStages = { stats: statsOf(m[2]), delta: num(m[3]), chance: num(m[1]) }));
  r.take(/随机造成(?:自己)?等级[×x*](\d+)~(\d+)的?伤害/, (m) => void (e.dmg = { kind: "level", a: num(m[1]), b: num(m[2]) }));
  r.take(/随机爆发(\d+)~(\d+)(?:点)?威力/, (m) => void (e.powerRange = [num(m[1]), num(m[2])]));
  // 重置双方属性 (its 令双方X is read early) / 对方全场每回合均有N%概率X.
  r.take(/重置双方(?:的)?属性(?:能力)?(?:等级)?/, () => {
    e.resetFoe = true;
    e.resetSelf = true;
  });
  r.take(new RegExp(`对方(?:全场)?每回合均有(\\d+)%概率(${ST})`), (m) => void e.timed.push({ who: "foe", kind: "plague", turns: battleLong(3), chance: num(m[1]), status: statusOf(m[2]) }));
  // 只要自己不死，每回合扣除对方N体力值回复自己，最多叠加N次.
  r.take(/只要自己不死，?每回合扣除对方(\d+)(?:点)?体力值?回复自己(?:，?最多叠加(\d+)次)?/, (m) => void e.timed.push({ who: "foe", kind: "leech", turns: 99, n: num(m[1]), ...(m[2] ? { stack: num(m[2]) } : {}) }));
  r.take(/(?:每次)?受到攻击(?:则)?提升任意属性(\d+)项(\d+)级/, (m) => void e.timed.push({ who: "self", kind: "onhurt", turns: battleLong(3), chance: 100, stats: [...ALL_STATS], pick: num(m[1]), delta: num(m[2]), selfStage: true }));
  r.take(/扣除对方(?:单体)?一半的?剩余体力值/, () => void (e.dmg = { kind: "hpFrac", f: 0.5 }));
  // 若对方(已)X则削弱效果翻倍 / 若自己体力低于一半则效果翻倍.
  r.take(new RegExp(`若对方(?:已)?(${ST})(?:则)?，?削弱效果翻倍`), (m) => {
    const down = e.stages.filter((x) => !x.self && x.delta < 0);
    if (!down.length) return false;
    for (const x of down) x.doubleIf = { foeStatus: statusOf(m[1]) };
  });
  r.take(/若自己体力(?:值)?低于一半(?:则)?效果翻倍/, () => {
    if (!e.stages.length) return false;
    for (const x of e.stages) x.doubleIf = { selfHpBelow: 0.5 };
  });
  r.take(new RegExp(`若对方(?:已)?(${ST})(?:则)?(?:额外)?(?:多)?攻击(\\d+)次`), (m) => void (e.hitsIf = { cond: { foeStatus: statusOf(m[1]) }, add: num(m[2]) }));
  r.take(/随机扣除对方(?:单体)?(\d+)~(\d+)点体力值来?(?:恢复|回复)自己/, (m) => {
    e.dmg = { kind: "range", a: num(m[1]), b: num(m[2]) };
    e.dmgHeals = "all";
  });
  r.take(/全场亚比每回合扣除最大体力值的?(\d+\/\d+)，?对([^，。；、\s＿]{1,3}?)系亚比无效/, (m) => void e.timed.push({ who: "both", kind: "dot", turns: battleLong(3), f: frac(m[1]), ...(ATTRS[m[2]] !== undefined ? { attr: ATTRS[m[2]] } : {}) }));
  r.take(/(?:先发，)?免疫任何攻击(和异常状态)?(\d+)回合/, (m) => {
    e.timed.push({ who: "self", kind: "untouchable", turns: num(m[2]) });
    if (m[1]) e.timed.push({ who: "self", kind: "nostatus", turns: num(m[2]) });
  });
  r.take(new RegExp(`(削弱|降低|提升)(自己|自身|对方)(${STAT_RE}(?:或${STAT_RE})+)(?:等级)?各?(\\d+)级`), (m) => {
    const groups = m[3].split("或").map((w) => STAT_WORDS[w] ?? []).filter((g) => g.length);
    e.stages.push({ self: m[2] !== "对方", stats: groups[0], delta: (m[1] === "提升" ? 1 : -1) * num(m[4]), chance: 100, groups });
  });
  r.take(new RegExp(`每回合有(\\d+)%概率令对方(${ST})`), (m) => void e.timed.push({ who: "foe", kind: "plague", turns: battleLong(3), chance: num(m[1]), status: statusOf(m[2]) }));
  r.take(/本回合免受伤害/, () => void e.timed.push({ who: "self", kind: "untouchable", turns: 1 }));
  r.take(/降低对方(?:的)?伤害能力(\d+)%/, (m) => void e.timed.push({ who: "foe", kind: "power", turns: battleLong(3), mult: 1 - num(m[1]) / 100 }));
  r.take(/(?:并)?有?一定概率停止行动/, () => void e.timed.push({ who: "foe", kind: "noact", turns: battleLong(1), chance: 30 }));
  r.take(/将受到(?:的)?伤害的?(\d+\/\d+)返还给对方，?自己承受(\d+\/\d+)/, (m) => void e.timed.push({ who: "self", kind: "screen", turns: battleLong(turnsOf(r.d, 3)), phys: frac(m[2]), spec: frac(m[2]) }, { who: "self", kind: "reflect", turns: battleLong(turnsOf(r.d, 3)), phys: frac(m[1]) / frac(m[2]), spec: frac(m[1]) / frac(m[2]) }));
  r.take(/(?:使用后)?(\d+)回合内(?:自身|自己)使用([^，。；、\s＿]{1,3}?)系技能威力(?:上升|提升)(\d+)%/, (m) => {
    if (ATTRS[m[2]] === undefined) return false;
    e.timed.push({ who: "self", kind: "power", turns: num(m[1]), mult: 1 + num(m[3]) / 100, attr: ATTRS[m[2]] });
  });
  r.take(/(?:使用后)?(\d+)回合内每次受到攻击(?:自己)?可以抵抗(\d+)点伤害值?/, (m) => void e.timed.push({ who: "self", kind: "absorb", turns: num(m[1]), n: num(m[2]) }));
  r.take(/(?:临时)?(?:大幅度)?提升(\d+)%暴击率/, (m) => void (e.critChance = num(m[1])));
  r.take(new RegExp(`每次命中随机降低对方(${STAT_RE}(?:(?:、|和|或)${STAT_RE})*)(?:等级)?任意(\\d+)种属性(?:能力)?(\\d+)级`), (m) => {
    const stats = [...new Set(m[1].split(/、|和|或/).flatMap((w) => STAT_WORDS[w] ?? []))];
    e.stages.push({ self: false, stats, delta: -num(m[3]), chance: 100, pick: [num(m[2]), num(m[2])] });
    e.perHit = true;
  });
  r.take(/清空对方(?:的)?属性(?!能力)/, () => void (e.resetFoe = true));
  r.take(/每回合末对方扣除(\d+)~(\d+)点体力值?/, (m) => void e.timed.push({ who: "foe", kind: "dot", turns: turnsOf(r.d, 3), a: num(m[1]), b: num(m[2]) }));
  r.take(new RegExp(`(?:使用后)?(\\d+)回合内每次受到伤害超过(\\d+)(?:点)?则?提升(?:自身|自己)(${STAT_LIST})各?(\\d+)级`), (m) => void e.timed.push({ who: "self", kind: "onhurt", turns: num(m[1]), chance: 100, minLost: num(m[2]), stats: statsOf(m[3]), delta: num(m[4]), selfStage: true }));
  r.take(/(?<=%)，?自己承受(\d+)%/, (m) => void e.timed.push({ who: "self", kind: "screen", turns: turnsOf(r.d, 3), phys: num(m[1]) / 100, spec: num(m[1]) / 100 }));
  r.take(/回复(?:自己|自身)全PP(\d+)点和(\d+)点体力值?/, (m) => {
    e.ppSelf = num(m[1]);
    e.healFlat = num(m[2]);
  });
  r.take(new RegExp(`每回合提升(?:自己|自身)(${STAT_RE})或(${STAT_RE})(\\d+)级(?:并回复一定体力值?)?`), (m) => {
    e.timed.push({ who: "self", kind: "stagesEachTurn", turns: battleLong(turnsOf(r.d, 3)), chance: 100, stats: [...statsOf(m[1]), ...statsOf(m[2])], pick: 1, delta: num(m[3]) });
    if (/回复一定/.test(m[0])) e.timed.push({ who: "self", kind: "regen", turns: battleLong(turnsOf(r.d, 3)), f: 1 / 8 });
  });
  r.take(/(?:命中后)?(?:额外)?随机扣除对方(\d+)~(\d+)点体力值?(?!来)/, (m) => {
    e.fixed = num(m[1]);
    e.fixedMax = num(m[2]);
  });
  r.take(/(?:，)?效果能不叠加/, () => undefined);
  r.take(new RegExp(`(\\d+)%概率将对方(${STAT_RE})或(${STAT_RE})(?:的)?(?:等级)?(\\d+)级转化给自己`), (m) => void (e.stealStages = { stats: [...statsOf(m[2]), ...statsOf(m[3])], delta: num(m[4]), chance: num(m[1]), pick: 1 }));
  r.take(/(?:使用后)?(?:(\d+)回合内)?免疫伤害低于(\d+)(?:点)?的?攻击/, (m) => void e.timed.push({ who: "self", kind: "under", turns: m[1] ? num(m[1]) : turnsOf(r.d, 3), n: num(m[2]) }));
  r.take(new RegExp(`每回合令对方有(\\d+\\/\\d+)概率(${ST})`), (m) => void e.timed.push({ who: "foe", kind: "plague", turns: battleLong(3), chance: Math.round(frac(m[1]) * 100), status: statusOf(m[2]) }));
  r.take(/(?:使用后)?每回合吸取对方PP(\d+)~(\d+)点/, (m) => void e.timed.push({ who: "foe", kind: "ppdrain", turns: battleLong(99), a: num(m[1]), b: num(m[2]) }));
  r.take(/再扣除对方(\d+)(?:点)?体力值?/, (m) => void (e.fixed = num(m[1])));
  r.take(/(?:本回合)?出手时未受(?:到)?伤害则?概率翻倍/, () => {
    if (!e.ohko) return false;
    e.ohkoIf = { chance: Math.min(100, e.ohko * 2), cond: { hurt: false } };
  });
  r.take(/(?:扣除|削弱|降低)对方(\d+)项任意属性(?:等级)?(\d+)级/, (m) => void e.stages.push({ self: false, stats: [...ALL_STATS], delta: -num(m[2]), chance: 100, pick: [num(m[1]), num(m[1])] }));
  r.take(new RegExp(`(\\d+)%概率随机提升(?:自己|自身)的?(${STAT_RE}(?:(?:、|或|和)${STAT_RE})+)(?:等级)?(\\d+)级`), (m) => {
    const stats = [...new Set(m[2].split(/、|或|和/).flatMap((w) => STAT_WORDS[w] ?? []))];
    e.stages.push({ self: true, stats, delta: num(m[3]), chance: num(m[1]), pick: [1, 1] });
  });
  // (N%概率)削弱对方X数值(的)N%: for the battle.
  r.take(new RegExp(`(?:(\\d+)%概率)?削弱对方(${STAT_LIST})数值的?(\\d+)%`), (m) => void e.timed.push({ who: "foe", kind: "statmult", turns: 99, stats: statsOf(m[2]), mult: 1 - num(m[3]) / 100, ...(m[1] ? { chance: num(m[1]) } : {}) }));
  r.take(new RegExp(`若对方(?:已)?(${ST})，?则?转化效果提升至(\\d+)%`), (m) => void (e.powerIf ??= []).push({ cond: { foeStatus: statusOf(m[1]) }, drain: num(m[2]) / 100 }));
  r.take(/回复(?:自己|自身)最大体力值(?:的)?(\d+\/\d+|\d+%)/, (m) => void (e.healAfter = { f: frac(m[1]), chance: 100 }));
  r.take(/(\d+)%概率偷取对方任意属性(?:等级)?(\d+)级/, (m) => void (e.stealStages = { stats: [...ALL_STATS], delta: num(m[2]), chance: num(m[1]), pick: 1 }));
  r.take(/(?:使用后)?(\d+)回合(?:内)?有?(\d+)%概率将受到的?伤害转化为(?:自己)?(?:的)?体力值?/, (m) => void e.timed.push({ who: "self", kind: "soak", turns: num(m[1]), chance: num(m[2]) }));
  r.take(/吸取对方全部PP值?(\d+)~(\d+)点/, (m) => void (e.ppRange = { a: num(m[1]), b: num(m[2]), steal: true, chance: 100 }));
  r.take(new RegExp(`每回合削弱对方(${STAT_RE}(?:(?:、|或|和)${STAT_RE})+)任意(\\d+)(?:~(\\d+))?项(\\d+)级`), (m) => {
    const stats = [...new Set(m[1].split(/、|或|和/).flatMap((w) => STAT_WORDS[w] ?? []))];
    e.timed.push({ who: "foe", kind: "stagesEachTurn", turns: battleLong(3), chance: 100, stats, pick: num(m[2]), ...(m[3] ? { pickMax: num(m[3]) } : {}), delta: -num(m[4]) });
  });
  r.take(/(?:每次)?使用增加(\d+)点固定伤害，?最多叠加(\d+)点/, (m) => void (e.fixedGrow = { n: num(m[1]), max: num(m[2]) }));
  r.take(/(?:每次)?受到攻击有?(\d+)%(?:概率)?令对方受到(\d+)点(?:固定)?反伤/, (m) => void e.timed.push({ who: "self", kind: "onhurt", turns: turnsOf(r.d, 3), chance: num(m[1]), hurtN: num(m[2]) }));
  // 制造护盾吸收N点直接攻击伤害，护盾持续时间内(属性不被削弱并)免疫异常状态.
  r.take(/制造护盾吸收(\d+)点(?:直接)?(?:攻击)?伤害(?:，?护盾持续时间内(自己属性能力等级不能被削弱并|属性不被削弱并)?(?:免疫异常状态|不会陷入异常状态))?/, (m) => {
    e.makeShield = { kind: "n", n: num(m[1]) };
    if (/持续时间内/.test(m[0])) e.timed.push({ who: "self", kind: "nostatus", turns: 99, whileShield: true });
    if (m[2]) e.timed.push({ who: "self", kind: "guard", turns: 99, whileShield: true });
  });
  r.take(/令对方每回合扣除(\d+)点体力值?(?:，?持续(\d+)回合)?(?:，?可以叠加(\d+)次)?/, (m) => void e.timed.push({ who: "foe", kind: "dot", turns: m[2] ? num(m[2]) : turnsOf(r.d, 3), n: num(m[1]), ...(m[3] ? { stack: num(m[3]) } : {}) }));
  r.take(/(?:每次)?(?:攻击|使用)(?:增加|附带)(\d+)点(?:伤害|固伤|固定伤害)，?最多(?:可)?叠加(\d+)次/, (m) => void (e.fixedGrow = { n: num(m[1]), max: num(m[1]) * num(m[2]) }));
  r.take(/(?:命中后)?(?:期间)?对方增加的?体力(?:值)?会被(?:翻倍)?扣除/, () => void e.timed.push({ who: "foe", kind: "healHurt", turns: turnsOf(r.d, 3) }));
  r.take(/(?:将|造成)伤害(?:值)?的?(\d+)%[-~](\d+)%转化来?回复(?:自己|自身)(?:体力值?)?/, (m) => void (e.drain = (num(m[1]) + num(m[2])) / 200));
  r.take(new RegExp(`令对方每回合降低(${STAT_RE})(\\d+)(?:~(\\d+))?级(?:并有(\\d+)%概率无法行动)?`), (m) => {
    e.timed.push({ who: "foe", kind: "stagesEachTurn", turns: turnsOf(r.d, 3), chance: 100, stats: statsOf(m[1]), delta: -num(m[2]), ...(m[3] ? { deltaMax: -num(m[3]) } : {}) });
    if (m[4]) e.timed.push({ who: "foe", kind: "noact", turns: turnsOf(r.d, 3), chance: num(m[4]) });
  });
  r.take(/(?<=[、，])任意(\d+)项属性(\d+)级/, (m) => void e.stages.push({ self: true, stats: [...ALL_STATS], delta: num(m[2]), chance: 100, pick: [num(m[1]), num(m[1])] }));
  r.take(/本回合有(\d+)%概率反弹所有伤害/, (m) => void e.timed.push({ who: "self", kind: "reflect", turns: 1, phys: 1, spec: 1, chance: num(m[1]) }));
  r.take(/倒置对方(?:的)?增益属性(?:等级)?/, () => void (e.invert = { ...(e.invert ?? {}), foe: "up" }));
  r.take(/倒置对方(?:的)?全属性(?:等级)?/, () => void (e.invert = { ...(e.invert ?? {}), foe: "all" }));
  r.take(/吸取对方全技能PP(\d+)点/, (m) => void (e.ppRange = { a: num(m[1]), b: num(m[1]), steal: true, chance: 100 }));
  r.take(/(\d+)%概率(?:发动)?(?:威力提升至)?(双倍|\d+(?:\.\d+)?倍)(?:威力)?/, (m) => {
    (e.boost ??= []).push({ chance: num(m[1]), mult: m[2] === "双倍" ? 2 : parseFloat(m[2]) });
    for (let k = 0; k < 4; k++) if (!r.take(/^，?(\d+)%概率(?:发动)?(?:威力提升至)?(\d+(?:\.\d+)?)倍(?:威力)?/, (n) => void e.boost!.push({ chance: num(n[1]), mult: parseFloat(n[2]) }))) break;
  });
  r.take(/提升(?:自己|自身)?([^，。；、\s＿]{1,2})外任意(\d+)项属性(\d+)级/, (m) => {
    const ex = STAT_WORDS[m[1]] ?? [];
    e.stages.push({ self: true, stats: ALL_STATS.filter((k) => !ex.includes(k)), delta: num(m[3]), chance: 100, pick: [num(m[2]), num(m[2])] });
  });
  r.take(/回复伤害的?(\d+%)\+(\d+)点体力值?/, (m) => {
    e.drain = frac(m[1]);
    e.healFlat = num(m[2]);
  });
  r.take(/回复(?:自己|自身)(\d+)点体力值?和(\d+)点PP值?/, (m) => {
    e.healFlat = num(m[1]);
    e.ppSelf = num(m[2]);
  });
  r.take(new RegExp(`每次命中随机提升(?:自己|自身)?的?(${STAT_RE}(?:(?:、|和|或)${STAT_RE})+)(?:中)?任意(\\d+)种属性(?:能力)?(?:等级)?(\\d+)级`), (m) => {
    const stats = [...new Set(m[1].split(/、|和|或/).flatMap((w) => STAT_WORDS[w] ?? []))];
    e.stages.push({ self: true, stats, delta: num(m[3]), chance: 100, pick: [num(m[2]), num(m[2])] });
    e.perHit = true;
  });
  r.take(/每回合削弱对方任意(\d+)项属性(\d+)级/, (m) => void e.timed.push({ who: "foe", kind: "stagesEachTurn", turns: battleLong(3), chance: 100, stats: [...ALL_STATS], pick: num(m[1]), delta: -num(m[2]) }));
  r.take(/对方有(\d+)%(?:概率)?攻击失效(?:，?(\d+)%(?:概率)?攻击对方自身)?/, (m) => void e.timed.push({ who: "self", kind: "dodge", turns: turnsOf(r.d, 2), phys: num(m[1]), spec: num(m[1]) }));
  // 将其增加到自身 (归心): what the foe lost, the user gains.
  r.take(/将其增加到自身/, () => {
    const down = e.stages.find((s) => !s.self && s.delta < 0);
    if (down) e.stages.push({ self: true, stats: down.stats, delta: -down.delta, chance: down.chance });
  });

  // 若暴击则… (the blow's crit): the steal or the lowering doubled, drains, heals, more damage.
  r.take(/(?:若|每次)?暴击(?:时|则)?吸取效果翻倍/, () => {
    if (!e.stealStages) return false;
    e.stealStages.doubleIf = { crit: true };
  });
  r.take(/(?:若|每次)?暴击(?:时|则)?削弱效果翻倍/, () => {
    const downs = e.stages.filter((x) => !x.self && x.delta < 0);
    if (!downs.length) return false;
    for (const x of downs) x.doubleIf = { crit: true };
  });
  r.take(/(?:若|每次)?暴击(?:时|则)?(?:将伤害(?:值)?的?)?(?:转化)?(\d+)%(?:转化)?(?:为|来)?回复自己(?:体力值)?|(?:每次)?暴击将伤害的?(\d+)%转化为体力值/, (m) => void (e.powerIf ??= []).push({ cond: { crit: true }, drain: num(m[1] ?? m[2]) / 100 }));
  r.take(/(?:若)?暴击(?:时|则)?(?:回复|恢复)(?:自身|自己)?(?:所有状态|满体力值)/, () => void (e.healAfter = { f: 1, chance: 100, cond: { crit: true } }));
  r.take(/(?:若)?暴击(?:时|则)?(?:清除自身不良状态)?(?:回复|恢复)(?:自身|自己)最大体力值(?:的)?(\d+\/\d+|\d+%)/, (m) => void (e.healAfter = { f: frac(m[1]), chance: 100, cond: { crit: true } }));
  r.take(/暴击时(?:额外)?造成(\d+)%(?:的)?伤害/, (m) => void (e.critBoost = 1 + num(m[1]) / 100));
  r.take(/超圣光深谙暴击的?艺术/, () => undefined);
  // 随机吸取对方X或Y a~b级: one of them.
  r.take(new RegExp(`随机吸取对方(?:单体)?的?(${STAT_RE}(?:(?:、|和|或)${STAT_RE})+)(\\d+)(?:~(\\d+))?级`), (m) => {
    if (e.stealStages) return false;
    e.stealStages = { stats: [...new Set(m[1].split(/、|和|或/).flatMap((w) => STAT_WORDS[w] ?? []))], delta: num(m[2]), ...(m[3] ? { deltaMax: num(m[3]) } : {}), pick: 1 };
  });
  // Lasting guards in words of their own (使用后N回合内…): no 异常状态, levels not lowered, damage halved,
  // damage sent back; a chance of resetting the other's levels; the 体力 down to 1 at the round's end.
  r.take(/不受(?:不良|异常|负面)状态影响|不会(?:进入|陷入)(?:负面或)?(?:异常|不良|负面)(?:或(?:异常|不良))?状态|免疫(?:不良|异常)(?:或(?:不良|异常))?状态/, () => void e.timed.push({ who: "self", kind: "nostatus", turns: turnsOf(r.d, 3) }));
  r.take(/免疫异常和?(?=自己|自身|保护|＿)/, () => void e.timed.push({ who: "self", kind: "nostatus", turns: turnsOf(r.d, 3) }));
  r.take(/免疫异常和保护属性(\d+)回合/, (m) => void e.timed.push({ who: "self", kind: "nostatus", turns: num(m[1]) }, { who: "self", kind: "guard", turns: num(m[1]) }));
  r.take(/(?:保护)?(?:自己|自身)?(?:的)?(?:能力等级|属性等级|属性)(?:\d+回合(?:内)?)?(?:无法|不会|不能|不可|不)(?:被)?(?:削弱|降低|下降)/, () => void e.timed.push({ who: "self", kind: "guard", turns: turnsOf(r.d, 3) }));
  r.take(/(?:本回合)?受到(?:的)?伤害(?:则)?减半/, () => void e.timed.push({ who: "self", kind: "screen", turns: turnsOf(r.d, 1), phys: 0.5, spec: 0.5 }));
  r.take(/(?:将)?受到(?:的)?伤害(?:的)?(\d+\/\d+|\d+%)反弹给对方/, (m) => void e.timed.push({ who: "self", kind: "reflect", turns: turnsOf(r.d, 1), phys: frac(m[1]), spec: frac(m[1]) }));
  r.take(/(?:本回合)?(?:每次)?受到(?:攻击)?(?:则)?返还(\d+)点伤害给对(?:方|手)/, (m) => void e.timed.push({ who: "self", kind: "reflect", turns: turnsOf(r.d, 1), n: num(m[1]) }));
  r.take(/(\d+)%概率重置对方(?:的)?(?:能力|属性)等级/, (m) => {
    e.resetFoe = true;
    e.resetFoeChance = num(m[1]);
  });
  r.take(/(?:本?回合)?结束时(?:自己|自身)(?:的)?体力值降为1点?/, () => void (e.delayed = { who: "self", turns: 0, kind: "hpTo1" }));
  // 回复我方全体体力值N点 (one 亚比 a side here: the user).
  r.take(/回复我方全体(?:体力值)?(\d+)点(?:体力值)?/, (m) => void (e.healFlat = num(m[1])));
  // X越高(，则)Y越高: what grows with what (scaleOf), of the words no other rule took.
  // A second thing growing with the same (风暴之瞳: …令对方害怕概率越高，威力越大).
  r.take(/(?:若|且)?((?:自己|自身|对方|双方)?(?:的)?[^，。；＿越]{0,12}?)越(高|低|多|少|大)，?(?:则)?([^，。；＿越]{0,14}?)越(高|大|多|强|低)(?:，([^，。；＿越]{0,6}?)越(高|大|多|强|低))?/, (m) => {
    const sc = scaleOf(m[1], m[2], m[3], m[4]);
    if (!sc) return false;
    (e.scale ??= []).push(sc);
    const more = m[5] !== undefined ? scaleOf(m[1], m[2], m[5], m[6]) : undefined;
    if (more) e.scale.push(more);
  });

  // 若对方X则(烧伤 / 触发)概率翻倍 / 目标已X则概率翻倍 (狂狼烈焰, 落月噬星, 神锋裂刃, 赤炎长矛),
  // after the readers that put it on the statuses or levels themselves (doubleIf, condChance).
  r.take(new RegExp(`[，；]?(?:若)?(?:对方|目标)(?:已|处于)?(${ST})(?:状态)?，?则(?:${ST}|触发)?概率翻倍`), (m) => void (e.chanceDoubleIf = { foeStatus: statusOf(m[1]) }));
  // 若自己体力(值)少于 / 低于一半则(提升)效果翻倍 (狂龙逆袭, 光明漩涡, 圣光气功波),
  // after the readers that double a level change by it themselves (doubleIf).
  r.take(/[，；]?若(?:自己|自身)体力(?:值)?(?:少于|低于)一半，?则(?:提升)?效果翻倍/, () => void (e.effectDoubleIf = { selfHpBelow: 0.5 }));
  // 当速度等级削至最低时则效果变为N%概率令对方诅咒: the round's lowering, at its lowest.
  if (atMin !== undefined) {
    const x = e.timed.find((y) => y.kind === "stagesEachTurn" && (y.delta ?? 0) < 0);
    if (x) x.atMinCurse = atMin;
  }
  // 受到攻击则叠加效果: the resistance and the heal again with each blow taken (RECONSTRUCTED: 4 at most).
  if (stackUp) {
    const sc = e.timed.find((x) => x.kind === "screen");
    const then: SkillEffects = { stages: [], statuses: [], timed: sc ? [{ ...sc, placeIf: undefined }] : [], ...(e.healAfter ? { healAfter: { ...e.healAfter, cond: undefined } } : {}) };
    e.timed.push({ who: "self", kind: "onhurt", turns: 99, chance: 100, cap: 4, then });
  }
  if (statusDouble) for (const x of e.statuses) if (x.name === statusDouble.name && x.chance < 100) x.doubleIf = statusDouble.cond;
  // X圣域中削弱效果翻倍: the other's lowerings double in it.
  if (lowerDoubleField) for (const x of e.stages) if (!x.self && x.delta < 0 && !x.doubleIf) x.doubleIf = { field: lowerDoubleField };
  // X系以外亚比概率提升N%: on others than that 属性, the status's chance more.
  if (attrUp) {
    const x = [...e.statuses].reverse().find((y) => !y.self && !y.cond && y.chance < 100);
    if (x) x.condChance = { cond: { not: { foeAttr: attrUp.attr } }, chance: x.chance + attrUp.add };
  }
  // 每层X提高N%概率: the other's status.
  if (statusPerMark) {
    const x = e.statuses.find((y) => !y.self && !y.cond);
    if (x) x.perMark = { ...statusPerMark, from: "foe" };
  }
  // X圣域中提升特攻概率上升为100% / 害怕概率上升至60%: those chances in the field.
  if (raiseInField) for (const x of e.stages) if (x.self && !x.cond && x.stats.join() === raiseInField.stats.join()) x.condChance = { cond: { field: raiseInField.field }, chance: raiseInField.chance };
  if (statusInField) for (const x of e.statuses) if (!x.self && !x.cond && x.name === statusInField.name) x.condChance = { cond: { field: statusInField.field }, chance: statusInField.chance };
  // 最多叠加N次: the value cut stays up to that many times.
  if (stackMax !== undefined) for (const x of e.timed) if (x.kind === "statmult" && x.who === "foe") x.stack = stackMax;
  // 回合末和下回合末额外触发1次: the user's raise again at those round ends.
  if (againEnds) {
    const up = e.stages.find((x) => x.self && x.delta > 0 && !x.cond);
    if (up) e.timed.push({ who: "self", kind: "stagesEachTurn", turns: againEnds.turns, chance: againEnds.chance, stats: up.stats, delta: up.delta, ...(up.pick ? { pick: up.pick[0] } : {}) });
  }
  for (const f of after) f(e);
  e.status = e.statuses.find((s) => !s.self && !s.cond);
  return { fx: e, unread: r.unread() };
}

/** Read a skill's effects from its description ("30％概率令对方单体麻痹", "提升自己攻击和速度的等级各1级"…). */
export function parseEffects(desc: string): SkillEffects {
  return readSkill(desc).fx;
}
