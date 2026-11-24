#!/usr/bin/env python3
"""The films of the 百田大剧场 (scene/theatre), for game/.

In January 2013 the theatre scene, and two links of the client, opened pages
of 百田's video site in an overlay (js/aola.js: showVideoPlayer ->
v.100bt.com/video/gamevdo/aola/list.html, showAnniversaryVideo ->
v.100bt.com/video/aola/37591.html, showWarTeamVideo ->
aola.100bt.com/gwActivity/20121227/play.html). v.100bt.com is gone. The list
page (Wayback capture of April 2013) was mostly cartoons of other studios,
streamed from other sites, which are not kept here. What survives of
奥拉星's own films is on the game's CDN as Flash video (FLV, VP6 and MP3),
which the game plays itself (control/TheatrePanel): this downloads them into
game/ (their original URLs; FILES.jsonl with the CDN upload date) and writes
the list the panel reads (rebuild/static/www.9aola.com/revival/theatre.xml).

  tools/theatre.py --game game

The videos of 奥拉星's site (奥拉视频, aola.100bt.com/shipin/: 百田's own films, the
奥拉剧, the 周年庆 films, and the walkthroughs of 副本, BOSS and 亚比对战, with the
players' own) of 2012 are on the theatre's list too, in its categories, and of 2013
only the 三周年 films (LATER_KEPT).
Their list (tools/data/theatre-shipin.json: title, the day the FLV was put up, its
category, its URLs on 百田's picture CDN) is made with --crawl, from the site's
lists (最新视频 291, 副本攻略 310, BOSS打法 340, 亚比对战 350, 玩家投稿 12861) and
each video's page (its FLV, img2/img3.a0bi.com, the day in the file's name).
--download keeps them in game/ (about 3.3 GB; their original URLs, which the
service worker answers from game/ as it does the game's hosts: web/config.js), with
FILES.jsonl entries. They are too big for git (.gitignore: the FLVs of game/img2.a0bi.com,
game/img3.a0bi.com): after a checkout, --download fetches the ones FILES.jsonl lists
that are not on disk; files already there are not fetched again:

  tools/theatre.py --game game --crawl        (the list again, from the site)
  tools/theatre.py --game game --download     (the FLVs into game/)

The 周年庆 films on the site's later page (zixun/245890.html: the 1st to 6th) are
Youku videos, except the 2nd and 3rd, which the list has as FLVs (周年庆高清版视频,
奥拉星两周年庆视频, 三周年庆预告视频, 百田奥拉剧---三周年视频, 百田奥拉星三周年庆典视频);
the 1st and 4th are on Youku only, and not kept. A video of FILES.jsonl that the list no
longer has (made 百田大剧场) is taken out of FILES.jsonl and game/ when this runs.
The same page's posters of the 1st to 4th 周年 (1920 × 1080 JPGs of img2/img3.a0bi.com, put
up in 2016) are shown by the theatre as pictures (category 周年海报); they are small and kept
in git (.gitignore leaves out only the FLVs).

Building never runs this (it downloads); the build only copies what it made.
"""
from __future__ import annotations

import argparse
import concurrent.futures
import datetime
import email.utils
import hashlib
import http.client
import json
import os
import re
import urllib.request
import xml.etree.ElementTree as ET

UA = {"User-Agent": "Mozilla/5.0 aola-revival theatre"}
ERA_END = "2013-01-26"
STATIC = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "rebuild", "static", "www.9aola.com", "revival", "theatre.xml")
SHIPIN = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "theatre-shipin.json")
SITE = "http://aola.100bt.com/shipin/"
# The site's lists: (category id, its pages' URL, the theatre's name for it); a video in several
# takes the first that names it, 最新视频 (every video) the ones no other names.
LISTS = [("310", SITE + "310_{}shipinlist.html", "副本攻略"), ("340", SITE + "340_{}shipinlist.html", "BOSS打法"),
         ("350", SITE + "350_{}shipinlist.html", "亚比对战"), ("12861", SITE + "12861_{}shipinlist.html", "玩家投稿"),
         ("291", SITE + "img/291_{}shipinlist.html", "奥拉视频")]
SHIPIN_END = "2012-12-31"
# Of the later videos, the 周年庆 films of zixun/245890.html (the 三周年 of July 2013).
LATER_KEPT = {100022, 100470, 101801}

# id, title, original URL, where the client or the video site named it.
POSTERS_PAGE = "http://aola.100bt.com/zixun/245890.html"
# The 周年海报 of that page: id, title, URL.
POSTERS = [
    ("poster1", "奥拉星1周年海报", "http://img2.a0bi.com/upload/articleResource/20160728/1469709048757.jpg"),
    ("poster2", "奥拉星2周年海报", "http://img2.a0bi.com/upload/articleResource/20160728/1469709063261.jpg"),
    ("poster3", "奥拉星3周年海报", "http://img3.a0bi.com/upload/articleResource/20160728/1469709077035.jpg"),
    ("poster4", "奥拉星4周年海报", "http://img2.a0bi.com/upload/articleResource/20160728/1469709087649.jpg"),
]

