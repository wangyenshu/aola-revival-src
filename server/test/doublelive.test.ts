import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { FS, NC, TWIN, installDoubleLive, type DoubleLiveOwner } from "../src/game/sfs2013/doublelive.ts";
import { installPets, makePet, statsOf, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

// The 亚比 a battle makes (its foes, the lent 炽天 and 擎空) take their 天赋 and 性格 from Math.random (pets.ts): with
// some, 源's 双龙集光咒 fells 炽天 before the 合体's round (about one run in two hundred), and the 合体 test waited at the
// choice of the next 亚比. The same draw each run here.
let draw = 20140124;
Math.random = () => ((draw = (draw * 1103515245 + 12345) % 2147483648) / 2147483648);

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
} as PetTables;
// The player's 大师兔 strong enough to win at once; 源 too hard to fall and too weak to hurt (the 合体's 10 rounds).
const pm = tables.pm as { species: Record<string, { s: number[] }> };
pm.species["3"] = { ...pm.species["3"], s: [999, 999, 999, 999, 999, 999] };
pm.species["1977"] = { ...pm.species["1977"], s: [999, 1, 999, 1, 999, 1] };

function setup(rng = () => 0.5) {
  const handlers = new Map<string, XtHandler>();
  const vars: unknown[] = [];
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: (_s: unknown, v: unknown) => vars.push(v), setUserVarOnce: (_s: unknown, k: string, v: unknown) => vars.push({ [k]: v }), handlers, online: () => undefined, player: () => undefined } as unknown as World;
  const o: DoubleLiveOwner = { id: 10001, name: "小奥拉", xingbi: 2000, items: {}, nextPetId: 5 } as DoubleLiveOwner;
  const lead = makePet(tables, 3, 100, "d", 1);
  lead.hp = statsOf(lead, tables)[0];
  o.pets = [lead];
  const clock = { day: "2014-01-24" };
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => clock.day, rng, now: () => 0 });
  installPets(world, { load: async () => o, save: async () => {}, tables: async () => tables, today: () => clock.day, now: () => 0 });
  installDoubleLive(world, { load: async () => o, save: async () => {}, today: () => clock.day, tables: async () => tables, rng });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, session: {}, player: { name: o.name, room: { name: "twinkingdom2" } }, reply: (b: Record<string, unknown>, cmd = key.split(".")[1]) => out.push([cmd, b]), broadcast: () => {} } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const last = async (cmd: string, params: Record<string, unknown> = {}) => (await call(`HolidayExtension.${cmd}`, params)).at(-1)![1] as Record<string, any>;
  const get = (out: Msg[], cmd: string) => out.find(([c]) => c === cmd)?.[1] as Record<string, any> | undefined;
  const views = (out: Msg[]) => get(out, "2303")?.pmmList as any[] | undefined;
  const fight = async (handler: string, params: Record<string, unknown> = {}) => {
    const out = await call("PetExtension.54_22", { type: 99, handler, ...params });
    const v = views(out);
    return { res: get(out, "54_22")?.res, out, msg: get(out, "2303")?.msg, foe: v?.[1].battleView.pmList[0], mine: v?.[0].battleView.pmList[0] };
  };
  /** Rounds with the first skill of whoever is out, until the end (or `n` rounds). */
  const play = async (n = 60) => {
    const all: Msg[] = [];
    let skill = 0;
    for (let i = 0; i < n && !all.some(([c]) => c === "2403"); i++) {
      const out = await call("PocketMonsterExtension.1401", { skillId: skill });
      all.push(...out);
      const me = [...out].reverse().find(([c, b]) => (c === "2402" || c === "2413") && (b as any).pmmList)?.[1] as any;
      const mine = me?.pmmList?.[0]?.battleView?.pmList?.find((p: any) => p.skills) ?? me?.playerInfo?.battleView?.pmList?.[0];
      const sk = mine?.skills?.find((k: any) => Number(String(k.pp).split("/")[0]) > 0);
      if (sk) skill = sk.id;
    }
    return all;
  };
  return { o, clock, vars, call, last, get, fight, play };
}

