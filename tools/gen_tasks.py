#!/usr/bin/env python3
"""Generate the task tables for the 2012 story quests.

game/ holds the original task scripts of 2010 to January 2013
(taskext/task<id>.swf), but the January 2013 task tables are lost:
task/taskdefines (which tasks exist, their steps, how they start), the NPC
conversations of task/tasknpc, and the scene table (mmo.config.ConfigEmbed.
tconfig) that says which script loads in which scene. The later copies of all
three still carry the 2012 story quests with the same task and step ids and
the same conversation keys their scripts open, so this takes from them the
quests that can be played:

  * a task (TaskDefine type 0) with a starter, numbered within the 2013
    range (up to the newest era script), other than the newbie quest (135,
    140, 150, RECONSTRUCTED in rebuild/src/taskdefines);
  * NPC conversations for at least half of its steps (in the later
    task/tasknpc, or, for the quests whose scripts survive only as their
    2015–2019 uploads, in the script itself: Task<id>NpcPanelConfig, which
    the later client got when the script loaded; they are read from there
    too, so the NPCs offer and carry the quests before any script loads);
  * every script the scene table names for it is in game/ (era files where
    they survive; later uploads of the same scripts otherwise, added by
    tools/story_files.py);
  * its pre-tasks are such tasks too, or the newbie quest.

Past the 2013 range only the story quests of the later areas the map has
(LATER_QUESTS: 星辉之城 and 新英雄战域 of 2013, 天启神界 of 2014), from before the 超系 era of
2015; the later ones that use those rooms (伊撒尔与时间法则, 奇迹之酒) are not taken.

The 幻龙星系 quests (云端王国, 大地迷城, 海洋幻境, 白夜山, new from August 2012 to
January 2013) have their steps and panels in the later taskdefines but no
starters, and their rows of the later scene table are commented out: those
rows are read anyway (UNCOMMENT) and their starters come from
tools/data/task-starters-2012.json (RECONSTRUCTED; see its _doc).

Outputs (generated; commit them):

  rebuild/gen/taskdata/mmo/taskdefines/TaskData.as   defines, starters,
      panel art and scenes, and the scene table of the scripts
  rebuild/gen/tasknpc/mmo/tasknpc/TaskTalkData.as    the NPC conversations
      of those tasks (task talk "npc_step_scene", start talk "npc_task_scene")
  rebuild/static/www.9aola.com/revival/tasks.json    the same tables for the server

  tools/gen_tasks.py --ffdec .toolchain/ffdec/ffdec.jar --game game \\
      --config tools/data/live-config.swf --out-gen rebuild/gen --out-static rebuild/static
"""
from __future__ import annotations

import argparse
import concurrent.futures
import json
import os
import re
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET

WWW = "www.9aola.com"
NEWBIE = {135, 140, 150}
# The 任务 panel's places for quests the later tables file elsewhere (QuestBook's areas): 挑战玄武 (of
# 上古神殿, not an 引导) under 其他任务, 赤火斗士的意志 and 赤火剑的力量 (烈焰洞穴) in 费尔区, 纯白之翼的信念
# (艺术之都's 海洋馆) in 奥拉星's 艺术之都. The side quests of 2010–12 the later tables put all in 艾夕区 (area
# 1), by where they are played: those of 奥拉星's own rooms (the 图书馆's, 传送核心's, 流星购物街's, 亚比研究中心's,
# 蓝宝石要塞's, HELLO学院's, 流星大陆's, 战斗星域's, 奥拉之树's, 生态园's) in 支线任务's 奥拉星 (100, the
# revival's), 沙克种树 (索里德's 山顶) in 索里德, 海底世界 (沃尔特's 海底) in 沃尔特; those of 艾夕区 (布拉德的求知欲's
# frozen plants, 初识异空间's 炎冰, 奇迹冰殿的黑洞, 变异库斯特, 神秘的水晶矿洞, 库多兽抓鱼, 冰拳之王) stay there.
OLA_SIDE = (204, 211, 433, 696, 710, 718, 720, 1047, 1052, 1072, 1174, 1279, 1335, 1351, 1405, 1619, 1648, 1684, 1691, 1698)
AREA_OF = {1321: 300, 1411: 5, 1416: 5, 1652: 9, 886: 2, 902: 4, **{q: 100 for q in OLA_SIDE}}
# The story quests of the later areas the map has, from before the 超系 era (2015): 星辉之城 (2013:
# 神秘星域的出现 … 日月星殿的胜利曙光), 新英雄战域 (September to December 2013: 奇特的亚比——伊乐！ …
# 最终决战，王牌助阵！) and 天启神界 (2014: 伏天之城 … 我是伙伴, 诸神黄昏 … 再见！西泽尔！; their
# scripts are the uploads of 2017, numbered with the 2014 tasks).
LATER_QUESTS = {3412, 3421, 3430, 3439, 3448,
                3744, 3761, 3782, 3802, 3811, 3821, 3840, 3849, 3877, 3885, 3895, 3901, 3915, 3931, 3940, 3953,
                3966, 3975, 3988, 3997, 4006, 4014, 4022,
                4289, 4297, 4306, 4314, 4327, 4335, 4343, 4351, 4359, 4366, 4374, 4382, 4392, 4401, 4410}
