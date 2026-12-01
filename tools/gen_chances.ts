// docs/CHANCES.md: every chance the revival rolls, from the code and the data it uses. Run
//   node tools/gen_chances.ts            (writes docs/CHANCES.md)
//   node tools/gen_chances.ts --check    (exits 1 when docs/CHANCES.md is not what it would write)
// The words are here; the numbers come from the modules (battle, costumes, petcards, gyms, planetacts,
// sevenstar, zoo, yabistudy, shengyu) and from the tables (pmdata, pets, wildpets, materials), so the
// page follows the code. server/test/chances.test.ts checks it is up to date.

import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { BALLS, CATCH_HP } from "../server/src/game/sfs2013/battle.ts";
import { COSTUME_CHANCE, GUARDIAN_SUITS, SUITS, WUSHEN_RACES, WUSHEN_SUIT } from "../server/src/game/sfs2013/costumes.ts";
import { STONE_CHANCE } from "../server/src/game/sfs2013/gyms.ts";
import { CARD_DROP, PET_CARDS } from "../server/src/game/sfs2013/petcards.ts";
import { AMO_BONUS, FISH_CATCH, FISH_PER_DAY, FLOWER_BONUS, UNICORN_LEVEL } from "../server/src/game/sfs2013/planetacts.ts";
import { NATURE_NAMES } from "../server/src/game/sfs2013/pmdata.ts";
import { SOUL_PACK_ODDS, SOUL_PACKS } from "../server/src/game/sfs2013/sevenstar.ts";
import { SY_SKILLS } from "../server/src/game/sfs2013/shengyu.ts";
import { ATTRS, nameSkills, normalise, readSkill, type Cond, type SkillEffects, type StatKey, type StatusRoll, type Timed } from "../server/src/game/sfs2013/skilltext.ts";
import { GENIUS_COMMON, GENIUS_MONEY, VARIATION } from "../server/src/game/sfs2013/yabistudy.ts";
import { ANIMALS, CATCH_RATE, CATCH_RATES_FIRST, CATCH_SURE_PER_DAY, FODDER } from "../server/src/game/sfs2013/zoo.ts";