FILMS = [
    ("anniversary2", "奥拉星2周年", "http://aola.100bt.com/shipin/img/1343327424744_.flv",
     "js/aola.js showAnniversaryVideo; v.100bt.com/video/aola/37591.html (Wayback, 15 Oct 2012)"),
    ("warteam", "奥拉星战队", "http://aola.100bt.com/gwActivity/20121227/aola.flv",
     "js/aola.js showWarTeamVideo (aola.100bt.com/gwActivity/20121227/play.html)"),
]


def game_path(url: str) -> str:
    return url.split("://", 1)[1]


def fetch(url: str) -> tuple[bytes, str]:
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=300) as r:
        lm = r.headers.get("Last-Modified")
        size = r.headers.get("Content-Length")
        data = r.read()
    if size and size.isdigit() and int(size) != len(data):
        raise OSError(f"{url}: {len(data)} of {size} bytes")
    when = email.utils.parsedate_to_datetime(lm).strftime("%Y-%m-%dT%H:%M:%SZ") if lm else ""
    return data, when


def write_files(files: str, known: dict) -> None:
    with open(files + ".new", "w", encoding="utf-8") as f:
        for r in sorted(known.values(), key=lambda r: r["path"]):
            f.write(json.dumps(r, ensure_ascii=False) + "\n")
    os.replace(files + ".new", files)


def page(url: str) -> str:
    for _ in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return r.read().decode("utf-8", "replace")
        except OSError:
            pass
    return ""


def crawl() -> list[dict]:
    """The site's videos to the end of 2013: from its lists and each video's page."""
    kind: dict[int, str] = {}
    with concurrent.futures.ThreadPoolExecutor(6) as ex:
        for cat, pattern, name in LISTS:
            pages = list(ex.map(page, [pattern.format(i) for i in range(80)]))
            for t in pages:
                for vid in re.findall(r'href="http://aola\.100bt\.com/shipin/(\d+)\.html"', t):
                    kind.setdefault(int(vid), name)
            print(f"  {name}: {sum(1 for v in kind.values() if v == name)} videos")

        def one(vid: int) -> dict | None:
            t = page(f"{SITE}{vid}.html")
            urls = sorted(set(re.findall(r"https?://img\d?\.a0bi\.com/[\w./-]+\.flv", t)))
            if not urls:
                return None
            title = (re.search(r"<title>(.*?)</title>", t, re.S) or [None, ""])[1]
            title = re.sub(r"_百田.*$|_奥拉星.*$", "", title).strip()
            stamp = re.search(r"/(1\d{12})_?\.flv", urls[0])
            if stamp:
                day = datetime.datetime.fromtimestamp(int(stamp.group(1)) / 1000, datetime.timezone(datetime.timedelta(hours=8))).strftime("%Y-%m-%d")
            else:
                day = (re.search(r"时间：\s*(\d{4}-\d{2}-\d{2})", t) or [None, "9999"])[1]
            if day > SHIPIN_END and vid not in LATER_KEPT:
                return None
            # img2 and img3 are the same files: img3 first, img2 if it is missing.
            urls.sort(key=lambda u: "img3." not in u)
            return {"id": vid, "title": title, "uploaded": day, "kind": kind[vid], "urls": urls, "page": f"{SITE}{vid}.html"}

        found = [f for f in ex.map(one, sorted(kind)) if f]
    found.sort(key=lambda f: (f["uploaded"], f["id"]))
    return found


