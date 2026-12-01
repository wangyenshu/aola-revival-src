#!/usr/bin/env python3
"""Generate the 亚比 (pet) species data of the revival from the later client.

The 2013 species table is lost, but the later client keeps two tables whose
format the 2013 classes still read:

  pet/petdictionarydata  PetDictionaryData: new PetDictionaryDataItem(id, name,
                         height, weight, defAttr, attAttr, evolutionLevel, new,
                         rare, area, getWay, food, intro, serie, form, ...) -
                         the 2013 PetDictionaryDataItem takes the same varargs
  pet/pmservice          PMSearchDataList: [id, name, attr, attr2, evolutions,
                         later evolutions, skill names, ...]

Kept: species up to the highest id whose icon peticon/peticon<id>.swf is an
era file in mirror/ (uploaded by 25 Jan 2013), i.e. the 亚比 that existed then, or up to
--top (the revival keeps them to 2395, the later ones for the 工具箱, and with --pmdata
the 超系 forms of those), and the later ones tools/data/pets-later.json names. Written:

  <gen>/mmo/pet/petdictionarydata/PetDictionaryData.as   for the rebuilt module
  <rebuilt>/www.9aola.com/revival/pets.json               for the server:
      {"<id>": {"n": name, "a": attribute, "e": evolution level or 0,
                "next": id it evolves into or 0, "sk": [skill names]}}

  tools/gen_pets.py --dict .../PetDictionaryData.as --search .../PMSearchDataList.as \\
      --mirror mirror --gen rebuild/gen/petdict --json rebuild/static/www.9aola.com/revival/pets.json \\
      --top 2395 --pmdata .../PMDataList.as
"""
from __future__ import annotations

import argparse
import json
import os
import re


def era_ids(mirror: str) -> set[int]:
    out = set()
    for f in os.listdir(os.path.join(mirror, "www.9aola.com", "peticon")):
        m = re.match(r"peticon(\d+)\.swf", f)
        if m:
            out.add(int(m.group(1)))
    return out


def chaoxi_forms(pmdata: str, top: int) -> set[int]:
    """The 超系 forms (PMChaoxiData(超系 id, its original's id, …)) of the species up to top."""
    out: set[int] = set()
    if not pmdata:
        return out
    for m in re.finditer(r'new PMChaoxiData\("(\d+)","(\d+)"', open(pmdata, encoding="utf-8").read()):
        if int(m.group(2)) <= top:
            out.add(int(m.group(1)))
    return out


def with_lists(line: str, o: dict) -> str:
    """A dictionary line (new PetDictionaryDataItem("id","name","h","w","克制","被克制",…)) with o's def and att lists."""
    cells = list(re.finditer(r'"((?:[^"\\]|\\.)*)"', line))
    for idx, key in ((4, "def"), (5, "att")):
        if key in o and len(cells) > idx:
            c = cells[idx]
            line = line[:c.start(1)] + o[key] + line[c.end(1):]
            cells = list(re.finditer(r'"((?:[^"\\]|\\.)*)"', line))
    return line


def parse_json_array(s: str):
    try:
        return json.loads(s)
    except Exception:
        return None


