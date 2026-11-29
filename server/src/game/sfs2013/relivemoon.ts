// 七天奇迹·复活神武月 (August–September 2014: "完成任务为神武月贡献力量，世界贡献达到…就可开启领取") for the 2013
// server, on its panels (activityres/activity140829/relivegodforcemoon: ReliveGodForceMoon) and HolidayExtension:
//
//   140829KMR_panel {}   -> {b, t, c1, c2, cd, top}   the 奖励 taken (bits), the four kinds of 任务 done
//        today (bits), my 贡献 today and in all, the seconds before I may pray again, the last 祈福 of
//        the world [{d, n, i}] (the user, the 奥拉's name, which of the nine words)
//   140829KMR_go {i}     -> {t}   the 任务 of kind i for today (0 a film, 1 the quest 神武月陨落, 2 a 祈福,
//        3 going to a room: 天界神殿, 艾希's 炎冰, 菲儿's 点火石, 斯武德's 阳光果, 主题乐园)
//   140829KMR_ch {i}     -> {t}   another 任务 of that kind
//   140829KMR_fin {i}    -> {}    任务 i done: its kind's 贡献 for today (the panel's: 追忆神武月 30, 神武月故事
//        100, 为神武月祈福 20, 为神武月而战 50)
//   140829KMR_pray {i}   -> {suc}   a 祈福 (words i), once in 30 seconds; the 祈福 任务's too
//   140829KMR_take {i}   -> {suc, i}   a 奖励: my 贡献 at least 700, 500, 100 (the 世界贡献 the panel asks
//        besides is its own: a curve of August 2014 its code reckons from the date)
//
// A room's 任务 is done on coming into the room (the things to collect there, of 2014, are lost). The
// 奖励: 0 神武复活纪念翅膀 (clothes 3420, from LaterClothes); 1 the 纪念光环 (3421) is worn on a place the
// 2013 avatar lacks, and 2 is in no table the panel has: neither is given (suc false). The 2014 server is
// lost. RECONSTRUCTED: the rooms' 任务 done on arrival. Its third 奖励 is a 称号 (神武纪念炫动称号), of a later
// client.

import type { PetOwner } from "./pets.ts";
import type { World, XtContext } from "./server.ts";

const H = "HolidayExtension";
const K = "140829KMR";

export const KMR = {
  /** RGFM_Configs.TYPECONFIGS: each kind's 任务 (TASKCONFIGS' indexes). */
  kinds: [[5, 6, 7, 8, 9, 10], [11], [12], [0, 1, 2, 3, 4]],
  /** The rooms of kind 3's 任务, by 任务. */
  rooms: { 0: "temple1", 1: "aixiscene1", 2: "feier2", 3: "siwude1", 4: "themepark" } as Record<number, string>,
  quest: 11,
  questId: 4351,
  pray: 12,
  /** The 贡献 of each kind's 任务 (its panel: "+个人贡献 30点" …). */
  points: [30, 100, 20, 50],
  needs: [700, 500, 100],
  wings: 3420,
  cooldown: 30,
  msgs: 9,
  top: 5,
};

export interface ReliveMoonRec {
  day?: string;
  /** The kinds done today (bits), the 任务 of each kind for today. */
  t?: number;
  tasks?: Record<string, number>;
  c1?: number;
  c2?: number;
  b?: number;
  prayed?: number;
}
export interface ReliveMoonOwner extends PetOwner {
  items?: Record<string, Record<string, number>>;
  tasks?: Record<string, { st: number }>;
  reliveMoon?: ReliveMoonRec;
}
export interface ReliveMoonDeps {
  load(ctx: XtContext): Promise<ReliveMoonOwner>;
  save(o: PetOwner): Promise<void>;
  today(): string;
  now(): number;
  rng?: () => number;
}

