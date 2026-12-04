// 组队挑战: a team's battle (a shared server; the 2013 server is lost: RECONSTRUCTED from what its
// client asks and shows). A team (social.ts, up to 3) whose leader starts a fight fights it
// together: every member in the leader's room comes into the one battle with his first 亚比 that
// can fight, and the other side has as many: a wild 亚比 of the room (and a 副本's 小怪, a 时空隧道
// floor's 亚比) is there once for each player, two or three of it; the 守护者 a team fights together
// come all at once (battle.ts TEAM_BOSSES: 雷纳瑞 and 魂斗鱼, the two 浮云尊者, 伊泽 and 迦娜,
// 终极麦斗王 with his two pigs; he and 多古拉伯爵 with his two 南瓜车车 come all at once to a player
// alone as well, who fights them by himself on this page). The later client's own rules are kept: a member's page cannot run
// away (only the leader's, for all: FightController.canEscape), and the other fights of the game
// refuse a team (组队状态不能与boss对战！ …).
//
// Each player fights on his own battle screen: his 亚比 in front (place 0), his teammates' beside
// it (2, 4), the foes facing them (1, 3, 5): the messages of the one battle are turned for each
// page, as in a 亚比对战 (duel.ts), each fighter at the place that page has it. A turn waits for
// every player's choice (a skill and the foe it is for, another 亚比, a 道具, 究极变身), 30 seconds
// on each page and then the page chooses (CHOOSE_MS here for a page that does not). Then every
// fighter acts in order of priority (先发, 后发) and speed, against the foe it chose (one that fell:
// the next one standing); each foe goes for a player's 亚比 at random. A fallen 亚比 is replaced by
// its player before the next turn; a player with none left watches. All foes down: every player
// wins (his 亚比 out gets the experience of the battle, and what the win brings, each for himself);
// all players' 亚比 down: the team loses.
//
// The engine is the one of the 1v1 battles (battle.ts): its mine and wild are pointed at the two
// of each act, and a round's start and end are worked a fighter at a time (Battle.only), against
// the foe it faces.
//
// PocketMonsterExtension: the battle commands as against a wild 亚比 (1401 with tarSId the place of
// the foe, 1402, 1403, 1404 the leader's, 1406, 1407); 1405 refused (组队战斗中不能捕捉亚比哦！).
// 2303 and 2401 carry team {n, foes, lead}; the views (battleView) tm {name, lead} or {foe}.

import type { Session } from "../../core/emulator.ts";
import { BattleEngine, fighter, parseEffects, useBagItem, NOTE, type Battle, type Fighter, type Msg, type Rng } from "./battle.ts";
import { makePet, nameOf, statsOf, type PetOwner, type PetRecord, type PetTables } from "./pets.ts";
import { sceneOfRoom, type World, type XtContext } from "./server.ts";

/** A choice not made in this long is made for the player (his page's 30 seconds and its films). */
export const CHOOSE_MS = 45_000;

type Choice =
  | { kind: "skill"; id: number; tar: number; ally?: number }
  | { kind: "switch"; pid: number }
  | { kind: "wait" }
  | { kind: "jiuji" }
  | { kind: "item"; id: number };

interface Member {
  id: number;
  name: string;
  session: Session;
  owner: PetOwner;
  /** The fighter out now (its place on the players' side is the member's index). */
  f: Fighter;
  /** The foe it goes for (its index; one that fell: the next one standing). */
  tar: number;
  choice?: Choice;
  /** Its 亚比 fell: another must come out before the next turn. */
  must: boolean;
  /** No 亚比 left that can fight, or gone (left the room or the game): it watches, or is away. */
  out: boolean;
  gone?: boolean;
  /** A computer teammate (the walk-throughs' revival_teamtest, ?dev=1): it chooses by itself. */
  bot?: boolean;
}

export interface TeamFoe {
  race: number;
  level: number;
  /** The id it was asked by (a 守护者: variant * 10000 + species). */
  asked?: number;
  /** Its name in the battle, if not its 亚比's (终极麦斗王). */
  nick?: string;
}

export interface TeamSpec {
  /** The other side: a list, or made for the number of players (a wild 亚比 once for each). */
  foes: TeamFoe[] | ((n: number) => TeamFoe[]);
  /** The id the battle was asked by: its end reports it (the scripts compare it with theirs). */
  asked: number;
  /** A 副本 room's 亚比 id (fightInCopy), sent back with the end. */
  copyId?: number;
  /** The boss films' id (2401 boss). */
  boss?: number;
  /** What a win brings each player, beside the experience (its NOTE messages are words for the end). */
  /** turns: the rounds the battle took (重生的星瞬's 评价: rebornstar.ts). */
  onWin?: (o: PetOwner, t: PetTables, turns: number) => Msg[];
  /** What a loss (or running away) brings each player (时空隧道: out of the tunnel). */
  onLose?: (o: PetOwner, t: PetTables) => Msg[];
  /**
   * Teammates the game puts beside a player who comes alone (an activity's characters with their 亚比:
   * 友情的试炼's 伙伴, 幻光's 踢馆 alone): each a name and its 亚比; with them the player fights as a team.
   */
  partners?: (t: PetTables, today: string) => { name: string; pets: { race: number; level: number; iv?: number[]; ev?: number[]; character?: string }[] }[];
  /** The battle made, before its 亚比 come out (时空巨龙's 巨人祝福, spacetimedragon.ts: Battle.bagUp for the players' side). */
  adjust?: (b: Battle) => void;
  /**
   * Foes that come all together whoever asks (终极麦斗王 with 猪阿饼 and 猪阿酱, 多古拉伯爵 with his two
   * 南瓜车车): a player alone fights them on this page too, by himself against all of them.
   */
  solo?: boolean;
}

