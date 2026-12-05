// web/translate.js's Gemini Nano reading (readNano) and its choice of reader, with a stand-in
// Prompt API (no browser here): each quarter of the screen asked on its own, its boxes (0–1000,
// [ymin, xmin, ymax, xmax]) put back into the picture's coordinates, the overlaps' twice-read
// passage kept once; an answer streamed, cut short when it repeats itself or takes too long (the API
// of June 2026 hung so), what came whole of it kept.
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
    clearTimeout,
    setInterval,
    clearInterval,
    AbortController,
    Date,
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

/** A stream of the pieces given (strings), then one that never ends when hang is set. */
function stream(pieces: string[], hang = false) {
  let i = 0;
  return {
    getReader: () => ({
      read: () => (i < pieces.length ? Promise.resolve({ done: false, value: pieces[i++] }) : hang ? new Promise(() => {}) : Promise.resolve({ done: true })),
    }),
  };
}

function nanoSession(answers: Array<() => unknown>) {
  let asked = 0;
  let destroyed = 0;
  const session = {
    clone: async () => ({
      promptStreaming: (msgs: any[], opts: any) => {
        assert.equal(msgs[0].content[1].type, "image");
        assert.equal(opts.responseConstraint.properties.items.maxItems, 40, "a list of forty at most");
        assert.ok(opts.signal, "stoppable");
        return answers[asked++]();
      },
      destroy() {
        destroyed++;
      },
    }),
  };
  return { session, asked: () => asked, destroyed: () => destroyed };
}

const item = (text: string, y: number) => JSON.stringify({ text, box: [y, 100, y + 50, 300], lines: 1 });

test("翻译画面: Gemini Nano's answer streamed, in pieces or whole so far; one repeating itself stopped, what came kept", async () => {
  const { api } = load(true);
  api.NANO.repeats = 3;
  const loop = ['{"items":[' + item("开始", 100)];
  for (let k = 0; k < 50; k++) loop.push("," + item("开始", 100));
  const s = nanoSession([
    // The new part each time.
    () => stream(['{"items":[', item("进入挑战", 100), "," + item("关闭", 300), "]}"]),
    // The whole so far each time.
    () => stream(['{"items":[', '{"items":[' + item("商店", 500), '{"items":[' + item("商店", 500) + "]}"]),
    // The same passage over and over, never closed: stopped after its fourth time.
    () => stream(loop, true),
    () => stream(['{"items":[]}']),
  ]);
  const found = JSON.parse(JSON.stringify(await api.readNano(s.session, { width: 1920, height: 1120 })));
  assert.equal(s.asked(), 4);
  assert.equal(s.destroyed(), 4, "each quarter's session let go");
  assert.deepEqual(found.map((p: any) => p.text).sort(), ["商店", "开始", "关闭", "进入挑战"].sort());
});

test("翻译画面: a Gemini Nano that does not answer is given up: tesseract.js then, with why; a later quarter past its time ends the reading", async () => {
  const { api } = load(true);
  Object.assign(api.NANO, { firstMs: 300, tileMs: 200, idleMs: 100 });
  // Its first quarter never answers.
  const silent = nanoSession([() => stream([], true)]);
  await assert.rejects(api.readNano(silent.session, { width: 1920, height: 1120 }), /Gemini Nano 太慢.*第 1 块/);
  assert.equal(silent.destroyed(), 1);
  // Its clone never comes.
  const stuck = { clone: () => new Promise(() => {}) };
  await assert.rejects(api.readNano(stuck, { width: 1920, height: 1120 }), /Gemini Nano 太慢/);
  // The first quarter read, the second past its time with one passage whole: those two kept, no third asked.
  const slow = nanoSession([() => stream(['{"items":[' + item("你好", 100) + "]}"]), () => stream(['{"items":[' + item("再见", 600) + ',{"text":"半'], true)]);
  const found = JSON.parse(JSON.stringify(await api.readNano(slow.session, { width: 1920, height: 1120 })));
  assert.equal(slow.asked(), 2);
  assert.deepEqual(found.map((p: any) => p.text), ["你好", "再见"]);
});

test("翻译画面: an answer past Gemini Nano's output limit keeps what came whole; a quarter that fails after others keeps theirs", async () => {
  const { api } = load(true);
  const capped = (pieces: string[]) => {
    let i = 0;
    return {
      getReader: () => ({
        read: () => {
          if (i < pieces.length) return Promise.resolve({ done: false, value: pieces[i++] });
          const e = new Error("The response exceeded output limits and was truncated.");
          e.name = "QuotaExceededError";
          return Promise.reject(e);
        },
      }),
    };
  };
  const s = nanoSession([
    () => capped(['{"items":[' + item("背包", 100), ',{"text":"背']),
    () => stream(['{"items":[' + item("任务", 600) + "]}"]),
    () => {
      throw new Error("NotSupportedError");
    },
  ]);
  const found = JSON.parse(JSON.stringify(await api.readNano(s.session, { width: 1920, height: 1120 })));
  assert.equal(s.asked(), 3);
  assert.deepEqual(found.map((p: any) => p.text), ["背包", "任务"]);
});
