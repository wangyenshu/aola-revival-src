// Build the static site (dist/) that plays the game from any static host,
// GitHub Pages included. Nothing is downloaded: the game files come from
// game/ (the archive) and build/rebuilt/ (npm run build:swf).
//
//   node scripts/build-static.mjs [--out dist] [--rebuilt build/rebuilt] [--game game]
//                                 [--exclude dir,dir] [--copy]
//
// dist/
//   index.html, config.js, boot.js,   the front end (web/)
//   theatre.js, translate.js
//   emulator.js                         the in-page server emulator (server/src/browser/entry.ts)
//   sw.js                               the service worker that answers the original URLs
//   ruffle/                             Ruffle 0.7.1 (npm @ruffle-rs/ruffle)
//   ocr/                                tesseract.js 7 and its chi_sim words, for translate.js
//   files/<host>/<path>                 game files, "%" in names turned into "~"
//   files/index.json                    the list of game files the service worker answers from
//
// The two roots are merged as the old lookup searched them: build/rebuilt
// first, then game/; a file the first root answers for is left out. Files
// game/ only keeps for later (FILES.jsonl "added": 保存 (not rebuilt …), the
// activities not rebuilt) are not published: the game asks for some of their
// paths (a 2013 button, a 周刊 page), and they would open panels whose server
// is not there.
// Files are hard-linked into dist/ where possible (--copy to copy them).

import { build } from "esbuild";
import { cpSync, existsSync, linkSync, copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { staticName, withoutQuery } from "../server/src/core/mirrorPath.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { values: a } = parseArgs({
  options: {
    out: { type: "string", default: path.join(root, "dist") },
    rebuilt: { type: "string", default: path.join(root, "build/rebuilt") },
    game: { type: "string", default: path.join(root, "game") },
    exclude: { type: "string", default: "" },
    copy: { type: "boolean", default: false },
  },
});
const out = path.resolve(a.out);
const roots = [path.resolve(a.rebuilt), path.resolve(a.game)];
for (const r of roots) {
  if (!existsSync(r)) {
    console.error(`missing ${path.relative(root, r) || r}: ` + (r === roots[0] ? "build the rebuilt modules first (npm run build:swf)" : "the game files are not there"));
    process.exit(1);
  }
}
const excluded = new Set(a.exclude.split(",").filter(Boolean));
const SKIP = new Set(["FILES.jsonl", "README.md"]);
const keptOnly = keptFiles(path.resolve(a.game));