export function installReliveMoon(world: World, deps: ReliveMoonDeps): void {
  const rng = deps.rng ?? Math.random;
  /** The world's last 祈福 (every player of this server's). */
  const top: { d: string; n: string; i: number }[] = [];
  const rec = (o: ReliveMoonOwner) => {
    const r = (o.reliveMoon ??= {});
    if (r.day !== deps.today()) Object.assign(r, { day: deps.today(), t: 0, tasks: {}, c1: 0 });
    return r;
  };
  const kindOf = (task: number) => KMR.kinds.findIndex((k) => k.includes(task));
  const pick = (kind: number, not?: number) => {
    const list = KMR.kinds[kind].filter((x) => x !== not);
    return list[Math.floor(rng() * list.length)] ?? KMR.kinds[kind][0];
  };
  /** 任务 done: its kind's 贡献, once a day. */
  const done = (r: ReliveMoonRec, task: number): boolean => {
    const kind = kindOf(task);
    if (kind < 0 || (r.t ?? 0) & (1 << kind) || r.tasks?.[String(kind)] !== task) return false;
    r.t = (r.t ?? 0) | (1 << kind);
    r.c1 = (r.c1 ?? 0) + KMR.points[kind];
    r.c2 = (r.c2 ?? 0) + KMR.points[kind];
    return true;
  };
  const cd = (r: ReliveMoonRec) => Math.max(0, Math.ceil(((r.prayed ?? 0) + KMR.cooldown * 1000 - deps.now()) / 1000));

  world.xt(`${H}.${K}_panel`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    await deps.save(o);
    ctx.reply({ b: r.b ?? 0, t: r.t ?? 0, c1: r.c1 ?? 0, c2: r.c2 ?? 0, cd: cd(r), top: top.slice(0, KMR.top) }, `${K}_panel`);
  });
  const assign = (cmd: string, change: boolean) =>
    world.xt(`${H}.${K}_${cmd}`, async (ctx) => {
      const o = await deps.load(ctx);
      const r = rec(o);
      const kind = Number(ctx.params.i) | 0;
      if (!KMR.kinds[kind]) return ctx.reply({ t: 0 }, `${K}_${cmd}`);
      const tasks = (r.tasks ??= {});
      const now = tasks[String(kind)];
      if (now === undefined || (change && !((r.t ?? 0) & (1 << kind)))) tasks[String(kind)] = pick(kind, change ? now : undefined);
      await deps.save(o);
      ctx.reply({ t: tasks[String(kind)] }, `${K}_${cmd}`);
    });
  assign("go", false);
  assign("ch", true);
  world.xt(`${H}.${K}_fin`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const task = Number(ctx.params.i) | 0;
    // 神武月陨落 is to be finished first; the 祈福 and the rooms are done by themselves.
    const ok = task === KMR.quest ? o.tasks?.[String(KMR.questId)]?.st === 1 : kindOf(task) === 0;
    if (ok && done(r, task)) await deps.save(o);
    ctx.reply({}, `${K}_fin`);
  });
  world.xt(`${H}.${K}_pray`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const i = Number(ctx.params.i) | 0;
    if (i < 0 || i >= KMR.msgs || cd(r) > 0) return ctx.reply({ suc: false }, `${K}_pray`);
    r.prayed = deps.now();
    done(r, KMR.pray);
    top.unshift({ d: String(o.name ?? ctx.player.name), n: String(o.name ?? ctx.player.name), i });
    top.length = Math.min(top.length, KMR.top);
    await deps.save(o);
    ctx.reply({ suc: true }, `${K}_pray`);
  });
  world.xt(`${H}.${K}_take`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = rec(o);
    const i = Number(ctx.params.i) | 0;
    if (i !== 0 || (r.b ?? 0) & (1 << i) || (r.c2 ?? 0) < KMR.needs[i]) return ctx.reply({ suc: false, i }, `${K}_take`);
    r.b = (r.b ?? 0) | (1 << i);
    const clothes = ((o.items ??= {})["0"] ??= {});
    clothes[String(KMR.wings)] = (clothes[String(KMR.wings)] ?? 0) + 1;
    await deps.save(o);
    ctx.reply({ amount: `0_${KMR.wings}_0_1` }, "onAmountUpdated");
    ctx.reply({ suc: true, i }, `${K}_take`);
  });
  // A room's 任务: done on coming into its room.
  world.onJoinRoom(async (_s, p, room) => {
    try {
      const ctx = { player: p, params: {}, reply: () => {} } as unknown as XtContext;
      const o = await deps.load(ctx);
      if (!o?.reliveMoon) return;
      const r = rec(o);
      const task = r.tasks?.["3"];
      if (task === undefined || KMR.rooms[task] !== room.name) return;
      if (done(r, task)) await deps.save(o);
    } catch {
      // A player without a record (a test's): nothing.
    }
  });
}
