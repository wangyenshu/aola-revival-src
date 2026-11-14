// docs/CHANCES.md is what tools/gen_chances.ts writes from the code and the tables.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { chancesPage, skillChances } from "../../tools/gen_chances.ts";

test("docs/CHANCES.md is up to date (node tools/gen_chances.ts)", () => {
  const page = readFileSync(new URL("../../docs/CHANCES.md", import.meta.url), "utf8");
  assert.equal(page, chancesPage());
});

test("a skill's rolls in a few words; a number the words do not give is marked *", () => {
  assert.deepEqual(skillChances("攻击对方单体，30%概率令对方麻痹"), ["对方麻痹 30%"]);
  assert.deepEqual(skillChances("攻击对方单体，一定概率令对方害怕"), ["对方害怕 30%*"]);
  assert.deepEqual(skillChances("命中则50%概率削弱对方防御1级，25%概率削2级，15%概率削3级，5%概率削4级"), ["对方防御 -1级 50%、-2级 25%、-3级 15%、-4级 5%"]);
});
