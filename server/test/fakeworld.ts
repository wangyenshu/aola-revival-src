// A world of rooms and sessions for the tests of a scene's own game (yayale.test.ts, planechess.test.ts): handlers,
// room variables, pushes to sessions, the join and leave hooks, and timers run by a clock of the test's.
import type { Session } from "../src/core/emulator.ts";
import type { PlayerState, Room, World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

/** A world of rooms and sessions enough for a scene's own game: handlers, room variables, pushes and timers. */
export function fakeWorld() {
  const handlers = new Map<string, XtHandler>();
  const out: { to: string; cmd: string; body: Record<string, any> }[] = [];
  const joinHooks: ((s: Session, p: PlayerState, room: Room, from: string) => void)[] = [];
  const leaveHooks: ((s: Session) => void)[] = [];
  const players = new Map<Session, PlayerState>();
  const roomVars: { room: string; vars: Record<string, unknown> }[] = [];
  let now = 0;
  let timers: { at: number; fn: () => void; dead: boolean }[] = [];
  const world = {
    xt: (k: string, h: XtHandler) => (handlers.set(k, h), world),
    limit: () => world,
    setRoomVars: (room: Room, vars: Record<string, unknown>) => {
      for (const [k, v] of Object.entries(vars)) room.vars.set(k, { name: k, type: "s", value: String(v) });
      roomVars.push({ room: room.name, vars });
    },
    push: (s: Session, cmd: string, body: Record<string, unknown>) => out.push({ to: players.get(s)!.name, cmd, body }),
    player: (s: Session) => players.get(s),
    onJoinRoom: (h: (typeof joinHooks)[number]) => joinHooks.push(h),
    onLeaveGame: (h: (typeof leaveHooks)[number]) => leaveHooks.push(h),
  } as unknown as World;
  const room = (name: string): Room => ({ id: 1, name, scene: name, maxUsers: 100, vars: new Map(), members: new Set(), isTemp: false });
  let ids = 10000;
  const login = (name: string, r: Room) => {
    const s = { name } as unknown as Session;
    const p: PlayerState = { id: ++ids, name, vars: new Map(), room: r, lastPacket: 0 };
    players.set(s, p);
    r.members.add(s);
    return { s, p };
  };
  const move = (who: { s: Session; p: PlayerState }, to: Room) => {
    const from = who.p.room!;
    from.members.delete(who.s);
    who.p.room = to;
    to.members.add(who.s);
    for (const h of joinHooks) h(who.s, who.p, to, from.name);
  };
  const quit = (who: { s: Session; p: PlayerState }) => {
    for (const h of leaveHooks) h(who.s);
    who.p.room!.members.delete(who.s);
    who.p.room = undefined;
  };
  const call = async (who: { s: Session; p: PlayerState }, key: string, params: Record<string, unknown> = {}) => {
    const ctx = {
      params,
      player: who.p,
      session: who.s,
      reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push({ to: who.p.name, cmd, body: b }),
    } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
  };
  const later = (ms: number, fn: () => void) => {
    const t = { at: now + ms, fn, dead: false };
    timers.push(t);
    return () => void (t.dead = true);
  };
  /** The clock on by ms, the timers due run in their order (and those they set, if due). */
  const advance = async (ms: number) => {
    const end = now + ms;
    for (;;) {
      timers = timers.filter((t) => !t.dead);
      const due = timers.filter((t) => t.at <= end).sort((a, b) => a.at - b.at)[0];
      if (!due) break;
      due.dead = true;
      now = Math.max(now, due.at);
      due.fn();
      await new Promise((r) => setImmediate(r));
    }
    now = end;
  };
  const take = (to?: string, cmd?: string) => {
    const got = out.filter((m) => (!to || m.to === to) && (!cmd || m.cmd === cmd));
    for (const m of got) out.splice(out.indexOf(m), 1);
    return got;
  };
  return { world, room, login, move, quit, call, later, advance, take, roomVars, pending: () => timers.filter((t) => !t.dead).length };
}
