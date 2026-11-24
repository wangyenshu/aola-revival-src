// 屏幕翻译: a button under the game that reads the Chinese on the game's screen and shows it
// translated over the game. The picture is the game's own (control/ScreenSnapshot: the
// revivalSnapshot callback, grey, at twice its size); tesseract.js reads it on this page, from
// ocr/ (its worker, the LSTM cores and the chi_sim words: scripts/build-static.mjs copies them
// from node_modules). The translation is the browser's own, on the computer: its Translator API
// where it has one (Chrome); else the words read are laid over the game as they are, in Chinese
// (lang zh-CN), for the browser's own page translation to translate (Firefox: its translation
// button in the address bar). Nothing is sent anywhere. Not in the 2013 page.
(() => {
  const html = document.documentElement;
  // A mod exported as a game of its own has no ocr/ (tools/mod-sdk/export.mjs).
  if (html.classList.contains("solo")) return;
  const SCALE = 2;
  const W = 960;
  const H = 560;
  const OCR = new URL("ocr/", location.href).href;
  const KEY = "aola-revival-translate";
  const LANGS = [
    ["en", "English"], ["ja", "日本語"], ["ko", "한국어"], ["vi", "Tiếng Việt"], ["th", "ไทย"], ["id", "Bahasa Indonesia"],
    ["ms", "Bahasa Melayu"], ["es", "Español"], ["pt", "Português"], ["fr", "Français"], ["de", "Deutsch"], ["it", "Italiano"],
    ["ru", "Русский"], ["tr", "Türkçe"], ["ar", "العربية"],
  ];
  const CJK = /[㐀-鿿豈-﫿]/;
  const cache = new Map();
  let worker = null;
  let busy = false;
  /** Which of grab()'s pictures is being read. */
  let pass = 0;
  let layer = null;
  let ui = null;

  const read = () => {
    try {
      return localStorage.getItem(KEY) || "";
    } catch (e) {
      return "";
    }
  };
  const keep = (v) => {
    try {
      localStorage.setItem(KEY, v);
    } catch (e) {}
  };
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
    // The language is the Translator API's; the browser's page translation has its own.
    if (!("Translator" in self)) to.style.display = "none";
    const msg = document.createElement("span");
    msg.id = "trMsg";
    bar.append(go, to, msg);
    news.insertBefore(bar, news.querySelector("ul"));
    ui = { go, to, msg };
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
  const within = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("timeout")), ms))]);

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

  async function run(to) {
    if (busy) return;
    to = to || (ui && ui.to.value) || browserLang();
    const stage = document.getElementById("stage");
    if (!stage) return;
    busy = true;
    if (ui) ui.go.disabled = true;
    const tr = translator(to);
    try {
      label("准备中…");
      say("");
      const pics = await grab();
      const ocr = await reader();
      const results = [];
      for (pass = 0; pass < pics.length; pass++) results.push((await ocr.recognize(pics[pass], {}, { blocks: true, text: false })).data);
      const found = passages(results);
      if (!found.length) {
        say("画面上没有找到中文。");
        label("翻译画面");
        return;
      }
      label("翻译中…");
      const t = await tr;
      let failed = 0;
      for (const p of found) {
        p.out = p.text;
        if (!t) continue;
        const key = to + "\n" + p.text;
        try {
          if (!cache.has(key)) cache.set(key, await t(p.text));
          p.out = cache.get(key);
        } catch (e) {
          failed++;
        }
      }
      show(stage, found, to);
      // Without a translator of its own the browser's page translation translates the boxes.
      say(!t ? "用浏览器的「翻译网页」翻译 · Translate the page with the browser" : failed ? `${failed} 处没有翻译出来` : "");
    } catch (e) {
      say(e && e.message ? e.message : String(e));
      label("翻译画面");
    } finally {
      busy = false;
      if (ui) ui.go.disabled = false;
    }
  }

  window.AolaTranslate = { install, run, close, grab, passages };
  install();
})();