def main(argv=None) -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--dict", required=True)
    ap.add_argument("--search", required=True)
    ap.add_argument("--mirror", required=True)
    ap.add_argument("--gen", required=True)
    ap.add_argument("--json", required=True)
    ap.add_argument("--top", type=int, default=0,
                    help="keep the species up to this id (default: the newest era icon's, 1426); "
                         "the later ones have no era files (their files are later copies, game/FILES.jsonl)")
    ap.add_argument("--pmdata", default="",
                    help="the later PMDataList.as: also keep the 超系 forms (pmChaoxiMap) of the species up to --top")
    a = ap.parse_args(argv)
    era = era_ids(a.mirror)

    dict_lines = {}
    for line in open(a.dict, encoding="utf-8"):
        m = re.match(r'\s*"(\d+)":(new PetDictionaryDataItem\(.*\)),?\s*$', line)
        if m:
            dict_lines[int(m.group(1))] = m.group(2)
    search = {}
    for line in open(a.search, encoding="utf-8"):
        m = re.match(r'\s*"(\d+)":(\[.*\]),?\s*$', line)
        if m:
            arr = parse_json_array(m.group(2))
            if arr:
                search[int(m.group(1))] = arr

    # Species ids were handed out in order; everything up to the newest era icon existed by then
    # (some early icons were redrawn later, e.g. 兔小子's peticon1 in 2020).
    # (ids of 10000 and up are special forms with their own numbering: ignored for the cut.)
    top = a.top or max((i for i in era if i < 10000), default=0)
    chao = chaoxi_forms(a.pmdata, top)
    # Later 亚比 kept by name (tools/data/pets-later.json).
    later_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "pets-later.json")
    later = set(json.load(open(later_path, encoding="utf-8")).get("ids", [])) if os.path.exists(later_path) else set()
    keep = sorted(i for i in dict_lines if i <= top or i in era or i in chao or i in later)
    # The form each later one evolves from, named in its line ("由##2467_亚诺##进化得来。"): its next.
    later_from = {}
    for i in later:
        m = re.search(r"由##(\d+)_", dict_lines.get(i, ""))
        if m:
            later_from[int(m.group(1))] = i
    # The later table writes the 亚比 a species evolves from as ##id_name## ("由##1_兔小子##进化得来。"),
    # which its PetDictionaryDataItem turns into the name; the 2013 one shows the text as it is.
    for i in keep:
        dict_lines[i] = re.sub(r"##\d+_([^#]*)##", r"\1", dict_lines[i])
    # 亚比 the later tables changed (伊乐, 圣·天伊, 雷帝神): their 2013–14 克制 lists (tools/data/pets-original.json).
    orig_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "pets-original.json")
    originals = json.load(open(orig_path, encoding="utf-8")) if os.path.exists(orig_path) else {}
    for k, o in originals.items():
        if k.isdigit() and int(k) in dict_lines:
            dict_lines[int(k)] = with_lists(dict_lines[int(k)], o)
    # 亚比 of 2013 the later tables lack (tools/data/pets-added.json: 黑化之魂), their 图鉴 lines as written there.
    added_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "pets-added.json")
    added = {k: v for k, v in (json.load(open(added_path, encoding="utf-8")) if os.path.exists(added_path) else {}).items() if k.isdigit()}
    for k, o in added.items():
        dict_lines[int(k)] = "new PetDictionaryDataItem(" + ",".join(json.dumps(x, ensure_ascii=False) for x in o["dict"]) + ")"
    keep = sorted(set(keep) | {int(k) for k in added})
    pkg = os.path.join(a.gen, "mmo", "pet", "petdictionarydata")
    os.makedirs(pkg, exist_ok=True)
    rows = ",\n".join(f'         "{i}":{dict_lines[i]}' for i in keep)
    open(os.path.join(pkg, "PetDictionaryData.as"), "w", encoding="utf-8").write(
        "package mmo.pet.petdictionarydata\n{\n   import mmo.interfaces.pet.data.PetDictionaryDataItem;\n\n"
        "   /** GENERATED by tools/gen_pets.py: the 亚比 that existed by 25 Jan 2013 (era peticon files), the later ones to --top and their 超系 forms. */\n"
        "   public class PetDictionaryData\n   {\n      public static const data:Object = {\n" + rows + "\n      };\n   }\n}\n")

    names = {}
    for i in keep:
        args = re.findall(r'"((?:[^"\\]|\\.)*)"', dict_lines[i])
        names[i] = args[1] if len(args) > 1 else ""
    pets = {}
    for i in keep:
        args = re.findall(r'"((?:[^"\\]|\\.)*)"', dict_lines[i])
        evo = args[6] if len(args) > 6 else "-"
        m = re.match(r"(\d+)级", evo)
        s = search.get(i, [])
        attr = int(s[2]) if len(s) > 2 and str(s[2]).isdigit() else 0
        skills = [str(x).strip() for x in s[6]] if len(s) > 6 and isinstance(s[6], list) else []  # 封魔秘诀 has a space after it
        nxt = 0
        if i in later_from:
            nxt = later_from[i]
        elif m and (i + 1) in names:
            nxt = i + 1  # the dictionary lists each line's next form right after it
        pets[str(i)] = {"n": names[i], "a": attr, "e": int(m.group(1)) if m else 0, "next": nxt, "sk": skills[:12]}
    # 亚比 the later tables changed (伊乐, 圣·天伊, 雷帝神): their 2013–14 属性 and skills (tools/data/pets-original.json).
    for k, o in originals.items():
        if k in pets:
            if "t" in o:
                pets[k]["a"] = o["t"][0]
            if "sk" in o:
                pets[k]["sk"] = o["sk"][:12]
    for k, o in added.items():
        pets[k] = o["pets"]
    os.makedirs(os.path.dirname(a.json), exist_ok=True)
    json.dump(pets, open(a.json, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(f"{len(keep)} species of {len(dict_lines)} -> {pkg}, {a.json}")


if __name__ == "__main__":
    main()
