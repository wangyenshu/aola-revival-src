// A shared server with two players over the 2013 protocol (createGameHost, as src/node/multi.ts
// runs it): accounts, one game a name, 好友, 组队 and following the leader, the rooms of a home
// (家园, 小屋, 动物园) and its 足迹, and the players' records kept live (LiveRecordStore).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { amf3Encode } from "../src/core/amf3.ts";
import { concat } from "../src/core/bytes.ts";
import { FrameSplitter } from "../src/core/framing.ts";
import { LiveRecordStore, MemoryStore } from "../src/core/store.ts";
import { createGameHost } from "../src/game/sfs2013/host.ts";
import { recordWin } from "../src/game/sfs2013/wins.ts";
import { Down, EXT_NAMES, Reader, Up, clientPayload, encodeClientFrame, nextPacketNum } from "../src/game/sfs2013/protocol.ts";

const EXT_NUMBER = (name: string) => Number(Object.entries(EXT_NAMES).find(([, n]) => n === name)![0]);
import { SFS2013_FRAMING } from "../src/game/sfs2013/server.ts";

const EXT = { UserExtension: 1, TeamExtension: 2, BuddyManagerExtension: 3, PocketMonsterExtension: 13, PetExtension: 15, HouseExtension: 26, SundriesExtension: 34, FBExtension: 35, TeamTowerExtension: EXT_NUMBER("TeamTowerExtension"), AchievementExtension: EXT_NUMBER("AchievementExtension"), MentalHallExtension: EXT_NUMBER("MentalHallExtension"), PetEggExtension: EXT_NUMBER("PetEggExtension"), HotSpringExtension: EXT_NUMBER("HotSpringExtension"), PeriodicActiveExtension: EXT_NUMBER("PeriodicActiveExtension") } as const;
const TABLES = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../rebuild/static/www.9aola.com");
/** The game's tables (pets, skills) for the battles. */
const tables = async (p: string) => {
  try {
    return JSON.parse(await readFile(path.join(TABLES, p), "utf8"));
  } catch {
    return undefined;
  }
};
const tick = (ms = 15) => new Promise((r) => setTimeout(r, ms));
let signups = 0;

function server(withTables = false) {
  const store = new MemoryStore();
  const host = createGameHost({ store, loadJson: withTables ? tables : async () => undefined, accounts: { required: true, register: true } });
  const connect = () => {
    const out: Uint8Array[] = [];
    let closed = false;
    const s = host.attach({ remote: "t", send: (b) => out.push(b), close: () => (closed = true) });
    let pn = -1;
    const send = (payload: Uint8Array) => {
      pn = nextPacketNum(pn);
      s.receive(encodeClientFrame(pn, payload));
    };
    const sp = new FrameSplitter(SFS2013_FRAMING);
    let first = true;
    const frames = () => {
      let all = concat(...out.splice(0));
      if (first && all[0] === 0x3c) all = all.subarray(all.indexOf(0) + 1);
      first = false;
      return sp.push(all).map((f) => {
        const r = new Reader(f);
        r.i32();
        const handler = r.u8();
        if (handler === 1) return { handler, obj: r.amf3() as Record<string, unknown> };
        if (handler === 0) return { handler, action: r.i16() };
        return { handler };
      });
    };
    let kept: Record<string, unknown>[] = [];
    // Extension replies as they are; system messages as {_cmd: "sys:<action>"}.
    const pull = () => kept.push(...frames().flatMap((f) => (f.handler === 1 ? [f.obj!] : f.handler === 0 ? [{ _cmd: `sys:${f.action}` }] : [])));
    /** The extension replies since the last look. */
    const xts = () => {
      pull();
      const out = kept;
      kept = [];
      return out;
    };
    /** The first reply cmd from now on (or already here), within ms; undefined if none came. */
    const wait = async (cmd: string, ms = 5000) => {
      for (const end = Date.now() + ms; ; ) {
        pull();
        const i = kept.findIndex((o) => o._cmd === cmd);
        if (i >= 0) return kept.splice(i, 1)[0];
        if (Date.now() > end) return undefined;
        await tick(10);
      }
    };
    // 注册 first (a name taken: no matter), each from an address of its own; then the login.
    const login = (name: string, pass: string) =>
      void host.register(name, pass, `ws reg-${++signups}`).then(() => send(clientPayload(0, Up.Login, -1).utf("aola").utf(name).utf(pass).body()));
    /** The login alone. */
    const loginOnly = (name: string, pass: string) => send(clientPayload(0, Up.Login, -1).utf("aola").utf(name).utf(pass).body());
    const join = (room: string) => send(clientPayload(0, Up.JoinRoom, -1).utf(room).u8(49).i32(-1).u8(48).utf("").body());
    const xt = (ext: keyof typeof EXT, cmd: string, params: Record<string, unknown> = {}) =>
      send(clientPayload(1, Up.XtReq, 1).i16(EXT[ext]).utf(cmd).raw(amf3Encode(params)).body());
    return { s, login, loginOnly, join, xt, xts, wait, frames, send, closed: () => closed };
  };
  return { host, store, connect };
}

async function twoPlayers(withTables = false) {
  const srv = server(withTables);
  const a = srv.connect(), b = srv.connect();
  a.login("奥拉A", "pass-a");
  b.login("奥拉B", "pass-b");
  const okA = (await a.wait("logOK"))!, okB = (await b.wait("logOK"))!;
  assert.equal(okA.n, "奥拉A");
  assert.equal(okB.n, "奥拉B");
  // Signed up at once, each its own id.
  assert.notEqual(okA.id, okB.id);
  a.join("maintown1");
  b.join("maintown1");
  await tick();
  a.frames();
  b.frames();
  return { ...srv, a, b };
}

test("an account's password, and one game a name", async () => {
  const { a, connect } = await twoPlayers();
  const wrong = connect();
  wrong.login("奥拉A", "not-it");
  assert.ok(await wrong.wait(`sys:${Down.logKO}`), "refused (a second later)");
  assert.equal(wrong.xts().some((o) => o._cmd === "logOK"), false);
  assert.equal(a.closed(), false);
  // The same 奥拉 again (another page): the older game ends.
  const again = connect();
  again.login("奥拉A", "pass-a");
  assert.ok(await again.wait("logOK"));
  assert.equal(a.closed(), true);
  assert.match(String(a.xts().find((o) => o._cmd === "revival_replaced")?.msg), /别的地方登录了/, "the older page is told why");
});

test("好友: an ask, an answer, the list with where the friend is", async () => {
  const { a, b } = await twoPlayers();
  a.xt("BuddyManagerExtension", "revival_friend_add", { name: "奥拉B" });
  assert.equal((await a.wait("revival_friend_add"))?.res, 1);
  const ask = (await b.wait("revival_friend_ask"))!;
  assert.equal(ask.name, "奥拉A");
  b.xt("BuddyManagerExtension", "revival_friend_answer", { id: ask.id, ok: true });
  assert.equal((await b.wait("revival_friend_answer"))?.res, 1);
  assert.equal((await a.wait("revival_friend_added"))?.name, "奥拉B");
  a.xt("BuddyManagerExtension", "revival_friends");
  const list = (await a.wait("revival_friends"))!.list as Record<string, unknown>[];
  assert.deepEqual(list.map((f) => [f.name, f.online, f.room]), [["奥拉B", true, "maintown1"]]);
});

test("私聊: a line to a friend in the game; to anyone else, or when he is gone, the sender is told", async () => {
  const { a, b } = await twoPlayers();
  // Not friends yet.
  a.xt("BuddyManagerExtension", "privateMsg", { to: "奥拉B", msg: "[1]你好" });
  assert.match(String((await a.wait("privateMsg"))?.msg), /只能和好友私聊/);
  assert.equal(await b.wait("onPrivateMsg", 200), undefined);
  a.xt("BuddyManagerExtension", "revival_friend_add", { name: "奥拉B" });
  const ask = (await b.wait("revival_friend_ask"))!;
  b.xt("BuddyManagerExtension", "revival_friend_answer", { id: ask.id, ok: true });
  await b.wait("revival_friend_answer");
  a.xt("BuddyManagerExtension", "privateMsg", { to: "奥拉B", msg: "[1]你好<b>" });
  assert.deepEqual(await b.wait("onPrivateMsg"), { _cmd: "onPrivateMsg", from: "奥拉A", msg: "[1]你好<b>" });
  assert.equal(await a.wait("privateMsg", 200), undefined, "delivered: no answer");
  // Two lines a second at most.
  a.xt("BuddyManagerExtension", "privateMsg", { to: "奥拉B", msg: "[1]再说" });
  assert.match(String((await a.wait("privateMsg"))?.msg), /太快/);
  await tick(1100);
  // Bounded in length.
  a.xt("BuddyManagerExtension", "privateMsg", { to: "奥拉B", msg: "[1]" + "长".repeat(300) });
  assert.equal(String((await b.wait("onPrivateMsg"))?.msg).length, 3 + 100);
  // B leaves the game: not delivered, A is told.
  b.s.close();
  await tick(50);
  a.xt("BuddyManagerExtension", "privateMsg", { to: "奥拉B", msg: "[1]还在吗" });
  assert.match(String((await a.wait("privateMsg"))?.msg), /不在线/);
});

