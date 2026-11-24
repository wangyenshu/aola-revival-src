// 命运玩偶 of the 命运道馆 (huanming, November 2012): its panel (activityres/activity121122/fatedollpanel,
// 幻冥's menu) and what it does in the room (activity121122/fate/fatedoll, an IResourceService the
// rebuilt ScenePatches starts there), on PeriodicActiveExtension:
//
//   Dark_4 {}        -> {status, cd}        the 命运 now (-1: none) and its seconds left
//   Dark_3 {}        -> {turn, pet}         the turns so far, 幻冥 taken
//   Dark_10 {}       -> {suc, status, bn, pet}   a turn of the doll: a new 命运 for FATE_SECONDS
//                                           (0–4 好运, 5–8 厄运); every FATE_PRIZE_EVERY turns a prize, on
//                                           the 18th 幻冥 at Lv1 as well (仅限一只)
//   Dark_5 {num}     -> {res}               消除命运: 1 星币 a minute (1 done, 101 too few 星币)
//   Dark_11 {}, Dark_12 {exp}               好运 2's walk begins, ends (the 经验 the client counted)
//
// The 命运 and their 好运奖励 (the panel's words): 0 each fight with the room's 亚比 (命运玩偶, 54_22
// {type: 88, raceId}) brings 99 晶币, 1 9 流星碎片; 2 walking 10 经验 a second, 3 each shot at someone
// 10 经验, 4 each 表情 10 晶币; the 厄运 change the player's look (the shoot cards 84–87: 穿内衣, 猪头,
// 黑小问, 缩小; shoot.ts 64_6). The prizes are the panel's: 幸运玩偶, 厄运玩偶, 放空玩偶, 摇摆木马,
// 小猴叠叠叠, 火狮不倒翁 (furniture), 幻冥 1级.
//
// The 2012 server is lost: the odds of the 命运 (each alike), the 经验 for the first 亚比 of the bag,
// and the 好运 3 and 4 paid at most once in FATE_EVERY_MS are RECONSTRUCTED.

import { gymOf } from "./gyms.ts";
import type { PetRecord, PetTables } from "./pets.ts";
import type { World, XtContext } from "./server.ts";

type Msg = [cmd: string, body: Record<string, unknown>];

export const FATE_ROOM = "huanming";
export const FATE_SECONDS = 180;
/** 星币 to take a minute off a 命运. */
export const FATE_PRICE = 1;
/** 0–4 好运, 5–8 厄运. */
export const FATE_KINDS = 9;
export const FATE_PRIZE_EVERY = 3;
/** The prizes of turns 3, 6 … 18 (furniture, type 1), then round again. */
export const FATE_PRIZES = [475, 476, 477, 428, 452, 280];
/** 幻冥 at Lv1 on the 18th turn, once. */
export const FATE_PET = { race: 1309, level: 1, turn: 18 };
/** What the 好运 pay. */
export const FATE_FIGHT_COINS = 99;
export const FATE_FIGHT_ITEM: [id: number, n: number] = [162, 9];
export const FATE_WALK_EXP = 10;
export const FATE_SHOT_EXP = 10;
export const FATE_FACE_COINS = 10;
export const FATE_EVERY_MS = 3000;
export const FATE_FIGHT = 0;
export const FATE_PIECES = 1;
export const FATE_WALK = 2;
export const FATE_SHOOT = 3;
export const FATE_FACE = 4;

export interface FateDollRec {
  turn: number;
  pet: boolean;
  /** The 命运 now and when it ends (ms); -1 none. */
  status: number;
  until: number;
  /** A walk of 好运 2 under way: the 命运 it is of (its until) and its start. */
  walk?: { fate: number; start: number } | null;
  /** When a shot or a 表情 was last paid. */
  paid?: number;
}

export interface FateOwner {
  pets?: PetRecord[];
  items?: Record<string, Record<string, number>>;
  score?: number;
  xingbi?: number;
}

