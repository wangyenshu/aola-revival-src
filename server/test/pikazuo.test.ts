import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installBattles, type Msg } from "../src/game/sfs2013/battle.ts";
import { applyPetItem } from "../src/game/sfs2013/petitems.ts";
import { installPikaZuo, PIKAZUO, PIKAZUO_EXCHANGES, type PikaZuoOwner } from "../src/game/sfs2013/pikazuo.ts";
import { makePet, maxHpOf, speciesOf, type PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

const revival = new URL("../../rebuild/static/www.9aola.com/revival/", import.meta.url);
const tables: PetTables = {
  species: JSON.parse(readFileSync(new URL("pets.json", revival), "utf8")),
  pm: JSON.parse(readFileSync(new URL("pmdata.json", revival), "utf8")),
};

function harness(rngValue = 0.5) {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world), setUserVars: () => {}, setUserVarOnce: () => {}, handlers } as unknown as World;
  const o: PikaZuoOwner & { id: number; name: string } = { id: 1, name: "小奥拉", xingbi: 100, score: 0, items: {} };
  o.pets = [makePet(tables, 7, 100, "d", 1)];
  installBattles(world, { load: async () => o, save: async () => {}, tables: async () => tables, wild: async () => ({}), today: () => "2013-10-20", rng: () => rngValue, now: () => 0 });
  installPikaZuo(world, { load: async () => o, save: async () => {}, tables: async () => tables, today: () => "2013-10-20", rng: () => rngValue });
  const call = async (key: string, params: Record<string, unknown> = {}) => {
    const out: Msg[] = [];
    const ctx = { params, session: { id: 1 }, player: { name: o.name, room: { name: "aolatree" } }, reply: (b: Record<string, unknown>, c = key.split(".")[1]) => out.push([c, b]) } as unknown as XtContext;
    await handlers.get(key)!(ctx, key);
    return out;
  };
  const get = (out: Msg[], cmd: string) => out.find(([c]) => c === cmd)?.[1] as Record<string, any> | undefined;
  /** The battle fought out with the strongest skill; heal: the player's 亚比 kept standing (for so many rounds). */
  const fight = async (heal: boolean | number) => {
    const all: Msg[] = [];
    let end: Record<string, any> | undefined;
    for (let n = 0; n < 300 && !end; n++) {
      const pet = o.pets![0];
      // A number of rounds: kept standing for them, then back to its own 体力 at most (the 99999 left over would
      // outlast the boss's 圣卡天玄, whose PP run out, as the boss's random 性格 and 天赋 allow).
      if (heal === true || (typeof heal === "number" && n < heal)) pet.hp = 99999;
      else if (typeof heal === "number" && n === heal) pet.hp = Math.min(pet.hp, maxHpOf(pet, tables));
      for (const s of pet.skills) s.pp = s.max;
      const sk = pet.skills.slice().sort((a, b) => (tables.pm.skills[String(b.id)]?.p ?? 0) - (tables.pm.skills[String(a.id)]?.p ?? 0))[0];
      const out = await call("PocketMonsterExtension.1401", { skillId: sk.id });
      all.push(...out);
      end = get(out, "2403");
    }
    return { end, all };
  };
  return { o, call, get, fight };
}

test("皮卡与小佐: the 亚比, the battle rows' skills and the two 进化石 are in the tables", () => {
  for (const r of [1439, 1440, 1441, 1442]) assert.ok(speciesOf(tables, r), `亚比 ${r}`);
  const skills = [...PIKAZUO.pets.flatMap((p) => p.skills), ...PIKAZUO.kakaxiu.modes.flatMap((m) => m?.skills ?? []), ...PIKAZUO.zuoluo.skills, ...PIKAZUO.zuoluo.golden.skills];
  for (const s of skills) assert.ok(tables.pm.skills[String(s)], `skill ${s}`);
  const o: PikaZuoOwner = { id: 2, name: "小奥拉", items: {} };
  const pika = makePet(tables, 1441, 30, "d", 2);
  assert.equal(applyPetItem(tables, o, 692, pika).ok, true);
  assert.equal(pika.race, 1442);
  const zuo = makePet(tables, 1439, 30, "d", 3);
  assert.equal(applyPetItem(tables, o, 692, zuo).ok, false);
  assert.equal(applyPetItem(tables, o, 693, zuo).ok, true);
  assert.equal(zuo.race, 1440);
});