test("组队: the leader invites, the member joins and follows the leader's rooms", async () => {
  const { a, b } = await twoPlayers();
  a.xt("TeamExtension", "revival_team_invite", { name: "奥拉B" });
  await tick();
  assert.equal(a.xts().find((o) => o._cmd === "revival_team_invite")?.res, 1);
  assert.equal(b.xts().find((o) => o._cmd === "revival_team_ask")?.leader, "奥拉A");
  b.xt("TeamExtension", "revival_team_join", { leader: "奥拉A" });
  await tick();
  const team = a.xts().find((o) => o._cmd === "revival_team")?.team as Record<string, unknown>;
  assert.deepEqual(team, { key: "奥拉A", leader: "奥拉A", members: ["奥拉A", "奥拉B"] });
  b.xts();
  // The leader into his 小屋: the member is told to go there too (the room the leader is in, not
  // any he names: a stranger's home named is not sent on).
  a.xt("TeamExtension", "revival_team_go", { room: "奥拉B_1_Home" });
  a.join("奥拉A_1_Home");
  await tick();
  a.xt("TeamExtension", "revival_team_go", { room: "奥拉A_1_Home" });
  await tick();
  assert.deepEqual(
    b.xts().filter((o) => o._cmd === "revival_team_go").map((o) => o.room),
    ["奥拉A_1_Home"],
  );
  // The leader's game ends: no team is left of one.
  a.s.close();
  await tick();
  assert.equal(b.xts().filter((o) => o._cmd === "revival_team").at(-1)?.team, null);
});

test("a friend's home: 家园, 小屋 and 动物园, one 足迹 a visit", async () => {
  const { a, b, host } = await twoPlayers();
  // B goes to A's garden, then his 小屋 and his 动物园 (rooms of one visit).
  b.xt("HouseExtension", "62_1", { un: "奥拉A" });
  await tick();
  const info = b.xts().find((o) => o._cmd === "62_1")!;
  assert.equal(info.un, "奥拉A");
  assert.ok(Number(info.hid) > 0);
  // (The rebuilt scenes join a home's room as any other; SocketClient.createAndJoinRoom too.)
  b.join("奥拉A_247_Home");
  await tick();
  b.join(`奥拉A_${info.hid}_Home`);
  await tick();
  b.xt("UserExtension", "cmdCreateAndJoinRoom", { room: "奥拉A_20000_Home" });
  await tick();
  // A comes into his own 小屋: B is there; his own coming is no visit.
  a.xt("UserExtension", "cmdCreateAndJoinRoom", { room: `奥拉A_${info.hid}_Home` });
  await tick();
  a.xt("HouseExtension", "62_1", { un: "奥拉A" });
  a.xt("HouseExtension", "62_3", { userName: "奥拉A" });
  await tick();
  const got = a.xts();
  assert.equal(got.find((o) => o._cmd === "62_1")?.count, 1);
  const visitors = got.find((o) => o._cmd === "62_3")!.visitors as Record<string, unknown>[];
  assert.deepEqual(visitors.map((v) => v.un), ["奥拉B"]);
  // Out and back in at once: the same visit (one an hour), still one line for B.
  b.join("maintown1");
  await tick();
  b.xt("UserExtension", "cmdCreateAndJoinRoom", { room: "奥拉A_20000_Home" });
  await tick();
  a.xt("HouseExtension", "62_3", { userName: "奥拉A" });
  await tick();
  const again = a.xts().find((o) => o._cmd === "62_3")!;
  assert.equal(again.count, 1);
  assert.equal((again.visitors as unknown[]).length, 1);
  // An hour on (the visit's time moved back), out and in again: another visit.
  const idA = (await host.emulator.store.get<{ id: number }>(`user/${encodeURIComponent("奥拉A")}`))!.id;
  const kept = (await host.emulator.store.get<{ count: number; recent: [number, number][] }>(`visits/${idA}`))!;
  kept.recent = kept.recent.map(([id, t]) => [id, t - 61 * 60 * 1000]);
  await host.emulator.store.set(`visits/${idA}`, kept);
  b.join("maintown1");
  await tick();
  b.xt("UserExtension", "cmdCreateAndJoinRoom", { room: "奥拉A_20000_Home" });
  await tick();
  a.xt("HouseExtension", "62_3", { userName: "奥拉A" });
  await tick();
  assert.equal(a.xts().find((o) => o._cmd === "62_3")!.count, 2);
});

test("the 家园's 留言板 and bar between two players; 我的荣誉", async () => {
  const { a, b } = await twoPlayers();
  // B writes on A's board; A reads it, sets his 寄语, takes it off.
  b.xt("HouseExtension", "62_14", { un: "奥拉A", content: "你好呀！", type: 3 });
  const left = (await b.wait("62_14"))!;
  assert.equal(left.suc, true);
  a.xt("HouseExtension", "62_12", { un: "奥拉A" });
  const first = (await a.wait("62_12"))!;
  assert.equal(first.recordCount, 1);
  const msg = (first.msg as Record<string, unknown>[])[0];
  assert.equal(msg.content, "你好呀！");
  assert.equal(msg.dd, "奥拉B");
  assert.equal(msg.type, 3);
  a.xt("HouseExtension", "62_11", { msg: "欢迎来我家玩" });
  assert.equal((await a.wait("62_11"))?.suc, true);
  b.xt("HouseExtension", "62_12", { un: "奥拉A" });
  assert.equal((await b.wait("62_12"))?.main, "欢迎来我家玩");
  // A 举报 once (not one's own), and B cannot take A's messages off.
  a.xt("HouseExtension", "62_16", { un: "奥拉A", id: left.id });
  assert.equal((await a.wait("62_16"))?.suc, true);
  a.xt("HouseExtension", "62_16", { un: "奥拉A", id: left.id });
  assert.equal((await a.wait("62_16"))?.suc, false);
  b.xt("HouseExtension", "62_15", { id: left.id });
  assert.equal((await b.wait("62_15"))?.suc, false);
  a.xt("HouseExtension", "62_15", { id: left.id });
  assert.equal((await a.wait("62_15"))?.suc, true);
  a.xt("HouseExtension", "62_13", { un: "奥拉A", page: 1 });
  assert.deepEqual((await a.wait("62_13"))?.msg, []);
  // Friends: the bar lists both, by 徽章分数; A's figures.
  a.xt("BuddyManagerExtension", "revival_friend_add", { name: "奥拉B" });
  const ask = (await b.wait("revival_friend_ask"))!;
  b.xt("BuddyManagerExtension", "revival_friend_answer", { id: ask.id, ok: true });
  await b.wait("revival_friend_answer");
  b.xt("SundriesExtension", "revival_gardenbar", { un: "奥拉A" });
  const bar = (await b.wait("revival_gardenbar"))!;
  assert.equal(bar.un, "奥拉A");
  assert.equal(bar.friends, 1);
  assert.deepEqual((bar.list as Record<string, unknown>[]).map((x) => x.un).sort(), ["奥拉A", "奥拉B"]);
  // 我的荣誉: A's honours seen by B (the panel's first page).
  b.xt("AchievementExtension", "76_7", { un: "奥拉A", idlist: "0,1,2,145" });
  const h = (await b.wait("76_7"))!;
  assert.equal(h.nn, "奥拉A");
  assert.match(String(h.page), /^0=0,1=(-1|\d+),2=\d+,145=(-1|0)$/);
  assert.equal(String(h.honor).split(",").length, 4);
  // 勋章: A's, as B's badge panel asks for them.
  b.xt("SundriesExtension", "70-1", { un: "奥拉A" });
  const got = (await b.wait("70-1"))!.b as { bi: number; gd: number }[];
  assert.ok(Array.isArray(got));
  for (const x of got) assert.ok([2, 3, 4, 5, 7].includes(x.bi));
});

test("念之塔: the seals opened, a chest a day, 小念's egg once 念 is beaten", async () => {
  const { a } = await twoPlayers(true);
  a.xt("MentalHallExtension", "98_2");
  assert.equal((await a.wait("98_2"))?.result, "0,0,0,0");
  // Not without its guardian beaten there (wins.ts: the session's fights).
  a.xt("MentalHallExtension", "98_1", { type: 17 });
  assert.equal((await a.wait("98_1"))?.result, 0);
  const scenes: Record<number, string> = { 17: "thinktowerofwater", 18: "thinktoweroffire", 19: "thinktowerofice", 20: "thinktowerofthunder" };
  for (const type of [17, 18, 19, 20]) {
    recordWin(a.s, 10000 + type, scenes[type]);
    a.xt("MentalHallExtension", "98_1", { type });
    assert.equal((await a.wait("98_1"))?.result, 1);
  }
  a.xt("MentalHallExtension", "98_2");
  assert.equal((await a.wait("98_2"))?.result, "1,1,1,1");
  a.xt("MentalHallExtension", "98_3", { type: 17 });
  const chest = (await a.wait("98_3"))!.bn as Record<string, unknown>[];
  assert.deepEqual(chest.map((b) => b.type), [100, 101]);
  a.xt("MentalHallExtension", "98_3", { type: 17 });
  assert.deepEqual((await a.wait("98_3"))?.bn, [], "once a day");
  // 小念: not before 念 is beaten, then once.
  a.xt("SundriesExtension", "70_45", { race: 602 });
  assert.equal((await a.wait("70_45"))?.suc, false);
  recordWin(a.s, 20605, "thinktowerofnian");
  a.xt("MentalHallExtension", "98_1", { type: 21 });
  await a.wait("98_1");
  a.xt("SundriesExtension", "70_46", { race: 602 });
  assert.equal((await a.wait("70_46"))?.has, false);
  a.xt("SundriesExtension", "70_45", { race: 602 });
  assert.equal((await a.wait("70_45"))?.suc, true);
  // An egg (the scene: "亚比蛋" 602), into the 亚比孵化器.
  a.xt("PetEggExtension", "1=1");
  assert.ok(((await a.wait("1=1"))!.es as { ri: number }[]).some((e) => e.ri === 602));
  a.xt("SundriesExtension", "70_46", { race: 602 });
  assert.equal((await a.wait("70_46"))?.has, true);
  a.xt("SundriesExtension", "70_45", { race: 602 });
  assert.equal((await a.wait("70_45"))?.suc, false);
});

