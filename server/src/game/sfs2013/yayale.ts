// 伢牙乐龙年大庙会 (星光游乐场's 伢牙乐大庙会, February–March 2012) for the 2013 server: the room scene/templefair (its
// YayaDanceManager), activityres/yayaleservice (MainPanel: 了解伢牙乐, 新年喜刷刷, 伢牙保卫战 and 快来抽奖吧),
// activityres/yayalemsgpanel (YaYaMsgPanel), activityres/yayaleawardpanel (YaYaLeAwardPanel, the 转盘),
// activityres/yayapanel/yayadancepanel (YaYacommonpanel) and game/yayaeatbeans (伢牙乐营养全席, whose sixth level
// gives a 转盘 chance). Each small task gives one 抽奖机会 a day ("PS.每个小任务每天只有一次抽奖机会哦"); the 转盘
// turns at most ten times a day. PeriodicActiveExtension:
//   tooth_6 {ti} -> {first}       a small task done: ti 1 了解伢牙乐 (YaYaMsgPanel, after one of its links; the 周刊
//                                 76's page too), 4 营养全席's sixth level; first: the first time today (a chance more)
//   tooth_3 {} -> {left, total}   chances left, turns today
//   tooth_4 {} -> {gi}            a turn: the prize, YaYaLeAwardPanel.giftArray[gi] (688 经验, 388 晶币, 中级亚比球,
//                                 高级亚比球, 高级体力糖, 高级活力豆, the 牧场's 小奶牛 and 小狸狸)
// 伢牙保卫战 ("邀请朋友，3个人同时站到河马宝宝的牙齿上，就可以帮河马宝宝刷掉细菌，保卫牙齿啦！"): the room's three
// teeth (btnDance0–2), its variables loc0–loc2 (the id of who stands there, "" none) and dance ("1" while the 30
// seconds' dance plays, "0" after it):
//   GiftBagExtension 68_3 {p, pr} -> {res: -2}   the 兑换 of the packs' codes: none is known ("兑换码不正确")
//   tooth_1 {id} -> {res}         stand on tooth id (0: done; else "这个位置有人了哦！")
//   tooth_2 {id}                  step down (before the dance)
//   toothDanceGame {chance, get}  pushed to each dancer as the dance ends: chance, the task's 抽奖机会 got (its panel
//                                 "award"); get, 晶币 got (200; else the panel "weekly")
//
// The 2012 server is lost (RECONSTRUCTED): the prizes' odds; the 晶币 of a dance (the first of a day, with its chance,
// and the next DANCE_PAID_PER_DAY − 1); with fewer than three on the teeth the dance begins DANCE_WAIT_MS after the
// last one stood (the revival has few players: the 2012 game waited for three). 新年喜刷刷 (the 祝福台 of the 2012
// 职业广场 and 生态园, ti 2) is lost with those rooms' 2012 files.

import type { Session } from "../../core/emulator.ts";
import { gainExp, type Msg } from "./battle.ts";
import { MONEY_MAX } from "./money.ts";
import type { PetRecord, PetTables } from "./pets.ts";
import { sceneOfRoom, type Room, type World, type XtContext } from "./server.ts";
import { ANIMAL_TYPE, animalsOwned } from "./zoo.ts";

const EXT = "PeriodicActiveExtension";
export const TEMPLE_FAIR = "templefair";
/** The small tasks a client can tell done (tooth_6 ti); 3, the dance, the server's own. */
export const TOOTH_TASKS = [1, 4];
export const DANCE_TASK = 3;
export const TURNS_PER_DAY = 10;
export const DANCE_MS = 30_000;
export const DANCE_WAIT_MS = 5_000;
export const DANCE_MONEY = 200;
export const DANCE_PAID_PER_DAY = 5;
/** YaYaLeAwardPanel.giftArray: [type, id, num], with the odds (RECONSTRUCTED weights). */
export const TOOTH_GIFTS: [number, number, number, number][] = [
  [101, 0, 688, 25],
  [100, 0, 388, 25],
  [2, 67, 1, 15],
  [2, 68, 1, 5],
  [2, 61, 1, 12],
  [2, 104, 1, 12],
  [12, 10008, 1, 3],
  [12, 10019, 1, 3],
];

