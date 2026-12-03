import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { Emulator } from "../src/core/emulator.ts";
import { MemoryRecorder } from "../src/core/recorder.ts";
import { installSfs2013 } from "../src/game/sfs2013/game.ts";
import { SFS2013_FRAMING, sfs2013Codec, type XtContext, type XtHandler } from "../src/game/sfs2013/server.ts";

const site = new URL("../../rebuild/static/www.9aola.com/", import.meta.url);

test("萨鲁奇的心意: the 礼物 wheel (91_15) turns once, while 1631 is being done or just done, and gives what its panel shows", async () => {
  const emu = new Emulator({ framing: SFS2013_FRAMING, codec: sfs2013Codec, recorder: new MemoryRecorder(), answerPolicy: false });
  const world = installSfs2013(emu, { dev: true, loadJson: async (p) => JSON.parse(await readFile(new URL(p, site), "utf8")) }) as unknown as { handlers: Map<string, XtHandler> };
  const name = "小奥拉";
  const key = `user/${encodeURIComponent(name)}`;
  await emu.store.set(key, { id: 10001, name, pets: [], nextPetId: 1, score: 0, tasks: {} });
  const call = async () => {
    const out: [string, Record<string, unknown>][] = [];
    const ctx = { params: {}, player: { name, room: { name: "aolatree" } }, session: {}, reply: (b: Record<string, unknown>, c = "91_15") => out.push([c, b]) } as unknown as XtContext;
    await world.handlers.get("PeriodicActiveExtension.91_15")!(ctx, "91_15");
    return out;
  };
  assert.deepEqual((await call()).at(-1), ["91_15", { m: 0 }], "not on the run: nothing");
  const rec = (await emu.store.get<Record<string, unknown>>(key))!;
  rec.tasks = { 1619: { st: 1, ex: 0, ad: 1, fd: 1 }, 1631: { st: 1, ex: 0, ad: 1, fd: 1 } };
  await emu.store.set(key, rec);
  const m = Number((await call()).at(-1)![1].m);
  assert.ok([1, 2, 5, 10, 15, 20, 25, 50].includes(m), `a 倍数 of the wheel (${m})`);
  const after = (await emu.store.get<{ score: number; items: Record<string, Record<string, number>> }>(key))!;
  assert.equal(after.score, 666 * m);
  assert.equal(after.items["2"]["67"], m);
  assert.equal(after.items["2"]["61"], m);
  assert.deepEqual((await call()).at(-1), ["91_15", { m: 0 }], "only once");
});