test("the live records: one object a key, written through, the least used let go", async () => {
  const inner = new MemoryStore();
  const live = new LiveRecordStore(inner, ["user/"], 2);
  await inner.set("user/a", { n: 1 });
  const [x, y] = await Promise.all([live.get<{ n: number }>("user/a"), live.get<{ n: number }>("user/a")]);
  assert.equal(x, y);
  x!.n = 2;
  await live.set("user/a", x);
  assert.deepEqual(await inner.get("user/a"), { n: 2 });
  // Not kept: a copy each time.
  await live.set("meta/x", { n: 1 });
  assert.notEqual(await live.get("meta/x"), await live.get("meta/x"));
  await live.set("user/b", { n: 1 });
  await live.set("user/c", { n: 1 });
  assert.notEqual(await live.get("user/a"), x, "let go, read again");
  await live.delete("user/c");
  assert.equal(await live.get("user/c"), undefined);
});

test("the live records: a write that fails leaves the last saved state, not a record never saved", async () => {
  const inner = new MemoryStore();
  let fail = 0;
  const flaky: typeof inner = Object.assign(Object.create(inner), {
    set: async (k: string, v: unknown) => {
      if (fail > 0) {
        fail--;
        throw new Error("disk full");
      }
      return inner.set(k, v);
    },
    // A record already made JSON (LiveRecordStore measures it so): the same disk.
    setText: async (k: string, json: string) => {
      if (fail > 0) {
        fail--;
        throw new Error("disk full");
      }
      return inner.setText(k, json);
    },
  });
  const logs: string[] = [];
  const live = new LiveRecordStore(flaky, ["user/"], 10, () => true, 200, (m) => logs.push(m));
  await live.set("user/a", { n: 1 });
  const a = (await live.get<{ n: number }>("user/a"))!;
  // One failure is retried.
  fail = 1;
  a.n = 2;
  await live.set("user/a", a);
  assert.deepEqual(await inner.get("user/a"), { n: 2 });
  // Failing for good: the live copy goes, the next get reads what was last saved.
  fail = 5;
  a.n = 3;
  await assert.rejects(live.set("user/a", a), /disk full/);
  assert.deepEqual(await live.get("user/a"), { n: 2 });
  assert.match(logs.at(-1)!, /user\/a failed/);
  // Over the size limit: not written either.
  const big = (await live.get<{ n: number; pad?: string }>("user/a"))!;
  big.pad = "x".repeat(300);
  await assert.rejects(live.set("user/a", big), /over 200 bytes/);
  assert.deepEqual(await live.get("user/a"), { n: 2 });
});

test("a mod's team events go to the other members", async () => {
  const { a, b } = await twoPlayers();
  a.xt("TeamExtension", "revival_team_invite", { name: "奥拉B" });
  await tick();
  b.xt("TeamExtension", "revival_team_join", { leader: "奥拉A" });
  await tick();
  a.xts();
  b.xts();
  a.xt("TeamExtension", "revival_team_mod", { mod: "story", ver: "1.0", event: "door", data: '{"open":true}' });
  await tick();
  assert.deepEqual(b.xts().find((o) => o._cmd === "revival_team_mod"), { _cmd: "revival_team_mod", from: "奥拉A", mod: "story", ver: "1.0", event: "door", data: '{"open":true}' });
  assert.equal(a.xts().some((o) => o._cmd === "revival_team_mod"), false, "not to oneself");
  // The leader goes into a room of the mod: the member is told to follow there.
  a.join("sandboxroom|%E5%A5%A5%E6%8B%89A|story|1.0|hall");
  await tick();
  a.xt("TeamExtension", "revival_team_go", { room: "sandboxroom|%E5%A5%A5%E6%8B%89A|story|1.0|hall" });
  await tick();
  assert.equal(b.xts().find((o) => o._cmd === "revival_team_go")?.room, "sandboxroom|%E5%A5%A5%E6%8B%89A|story|1.0|hall");
});

test("no joining a team uninvited; one login a connection; rooms a client names are bounded", async () => {
  const { a, b } = await twoPlayers();
  // B asks to join A, who has not invited him.
  a.xt("TeamExtension", "revival_team_make");
  await tick();
  b.xt("TeamExtension", "revival_team_join", { leader: "奥拉A" });
  await tick();
  assert.equal(b.xts().find((o) => o._cmd === "revival_team")?.team, null);
  a.xts();
  a.xt("TeamExtension", "revival_team");
  await tick();
  assert.deepEqual((a.xts().find((o) => o._cmd === "revival_team")?.team as Record<string, unknown>).members, ["奥拉A"]);
  // An invitation, answered twice: one team of two.
  a.xt("TeamExtension", "revival_team_invite", { name: "奥拉B" });
  await tick();
  b.xt("TeamExtension", "revival_team_join", { leader: "奥拉A" });
  b.xt("TeamExtension", "revival_team_join", { leader: "奥拉A" });
  await tick();
  a.xts();
  a.xt("TeamExtension", "revival_team");
  await tick();
  assert.deepEqual((a.xts().find((o) => o._cmd === "revival_team")?.team as Record<string, unknown>).members, ["奥拉A", "奥拉B"]);
  // A second login on B's connection is not answered; B stays B.
  b.login("奥拉A", "pass-a");
  await tick(60);
  assert.equal(b.xts().some((o) => o._cmd === "logOK"), false);
  // A room's name longer than ROOM_NAME_MAX (500 characters): refused.
  b.join("x".repeat(600));
  await tick();
  assert.equal(b.frames().some((f) => f.handler === 0 && f.action === Down.joinOK), false);
});

/** Both get a 亚比 (the 工具箱). */
async function pets(a: Client, b: Client, level = 30) {
  for (const c of [a, b]) c.xt("SundriesExtension", "revival_toolbox", { raceId: 1, level });
  assert.ok(await a.wait("revival_toolbox"));
  assert.ok(await b.wait("revival_toolbox"));
}

/** A whole duel, each choosing his first skill every turn. */
async function duel(a: Client, b: Client) {
  a.xt("PocketMonsterExtension", "revival_duel_invite", { name: "奥拉B" });
  assert.equal((await a.wait("revival_duel_invite"))?.res, 1);
  assert.equal((await b.wait("revival_duel_ask"))?.from, "奥拉A");
  b.xt("PocketMonsterExtension", "revival_duel_answer", { from: "奥拉A", ok: true });
  const join = [(await a.wait("2303"))!, (await b.wait("2303"))!];
  assert.deepEqual(join.map((j) => (j.pvp as Record<string, unknown>).vs), ["奥拉B", "奥拉A"]);
  // Each sees his own 亚比 as slot 0.
  const mine = (j: Record<string, unknown>) => (j.pmmList as { battleView: { slotId: number; pmmId: number } }[]).find((v) => v.battleView.slotId === 0)!.battleView.pmmId;
  assert.notEqual(mine(join[0]), mine(join[1]));
  for (let turn = 0; turn < 60; turn++) {
    a.xt("PocketMonsterExtension", "1401", { skillId: 0 });
    b.xt("PocketMonsterExtension", "1401", { skillId: 0 });
    const [ea, eb] = [await a.wait("2403", 300), await b.wait("2403", 300)];
    if (ea || eb) return [ea ?? (await a.wait("2403")), eb ?? (await b.wait("2403"))];
    a.xts();
    b.xts();
  }
  throw new Error("the duel did not end");
}
type Client = ReturnType<ReturnType<typeof server>["connect"]>;

test("亚比对战: an invitation, turns both choose, one wins; nothing of theirs changes", async () => {
  const { a, b, host } = await twoPlayers(true);
  await pets(a, b);
  const before = JSON.stringify((await host.emulator.store.get<{ pets: unknown[] }>(`user/${encodeURIComponent("奥拉A")}`))!.pets);
  const [ea, eb] = await duel(a, b);
  assert.equal(ea!.pvp, true);
  assert.notEqual(ea!.isWin, eb!.isWin, "one wins");
  const after = JSON.stringify((await host.emulator.store.get<{ pets: unknown[] }>(`user/${encodeURIComponent("奥拉A")}`))!.pets);
  assert.equal(after, before, "a 切磋: the 亚比 as they were");
  // Over: a new fight may start.
  a.xt("PocketMonsterExtension", "revival_duel_invite", { name: "奥拉B" });
  assert.equal((await a.wait("revival_duel_invite"))?.res, 0, "asked again too soon");
});

