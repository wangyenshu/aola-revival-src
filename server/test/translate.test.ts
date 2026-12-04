// web/translate.js's Gemini Nano reading (readNano) and its choice of reader, with a stand-in
// Prompt API (no browser here): each quarter of the screen asked on its own, its boxes (0–1000,
// [ymin, xmin, ymax, xmax]) put back into the picture's coordinates, the overlaps' twice-read
// passage kept once.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";

function load(withNano: boolean, stored: Record<string, string> = {}) {
  const drawn: number[][] = [];
  const canvas = () => ({ width: 0, height: 0, getContext: () => ({ drawImage: (_p: unknown, ...a: number[]) => drawn.push(a), putImageData() {} }) });
  const store = new Map(Object.entries(stored));
  const self: Record<string, unknown> = {
    document: {
      documentElement: { classList: { contains: () => false } },
      getElementById: () => null,
      createElement: (t: string) => (t === "canvas" ? canvas() : {}),
      head: { appendChild() {} },
    },
    location: { href: "http://localhost/" },
    localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) },
    navigator: { languages: ["en"] },
    addEventListener() {},
    setTimeout,
    URL,
    JSON,
    Math,
    Number,
    String,
    Array,
    Map,
    RegExp,
    Promise,
  };
  if (withNano) self.LanguageModel = {};
  self.self = self;
  self.window = self;
  vm.createContext(self);
  vm.runInContext(readFileSync(new URL("../../web/translate.js", import.meta.url), "utf8"), self);
  return { api: self.AolaTranslate as any, drawn };
}

test("翻译画面: Gemini Nano is the default reader where the browser has it; tesseract.js where chosen or where it has not", () => {
  assert.equal(load(true).api.method(), "nano");
  assert.equal(load(true, { "aola-revival-ocr": "tesseract" }).api.method(), "tesseract");
  assert.equal(load(false).api.method(), "tesseract");
});

test("翻译画面: Gemini Nano reads four quarters; their boxes into the picture, a passage of two quarters once", async () => {
  const { api, drawn } = load(true);
  const answers = [
    // The top left quarter: a button, and a dialogue of two lines.
    { items: [{ text: "进入 挑战", box: [100, 100, 150, 300], lines: 1 }, { text: "你好", box: [500, 800, 600, 1000], lines: 2 }] },
    // The top right: the same dialogue, read again where the quarters overlap (its box in this quarter).
    { items: [{ text: "你好", box: [500, 0, 600, 200], lines: 2 }, { text: "Lv100", box: [0, 0, 50, 50] }] },
    { items: [] },
    // A bad box and a text without Chinese are left out.
    { items: [{ text: "确定", box: [300, 300, 200, 400] }, { text: "OK", box: [0, 0, 10, 10] }] },
  ];
  let asked = 0;
  const session = {
    clone: async () => ({
      prompt: async (msgs: any[], opts: any) => {
        assert.equal(msgs[0].content[1].type, "image");
        assert.ok(opts.responseConstraint, "a JSON schema");
        return JSON.stringify(answers[asked++]);
      },
      destroy() {},
    }),
  };
  const pic = { width: 1920, height: 1120 };
  // Out of the page's own realm (its arrays are its own).
  const found = JSON.parse(JSON.stringify(await api.readNano(session, pic)));
  assert.equal(asked, 4);
  const tw = Math.round(1920 * 0.56);
  const th = Math.round(1120 * 0.56);
  assert.deepEqual(drawn.map((d) => [d[0], d[1]]), [[0, 0], [1920 - tw, 0], [0, 1120 - th], [1920 - tw, 1120 - th]]);
  assert.deepEqual(found.map((p: any) => p.text), ["进入挑战", "你好"]);
  const button = found[0];
  assert.deepEqual([button.x0, button.y0, button.x1, button.y1].map(Math.round), [Math.round(tw * 0.1), Math.round(th * 0.1), Math.round(tw * 0.3), Math.round(th * 0.15)]);
  assert.equal(found[1].lines, 2);
});
