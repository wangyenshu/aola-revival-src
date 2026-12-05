import assert from "node:assert/strict";
import { test } from "node:test";
import type { PetTables } from "../src/game/sfs2013/pets.ts";
import { fakeWorld } from "./fakeworld.ts";
import { DANCE_MONEY, DANCE_MS, DANCE_PAID_PER_DAY, DANCE_WAIT_MS, TOOTH_GIFTS, installYayale, type YayaleOwner } from "../src/game/sfs2013/yayale.ts";

function setup() {
  const w = fakeWorld();
  const recs = new Map<string, YayaleOwner>();
  let day = "2012-02-10";
  const gift = { r: 0 };
  installYayale(w.world, {
    load: async (ctx) => recs.get(ctx.player.name)!,
    find: async (name) => recs.get(name),
    save: async () => {},
    tables: async () => ({}) as PetTables,
    today: () => day,
    rng: () => gift.r,
    later: w.later,
  });
  const fair = w.room("templefair");
  const join = (name: string) => {
    recs.set(name, { name, score: 1000, items: {} });
    return w.login(name, fair);
  };
  return { ...w, recs, fair, join, gift, setDay: (d: string) => (day = d) };
}

test("伢牙乐: the small tasks' chances (once a day each), the 转盘's prizes, ten turns a day", async () => {
  const t = setup();
  const a = t.join("奥拉A");
  const ask = async (cmd: string, params: Record<string, unknown> = {}) => {
    await t.call(a, `PeriodicActiveExtension.${cmd}`, params);
    return t.take("奥拉A", cmd)[0]?.body;
  };
  assert.deepEqual(await ask("tooth_3"), { left: 0, total: 0 });
  assert.deepEqual(await ask("tooth_6", { ti: 1 }), { first: true });
  assert.deepEqual(await ask("tooth_6", { ti: 1 }), { first: false }, "了解伢牙乐: once a day");
  assert.deepEqual(await ask("tooth_6", { ti: 3 }), { first: false }, "the dance's is the server's own");
  assert.deepEqual(await ask("tooth_6", { ti: 4 }), { first: true }, "营养全席's sixth level");
  assert.deepEqual(await ask("tooth_3"), { left: 2, total: 0 });
  // The prizes, giftArray's order: 388 晶币 (the second), then 高级亚比球 (the fourth).
  t.gift.r = 0.3;
  assert.deepEqual(await ask("tooth_4"), { gi: 1 });
  assert.equal(t.recs.get("奥拉A")!.score, 1000 + 388);
  t.gift.r = 0.66;
  assert.deepEqual(await ask("tooth_4"), { gi: 3 });
  assert.equal(t.recs.get("奥拉A")!.items!["2"]["68"], 1);
  assert.equal(await ask("tooth_4"), undefined, "no chance left: no turn");
  assert.deepEqual(await ask("tooth_3"), { left: 0, total: 2 });
  // A 牧场 animal (the last): a baby animal, 10000 + its race.
  t.recs.get("奥拉A")!.yayale!.left = 1;
  t.gift.r = 0.99;
  assert.deepEqual(await ask("tooth_4"), { gi: TOOTH_GIFTS.length - 1 });
  assert.equal(t.recs.get("奥拉A")!.items!["12"]["10019"], 1);
  // Ten turns a day at most; a new day: the tasks again, the chances kept.
  t.recs.get("奥拉A")!.yayale!.left = 9;
  for (let i = 0; i < 7; i++) assert.ok(await ask("tooth_4"));
  assert.equal(await ask("tooth_4"), undefined);
  assert.deepEqual(await ask("tooth_3"), { left: 2, total: 10 });
  t.setDay("2012-02-11");
  assert.deepEqual(await ask("tooth_3"), { left: 2, total: 0 });
  assert.deepEqual(await ask("tooth_6", { ti: 1 }), { first: true });
});