test("亚比对战: one waits (1406) while the other's skill acts; the turn goes on", async () => {
  const { a, b } = await twoPlayers(true);
  await pets(a, b);
  a.xt("PocketMonsterExtension", "revival_duel_invite", { name: "奥拉B" });
  await a.wait("revival_duel_invite");
  await b.wait("revival_duel_ask");
  b.xt("PocketMonsterExtension", "revival_duel_answer", { from: "奥拉A", ok: true });
  await a.wait("2401");
  await b.wait("2401");
  a.xts();
  b.xts();
  a.xt("PocketMonsterExtension", "1406", { isAuto: true });
  b.xt("PocketMonsterExtension", "1401", { skillId: 0 });
  assert.ok(await a.wait("2402"), "the next turn");
  const bs = b.xts();
  const acts = bs.filter((o) => o._cmd === "2411");
  assert.equal(acts.length, 1, "only B's 亚比 acted");
});

test("亚比对战: giving up, and asking someone in another room", async () => {
  const { a, b } = await twoPlayers(true);
  await pets(a, b);
  a.xt("PocketMonsterExtension", "revival_duel_invite", { name: "奥拉B" });
  await a.wait("revival_duel_invite");
  await b.wait("revival_duel_ask");
  b.xt("PocketMonsterExtension", "revival_duel_answer", { from: "奥拉A", ok: true });
  await a.wait("2401");
  await b.wait("2401");
  b.xt("PocketMonsterExtension", "1404");
  assert.equal((await b.wait("2414"))?.isEscape, true);
  assert.equal((await a.wait("2403"))?.isWin, true);
  b.join("maintown2");
  await tick();
  a.xt("PocketMonsterExtension", "revival_duel_invite", { name: "奥拉B" });
  const r = await a.wait("revival_duel_invite");
  assert.equal(r?.res, 0, String(r?.msg));
  assert.match(String(r?.msg), /同一个地方/);
});

test("no team battles: the leader's boss fight is his alone", async () => {
  const { a, b } = await twoPlayers(true);
  await pets(a, b, 100);
  await team(a, b);
  // A boss (a 兔小子 at a 守护者's level): A fights it, B is not taken along.
  a.xt("PetExtension", "54_16", { raceId: "10001", index: 0 });
  assert.ok(await a.wait("2303"));
  assert.equal(await b.wait("2303", 300), undefined);
  assert.equal(await b.wait("2421", 50), undefined);
  // B, in the same room, starts his own fight meanwhile.
  b.xt("PetExtension", "54_16", { raceId: "10001", index: 0 });
  assert.ok(await b.wait("2303"));
});

test("a save without a password is not anyone's; records of players in the game stay live", async () => {
  const srv = server();
  // A save copied in, no password in it.
  await srv.store.set(`user/${encodeURIComponent("旧奥拉")}`, { id: 20001, name: "旧奥拉", avatar: "" });
  const c = srv.connect();
  c.login("旧奥拉", "anything");
  assert.ok(await c.wait(`sys:${Down.logKO}`), "refused");
  // Pinned keys are not let go.
  const inner = new MemoryStore();
  const live = new LiveRecordStore(inner, ["user/"], 1, (k) => k === "user/a");
  await inner.set("user/a", { n: 1 });
  const a = await live.get("user/a");
  await live.set("user/b", { n: 2 });
  assert.equal(await live.get("user/a"), a);
});

/** A and B in a team, A the leader. */
test("rooms of one's own: a 副本's and a 沙盒's are their owner's (and his team's); a home's variables are its owner's", async () => {
  const { a, b, host } = await twoPlayers(true);
  const joined = (c: Client) => {
    const f = c.frames().filter((x) => x.handler === 0);
    return f.some((x) => x.action === Down.joinOK) ? "ok" : f.some((x) => x.action === Down.joinKO) ? "ko" : "none";
  };
  const roomOf = (name: string) => [...host.world.rooms.values()].find((r) => [...r.members].some((m) => host.world.player(m)?.name === name))?.name;
  const modRoom = `sandboxroom|${encodeURIComponent("奥拉A")}|mod|1|r1`;
  for (const room of ["fbaixi1@奥拉A", "sandboxroom_奥拉A", modRoom]) {
    b.join(room);
    await tick();
    assert.equal(joined(b), "ko", room);
    assert.equal(roomOf("奥拉B"), "maintown1", "he stays where he was");
  }
  b.join("sandboxroom_奥拉B");
  await tick();
  assert.equal(joined(b), "ok", "his own 沙盒");
  // In A's team: the team's rooms (its key; a mod room of one of its members).
  await team(a, b);
  for (const room of ["fbaixi1@奥拉A", modRoom]) {
    b.join(room);
    await tick();
    assert.equal(joined(b), "ok", room);
  }
  // A home is anyone's to visit; its variables are its owner's only.
  const rvar = (c: Client, value: string) =>
    c.send(clientPayload(0, Up.SetRvars, 1).bool(false).i16(1).utf("furnitureAction").char("s").utf(value).bool(false).bool(false).body());
  a.join("奥拉A_1_Home");
  b.join("奥拉A_1_Home");
  await tick();
  a.frames();
  b.frames();
  rvar(b, "visitor");
  await tick();
  assert.equal(a.frames().some((f) => f.handler === 0 && f.action === Down.rVarsUpdate), false, "a visitor's is not taken");
  rvar(a, "owner");
  await tick();
  assert.equal(b.frames().some((f) => f.handler === 0 && f.action === Down.rVarsUpdate), true, "the owner's is");
  // A home's cmdCreateAndJoinRoom is a join as any: a few at once, then once a second.
  await tick(1100);
  b.frames();
  for (let i = 0; i < 30; i++) b.xt("UserExtension", "cmdCreateAndJoinRoom", { room: i % 2 ? "奥拉A_1_Home" : "maintown1" });
  await tick(50);
  const oks = b.frames().filter((f) => f.handler === 0 && f.action === Down.joinOK).length;
  assert.ok(oks <= 9, `${oks} joins at once`);
});

async function team(a: Client, b: Client) {
  a.xt("TeamExtension", "revival_team_invite", { name: "奥拉B" });
  await b.wait("revival_team_ask");
  b.xt("TeamExtension", "revival_team_join", { leader: "奥拉A" });
  await a.wait("revival_team");
  await b.wait("revival_team");
}

test("副本 and 时空隧道 in a team: the team's rooms, the leader takes it in, its steps reach the others", async () => {
  const { a, b, host } = await twoPlayers(true);
  await team(a, b);
  await tick();
  b.xts();
  // The steps of the team's 副本 (TeamSynchronizedClient's sendObject) reach the others in its room;
  // in a scene nothing is passed on.
  const step = () => a.send(clientPayload(0, Up.AsObj, 1).utf("<dataObj><var n='what' t='s'>fb_team_service</var></dataObj>").body());
  a.frames();
  b.frames();
  step();
  await tick();
  assert.equal(b.frames().filter((f) => f.handler === 0 && f.action === Down.dataObj).length, 0, "not in a scene");
  a.join("fbaixi9@奥拉A");
  b.join("fbaixi9@奥拉A");
  await tick();
  a.frames();
  b.frames();
  step();
  await tick();
  assert.equal(b.frames().filter((f) => f.handler === 0 && f.action === Down.dataObj).length, 1);
  // The leader takes the team in: both have the run.
  a.xt("FBExtension", "fb_1", { id: 0, name: "fbaixi", lv: 0 });
  assert.equal((await a.wait("fb_1"))?.succ, true);
  const run = async (name: string) => (await host.emulator.store.get<{ fb?: { cur?: { name: string } } }>(`user/${encodeURIComponent(name)}`))?.fb?.cur?.name;
  assert.deepEqual([await run("奥拉A"), await run("奥拉B")], ["fbaixi", "fbaixi"]);
  // Into the team's room ("<room>@<key>"): the member is sent after him; a room of one's own is not followed.
  a.join("fbaixi1@奥拉A");
  a.xt("TeamExtension", "revival_team_go", { room: "fbaixi1@奥拉A", fb: "fbaixi" });
  assert.deepEqual(await b.wait("revival_team_go"), { _cmd: "revival_team_go", room: "fbaixi1@奥拉A", leader: "奥拉A", fb: "fbaixi" });
  a.join("fbaixi1@someone");
  a.xt("TeamExtension", "revival_team_go", { room: "fbaixi1@someone" });
  assert.equal(await b.wait("revival_team_go", 300), undefined);
  // The team tunnel is the leader's: what the member asks is the leader's floor.
  a.xt("TeamTowerExtension", "56_2_t", { fl: 1 });
  const floor = (await a.wait("56_2_t"))!;
  b.xt("TeamTowerExtension", "56_6_t");
  assert.deepEqual((await b.wait("56_6_t"))!.en, floor.en);
});

