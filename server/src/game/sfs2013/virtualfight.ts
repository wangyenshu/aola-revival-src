// 模拟对战 (挑战平台's 模拟空间, 2011–2013) for the 2013 server: virtualfight/virtualfight (LayerSelectPanel, ChoosePetPanel,
// OrderPetPanel, VirtualFightConfig; May 2013), virtualfight/virtualfightswitchpet (SwitchPetPanel, 2011), virtualfight/rankpanel
// (RankPanel, 2012) and the room scene/fightlab (2011, the temp scene 模拟对战空间: 裁判 (NPC 439), the 40 选手 of TalkHelper,
// 换亚比, 调整顺序, 离开). The player fights with three 亚比 of the 模拟对战's own (not their own), one 选手 a floor, and goes up
// while he wins. LabExtension (VirtualFightClient):
//   102-1 {} -> {max}                                   the highest floor reached (the start floors 1, 4, 9, 16, 26 open to it)
//   102-2 {floor} -> {pmList: [{raceId, id, ch, ba, skill}]}   the 亚比 to choose from (raceId 100000 + the species: the config's)
//   102-3 {choice: "id#id#id"} -> {}                    the three, in their order (also after 调整顺序 and 换亚比)
//   102-4 {} -> {}                                      startPk (the client no longer sends it)
//   102-5 {} -> {prize, exp, seriesWin, maxSeriesWin}   the end: 胜利奖章 (item 221), 积累经验, 本次战斗连胜, 你的最高连胜
//   102-6 {} -> {myPmList, enemyPmList}                 换亚比: one's three and the last 选手's
//   102-7 {} -> {suc}                                   the next floor ("你已经到达最高层了" when not)
//   102-8 {} -> {rank: [{un, nn, maxSeriesWin, costTime}]}  the 排行榜 ("排行榜每天更新一次哦~": as it stood at the day's start)
// The battle: IPetFight.startFight(PetFightTypes.VIRTUAL_FIGHT, 1024), 54_22 {type: 1024}: the three lent (Battle.lent) against
// the 选手's three, one after another.
//
// The 2013 server is lost. Kept from the client: the 68 亚比 (VirtualFightConfig.petData) and the skills of the first 50
// (its skillData lists them four by four in their order). RECONSTRUCTED: the last 18's skills (the last four of their line);
// the 亚比's level, 天赋 and 性格 (the one raising the stronger of 攻击 and 特攻); the 选手's three (drawn from the 68) and
// their strength by the floor; 积累经验 and 胜利奖章 by the floors won; every 亚比 open to choose; each battle begun whole.

import { addActFight, type Msg } from "./battle.ts";
import { GENIUS_IV, makePet, speciesOf, statsOf, type PetOwner, type PetRecord, type PetTables } from "./pets.ts";
import type { World, XtContext } from "./server.ts";
import { tallyTold } from "./tally.ts";

const EXT = "LabExtension";
const ITEM = "2";
/** PetFightTypes.VIRTUAL_FIGHT. */
export const VIRTUAL_FIGHT = 1024;

/**
 * The 模拟对战's 亚比 (VirtualFightConfig.petData, in its order; raceId 100000 + the species) and their four skills
 * (its skillData, four by four, for the first 50).
 */