/** game/'s files kept for later only (not served): FILES.jsonl rows whose "added" begins 保存 (not rebuilt. */
function keptFiles(dir) {
  const f = path.join(dir, "FILES.jsonl");
  if (!existsSync(f)) return new Set();
  const out = new Set();
  for (const line of readFileSync(f, "utf8").split("\n")) {
    if (!line.trim()) continue;
    const r = JSON.parse(line);
    if (String(r.added ?? "").startsWith("保存 (not rebuilt")) out.add(r.path);
  }
  return out;
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

// Front end.
// robots.txt at the site's root: every crawler and AI robot is asked to stay out.
for (const f of ["index.html", "config.js", "boot.js", "start.js", "theatre.js", "translate.js", "saves.js", "robots.txt", "_headers"]) copyFileSync(path.join(root, "web", f), path.join(out, f));
await build({
  entryPoints: [path.join(root, "server/src/browser/entry.ts")],
  outfile: path.join(out, "emulator.js"),
  bundle: true,
  format: "iife",
  target: "es2022",
  legalComments: "none",
  logLevel: "warning",
});
await build({
  entryPoints: [path.join(root, "server/src/browser/sw.ts")],
  outfile: path.join(out, "sw.js"),
  bundle: true,
  format: "iife",
  target: "es2022",
  logLevel: "warning",
});
const ruffle = path.join(root, "node_modules/@ruffle-rs/ruffle");
if (!existsSync(ruffle)) {
  console.error("Ruffle is not installed: run `npm ci` first");
  process.exit(1);
}
cpSync(ruffle, path.join(out, "ruffle"), { recursive: true, filter: (src) => !src.endsWith(".map") && !src.endsWith("package.json") });
// 屏幕翻译 (translate.js): tesseract.js, its worker, its LSTM cores (it picks the one the browser
// runs fastest) and the chi_sim words it reads the game's Chinese with.
const ocr = [
  ["tesseract.js/dist/tesseract.min.js", "tesseract.min.js"],
  ["tesseract.js/dist/worker.min.js", "worker.min.js"],
  ["tesseract.js/LICENSE.md", "LICENSE-tesseract.js.md"],
  ["tesseract.js-core/LICENSE", "LICENSE-tesseract.js-core"],
  ...["", "simd-", "relaxedsimd-"].map((v) => [`tesseract.js-core/tesseract-core-${v}lstm.wasm.js`, `core/tesseract-core-${v}lstm.wasm.js`]),
  ["@tesseract.js-data/chi_sim/4.0.0_best_int/chi_sim.traineddata.gz", "lang/chi_sim.traineddata.gz"],
];
for (const [from, to] of ocr) {
  const src = path.join(root, "node_modules", from);
  if (!existsSync(src)) {
    console.error(`node_modules/${from} is missing: run \`npm ci\` first`);
    process.exit(1);
  }
  mkdirSync(path.dirname(path.join(out, "ocr", to)), { recursive: true });
  copyFileSync(src, path.join(out, "ocr", to));
}
// GitHub Pages: serve every file as it is (no Jekyll; names may start with "_").
writeFileSync(path.join(out, ".nojekyll"), "");

// Game files.
function* walk(dir, rel = "") {
  for (const e of readdirSync(dir, { withFileTypes: true }).sort((x, y) => (x.name < y.name ? -1 : 1))) {
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) yield* walk(path.join(dir, e.name), r);
    else if (e.isFile()) yield [r, path.join(dir, e.name)];
  }
}
const files = path.join(out, "files");
const listed = [];
const plainHave = new Set();
const exactHave = new Set();
const names = new Map();
let bytes = 0;
let linked = 0;
const perRoot = new Map();
for (const r of roots) {
  for (const [rel, full] of walk(r)) {
    if (SKIP.has(rel)) continue;
    if (r === path.resolve(a.game) && keptOnly.has(rel)) continue;
    const top = rel.split("/")[1];
    if (excluded.has(top)) continue;
    const p = withoutQuery(rel);
    if (plainHave.has(p) || exactHave.has(rel)) continue; // the root above answers for it
    exactHave.add(rel);
    if (p === rel) plainHave.add(p);
    const name = staticName(rel);
    if (names.has(name)) throw new Error(`two files would both be ${name}: ${names.get(name)} and ${rel}`);
    names.set(name, rel);
    const dest = path.join(files, ...name.split("/"));
    mkdirSync(path.dirname(dest), { recursive: true });
    if (!a.copy) {
      try {
        linkSync(full, dest);
        linked++;
      } catch {
        copyFileSync(full, dest);
      }
    } else copyFileSync(full, dest);
    const size = statSync(full).size;
    bytes += size;
    perRoot.set(r, (perRoot.get(r) ?? 0) + 1);
    listed.push(rel);
  }
}
writeFileSync(path.join(files, "index.json"), JSON.stringify(listed));

let total = 0;
for (const [, full] of walk(out)) total += statSync(full).size;
for (const r of roots) console.log(`${String(perRoot.get(r) ?? 0).padStart(6)} files from ${path.relative(root, r)}`);
console.log(`${String(keptOnly.size).padStart(6)} files of game/ kept for later, not published`);
console.log(`${String(listed.length).padStart(6)} game files, ${(bytes / 1e6).toFixed(1)} MB${linked ? " (hard-linked)" : ""}`);
console.log(`dist: ${(total / 1e6).toFixed(1)} MB in ${path.relative(process.cwd(), out) || out}`);