const root = new URL("../", import.meta.url);
const revival = new URL("rebuild/static/www.9aola.com/revival/", root);
const json = (name: string) => JSON.parse(readFileSync(new URL(name, revival), "utf8"));
const pm = json("pmdata.json");
const wild: Record<string, { raceId: number; min: number; max: number; common: number; rate: number; hours?: number[] }[]> = json("wildpets.json");
const materials: Record<string, Record<string, unknown[]>> = json("materials.json");
const shengyuSource = readFileSync(new URL("server/src/game/sfs2013/shengyu.ts", root), "utf8");
/** The rooms' names, from FEATURES.md's table of rooms (名字 `scene`). */
const ROOMS = new Map([...readFileSync(new URL("docs/FEATURES.md", root), "utf8").matchAll(/\| ([^|`]+?) `([a-z][a-z0-9_]*)` \|/g)].map((m) => [m[2], m[1].trim()]));
const roomName = (scene: string) => (ROOMS.has(scene) ? `${ROOMS.get(scene)} (${scene})` : scene);

nameSkills(Object.fromEntries(Object.entries(pm.named as Record<string, number>).map(([n, id]) => [n, pm.skills[String(id)]?.d ?? ""])));

const petName = (race: number) => String(pm.species[String(race % 10000)]?.n ?? race);
const itemName = (type: string, id: number) => String(materials[type]?.[String(id)]?.[5] ?? `${type}_${id}`);
const pct = (x: number, digits = 2) => `${Number((x * 100).toFixed(digits))}%`;
const table = (head: string[], rows: (string | number)[][]) =>
  [`| ${head.join(" | ")} |`, `| ${head.map(() => "---").join(" | ")} |`, ...rows.map((r) => `| ${r.map((c) => String(c).replace(/\|/g, "\\|")).join(" | ")} |`)].join("\n");

// ---------------------------------------------------------------- skills

const STAT: Record<StatKey, string> = { atk: "攻击", def: "防御", satk: "特攻", sdef: "特防", spd: "速度", acc: "命中", eva: "闪避", crit: "暴击" };
const statsText = (ks: StatKey[] | undefined) => (!ks?.length ? "" : ks.length === 8 ? "全属性" : ks.map((k) => STAT[k]).join("、"));

function condText(c: Cond | undefined): string {
  if (!c) return "";
  const share = (f: number) => (Math.abs(f - 1 / 3) < 1e-6 ? "1/3" : pct(f, 0));
  if ("all" in c) return c.all.map((x) => condText(x).replace(/时$/, "")).join("且") + "时";
  if ("foeStatus" in c) return `对方${c.foeStatus === "any" ? "处于异常状态" : `已${c.foeStatus}`}时`;
  if ("selfStatus" in c) return `自己${c.selfStatus === "any" ? "处于异常状态" : c.selfStatus.join("或")}时`;
  if ("foeHpBelow" in c) return `对方体力低于${share(c.foeHpBelow)}时`;
  if ("selfHpBelow" in c) return `自己体力低于${share(c.selfHpBelow)}时`;
  if ("selfHpAbove" in c) return `自己体力高于${share(c.selfHpAbove)}时`;
  if ("foeHpMore" in c) return "对方体力多于自己时";
  if ("foeHpLess" in c) return "对方体力少于自己时";
  if ("second" in c) return "后手时";
  if ("first" in c) return "先手时";
  if ("faster" in c) return "速度快于对方时";
  if ("slower" in c) return "速度慢于对方时";
  if ("crit" in c) return "暴击时";
  if ("landed" in c) return "状态命中时";
  if ("foeNoDamage" in c) return "对方未攻击时";
  if ("hurt" in c) return c.hurt ? "本回合受到伤害时" : "本回合未受伤害时";
  if ("hitsMultipleOf" in c) return `命中次数为${c.hitsMultipleOf}的倍数时`;
  if ("nine" in c) return "伤害含9或为9的倍数时";
  if ("chargeUnhurt" in c) return "蓄力时未受伤害";
  if ("mark" in c) return `${c.mark}生效时`;
  if ("foeMark" in c) return `对方有${c.foeMark}时`;
  if ("killed" in c) return "击败对方时";
  if ("dmgOver" in c) return `伤害超过${c.dmgOver}时`;
  if ("dmgUnder" in c) return `伤害低于${c.dmgUnder}时`;
  if ("field" in c) return `${c.field}圣域中`;
  if ("noField" in c) return `${c.noField}圣域外`;
  if ("state" in c) return `${c.state}状态中`;
  if ("hitsIn" in c) return c.hitsIn[1] >= 99 ? `命中${c.hitsIn[0]}次或以上时` : c.hitsIn[0] === c.hitsIn[1] ? `命中${c.hitsIn[0]}次时` : `命中${c.hitsIn[0]}~${c.hitsIn[1]}次时`;
  if ("foeSpdLower" in c) return "对方速度等级低于自己时";
  if ("foeHpOver" in c) return `对方体力大于${c.foeHpOver}时`;
  if ("hpRatioHigher" in c) return "体力比例高于对方时";
  if ("foeNamed" in c) return `对${c.foeNamed}`;
  if ("foeStageMax" in c) return `对方${STAT[c.foeStageMax.stat]}等级≤${c.foeStageMax.n}时`;
  if ("foeStageSumMore" in c) return "对方属性等级之和大于自己时";
  if ("hasDigit" in c) return `伤害数字含${c.hasDigit}时`;
  if ("not" in c) return `非（${condText(c.not).replace(/时$/, "")}）时`;
  if ("foeAttr" in c) return `对方为${Object.entries(ATTRS).find(([, v]) => v === c.foeAttr)?.[0] ?? c.foeAttr}系时`;
  if ("selfAttr" in c) return `自己为${Object.entries(ATTRS).find(([, v]) => v === c.selfAttr)?.[0] ?? c.selfAttr}系时`;
  if ("usedBefore" in c) return `上次使用${c.usedBefore}后`;
  if ("foeUps" in c) return "对方有属性提升时";
  if ("boosted" in c) return "触发多倍时";
  if ("selfStageOver" in c) return `自己${STAT[c.selfStageOver.stat]}等级大于${c.selfStageOver.n}时`;
  if ("foeStageSumMin" in c) return `对方${statsText(c.foeStageSumMin.stats)}等级之和不小于${c.foeStageSumMin.n}时`;
  if ("nthHit" in c) return `每第${c.nthHit}次命中时`;
  if ("nthUse" in c) return `每第${c.nthUse}次使用时`;
  if ("dmgEven" in c) return "伤害为偶数时";
  if ("takenOver" in c) return `本回合受到伤害超过${c.takenOver}时`;
  if ("useHpUnder" in c) return `使用时体力低于${c.useHpUnder}时`;
  if ("revived" in c) return "本回合复活时";
  if ("foeState" in c) return `对方处于${c.foeState}状态时`;
  if ("foePpZero" in c) return "对方有技能PP为0时";
  if ("markCmp" in c) return `${c.markCmp.a}${c.markCmp.op === ">" ? "多于" : c.markCmp.op === "<" ? "少于" : "等于"}${c.markCmp.b}时`;
  if ("rolloutFirst" in c) return "第1回合";
  return "";
}

/** A chance shown: "*" when the words give no such number (the reader's, RECONSTRUCTED). */
function chanceText(n: number, d: string): string {
  const v = Math.round(n * 100) / 100;
  const said =
    d.includes(`${v}%`) ||
    [2, 3, 4].some((k) => d.includes(`${Math.round(v * k)}%`)) ||
    (Math.abs(v - 100 / 3) < 1 && /1\/3/.test(d)) ||
    (v === 50 && /一半的?概率/.test(d)) ||
    d.includes(`${Math.round(100 - v)}%`);
  return `${v}%${said ? "" : "*"}`;
}

const lvl = (delta: number, deltaMax?: number) => `${delta > 0 ? "+" : ""}${delta}${deltaMax !== undefined ? `~${Math.abs(deltaMax)}` : ""}级`;

const TIMED: Partial<Record<Timed["kind"], string>> = {
  onhit: "攻击时",
  onhurt: "受到攻击时",
  plague: "每回合",
  noact: "每回合无法行动",
  dodge: "免受伤害",
  stateEachTurn: "每回合末再触发",
  stagesEachTurn: "每回合末",
  regen: "每回合回复",
  dot: "每回合扣除体力",
  gamble: "回合末扣除对方体力(否则回到自己)",
  doom: "受到伤害时被秒杀",
  crit: "暴击率",
  double: "2倍伤害",
  ontick: "每次受到状态伤害时",
  cleanse: "每回合清除自身异常状态",
  painsplit: "回合末平分体力",
  onfatal: "受到致命伤害时挺住",
  onheal: "回复体力时",
  reaper: "每回合末被秒杀",
};

/** What a lasting effect's `then` does, in a few words (the holder is 自己 or 对方). */
function thenText(t: SkillEffects, holder: string, other: string): string {
  const st = t.statuses[0];
  if (st) return `${st.self ? holder : other}${(st.pickOf ?? [st.name]).join("或")}`;
  if (t.badStatuses) return `${other}附加${t.badStatuses.n}种不良状态`;
  if (t.healAfter) return `${holder}回复最大体力值${pct(t.healAfter.f, 0)}`;
  if (t.healLost) return `${holder}回复已损失体力值${pct(t.healLost, 0)}`;
  if (t.healFull) return `${holder}回复全部体力`;
  if (t.ppRange) return `${other}扣除全PP${t.ppRange.a}${t.ppRange.b !== t.ppRange.a ? `~${t.ppRange.b}` : ""}点`;
  if (t.stealHp) return `吸取${other}${t.stealHp.n || pct(t.stealHp.f ?? 0, 0)}体力`;
  if (t.timed.some((y) => y.kind === "reaper")) return `${other}回合末被秒杀`;
  if (t.clearFoeUps) return `清除${other}提升的能力等级`;
  if (t.copyFoeUps) return `复制${other}提升的能力等级`;
  if (t.invert) return "倒置自身负面属性";
  if (t.timed.some((y) => y.kind === "guard")) return "属性不能被削弱";
  if (t.timed.some((y) => y.kind === "nostatus")) return "免疫异常状态";
  if (t.stages.length) return `${t.stages[0].self ? holder : other}${statsText(t.stages[0].stats)}${lvl(t.stages[0].delta, t.stages[0].deltaMax)}`;
  return "效果再次触发";
}

const KIND: Partial<Record<Timed["kind"], string>> = { guard: "属性不能被削弱", blind: "难以命中", nostatus: "免疫异常状态", soak: "伤害转化为体力", upsTwice: "提升效果翻倍", noRise: "属性不能提升" };

/** A lasting effect's roll in a few words ("" when it rolls nothing). The holder is 自己 or 对方. */
export function timedText(x: Omit<Timed, "who" | "turns"> & { who?: Timed["who"]; turns?: number }, c: (n: number) => string): string {
  const label = TIMED[x.kind];
  const ch = x.kind === "dodge" ? (x.phys ?? x.spec) : x.chance;
  if (!label || ch === undefined || (ch >= 100 && x.kind !== "noact" && !x.orThen)) return "";
  const holder = x.who === "foe" ? "对方" : x.who === "both" ? "双方" : "自己";
  const other = x.who === "foe" ? "自己" : "对方";
  const onOther = x.kind === "onhit" || x.kind === "onhurt";
  let what = "";
  // 对方每次受到X伤害则…: X is what sets it off; the change is the holder's (selfStage) or the giver's.
  if (x.kind === "ontick") {
    if (x.stats) what = `${x.stealStats ? `${other}吸取${holder}` : x.selfStage ? holder : other}${statsText(x.stats)}${lvl(x.delta ?? 0, x.deltaMax)}`;
    else if (x.clear) what = `清除${holder}提升的能力等级`;
    else if (x.restore) what = `${other}恢复被削弱的能力等级`;
    else if (x.healF) what = `${other}回复最大体力值${pct(x.healF, 1)}`;
    else if (x.a !== undefined) what = `${holder}扣除全PP${x.a}${x.b !== undefined && x.b !== x.a ? `~${x.b}` : ""}点`;
    else if (x.anyStatus) what = `${holder}附加1个负面状态`;
    else if (x.selfStack) what = `${other}获得${x.n ?? 1}层${x.selfStack}`;
    return `${holder}每次受到${x.status}伤害时${what ? ` ${what}` : ""} ${c(ch)}`;
  }
  if (x.status) what = `${onOther ? other : x.kind === "plague" ? "" : holder}${(x.statusPick ?? [x.status, ...(x.statusAlt ? [x.statusAlt] : [])]).join("或")}`;
  else if (x.stats) what = `${x.selfStage || !onOther ? holder : other}${statsText(x.stats)}${lvl(x.delta ?? 0, x.deltaMax)}`;
  else if (x.clearFoe) what = `清除${other}提升的能力等级`;
  else if (x.clearOwnUps || x.clear) what = `清除${holder}提升的能力等级`;
  else if (x.ko) what = `${other}被秒杀`;
  else if (x.kind === "onhit" && x.n === 1) what = `${other}害怕`;
  else if (x.kind === "onhit" && x.n === 2) what = `清除${other}提升的能力等级`;
  else if (x.steal) what = `吸取${other}${x.steal}体力`;
  else if (x.rest) what = `${other}下回合无法行动`;
  else if (x.elements) what = `消耗1个元素令${other}进入其异常状态`;
  else if (x.selfStack) what = `${holder}获得${x.n ?? 1}层${x.selfStack}`;
  else if (x.hurtN) what = `${other}受到${x.hurtN}点伤害`;
  else if (x.curse) what = `${other}诅咒`;
  else if (x.heal) what = `${holder}回复${x.heal}体力`;
  else if (x.then) {
    what = thenText(x.then, holder, other);
    if (x.orThen) what += `或${thenText(x.orThen, holder, other)}（各半）`;
  }
  // 本回合末…: a round's end only (stateEachTurn of 1 round), under its condition.
  if (x.kind === "stateEachTurn" && x.turns === 1) return `${condText(x.when)}本回合末${what ? ` ${what}` : ""} ${c(ch)}`;
  return `${condText(x.when)}${holder}${x.turns === undefined || x.turns >= 99 ? "" : `${x.turns}回合内`}${label}${what ? ` ${what}` : ""} ${c(ch)}`;
}

function statusText(s: StatusRoll, d: string, perHit: boolean): string {
  let t = `${perHit ? "每次命中" : ""}${s.self ? "自己" : "对方"}${s.pickOf ? `${s.pickOf.join("、")}之一（均等）` : s.name}${s.pickOf && s.chance >= 100 ? "" : ` ${chanceText(s.chance, d)}`}`;
  const more: string[] = [];
  if (s.cond) t = `${condText(s.cond)}${t}`;
  if (s.condChance) more.push(`${condText(s.condChance.cond)}${chanceText(s.condChance.chance, d)}`);
  if (s.doubleIf) more.push(`${condText(s.doubleIf)}翻倍`);
  if (s.perMark) more.push(`每层${s.perMark.name}+${s.perMark.add}%`);
  if (s.byLowHp) more.push("自己体力越低越高");
  if (s.bySpeed) more.push("每级速度+15%");
  if (s.growBy) more.push(`每使用1次+${s.growBy}%${s.growIf ? `（${condText(s.growIf.cond).replace(/中$|时$/, "")}中+${s.growIf.n}%）` : ""}，生效后重置`);
  return more.length ? `${t}（${more.join("，")}）` : t;
}

/** The rolls of one skill's words, each in a few words. */
export function skillChances(desc: string): string[] {
  const d = normalise(desc);
  const fx: SkillEffects = readSkill(desc).fx;
  const out: string[] = [];
  const c = (n: number) => chanceText(n, d);
  const perHit = !!fx.perHit && !!fx.hits;
  if (fx.hits && fx.hits[0] !== fx.hits[1]) out.push(`攻击${fx.hits[0]}~${fx.hits[1]}次（均等）`);
  if (fx.powerRange) out.push(`威力${fx.powerRange[0]}~${fx.powerRange[1]}（均等）`);
  if (fx.chargeTurnsMax !== undefined) out.push(`蓄力${fx.chargeTurns ?? 1}~${fx.chargeTurnsMax}回合（均等）`);
  for (const s of fx.statuses) if (s.chance < 100 || s.condChance || s.perMark || s.doubleIf || s.byLowHp || s.bySpeed || s.pickOf || s.growBy) out.push(statusText(s, d, perHit && !(s.cond && "hitsIn" in s.cond)));
  for (const x of fx.stages) {
    if (x.chance >= 100 && !x.condChance && !x.tiers && !x.or && !x.pick && x.deltaMax === undefined && !x.orTimed && !x.orClear && !x.chanceByMark && !x.spread) continue;
    const who = x.self ? "自己" : "对方";
    const each = perHit && !(x.cond && "hitsIn" in x.cond);
    let t = `${each ? "每次命中" : ""}${x.cond ? condText(x.cond) : ""}${who}${statsText(x.stats)}`;
    if (x.pick) t += `中任意${x.pick[0] === x.pick[1] ? x.pick[0] : `${x.pick[0]}~${x.pick[1]}`}项（随机）`;
    if (x.tiers) t += ` ${x.tiers.map((y) => `${lvl(y.delta)} ${c(y.chance)}`).join("、")}`;
    else t += `${lvl(x.delta, x.deltaMax)}${x.deltaMax !== undefined ? "（均等）" : ""}${x.chance < 100 ? ` ${c(x.chance)}` : ""}`;
    if (x.spread) t = t.replace(lvl(x.delta, x.deltaMax), `共${x.spread}级（每级随机）`);
    if (x.or) t += `（其中一半为${x.or.self ? "自己" : "对方"}${statsText(x.or.stats)}${lvl(x.or.delta)}）`;
    if (x.orTimed) t += "（其中一半为锁定对方属性等级）";
    if (x.orClear) t += "（其中一半为清除对方提升的能力等级）";
    if (x.chanceByMark) t += `（每层${x.chanceByMark.name}${x.chanceByMark.per}%*）`;
    if (x.condChance) t += `（${condText(x.condChance.cond)}${c(x.condChance.chance)}）`;
    out.push(t);
  }
  if (fx.ohko) out.push(`${perHit ? "每次命中" : ""}秒杀 ${c(fx.ohko)}${fx.ohkoGrow ? `，每使用1次+${fx.ohkoGrow}%` : ""}${fx.ohkoDoubleIf ? `，${condText(fx.ohkoDoubleIf)}翻倍` : ""}`);
  if (fx.ohkoIf) out.push(`${condText(fx.ohkoIf.cond)}秒杀 ${fx.ohkoIf.byBase ? `${STAT[fx.ohkoIf.byBase]}基础数值/10%（至多60%）*` : c(fx.ohkoIf.chance)}${fx.ohkoGrow && !fx.ohko ? `，每使用1次+${fx.ohkoGrow}%*，秒杀后重置` : ""}`);
  if (fx.ohkoPerCharge) out.push(`秒杀 每蓄力1回合${fx.ohkoPerCharge}%*`);
  for (const p of fx.powerIf ?? []) if (p.chance !== undefined) out.push(`${condText(p.cond)}附加${p.add ?? 0}点伤害 ${c(p.chance)}`);
  if (fx.hitsIf?.chance !== undefined) out.push(`${condText(fx.hitsIf.cond)}多攻击${fx.hitsIf.add ?? 0}次 ${c(fx.hitsIf.chance)}`);
  for (const tr of fx.trigger ?? []) if (tr.chance < 100) out.push(`${condText(tr.cond)}触发技能效果 ${c(tr.chance)}`);
  if (fx.clearOr) out.push(`清除对方${statsText(fx.clearOr.stats)}提升的等级 ${c(fx.clearOr.chance)}，否则自己获得${fx.clearOr.n}层${fx.clearOr.name}`);
  if (fx.ppBoth) out.push(`扣除全场PP${fx.ppBoth.a}~${fx.ppBoth.b}点（均等）${fx.ppBoth.again ? `，${fx.ppBoth.again[0]}~${fx.ppBoth.again[1]}点时再提升` : ""}`);
  for (const x of fx.boost ?? []) out.push(`${x.cond ? condText(x.cond) : ""}伤害×${x.mult} ${c(x.chance)}`);
  for (const x of fx.extraHits ?? []) out.push(`攻击${x.n}次 ${c(x.chance)}`);
  if (fx.critChance) out.push(`暴击 ${c(fx.critChance)}`);
  if (fx.highCrit) out.push("容易暴击（暴击等级+1）");
  if (fx.protectChance !== undefined) out.push(`无视攻击 ${c(fx.protectChance)}${fx.protectChanceIf ? `（${condText(fx.protectChanceIf.cond)}+${fx.protectChanceIf.add}%）` : ""}`);
  if (fx.reviveChance !== undefined) out.push(`本回合被击败时复活 ${c(fx.reviveChance)}`);
  if (fx.foeRestNext !== undefined) out.push(`对方下回合停止行动 ${c(fx.foeRestNext)}`);
  if (fx.selfBad) out.push(`自己附加1种不良状态${fx.selfBad.heal ? `并回复${fx.selfBad.heal}体力` : ""} ${c(fx.selfBad.chance)}`);
  if (fx.gambleHp) out.push(`扣除对方${fx.gambleHp.n}体力 ${c(fx.gambleHp.chance)}，否则回复对方${fx.gambleHp.n}体力`);
  if (fx.fade) out.push("一场战斗使用次数越多成功率越低（每次减半）");
  if (fx.fixed !== undefined && fx.fixedChance !== undefined) out.push(`附加${fx.fixed}${fx.fixedMax ? `~${fx.fixedMax}` : ""}点伤害 ${c(fx.fixedChance)}`);
  if (fx.dmgChance !== undefined) out.push(`造成伤害 ${c(fx.dmgChance)}`);
  if (fx.healChance !== undefined && (fx.healFlat || fx.healAfter)) out.push(`回复 ${c(fx.healChance)}${fx.healChanceIf ? `（${condText(fx.healChanceIf.cond)}${c(fx.healChanceIf.chance)}）` : ""}`);
  if (fx.healAfter && fx.healAfter.chance < 100) out.push(`回复最大体力值${pct(fx.healAfter.f, 0)} ${c(fx.healAfter.chance)}`);
  if (fx.healLostIf && fx.healLostIf.chance < 100) out.push(`回复已损失体力值${pct(fx.healLostIf.f, 0)} ${c(fx.healLostIf.chance)}`);
  if (fx.recharge && fx.rechargeChance !== undefined) out.push(`下回合停止行动 ${c(fx.rechargeChance)}`);
  if (fx.summon) out.push(`召唤${fx.summon.name}圣域 ${c(fx.summon.chance)}`);
  if (fx.invert && fx.invertChance !== undefined) out.push(`${condText(fx.invertCond)}倒置能力等级 ${c(fx.invertChance)}`);
  if (fx.resetFoe && fx.resetFoeChance !== undefined) out.push(`重置对方能力等级 ${c(fx.resetFoeChance)}`);
  if (fx.swapStages && fx.swapChance !== undefined) out.push(`交换双方能力等级 ${c(fx.swapChance)}`);
  if (fx.forceSwitch && fx.forceSwitchChance !== undefined) out.push(`逼退对方 ${c(fx.forceSwitchChance)}`);
  if (fx.clearFoeUps && fx.clearFoeUps.chance < 100) out.push(`${condText(fx.clearFoeUps.cond)}清除对方提升的能力等级 ${c(fx.clearFoeUps.chance)}${fx.clearFoeUps.sureIf ? `（${condText(fx.clearFoeUps.sureIf)}100%）` : ""}`);
  if (fx.copyFoeUps && fx.copyFoeUps.chance < 100) out.push(`复制对方提升的能力等级 ${c(fx.copyFoeUps.chance)}`);
  if (fx.restoreOwn && fx.restoreOwn.chance < 100) out.push(`恢复被削弱的能力等级 ${c(fx.restoreOwn.chance)}`);
  if (fx.passDowns && fx.passDownsChance !== undefined) out.push(`转移减益能力等级 ${c(fx.passDownsChance)}`);
  if (fx.passAll && fx.passAll.chance < 100) out.push(`转移异常状态 ${c(fx.passAll.chance)}`);
  if (fx.swapHpRatio !== undefined) out.push(`调换双方体力比例 ${c(fx.swapHpRatio)}`);
  if (fx.painSplit && fx.painSplitChance !== undefined) out.push(`平分体力 ${c(fx.painSplitChance)}`);
  if (fx.stageDouble !== undefined) out.push(`${condText(fx.stageDoubleIf)}能力等级变化翻倍 ${c(fx.stageDouble)}`);
  if (fx.copyDouble !== undefined) out.push(`复制的能力等级翻倍 ${c(fx.copyDouble)}`);
  if (fx.healRange) out.push(`回复${fx.healRange[0]}~${fx.healRange[1]}体力（均等）`);
  if (fx.healPerHit) out.push(`每次命中回复${fx.healPerHit[0]}~${fx.healPerHit[1]}体力（均等）`);
  if (fx.drainRange) out.push(`伤害的${pct(fx.drainRange[0], 0)}~${pct(fx.drainRange[1], 0)}回复自己（均等）`);
  if (fx.selfCostDmg) out.push(`扣除自己${fx.selfCostDmg[0]}~${fx.selfCostDmg[1]}体力并附加同样的伤害（均等）`);
  if (fx.statusOrSteal) out.push("对方无异常状态时附加1种不良状态（随机）");
  if (fx.doubleOwnUps !== undefined) out.push(`自己增益翻倍 ${c(fx.doubleOwnUps)}`);
  if (fx.doubleFoeDowns !== undefined) out.push(`对方减益翻倍 ${c(fx.doubleFoeDowns)}`);
  if (fx.ignoreUps !== undefined) out.push(`无视对方提升的防御等级 ${c(fx.ignoreUps)}`);
  if (fx.ignoreDefPart) out.push(`无视对方防御${pct(fx.ignoreDefPart.f, 0)} ${c(fx.ignoreDefPart.chance)}`);
  if (fx.eitherStops !== undefined) out.push(`自己或对方（各半）下回合停止行动 ${c(fx.eitherStops)}`);
  if (fx.fate !== undefined) out.push(`效果作用于自己 ${c(fx.fate)}，否则对方`);
  if (fx.ppFoe && fx.ppFoe.chance < 100) out.push(`${condText(fx.ppFoe.cond)}扣除对方PP ${c(fx.ppFoe.chance)}`);
  if (fx.ppRange && (fx.ppRange.chance < 100 || fx.ppRange.a !== fx.ppRange.b)) {
    const pp = fx.ppRange.a >= 999 ? "清空对方所有PP" : `${fx.ppRange.steal ? "吸取" : "扣除"}PP${fx.ppRange.a}${fx.ppRange.b !== fx.ppRange.a ? `~${fx.ppRange.b}（均等）` : ""}点`;
    out.push(`${condText(fx.ppRange.cond)}${pp}${fx.ppRange.chance < 100 ? ` ${c(fx.ppRange.chance)}` : ""}`);
  }
  if (fx.ppSelf && fx.ppSelfChance !== undefined) out.push(`自己PP回满 ${c(fx.ppSelfChance)}`);
  if (fx.badStatuses && fx.badStatuses.chance < 100) out.push(`${fx.badStatuses.n}种不良状态（随机） ${c(fx.badStatuses.chance)}`);
  else if (fx.badStatuses) out.push(`${fx.badStatuses.n}种不良状态（随机）`);
  if (fx.curse && (fx.curse.chance < 100 || fx.curse.perMark)) out.push(`对方诅咒 ${c(fx.curse.chance)}${fx.curse.perMark ? `（每层${fx.curse.perMark.name}+${fx.curse.perMark.add}%）` : ""}`);
  if (fx.stealStages?.chance !== undefined && fx.stealStages.chance < 100) out.push(`${perHit ? "每次命中" : ""}${condText(fx.stealStages.cond)}吸取对方${statsText(fx.stealStages.stats)}${lvl(fx.stealStages.delta, fx.stealStages.deltaMax)} ${c(fx.stealStages.chance)}`);
  if (fx.valueCut && (fx.valueCut.chance < 100 || fx.valueCut.selfChance !== undefined)) {
    out.push(fx.valueCut.selfChance !== undefined ? `数值减半：作用于自己 ${c(fx.valueCut.selfChance)}，否则对方` : `每次攻击削弱对方${fx.valueCut.sets.map(statsText).join("或")}数值${pct(fx.valueCut.f, 0)} ${c(fx.valueCut.chance)}`);
  }
  if (fx.shield?.chance !== undefined) out.push(`本回合承受${pct(fx.shield.take, 0)}、反弹${pct(fx.shield.reflect, 0)} ${c(fx.shield.chance)}`);
  if (fx.stealHp?.chance !== undefined) out.push(`${condText(fx.stealHp.cond)}吸取${fx.stealHp.n || pct(fx.stealHp.f ?? 0, 0)}体力 ${c(fx.stealHp.chance)}`);
  if (fx.extraMaxFrac?.chance !== undefined) out.push(`额外扣除对方最大体力值${pct(fx.extraMaxFrac.f, 0)} ${c(fx.extraMaxFrac.chance)}`);
  for (const x of fx.stacks ?? []) if (x.chance !== undefined) out.push(`${x.who === "self" ? "自己" : "对方"}获得${x.n}层${x.name} ${c(x.chance)}`);
  for (const x of fx.stacks ?? []) if (x.nMax !== undefined) out.push(`${x.who === "self" ? "自己" : "对方"}获得${x.n}~${x.nMax}层${x.name}（均等）`);
  if (fx.selfCost?.chance !== undefined) out.push(`扣除自己${fx.selfCost.n ?? ""}体力 ${c(fx.selfCost.chance)}`);
  for (const pl of fx.perLayer ?? []) if (pl.ohko) out.push(`每层${pl.name}秒杀+${pl.ohko}%*`);
  for (const x of fx.timed) {
    if (x.placeChance !== undefined) out.push(`${x.who === "foe" ? "对方" : "自己"}${x.turns}回合的持续效果（${KIND[x.kind] ?? x.kind}） ${c(x.placeChance)}`);
    if (x.alt) out.push(`${x.who === "foe" ? "对方" : "自己"}${KIND[x.kind] ?? x.kind}或${x.alt.who === "foe" ? "对方" : "自己"}${KIND[x.alt.kind] ?? x.alt.kind}（各半）`);
    if (x.kind === "state" && x.pool) out.push(`进入${x.pool.join("、")}之一的状态（均等）`);
    const t = timedText(x, c);
    if (t) out.push(t);
    // 效果结束时… / X解除时… / 下回合…: the random levels of what then comes.
    const when = x.kind === "later" ? "效果结束时" : x.kind === "statusEnd" ? `${x.status}解除时` : x.kind === "nextHit" ? "下回合命中时" : x.kind === "atAct" ? "下回合出手时" : "";
    if (when && x.then) for (const y of x.then.stages) if (y.deltaMax !== undefined) out.push(`${when}${y.self ? "自己" : "对方"}${statsText(y.stats)}${lvl(y.delta, y.deltaMax)}（均等）`);
  }
  for (const x of fx.timed) if (x.kind === "screen" && x.flip) out.push("每回合随机抵御普通攻击或特殊攻击（各半）");
  for (const x of fx.timed) if (x.kind === "regen" && x.byLowHp) out.push(`${x.turns}回合内每回合末回复最大体力值${pct(x.f ?? 0, 0)}（失去体力的一半为概率*）`);
  if (fx.delayed?.chance !== undefined && fx.delayed.chance < 100) out.push(`${fx.delayed.turns ? `${fx.delayed.turns}回合后` : "本回合末"}${fx.delayed.who === "foe" ? "对方" : "自己"}${fx.delayed.kind === "badStatus" ? "附加不良状态" : fx.delayed.kind === "hpTo1" ? "体力变为1" : "效果"} ${c(fx.delayed.chance)}`);
  for (const sc of fx.scale ?? []) if (sc.on === "chance") out.push("概率随条件增减（越…越…）*");
  if (fx.grow) out.push("每使用1次概率提升");
  return out;
}

function skillSection(): string {
  const ids = new Set<string>();
  const aoyi = new Set<string>();
  for (const sp of Object.values(pm.species) as { learn: number[][]; ao?: number }[]) {
    for (const [, sid] of sp.learn) ids.add(String(sid));
    if (sp.ao) aoyi.add(String(sp.ao));
  }
  const learnt = ids.size;
  for (const a of aoyi) ids.add(a);
  const rows: string[][] = [];
  let unread = 0;
  for (const id of [...ids].sort((a, b) => Number(a) - Number(b))) {
    const s = pm.skills[id];
    if (!s) continue;
    const left = !!readSkill(s.d).unread;
    if (left) unread++;
    const cs = skillChances(s.d);
    if (cs.length) rows.push([id, s.n, cs.join("；") + (left ? "（未读完）" : "")]);
  }
  return [
    `Of the ${ids.size} skills of the 亚比 to 2395 (the ${learnt} of their learnsets and ${ids.size - learnt} 超奥义), ${rows.length}`,
    `roll something; the others do what they do every time. ${unread} keep words the engine has no rule for`,
    "(marked 未读完); a chance in those words does not happen.",
    "",
    "- A number with `*` is not in the skill's words: the reader's (RECONSTRUCTED). The words' 一定概率 is",
    "  30% (the era's), and 一定概率召唤X圣域 50%; 高概率 is 70%.",
    "- 每次命中 / each hit: a 连击 rolls it for each hit. 攻击a~b次 and 威力a~b are even over the range.",
    "- A chance only counts when its skill hits (命中: see the battle rules), and against a 守护者 a",
    "  秒杀 chance is halved.",
    "",
    table(["ID", "技能", "概率"], rows),
  ].join("\n");
}

// ---------------------------------------------------------------- the rest

function battleSection(): string {
  const acc = (s: number) => (s >= 0 ? (3 + s) / 3 : 3 / (3 - s));
  const crit = [1 / 16, 1 / 8, 1 / 4, 1 / 3, 1 / 2];
  return [
    "### 命中 (accuracy)",
    "",
    "A skill hits when a roll is under its 命中 (the skill table's) times the multiplier of the user's",
    "命中等级 less the other's 闪避等级: (3+n)/3 for n ≥ 0, 3/(3−n) below. 必定命中 skills, and those of",
    "命中 101 or more, never miss.",
    "",
    table(["命中−闪避", ...[-6, -4, -2, -1, 0, 1, 2, 4, 6].map(String)], [["×", ...[-6, -4, -2, -1, 0, 1, 2, 4, 6].map((n) => pct(acc(n), 1))]]),
    "",
    "### 暴击 (critical hits)",
    "",
    "Each hit: by the user's 暴击等级 (容易暴击 counts one more), at most the 4th; or a skill's own 暴击",
    "chance, or a lasting 暴击率, whichever is highest. A 暴击 does ×1.5 damage (more with 暴击时额外造成N%).",
    "",
    table(["暴击等级", "0", "1", "2", "3", "4+"], [["概率", ...crit.map((x) => pct(x, 2))]]),
    "",
    "### 伤害 (damage)",
    "",
    "The formula's damage is multiplied by a roll even between 85% and 100%.",
    "",
    "### 先后手 (who moves first)",
    "",
    "先发 (+1) and 后发 (−1) first, then 速度; equal 速度: 50% each.",
    "",
    "### 异常状态 (statuses)",
    "",
    table(
      ["状态", "Rolls"],
      [
        ["麻痹", "25% each turn of not acting; 速度 halved"],
        ["冰冻", "20% each turn of thawing (a skill's own N回合: that many)"],
        ["睡眠", "2–4 turns (even), or the skill's own"],
        ["混乱", "2–3 of its actions (even), or the skill's own; each attacking skill hits the user itself 33% (a 40-power blow of its own 攻击)"],
        ["束缚", "4–5 turns (even), or the skill's own; 1/16 of the most 体力 a round"],
        ["害怕", "1 turn, or the skill's own"],
        ["烧伤 / 中毒", "1/8 of the most 体力 a round (no roll)"],
        ["衰弱", "1/16 of the most 体力 the first round, one sixteenth more each round (no roll)"],
        ["寄生", "1/8 of the most 体力 a round to the other (no roll)"],
        ["诅咒", "1/4 of the most 体力 a round for 3 rounds (no roll)"],
      ],
    ),
    "",
    "A skill's 1~2回合 and such are even over the range.",
    "",
    "### 电脑的亚比 (the computer's 亚比)",
    "",
    "A wild 亚比, a boss, a 副本's or a tower's foe: its 究极变身 / 坐骑召唤 whenever it may, its 超奥义 the",
    "first turn it may; else one of its skills with PP left, each as likely. A skill gathering power or",
    "kept up goes on. 自动战斗仪 (the player's 亚比): the skills hitting hardest (power × 属性 × the same-属性",
    "bonus × 命中), one of those at 90% of the best or more, each as likely. In 组队挑战 each foe goes for one",
    "of the players' 亚比 at random, and the acts of equal priority and 速度 come in a random order. In",
    "亚比对战, 威吓's side sends one of its other 亚比 at random.",
    "",
    "### 捕捉 (catching)",
    "",
    "A ball works only once the wild 亚比's 体力 is down to its limit: a fifth for most, more for the easy",
    `ones (1 − 捕获度/8, at least ${pct(CATCH_HP, 0)}); any 体力 for 朵朵兔 (捕获度 0). Then the chance is (the ball's`,
    "own + 10% if it is 睡眠 or 冰冻, + 5% for another status) × the player's 捕捉等级 factor (1 − 5% for",
    "each level the 亚比's 捕获度 is above it, at least 20%), at most 100%.",
    "",
    table(["球", "概率"], Object.entries(BALLS).map(([id, p]) => [`${itemName("2", Number(id))} (${id})`, p >= 1 ? "100% (any 体力)" : pct(p, 0)])),
    "",
    "逃跑 always works against a wild 亚比.",
    "",
    "### 时空隧道",
    "",
    "A floor's foes: 2–4 (even) on the ordinary floors, each one of the tunnel's 亚比 as likely; one on a",
    "BOSS厅 floor (every tenth).",
  ].join("\n");
}

function petSection(): string {
  return [
    `- 个体值 (IV): each of the six even from 0 to 31. 性格: one of the ${NATURE_NAMES.length}, each as likely.`,
    "- 性格药 / 性格果实: one of the 性格 of its set (all for the plain one) other than the one it has, each as likely.",
    `- 亚比融合 (亚比研究所): one in ${VARIATION} (${pct(1 / VARIATION, 0)}) the formula's second 亚比 (变异), when it has one.`,
    `- 天才提升: one of the 个体值 under 31 at random, raised by ${GENIUS_COMMON[0]}~${GENIUS_COMMON[1]} (the common one) or ${GENIUS_MONEY[0]}~${GENIUS_MONEY[1]} (the paid one), even.`,
    "- A wild 亚比's level: even between its room's least and most.",
  ].join("\n");
}

function wildSection(): string {
  const rows: (string | number)[][] = [];
  const hours = (h?: number[]) => (h ? `${h[0]}:00~${h[1]}:00` : "全天");
  for (const [scene, list] of Object.entries(wild)) {
    for (const w of list) {
      if (w.common !== 0) continue;
      // 章鱼海湾's RareFishStrategy: 蓝小布 may only take the last of the four places.
      const visit = scene === "starsea1" ? pct(w.rate / 100, 1) : pct(1 - (1 - w.rate / 100) ** 4, 1);
      rows.push([roomName(scene), petName(w.raceId), `Lv${w.min}${w.max !== w.min ? `~${w.max}` : ""}`, hours(w.hours), `${w.rate}%`, visit]);
    }
  }
  return [
    "A room shows up to 4 wild 亚比 (as many as it has places), each a common one of the room (the first",
    "ones in order, then at random). For each of them the room's rare 亚比 roll their rate in turn; the",
    "first that comes takes its place, and comes only once a visit. A rare one alone in its room is there",
    "1 − (1 − rate)⁴ of the visits with four places (the last column). One of rate 0% is never met at",
    "random: a task or a scene's own fight brings it. A rare with hours (China time) is only met in them:",
    "the room does not list it at other times.",
    "",
    "章鱼海湾's 蓝小布 may only take the last of its four places, the others being 绵绵鱼, 星云鱼 and 绵绵鱼",
    "(the later RareFishStrategy): its rate a visit. 巨人山顶's 托比 also comes out after a battle won there",
    "in its hours, at (rate + 1) in 100 (the later FightEndStrategy rolls 0~99 and lets those up to the",
    "rate through): 6%. 水上都市's 水冻宝宝, 流沙区域's 沙克 and 原始林地's 木羊羊 are not placed: when a place's",
    "roll picks them, and at every quarter of an hour, their room brings them out itself (ScarePetEvent), as",
    "水帘洞's 小鱼儿 from 19:00.",
    "",
    table(["房间", "稀有亚比", "等级", "时间", "每个位置", "一次进入"], rows),
  ].join("\n");
}

function dropSection(): string {
  const cards = Object.entries(PET_CARDS).map(([id, c]) => ({ id: Number(id), ...c, w: c.color === 2 ? 1 : 3 }));
  const total = cards.reduce((a, x) => a + x.w, 0);
  const guardians = Object.entries(GUARDIAN_SUITS).map(([race, suit]) => [petName(Number(race)), SUITS[suit][0], Object.values(SUITS[suit][1]).join("、")]);
  const fishTotal = FISH_CATCH.reduce((a, x) => a + x[3], 0);
  const fishName = ([type, id, num]: [number, number, number, number]) => (type === 0 ? "nothing" : type === 100 ? `${num} 晶币` : type === 101 ? `${num} 经验` : `${itemName(String(type), id)} ×${num}`);
  const bonusName = (b: { type: number; num: number }) => (b.type === 100 ? `${b.num} 晶币` : `${b.num} 经验`);
  const animals = ANIMALS.map((a) => [a[1], a[2], a[8].split("_").map((r) => petName(Number(r))).join("、"), a[9].split("_").map((r) => `${r}%`).join("、")]);
  const CN = ["", "一", "二", "三", "四", "五"];
  const fodder = Object.entries(FODDER).filter(([, f]) => f[3] > 0).map(([id, f]) => [`${f[2] ? `${CN[f[2]]}星变异饲料` : "普通变异饲料"} (${id})`, f[3] >= 100 ? "100% (sure)" : `+${f[3]}%`, f[2] ? `${f[2]}星及以下的动物` : "未加过变异饲料的动物"]);
  return [
    "### 守护者服装 and 武神服装",
    "",
    `Each win against a 守护者 below (its last form), and against a general of 武神大陆 (${WUSHEN_RACES.map(petName).join("、")}:`,
    `${SUITS[WUSHEN_SUIT][0]}), gives one part of its suit the player has not got yet ${pct(COSTUME_CHANCE, 0)} of the time`,
    "(RECONSTRUCTED), each part as likely; nothing once all are had. Other 装扮 (the 商城's, tasks', 礼包's, and",
    "亚比装扮) come for sure where they come: no chance.",
    "",
    table(["守护者", "套装", "部件"], guardians),
    "",
    "### 战术卡",
    "",
    `A 亚比 BOSS (守护者) beaten gives a 战术卡 ${CARD_DROP}% of the time (RECONSTRUCTED): a 勇者卡 a third as`,
    "often as each of the others. A card's chance a win:",
    "",
    table(["战术卡", "等级", "概率"], cards.map((x) => [`${x.name} (${x.id})`, ["斗士", "武者", "勇者"][x.color], pct((CARD_DROP / 100) * (x.w / total), 3)])),
    "",
    "### 道馆 (踢馆)",
    "",
    `- 道馆石: a won 踢馆 gives its stone at most once a day: for sure the first time it was ended by the gym's`,
    `  own 亚比, else ${pct(STONE_CHANCE, 0)} (RECONSTRUCTED).`,
    "- 命运道馆's 玩偶迷阵: 幻冥's 战斗祝福 are six percentages, each up or down (half and half) by 5–30 (even).",
    "",
    "### Activities",
    "",
    `- 钓星星的波波嘟 (${FISH_PER_DAY} casts a day that can catch something; RECONSTRUCTED weights):`,
    "",
    table(["Catch", "概率"], FISH_CATCH.map((f) => [fishName(f), pct(f[3] / fishTotal, 1)])),
    "",
    `- 阿莫扭蛋机: 50% a 阿莫 the player has not got yet (each as likely), else one of ${AMO_BONUS.map(bonusName).join("、")} (each as likely).`,
    "- 中秋 石锤: one stone in three a word not found yet (each as likely), else any of the 8 words.",
    `- 我爱冰凌花: a 冰凌花 opened brings one of ${FLOWER_BONUS.map(bonusName).join("、")} (each as likely; RECONSTRUCTED).`,
    `- 小独角兽 at its minute: Lv${UNICORN_LEVEL[0]}–${UNICORN_LEVEL[1]}, each as likely (RECONSTRUCTED).`,
    `- 七星 星魂包: ${SOUL_PACKS.map((n, i) => `${n} 星魂 ${pct(SOUL_PACK_ODDS[i], 0)}`).join("、")}.`,
    "- 施瓦辛格's helpers: one or two (50% each) of them, at random.",
    "- 骑士王座's 占卜: one of the four 骑士, each as likely.",
    "- 欢乐弹珠机: one prize of the points' tier, each as likely (RECONSTRUCTED table).",
    "- A friend's 果树 guarded by a 守护亚比: the 亚比 catches the picker one time in three.",
    "",
    "### 动物园",
    "",
    `- 动物捕捉: the first catch of a game is sure, the second ${CATCH_RATES_FIRST[1]}% (up to ${CATCH_SURE_PER_DAY} at those odds a day), then ${CATCH_RATE}% (RECONSTRUCTED).`,
    "- 变异: a grown animal becomes one of its 亚比 by the rates below (the first that comes, in order), each",
    "  raised by its 饲料's boost (at most 100%); else it is the grown animal.",
    "",
    table(["动物", "成年", "变异亚比", "概率"], animals),
    "",
    table(["饲料", "变异概率", "可喂"], fodder),
  ].join("\n");
}

function fieldSection(): string {
  // The fields' own words, from shengyu.ts (the comment above each).
  const lines = shengyuSource.split("\n");
  const fields: string[][] = [];
  const start = lines.findIndex((l) => l.startsWith("export const FIELDS"));
  for (let i = start + 1; i < lines.length && !lines[i].startsWith("};"); i++) {
    const m = lines[i].match(/^\s*"(\d+)":/);
    if (!m) continue;
    let j = i - 1;
    const said: string[] = [];
    while (j > start && /^\s*\/\//.test(lines[j])) said.unshift(lines[j--].replace(/^\s*\/\/\s?/, ""));
    const name = pm.weather?.[m[1]]?.n ?? m[1];
    fields.push([name, said.join(" ").replace(/\s*\([^)]*\d{3}[^)]*\)/g, "").replace(new RegExp(`^${name}[:：]\\s*`), "")]);
  }
  const plain = (n: number) => `${Math.round(n * 100) / 100}%`;
  const skills = Object.entries(SY_SKILLS).map(([id, r]) => [
    pm.weather?.[id]?.n ?? id,
    pm.weather?.[r.field]?.n ?? r.field,
    `${r.chance}%`,
    `${r.turns}`,
    r.state,
    (r.timed ?? []).map((x) => timedText(x, plain)).filter(Boolean).join("；") || "—",
  ]);
  return [
    "A 圣域 acts at each round's end by its own words; a 圣域技能 (learnt at Lv60) tries at the start of",
    "each round in its field, by its chance, and not again while its state lasts.",
    "",
    table(["圣域", "What it does (its words)"], fields),
    "",
    table(["圣域技能", "圣域", "概率", "回合", "状态", "状态中的概率"], skills),
    "",
    "A 契约 mount's 契约技能 (满月血脉, 新月血脉) rolls the chances its words give each round (清空对方增益属性,",
    "保护自身属性).",
  ].join("\n");
}

export function chancesPage(): string {
  return [
    "# 概率 (chances)",
    "",
    "<!-- Written by tools/gen_chances.ts from the code and the tables: do not edit by hand. -->",
    "",
    "Every chance the revival's server rolls, and what it rolls for. RECONSTRUCTED marks a number the",
    "2013 server's (lost) rules did not leave, chosen after the panels, the walk-throughs and the later",
    "game (IMPLEMENTATION.md). Chances of the client's own (a mini-game's, a scene's) are the game's",
    "files' and are not listed.",
    "",
    "## 战斗 (battle)",
    "",
    battleSection(),
    "",
    "## 亚比",
    "",
    petSection(),
    "",
    "## 野生亚比 (wild 亚比)",
    "",
    wildSection(),
    "",
    "## 掉落与奖励 (drops and prizes)",
    "",
    dropSection(),
    "",
    "## 圣域",
    "",
    fieldSection(),
    "",
    "## 技能 (skills)",
    "",
    skillSection(),
    "",
  ].join("\n");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const page = chancesPage();
  const out = new URL("docs/CHANCES.md", root);
  if (process.argv.includes("--check")) {
    const now = readFileSync(out, "utf8");
    if (now !== page) {
      console.error("docs/CHANCES.md is out of date: node tools/gen_chances.ts");
      process.exit(1);
    }
  } else writeFileSync(out, page);
}
