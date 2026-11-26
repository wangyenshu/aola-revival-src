import assert from "node:assert/strict";
import { test } from "node:test";
import { installWeeklyGames, WEEKLY_GAME, type WeeklyGameOwner } from "../src/game/sfs2013/weeklygames.ts";
import type { PetTables } from "../src/game/sfs2013/pets.ts";
import type { World, XtContext, XtHandler } from "../src/game/sfs2013/server.ts";

test("周刊's page games: an issue's 奖励 once, the check after", async () => {
  const handlers = new Map<string, XtHandler>();
  const world = { xt: (k: string, h: XtHandler) => (handlers.set(k, h), world) } as unknown as World;
  const o: WeeklyGameOwner = { id: 1, name: "小奥拉", score: 0 } as WeeklyGameOwner;
  installWeeklyGames(world, { load: async () => o, save: async () => {}, tables: async () => ({}) as PetTables });
  const last = async (key: string, params: Record<string, unknown>) => {
    const out: Record<string, any>[] = [];
    await handlers.get("OneOffExtension." + key)!({ params, reply: (b: Record<string, unknown>) => out.push(b) } as unknown as XtContext, key);
    return out.at(-1)!;
  };
  assert.equal((await last("cmdCheckPaintGameBonus", { wi: 99 })).res, false);
  assert.deepEqual(await last("gainPaintGameBonus", { wi: 99 }), { res: true, gf: `100:0:${WEEKLY_GAME.coins}` });
  assert.equal(o.score, WEEKLY_GAME.coins);
  assert.equal((await last("gainPaintGameBonus", { wi: 99 })).res, false);
  assert.equal((await last("cmdCheckPaintGameBonus", { wi: 99 })).res, true);
  assert.equal((await last("setGuessGame", { wi: 32 })).res, true, "a game of its own");
});
