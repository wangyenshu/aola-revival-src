import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { Emulator } from "../src/core/emulator.ts";
import { MemoryRecorder } from "../src/core/recorder.ts";
import { EAT_BIRD_COST, EAT_BIRD_GAME, EAT_BIRD_PER_DAY, EAT_BIRD_PER_GAME, EAT_BIRD_PET, EAT_BIRD_POINTS, decryptScore, installSfs2013 } from "../src/game/sfs2013/game.ts";
import { SFS2013_FRAMING, sfs2013Codec, type XtContext, type XtHandler } from "../src/game/sfs2013/server.ts";

const site = new URL("../../rebuild/static/www.9aola.com/", import.meta.url);

/** The 2013 client's Encrypt.encryptCode (the framing digits as for a score of 0). */
function encryptScore(score: number): number {
  const EVEN = [1, 3, 6, 0, 9, 5, 2, 7, 4, 8];
  const ODD = [2, 7, 4, 8, 1, 3, 6, 0, 9, 5];
  const POS = [2, 5, 3, 0, 6, 4, 1];
  const d = String(score).padStart(7, "0").split("").map(Number);
  const p = [0, ...POS.map((i) => d[i]), 0];
  const b = p.map((v, i) => (i === 0 ? (v + 7) % 10 : (v + p[i - 1]) % 10));
  return Number(b.map((v, i) => (i % 2 === 1 ? ODD : EVEN)[v]).join(""));
}

test("列卡捕鸟: a game's points make 积分 within the caps; 30 of them bring 列卡 once a day", async () => {
  for (const s of [0, 123, 600, 4567]) assert.equal(decryptScore(encryptScore(s)), s);
  const emu = new Emulator({ framing: SFS2013_FRAMING, codec: sfs2013Codec, recorder: new MemoryRecorder(), answerPolicy: false });
  const world = installSfs2013(emu, { dev: true, loadJson: async (p) => JSON.parse(await readFile(new URL(p, site), "utf8")) }) as unknown as { handlers: Map<string, XtHandler> };
  const name = "小奥拉";
  await emu.store.set(`user/${encodeURIComponent(name)}`, { id: 10001, name, pets: [], nextPetId: 1 });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: [string, Record<string, unknown>][] = [];
    const ctx = { params, player: { name, room: { name: "gameEatBird" } }, session: {}, reply: (b: Record<string, unknown>, c = key) => out.push([c, b]) } as unknown as XtContext;
    await world.handlers.get(key)!(ctx, key);
    return out;
  };
  const jifen = async () => (await call("HolidayExtension.20120907_Y1")).at(-1)![1].item;
  const play = async (points: number) => (await call("ScoreManager.increaseScore", { score: encryptScore(points), level: 1, exitWay: 1, gameName: EAT_BIRD_GAME })).at(-1)![1];

  assert.equal(await jifen(), 0);
  assert.deepEqual((await call("HolidayExtension.20120907_Y2")).at(-1)![1], { res: false });
  const first = await play(EAT_BIRD_POINTS * 3 + 20);
  assert.equal(first.jifen, 3);
  assert.equal(first.outoflimit, false);
  assert.equal((await play(EAT_BIRD_POINTS * 50)).jifen, EAT_BIRD_PER_GAME, "at most so many a game");
  for (let i = 0; i < 3; i++) await play(EAT_BIRD_POINTS * 50);
  assert.equal(await jifen(), EAT_BIRD_PER_DAY);
  const capped = await play(EAT_BIRD_POINTS * 50);
  assert.deepEqual([capped.jifen, capped.outoflimit], [0, true], "the day's cap");
  // Other games bring none.
  assert.equal((await call("ScoreManager.increaseScore", { score: encryptScore(600), level: 1, exitWay: 1, gameName: "gameMyCat" })).at(-1)![1].jifen, undefined);

  const got = await call("HolidayExtension.20120907_Y2");
  assert.deepEqual(got.at(-1)![1], { res: true });
  assert.ok(got.some(([c]) => c === "2201"), "列卡 goes to the bag");
  const rec = (await emu.store.get<{ pets: { race: number; level: number }[] }>(`user/${encodeURIComponent(name)}`))!;
  assert.ok(rec.pets.some((p) => p.race === EAT_BIRD_PET && p.level === 1));
  assert.equal(await jifen(), EAT_BIRD_PER_DAY - EAT_BIRD_COST);
  assert.deepEqual((await call("HolidayExtension.20120907_Y2")).at(-1)![1], { res: false }, "once a day");
});