export interface YayaleRec {
  day?: string;
  /** 抽奖机会 not used yet. */
  left?: number;
  /** Turns today. */
  total?: number;
  /** The small tasks done today. */
  done?: number[];
  /** Dances today. */
  dances?: number;
}

export interface YayaleOwner {
  name: string;
  score?: number;
  items?: Record<string, Record<string, number>>;
  pets?: PetRecord[];
  yayale?: YayaleRec;
}

export interface YayaleDeps {
  load: (ctx: XtContext) => Promise<YayaleOwner>;
  find: (name: string) => Promise<YayaleOwner | undefined>;
  save: (o: YayaleOwner) => Promise<void>;
  tables: () => Promise<PetTables>;
  today: () => string;
  rng?: () => number;
  /** Timers, so tests can run them; the function cancels. */
  later?: (ms: number, fn: () => void) => () => void;
}

interface Dancer {
  id: number;
  name: string;
  session: Session;
}

interface Dance {
  room: Room;
  spots: (Dancer | null)[];
  dancing: boolean;
  cancel?: () => void;
}

/** The day's record (the chances not used stay). */
export function yayaleOf(o: YayaleOwner, today: string): Required<YayaleRec> {
  const r = (o.yayale ??= {});
  if (r.day !== today) {
    r.day = today;
    r.total = 0;
    r.done = [];
    r.dances = 0;
  }
  r.left ??= 0;
  return r as Required<YayaleRec>;
}

