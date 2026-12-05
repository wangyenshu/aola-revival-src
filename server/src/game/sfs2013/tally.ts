// Counts of what a player has done in the world (o.tally), for the tasks that wait to see one of
// them grow after they are taken: the 亚比协会's 每日训练任务 and 晋升考验 (unions.ts). The counts
// only ever grow; a task keeps the count it was taken at and is done once the count is beyond it.
//
//   catch:<race>         a wild 亚比 of that species caught (battle.ts)
//   exp:<least>          the 经验分配器 (RobotExtension 2-13) gave a 亚比 at least that much at once
//                        (EXP_MARKS: 1, 2000, 5000, 8000)
//   train                a 亚比 put into 亚比训练 (RobotExtension 2-15)
//   surf                 冲浪 on 欢乐岛 begun (HotSpringExtension 100_10)
//   game                 a mini game ended with its points (ScoreManager.increaseScore); game:<name>:<mark>
//                        one of a game of GAME_MARKS ended with that many points or more
//   evfruit              a 学习力果实 eaten (MaterialExtension 14_12)
//   tower:<floor>        a 亚比 of the 时空隧道 beaten on that floor alone; ttower:<floor> in the team
//                        tunnel (battle.ts)
//   towerclear           a floor of the 时空隧道 passed alone, its last 亚比 beaten (battle.ts)
//   cube                 a 亚比 of the 魔方迷宫 beaten (magiccube.ts)
//   btower:<tp>:<layer>  a layer of 勇士之塔 (tp 0) or 英雄之塔 (tp 1) passed, its last 亚比 beaten (battletower.ts)
//   vfight:<floor>       a floor of 模拟对战 won, its 选手 beaten (virtualfight.ts)
//   beat:<race>          a wild 亚比 of that species beaten in its room (battle.ts)
//   beatin:<room>        a wild 亚比 beaten in that room (battle.ts; 究极天天's 场景亚比: jiujitiantian.ts)
//   zoo:<race>           an animal caught in 动物捕捉 (zoo.ts)
//   zooput               a baby animal put into one's 动物园 to be raised (zoo.ts)
//   gather:<item>        a thing gathered at a gather point (MaterialExtension 14_11: game.ts)
//   fb:<id>:<mode>       a 副本 run finished (fb_4), any rating; fbsss:<id>:<mode> with SSS
// The 守护者 and the 星际寻宝 have their own counts (bossWins, by name: battle.ts).

export interface TallyOwner {
  tally?: Record<string, number>;
}

/** The 经验分配器's amounts counted (the 亚比协会's tasks: 分配1次经验, 一次分配2000/5000/8000以上经验). */
export const EXP_MARKS = [1, 2000, 5000, 8000];

/**
 * Mini games whose points are counted from a mark on (game:<name>:<mark>): the 酷玩协会's 悬赏 card 27,
 * 路比跳音符 5000分; 海盗王的试炼's 初级试炼 (hdwdsl.ts), 斑比向前冲 800分 and 海灵灵大作战 500分; the 训练师日常任务's.
 */
// 光翼联盟's 训练师日常任务 (trainer.ts): 玩斑比向前冲达到1000分, 飞天独角兽获得800分, 玩路比跳音符到达2000分.
export const GAME_MARKS: Record<string, number[]> = {
  gameLubiJump: [5000, 2000],
  gameNinjaRush: [800, 1000],
  gameHungryMonster: [500],
  gameFlyingUnicorn: [800],
};

/** A mini game ended with `points`: counted, and by the marks of its own reached. */
export function tallyGame(o: object, game: string, points: number): void {
  tally(o, "game");
  tallyMarks(o, game, points);
}

/** The marks of a game's own `points` reached (a game that is not counted as one played: 斑比向前冲). */
export function tallyMarks(o: object, game: string, points: number): void {
  for (const m of GAME_MARKS[game] ?? []) if (points >= m) tally(o, `game:${game}:${m}`);
}

/** A message to the player: [command, body] (battle.ts Msg). */
type Told = [string, Record<string, unknown>];
const WATCHERS = new WeakMap<object, ((o: object, key: string) => Told[])[]>();

/**
 * An activity that tells the player at once when one of their counts grows (海盗王的试炼's 时空隧道
 * floors, 魔方迷宫 wins and 狗狗之家 dogs: hdwdsl.ts): what it says, by the world it is installed in.
 */
export function watchTally(world: object, fn: (o: object, key: string) => Told[]): void {
  const list = WATCHERS.get(world) ?? [];
  list.push(fn);
  WATCHERS.set(world, list);
}

/** One more of key, and what the world's watchers tell the player of it. */
export function tallyTold(world: object, o: object, key: string): Told[] {
  tally(o, key);
  return (WATCHERS.get(world) ?? []).flatMap((fn) => fn(o, key));
}

/** One more (or n more) of key. */
export function tally(o: object, key: string, n = 1): void {
  const t = ((o as TallyOwner).tally ??= {});
  t[key] = (t[key] ?? 0) + n;
}

export const tallyOf = (o: object, key: string): number => (o as TallyOwner).tally?.[key] ?? 0;

/** The 经验分配器 gave one 亚比 `amount` at once. */
export function tallyExp(o: object, amount: number): void {
  for (const m of EXP_MARKS) if (amount >= m) tally(o, `exp:${m}`);
}

/** The sum of the counts `prefix<n>` for every n from `from` on (时空隧道's floors). */
export function tallyFrom(o: object, prefix: string, from: number): number {
  let n = 0;
  for (const [k, v] of Object.entries((o as TallyOwner).tally ?? {})) {
    if (!k.startsWith(prefix)) continue;
    const f = Number(k.slice(prefix.length));
    if (Number.isFinite(f) && f >= from) n += v;
  }
  return n;
}