test("双生觉醒: the panel; 擎空 and 炽天 for 星币; the 觉醒 opened for 星币 one by one", async () => {
  const s = setup();
  assert.deepEqual(await s.last(`${FS.cmd}_panel`), { p: 0, t: [5, 5, 5], b: 0 });
  assert.deepEqual(await s.last(`${FS.cmd}_buySon`, { i: 1 }), { r: 1 });
  assert.deepEqual([s.o.pets!.at(-1)!.race, s.o.pets!.at(-1)!.level], [1893, 60], "60级擎空");
  assert.deepEqual(await s.last(`${FS.cmd}_buySon`, { i: 0 }), { r: 1 });
  assert.deepEqual([s.o.pets!.at(-1)!.race, s.o.pets!.at(-1)!.level], [1902, 40], "40级炽天");
  assert.equal(s.o.xingbi, 2000 - 200 - 180);
  for (const price of FS.awake) {
    const before: number = s.o.xingbi!;
    assert.deepEqual(await s.last(`${FS.cmd}_buyWin`), { r: 1 });
    assert.equal(s.o.xingbi, before - price);
  }
  assert.equal((await s.last(`${FS.cmd}_panel`)).p, 4);
  assert.deepEqual(await s.last(`${FS.cmd}_buyWin`), { r: 0 }, "all four");
  s.o.xingbi = 10;
  assert.deepEqual(await s.last(`${FS.cmd}_buySon`, { i: 1 }), { r: 101 });
});

test("双生觉醒's fights: 焰 a 炽天 lent, 疾 a 擎空 lent and 15 rounds, 霸 擎霸空's 绝杀, 源 the 合体 at round 10", async () => {
  const s = setup();
  const f0 = await s.fight(`${FS.cmd}_f`);
  assert.equal(f0.res, true);
  assert.deepEqual([f0.mine.pmSView.r, f0.foe.pmSView.r], [1902, 1893], "控制炽天与擎空战斗");
  await s.call("PocketMonsterExtension.1404");
  assert.equal((await s.last(`${FS.cmd}_panel`)).p, 0, "lost");
  assert.deepEqual((await s.last(`${FS.cmd}_panel`)).t, [5, 5, 5], "焰's any");
  await s.last(`${FS.cmd}_buyWin`);
  const f1 = await s.fight(`${FS.cmd}_f`);
  assert.deepEqual([f1.mine.pmSView.r, f1.foe.pmSView.r], [1893, 1902], "与擎空一起战胜炽天");
  await s.call("PocketMonsterExtension.1404");
  assert.deepEqual((await s.last(`${FS.cmd}_panel`)).t, [4, 5, 5]);
  await s.last(`${FS.cmd}_buyWin`);
  // 霸: the player's own, against 擎霸空: won at once.
  const f2 = await s.fight(`${FS.cmd}_f`);
  assert.equal(f2.foe.pmSView.r, FS.final);
  assert.equal(f2.mine.pmSView.r, 3);
  assert.equal(s.get(await s.play(), "2403")?.isWin, true);
  assert.equal((await s.last(`${FS.cmd}_panel`)).p, 3);
  // 源: 擎空 and 炽天 lent; ten rounds both standing, they become 擎霸空.
  const f3 = await s.fight(`${FS.cmd}_f`);
  assert.deepEqual([f3.mine.pmSView.r, f3.foe.pmSView.r], [TWIN.qk, TWIN.source]);
  const all = await s.play(TWIN.merge);
  const merged = all.find(([c, b]) => c === "2413" && /合体为擎霸空/.test((b as any).extInfo?.desc ?? ""));
  assert.ok(merged, "合体");
  assert.equal((merged![1] as any).playerInfo.battleView.pmList[0].pmSView.r, FS.final);
  await s.call("PocketMonsterExtension.1404");
  // The tries of 源 (5), then 15 星币 for one more.
  s.o.fatherSky!.used = [0, 0, 0, 5];
  assert.match((await s.fight(`${FS.cmd}_f`)).msg, /次数已经用完/);
  assert.deepEqual(await s.last(`${FS.cmd}_buy`), { r: 1 });
  assert.equal((await s.fight(`${FS.cmd}_f`)).res, true, "paid");
  await s.call("PocketMonsterExtension.1404");
  assert.match((await s.fight(`${FS.cmd}_f`)).msg, /次数已经用完/, "one paid, one fight");
});