# 白夜山's last quest (白夜山·夜影之渊, 3362): numbered past the newest era script (its script is the upload of 2015),
# its films of 24 January 2013; whitenighttaskpanel of that day names it for 夜影之渊.
LATE_2013 = {3362}
# Quests whose steps are their scripts' and not conversations (欢乐越野: a 欢乐袜子 in a room for each step, two
# talks in twenty steps; 亚比精英赛: its one step the film of entering 精英赛场): taken without the conversations
# asked of the others.
SCRIPT_STEP_QUESTS = {840, 1000, 1279}
# Quests whose scripts are rebuilt (rebuild/src/taskext; the 2011 quest 布拉德的求知欲 has none in game/).
REBUILT_SCRIPTS = {"taskext/task41"}
# Rooms whose rows the later tconfig keeps commented out (<!--s nm="cloudstar2">…</s-->, a block of
# rooms at a time): the
# 幻龙星系 of the January 2013 map.
UNCOMMENT = re.compile(r'<!--(s\s+nm="(?:cloudstar|mysticearth|mysticocean|whitenight)\d+".*?</s)-->', re.S)
STARTERS_2012 = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "task-starters-2012.json")
# Quests the later tables lost but for their panels (修普森曼 and 艾尔利克's of 2011): defines, starters,
# scene table rows and conversations written by hand (RECONSTRUCTED; see its _doc).
SUPPLEMENT_2011 = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "task-supplement-2011.json")
# The main quests of 异空间's areas (比特区 …, 2010–12), which the later tables lost but for their scripts and
# panels: defines, starters, panel rows, scene table rows and conversations (RECONSTRUCTED but for the lines
# 百田's walkthroughs show; see its _doc). Read as SUPPLEMENT_2011 is.
SUPPLEMENT_2012 = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "task-supplement-2012.json")
# Tasks 2298 and 2314 (run by the later NewBaseTaskInitialler) name their
# talks through their config's TASK_NPC_PANEL_DATA: this._nodeKey[2298].
NODE_TALK = re.compile(r'(?:this\.)?(npcTaskTalkConfig|npcStarterTalkConfig)\[this\._nodeKey\[("?\w+"?)\]\]\s*=\s*(<(?:config|dialog)\b.*?</(?:config|dialog)>);', re.S)
TALK = re.compile(r'(?:this\.)?(npcTaskTalkConfig|npcStarterTalkConfig)\["(\d+_\d+_[^"]+)"\]\s*=\s*(<(?:config|dialog)\b.*?</(?:config|dialog)>);', re.S)