test("存档 on a shared server: export one 奥拉, import a page's file of several into another", async () => {
  const { a, b, host } = await twoPlayers();
  // A has friends here (the server's alone) and 晶币.
  a.xt("BuddyManagerExtension", "revival_friend_add", { name: "奥拉B" });
  const ask = (await b.wait("revival_friend_ask"))!;
  b.xt("BuddyManagerExtension", "revival_friend_answer", { id: ask.id, ok: true });
  await a.wait("revival_friend_added");
  const keyA = `user/${encodeURIComponent("奥拉A")}`;
  const recA = (await host.emulator.store.get<Record<string, unknown>>(keyA))!;
  recA.score = 4321;
  await host.emulator.store.set(keyA, recA);
  // Exported: the page's format, the record without the password and the friends.
  const out = await host.exportSave("奥拉A", "pass-a");
  assert.equal(out.error, undefined);
  const file = out.save!;
  assert.equal(file.format, "aola-revival-save");
  assert.equal(file.version, 1);
  const rec = file.data[keyA] as Record<string, unknown>;
  assert.equal(rec.score, 4321);
  assert.equal(rec.pass, undefined);
  assert.equal(rec.friends, undefined);
  assert.equal(file.data[`uid/${rec.id}`], "奥拉A");
  assert.equal(file.data["meta/nextUserId"], rec.id);
  assert.equal((await host.exportSave("奥拉A", "wrong")).error, "名字或密码不对哦。");
  // A page's file (单机模式): two 奥拉 and the page's boards.
  const page = {
    format: "aola-revival-save",
    version: 1,
    data: {
      [`user/${encodeURIComponent("小奥拉")}`]: { id: 10001, name: "小奥拉", score: 777, pets: [{ id: 1, race: 1, level: 30 }, "junk"], nextPetId: 0, items: "bad" },
      [`user/${encodeURIComponent("小花")}`]: { id: 10002, name: "小花", score: 5 },
      "parkour/board": [],
      "meta/nextUserId": 10002,
    },
  };
  const many = await host.importSave("奥拉B", "pass-b", page);
  assert.deepEqual(many.names?.sort(), ["小奥拉", "小花"].sort(), "which one, asked");
  assert.match(String((await host.importSave("奥拉B", "wrong", page, "小奥拉")).error), /密码/);
  assert.equal(b.s.closed, false);
  const friendsB = ((await host.emulator.store.get<Record<string, unknown>>(`user/${encodeURIComponent("奥拉B")}`))!.friends as number[]).slice();
  const idB = (await host.emulator.store.get<{ id: number }>(`user/${encodeURIComponent("奥拉B")}`))!.id;
  assert.deepEqual(await host.importSave("奥拉B", "pass-b", page, "小奥拉"), {});
  // B's game ended; his 奥拉 has the file's game, and stays his here (id, name, password, friends).
  assert.equal(b.s.closed, true);
  const got = (await host.emulator.store.get<Record<string, unknown>>(`user/${encodeURIComponent("奥拉B")}`))!;
  assert.equal(got.score, 777);
  assert.equal(got.id, idB);
  assert.equal(got.name, "奥拉B");
  assert.ok(got.pass);
  assert.deepEqual(got.friends, friendsB);
  assert.deepEqual((got.pets as { id: number }[]).map((p) => p.id), [1], "not a 亚比: left out");
  assert.equal(got.nextPetId, 1, "the 亚比 counter not behind its 亚比");
  assert.equal(typeof got.items, "object", "a field of the wrong kind: dropped (the default)");
  // A's own export goes back in too (one file, either way).
  assert.deepEqual(await host.importSave("奥拉A", "pass-a", file), {});
  assert.equal((await host.emulator.store.get<Record<string, unknown>>(keyA))!.score, 4321);
});

test("存档: imports closed with the 工具箱; a name locked after wrong passwords", async () => {
  const store = new MemoryStore();
  const host = createGameHost({ store, loadJson: async () => undefined, accounts: { required: true, register: true }, toolbox: false });
  const c = (() => {
    const out: Uint8Array[] = [];
    const s = host.attach({ remote: "t", send: (x) => out.push(x), close: () => {} });
    let pn = -1;
    return (payload: Uint8Array) => {
      pn = nextPacketNum(pn);
      s.receive(encodeClientFrame(pn, payload));
    };
  })();
  assert.equal(await host.register("奥拉C", "pass-c"), null);
  c(clientPayload(0, Up.Login, -1).utf("aola").utf("奥拉C").utf("pass-c").body());
  for (let i = 0; i < 50 && !(await store.get(`user/${encodeURIComponent("奥拉C")}`)); i++) await tick(10);
  const file = (await host.exportSave("奥拉C", "pass-c")).save!;
  assert.ok(file, "export stays open");
  assert.match(String((await host.importSave("奥拉C", "pass-c", file)).error), /没有打开导入存档/);
  for (let i = 0; i < 5; i++) assert.equal((await host.exportSave("奥拉C", "nope")).error, "名字或密码不对哦。");
  assert.equal((await host.exportSave("奥拉C", "pass-c")).error, "密码错了太多次，请过一分钟再试。", "locked, the right one too");
});

test("存档: an imported 亚比 is rebuilt from its known fields; the lock is a client's, not everyone's", async () => {
  const { host } = await twoPlayers();
  const file = {
    format: "aola-revival-save",
    version: 1,
    data: {
      [`user/${encodeURIComponent("某人")}`]: {
        name: "某人",
        pets: [{ id: 5, race: 1, level: 1000, exp: "lots", hp: 10, skills: "bad", iv: [1, 2], ev: null, extra: { x: 1 } }, { id: 5, race: 2, level: 3 }],
        storage: [{ id: 9, race: 3, level: 4, skills: [{ id: 1, pp: 99, max: 10 }, "x"] }],
        items: { "2": { "1": 3, "2": "many" }, "9": 5 },
      },
    },
  };
  assert.deepEqual(await host.importSave("奥拉A", "pass-a", file), {});
  const got = (await host.emulator.store.get<{ pets: Record<string, unknown>[]; storage: Record<string, unknown>[]; items: Record<string, unknown> }>(`user/${encodeURIComponent("奥拉A")}`))!;
  assert.equal(got.pets.length, 1, "one 亚比 an id");
  assert.deepEqual([got.pets[0].level, got.pets[0].exp, got.pets[0].skills, got.pets[0].extra], [100, 0, [], undefined]);
  assert.deepEqual(got.storage[0].skills, [{ id: 1, name: "", pp: 10, max: 10 }]);
  assert.equal((got.items["2"] as Record<string, number>)["1"], 3);
  assert.equal((got.items["2"] as Record<string, unknown>)["2"], undefined);
  // Five wrong from one address lock that one; the player from his own goes on.
  for (let i = 0; i < 5; i++) await host.exportSave("奥拉A", "nope", "ws client-a");
  assert.equal((await host.exportSave("奥拉A", "pass-a", "ws client-a")).error, "密码错了太多次，请过一分钟再试。");
  assert.equal((await host.exportSave("奥拉A", "pass-a", "ws client-b")).error, undefined);
});

test("review: made-up rooms go when empty; chat is bounded; a client cannot catch any species or get one by addPM", async () => {
  const { a, b, host } = await twoPlayers(true);
  // Rooms one client names, one after another: each goes when he leaves it, so the table does
  // not fill; past a few at once his joins are dropped (RATES.joinRoom), and the other player's go on.
  for (let i = 0; i < 200; i++) a.join(`junk${i}`);
  await tick(50);
  assert.ok(host.world.rooms.size < 20, `rooms standing: ${host.world.rooms.size}`);
  assert.ok([...host.world.rooms.keys()].filter((n) => n.startsWith("junk")).length <= 1);
  b.join("maintown2");
  await tick();
  assert.equal(b.xts().some((o) => o._cmd === `sys:${Down.joinKO}`), false, "others still join");
  // Chat: a line too long, or two at once, is not sent on (his next join once a second has passed).
  await tick(1100);
  a.join("maintown2");
  await tick();
  a.frames();
  b.frames();
  const say = (t: string) => a.send(clientPayload(0, Up.PubMsg, 1).utf(t).body());
  say("x".repeat(400));
  say("你好");
  say("再见");
  await tick();
  const chats = b.frames().filter((f) => f.handler === 0 && f.action === Down.pubMsg).length;
  assert.equal(chats, 1, "one short line of the three");
  // The 工具箱 closed: addPM gives only a starter to a player with none; a wild fight is at the
  // room's levels and only its own species is catchable.
  const srv = server(true);
  const closed = createGameHost({ store: srv.store, loadJson: tables, accounts: { required: true, register: true }, toolbox: false });
  const c = (() => {
    const out: Uint8Array[] = [];
    const s = closed.attach({ remote: "t", send: (x) => out.push(x), close: () => {} });
    let pn = -1;
    return { send: (payload: Uint8Array) => (pn = nextPacketNum(pn), s.receive(encodeClientFrame(pn, payload))) };
  })();
  assert.equal(await closed.register("奥拉Z", "pass-z"), null);
  c.send(clientPayload(0, Up.Login, -1).utf("aola").utf("奥拉Z").utf("pass-z").body());
  for (let i = 0; i < 100 && !closed.world.online("奥拉Z"); i++) await tick(10);
  c.send(clientPayload(0, Up.JoinRoom, -1).utf("maintown1").u8(49).i32(-1).u8(48).utf("").body());
  const xt = (ext: number, cmd: string, params: Record<string, unknown>) => c.send(clientPayload(1, Up.XtReq, 1).i16(ext).utf(cmd).raw(amf3Encode(params)).body());
  xt(13, "1201", { raceId: 1101, level: 100 });
  xt(13, "1201", { raceId: 7, level: 5 });
  await tick(100);
  const rec = (await srv.store.get<{ pets: { race: number; level: number }[] }>(`user/${encodeURIComponent("奥拉Z")}`))!;
  assert.deepEqual(rec.pets.map((p) => [p.race, p.level]), [[7, 5]], "the starter only");
});

