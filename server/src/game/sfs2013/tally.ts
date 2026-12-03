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
//   fb:<id>:<mode>       a 副本 run finished (fb_4), any rating; fbsss:<id>:<mode> with SSS
// The 守护者 and the 星际寻宝 have their own counts (bossWins, by name: battle.ts).

export interface TallyOwner {
  tally?: Record<string, number>;
}

/** The 经验分配器's amounts counted (the 亚比协会's tasks: 分配1次经验, 一次分配2000/5000/8000以上经验). */
export const EXP_MARKS = [1, 2000, 5000, 8000];

/** Mini games whose points are counted from a mark on (game:<name>:<mark>): the 酷玩协会's 悬赏 card 27, 路比跳音符 5000分. */
export const GAME_MARKS: Record<string, number[]> = { gameLubiJump: [5000] };

/** A mini game ended with `points`: counted, and by the marks of its own reached. */
export function tallyGame(o: object, game: string, points: number): void {
  tally(o, "game");
  for (const m of GAME_MARKS[game] ?? []) if (points >= m) tally(o, `game:${game}:${m}`);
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