export interface TeamFight {
  canon: Battle;
  members: Member[];
  foes: Fighter[];
  spec: TeamSpec;
  leader: string;
  room: string;
  /** The foe each fighter went for last (whom its round's start and end are worked against). */
  facing: Map<Fighter, Fighter>;
  timer?: ReturnType<typeof setTimeout>;
  over: boolean;
}

export interface Team {
  leader: string;
  members: string[];
}

export interface TeamDeps {
  battles: Map<number, Battle>;
  find: (name: string) => Promise<PetOwner | undefined>;
  save: (o: PetOwner) => Promise<void>;
  tables: () => Promise<PetTables>;
  teamOf: (name: string) => Team | undefined;
  today: () => string;
  rng?: Rng;
  nextId: () => number;
  /** A won battle's experience for one player's 亚比 (battle.ts winReward). */
  reward: (session: Session, o: PetOwner, t: PetTables, pet: PetRecord, foeRace: number, foeLevel: number, asked: number, room: string) => { r: { msgs: Msg[]; evolvedTo?: number }; radarCoins: number };
}

const SLOT_FIELDS = ["reqSId", "tarSId", "slotId", "locaId"];
const WEAK = "你的亚比很虚弱了，快去治疗它吧！\n点击亚比背包内的亚比恢复就可以治疗它哦！";

/** The 亚比 of every player of the team (the panels ask whether one of a kind fought: 幻光's 踢馆). */
const teamRaces = (tf: TeamFight): number[] => tf.members.flatMap((m) => (m.owner.pets ?? []).map((p) => p.race));