test("亚比对战: 威吓 sends the other player's 亚比 back for another; 束缚 keeps a 亚比 in", async () => {
  const { a, b, host } = await twoPlayers(true);
  await pets(a, b);
  await pets(a, b);
  // A's first 亚比 knows 威吓 alone, B's 角斗 (束缚对方单体，禁止对方替换亚比) alone.
  for (const [who, skill] of [["奥拉A", 1079], ["奥拉B", 1109]] as const) {
    const key = `user/${encodeURIComponent(who)}`;
    const rec = (await host.emulator.store.get<{ pets: { skills: unknown[] }[] }>(key))!;
    rec.pets[0].skills = [{ id: skill, name: "", pp: 20, max: 20 }];
    await host.emulator.store.set(key, rec);
  }
  a.xt("PocketMonsterExtension", "revival_duel_invite", { name: "奥拉B" });
  await a.wait("revival_duel_invite");
  await b.wait("revival_duel_ask");
  b.xt("PocketMonsterExtension", "revival_duel_answer", { from: "奥拉A", ok: true });
  const join = (await b.wait("2303"))!;
  const firstB = (join.pmmList as { battleView: { slotId: number; pms: string } }[]).find((v) => v.battleView.slotId === 0)!.battleView.pms.split("#")[0];
  await a.wait("2401");
  a.xts();
  b.xts();
  a.xt("PocketMonsterExtension", "1401", { skillId: 1079 });
  b.xt("PocketMonsterExtension", "1401", { skillId: 1109 });
  assert.ok(await a.wait("2402"), "the next turn");
  const bs = b.xts();
  const out = bs.find((o) => o._cmd === "2413" && !(o.extInfo as Record<string, unknown>).foe);
  assert.ok(out, "B's 亚比 was sent back");
  assert.match(String((out!.extInfo as Record<string, unknown>).desc), /强制替换/);
  const now = ((out!.playerInfo as { battleView: { pmList: { pmSView: { id?: number } }[]; pms: string } }).battleView.pms).split("#")[0];
  assert.notEqual(now, firstB, "another 亚比 came out");
  assert.ok(a.xts().some((o) => o._cmd === "2413" && (o.extInfo as Record<string, unknown>).foe), "A sees B's next 亚比");
  // A's 亚比 is bound by 角斗: it cannot be switched out.
  const recA = (await host.emulator.store.get<{ pets: { id: number }[] }>(`user/${encodeURIComponent("奥拉A")}`))!;
  a.xt("PocketMonsterExtension", "1403", { pmId: recA.pets[1].id });
  const refused = await a.wait("2413");
  assert.equal((refused!.extInfo as Record<string, unknown>).refused, true);
  assert.match(String((refused!.extInfo as Record<string, unknown>).desc), /无法替换/);
  // Over (its timer would go on).
  b.xt("PocketMonsterExtension", "1404");
  assert.ok(await a.wait("2403"));
});

test("亚比对战: a 亚比 with no PP left does nothing that turn (no 挣扎); both are told", async () => {
  const { a, b, host } = await twoPlayers(true);
  // A: a 鱼龙 (Lv5) with one skill of 5 PP; B: a 噬心黑龙 (Lv50) whose first skill is 昏暗 (no damage).
  a.xt("SundriesExtension", "revival_toolbox", { raceId: 403, level: 5 });
  b.xt("SundriesExtension", "revival_toolbox", { raceId: 2412, level: 50 });
  assert.ok(await a.wait("revival_toolbox"));
  assert.ok(await b.wait("revival_toolbox"));
  // 如雨露千针 (单体, 5 PP), not its own 千杀水翔: that one hits the whole field, the 鱼龙 too, and
  // on a bad roll it fell by its own hand on the 5th use, before any turn without PP.
  const keyA = `user/${encodeURIComponent("奥拉A")}`;
  const recA = (await host.emulator.store.get<{ pets: { skills: unknown[] }[] }>(keyA))!;
  recA.pets[0].skills = [{ id: 11010, name: "", pp: 5, max: 5 }];
  await host.emulator.store.set(keyA, recA);
  a.xt("PocketMonsterExtension", "revival_duel_invite", { name: "奥拉B" });
  await a.wait("revival_duel_invite");
  await b.wait("revival_duel_ask");
  b.xt("PocketMonsterExtension", "revival_duel_answer", { from: "奥拉A", ok: true });
  await a.wait("2401");
  await b.wait("2401");
  let told: Record<string, unknown>[] = [];
  for (let turn = 0; turn < 8 && !told.length; turn++) {
    a.xts();
    b.xts();
    a.xt("PocketMonsterExtension", "1401", { skillId: 0 });
    b.xt("PocketMonsterExtension", "1401", { skillId: 0 });
    assert.ok(await a.wait("2402"), "the next turn");
    const [as, bs] = [a.xts(), b.xts()];
    told = [as, bs].map((seen) => seen.find((o) => o._cmd === "2421" && /技能次数用完了，什么也没有做/.test(String(o.desc)))).filter((o): o is Record<string, unknown> => !!o);
    if (told.length) {
      assert.equal(told.length, 2, "both are told");
      assert.equal(turn, 5, "after its 5 uses");
      const skills = bs.filter((o) => o._cmd === "2411");
      assert.equal(skills.length, 1, "only B's 亚比 acted");
      assert.equal(skills[0].name, "昏暗");
    }
  }
  b.xt("PocketMonsterExtension", "1404");
  assert.ok(await a.wait("2403"), "over");
  assert.equal(told.length, 2);
});

test("亚比对战: 究极变身 and 超奥义 for either player, each screen told whose (its films on the far side too)", async () => {
  const { a, b } = await twoPlayers(true);
  // A: 乾坤修罗神 (超奥义 修罗奥魂诀); B: 神照修罗王 (究极, 三阶: at once).
  a.xt("SundriesExtension", "revival_toolbox", { raceId: 2590, level: 100 });
  b.xt("SundriesExtension", "revival_toolbox", { raceId: 2160, level: 100 });
  assert.ok(await a.wait("revival_toolbox"));
  assert.ok(await b.wait("revival_toolbox"));
  a.xt("PocketMonsterExtension", "revival_duel_invite", { name: "奥拉B" });
  await a.wait("revival_duel_invite");
  await b.wait("revival_duel_ask");
  b.xt("PocketMonsterExtension", "revival_duel_answer", { from: "奥拉A", ok: true });
  type View = { battleView: { slotId: number; jj?: { can: boolean; left: number }; ao?: { id: number; used: boolean } } };
  const own = (j: Record<string, unknown> | undefined) => (j!.pmmList as View[]).find((v) => v.battleView.slotId === 0)!.battleView;
  const [ja, jb] = [await a.wait("2303"), await b.wait("2303")];
  assert.deepEqual([own(ja).ao?.id, own(ja).ao?.used], [30071, false], "A's 超奥义 button");
  assert.equal(own(jb).jj?.can, true, "B's 究极变身 button");
  await a.wait("2401");
  await b.wait("2401");
  a.xts();
  b.xts();
  a.xt("PocketMonsterExtension", "1401", { skillId: 30071 });
  b.xt("PocketMonsterExtension", "1407", { reqPSId: 0, turn: 1 });
  const na = await a.wait("2402");
  const nb = await b.wait("2402");
  assert.ok(na && nb, "the next turn");
  const [as, bs] = [a.xts(), b.xts()];
  const change = (seen: Record<string, unknown>[]) => seen.find((o) => o._cmd === "2417");
  const blow = (seen: Record<string, unknown>[]) => seen.find((o) => o._cmd === "2411" && o.id === 30071);
  assert.deepEqual([change(bs)?.reqSId, change(bs)?.raceId], [0, 2161], "B changed: his own 亚比 on his screen");
  assert.deepEqual([change(as)?.reqSId, change(as)?.raceId], [1, 2161], "and the far one on A's");
  assert.ok((change(as)!.up as number[]).some((n) => n > 0), "the points, for its movie");
  assert.deepEqual([blow(as)?.reqSId, blow(as)?.ao], [0, true], "A's 超奥义 on A's screen");
  assert.deepEqual([blow(bs)?.reqSId, blow(bs)?.ao], [1, true], "and the far one's on B's");
  assert.equal(own(na).ao?.used, true, "once a battle");
  assert.deepEqual([own(nb).jj?.can, own(nb).jj?.left], [false, 6], "in its form, its rounds");
  // Again: the 超奥义 is used, the skill asked is one of the four.
  a.xt("PocketMonsterExtension", "1401", { skillId: 30071 });
  b.xt("PocketMonsterExtension", "1407", { reqPSId: 0, turn: 2 });
  const refused = await b.wait("2417");
  assert.equal(refused?.refused, true, "already changed");
  b.xt("PocketMonsterExtension", "1404");
  assert.ok(await a.wait("2403"), "over");
});

