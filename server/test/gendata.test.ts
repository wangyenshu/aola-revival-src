import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";

// The data classes generated from the tables (rebuild/gen) must keep up with them: a 亚比 added
// to pmdata.json without tools/gen_petmes.py run again is named 亚比<id> in the 图鉴.
const repo = new URL("../../", import.meta.url);
const pm = JSON.parse(readFileSync(new URL("rebuild/static/www.9aola.com/revival/pmdata.json", repo), "utf8"));

test("gen_petmes: every 亚比 and skill of pmdata.json is in PetMesData", () => {
  const src = readFileSync(new URL("rebuild/gen/petmes/mmo/pet/petskillmessage/PetMesData.as", repo), "utf8");
  const [pets, skills] = src.split("public static const skills");
  const petIds = new Set([...pets.matchAll(/^\s+"(\d+)":\[/gm)].map((m) => m[1]));
  const skillIds = new Set([...skills.matchAll(/^\s+"(\d+)":\[/gm)].map((m) => m[1]));
  assert.deepEqual(Object.keys(pm.species).filter((id) => !petIds.has(id)), []);
  assert.deepEqual(Object.keys(pm.skills).filter((id) => !skillIds.has(id)), []);
  for (const [id, sp] of Object.entries(pm.species) as [string, { n: string }][]) {
    assert.ok(pets.includes(`"${id}":[${JSON.stringify(sp.n)}`), `${id} ${sp.n}`);
  }
});

test("gen_petclothes: each later walking figure's skin is in game/; the 超系 亚比 of the 工具箱 follow", () => {
  const src = readFileSync(new URL("rebuild/gen/petfollow/mmo/petfollow/PetClothesExtra.as", repo), "utf8");
  const rows = [...src.matchAll(/^\s+\[(\d+),(\d+),"[^"]*","\w+","\w+","\w+","\w+","\d*","(\w+)"\]/gm)];
  const skinDir = new URL("game/www.9aola.com/skin/", repo);
  if (existsSync(skinDir)) {
    const skins = new Set(readdirSync(skinDir).map((f) => f.split("%3F")[0].replace(/\.swf$/, "")));
    assert.deepEqual(rows.filter((r) => !skins.has(r[3])).map((r) => r[3]), []);
  }
  const races = new Set(rows.map((r) => Number(r[1])));
  // 勇者兰斯洛, 弑神者兰斯洛, 星魔, 圣·帝伊, 亚诺, 龙胆赵云, 卧龙诸葛, 鬼才司马, 神威吕布, 蓝宝神将, 神·幻尊星瞬.
  for (const r of [2438, 2439, 2440, 2444, 2467, 2514, 2600, 2630, 2664, 2666, 2670]) assert.ok(races.has(r), String(r));
});