export const fateOf = (o: object): FateDollRec => (gymOf(o) as { fateDoll?: FateDollRec }).fateDoll ??= { turn: 0, pet: false, status: -1, until: 0 };

/** The 命运 at a time: its kind, or -1 when none (or it has run out). */
export function fateNow(o: object, now: number): number {
  const f = fateOf(o);
  return f.status >= 0 && f.until > now ? f.status : -1;
}

/** A turn's prize: the furniture of every FATE_PRIZE_EVERY turns. */
export function turnPrize(turn: number): number {
  return turn > 0 && turn % FATE_PRIZE_EVERY === 0 ? FATE_PRIZES[(turn / FATE_PRIZE_EVERY - 1) % FATE_PRIZES.length] : 0;
}

/** A fight with the room's 亚比 won: what 好运 0 or 1 pays (晶币, or an item), else nothing. */
export function fateFightPay(o: object, now: number): { coins?: number; item?: [number, number] } | undefined {
  const k = fateNow(o, now);
  if (k === FATE_FIGHT) return { coins: FATE_FIGHT_COINS };
  if (k === FATE_PIECES) return { item: FATE_FIGHT_ITEM };
  return undefined;
}

export interface FateDeps<O extends FateOwner> {
  load: (ctx: XtContext) => Promise<O>;
  /** A player's record by name (for what is not a request: a 表情 said). */
  byName: (name: string) => Promise<O | undefined>;
  save: (o: O) => Promise<void>;
  tables: () => Promise<PetTables>;
  now: () => number;
  rng: () => number;
  /** A new 亚比: into the bag or the 仓库; what tells the client. */
  givePet: (o: O, race: number, level: number) => Promise<Msg[]>;
  /** Experience for a 亚比 (battle.ts gainExp): the replies. */
  gainExp: (t: PetTables, pet: PetRecord, n: number) => Msg[];
}

export interface FateHooks<O extends FateOwner> {
  /** A shot fired by this player (shoot.ts 64_1): 好运 3's 经验, sent; whether it paid. */
  shot(ctx: XtContext, o: O): Promise<boolean>;
}