test("伢牙保卫战: the teeth in the room's variables, the dance after the wait, its chance and 晶币", async () => {
  const t = setup();
  const a = t.join("奥拉A");
  const b = t.join("奥拉B");
  const stand = async (who: typeof a, id: number) => {
    await t.call(who, "PeriodicActiveExtension.tooth_1", { id });
    return t.take(who.p.name, "tooth_1")[0]?.body.res;
  };
  assert.equal(await stand(a, 1), 0);
  assert.equal(t.fair.vars.get("loc1")?.value, String(a.p.id));
  assert.equal(await stand(b, 1), 1, "这个位置有人了哦！");
  assert.equal(await stand(a, 2), 1, "one tooth each");
  assert.equal(await stand(b, 0), 0);
  // Not three: the dance begins DANCE_WAIT_MS after the last one stood.
  await t.advance(DANCE_WAIT_MS - 1);
  assert.equal(t.fair.vars.get("dance"), undefined);
  await t.advance(1);
  assert.equal(t.fair.vars.get("dance")?.value, "1");
  assert.equal(await stand(t.join("奥拉C"), 2), 1, "not while they dance");
  await t.advance(DANCE_MS);
  assert.deepEqual(t.take("奥拉A", "toothDanceGame")[0].body, { chance: true, get: true });
  assert.equal(t.take("奥拉A", "onScoreUpdated")[0].body.score, 1000 + DANCE_MONEY);
  assert.deepEqual(t.take("奥拉B", "toothDanceGame")[0].body, { chance: true, get: true });
  assert.deepEqual(t.roomVars.at(-1)!.vars, { dance: "0", loc0: "", loc1: "", loc2: "" });
  assert.equal(t.recs.get("奥拉A")!.yayale!.left, 1);
  // The next dances of the day: 晶币 without a chance, DANCE_PAID_PER_DAY in all; then neither.
  for (let n = 2; n <= DANCE_PAID_PER_DAY + 1; n++) {
    assert.equal(await stand(a, 0), 0);
    await t.advance(DANCE_WAIT_MS + DANCE_MS);
    assert.deepEqual(t.take("奥拉A", "toothDanceGame")[0].body, { chance: false, get: n <= DANCE_PAID_PER_DAY });
  }
  assert.equal(t.recs.get("奥拉A")!.score, 1000 + DANCE_PAID_PER_DAY * DANCE_MONEY);
  assert.equal(t.pending(), 0);
});

test("伢牙保卫战: stepping down, and leaving, before the dance and in it", async () => {
  const t = setup();
  const a = t.join("奥拉A");
  const b = t.join("奥拉B");
  await t.call(a, "PeriodicActiveExtension.tooth_1", { id: 0 });
  await t.call(a, "PeriodicActiveExtension.tooth_2", { id: 0 });
  assert.equal(t.fair.vars.get("loc0")?.value, "");
  await t.advance(DANCE_WAIT_MS + DANCE_MS);
  assert.notEqual(t.fair.vars.get("dance")?.value, "1", "nobody on the teeth: no dance");
  // Gone to another room before the dance: off the tooth.
  await t.call(a, "PeriodicActiveExtension.tooth_1", { id: 0 });
  t.move(a, t.room("amusementpark"));
  assert.equal(t.fair.vars.get("loc0")?.value, "");
  // Gone in the dance: no reward; the one still there has his.
  t.move(a, t.fair);
  await t.call(a, "PeriodicActiveExtension.tooth_1", { id: 0 });
  await t.call(b, "PeriodicActiveExtension.tooth_1", { id: 1 });
  await t.advance(DANCE_WAIT_MS);
  t.quit(a);
  await t.advance(DANCE_MS);
  assert.equal(t.take("奥拉A", "toothDanceGame").length, 0);
  assert.equal(t.take("奥拉B", "toothDanceGame").length, 1);
  assert.equal(t.recs.get("奥拉A")!.score, 1000);
  assert.equal(t.pending(), 0);
});