test("皮卡与小佐: 小佐 beaten once for its egg, 皮卡 bought for 50 星币", async () => {
  const h = harness();
  assert.deepEqual(h.get(await h.call("HolidayExtension.131018PKXZC_1"), "131018PKXZC_1"), { state: 0 });
  const bought = await h.call("HolidayExtension.131018PKXZC_2", { index: 0 });
  assert.deepEqual(h.get(bought, "131018PKXZC_2"), { res: 1, bn: [{ type: 102, id: 1441, num: 1 }] });
  assert.equal(h.o.xingbi, 50);
  assert.equal(h.o.items!["5"]["1441"], 1);
  h.o.xingbi = 49;
  assert.equal(h.get(await h.call("HolidayExtension.131018PKXZC_2", { index: 1 }), "131018PKXZC_2")!.res, 101);
  const start = await h.call("PetExtension.54_22", { type: 99, handler: "131018PKXZC_f", index: 1 });
  assert.ok(JSON.stringify(start).includes("19069"), "星芒击");
  const { end } = await h.fight(true);
  assert.equal(end?.isWin, true);
  assert.equal(h.o.pikazuo?.state, 0b10);
  assert.equal(h.o.items!["5"]["1439"], 1);
  const again = await h.call("PetExtension.54_22", { type: 99, handler: "131018PKXZC_f", index: 1 });
  assert.match(String(h.get(again, "2303")?.msg), /已经战胜过小佐/);
});

test("卡卡修的超级试炼: modes drawn and cleared, a 祝福 taken, the damage's 纹章碎片 and 超级之力, then 超级纹章", async () => {
  const h = harness(0.6);
  assert.deepEqual(h.get(await h.call("HolidayExtension.131018KKXC_1"), "131018KKXC_1"), { lc: 5, kkx: 0 });
  // No mode: no 挑战.
  const refused = await h.call("PetExtension.54_22", { type: 99, handler: "131018KKXC_f", di: -1 });
  assert.match(String(h.get(refused, "2303")?.msg), /抽取/);
  const drawn = h.get(await h.call("HolidayExtension.131018KKXC_2"), "131018KKXC_2")!;
  assert.equal(drawn.cr, 1);
  assert.equal(drawn.st, 3);
  assert.deepEqual(h.get(await h.call("HolidayExtension.131018KKXC_1"), "131018KKXC_1"), { lc: 4, kkx: 3 });
  // 消除属性: 4 星币, back to 普通模式.
  assert.equal(h.get(await h.call("HolidayExtension.131018KKXC_4"), "131018KKXC_4")!.buyR, 1);
  assert.equal(h.o.xingbi, 96);
  assert.equal(h.o.pikazuo?.kkx, 1);
  // 减防祝福 (di 2) used: one fewer; the 伤害挑战 to its end.
  h.o.items!["2"] = { "696": 2 };
  const start = await h.call("PetExtension.54_22", { type: 99, handler: "131018KKXC_f", di: 2 });
  assert.equal(h.o.items!["2"]["696"], 1);
  assert.equal(h.o.pikazuo?.kkx, 0);
  assert.ok(JSON.stringify(start).includes("16282"), "圣卡天玄");
  // Standing for its first 9 rounds, then left to 卡卡修's 力量大爆发.
  const { end, all } = await h.fight(9);
  assert.ok(end, "the battle ended");
  assert.ok(JSON.stringify(all).includes("爆发出了真正的实力"), "力量大爆发");
  const dealt = h.o.pikazuo!.hurt!;
  assert.equal(end!.hurt, dealt);
  assert.ok(dealt > 0);
  // More damage than the battle's is not believed.
  const bn = h.get(await h.call("HolidayExtension.131018KKXC_5", { dg: dealt + 50000 }), "131018KKXC_5")!.bn;
  const pieces = Math.min(10, Math.ceil(dealt / 3000));
  assert.deepEqual(bn[0], { type: 2, id: 700, num: pieces });
  assert.equal(bn.length, dealt >= 30000 ? 2 : 1);
  assert.equal(h.o.pikazuo?.hurt, 0);
  // A battle of 30000: ten 纹章碎片 and a 超级之力, never more than the 30 and 3 one may have.
  h.o.items!["2"]["700"] = 25;
  h.o.pikazuo!.hurt = 31000;
  const big = h.get(await h.call("HolidayExtension.131018KKXC_5", { dg: 31000 }), "131018KKXC_5")!.bn;
  assert.deepEqual(big, [{ type: 2, id: 700, num: 5 }, { type: 2, id: 701, num: 1 }]);
  // The day's 挑战 spent: 5 星币 for one more.
  h.o.pikazuo!.used = 5;
  assert.equal(h.get(await h.call("HolidayExtension.131018KKXC_2"), "131018KKXC_2")!.cr, 0);
  const paid = h.get(await h.call("HolidayExtension.131018KKXC_3"), "131018KKXC_3")!;
  assert.equal(paid.buyR, 1);
  assert.equal(h.o.xingbi, 91);
  // 超级纹章: 30 and 3; once.
  h.o.items!["2"]["700"] = 30;
  h.o.items!["2"]["701"] = 3;
  assert.equal(h.get(await h.call("SynthesizeExtension.57_8", { id: 365, num: 1 }), "57_8")!.res, 1);
  assert.equal(h.o.items!["2"]["692"], 1);
  assert.equal(h.o.items!["2"]["700"], undefined);
  h.o.items!["2"]["700"] = 30;
  h.o.items!["2"]["701"] = 3;
  assert.equal(h.get(await h.call("SynthesizeExtension.57_8", { id: 365, num: 1 }), "57_8")!.res, 307);
});