test("欢乐岛: the experience of the spring goes to the 亚比 following; none following, the spring says so", async () => {
  const { a, host } = await twoPlayers(true);
  a.xt("SundriesExtension", "revival_toolbox", { raceId: 1, level: 5 });
  assert.ok(await a.wait("revival_toolbox"));
  a.xt("HotSpringExtension", "100_10", { id: 1 });
  const refused = (await a.wait("100_10"))!;
  assert.equal(refused.res, -2);
  assert.match(String(refused.msg), /跟随状态/);
  const key = `user/${encodeURIComponent("奥拉A")}`;
  const pet = { ...(await host.emulator.store.get<{ pets: { id: number; level: number; race: number }[] }>(key))!.pets[0] };
  a.xt("PetExtension", "54_8", { pi: pet.id });
  await tick(50);
  a.xts();
  a.xt("HotSpringExtension", "100_10", { id: 2 });
  assert.equal((await a.wait("100_10"))?.res, 1);
  // Ten minutes in the water (20 a 3 seconds: 4000).
  a.xt("HotSpringExtension", "100_12", { exp: 4000, sec: 600 });
  const out = (await a.wait("100_12"))!;
  assert.deepEqual([out.res, out.exp, out.pi], [1, 4000, pet.id]);
  assert.ok(Number(out.up) > 0, "it rose");
  const now = (await host.emulator.store.get<{ pets: { level: number }[]; robot?: { exp: number } }>(key))!;
  assert.equal(now.pets[0].level, out.lv);
  assert.ok(now.pets[0].level > pet.level);
  assert.equal(now.robot?.exp ?? 0, 0, "nothing into the 经验分配器");
});

test("hardening: a client cannot set the variables the server keeps; floods are dropped, then closed", async () => {
  const { a, b, host } = await twoPlayers(true);
  a.join("maintown2");
  b.join("maintown2");
  await tick(100);
  a.frames();
  b.frames();
  // avatar (clothes) and mtype (VIP badge) are the server's; x is the client's own.
  const setVars = (vars: [string, string][]) => {
    let w = clientPayload(0, Up.SetUvars, 1).i16(vars.length);
    for (const [n, v] of vars) w = w.utf(n).char("s").utf(v);
    a.send(w.body());
  };
  setVars([["avatar", "1;2;3"], ["mtype", "4"], ["x", "100"]]);
  await tick(100);
  const me = host.world.players().find((p) => p.player.name === "奥拉A")!.player;
  assert.notEqual(String(me.vars.get("avatar")?.value), "1;2;3");
  assert.notEqual(String(me.vars.get("mtype")?.value), "4");
  assert.equal(String(me.vars.get("x")?.value), "100");
  // A flood of extension requests: a burst goes through, the rest is dropped, and a client that
  // keeps at it is closed.
  for (let i = 0; i < 2000; i++) a.xt("SundriesExtension", "nothing_here", {});
  await tick(200);
  const sessions = [...host.emulator.sessions].map((s) => host.world.player(s)?.name);
  assert.ok(!sessions.includes("奥拉A"), "the flooding client is closed");
  assert.ok(sessions.includes("奥拉B"), "the other plays on");
});

/** The views of a team battle's message: place -> [race, the player's name or foe]. */
const placesOf = (m: Record<string, unknown>) =>
  Object.fromEntries((m.pmmList as { battleView: { slotId: number; tm: { name?: string; foe?: boolean }; pmList: { pmSView: { r?: number; raceId?: number } }[] } }[]).map((v) => [v.battleView.slotId, v.battleView.tm.foe ? "foe" : v.battleView.tm.name]));

test("组队挑战: the leader's wild 亚比 comes once for each player, both fight in one battle and both win", async () => {
  const { a, b } = await twoPlayers(true);
  for (const c of [a, b]) c.xt("SundriesExtension", "revival_toolbox", { raceId: 1, level: 60 });
  await a.wait("revival_toolbox");
  await b.wait("revival_toolbox");
  await team(a, b);
  a.join("aixiscene2");
  b.join("aixiscene2");
  await tick();
  a.xts();
  b.xts();
  // Only the leader leads the team into a fight.
  b.xt("PetExtension", "54_2", { raceId: 10, level: 2 });
  assert.match(String((await b.wait("2303"))?.msg), /只有队长/);
  a.xt("PetExtension", "54_2", { raceId: 10, level: 2 });
  const [ja, jb] = [(await a.wait("2303"))!, (await b.wait("2303"))!];
  assert.deepEqual(ja.team, { n: 2, foes: 2, lead: "奥拉A" });
  // Each page has its own 亚比 at 0, the teammate's at 2, the two wild ones at 1 and 3.
  assert.deepEqual(placesOf(ja), { 0: "奥拉A", 2: "奥拉B", 1: "foe", 3: "foe" });
  assert.deepEqual(placesOf(jb), { 0: "奥拉B", 2: "奥拉A", 1: "foe", 3: "foe" });
  assert.equal(ja.esc, true);
  assert.equal(jb.esc, false, "only the leader's page runs away");
  // A member asking to run away: only the leader can.
  b.xt("PocketMonsterExtension", "1404");
  assert.match(String((await b.wait("2421"))?.desc), /只有队长/);
  let ends: (Record<string, unknown> | undefined)[] = [];
  for (let turn = 0; turn < 40 && !ends.length; turn++) {
    a.xt("PocketMonsterExtension", "1401", { skillId: 0, tarSId: 1 });
    b.xt("PocketMonsterExtension", "1401", { skillId: 0, tarSId: 3 });
    const [ea, eb] = [await a.wait("2403", 400), await b.wait("2403", 400)];
    if (ea || eb) ends = [ea ?? (await a.wait("2403")), eb ?? (await b.wait("2403"))];
    // A's skill on his page acts from place 0; on B's page from place 2.
    const mine = a.xts().filter((o) => o._cmd === "2411").map((o) => o.reqSId);
    const theirs = b.xts().filter((o) => o._cmd === "2411").map((o) => o.reqSId);
    if (mine.length) assert.ok(mine.every((s) => [0, 2, 1, 3].includes(s as number)) && theirs.every((s) => [0, 2, 1, 3].includes(s as number)));
  }
  assert.equal(ends.length, 2, "the battle ended");
  assert.deepEqual(ends.map((e) => e!.isWin), [true, true]);
  assert.equal(ends[0]!.raceId, 10);
});

test("组队挑战: a skill for a teammate goes to the one chosen, a skill for the other side hits every foe", async () => {
  const { a, b, host } = await twoPlayers(true);
  for (const c of [a, b]) c.xt("SundriesExtension", "revival_toolbox", { raceId: 1, level: 60 });
  await a.wait("revival_toolbox");
  await b.wait("revival_toolbox");
  // A's 亚比 knows 香甜气息 (削弱对方全体回避等级1级: range 6) and has little 体力 left; B's 圣光祝福 (治愈我方单个亚比: range 1).
  for (const [who, skill, hp] of [["奥拉A", 1102, 30], ["奥拉B", 19067, 0]] as const) {
    const key = `user/${encodeURIComponent(who)}`;
    const rec = (await host.emulator.store.get<{ pets: { hp: number; skills: unknown[] }[] }>(key))!;
    rec.pets[0].skills = [{ id: skill, name: "", pp: 20, max: 20 }];
    if (hp) rec.pets[0].hp = hp;
    await host.emulator.store.set(key, rec);
  }
  await team(a, b);
  a.join("aixiscene2");
  b.join("aixiscene2");
  await tick();
  a.xt("PetExtension", "54_2", { raceId: 10, level: 2 });
  const ja = (await a.wait("2303"))!;
  await b.wait("2303");
  // The page knows whom each skill is for (r: 6 the other side, 1 a teammate).
  const skillsOf = (m: Record<string, unknown>) => (m.pmmList as { battleView: { slotId: number; pmList: { skills: { id: number; r?: number }[] }[] } }[]).find((v) => v.battleView.slotId === 0)!.battleView.pmList[0].skills;
  assert.equal(skillsOf(ja)[0].r, 6);
  a.xts();
  b.xts();
  // B aims his skill at A (on B's page A is at place 2); A's goes at the other side.
  a.xt("PocketMonsterExtension", "1401", { skillId: 1102, tarSId: 1 });
  b.xt("PocketMonsterExtension", "1401", { skillId: 19067, tarSId: 2 });
  assert.ok(await a.wait("2402"), "the next turn");
  const seen = a.xts();
  const acts = seen.filter((o) => o._cmd === "2411");
  // On A's page: his own skill at 1 and at 3; B's (from 2) at A (0), a teammate's.
  assert.deepEqual(acts.filter((o) => o.reqSId === 0).map((o) => o.tarSId).sort(), [1, 3]);
  const heal = acts.find((o) => o.reqSId === 2)!;
  assert.equal(heal.tarSId, 0);
  assert.equal(heal.ally, true);
  // 圣光祝福's heal each round is A's.
  const hp = (m: Record<string, unknown>) => (m.pmmList as { battleView: { slotId: number; pmList: { pmSView: { c0: number } }[] } }[]).find((v) => v.battleView.slotId === 0)!.battleView.pmList[0].pmSView.c0;
  const last = seen.filter((o) => o.pmmList).pop()!;
  assert.ok(hp(last) > 30, "A was healed");
  a.xt("PocketMonsterExtension", "1404");
  assert.equal((await a.wait("2414"))?.isEscape, true);
});