def main(argv=None) -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--game", required=True)
    ap.add_argument("--crawl", action="store_true", help="make tools/data/theatre-shipin.json again from 百田's site")
    ap.add_argument("--download", action="store_true", help="keep the site's videos in game/ too")
    a = ap.parse_args(argv)
    if a.crawl:
        found = crawl()
        with open(SHIPIN, "w", encoding="utf-8") as f:
            json.dump(found, f, ensure_ascii=False, indent=0)
            f.write("\n")
        print(f"{len(found)} videos in {os.path.relpath(SHIPIN)}")
    files = os.path.join(a.game, "FILES.jsonl")
    rows = [json.loads(l) for l in open(files, encoding="utf-8")]
    known = {r["path"]: r for r in rows}
    films = []
    for fid, title, url, where in FILMS:
        rel = game_path(url)
        dest = os.path.join(a.game, *rel.split("/"))
        if rel not in known:
            data, lm = fetch(url)
            os.makedirs(os.path.dirname(dest), exist_ok=True)
            with open(dest, "wb") as f:
                f.write(data)
            origin = "era" if lm and lm < ERA_END else "later"
            known[rel] = {"path": rel, "size": len(data), "sha1": hashlib.sha1(data).hexdigest(), "origin": origin,
                          "lm": lm, "src": url, "added": "百田大剧场: " + title}
            print(f"  {url}: {len(data)} bytes, uploaded {lm[:10]} ({origin})")
        src = known[rel]
        films.append({"id": fid, "title": title, "url": url, "uploaded": src.get("lm", "")[:10], "origin": src.get("origin"), "kind": "大剧场", "where": where})
    for pid, title, url in POSTERS:
        rel = game_path(url)
        if rel not in known:
            data, lm = fetch(url)
            dest = os.path.join(a.game, *rel.split("/"))
            os.makedirs(os.path.dirname(dest), exist_ok=True)
            with open(dest, "wb") as f:
                f.write(data)
            known[rel] = {"path": rel, "size": len(data), "sha1": hashlib.sha1(data).hexdigest(), "origin": "later",
                          "lm": lm, "src": url, "added": "百田大剧场: " + title}
            print(f"  {url}: {len(data)} bytes")
        films.append({"id": pid, "title": title, "url": url, "uploaded": known[rel].get("lm", "")[:10], "origin": "later",
                      "kind": "周年海报", "pic": "1", "where": POSTERS_PAGE})
    shipin = json.load(open(SHIPIN, encoding="utf-8")) if os.path.exists(SHIPIN) else []
    shipin = [v for v in shipin if v["uploaded"] <= SHIPIN_END or v["id"] in LATER_KEPT]
    # The theatre's videos the list no longer has: out of FILES.jsonl and game/.
    listed = {game_path(u) for _, _, u, _ in FILMS} | {game_path(u) for _, _, u in POSTERS} | {game_path(v["urls"][0]) for v in shipin}
    for rel in [r for r, row in known.items() if str(row.get("added", "")).startswith("百田大剧场: ") and r not in listed]:
        dest = os.path.join(a.game, *rel.split("/"))
        if os.path.exists(dest):
            os.remove(dest)
        del known[rel]
        print(f"  {rel}: no longer listed, removed")
    if a.download:
        def keep(v: dict) -> dict | None:
            # img3 first; img2 (the same file) when img3 has lost it; a transfer cut off, again.
            for url in [u for u in v["urls"] for _ in range(3)]:
                try:
                    data, lm = fetch(url)
                except (OSError, http.client.HTTPException):
                    continue
                rel = game_path(v["urls"][0])
                dest = os.path.join(a.game, *rel.split("/"))
                os.makedirs(os.path.dirname(dest), exist_ok=True)
                with open(dest, "wb") as f:
                    f.write(data)
                print(f"  {url}: {len(data)} bytes")
                return {"path": rel, "size": len(data), "sha1": hashlib.sha1(data).hexdigest(),
                        "origin": "era" if lm and lm < ERA_END else "later", "lm": lm, "src": url, "added": "百田大剧场: " + v["title"]}
            print(f"  {v['title']}: not on 百田's CDN")
            return None

        def have(v: dict) -> bool:
            # The files are not kept in git (.gitignore): a row of FILES.jsonl without its file on disk is fetched.
            rel = game_path(v["urls"][0])
            dest = os.path.join(a.game, *rel.split("/"))
            return rel in known and os.path.exists(dest) and os.path.getsize(dest) == known[rel]["size"]

        todo = [v for v in shipin if not have(v)]
        with concurrent.futures.ThreadPoolExecutor(4) as ex:
            for i, row in enumerate(ex.map(keep, todo)):
                if row:
                    known[row["path"]] = row
                if i % 20 == 19:
                    write_files(files, known)  # kept as it goes: a download stopped half way goes on from there
    for v in shipin:
        # Only what game/ has: the page plays nothing from 百田's servers.
        if game_path(v["urls"][0]) not in known:
            continue
        films.append({"id": f"v{v['id']}", "title": v["title"], "url": v["urls"][0], "uploaded": v["uploaded"], "origin": "site",
                      "kind": v["kind"], "where": v["page"]})
    write_files(files, known)
    os.makedirs(os.path.dirname(STATIC), exist_ok=True)
    root = ET.Element("films")
    for film in films:
        ET.SubElement(root, "film", {k: str(v) for k, v in film.items()})
    ET.indent(root, " ")
    with open(STATIC, "w", encoding="utf-8") as f:
        f.write('<?xml version="1.0" encoding="utf-8"?>\n')
        f.write("<!-- The films of the 百田大剧场 (tools/theatre.py): the game's own FLVs and the videos of 奥拉星's site to 2013, played by control/TheatrePanel. -->\n")
        f.write(ET.tostring(root, encoding="unicode") + "\n")
    print(f"{len(films)} films in {os.path.relpath(STATIC)}")


if __name__ == "__main__":
    main()