test("佐罗门伙伴的试炼: alone it turns 金翼佐罗门 and its win brings 英勇之力; the exchanges and their limits", async () => {
  const h = harness();
  h.o.items!["2"] = { "697": 1 };
  // 降级祝福 (bit 3): 佐罗门 at Lv90.
  const start = await h.call("PetExtension.54_22", { type: 99, handler: "131018ZLMC_f", buff: 8 });
  assert.equal(h.o.items!["2"]["697"], undefined);
  assert.ok(JSON.stringify(start).includes("19070"), "光佐舞影");
  const { end, all } = await h.fight(true);
  assert.equal(end?.isWin, true);
  assert.ok(JSON.stringify(all).includes("佐罗门变身金翼佐罗门"), "金翼佐罗门");
  assert.equal(h.o.items!["2"]["699"], 1);
  // 白银许愿盒 (361: 1 and 1): three a day.
  h.o.items!["2"]["698"] = 20;
  h.o.items!["2"]["699"] = 10;
  for (let i = 0; i < 3; i++) assert.equal(h.get(await h.call("SynthesizeExtension.57_8", { id: 361, num: 1 }), "57_8")!.res, 1);
  assert.equal(h.get(await h.call("SynthesizeExtension.57_8", { id: 361, num: 1 }), "57_8")!.res, 307);
  assert.equal(h.o.items!["2"]["258"], 6);
  // 晶币 (360).
  assert.equal(h.get(await h.call("SynthesizeExtension.57_8", { id: 360, num: 1 }), "57_8")!.res, 1);
  assert.equal(h.o.score, 4999);
  // 佐罗之力 (358: 9 and 3), once.
  assert.equal(h.get(await h.call("SynthesizeExtension.57_8", { id: 358, num: 1 }), "57_8")!.res, 1);
  assert.equal(h.o.items!["2"]["693"], 1);
  assert.equal(h.o.items!["2"]["698"], 20 - 3 - 2 - 9);
  assert.equal(h.get(await h.call("SynthesizeExtension.57_8", { id: 358, num: 1 }), "57_8")!.res, 307);
  // Not enough (5 and 3): 0.
  h.o.items!["2"]["699"] = 2;
  assert.equal(h.get(await h.call("SynthesizeExtension.57_8", { id: 364, num: 1 }), "57_8")!.res, 0);
  assert.ok(PIKAZUO_EXCHANGES[364]);
});