def decompile(ffdec: str, swf: str, out: str, what: str = "script") -> None:
    subprocess.run(["java", "-jar", ffdec, "-export", what, out, swf], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def game_file(game: str, rel: str) -> str | None:
    """The file in game/ for www.9aola.com/<rel> (any version)."""
    d = os.path.join(game, WWW, os.path.dirname(rel))
    base = os.path.basename(rel)
    if not os.path.isdir(d):
        return None
    for n in sorted(os.listdir(d)):
        if n == base or n.startswith(base + "%3F"):
            return os.path.join(d, n)
    return None


def game_paths(game: str) -> set[str]:
    """Paths under www.9aola.com in game/, without the version."""
    out = set()
    for line in open(os.path.join(game, "FILES.jsonl"), encoding="utf-8"):
        p = json.loads(line)["path"]
        if p.startswith(WWW + "/"):
            out.add(re.sub(r"%3F.*$", "", p[len(WWW) + 1:]))
    return out


def script_talks(body: str, config_body: str = "") -> list[tuple[str, str, str]]:
    """The conversations a script's Task<id>NpcPanelConfig sets: (table, key, xml).

    Keys are written out ("16_72_suolide3") or, in the quests run by the later
    NewBaseTaskInitialler, looked up in the quest config's TASK_NPC_PANEL_DATA
    (this._nodeKey[2298], this._nodeKey["showCartoon"])."""
    found = TALK.findall(body)
    if NODE_TALK.search(body):
        m = re.search(r"TASK_NPC_PANEL_DATA:Object\s*=\s*\{(.*?)\};", config_body, re.S)
        # Keys may end in one of the quest's rooms: "1294_4374_" + SCENE_NAME (天启神界's quests).
        scenes = dict(re.findall(r'(SCENE\d*_NAME):String\s*=\s*"(\w+)"', config_body))
        node_keys = {k.strip('"'): v + scenes.get(plus, "")
                     for k, v, plus in re.findall(r'("?\w+"?):"([^"]+)"(?:\s*\+\s*(SCENE\d*_NAME))?', m.group(1))} if m else {}
        found += [(kind, node_keys[k.strip('"')], xml) for kind, k, xml in NODE_TALK.findall(body) if k.strip('"') in node_keys]
    return found


def load_tables(ffdec: str, game: str, config: str, work: str) -> dict:
    """The later tables: defines, starters, panels, scene table, conversations."""
    paths = {}
    for k, rel in (("defines", "task/taskdefines.swf"), ("tasknpc", "task/tasknpc.swf")):
        f = game_file(game, rel)
        if f is None:
            sys.exit(f"missing {WWW}/{rel} in game/")
        out = os.path.join(work, k)
        if not os.path.isdir(out):
            decompile(ffdec, f, out)
        paths[k] = out
    cfg_out = os.path.join(work, "config")
    if not os.path.isdir(cfg_out):
        decompile(ffdec, config, cfg_out, "binaryData")

    td = open(os.path.join(paths["defines"], "scripts/mmo/taskdefines/TaskDefines.as"), encoding="utf-8").read()
    defines = {int(m[1]): (int(m[2]), m[3]) for m in re.finditer(r'"(\d+)":new TaskDefine\(\d+,(\d+),"([^"]*)"\)', td)}
    starters = {}
    for m in re.finditer(r'"(\d+)":new TaskStarter\((\d+),(\d+),"([^"]*)","([^"]*)",(\d+),"([^"]*)",(\d+),(\d+)\)', td):
        starters[int(m[1])] = {"type": int(m[3]), "ext": m[4], "pre": [int(x) for x in m[5].split(",") if x], "online": int(m[6]),
                               "name": m[7], "line": int(m[8]), "area": int(m[9])}
    pr = open(os.path.join(paths["defines"], "scripts/mmo/taskdefines/TaskPanelResDefine.as"), encoding="utf-8").read()
    panels = {int(m[1]): dict(re.findall(r'"(\w+)":"([^"]*)"', m[2])) for m in re.finditer(r'"(\d+)":\{([^{}]*)\}', pr)}

    tbin = None
    for d, _, ns in os.walk(cfg_out):
        for n in ns:
            if "tconfig" in n:
                tbin = os.path.join(d, n)
    tconfig = ET.fromstring(UNCOMMENT.sub(r"<\1>", open(tbin, encoding="utf-8").read()))
    te = []
    if os.path.isfile(STARTERS_2012):
        s2012 = json.load(open(STARTERS_2012, encoding="utf-8"))
        for k, st in s2012["starters"].items():
            starters.setdefault(int(k), {f: st[f] for f in ("type", "ext", "pre", "online", "name", "line", "area")})
        te += s2012.get("te", [])
    supplements = [json.load(open(f, encoding="utf-8")) for f in (SUPPLEMENT_2011, SUPPLEMENT_2012) if os.path.isfile(f)]
    for supplement in supplements:
        for k, d in supplement.get("defines", {}).items():
            defines.setdefault(int(k), (int(d[0]), d[1]))
        for k, st in supplement.get("starters", {}).items():
            starters.setdefault(int(k), {f: st[f] for f in ("type", "ext", "pre", "online", "name", "line", "area")})
        for k, row in supplement.get("panels", {}).items():
            panels.setdefault(int(k), row)
        te += supplement.get("te", [])
    for s in tconfig.iter("s"):
        for e in s.iter("te"):
            te.append({"scene": s.get("nm"), "file": e.get("file"), "cls": e.get("cls"),
                       "taskIds": [int(x) for x in re.findall(r"\d+", e.get("taskId") or "")],
                       "starterIds": [int(x) for x in re.findall(r"\d+", e.get("starterId") or "")]})

    talk, start = {}, {}
    cfgdir = os.path.join(paths["tasknpc"], "scripts/mmo/tasknpc/config")
    for d, _, ns in os.walk(cfgdir):
        for n in sorted(ns):
            if n.endswith(".as"):
                for kind, key, xml in TALK.findall(open(os.path.join(d, n), encoding="utf-8").read()):
                    (talk if kind == "npcTaskTalkConfig" else start)[key] = xml
    supplement_hello = set()
    for supplement in supplements:
        for key, xml in supplement.get("talk", {}).items():
            talk.setdefault(key, xml)
            if key.startswith("1_-") and key.endswith("_hello"):
                supplement_hello.add(key)
        for key, xml in supplement.get("start", {}).items():
            start.setdefault(key, xml)
    # The scripts uploaded after 2013 keep their quests' conversations
    # themselves (Task<id>NpcPanelConfig, given to the NPC service when the
    # script loads); the tasknpc module's tables come first.
    script_keys = set()
    files = sorted({e["file"] for e in te if e["file"] and e["file"].startswith("taskext/")})
    jobs = []
    for f in files:
        local = game_file(game, f + ".swf")
        if local is not None:
            out = os.path.join(work, "scripts", os.path.basename(f))
            jobs.append((local, out))
    with concurrent.futures.ThreadPoolExecutor(4) as ex:
        list(ex.map(lambda j: os.path.isdir(j[1]) or decompile(ffdec, j[0], j[1]), jobs))
    for _, out in jobs:
        for d, _, ns in os.walk(out):
            for n in sorted(ns):
                if n.endswith("NpcPanelConfig.as"):
                    body = open(os.path.join(d, n), encoding="utf-8", errors="replace").read()
                    cfg = os.path.join(d, n.replace("NpcPanelConfig.as", "Config.as"))
                    cfg_body = open(cfg, encoding="utf-8", errors="replace").read() if os.path.isfile(cfg) else ""
                    for kind, key, xml in script_talks(body, cfg_body):
                        table = talk if kind == "npcTaskTalkConfig" else start
                        if key not in table:
                            table[key] = xml
                            script_keys.add(key)

    t = {"defines": defines, "starters": starters, "panels": panels, "te": te, "talk": talk, "start": start, "script_keys": script_keys,
         "supplement_hello": supplement_hello}
    owner = {s: k for k in defines for s in steps_of(t, k)}
    entries_of: dict[int, list] = {}
    for e in te:
        tasks = {owner.get(i, i) for i in e["taskIds"] + e["starterIds"]}
        m = re.match(r"taskext/task(\d+)$", e["file"] or "")
        if m:
            tasks.add(owner.get(int(m[1]), int(m[1])))
        for k in tasks:
            entries_of.setdefault(k, []).append(e)
    t["entries_of"] = entries_of
    return t


def steps_of(t: dict, task: int) -> list[int]:
    d = t["defines"].get(task)
    return [int(x) for x in d[1].split(",") if x] if d and d[0] == 0 else []


def choose(t: dict, game: str, allow_later: bool = True, require_scripts: bool = True, why_not: dict | None = None,
           require_talk: bool = True) -> list[int]:
    why_not = {} if why_not is None else why_not
    origin = {}
    newest = 0
    for line in open(os.path.join(game, "FILES.jsonl"), encoding="utf-8"):
        r = json.loads(line)
        m = re.match(re.escape(WWW) + r"/taskext/task(\d+)\.swf", r["path"])
        if m:
            origin[f"taskext/task{m[1]}"] = r["origin"]
            if r["origin"] == "era":
                newest = max(newest, int(m[1]))
    talk_steps = set()
    for k in list(t["talk"]) + list(t["start"]):
        # (a free talk kept under its own name, "71_clothesshop_talk", names no step)
        if k.split("_")[1].isdigit():
            talk_steps.add(int(k.split("_")[1]))
    cand = set()
    for task, d in t["defines"].items():
        if d[0] != 0 or task not in t["starters"] or task in NEWBIE or (task > newest and task not in LATER_QUESTS | LATE_2013):
            continue
        st = steps_of(t, task)
        talked = sum(1 for s in st if s in talk_steps)
        if require_talk and task not in SCRIPT_STEP_QUESTS and (not st or talked < max(1, len(st) // 2)):
            why_not[task] = "no conversations"
            continue
        if require_scripts:
            files = {e["file"] for e in t["entries_of"].get(task, [])}
            bad = [f for f in files if f not in REBUILT_SCRIPTS and (f not in origin or (not allow_later and origin[f] != "era"))]
            if bad:
                why_not[task] = "scripts not in game/: " + ",".join(sorted(bad))
                continue
        cand.add(task)
    changed = True
    while changed:
        changed = False
        for task in sorted(cand):
            pre = t["starters"][task]["pre"]
            if any(p not in cand and p not in NEWBIE for p in pre):
                cand.discard(task)
                why_not[task] = "pre-task missing: " + ",".join(str(p) for p in pre if p not in cand and p not in NEWBIE)
                changed = True
    return sorted(cand)


def write(t: dict, chosen: list[int], out_gen: str, out_static: str) -> dict:
    defines, starters, panels = t["defines"], t["starters"], t["panels"]
    starters = {k: dict(st, area=AREA_OF.get(k, st["area"])) for k, st in starters.items()}
    step_ids = {s for k in chosen for s in steps_of(t, k)}
    ids = set(chosen) | step_ids
    scene_te: dict[str, list] = {}
    for k in chosen:
        for e in t["entries_of"].get(k, []):
            lst = scene_te.setdefault(e["scene"], [])
            if e not in lst:
                lst.append(e)
    # Scripts number the parts of a step too: 202802 is part 2 of step 2028 (they open those themselves).
    # They also open talks under ids of their own that the scene table lists with their scripts but
    # that are no step, such as 1071 (拜师学艺's first films, 1050) and 1038 (原子 after 遇见小宇宙,
    # 1034); 165 (task 160's script) and 1548 (a step the later task tables dropped) come along.
    listed = {i for lst in scene_te.values() for e in lst for i in e["taskIds"] + e["starterIds"]}

    # 0_0_<key>: a script's system talks by key (task499's showSystemPanel("aftersaveangel"), the 2012 supplement);
    # 1_-<step>_hello: a script's HELLO talk by its number (task370's showHelloPanel(-370)), or by a number of its
    # own that is no step (task356's -3651 / -3652): those the supplements give.
    # <npc>_<name>_…: a script's free talk by its name, which no table keeps (task326's "71_clothesshop_talk"):
    # those the supplements give (TaskNpcService.showNpcPanelFreely looks there).
    def ours(k: str) -> bool:
        if not k.split("_")[1].lstrip("-").isdigit():
            return True
        i = int(k.split("_")[1])
        return (i in ids or i in listed or (i >= 10000 and i // 100 in step_ids) or (i == 0 and k.startswith("0_0_"))
                or (i < 0 and k.startswith("1_") and (-i in ids or k in t["supplement_hello"])))

    talk_keys = sorted(k for k in t["talk"] if ours(k))
    start_keys = sorted(k for k in t["start"] if ours(k))

    def s(v) -> str:
        return json.dumps(v, ensure_ascii=False)

    os.makedirs(os.path.join(out_gen, "taskdata/mmo/taskdefines"), exist_ok=True)
    L = ["package mmo.taskdefines", "{", "   import mmo.interfaces.task.data.TaskDefine;", "   import mmo.interfaces.task.data.TaskStarter;", "",
         "   /**", "    * GENERATED by tools/gen_tasks.py from the later task/taskdefines and",
         "    * config/config.swf (tconfig): the 2012 story quests. Do not edit.", "    */",
         "   public class TaskData", "   {", "      public static const defines:Object = {"]
    L += [f'         "{i}": new TaskDefine({i}, {defines[i][0]}, {s(defines[i][1])}),' for i in sorted(ids) if i in defines]
    L[-1] = L[-1].rstrip(",")
    L += ["      };", "", "      public static const starters:Object = {"]
    for k in chosen:
        st = starters[k]
        L.append(f'         "{k}": new TaskStarter({k}, {st["type"]}, {s(st["ext"])}, {s(",".join(map(str, st["pre"])))}, {st["online"]}, '
                 f'{s(st["name"])}, {st["line"]}, {st["area"]}),')
    L[-1] = L[-1].rstrip(",")
    L += ["      };", "", "      /** Task panel art per task and step: {cn, fn, fincn, sc} (sc: the scene to go to). */", "      public static const panels:Object = {"]
    L += [f'         "{i}": {s(panels[i])},' for i in sorted(ids) if i in panels]
    L[-1] = L[-1].rstrip(",")
    L += ["      };", "", "      /** Scene -> scripts to load there: {file, cls, taskIds, starterIds}. */", "      public static const sceneExts:Object = {"]
    L += [f"         {s(sc)}: {s(scene_te[sc])}," for sc in sorted(scene_te)]
    L[-1] = L[-1].rstrip(",")
    L += ["      };", "", "      public function TaskData()", "      {", "         super();", "      }", "   }", "}", ""]
    open(os.path.join(out_gen, "taskdata/mmo/taskdefines/TaskData.as"), "w", encoding="utf-8").write("\n".join(L))

    os.makedirs(os.path.join(out_gen, "tasknpc/mmo/tasknpc"), exist_ok=True)
    T = ["package mmo.tasknpc", "{", "   /**", "    * GENERATED by tools/gen_tasks.py from the later task/tasknpc: the NPC",
         "    * conversations of the 2012 story quests (TaskData). Keys", '    * "npc_step_scene" (talk while a step is being done) and, in',
         '    * starts, "npc_task_scene" (talk that offers a task). Do not edit.', "    */",
         "   public class TaskTalkData", "   {", "      public static function fill(talk:Object, starts:Object):void", "      {"]
    T += [f"         talk[{s(k)}] = {t['talk'][k]};" for k in talk_keys]
    T += [f"         starts[{s(k)}] = {t['start'][k]};" for k in start_keys]
    T += ["      }", "   }", "}", ""]
    open(os.path.join(out_gen, "tasknpc/mmo/tasknpc/TaskTalkData.as"), "w", encoding="utf-8").write("\n".join(T))

    os.makedirs(os.path.join(out_static, WWW, "revival"), exist_ok=True)
    json.dump({"defines": {str(i): list(defines[i]) for i in sorted(ids) if i in defines}, "starters": {str(k): starters[k] for k in chosen}},
              open(os.path.join(out_static, WWW, "revival", "tasks.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    return {"steps": len(step_ids), "scripts": len({e["file"] for k in chosen for e in t["entries_of"].get(k, [])}),
            "talks": len(talk_keys), "starts": len(start_keys),
            "from_scripts": len([k for k in talk_keys + start_keys if k in t["script_keys"]])}


def main(argv=None) -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--ffdec", required=True)
    ap.add_argument("--game", required=True)
    ap.add_argument("--config", required=True, help="the later config/config.swf (mmo.config.ConfigEmbed)")
    ap.add_argument("--out-gen", required=True)
    ap.add_argument("--out-static", required=True)
    ap.add_argument("--work", help="keep the decompiled sources here")
    a = ap.parse_args(argv)
    t = load_tables(a.ffdec, a.game, a.config, a.work or tempfile.mkdtemp(prefix="gen_tasks_"))
    why: dict[int, str] = {}
    chosen = choose(t, a.game, why_not=why)
    n = write(t, chosen, a.out_gen, a.out_static)
    print(f"{len(chosen)} tasks, {n['steps']} steps, {n['scripts']} scripts, {n['talks']} task talks, {n['starts']} start talks"
          f" ({n['from_scripts']} of the talks from the scripts' own tables)")
    for k in chosen:
        st = t["starters"][k]
        print(f"  {k:5d} {st['name']}  (pre {','.join(map(str, st['pre'])) or '-'}, area {st['area']})")
    for k in sorted(why):
        if why[k] != "no conversations":
            print(f"  left out {k} {t['starters'][k]['name']}: {why[k]}")


if __name__ == "__main__":
    main()
