#!/usr/bin/env python3
"""The table of docs/FEATURES.md's "Time-limited activities before 超系".

Every activity folder of game/ (activityres/activityYYMMDD/<name>, files directly in the date's folder
grouped by name, and the named folders activityres/<name>/), before 2015, with its files, what the revival does with it (a server module, the rebuilt
client, files served or kept, as the sources name the folder or its files) and the first line of Chinese of
its largest file (ffdec's text export, cached in --cache).

  tools/activity_table.py --ffdec .toolchain/ffdec/ffdec.jar --game game --cache <dir> > table.md
"""
from __future__ import annotations

import argparse
import collections
import concurrent.futures
import glob
import json
import os
import re
import subprocess
import tempfile

GENERIC = r"(main|first|open|end|buy|get|win|fight|movie|panel|intro|story|team|boss|game|help|rule|award|bonus|exchange|select|choose|confirm|tips|info|rank|top|shop|book|guide|shoot)"


def stem(n: str) -> str:
    m = re.match(r"[a-z]+", n)
    s = m.group(0) if m else n
    for suf in ("firstmovie", "movie", "res", "panel", "main", "dlg", "tips", "mc", "cartoon"):
        if s.endswith(suf) and len(s) > len(suf) + 2:
            s = s[: -len(suf)]
    return s


def groups_of(game: str) -> dict:
    """activityres/activityYYMMDD/<name> (files directly in the date's folder grouped by name) and the named
    folders (activityres/zodiac/ …), these dated by the month of their oldest file; those before 2015."""
    groups: dict = collections.defaultdict(lambda: {"files": 0, "kept": 0, "served": 0, "big": ("", 0), "paths": [], "lm": "9"})
    for line in open(os.path.join(game, "FILES.jsonl"), encoding="utf-8"):
        r = json.loads(line)
        m = re.match(r"www\.9aola\.com/activityres/activity(\d{6})/(.+)$", r["path"])
        if m:
            rest = m.group(2)
            name = rest.split("/")[0] if "/" in rest else stem(re.sub(r"\.swf.*$|\.[a-z0-9]+(%3F.*)?$", "", rest))
            key = f"{m.group(1)}/{name}"
        else:
            m = re.match(r"www\.9aola\.com/activityres/([a-z0-9]+)/", r["path"])
            if not m:
                continue
            key = m.group(1)
        g = groups[key]
        g["files"] += 1
        g["paths"].append(r["path"])
        g["lm"] = min(g["lm"], r.get("lm") or "9")
        g["kept" if str(r.get("added", "")).startswith("保存") else "served"] += 1
        if ".swf%3F" in r["path"] and r["size"] > g["big"][1]:
            g["big"] = (r["path"], r["size"])
    for key, g in groups.items():
        m = re.fullmatch(r"(\d{6})/.+|activity(\d{8})", key)
        g["date"] = (f"20{m.group(1)[:2]}-{m.group(1)[2:4]}-{m.group(1)[4:]}" if m.group(1) else
                     f"{m.group(2)[:4]}-{m.group(2)[4:6]}-{m.group(2)[6:]}") if m else g["lm"][:7]
    return {k: g for k, g in groups.items() if g["date"] < "2015"}


def first_text(ffdec: str, swf: str, cache: str, key: str) -> str:
    out = os.path.join(cache, key.replace("/", "_") + ".txt")
    if not os.path.exists(out):
        lines = []
        with tempfile.TemporaryDirectory() as d:
            subprocess.run(["java", "-jar", ffdec, "-export", "text", d, swf], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=300)
            for root, _, ns in os.walk(d):
                for n in sorted(ns, key=lambda x: int(re.match(r"\d*", x).group(0) or 0)):
                    s = re.sub(r"\[[^\]]*\]", "", open(os.path.join(root, n), encoding="utf-8", errors="replace").read())
                    s = re.sub(r"\s+", "", s.replace("--- RECORDSEPARATOR ---", ""))
                    if len(re.findall(r"[一-鿿]", s)) >= 4:
                        lines.append(s[:80])
        open(out, "w", encoding="utf-8").write("\n".join(lines[:12]))
    for l in open(out, encoding="utf-8"):
        l = re.sub(r"[0-9]{3,}", "", l.strip())
        if len(re.findall(r"[一-鿿]", l)) >= 4:
            return l[:28].replace("|", "／")
    return ""


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--ffdec", required=True)
    ap.add_argument("--game", required=True)
    ap.add_argument("--cache", required=True)
    a = ap.parse_args()
    repo = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    os.makedirs(a.cache, exist_ok=True)
    groups = groups_of(a.game)
    srcs = {os.path.basename(f): open(f, encoding="utf-8").read() for f in glob.glob(f"{repo}/server/src/game/sfs2013/*.ts")}
    srcs.update({os.path.basename(f): open(f, encoding="utf-8").read() for f in glob.glob(f"{repo}/rebuild/src/control/**/*.as", recursive=True)})
    srcs.pop("MusicPicker.as", None)  # its list names music files (shootgame …), not activities
    # a path a comment breaks over two lines ("activity121206/\n  // poseidon_challenge") read whole
    srcs = {m: re.sub(r"/[ \t]*\n[ \t]*(?://|\*)?[ \t]*", "/", t) for m, t in srcs.items()}
    extra = open(f"{repo}/rebuild/build/all.sh", encoding="utf-8").read() + open(f"{repo}/docs/IMPLEMENTATION.md", encoding="utf-8").read()
    with concurrent.futures.ThreadPoolExecutor(6) as ex:
        texts = dict(zip(groups, ex.map(lambda k: first_text(a.ffdec, os.path.join(a.game, groups[k]["big"][0]), a.cache, k) if groups[k]["big"][0] else "", groups)))
    print("| 日期 | 文件夹 (`activityres/activity…/`, `activityres/…/`) | 文件 | 状态 | 文字 (面板上) |")
    print("| --- | --- | --- | --- | --- |")
    for key in sorted(groups, key=lambda k: (groups[k]["date"], k)):
        g = groups[key]
        d, name = key.split("/") if "/" in key else ("", key)
        pats = {f"activity{d}/{name}", f" {d}/{name}"} if d else {f"activityres/{name}/"}  # " 130718/…": a list's date
        words: set = set()
        for p in g["paths"]:
            s = re.sub(r"\.swf.*$|%3F.*$", "", p.split("/activityres/", 1)[1])
            last = s.rsplit("/", 1)[-1]
            pats |= {s, f"activity{d}/{last}"} if d else {s}
            if len(last) >= 9 and last.startswith(name) and not re.match(GENERIC, last):
                words.add(last)  # the activity's own file, named alone (a comment's list of files)
        word = re.compile(r"(?<![A-Za-z0-9_])(" + "|".join(map(re.escape, sorted(words))) + r")(?![A-Za-z0-9_])") if words else None
        mods = sorted(m for m, s in srcs.items() if any(q in s for q in pats) or (word and word.search(s)))
        ts = [m[:-3] for m in mods if m.endswith(".ts")]
        if ts:
            status = "done (" + ", ".join(t for t in ts if t != "game" or len(ts) == 1) + ")"
        elif mods or any(q in extra for q in pats) or (word and word.search(extra)):
            status = "client only (" + (", ".join(m.replace(".as", "") for m in mods) or "all.sh") + ")"
        elif g["served"] and not g["kept"]:
            status = "files served"
        elif g["served"]:
            status = "partly served"
        else:
            status = "kept, not rebuilt"
        folder = key if d else f"{name}/"
        print(f"| {g['date']} | `{folder}` | {g['files']} | {status} | {texts[key]} |")

if __name__ == "__main__":
    main()