export function installFateDoll<O extends FateOwner>(world: World, deps: FateDeps<O>): FateHooks<O> {
  const PA = "PeriodicActiveExtension";
  const send = (ctx: XtContext, msgs: Msg[]) => {
    for (const [c, b] of msgs) ctx.reply(b, c);
  };
  const exp = async (o: O, n: number): Promise<Msg[]> => {
    const pet = o.pets?.[0];
    return pet && n > 0 ? deps.gainExp(await deps.tables(), pet, n) : [];
  };

  world.xt(`${PA}.Dark_4`, async (ctx) => {
    const o = await deps.load(ctx);
    const now = deps.now();
    const k = fateNow(o, now);
    ctx.reply(k < 0 ? { status: -1, cd: 0 } : { status: k, cd: Math.ceil((fateOf(o).until - now) / 1000) }, "Dark_4");
  });
  world.xt(`${PA}.Dark_3`, async (ctx) => {
    const f = fateOf(await deps.load(ctx));
    ctx.reply({ turn: f.turn, pet: f.pet }, "Dark_3");
  });
  world.xt(`${PA}.Dark_10`, async (ctx) => {
    const o = await deps.load(ctx);
    const f = fateOf(o);
    const now = deps.now();
    // One 命运 at a time (the panel turns the doll only when none is on).
    if (fateNow(o, now) >= 0) return ctx.reply({ suc: false }, "Dark_10");
    f.status = Math.min(FATE_KINDS - 1, Math.floor(deps.rng() * FATE_KINDS));
    f.until = now + FATE_SECONDS * 1000;
    f.walk = null;
    f.turn++;
    const bn: { type: number; id: number; num: number }[] = [];
    const msgs: Msg[] = [];
    const prize = turnPrize(f.turn);
    if (prize) {
      const bag = ((o.items ??= {})["1"] ??= {});
      bag[String(prize)] = Math.min(999, (bag[String(prize)] ?? 0) + 1);
      msgs.push(["onAmountUpdated", { amount: `1_${prize}_0_1` }]);
      bn.push({ type: 1, id: prize, num: 1 });
    }
    if (f.turn % FATE_PET.turn === 0 && !f.pet) {
      f.pet = true;
      msgs.push(...(await deps.givePet(o, FATE_PET.race, FATE_PET.level)));
      bn.push({ type: 102, id: FATE_PET.race, num: 1 });
    }
    await deps.save(o);
    send(ctx, msgs);
    ctx.reply({ suc: true, status: f.status, bn, pet: f.pet }, "Dark_10");
  });
  world.xt(`${PA}.Dark_5`, async (ctx) => {
    const o = await deps.load(ctx);
    const f = fateOf(o);
    const now = deps.now();
    const left = fateNow(o, now) < 0 ? 0 : Math.ceil((f.until - now) / 60_000);
    const num = Math.min(left, Math.max(0, Number(ctx.params.num) | 0));
    if (num <= 0) return ctx.reply({ res: 0 }, "Dark_5");
    const cost = num * FATE_PRICE;
    if ((o.xingbi ?? 0) < cost) return ctx.reply({ res: 101 }, "Dark_5");
    o.xingbi = (o.xingbi ?? 0) - cost;
    f.until -= num * 60_000;
    if (f.until <= now) Object.assign(f, { status: -1, until: 0 });
    await deps.save(o);
    ctx.reply({ xingbi: o.xingbi }, "onXingBiUpdate");
    ctx.reply({ res: 1 }, "Dark_5");
  });
  // 好运 2: 10 经验 a second of the walk, as the client counted them, within the 命运's time.
  world.xt(`${PA}.Dark_11`, async (ctx) => {
    const o = await deps.load(ctx);
    const now = deps.now();
    if (fateNow(o, now) !== FATE_WALK) return;
    fateOf(o).walk = { fate: fateOf(o).until, start: now };
    await deps.save(o);
  });
  world.xt(`${PA}.Dark_12`, async (ctx) => {
    const o = await deps.load(ctx);
    const f = fateOf(o);
    const w = f.walk;
    if (!w) return;
    f.walk = null;
    const end = Math.min(deps.now(), w.fate);
    const seconds = w.fate === f.until && f.status === FATE_WALK ? Math.max(0, Math.floor((end - w.start) / 1000)) : 0;
    const n = Math.min(Math.max(0, Number(ctx.params.exp) | 0), seconds * FATE_WALK_EXP);
    const msgs = await exp(o, n);
    await deps.save(o);
    send(ctx, msgs);
  });

  // 好运 4: a 表情 in the room (a chat line "[Emote]<id>", SocketClient.sendEmote).
  const face = async (name: string) => {
    const o = await deps.byName(name);
    if (!o) return;
    const now = deps.now();
    const f = fateOf(o);
    if (fateNow(o, now) !== FATE_FACE || now - (f.paid ?? 0) < FATE_EVERY_MS) return;
    f.paid = now;
    o.score = (o.score ?? 0) + FATE_FACE_COINS;
    await deps.save(o);
    const s = world.online(name);
    if (s) world.push(s, "onScoreUpdated", { score: o.score });
  };
  world.onChat?.((_s, p, room, message) => {
    if (room.name === FATE_ROOM && message.startsWith("[Emote]")) void face(p.name).catch(() => {});
  });

  return {
    async shot(ctx, o) {
      const now = deps.now();
      const f = fateOf(o);
      if (ctx.player.room?.name !== FATE_ROOM || fateNow(o, now) !== FATE_SHOOT || now - (f.paid ?? 0) < FATE_EVERY_MS) return false;
      f.paid = now;
      const msgs = await exp(o, FATE_SHOT_EXP);
      await deps.save(o);
      send(ctx, msgs);
      return true;
    },
  };
}