export const VF_PETS: [number, number[]][] = [
  [394, [2232, 2204, 1128, 1109]], // 犀牛战豪
  [571, [3236, 3214, 3205, 3202]], // 蓝翎绒绒
  [233, [5201, 6203, 1142, 17021]], // 坚盾甲
  [1020, [6225, 6220, 1206, 1224]], // 冲锋神牛
  [150, [8204, 18001, 14204, 8205]], // 冲锋魔方
  [398, [9230, 9229, 1112, 17018]], // 托马斯
  [6, [10007, 10017, 17018, 10010]], // 爆焰吉拉
  [9, [11010, 17018, 11021, 11012]], // 露西亚
  [3, [12008, 12024, 12022, 17018]], // 大师兔 (寄生种子 written 12024 in the config: 12022)
  [201, [13203, 13013, 13214, 13006]], // 轰天雷
  [512, [14220, 14203, 14204, 14219]], // 小宇宙
  [619, [15233, 1142, 1112, 1057]], // 雪精灵
  [1012, [2230, 2242, 2225, 2031]], // 暗影冥一
  [364, [3212, 3214, 14026, 14034]], // 海夜叉
  [1004, [5210, 14039, 1212, 14018]], // 达克机枪手
  [460, [6220, 6221, 6203, 17018]], // 亚帝斯克
  [51, [8202, 14026, 1108, 8203]], // 奥特克林
  [503, [9209, 1142, 9215, 9216]], // SR勇士
  [612, [10235, 14039, 10018, 10017]], // 火纹羊驼
  [569, [11235, 11208, 1224, 11229]], // 雨天娃娃
  [1018, [12215, 4014, 12029, 12213]], // 花轮松鼠
  [339, [13229, 13214, 1045, 1057]], // 霹雳闪电狗
  [221, [17202, 17021, 14041, 9014]], // 蚁族魔斗士
  [526, [1220, 15221, 11006, 11014]], // 波塞亚斯
  [621, [2243, 2224, 2228, 1142]], // 冰山修罗
  [442, [3204, 2232, 3230, 2221]], // 巨翅金鹏
  [371, [5201, 5209, 1103, 1128]], // 伊尼
  [90, [1045, 14034, 5013, 1050]], // 沙麒麟
  [472, [8208, 8210, 8205, 14204]], // 魂斗鱼
  [504, [9213, 17018, 9215, 9216]], // 先锋SR
  [601, [10231, 10015, 10233, 1223]], // 拉格纳罗斯
  [557, [11233, 1112, 4014, 17021]], // 横行贝塔
  [551, [12221, 12222, 12022, 12029]], // 迪奥 (寄生种子 written 12024 in the config: 12022)
  [220, [13212, 17018, 14026, 13205]], // 蚁族圣斗士
  [397, [14231, 14230, 14227, 14229]], // 红发战灵
  [433, [15220, 15219, 15202, 15209]], // 伊雾女王
  [192, [2203, 1105, 11203, 1142]], // 修普森曼
  [427, [3225, 3226, 10205, 3227]], // 星光角斗士
  [630, [5214, 5212, 2031, 6011]], // 蓝铁巨鳄
  [418, [6217, 6218, 6216, 6011]], // 山脉之魂
  [27, [14008, 14026, 8010, 8014]], // 依诗
  [545, [9233, 1201, 2031, 9008]], // 金甲龙兽
  [1024, [10237, 10206, 10205, 10018]], // 焚炎鸟
  [355, [11242, 11241, 11238, 11229]], // 梦拉丽莎
  [93, [12018, 2031, 12022, 12029]], // 木面侠 (寄生种子 written 12024 in the config: 12022)
  [1014, [13234, 13212, 2221, 13214]], // 索尼克
  [608, [14244, 14008, 14039, 14250]], // 安德鲁拉
  [87, [15005, 14034, 17018, 15006]], // 冰拳艾司
  [436, [17202, 17209, 14026, 17210]], // 黑暗守卫
  [577, [19022, 19023, 1142, 1015]], // 飞云骑
  [509, [2217, 1201, 2216, 2215]], // 星云大圣 (RECONSTRUCTED: its last four of the line)
  [108, [4006, 3203, 1142, 3204]], // 利刺大黄蜂 (RECONSTRUCTED: its last four of the line)
  [493, [5206, 5205, 5201, 5006]], // 年兽 (RECONSTRUCTED: its last four of the line)
  [408, [1046, 6208, 6207, 1201]], // 青翼绿龙 (RECONSTRUCTED: its last four of the line)
  [1022, [8226, 8009, 8224, 8210]], // 双刃电子鼠 (RECONSTRUCTED: its last four of the line)
  [102, [1050, 9201, 9202, 9007]], // 合金猛将 (RECONSTRUCTED: its last four of the line)
  [293, [10009, 10010, 10007, 1218]], // 焚天大圣 (RECONSTRUCTED: its last four of the line)
  [96, [11202, 1201, 1142, 9007]], // 金刚库巴 (RECONSTRUCTED: its last four of the line)
  [296, [12203, 6204, 17018, 1206]], // 棕叶战熊 (RECONSTRUCTED: its last four of the line)
  [522, [13220, 13219, 13218, 14034]], // 麦斗司令 (RECONSTRUCTED: its last four of the line)
  [114, [14237, 14236, 14235, 14234]], // 时间之神 (RECONSTRUCTED: its last four of the line)
  [463, [1070, 15205, 15005, 17018]], // 变异库斯特 (RECONSTRUCTED: its last four of the line)
  [388, [16219, 16218, 15217, 11222]], // 玄武灵兽 (RECONSTRUCTED: its last four of the line)
  [215, [13227, 16225, 16224, 13207]], // 青龙灵兽 (RECONSTRUCTED: its last four of the line)
  [624, [16006, 16239, 16238, 15209]], // 白虎灵兽 (RECONSTRUCTED: its last four of the line)
  [478, [1209, 15209, 17205, 17204]], // 赤色梦魇 (RECONSTRUCTED: its last four of the line)
  [317, [19008, 19010, 19007, 19009]], // 天使莱特 (RECONSTRUCTED: its last four of the line)
  [604, [17215, 1226, 17214, 17021]], // 念 (RECONSTRUCTED: its last four of the line)
];