test("组队挑战: 雷纳瑞 and 魂斗鱼 come together against a team; another 守护者 is refused to a team", async () => {
  const { a, b } = await twoPlayers(true);
  for (const c of [a, b]) c.xt("SundriesExtension", "revival_toolbox", { raceId: 1, level: 10 });
  await a.wait("revival_toolbox");
  await b.wait("revival_toolbox");
  await team(a, b);
  a.join("leiming4");
  b.join("leiming4");
  await tick();
  a.xts();
  b.xts();
  a.xt("PetExtension", "54_16", { raceId: "10090", index: 0 });
  assert.match(String((await a.wait("2303"))?.msg), /组队状态不能与boss对战/);
  a.xt("PetExtension", "54_16", { raceId: "10469", index: 0 });
  const [ja, jb] = [(await a.wait("2303"))!, (await b.wait("2303"))!];
  assert.deepEqual(ja.team, { n: 2, foes: 2, lead: "奥拉A" });
  const races = (m: Record<string, unknown>) =>
    (m.pmmList as { battleView: { slotId: number; pmList: { pmSView: Record<string, unknown> }[] } }[]).filter((v) => v.battleView.slotId % 2 === 1).map((v) => v.battleView.pmList[0].pmSView.r ?? v.battleView.pmList[0].pmSView.raceId);
  assert.deepEqual(races(ja), [469, 472]);
  assert.deepEqual(races(jb), [469, 472]);
  // The leader runs away for the team.
  a.xt("PocketMonsterExtension", "1404");
  assert.equal((await a.wait("2414"))?.isEscape, true);
  assert.match(String((await b.wait("2414"))?.desc), /奥拉A带领队伍逃跑了/);
});

test("终极麦斗王 and 多古拉伯爵 come with their side all at once to a player alone, on the team page", async () => {
  const { a } = await twoPlayers(true);
  a.xt("SundriesExtension", "revival_toolbox", { raceId: 1, level: 10 });
  await a.wait("revival_toolbox");
  const views = (m: Record<string, unknown>) =>
    (m.pmmList as { battleView: { slotId: number; pmList: { pmSView: Record<string, unknown> }[] } }[]).map((v) => [v.battleView.slotId, v.battleView.pmList[0].pmSView]) as [number, Record<string, unknown>][];
  a.join("fightspace2");
  await tick();
  a.xts();
  a.xt("PetExtension", "54_16", { raceId: "14523", index: 0 });
  const j = (await a.wait("2303"))!;
  assert.deepEqual(j.team, { n: 1, foes: 3, lead: "奥拉A" });
  const foes = views(j).filter(([k]) => k % 2 === 1).map(([, v]) => [v.r ?? v.raceId, v.lv, v.nick]);
  assert.deepEqual(foes, [[523, 100, "终极麦斗王"], [514, 80, ""], [516, 80, ""]]);
  assert.match(String((await a.wait("2401"))?.desc), /^你和终极麦斗王、猪阿饼、猪阿酱的战斗开始了/);
  a.xt("PocketMonsterExtension", "1404");
  assert.equal((await a.wait("2414"))?.isEscape, true);
  a.join("aolatree");
  await tick();
  a.xts();
  a.xt("PetExtension", "54_16", { raceId: "11267", index: 0 });
  const k = (await a.wait("2303"))!;
  assert.deepEqual(views(k).filter(([s]) => s % 2 === 1).map(([, v]) => [v.r ?? v.raceId, v.lv]), [[1267, 100], [1263, 100], [1263, 100]]);
});

test("组队: 加入队伍 asks the leader, 拒绝组队 keeps invitations away, the leader passes the team on and puts out", async () => {
  const { a, b } = await twoPlayers();
  // 创建队伍, then B asks to join (the player clicked: A).
  a.xt("TeamExtension", "revival_team_make");
  await a.wait("revival_team");
  b.xt("TeamExtension", "revival_team_request", { name: "奥拉A" });
  assert.equal((await b.wait("revival_team_request"))?.res, 1);
  assert.equal((await a.wait("revival_team_req"))?.name, "奥拉B");
  a.xt("TeamExtension", "revival_team_accept", { name: "奥拉B", ok: true });
  const t = (await b.wait("revival_team"))!.team as Record<string, unknown>;
  assert.deepEqual(t.members, ["奥拉A", "奥拉B"]);
  // The leader is marked (tl) for the room.
  await tick();
  // The leader makes B the leader; then B puts A out.
  a.xts();
  a.xt("TeamExtension", "revival_team_lead", { name: "奥拉B" });
  assert.equal(((await a.wait("revival_team"))!.team as Record<string, unknown>).leader, "奥拉B");
  b.xts();
  a.xts();
  b.xt("TeamExtension", "revival_team_kick", { name: "奥拉A" });
  assert.match(String((await a.wait("revival_team"))?.msg), /请出了队伍/);
  // 拒绝组队: no invitation reaches A.
  a.xt("TeamExtension", "revival_team_refuse", { on: true });
  assert.equal((await a.wait("revival_team_refuse"))?.on, true);
  b.xt("TeamExtension", "revival_team_invite", { name: "奥拉A" });
  assert.match(String((await b.wait("revival_team_invite"))?.msg), /不接受组队邀请/);
  // An invitation refused: the leader is told.
  a.xt("TeamExtension", "revival_team_refuse", { on: false });
  await a.wait("revival_team_refuse");
  await tick(10_100);
  b.xt("TeamExtension", "revival_team_invite", { name: "奥拉A" });
  assert.equal((await b.wait("revival_team_invite"))?.res, 1);
  await a.wait("revival_team_ask");
  a.xt("TeamExtension", "revival_team_deny", { leader: "奥拉B" });
  assert.equal((await b.wait("revival_team_denied"))?.name, "奥拉A");
});

test("光明道馆: 幻光's 踢馆 alone or as a team of two; 友情的试炼 with its 伙伴, round by round", async () => {
  const { a, b } = await twoPlayers(true);
  await pets(a, b, 100);
  a.join("huanguang");
  b.join("huanguang");
  await tick();
  a.xts();
  b.xts();
  // Alone: the player and 幻光, no team's battle.
  a.xt("PetExtension", "54_2", { raceId: 12567, level: -1 });
  const alone = (await a.wait("2303"))!;
  assert.equal(alone.team, undefined);
  a.xt("PocketMonsterExtension", "1404", {});
  assert.equal((await a.wait("2414"))?.raceId, 12567);
  // A team of two: both players come in.
  await team(a, b);
  a.xt("PetExtension", "54_2", { raceId: 12567, level: -1 });
  assert.deepEqual((await a.wait("2303"))?.team, { n: 2, foes: 1, lead: "奥拉A" });
  assert.ok(await b.wait("2303"));
  a.xt("PocketMonsterExtension", "1404", {});
  assert.ok(await b.wait("2414"));
  // No win yet: no stone; the 名人榜 empty.
  a.xt("PeriodicActiveExtension", "20121123light_C2", { fin: true });
  assert.equal((await a.wait("20121123light_C2"))?.res, 0);
  a.xt("PeriodicActiveExtension", "20121123light_C1", {});
  assert.equal((await a.wait("20121123light_C1"))?.top, "");
  b.xt("TeamExtension", "revival_team_leave", {});
  a.xt("TeamExtension", "revival_team_leave", {});
  await tick(50);
  // 友情的试炼: 芭芭拉 always there; 小南 bought (2 星币); the round's battle with both.
  a.xt("PeriodicActiveExtension", "20121123light_F1", {});
  assert.equal((await a.wait("20121123light_F1"))?.friend, "2_0;3_0;4_0;5_0;6_0");
  a.xt("SundriesExtension", "revival_toolbox", { xingbi: 10 });
  await a.wait("revival_toolbox");
  a.xt("PeriodicActiveExtension", "20121123light_B1", { index: 2, num: 1 });
  assert.equal((await a.wait("20121123light_B1"))?.res, 1);
  a.xt("PetExtension", "54_22", { type: 89, buddies: "1:2" });
  assert.equal((await a.wait("54_22"))?.res, true);
  assert.deepEqual((await a.wait("2303"))?.team, { n: 3, foes: 1, lead: "奥拉A" });
  a.xt("PocketMonsterExtension", "1404", {});
  assert.ok(await a.wait("2414"));
  a.xt("PeriodicActiveExtension", "20121123light_F1", {});
  assert.equal((await a.wait("20121123light_F1"))?.friend, "2_0;3_0;4_0;5_0;6_0", "小南's chance spent on the run");
  // The run lost at its first round: nothing to take.
  a.xt("PeriodicActiveExtension", "20121123light_F2", {});
  assert.deepEqual((await a.wait("20121123light_F2"))?.bn, []);
});

test("时空巨龙: 狂战巨人's 火之碎片, a team's battle for a player alone with 小黑 and 夏洛克", async () => {
  const { a, b } = await twoPlayers(true);
  await pets(a, b, 100);
  a.join("deepsea3");
  await tick();
  a.xts();
  a.xt("PetExtension", "54_22", { type: 99, handler: "140627STD_f", i: 0 });
  assert.equal((await a.wait("54_22"))?.res, true);
  assert.deepEqual((await a.wait("2303"))?.team, { n: 3, foes: 1, lead: "奥拉A" });
  const start = await a.wait("2401");
  assert.match(String(start?.desc), /狂战巨人/);
  a.xt("PocketMonsterExtension", "1404", {});
  assert.ok(await a.wait("2414"));
});