test("双生觉醒's 合体: 擎空 Lv60 and 炽天 Lv40 into 擎霸空 at Lv1, its 性格 kept, 炽天 gone", async () => {
  const s = setup();
  const qk = makePet(tables, 1893, 60, "d", 7, "勇敢");
  const ct = makePet(tables, 1902, 40, "d", 8);
  s.o.pets!.push(qk, ct);
  s.o.followPet = 8;
  assert.deepEqual(await s.last(`${FS.cmd}_fuse`, { m: 7, s: 8 }), { r: 0 }, "the 觉醒 first");
  s.o.fatherSky = { p: 4 };
  assert.deepEqual(await s.last(`${FS.cmd}_fuse`, { m: 8, s: 7 }), { r: 0 }, "擎空 the master");
  qk.level = 59;
  assert.deepEqual(await s.last(`${FS.cmd}_fuse`, { m: 7, s: 8 }), { r: 0 }, "Lv60");
  qk.level = 60;
  assert.deepEqual(await s.last(`${FS.cmd}_fuse`, { m: 7, s: 8 }), { r: 1 });
  assert.deepEqual([qk.race, qk.level, qk.exp, qk.character], [FS.final, 1, 0, "勇敢"]);
  assert.deepEqual(qk.ev, [0, 0, 0, 0, 0, 0]);
  assert.ok(!s.o.pets!.includes(ct));
  assert.equal(s.o.followPet, -1);
  assert.equal((await s.last(`${FS.cmd}_panel`)).p, 5);
  assert.deepEqual(await s.call("PetExtension2.54e_6", { rid: "1893,1902,1912" }), [["54e_6", { res: "0,0,1" }]]);
});

test("双生合体: 空 by chance at 简单 (more each miss), sure at 困难; 炽燎天; 源 with the 合体 into 炽燎天", async () => {
  const s = setup();
  assert.deepEqual(await s.last(`${NC.cmd}_panel`), { p: 0, t: [5, 5], f: [0, 0], b: 0 });
  // 空 at 简单: 擎空 then 炽天 (Lv70); 50 against a 20% chance: none.
  const f0 = await s.fight(`${NC.cmd}_f`, { n: false });
  assert.deepEqual([f0.foe.pmSView.r, f0.foe.pmSView.lv], [TWIN.qk, NC.levels[0][0]]);
  let all = await s.play();
  assert.equal(s.get(all, "2403")?.isWin, true);
  assert.deepEqual(s.get(all, `${NC.cmd}_end`), { p: 0 });
  assert.ok(all.some(([c, b]) => c === "2413" && (b as any).playerInfo?.battleView?.pmList?.[0]?.pmSView?.r === TWIN.ct), "炽天 after 擎空");
  assert.deepEqual((await s.last(`${NC.cmd}_panel`)).f, [1, 0]);
  await s.fight(`${NC.cmd}_f`, { n: true });
  all = await s.play();
  assert.deepEqual(s.get(all, `${NC.cmd}_end`), { p: 1 }, "困难: sure");
  assert.equal((await s.last(`${NC.cmd}_panel`)).p, 1);
  // 炽: 炽燎天; its tries counted.
  const f1 = await s.fight(`${NC.cmd}_f`, { n: false });
  assert.equal(f1.foe.pmSView.r, NC.final);
  await s.call("PocketMonsterExtension.1404");
  assert.deepEqual((await s.last(`${NC.cmd}_panel`)).t, [4, 5]);
  // 星币 for the 精魄: 160 炽, then 源's fight with 炽天 and 擎空 lent.
  assert.deepEqual(await s.last(`${NC.cmd}_buyWin`), { r: 1 });
  const f2 = await s.fight(`${NC.cmd}_f`);
  assert.deepEqual([f2.mine.pmSView.r, f2.foe.pmSView.r], [TWIN.ct, TWIN.source]);
  all = await s.play(TWIN.merge);
  assert.ok(all.some(([c, b]) => c === "2413" && /合体为炽燎天/.test((b as any).extInfo?.desc ?? "")));
  await s.call("PocketMonsterExtension.1404");
  // A new day: the misses forgotten.
  s.clock.day = "2014-01-25";
  assert.deepEqual((await s.last(`${NC.cmd}_panel`)).f, [0, 0]);
});

test("双生合体: the chance by the misses; its 合体, 炽天 the master", async () => {
  const s = setup(() => 0.22);
  await s.fight(`${NC.cmd}_f`, { n: false });
  assert.deepEqual(s.get(await s.play(), `${NC.cmd}_end`), { p: 0 }, "22 against 20");
  await s.fight(`${NC.cmd}_f`, { n: false });
  assert.deepEqual(s.get(await s.play(), `${NC.cmd}_end`), { p: 1 }, "22 against 25");
  const ct = makePet(tables, 1902, 60, "d", 7);
  const qk = makePet(tables, 1892, 40, "d", 8);
  s.o.pets!.push(ct, qk);
  s.o.nakedChat!.p = 3;
  assert.deepEqual(await s.last(`${NC.cmd}_fuse`, { m: 8, s: 7 }), { r: 0 });
  assert.deepEqual(await s.last(`${NC.cmd}_fuse`, { m: 7, s: 8 }), { r: 1 }, "晴空 of Lv40 will do");
  assert.equal(ct.race, NC.final);
  assert.ok(!s.o.pets!.includes(qk));
});