export function installYayale(world: World, deps: YayaleDeps): void {
  const rng = deps.rng ?? Math.random;
  const later =
    deps.later ??
    ((ms: number, fn: () => void) => {
      const t = setTimeout(fn, ms);
      return () => clearTimeout(t);
    });
  const dances = new Map<Room, Dance>();
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [cmd, body] of msgs) ctx.reply(body, cmd);
  };

  world.xt(`${EXT}.tooth_6`, async (ctx) => {
    const ti = Number(ctx.params.ti) | 0;
    const o = await deps.load(ctx);
    const r = yayaleOf(o, deps.today());
    const first = TOOTH_TASKS.includes(ti) && !r.done.includes(ti);
    if (first) {
      r.done.push(ti);
      r.left++;
    }
    await deps.save(o);
    ctx.reply({ first }, "tooth_6");
  });

  world.xt(`${EXT}.tooth_3`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = yayaleOf(o, deps.today());
    await deps.save(o);
    ctx.reply({ left: r.left, total: r.total }, "tooth_3");
  });

  world.xt(`${EXT}.tooth_4`, async (ctx) => {
    const o = await deps.load(ctx);
    const r = yayaleOf(o, deps.today());
    // The panel turns only with a chance left and fewer than ten turns today.
    if (r.left <= 0 || r.total >= TURNS_PER_DAY) return;
    r.left--;
    r.total++;
    const sum = TOOTH_GIFTS.reduce((s, g) => s + g[3], 0);
    let x = rng() * sum;
    let gi = TOOTH_GIFTS.length - 1;
    for (let i = 0; i < TOOTH_GIFTS.length; i++) {
      if ((x -= TOOTH_GIFTS[i][3]) < 0) {
        gi = i;
        break;
      }
    }
    const msgs = await give(o, TOOTH_GIFTS[gi]);
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ gi }, "tooth_4");
  });

  /** A prize: 经验 for the first 亚比 of the bag, 晶币, an item or a 牧场 animal. */
  const give = async (o: YayaleOwner, [type, id, num]: [number, number, number, number]): Promise<Msg[]> => {
    if (type === 100) {
      o.score = Math.min(MONEY_MAX, (o.score ?? 0) + num);
      return [["onScoreUpdated", { score: o.score }]];
    }
    if (type === 101) return o.pets?.[0] ? gainExp(await deps.tables(), o.pets[0], num).msgs : [];
    const bag = type === 12 ? animalsOwned(o) : ((o.items ??= {})[String(type)] ??= {});
    bag[String(id)] = (bag[String(id)] ?? 0) + num;
    return [["onAmountUpdated", { amount: `${type === 12 ? ANIMAL_TYPE : type}_${id}_0_${num}` }]];
  };

  // 伢牙乐's 兑换 (activityres/yayaleexchangepanel, 皮皮和甜甜's 557_exchangePanel): the codes printed in its packs of
  // 2012 are not known; every code is told wrong ("你输入的兑换码不正确").
  world.xt("GiftBagExtension.68_3", (ctx) => ctx.reply({ res: -2 }, "68_3"));

  // ------------------------------------------------ 伢牙保卫战
  const danceOf = (room: Room): Dance => {
    let d = dances.get(room);
    if (!d) dances.set(room, (d = { room, spots: [null, null, null], dancing: false }));
    return d;
  };
  const here = (d: Dance, x: Dancer) => world.player(x.session)?.room === d.room;

  world.xt(`${EXT}.tooth_1`, (ctx) => {
    const room = ctx.player.room;
    const i = Number(ctx.params.id);
    if (!room || sceneOfRoom(room) !== TEMPLE_FAIR || !Number.isInteger(i) || i < 0 || i > 2) return ctx.reply({ res: 1 }, "tooth_1");
    const d = danceOf(room);
    if (d.dancing || d.spots[i] || d.spots.some((x) => x?.name === ctx.player.name)) return ctx.reply({ res: 1 }, "tooth_1");
    d.spots[i] = { id: ctx.player.id, name: ctx.player.name, session: ctx.session };
    ctx.reply({ res: 0 }, "tooth_1");
    world.setRoomVars(room, { [`loc${i}`]: String(ctx.player.id) });
    d.cancel?.();
    d.cancel = d.spots.every(Boolean) ? undefined : later(DANCE_WAIT_MS, () => void start(d));
    if (!d.cancel) void start(d);
  });

  world.xt(`${EXT}.tooth_2`, (ctx) => {
    const room = ctx.player.room;
    const d = room ? dances.get(room) : undefined;
    if (!d || d.dancing) return;
    stepDown(d, ctx.player.name);
  });

  /** One off the teeth before the dance; the wait ends with nobody left on them. */
  const stepDown = (d: Dance, name: string) => {
    const i = d.spots.findIndex((x) => x?.name === name);
    if (i < 0) return;
    d.spots[i] = null;
    if (d.room.members.size) world.setRoomVars(d.room, { [`loc${i}`]: "" });
    if (!d.spots.some(Boolean)) {
      d.cancel?.();
      d.cancel = undefined;
    }
    if (!d.room.members.size) end(d);
  };

  const start = (d: Dance) => {
    d.cancel = undefined;
    if (d.dancing || !d.spots.some((x) => x && here(d, x))) return;
    d.dancing = true;
    world.setRoomVars(d.room, { dance: "1" });
    d.cancel = later(DANCE_MS, () => void finish(d));
  };

  /** The dance over: those still in the room get their reward, then the teeth are free again. */
  const finish = async (d: Dance) => {
    d.cancel = undefined;
    for (const x of d.spots) {
      if (!x || !here(d, x)) continue;
      try {
        const o = await deps.find(x.name);
        if (!o) continue;
        const r = yayaleOf(o, deps.today());
        const chance = !r.done.includes(DANCE_TASK);
        if (chance) {
          r.done.push(DANCE_TASK);
          r.left++;
        }
        r.dances++;
        const get = chance || r.dances <= DANCE_PAID_PER_DAY;
        if (get) o.score = Math.min(MONEY_MAX, (o.score ?? 0) + DANCE_MONEY);
        await deps.save(o);
        world.push(x.session, "toothDanceGame", { chance, get });
        if (get) world.push(x.session, "onScoreUpdated", { score: o.score });
      } catch {
        // One dancer's record failing keeps none of the others from theirs.
      }
    }
    end(d);
  };

  const end = (d: Dance) => {
    d.cancel?.();
    dances.delete(d.room);
    if (!d.room.members.size) return;
    world.setRoomVars(d.room, { dance: "0", loc0: "", loc1: "", loc2: "" });
  };

  /** Gone from the room (another room, the game left): off the teeth if the dance has not begun. */
  const gone = (s: Session, name: string, now?: Room) => {
    for (const d of [...dances.values()]) {
      if (d.room === now || !d.spots.some((x) => x?.session === s && x.name === name)) continue;
      if (!d.dancing) stepDown(d, name);
      else if (!d.room.members.size) end(d);
    }
  };
  world.onJoinRoom((s, p, room) => gone(s, p.name, room));
  world.onLeaveGame((s) => {
    const p = world.player(s);
    if (p) gone(s, p.name);
  });
}