export const VF = {
  /** The floors (TalkHelper's 40 选手) and where one may begin (LayerSelectPanel's canSelectLayers). */
  top: 40,
  starts: [1, 4, 9, 16, 26],
  /** RECONSTRUCTED: one's 亚比, Lv100 of the fourth 天赋 (GENIUS_IV). */
  level: 100,
  genius: 3,
  /** RECONSTRUCTED: the 选手's by their rank (新兵 1–3, 训练员 4–8, 训练师 9–15, 亚比能手 16–25, 五战卫 26–30, 五天王 31–35, 梦之队 36–40). */
  ranks: [
    { to: 3, level: 70, genius: 1 },
    { to: 8, level: 75, genius: 2 },
    { to: 15, level: 80, genius: 2 },
    { to: 25, level: 85, genius: 3 },
    { to: 30, level: 90, genius: 3 },
    { to: 35, level: 95, genius: 4 },
    { to: 40, level: 100, genius: 5 },
  ],
  /** RECONSTRUCTED: 积累经验 for each floor won (the floor × this), and one 胜利奖章 a floor won. */
  expPerFloor: 100,
  medal: 221,
  /** The lent 亚比's ids (Battle.lent): this + the 亚比's id. */
  lentBase: 920000,
};

export interface VirtualFightRun {
  floor: number;
  /** One's three (the 亚比's ids, 1 + their place in VF_PETS), the first out first. */
  team: number[];
  /** The floor's 选手's three, drawn when it is fought first. */
  foes?: number[];
  /** The 选手 last beaten (换亚比). */
  last?: number[];
  /** The floor's 选手 beaten: 102-7 may go on. */
  won?: boolean;
  wins: number;
  exp: number;
  /** ms */
  since: number;
}

export interface VirtualFightRec {
  max?: number;
  best?: number;
  bestCost?: number;
  run?: VirtualFightRun;
}

export interface VirtualFightOwner extends PetOwner {
  items?: Record<string, Record<string, number>>;
  robot?: { exp: number };
  helloExp?: number;
  virtualFight?: VirtualFightRec;
}

/** The 排行榜's rows: as they stood before `day` (shown) and since (cur). */
export interface VirtualFightRow {
  id: number;
  un: string;
  nn: string;
  best: number;
  cost: number;
  day: string;
  shown?: { best: number; cost: number };
}

export interface VirtualFightDeps {
  load(ctx: XtContext): Promise<VirtualFightOwner>;
  save(o: PetOwner): Promise<void>;
  tables(): Promise<PetTables>;
  today(): string;
  now(): number;
  rng?: () => number;
  board: {
    get(): Promise<VirtualFightRow[]>;
    update(f: (rows: VirtualFightRow[]) => VirtualFightRow[]): Promise<unknown>;
  };
}

/** RECONSTRUCTED: the 性格 raising the stronger of 攻击 and 特攻 and lowering the other. */
export function vfCharacter(t: PetTables, race: number): string {
  const s = speciesOf(t, race)?.s ?? [0, 0, 0, 0, 0, 0];
  return s[1] >= s[3] ? "固执" : "保守";
}