export function installTeamBattles(world: World, deps: TeamDeps) {
  const rng = () => (deps.rng ?? Math.random)();
  const engine = (t: PetTables) => new BattleEngine(t, deps.rng);
  const alive = (tf: TeamFight, f: Fighter) => f.pet.hp > 0 && !tf.members.some((m) => m.f === f && m.gone);
  const outOf = (f: Fighter): PetRecord => (f.form ? f.form.from : f.pet);
  const healthy = (m: Member) => (m.owner.pets ?? []).filter((p) => p.hp > 0 && p !== outOf(m.f));
  const fighting = (id: number) => {
    const b = deps.battles.get(id);
    return !!b && !b.over;
  };

  /** Point the engine's two at a and its foe b (the players' side is mine). */
  const pair = (tf: TeamFight, a: Fighter, b: Fighter) => {
    if (a.slot === 0) {
      tf.canon.mine = a;
      tf.canon.wild = b;
    } else {
      tf.canon.mine = b;
      tf.canon.wild = a;
    }
  };
  /** The foe a fighter faces: the one it went for last while it stands, else the first one standing. */
  const facing = (tf: TeamFight, f: Fighter): Fighter => {
    const last = tf.facing.get(f);
    if (last && alive(tf, last)) return last;
    if (f.slot === 0) {
      const m = tf.members.find((x) => x.f === f);
      const want = m ? tf.foes[m.tar] : undefined;
      if (want && alive(tf, want)) return want;
      return tf.foes.find((x) => alive(tf, x)) ?? tf.foes[0];
    }
    const mine = tf.members.filter((m) => alive(tf, m.f)).map((m) => m.f);
    return mine[0] ?? tf.members[0].f;
  };

  /** Where page i has a fighter: its own 0, its teammates 2 and 4, the foes 1, 3, 5. */
  const placeOf = (tf: TeamFight, i: number, f: Fighter): number => {
    if (f.slot === 1) return 2 * Math.max(0, tf.foes.indexOf(f)) + 1;
    const j = tf.members.findIndex((m) => m.f === f);
    if (j === i || j < 0) return 0;
    const others = tf.members.map((_, k) => k).filter((k) => k !== i);
    return 2 * (others.indexOf(j) + 1);
  };

  /** Page i's views of every fighter (PlayerBattleInfo), each at its place. */
  const viewsFor = (tf: TeamFight, i: number, e: BattleEngine): Record<string, unknown>[] => {
    const [m0, w0] = [tf.canon.mine, tf.canon.wild];
    const out: Record<string, unknown>[] = [];
    const add = (f: Fighter, own: boolean, extra: Record<string, unknown>, m?: Member) => {
      pair(tf, f, facing(tf, f));
      const v = e.view(tf.canon, f.slot, own && m ? m.owner.pets ?? [] : [], own && m ? m.owner : undefined) as { battleView: Record<string, unknown> };
      const bv = v.battleView;
      const at = placeOf(tf, i, f);
      bv.slotId = at;
      bv.locaId = at;
      if (!own) {
        bv.bag = false;
        delete bv.jj;
        delete bv.ao;
        delete bv.mu;
      }
      bv.tm = extra;
      out.push(v);
    };
    tf.members.forEach((m, j) => add(m.f, j === i, { name: m.name, ...(m.name === tf.leader ? { lead: true } : {}), ...(m.gone ? { gone: true } : {}) }, m));
    for (const f of tf.foes) add(f, false, { foe: true });
    tf.canon.mine = m0;
    tf.canon.wild = w0;
    return out;
  };

  /** A message of the engine (its two as they are now), as page i has it. */
  const asPage = (tf: TeamFight, i: number, e: BattleEngine, [cmd, body]: Msg): Msg => {
    const out: Record<string, unknown> = { ...body };
    const fid = out.fid;
    delete out.fid;
    for (const k of SLOT_FIELDS) {
      if (out[k] !== 0 && out[k] !== 1) continue;
      const f = k === "slotId" && typeof fid === "number" && tf.canon.all?.[fid] ? tf.canon.all[fid] : out[k] === 0 ? tf.canon.mine : tf.canon.wild;
      out[k] = placeOf(tf, i, f);
    }
    if ("pmmList" in out) out.pmmList = viewsFor(tf, i, e);
    return [cmd, out];
  };
  /** Every page sees it, at this moment. */
  const all = (tf: TeamFight, e: BattleEngine, out: Msg[][], m: Msg) => tf.members.forEach((_, i) => out[i].push(asPage(tf, i, e, m)));
  /** A skill's report (2411) on every page: the one using it and the one it is for at their places (a teammate too). */
  const allAct = (tf: TeamFight, e: BattleEngine, out: Msg[][], m: Msg, att: Fighter, tar: Fighter) =>
    tf.members.forEach((_, i) => {
      const msg = asPage(tf, i, e, m);
      if (msg[0] === "2411") {
        msg[1].reqSId = placeOf(tf, i, att);
        msg[1].tarSId = placeOf(tf, i, msg[1].confHit ? att : tar);
      }
      out[i].push(msg);
    });
  const notice = (tf: TeamFight, i: number, e: BattleEngine, desc: string): Msg => ["2421", { slotId: 0, hpInc: 0, desc, pmmList: viewsFor(tf, i, e) }];

  const sendTo = (tf: TeamFight, i: number, msgs: Msg[]) => {
    const m = tf.members[i];
    if (m.gone || m.bot || m.session.closed) return;
    for (const [cmd, body] of msgs) world.push(m.session, cmd, body);
  };
  const flush = (tf: TeamFight, out: Msg[][]) => tf.members.forEach((_, i) => sendTo(tf, i, out[i]));
  const saveAll = async (tf: TeamFight) => {
    for (const m of tf.members) if (!m.bot) await deps.save(m.owner);
  };

  /** The fighters standing, the players' first. */
  const standing = (tf: TeamFight) => [...tf.members.filter((m) => !m.out && !m.gone).map((m) => m.f), ...tf.foes].filter((f) => alive(tf, f));

  /** Member m sends another 亚比. */
  const doSwitch = (tf: TeamFight, m: Member, pid: number, t: PetTables, e: BattleEngine, out: Msg[][], forced: boolean, why = ""): boolean => {
    const next = (m.owner.pets ?? []).find((p) => p.id === pid);
    if (!next || next.hp <= 0 || next === outOf(m.f)) return false;
    e.unchange(m.f);
    const old = m.f;
    const f = fighter(0, next, m.owner.id, t);
    m.f = f;
    m.must = false;
    const at = tf.canon.all!.indexOf(old);
    if (at >= 0) tf.canon.all![at] = f;
    tf.facing.delete(old);
    // 为自己下一只出场的亚比满状态回复 (the players' side).
    if (tf.canon.nextHeal?.[0]) {
      tf.canon.nextHeal[0] = false;
      next.hp = f.stats[0];
      for (const s of next.skills) s.pp = s.max;
    }
    const name = next.nick || nameOf(t, next.race);
    const pre = why ? why + "\n" : "";
    tf.members.forEach((_, i) => {
      const views = viewsFor(tf, i, e);
      const mine = views.find((v) => (v.battleView as { slotId: number }).slotId === placeOf(tf, i, f));
      out[i].push(["2413", { playerInfo: mine, extInfo: { desc: tf.members[i] === m ? `${pre}${name}出战！` : `${pre}${m.name}派出了${name}！`, res: 1, forced: forced || tf.members[i] !== m, ...(tf.members[i] !== m ? { mate: true } : {}) } }]);
    });
    // Its 圣域 comes with it.
    pair(tf, f, facing(tf, f));
    tf.canon.only = [f];
    for (const msg of e.arrivals(tf.canon)) all(tf, e, out, msg);
    tf.canon.only = undefined;
    return true;
  };

  const arm = (tf: TeamFight) => {
    if (tf.timer) clearTimeout(tf.timer);
    tf.timer = setTimeout(() => safely(tf, timeUp(tf)), CHOOSE_MS);
  };
  const failed = (tf: TeamFight, err: unknown) => {
    console.error(`[team battle] ${tf.leader}: ${(err as Error)?.stack ?? String(err)}`);
    tf.over = true;
    tf.canon.over = true;
    if (tf.timer) clearTimeout(tf.timer);
    for (const m of tf.members) if (deps.battles.get(m.id) === tf.canon) deps.battles.delete(m.id);
    try {
      const msg: Msg = ["2403", { isWin: false, raceId: tf.spec.asked, id: tf.spec.copyId ?? 0, myFinalRaceId: 0, desc: "战斗出错了，没有结果。", pmmList: [] }];
      flush(tf, tf.members.map(() => [msg]));
    } catch {}
  };
  const safely = (tf: TeamFight, run: Promise<void>) => void run.catch((err) => failed(tf, err));

  /** The choices not made in time are made: the first skill with PP left (none: wait), or the next 亚比. */
  const timeUp = async (tf: TeamFight) => {
    if (tf.over) return;
    const t = await deps.tables();
    const someMust = tf.members.some((m) => m.must && !m.out);
    for (const m of tf.members) {
      if (m.choice || m.out) continue;
      if (m.must) {
        const next = healthy(m)[0];
        if (next) m.choice = { kind: "switch", pid: next.id };
        else {
          m.must = false;
          m.out = true;
        }
      } else if (!someMust) {
        const first = m.f.pet.skills.find((k) => k.pp > 0);
        m.choice = first ? { kind: "skill", id: first.id, tar: m.tar } : { kind: "wait" };
      }
    }
    await step(tf, t);
  };

  const end = async (tf: TeamFight, e: BattleEngine, t: PetTables, win: boolean, out: Msg[][]) => {
    tf.over = true;
    tf.canon.over = true;
    if (tf.timer) clearTimeout(tf.timer);
    for (const m of tf.members) {
      e.unchange(m.f);
    }
    const top = tf.foes.reduce((a, f) => (f.pet.level > a.pet.level ? f : a), tf.foes[0]);
    tf.members.forEach((m, i) => {
      if (deps.battles.get(m.id) === tf.canon) deps.battles.delete(m.id);
      if (m.gone || m.bot) return;
      const o = m.owner;
      const pet = outOf(m.f);
      if (!win) {
        if (tf.spec.onLose) out[i].push(...tf.spec.onLose(o, t));
        out[i].push(["2403", { isWin: false, raceId: tf.spec.asked, id: tf.spec.copyId ?? 0, myTeamRaceIdArr: teamRaces(tf), myFinalRaceId: pet.race, desc: "你们的亚比都倒下了……快带它们去治疗吧！", pmmList: viewsFor(tf, i, e) }]);
        return;
      }
      const before = pet.race;
      let desc = "战斗胜利！";
      let evolveFrom = 0;
      // The 亚比 out at the end, standing, gets the experience of the battle (its strongest foe).
      if (pet.hp > 0) {
        const { r, radarCoins } = deps.reward(m.session, o, t, pet, top.pet.race, top.pet.level, tf.spec.asked, tf.room);
        out[i].push(...r.msgs);
        if (r.evolvedTo) evolveFrom = before;
        desc += `${nameOf(t, before)}获得了经验。${radarCoins ? `寻宝雷达找到了${radarCoins}晶币！` : ""}`;
      }
      const won = tf.spec.onWin ? tf.spec.onWin(o, t, tf.canon.turn) : [];
      const notes = won.filter(([c]) => c === NOTE).map(([, x]) => String(x.text));
      const bn = won.filter(([c, x]) => c === NOTE && x.bn).map(([, x]) => x.bn);
      out[i].push(...won.filter(([c]) => c !== NOTE));
      out[i].push(["2403", { isWin: true, raceId: tf.spec.asked, id: tf.spec.copyId ?? 0, myTeamRaceIdArr: teamRaces(tf), evolveFrom, myFinalRaceId: before, desc, ...(notes.length ? { note: notes.join("\n") } : {}), ...(bn.length ? { bn } : {}), pmmList: viewsFor(tf, i, e) }]);
    });
    await saveAll(tf);
  };

  const nextTurn = (tf: TeamFight, e: BattleEngine, out: Msg[][]) => {
    tf.canon.turn++;
    tf.members.forEach((m, i) => {
      out[i].push(["2402", { turn: tf.canon.turn, pmmList: viewsFor(tf, i, e) }]);
      // A player with no 亚比 left watches.
      if (m.out && !m.gone) out[i].push(notice(tf, i, e, "你的亚比都倒下了，等待队友战斗……"));
    });
    arm(tf);
  };

  /** Once every choice needed is in: the switches owed, or the turn. */
  const step = async (tf: TeamFight, t: PetTables) => {
    if (tf.over) return;
    // Computer teammates choose at once: the next 亚比, or their first skill with uses left.
    for (const m of tf.members) {
      if (!m.bot || m.out || m.choice) continue;
      if (m.must) {
        const next = healthy(m)[0];
        if (next) m.choice = { kind: "switch", pid: next.id };
      } else if (!tf.members.some((x) => x.must && !x.out)) {
        const first = m.f.pet.skills.find((k) => k.pp > 0);
        m.choice = first ? { kind: "skill", id: first.id, tar: m.tar } : { kind: "wait" };
      }
    }
    const e = engine(t);
    const out: Msg[][] = tf.members.map(() => []);
    const active = tf.members.filter((m) => !m.out && !m.gone);
    if (!active.length) {
      await end(tf, e, t, false, out);
      flush(tf, out);
      return;
    }
    if (active.some((m) => m.must)) {
      if (active.some((m) => m.must && !m.choice)) return;
      for (const m of active) {
        const c = m.choice;
        m.choice = undefined;
        if (m.must && c?.kind === "switch") doSwitch(tf, m, c.pid, t, e, out, true);
      }
      nextTurn(tf, e, out);
      await saveAll(tf);
      flush(tf, out);
      return;
    }
    if (active.some((m) => !m.choice)) return;
    const chosen = active.map((m) => [m, m.choice!] as const);
    for (const m of active) m.choice = undefined;
    // Switches and 道具 go first, then the skills, in order.
    for (const [m, c] of chosen) if (c.kind === "switch") doSwitch(tf, m, c.pid, t, e, out, false);
    for (const [m, c] of chosen) {
      if (c.kind !== "item") continue;
      const used = useBagItem(m.owner, m.f, c.id, t);
      pair(tf, m.f, facing(tf, m.f));
      if ("refused" in used) out[tf.members.indexOf(m)].push(notice(tf, tf.members.indexOf(m), e, used.refused));
      else {
        sendTo(tf, tf.members.indexOf(m), [["onAmountUpdated", { amount: `2_${c.id}_0_-1` }]]);
        all(tf, e, out, ["2412", { reqSId: 0, itemId: c.id, res: 1, hpInc: used.hpInc, desc: used.desc, pmmList: [] }]);
      }
    }
    for (const f of tf.canon.all!) f.turn = {};
    // The round's start, a fighter at a time against the foe it faces.
    for (const f of standing(tf)) {
      pair(tf, f, facing(tf, f));
      tf.canon.only = [f];
      for (const msg of e.roundStart(tf.canon)) all(tf, e, out, msg);
    }
    tf.canon.only = undefined;
    // 究极变身: the player's act this round, before the skills.
    for (const [m, c] of chosen) {
      if (c.kind !== "jiuji" || !alive(tf, m.f)) continue;
      pair(tf, m.f, facing(tf, m.f));
      if (e.canChange(tf.canon, m.f)) all(tf, e, out, e.change(tf.canon, m.f));
    }
    // The acts of the turn: the players' skills, and each foe's against one of them.
    type Act = { att: Fighter; id: number; foe?: Fighter; m?: Member; ally?: Fighter; bean?: boolean; order: [number, number, number] };
    const acts: Act[] = [];
    const skillOf = (m: Member, c: Choice): number => {
      const f = m.f;
      if (c.kind === "wait" && e.forcedOf(f) !== undefined) return e.forcedOf(f)!;
      if (c.kind !== "skill") return -1;
      if (e.forcedOf(f) === undefined && c.id > 0 && c.id === e.aoyiOf(f)) {
        pair(tf, f, facing(tf, f));
        if (e.canAoyi(tf.canon, f)) {
          e.useAoyi(tf.canon, f);
          return c.id;
        }
      }
      const usable = f.pet.skills.filter((k) => k.pp > 0);
      if (!usable.length && e.forcedOf(f) === undefined) return -1;
      return e.choice(f, usable.find((k) => k.id === c.id) ? c.id : usable[0].id);
    };
    for (const [m, c] of chosen) {
      if (!alive(tf, m.f) || c.kind === "switch" || c.kind === "item" || c.kind === "jiuji") continue;
      if (c.kind === "skill" && tf.foes[c.tar] && alive(tf, tf.foes[c.tar])) m.tar = c.tar;
      const id = skillOf(m, c);
      if (id < 0) {
        const pet = m.f.pet;
        const name = pet.nick || nameOf(t, pet.race);
        pair(tf, m.f, facing(tf, m.f));
        all(tf, e, out, ["2421", { slotId: 0, hpInc: 0, desc: pet.skills.every((k) => k.pp <= 0) ? `${name}的技能次数用完了，什么也没有做。` : `${name}什么也没有做。`, pmmList: [] }]);
        continue;
      }
      const ally = c.kind === "skill" && c.ally !== undefined ? tf.members[c.ally]?.f : undefined;
      acts.push({ att: m.f, id, m, ...(ally ? { ally } : {}), order: [...e.orderOf(m.f, id), rng()] });
    }
    for (const f of tf.foes) {
      if (!alive(tf, f)) continue;
      const targets = tf.members.filter((m) => !m.out && !m.gone && alive(tf, m.f)).map((m) => m.f);
      if (!targets.length) break;
      const foe = targets[Math.floor(rng() * targets.length)];
      pair(tf, f, foe);
      if (e.needsBean(f)) {
        acts.push({ att: f, id: 0, foe, bean: true, order: [99, 0, rng()] });
        continue;
      }
      // Its 究极变身 (坐骑召唤) first, before the skills; its 超奥义 the first turn it may.
      const plan = e.aiTurn(tf.canon, f);
      if ("change" in plan) {
        all(tf, e, out, e.change(tf.canon, f));
        continue;
      }
      const id = plan.skill;
      acts.push({ att: f, id, foe, order: [...e.orderOf(f, id), rng()] });
    }
    acts.sort((a, b) => b.order[0] - a.order[0] || b.order[1] - a.order[1] || b.order[2] - a.order[2]);
    // Does each one use a damaging skill (冷月寒霜 asks it of the one it hits)?
    for (const a of acts) {
      const sk = e.skill(e.choice(a.att, a.id));
      a.att.turn.damaging = !a.bean && (sk.k !== 2 || !!parseEffects(sk.d).dmg);
    }
    // Whom a skill is for (its range, the later SkillRange: pmdata r): the other side's one chosen,
    // a random one, all of them, all but the user; a teammate chosen, or the user's whole side.
    const sides = (f: Fighter): { opp: Fighter[]; mates: Fighter[] } => {
      const players = tf.members.filter((m) => !m.out && !m.gone && alive(tf, m.f)).map((m) => m.f);
      const foes = tf.foes.filter((x) => alive(tf, x));
      return f.slot === 0 ? { opp: foes, mates: players } : { opp: players, mates: foes };
    };
    const pick = <T,>(xs: T[]): T | undefined => xs[Math.floor(rng() * xs.length)];
    for (const a of acts) {
      if (!alive(tf, a.att)) continue;
      let def: Fighter | undefined;
      if (a.m) {
        const want = tf.foes[a.m.tar];
        def = want && alive(tf, want) ? want : tf.foes.find((x) => alive(tf, x));
      } else {
        const targets = tf.members.filter((m) => !m.out && !m.gone && alive(tf, m.f)).map((m) => m.f);
        def = a.foe && alive(tf, a.foe) ? a.foe : targets[Math.floor(rng() * targets.length)];
      }
      if (!def) break;
      if (a.bean) {
        pair(tf, a.att, def);
        all(tf, e, out, e.useBean(tf.canon, a.att));
        continue;
      }
      const id = e.choice(a.att, a.id);
      const r = e.skill(id).r ?? 3;
      const { opp, mates } = sides(a.att);
      // A random one of the other side (5, 7, 11): not the one chosen.
      if ((r === 5 || r === 7 || r === 11) && opp.length) def = pick(opp)!;
      // A teammate (1): the one chosen (a foe: one of its side at random); the user itself as ever.
      const ally = r === 1 ? (a.m ? (a.ally && alive(tf, a.ally) ? a.ally : a.att) : pick(mates)) : undefined;
      pair(tf, a.att, def);
      tf.facing.set(a.att, def);
      if (ally && ally !== a.att) {
        allAct(tf, e, out, e.act(tf.canon, a.att, def, a.id, { ally }), a.att, ally);
        continue;
      }
      allAct(tf, e, out, e.act(tf.canon, a.att, def, a.id), a.att, def);
      if (e.acted) {
        const fx = parseEffects(e.skill(id).d);
        // 我方全体 (2): what it did for the user, for each teammate standing too.
        if (r === 2) {
          for (const mate of mates) {
            if (mate === a.att || !alive(tf, mate)) continue;
            const lines = e.shareLines(tf.canon, a.att, mate, fx);
            if (!lines.length) continue;
            tf.members.forEach((_, i) => out[i].push(["2421", { slotId: placeOf(tf, i, mate), hpInc: 0, desc: lines.join("\n"), pmmList: viewsFor(tf, i, e) }]));
          }
        }
        // The others it hits (4: one more; 6, 10: the other side; 8: all but the user; 9: all): the
        // same blow on each, its own chances, nothing more on the user.
        const more = r === 4 ? [pick(opp.filter((x) => x !== def))].filter((x): x is Fighter => !!x)
          : r === 6 || r === 10 ? opp.filter((x) => x !== def)
          : r === 8 || r === 9 ? [...opp.filter((x) => x !== def), ...mates.filter((x) => x !== a.att)]
          : [];
        for (const x of more) {
          if (!alive(tf, x) || !alive(tf, a.att)) continue;
          tf.canon.mine = a.att;
          tf.canon.wild = x;
          allAct(tf, e, out, e.act(tf.canon, a.att, x, a.id, { extra: true }), a.att, x);
        }
        pair(tf, a.att, def);
      }
      // 威吓: the player's 亚比 it hit goes back and another one comes out, at random.
      const forced = tf.canon.forceOut;
      tf.canon.forceOut = undefined;
      if (forced === 0) {
        const m = tf.members.find((x) => x.f === tf.canon.mine);
        if (m && alive(tf, m.f)) {
          const others = healthy(m);
          if (others.length) {
            const gone = outOf(m.f);
            doSwitch(tf, m, others[Math.floor(rng() * others.length)].id, t, e, out, false, `${gone.nick || nameOf(t, gone.race)}被强制替换下场！`);
          }
        }
      }
      if (!tf.foes.some((f) => alive(tf, f)) || !tf.members.some((m) => !m.gone && alive(tf, m.f))) break;
    }
    // The round's end, a fighter at a time; the battle's own part (later-turn effects, the field) once.
    const left = standing(tf);
    left.forEach((f, k) => {
      pair(tf, f, facing(tf, f));
      tf.canon.only = [f];
      tf.canon.globals = k === left.length - 1;
      for (const msg of e.endOfTurn(tf.canon)) all(tf, e, out, msg);
    });
    tf.canon.only = undefined;
    tf.canon.globals = undefined;
    // A 究极 form: the bag's record has its share of the form's 体力; a fallen form is its 亚比 again, fallen.
    for (const m of tf.members) {
      if (!m.f.form) continue;
      if (m.f.pet.hp <= 0) e.unchange(m.f);
      else e.syncForm(m.f);
    }
    if (!tf.foes.some((f) => alive(tf, f))) {
      await end(tf, e, t, true, out);
      flush(tf, out);
      return;
    }
    // Who fell, and who has none left.
    for (const m of active) {
      if (m.f.pet.hp > 0) continue;
      if (healthy(m).length) m.must = true;
      else m.out = true;
    }
    if (!tf.members.some((m) => !m.out && !m.gone)) {
      await end(tf, e, t, false, out);
      flush(tf, out);
      return;
    }
    const musts = tf.members.filter((m) => m.must);
    if (musts.length) {
      tf.members.forEach((m, i) => {
        if (m.must) out[i].push(["2422", { slotId: 0, desc: "请选择下一只出战的亚比。", pmmList: viewsFor(tf, i, e) }]);
        else if (!m.gone) out[i].push(notice(tf, i, e, `等待${musts.map((x) => x.name).join("、")}选择亚比……`));
      });
      arm(tf);
      await saveAll(tf);
      flush(tf, out);
      return;
    }
    nextTurn(tf, e, out);
    await saveAll(tf);
    flush(tf, out);
  };

  /** A member goes (left the room or the game, or the battle room). */
  const leave = (b: Battle, id: number) => {
    const tf = b.team;
    if (!tf || tf.over) return;
    const m = tf.members.find((x) => x.id === id);
    if (!m || m.gone) return;
    m.gone = true;
    m.out = true;
    m.must = false;
    m.choice = undefined;
    if (deps.battles.get(id) === b) deps.battles.delete(id);
    safely(tf, (async () => {
      const t = await deps.tables();
      const e = engine(t);
      const out: Msg[][] = tf.members.map(() => []);
      tf.members.forEach((x, i) => {
        if (!x.gone) out[i].push(notice(tf, i, e, `${m.name}离开了战斗。`));
      });
      flush(tf, out);
      await step(tf, t);
    })());
  };

  world.onLeaveGame?.((s) => {
    const p = world.player(s);
    const b = p ? deps.battles.get(p.id) : undefined;
    if (p && b?.team) leave(b, p.id);
  });

  /** In a team of two or more (whether or not its others are here). */
  const inTeam = (ctx: XtContext): boolean => (deps.teamOf(ctx.player.name)?.members.length ?? 0) > 1;

  /**
   * The team's battle, when the player is in a team: true when it began (or was refused, told), false
   * when the player fights alone (no team, or none of it here).
   */
  const begin = async (ctx: XtContext, spec: TeamSpec, bots = 0): Promise<boolean> => {
    // bots: computer teammates with copies of the player's 亚比 (revival_teamtest, the walk-throughs');
    // spec.partners: the activity's own, for a player alone.
    const own = deps.teamOf(ctx.player.name);
    const alone = !own || own.members.length < 2;
    const partners = alone && spec.partners ? spec.partners(await deps.tables(), deps.today()) : [];
    const team = bots > 0 || partners.length || (alone && spec.solo) ? { leader: ctx.player.name, members: [ctx.player.name] } : own;
    if (!team || (team.members.length < 2 && !bots && !partners.length && !spec.solo)) return false;
    const refuse = (msg: string) => (ctx.reply({ msg }, "2303"), true);
    if (team.leader !== ctx.player.name) return refuse("只有队长才能带领队伍战斗哦！");
    const room = ctx.player.room?.name;
    const t = await deps.tables();
    const here: { name: string; session: Session; owner: PetOwner }[] = [];
    for (const name of team.members) {
      const s = world.online(name);
      const p = s ? world.player(s) : undefined;
      if (!s || !p || p.room?.name !== room) continue;
      const o = await deps.find(name);
      if (!o) continue;
      if (name === team.leader) {
        if (fighting(o.id)) return refuse("你不能够在离开一个战场之前，加入另外一个战场！");
        if (!(o.pets ?? []).some((x) => x.hp > 0)) return refuse(WEAK);
      } else if (fighting(o.id) || !(o.pets ?? []).some((x) => x.hp > 0)) continue;
      here.push({ name, session: s, owner: o });
    }
    // The leader first.
    here.sort((a, b) => (a.name === team.leader ? -1 : b.name === team.leader ? 1 : team.members.indexOf(a.name) - team.members.indexOf(b.name)));
    for (let k = 1; k <= bots && here.length; k++) {
      const pets = structuredClone((here[0].owner.pets ?? []).filter((p) => p.hp > 0)).map((p, j) => ({ ...p, id: 9000 + 10 * k + j }));
      for (const p of pets) {
        p.hp = statsOf(p, t)[0];
        for (const sk of p.skills) sk.pp = sk.max;
      }
      here.push({ name: `队友${k}`, session: { closed: true } as Session, owner: { id: -k, name: `队友${k}`, pets } });
    }
    partners.forEach((pt, k) => {
      const pets = pt.pets.map((x, j) => {
        const p = makePet(t, x.race, Math.max(1, Math.min(100, x.level)), deps.today(), 9500 + 10 * k + j, x.character);
        // A 亚比 the player raised (天启七星's star beside him): its own 天赋 and 学习力.
        if (x.iv) p.iv = x.iv.slice();
        if (x.ev) p.ev = x.ev.slice();
        p.hp = statsOf(p, t)[0];
        return p;
      });
      if (pets.length) here.push({ name: pt.name, session: { closed: true } as Session, owner: { id: -(10 + k), name: pt.name, pets } });
    });
    if (here.length < (spec.solo ? 1 : 2)) return false;
    const e = engine(t);
    const today = deps.today();
    const foeList = (typeof spec.foes === "function" ? spec.foes(here.length) : spec.foes).slice(0, 3);
    if (!foeList.length) return refuse("这只亚比还不能对战哦！");
    const members: Member[] = here.map((h) => {
      const pet = (h.owner.pets ?? []).find((p) => p.hp > 0)!;
      return { id: h.owner.id, name: h.name, session: h.session, owner: h.owner, f: fighter(0, pet, h.owner.id, t), tar: 0, must: false, out: false, ...(h.owner.id < 0 ? { bot: true } : {}) };
    });
    const foes = foeList.map((x, k) => {
      // Ids of their own (a 超奥义 is once a battle for each).
      const p = makePet(t, x.race, Math.max(1, Math.min(100, x.level)), today, 9900 + k);
      if (x.nick) p.nick = x.nick;
      p.hp = statsOf(p, t)[0];
      return fighter(1, p, 0, t);
    });
    members.forEach((m, i) => (m.tar = Math.min(i, foes.length - 1)));
    const canon = e.start(deps.nextId(), sceneOfRoom(ctx.player.room), members[0].owner, members[0].f.pet, foes[0].pet, false);
    canon.mine = members[0].f;
    canon.wild = foes[0];
    canon.all = [...members.map((m) => m.f), ...foes];
    canon.asked = spec.asked;
    canon.copyId = spec.copyId;
    spec.adjust?.(canon);
    const tf: TeamFight = { canon, members, foes, spec, leader: team.leader, room: sceneOfRoom(ctx.player.room), facing: new Map(), over: false };
    canon.team = tf;
    for (const m of members) if (!m.bot) deps.battles.set(m.id, canon);
    // The 亚比 come out (a 圣域 of theirs is there from the start).
    const came: Msg[][] = members.map(() => []);
    for (const f of canon.all) {
      pair(tf, f, facing(tf, f));
      canon.only = [f];
      for (const msg of e.arrivals(canon)) all(tf, e, came, msg);
    }
    canon.only = undefined;
    const foeNames = [...new Set(foes.map((f) => f.pet.nick || nameOf(t, f.pet.race)))].join("、");
    members.forEach((m, i) => {
      sendTo(tf, i, [
        ["2303", { esc: m.name === team.leader, sw: true, ch: false, cd: 1, team: { n: members.length, foes: foes.length, lead: team.leader }, pmmList: viewsFor(tf, i, e) }],
        ["2401", { id: canon.id, type: 0, pt: 0, bs: "", srt: 0, scene: canon.room, boss: spec.boss ?? spec.asked, team: true, desc: `${members.length > 1 ? "队伍" : "你"}和${foeNames}的战斗开始了！` }],
        ...came[i],
      ]);
    });
    arm(tf);
    return true;
  };

  /** A battle command of a player in a team battle (battle.ts routes them here). */
  const command = async (name: string, ctx: XtContext, b: Battle) => {
    const tf = b.team!;
    const i = tf.members.findIndex((m) => m.id === ctx.player.id);
    if (i < 0) return;
    const m = tf.members[i];
    const t = await deps.tables();
    const e = engine(t);
    const me = (msgs: Msg[]) => sendTo(tf, i, msgs);
    if (tf.over) return me([["2414", { msg: "战斗已经结束了" }]]);
    if (name === "1404") {
      if (m.name !== tf.leader) return me([notice(tf, i, e, "只有队长才能带领队伍逃跑哦！")]);
      tf.over = true;
      tf.canon.over = true;
      if (tf.timer) clearTimeout(tf.timer);
      tf.members.forEach((x, k) => {
        e.unchange(x.f);
        if (deps.battles.get(x.id) === tf.canon) deps.battles.delete(x.id);
        if (x.gone) return;
        const lost = tf.spec.onLose ? tf.spec.onLose(x.owner, t) : [];
        sendTo(tf, k, [...lost, ["2414", { reqSId: 0, isEscape: true, raceId: tf.spec.asked, desc: k === i ? "成功逃跑了！" : `${m.name}带领队伍逃跑了！` }]]);
      });
      await saveAll(tf);
      return;
    }
    if (m.out) return me([notice(tf, i, e, "你的亚比都倒下了，等待队友战斗……")]);
    if (name === "1405") return me([["2415", { reqId: m.id, tarSId: 1, itemId: Number(ctx.params.itemId), pmId: 0, lv: 0, lc: 0, refused: true, desc: "组队战斗中不能捕捉亚比哦！" }]]);
    const mustOther = tf.members.some((x) => x !== m && x.must && !x.out);
    if (name === "1403") {
      const pid = Number(ctx.params.pmId);
      const next = (m.owner.pets ?? []).find((p) => p.id === pid);
      if (!next || next.hp <= 0 || next === outOf(m.f) || m.choice || (mustOther && !m.must)) {
        return me([["2413", { playerInfo: viewsFor(tf, i, e)[0], extInfo: { desc: "这只亚比现在不能出战。", res: -1, refused: true } }]]);
      }
      if (!m.must && m.f.trapped > 0) {
        return me([["2413", { playerInfo: viewsFor(tf, i, e)[0], extInfo: { desc: `${m.f.pet.nick || nameOf(t, m.f.pet.race)}无法替换！`, res: -1, refused: true } }]]);
      }
      m.choice = { kind: "switch", pid };
    } else if (m.must) {
      return me([["2422", { slotId: 0, desc: "请选择下一只出战的亚比。", pmmList: viewsFor(tf, i, e) }]]);
    } else if (m.choice || mustOther) {
      return;
    } else if (name === "1402") {
      const id = Number(ctx.params.itemId);
      const bag = ((m.owner as { items?: Record<string, Record<string, number>> }).items ?? {})["2"] ?? {};
      if (!(bag[id] > 0)) return me([["2412", { reqSId: 0, itemId: id, res: -1, refused: true, desc: "这个道具现在不能使用。", pmmList: viewsFor(tf, i, e) }]]);
      m.choice = { kind: "item", id };
    } else if (name === "1407") {
      pair(tf, m.f, facing(tf, m.f));
      if (!e.canChange(tf.canon, m.f)) {
        const why = !e.jiujiOf(m.f) ? "这只亚比不能究极进化。" : m.f.form ? "已经是究极形态了！" : "现在还不能究极进化。";
        return me([["2417", { reqSId: 0, res: 0, refused: true, desc: why, pmmList: viewsFor(tf, i, e) }]]);
      }
      m.choice = { kind: "jiuji" };
    } else if (name === "1401") {
      // tarSId: the place on this page of the foe (1, 3, 5) or of the teammate (0 the player's own,
      // 2, 4: his teammates) the skill is for, as his page chose it (a skill first, then whom).
      const at = Number(ctx.params.tarSId);
      const tar = at % 2 === 1 && tf.foes[(at - 1) / 2] ? (at - 1) / 2 : m.tar;
      const others = tf.members.map((_, k) => k).filter((k) => k !== i);
      const ally = at === 0 ? i : at % 2 === 0 && at > 0 ? others[at / 2 - 1] : undefined;
      m.choice = { kind: "skill", id: Number(ctx.params.skillId), tar, ...(ally !== undefined ? { ally } : {}) };
    } else if (name === "1406") {
      m.choice = { kind: "wait" };
    } else return;
    const waiting = tf.members.filter((x) => !x.out && !x.gone && !x.bot && (tf.members.some((y) => y.must && !y.out) ? x.must && !x.choice : !x.choice));
    if (waiting.length) me([notice(tf, i, e, `等待${waiting.map((x) => x.name).join("、")}……`)]);
    await step(tf, t);
  };

  return { begin, command, leave, inTeam };
}
