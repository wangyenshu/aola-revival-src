// 屏幕翻译: a button under the game that reads the Chinese on the game's screen and shows it
// translated over the game. The picture is the game's own (control/ScreenSnapshot: the
// revivalSnapshot callback, grey, at twice its size). Two ways to read it, chosen beside the button
// (kept in localStorage): Chrome's own Gemini Nano (the Prompt API, LanguageModel, with an image
// input; the default where the browser has it), which is asked for each Chinese passage of four
// overlapping quarters of the screen and where it is (streamed, each quarter time-boxed: limits in NANO);
// or tesseract.js on this page, from ocr/ (its
// worker, the LSTM cores and the chi_sim words: scripts/build-static.mjs copies them from
// node_modules), which is also what is used when Gemini Nano cannot run. The translation is the
// browser's own, on the computer: its Translator API where it has one (Chrome); else Gemini Nano
// for the languages it writes (English, 日本語, Español, Deutsch, Français); else the words read are
// laid over the game as they are, in Chinese (lang zh-CN), for the browser's own page translation
// to translate (Firefox: its translation button in the address bar). Nothing is sent anywhere. Not
// in the 2013 page.
(() => {
  const html = document.documentElement;
  // A mod exported as a game of its own has no ocr/ (tools/mod-sdk/export.mjs).
  if (html.classList.contains("solo")) return;
  const SCALE = 2;
  const W = 960;
  const H = 560;
  const OCR = new URL("ocr/", location.href).href;
  const KEY = "aola-revival-translate";
  const OCR_KEY = "aola-revival-ocr";
  /** The ways to read the screen: Gemini Nano (Chrome's Prompt API) and tesseract.js. */
  const METHODS = [["nano", "Gemini Nano"], ["tesseract", "Tesseract.js"]];
  const hasNano = () => "LanguageModel" in self;
  /** What Gemini Nano writes (the Prompt API's output languages). */
  const NANO_LANGS = ["en", "ja", "es", "de", "fr"];
  const LANGS = [
    ["en", "English"], ["ja", "日本語"], ["ko", "한국어"], ["vi", "Tiếng Việt"], ["th", "ไทย"], ["id", "Bahasa Indonesia"],
    ["ms", "Bahasa Melayu"], ["es", "Español"], ["pt", "Português"], ["fr", "Français"], ["de", "Deutsch"], ["it", "Italiano"],
    ["ru", "Русский"], ["tr", "Türkçe"], ["ar", "العربية"],
  ];
  const CJK = /[㐀-鿿豈-﫿]/;
  const cache = new Map();
  let worker = null;
  /** Gemini Nano's sessions: the reader (image in) and the translator of each language. */
  let nanoReader = null;
  const nanoWriters = new Map();
  let busy = false;
  /** Which of grab()'s pictures is being read. */
  let pass = 0;
  let layer = null;
  let ui = null;

  const read = (key = KEY) => {
    try {
      return localStorage.getItem(key) || "";
    } catch (e) {
      return "";
    }
  };
  const keep = (v, key = KEY) => {
    try {
      localStorage.setItem(key, v);
    } catch (e) {}
  };
  /** The way chosen: Gemini Nano unless tesseract.js was chosen, or the browser has no Prompt API. */
  const method = () => (hasNano() && read(OCR_KEY) !== "tesseract" ? "nano" : "tesseract");
  const browserLang = () => {
    for (const l of navigator.languages || [navigator.language || ""]) {
      const base = String(l).toLowerCase().split("-")[0];
      if (base && base !== "zh" && LANGS.some(([c]) => c === base)) return base;
    }
    return "en";
  };

  function install() {
    const news = document.getElementById("news");
    if (!news || document.getElementById("tr")) return;
    const style = document.createElement("style");
    style.textContent =
      "#tr{margin:0 0 4px}#tr button{font:12px SimSun,'宋体','Microsoft YaHei',sans-serif;padding:1px 10px;border:1px solid #2b8fe0;border-radius:10px;" +
      "background:linear-gradient(#ffffff,#cfeafd);color:#1a5fa8;cursor:pointer}#tr button:disabled{opacity:.6;cursor:default}" +
      "#tr select{font-size:12px;margin-left:6px}#trMsg{margin-left:8px;color:#2b6aa3}html.bare #tr{display:none}" +
      "#trLayer{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:6}" +
      "#trLayer div{position:absolute;pointer-events:auto;box-sizing:border-box;padding:1px 4px;border-radius:4px;background:rgba(8,30,62,.86);" +
      "color:#fff;font-family:Arial,'Microsoft YaHei',sans-serif;line-height:1.2;box-shadow:0 1px 4px rgba(0,0,0,.45);cursor:pointer;overflow-wrap:break-word}";
    document.head.appendChild(style);
    const bar = document.createElement("div");
    bar.id = "tr";
    const go = document.createElement("button");
    go.type = "button";
    go.textContent = "翻译画面";
    const to = document.createElement("select");
    to.title = "翻译成";
    for (const [code, name] of LANGS) to.add(new Option(name, code));
    to.value = LANGS.some(([c]) => c === read()) ? read() : browserLang();
    to.onchange = () => keep(to.value);
    // The language is the Translator API's (or Gemini Nano's); the browser's page translation has its own.
    if (!("Translator" in self) && !hasNano()) to.style.display = "none";
    const how = document.createElement("select");
    how.title = "识别方式";
    for (const [code, name] of METHODS) how.add(new Option(name, code));
    how.value = method();
    how.onchange = () => keep(how.value, OCR_KEY);
    // Without the Prompt API there is only tesseract.js.
    if (!hasNano()) how.style.display = "none";
    const msg = document.createElement("span");
    msg.id = "trMsg";
    bar.append(go, to, how, msg);
    news.insertBefore(bar, news.querySelector("ul"));
    ui = { go, to, how, msg };
    go.onclick = () => (layer ? close() : run(to.value));
    addEventListener("keydown", (e) => {
      if (e.key === "Escape" && layer) close();
    });
  }

  const say = (t) => ui && (ui.msg.textContent = t || "");
  const label = (t) => ui && (ui.go.textContent = t);

  function close() {
    if (layer) layer.remove();
    layer = null;
    label("翻译画面");
    say("");
  }

  /**
   * The screen as the game draws it, on two canvases (SCALE × the game's size): grey, for the dark
   * words on light panels, and its white alone (white words with a dark edge: the buttons' names, the
   * signs), black on white.
   */
  async function grab() {
    const p = window.aolaPlayer;
    if (!p || typeof p.revivalSnapshot !== "function") throw new Error("进入游戏以后才可以翻译。");
    const s = String(p.revivalSnapshot(SCALE) || "");
    const a = s.indexOf(",");
    const b = s.indexOf(",", a + 1);
    if (a < 0 || b < 0) throw new Error("没有拿到游戏的画面。");
    const w = Number(s.slice(0, a));
    const h = Number(s.slice(a + 1, b));
    const bin = atob(s.slice(b + 1));
    const z = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) z[i] = bin.charCodeAt(i);
    const raw = new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer());
    // Three thirds of the picture in the red, green and blue of one a third as wide (ARGB).
    const third = w / 3;
    const grey = new ImageData(w, h);
    const white = new ImageData(w, h);
    const g = grey.data;
    const wh = white.data;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < third; x++) {
        const i = (y * third + x) * 4;
        for (let k = 0; k < 3; k++) {
          const o = (y * w + x + k * third) * 4;
          const v = raw[i + 1 + k];
          g[o] = g[o + 1] = g[o + 2] = v;
          wh[o] = wh[o + 1] = wh[o + 2] = v >= 240 ? 0 : 255;
          g[o + 3] = wh[o + 3] = 255;
        }
      }
    }
    return [grey, white].map((img) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      c.getContext("2d").putImageData(img, 0, 0);
      return c;
    });
  }

  function script(src) {
    return new Promise((ok, fail) => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = ok;
      s.onerror = () => fail(new Error("没有 " + src));
      document.head.appendChild(s);
    });
  }

  async function reader() {
    if (worker) return worker;
    if (!window.Tesseract) await script(OCR + "tesseract.min.js");
    worker = await window.Tesseract.createWorker("chi_sim", 1, {
      workerPath: OCR + "worker.min.js",
      corePath: OCR + "core/",
      langPath: OCR + "lang/",
      logger: (m) => {
        if (!busy) return;
        if (m.status === "recognizing text") label(`识别中 ${Math.round(((pass + (m.progress || 0)) / 2) * 100)}%`);
        else if (/load|initializ/.test(m.status || "")) label("准备中…");
      },
    });
    // The screen's words lie here and there (buttons, names, a dialogue): sparse text.
    await worker.setParameters({ tessedit_pageseg_mode: "11" });
    return worker;
  }

  /** The text without the spaces the reader puts between Chinese characters. */
  const clean = (t) =>
    String(t || "")
      .replace(/\s+/g, " ")
      .replace(/(?<=[^\x00-\xff]) (?=[^\x00-\xff])/g, "")
      .replace(/(?<=[^\x00-\xff]) (?=[\x00-\xff])|(?<=[\x00-\xff]) (?=[^\x00-\xff])/g, "")
      .trim();

  /** How much of the smaller of a and b the two share. */
  const overlap = (a, b) => {
    const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
    const h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
    if (w <= 0 || h <= 0) return 0;
    return (w * h) / Math.min((a.x1 - a.x0) * (a.y1 - a.y0), (b.x1 - b.x0) * (b.y1 - b.y0));
  };

  /**
   * The lines read on the pictures (a line both read: the surer reading), one block for the lines of
   * one passage (under each other, the same size).
   */
  function passages(results) {
    let lines = [];
    for (const data of results)
      for (const bl of data.blocks || [])
        for (const pa of bl.paragraphs || [])
          for (const ln of pa.lines || []) {
            const text = clean(ln.text);
            // Strokes of the pictures read as 一, 二 or 丨 are not words.
            const han = (text.replace(/[一二丨]/g, "").match(new RegExp(CJK.source, "g")) || []).length;
            if (!han || ln.confidence < 45 || (han < 2 && ln.confidence < 80)) continue;
            const { x0, y0, x1, y1 } = ln.bbox;
            lines.push({ text, x0, y0, x1, y1, sure: ln.confidence });
          }
    lines.sort((a, b) => b.sure - a.sure);
    lines = lines.filter((l, i) => !lines.slice(0, i).some((m) => overlap(l, m) > 0.5));
    lines.sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0);
    const out = [];
    for (const l of lines) {
      const h = l.y1 - l.y0;
      const g = out.find((p) => {
        const ph = p.last.y1 - p.last.y0;
        const gap = l.y0 - p.last.y1;
        return gap >= -h * 0.2 && gap <= h * 0.9 && Math.abs(ph - h) <= Math.max(ph, h) * 0.35 &&
          l.x0 < p.x1 + h && l.x1 > p.x0 - h && Math.abs(l.x0 - p.x0) <= h * 2.5;
      });
      if (g) {
        g.text += l.text;
        g.x0 = Math.min(g.x0, l.x0);
        g.x1 = Math.max(g.x1, l.x1);
        g.y1 = l.y1;
        g.lines++;
        g.last = l;
      } else out.push({ ...l, lines: 1, last: l });
    }
    return out;
  }

  /** p, or a failure after ms. */
  /** p, or a "timeout" Error after ms (its timer let go when p settles first). */
  const within = (p, ms) => {
    let timer;
    const late = new Promise((_, no) => {
      timer = setTimeout(() => no(new Error("timeout")), ms);
    });
    return Promise.race([p, late]).finally(() => clearTimeout(timer));
  };

  /**
   * The browser's own translator (the Translator API), or null. Called while the click still counts
   * (a translator still to be downloaded needs it); one that takes long to come is not waited for.
   */
  async function translator(to) {
    try {
      if ("Translator" in self) {
        const opts = { sourceLanguage: "zh", targetLanguage: to };
        if ((await within(self.Translator.availability(opts), 10000)) !== "unavailable") {
          const t = await within(self.Translator.create(opts), 30000);
          return (s) => within(t.translate(s), 20000);
        }
      }
    } catch (e) {}
    return null;
  }

  // ---------------------------------------------------------------- Gemini Nano (the Prompt API)

  /** Gemini Nano's model (downloaded the first time an origin uses it: its progress on the button). */
  async function nanoModel(opts) {
    const a = await within(self.LanguageModel.availability(opts), 10000);
    if (a === "unavailable") return null;
    return within(
      self.LanguageModel.create({
        ...opts,
        monitor(m) {
          m.addEventListener("downloadprogress", (e) => label(`下载 Gemini Nano ${Math.round((e.loaded || 0) * 100)}%`));
        },
      }),
      // A first download is large: waited for, but not for ever.
      a === "available" ? 60000 : 30 * 60000,
    );
  }

  /** Gemini Nano able to look at a picture, or null. Called while the click still counts. */
  async function nanoReaderSession() {
    if (nanoReader) return nanoReader;
    try {
      nanoReader = await nanoModel({
        expectedInputs: [{ type: "text", languages: ["en"] }, { type: "image" }],
        expectedOutputs: [{ type: "text", languages: ["en"] }],
      });
    } catch (e) {
      nanoReader = null;
    }
    return nanoReader;
  }

  /** Gemini Nano writing `to` (one of NANO_LANGS), as a translator like translator()'s, or null. */
  async function nanoTranslator(to) {
    if (!hasNano() || !NANO_LANGS.includes(to)) return null;
    try {
      let s = nanoWriters.get(to);
      if (!s) {
        s = await nanoModel({ expectedInputs: [{ type: "text", languages: ["en"] }], expectedOutputs: [{ type: "text", languages: [to] }] });
        if (!s) return null;
        nanoWriters.set(to, s);
      }
      const name = (LANGS.find(([c]) => c === to) || [to, to])[1];
      return async (text) => {
        const one = await s.clone();
        try {
          const out = await within(
            one.prompt(
              `Translate this text from 奥拉星, a Chinese children's online game about raising and battling monsters (亚比), into ${name}. ` +
                `Keep the names of monsters, people and places as names. Reply with the translation only.\n\n${text}`,
            ),
            30000,
          );
          return String(out || "").trim() || text;
        } finally {
          one.destroy();
        }
      };
    } catch (e) {
      return null;
    }
  }

  /**
   * What Gemini Nano is asked to give for each part of the screen: its Chinese passages and where they are.
   * Forty at most: an answer under a schema with an open-ended list can go on repeating itself until the
   * model's output limit (Chrome's Prompt API of June 2026 hung so, its new LiteRT runtime).
   */
  const NANO_MOST_ITEMS = 40;
  const NANO_SCHEMA = {
    type: "object",
    properties: {
      items: {
        type: "array",
        maxItems: NANO_MOST_ITEMS,
        items: {
          type: "object",
          properties: {
            text: { type: "string" },
            box: { type: "array", items: { type: "integer", minimum: 0, maximum: 1000 }, minItems: 4, maxItems: 4 },
            lines: { type: "integer", minimum: 1, maximum: 20 },
          },
          required: ["text", "box"],
        },
      },
    },
    required: ["items"],
  };
  const NANO_ASK =
    "This picture is part of a screenshot of 奥拉星, a Chinese children's online game. Find every piece of Chinese text in it: " +
    "buttons, titles, names, numbers with Chinese words, dialogue and the text on signs and panels. For each, give the text exactly " +
    "as written (Simplified Chinese; do not translate it), its box as [ymin, xmin, ymax, xmax] scaled from 0 to 1000 over this " +
    "picture, and how many lines it takes. Give the lines of one sentence or paragraph together as one item, and each piece of " +
    "text once. Leave out text that is not Chinese, and text cut off at the picture's edge. If there is no Chinese text, give an " +
    "empty list.";
  /**
   * A quarter's limits: its whole answer (the first quarter's longer: the model takes up the picture then), a
   * wait between two pieces of it, and its length (a runaway answer, the same passages over and over).
   */
  const NANO = { firstMs: 120000, tileMs: 60000, idleMs: 45000, mostChars: 8000, repeats: 3 };

  /** The whole items in an answer, cut short or not (each a {…} of its own: they hold no braces). */
  function nanoItems(out) {
    try {
      const all = JSON.parse(out);
      if (all && Array.isArray(all.items)) return all.items;
    } catch (e) {}
    const items = [];
    for (const m of String(out).matchAll(/\{[^{}]*\}/g)) {
      try {
        items.push(JSON.parse(m[0]));
      } catch (e) {}
    }
    return items;
  }

  /**
   * Gemini Nano's answer for one quarter (c, a canvas), streamed: { out, why } where why says why it was cut
   * short ("time": past its time, "loop": repeating itself or too long) or is "" (whole). show(n) is told
   * how much has come. A session that does not answer (its clone or its answer) is given up.
   */
  async function nanoAsk(session, c, first, show) {
    const stop = new AbortController();
    const until = Date.now() + (first ? NANO.firstMs : NANO.tileMs);
    let one = null;
    let out = "";
    let why = "";
    try {
      one = await within(session.clone({ signal: stop.signal }), NANO.idleMs);
      const msgs = [{ role: "user", content: [{ type: "text", value: NANO_ASK }, { type: "image", value: c }] }];
      const opts = { responseConstraint: NANO_SCHEMA, signal: stop.signal };
      if (typeof one.promptStreaming !== "function") {
        out = String((await within(one.prompt(msgs, opts), until - Date.now())) || "");
        return { out, why };
      }
      const reader = one.promptStreaming(msgs, opts).getReader();
      for (;;) {
        const left = until - Date.now();
        if (left <= 0) {
          why = "time";
          break;
        }
        let r;
        try {
          r = await within(reader.read(), Math.min(left, NANO.idleMs));
        } catch (e) {
          if (e && e.message === "timeout") {
            why = "time";
            break;
          }
          throw e;
        }
        if (r.done) break;
        const piece = String(r.value || "");
        // Whole so far (as the API first streamed) or the new part (as it streams now).
        out = out && piece.startsWith(out) ? piece : out + piece;
        show(out.length);
        if (out.length > NANO.mostChars) {
          why = "loop";
          break;
        }
        const seen = new Map();
        for (const m of out.matchAll(/"text"\s*:\s*"((?:[^"\\]|\\.)*)"/g)) seen.set(m[1], (seen.get(m[1]) || 0) + 1);
        if ([...seen.values()].some((n) => n > NANO.repeats)) {
          why = "loop";
          break;
        }
      }
      return { out, why };
    } catch (e) {
      if (e && e.message === "timeout") return { out, why: "time" };
      // Its output limit reached ("The response exceeded output limits and was truncated"): a runaway answer.
      if (e && e.name === "QuotaExceededError" && out) return { out, why: "loop" };
      throw e;
    } finally {
      stop.abort();
      if (one) one.destroy();
    }
  }

  /**
   * The passages Gemini Nano reads on the picture (grey, SCALE × the game's size): four overlapping quarters,
   * each asked on its own (the screen's small words read better so), in the picture's coordinates as
   * passages() gives them; a passage two quarters both read, once. A quarter cut short gives what came of it
   * whole; one past its time ends the reading (the next would be as slow): with nothing read yet, it fails
   * (an Error whose message says why), and tesseract.js reads the screen instead.
   */
  async function readNano(session, pic) {
    const W2 = pic.width;
    const H2 = pic.height;
    const tw = Math.round(W2 * 0.56);
    const th = Math.round(H2 * 0.56);
    const tiles = [];
    for (const ty of [0, H2 - th]) for (const tx of [0, W2 - tw]) tiles.push([tx, ty]);
    let found = [];
    const began = Date.now();
    for (let i = 0; i < tiles.length; i++) {
      const [tx, ty] = tiles[i];
      const c = document.createElement("canvas");
      c.width = tw;
      c.height = th;
      c.getContext("2d").drawImage(pic, tx, ty, tw, th, 0, 0, tw, th);
      // Its time so far and how much of its answer has come, so that a slow quarter is not taken for a stop.
      let got = 0;
      const shown = () => label(`识别中 ${i + 1}/${tiles.length} · ${Math.round((Date.now() - began) / 1000)}秒${got ? ` · ${got}字` : ""}`);
      shown();
      const tick = setInterval(shown, 1000);
      let answer;
      try {
        answer = await nanoAsk(session, c, i === 0, (n) => {
          got = n;
          shown();
        });
      } catch (e) {
        // A quarter that failed: the others' passages if there are any, else tesseract.js.
        if (!found.length) throw e;
        break;
      } finally {
        clearInterval(tick);
      }
      for (const it of nanoItems(answer.out)) {
        const text = clean(it && it.text);
        const b = it && it.box;
        if (!text || !CJK.test(text) || !Array.isArray(b) || b.length !== 4) continue;
        const [ymin, xmin, ymax, xmax] = b.map((v) => Math.max(0, Math.min(1000, Number(v) || 0)));
        if (xmax <= xmin || ymax <= ymin) continue;
        found.push({
          text,
          x0: tx + (xmin / 1000) * tw,
          y0: ty + (ymin / 1000) * th,
          x1: tx + (xmax / 1000) * tw,
          y1: ty + (ymax / 1000) * th,
          lines: Math.max(1, Math.min(20, Number(it.lines) | 0 || 1)),
        });
      }
      if (answer.why === "time") {
        if (!found.length) throw new Error(`Gemini Nano 太慢（${Math.round((Date.now() - began) / 1000)} 秒没有读完第 ${i + 1} 块）`);
        break;
      }
    }
    // The overlaps of the quarters: the same passage (or most of it) twice, the longer kept.
    found.sort((a, b) => b.text.length - a.text.length);
    found = found.filter((p, i) => !found.slice(0, i).some((q) => overlap(p, q) > 0.5 || (q.text.includes(p.text) && overlap(p, q) > 0)));
    found.sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0);
    return found;
  }

  /** Where the game's (0, 0) and its scale are in #stage (Ruffle letterboxes it into its element). */
  function place(stage) {
    const p = window.aolaPlayer;
    const sr = stage.getBoundingClientRect();
    const pr = p && p.getBoundingClientRect ? p.getBoundingClientRect() : sr;
    const k = Math.min(pr.width / W, pr.height / H) || 1;
    return { k, ox: pr.left - sr.left + (pr.width - W * k) / 2, oy: pr.top - sr.top + (pr.height - H * k) / 2 };
  }

  function show(stage, found, to) {
    if (layer) layer.remove();
    layer = document.createElement("div");
    layer.id = "trLayer";
    stage.appendChild(layer);
    const { k, ox, oy } = place(stage);
    const f = k / SCALE;
    for (const p of found) {
      const d = document.createElement("div");
      const w = (p.x1 - p.x0) * f;
      const lh = ((p.y1 - p.y0) / p.lines) * f;
      d.style.left = "0px";
      d.style.top = oy + p.y0 * f + "px";
      d.style.minWidth = w + "px";
      d.style.maxWidth = Math.max(w, 260 * k) + "px";
      d.style.fontSize = Math.max(11, Math.min(18, lh * 0.78)) + "px";
      d.textContent = p.out;
      d.title = p.text;
      d.lang = p.out === p.text ? "zh-CN" : to;
      d.onclick = () => d.remove();
      layer.appendChild(d);
      // Where the words were, kept inside the game's picture (measured at the left, where it has room).
      d.style.left = Math.max(ox, Math.min(ox + p.x0 * f, ox + W * k - d.offsetWidth)) + "px";
    }
    label("关闭翻译");
  }

  /** The passages tesseract.js reads on the two pictures. */
  async function readTesseract(pics) {
    const ocr = await reader();
    const results = [];
    for (pass = 0; pass < pics.length; pass++) results.push((await ocr.recognize(pics[pass], {}, { blocks: true, text: false })).data);
    return passages(results);
  }

  async function run(to) {
    if (busy) return;
    to = to || (ui && ui.to.value) || browserLang();
    const stage = document.getElementById("stage");
    if (!stage) return;
    busy = true;
    if (ui) ui.go.disabled = true;
    // Both asked for while the click still counts (a model still to be downloaded needs it).
    const tr = translator(to);
    const nano = method() === "nano" ? nanoReaderSession() : null;
    // Gemini Nano translates where the browser has no Translator API (asked for now for the same reason).
    const ntr = !("Translator" in self) ? nanoTranslator(to) : null;
    let note = "";
    try {
      label("准备中…");
      say("");
      const pics = await grab();
      let found = null;
      if (nano) {
        const session = await nano;
        if (session) {
          try {
            found = await readNano(session, pics[0]);
          } catch (e) {
            found = null;
            note = e && /Gemini Nano/.test(e.message || "") ? e.message : "";
          }
        }
        // Gemini Nano could not read it (not on this computer, too slow, or it failed): tesseract.js reads it.
        if (!found) note = (note || "Gemini Nano 用不了") + "，改用 Tesseract.js";
      }
      if (!found) found = await readTesseract(pics);
      if (!found.length) {
        say(note ? note + " · 画面上没有找到中文。" : "画面上没有找到中文。");
        label("翻译画面");
        return;
      }
      label("翻译中…");
      const t = (await tr) || (await (ntr || nanoTranslator(to)));
      let failed = 0;
      for (const p of found) p.out = p.text;
      for (const p of found) {
        if (!t) break;
        const key = to + "\n" + p.text;
        try {
          if (!cache.has(key)) cache.set(key, await t(p.text));
          p.out = cache.get(key);
        } catch (e) {
          failed++;
          // A translator that no longer answers (its time up) is not waited for again for each passage.
          if (e && e.message === "timeout") {
            failed = found.filter((q) => q.out === q.text).length;
            break;
          }
        }
      }
      show(stage, found, to);
      // Without a translator of its own the browser's page translation translates the boxes.
      const said = !t ? "用浏览器的「翻译网页」翻译 · Translate the page with the browser" : failed ? `${failed} 处没有翻译出来` : "";
      say([note, said].filter(Boolean).join(" · "));
    } catch (e) {
      say(e && e.message ? e.message : String(e));
      label("翻译画面");
    } finally {
      busy = false;
      if (ui) ui.go.disabled = false;
    }
  }

  window.AolaTranslate = { install, run, close, grab, passages, readNano, method, NANO };
  install();
})();