/** A 模拟对战 亚比 (id: 1 + its place in VF_PETS) at a level and 天赋. */
export function vfPet(t: PetTables, id: number, level: number, genius: number, today: string): PetRecord {
  const [race, skills] = VF_PETS[id - 1];
  const p = makePet(t, race, level, today, VF.lentBase + id, vfCharacter(t, race));
  p.iv = GENIUS_IV[genius].slice();
  p.skills = skills.map((s) => {
    const d = t.pm.skills[String(s)];
    return { id: s, name: d?.n ?? `技能${s}`, pp: d?.pp ?? 20, max: d?.pp ?? 20 };
  });
  p.learned = skills.slice();
  p.hp = statsOf(p, t)[0];
  return p;
}

export const vfRank = (floor: number) => VF.ranks.find((r) => floor <= r.to) ?? VF.ranks[VF.ranks.length - 1];

export function installVirtualFight(world: World, deps: VirtualFightDeps): void {
  const rng = deps.rng ?? Math.random;
  const rec = (o: VirtualFightOwner): VirtualFightRec => (o.virtualFight ??= {});
  const reply = (ctx: XtContext, cmd: string, body: Record<string, unknown>) => ctx.reply(body, cmd);
  const valid = (id: number) => Number.isInteger(id) && id >= 1 && id <= VF_PETS.length;
  /** A pmList row: the client's raceId, the id, 性格, the six stats (体力 first) and the skills. */
  const row = (p: PetRecord, t: PetTables, id: number) => ({
    raceId: 100000 + VF_PETS[id - 1][0],
    id,
    ch: p.character,
    ba: statsOf(p, t).join("#"),
    skill: p.skills.map((s) => s.id).join("#"),
  });
  const mine = (t: PetTables, id: number) => vfPet(t, id, VF.level, VF.genius, deps.today());
  const foe = (t: PetTables, id: number, floor: number) => vfPet(t, id, vfRank(floor).level, vfRank(floor).genius, deps.today());
  const draw = (run: VirtualFightRun): number[] => {
    const pool = VF_PETS.map((_, i) => i + 1).filter((id) => !run.team.includes(id));
    const out: number[] = [];
    while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
    return out;
  };

  world.xt(`${EXT}.102-1`, async (ctx) => {
    const o = await deps.load(ctx);
    reply(ctx, "102-1", { max: rec(o).max ?? 1 });
  });

  world.xt(`${EXT}.102-2`, async (ctx) => {
    const o = await deps.load(ctx);
    const t = await deps.tables();
    const r = rec(o);
    const asked = Number(ctx.params.floor) | 0;
    const floor = VF.starts.includes(asked) && asked <= Math.max(1, r.max ?? 1) ? asked : 1;
    r.run = { floor, team: [], wins: 0, exp: 0, since: deps.now() };
    await deps.save(o);
    reply(ctx, "102-2", { pmList: VF_PETS.map((_, i) => row(mine(t, i + 1), t, i + 1)) });
  });

  world.xt(`${EXT}.102-3`, async (ctx) => {
    const o = await deps.load(ctx);
    const run = rec(o).run;
    const ids = String(ctx.params.choice ?? "").split("#").map((x) => Number(x) | 0);
    // 换亚比 (after a win): one's three and the last 选手's; else any three.
    const allowed = run?.last ? [...run.team, ...run.last] : null;
    if (run && ids.length === 3 && new Set(ids).size === 3 && ids.every(valid) && (!allowed || ids.every((id) => allowed.includes(id)))) {
      if (run.last) run.last = run.last.filter((id) => !ids.includes(id)).concat(run.team.filter((id) => !ids.includes(id)));
      run.team = ids;
      await deps.save(o);
    }
    reply(ctx, "102-3", {});
  });

  world.xt(`${EXT}.102-4`, async (ctx) => reply(ctx, "102-4", {}));

  world.xt(`${EXT}.102-6`, async (ctx) => {
    const o = await deps.load(ctx);
    const t = await deps.tables();
    const run = rec(o).run;
    // The last 选手's as they would be on one's side (one taken fights as one's own; RECONSTRUCTED).
    reply(ctx, "102-6", {
      myPmList: (run?.team ?? []).map((id) => row(mine(t, id), t, id)),
      enemyPmList: (run?.last ?? []).map((id) => row(mine(t, id), t, id)),
    });
  });

  world.xt(`${EXT}.102-7`, async (ctx) => {
    const o = await deps.load(ctx);
    const run = rec(o).run;
    if (!run || !run.won || run.floor >= VF.top) return reply(ctx, "102-7", { suc: false });
    run.floor++;
    run.won = false;
    run.foes = undefined;
    await deps.save(o);
    reply(ctx, "102-7", { suc: true });
  });

  world.xt(`${EXT}.102-5`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const run = r.run;
    const wins = run?.wins ?? 0;
    const exp = run?.exp ?? 0;
    const msgs: Msg[] = [];
    if (run) {
      const cost = Math.max(0, Math.floor((deps.now() - run.since) / 1000));
      if (wins > (r.best ?? 0) || (wins === r.best && wins > 0 && cost < (r.bestCost ?? Infinity))) {
        r.best = wins;
        r.bestCost = cost;
        const today = deps.today();
        void deps.board.update((rows) => {
          let x = rows.find((y) => y.id === o.id);
          if (!x) rows.push((x = { id: o.id, un: o.name, nn: o.name, best: 0, cost: 0, day: today }));
          if (x.day < today) x.shown = { best: x.best, cost: x.cost };
          Object.assign(x, { un: o.name, nn: o.name, best: wins, cost, day: today });
          return rows;
        });
      }
      if (wins > 0) {
        const bag = ((o.items ??= {})[ITEM] ??= {});
        bag[String(VF.medal)] = (bag[String(VF.medal)] ?? 0) + wins;
        msgs.push(["onAmountUpdated", { amount: `${ITEM}_${VF.medal}_0_${wins}` }]);
      }
      if (exp > 0) {
        if (o.robot) o.robot.exp += exp;
        else o.helloExp = (o.helloExp ?? 0) + exp;
      }
      r.run = undefined;
      await deps.save(o);
    }
    for (const [c, b] of msgs) ctx.reply(b, c);
    reply(ctx, "102-5", { prize: wins, exp, seriesWin: wins, maxSeriesWin: r.best ?? 0 });
  });

  world.xt(`${EXT}.102-8`, async (ctx) => {
    const today = deps.today();
    const rows = (await deps.board.get())
      .map((x) => (x.day < today ? { un: x.un, nn: x.nn, best: x.best, cost: x.cost } : x.shown ? { un: x.un, nn: x.nn, ...x.shown } : null))
      .filter((x): x is { un: string; nn: string; best: number; cost: number } => !!x && x.best > 0)
      .sort((a, b) => b.best - a.best || a.cost - b.cost)
      .slice(0, 100);
    reply(ctx, "102-8", { rank: rows.map((x) => ({ un: x.un, nn: x.nn, maxSeriesWin: x.best, costTime: x.cost })) });
  });

  // The floor's battle: one's three lent, whole, against the 选手's three.
  addActFight(world, VIRTUAL_FIGHT, async (_ctx, owner, t) => {
    const o = owner as VirtualFightOwner;
    const r = rec(o);
    const run = r.run;
    if (!run || run.team.length !== 3) return "请先选择3只亚比哦！";
    if (run.won) return "你已经战胜了这位选手！";
    run.foes ??= draw(run);
    const lent = run.team.map((id) => mine(t, id));
    const foes = run.foes.map((id) => foe(t, id, run.floor));
    const floor = run.floor;
    return {
      race: foes[0].race,
      level: foes[0].level,
      lent,
      adjust: (b) => {
        Object.assign(b.wild.pet, { character: foes[0].character, iv: foes[0].iv, skills: foes[0].skills, learned: foes[0].learned });
        b.wild.stats = statsOf(b.wild.pet, t);
        b.wild.pet.hp = b.wild.stats[0];
        b.foes = foes.slice(1);
      },
      onWin: (w) => {
        const x = rec(w as VirtualFightOwner);
        const now = x.run;
        if (!now || now.floor !== floor) return [];
        now.won = true;
        now.wins++;
        now.exp += VF.expPerFloor * floor;
        now.last = now.foes;
        x.max = Math.max(x.max ?? 1, Math.min(VF.top, floor + 1));
        // Counted (莫奈的强者之路's 模拟对战 第1层, 海盗王的试炼's 通过任意3层模拟对战空间, the 亚比协会's 模拟对战第N层训练官).
        return tallyTold(world, w, `vfight:${floor}`);
      },
    };
  });
}
