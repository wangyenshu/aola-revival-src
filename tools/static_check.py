#!/usr/bin/env python3
"""Static check of game SWFs the revival adds: will their code find what it needs?

For each SWF given (paths under www.9aola.com/, without the version), FFDec decompiles its code
(cached in --work; the rebuilt site's copy where the build changed the file) and this reports:

  classes     classes it imports that are in none of: the SWF itself, the January 2013 libraries
              (rebuild/build/libs.txt), the rebuilt play.swf (rebuild/src/control, rebuild/src/shared),
              Flash's own (flash.*, adobe.*, top level). A class only a module of the game defines
              (loaded later, often in a domain of its own) is listed apart.
  calls       static calls (C.f(…)) and calls on a singleton (C.instance.f(…), C.getInstance().f(…))
              to a library or play.swf class: a method it lacks, or more or fewer arguments than the
              method takes (Flash throws ArgumentError #1063).
  files       paths in its strings ("activityres/…", "taskres/…", …) that neither game/ nor the
              rebuilt site has.
  commands    extension commands it sends (sendXtMessage("HolidayExtension", "…"), or through a
              sender of the panel's own: sendXTMessage(CMD_BUY, {…})) that the server does not
              answer (--handlers: one "Extension.cmd" a line, as the server registers them),
              and 54_22 fights of type 99 whose handler (startFight(99, …, {handler: "…"})) the server
              does not have (--fight-handlers).

  tools/static_check.py --ffdec ffdec.jar --game game --site build/rebuilt --work <dir> \\
      [--handlers handlers.txt] [--fight-handlers names.txt] --list paths.txt [--json out.json]

It reads code only: what it reports is where a SWF would fail, not proof that the rest works.
"""
from __future__ import annotations

import argparse
import concurrent.futures
import json
import os
import re
import subprocess
import sys
from pathlib import Path

WWW = "www.9aola.com"
TOP_LEVEL = set("""Array Boolean Class Date Error EvalError Function int Math Namespace Number Object QName RangeError
ReferenceError RegExp SecurityError String SyntaxError TypeError uint URIError Vector XML XMLList ArgumentError
DefinitionError VerifyError UninitializedError JSON""".split())
PATH_RE = re.compile(r'"([a-z][A-Za-z0-9_]*(?:/[A-Za-z0-9_]+)+)"')
IMPORT_RE = re.compile(r"^\s*import\s+([\w.]+)\s*;", re.M)
STATIC_FN = re.compile(r"(public|internal|protected|private)?\s*(static\s+)?(?:override\s+)?(?:final\s+)?function\s+(?:get\s+|set\s+)?(\w+)\s*\(([^)]*)\)")


def decompile(ffdec: str, swf: str, out: str) -> str:
    if not os.path.isdir(out):
        subprocess.run(["java", "-jar", ffdec, "-export", "script", out, swf], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    return out


def classes_in(root: str) -> dict[str, str]:
    """Fully qualified class name -> source, for a decompiled or source tree."""
    out = {}
    for d, _, ns in os.walk(root):
        for n in ns:
            if not n.endswith(".as"):
                continue
            f = os.path.join(d, n)
            body = open(f, encoding="utf-8", errors="replace").read()
            body = re.sub(r"/\*.*?\*/|//[^\n]*", "", body, flags=re.S)
            m = re.search(r"^\s*package\s+([\w.]*)", body, re.M)
            pkg = m.group(1) if m else ""
            for cm in re.finditer(r"\b(?:class|interface)\s+(\w+)", body):
                out[(pkg + "." if pkg else "") + cm.group(1)] = f
                break
    return out


def signatures(src: str) -> dict[str, tuple[int, int | None, bool]]:
    """Methods of a class: name -> (required args, most args or None for ...rest, static)."""
    body = open(src, encoding="utf-8", errors="replace").read()
    out = {}
    for m in STATIC_FN.finditer(body):
        params = [p.strip() for p in m.group(4).split(",") if p.strip()]
        req = sum(1 for p in params if "=" not in p and not p.startswith("..."))
        most = None if any(p.startswith("...") for p in params) else len(params)
        out.setdefault(m.group(3), (req, most, bool(m.group(2))))
    return out


def args_of(body: str, i: int) -> int | None:
    """The number of arguments of the call whose "(" is at i (None if it cannot be read)."""
    depth, n, has, j, q = 0, 0, False, i, None
    while j < len(body):
        c = body[j]
        if q:
            if c == "\\":
                j += 2
                continue
            if c == q:
                q = None
        elif c in "\"'":
            q, has = c, True
        elif c in "([{":
            depth += 1
            if depth > 1:
                has = True
        elif c in ")]}":
            depth -= 1
            if depth == 0:
                return n + 1 if has else 0
        elif c == "," and depth == 1:
            n += 1
        elif not c.isspace() and depth >= 1:
            has = True
        j += 1
    return None


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--ffdec", required=True)
    ap.add_argument("--game", required=True)
    ap.add_argument("--site", required=True, help="the rebuilt site root (build/rebuilt)")
    ap.add_argument("--work", required=True)
    ap.add_argument("--list", required=True, help="SWF paths under www.9aola.com/, one a line")
    ap.add_argument("--handlers")
    ap.add_argument("--fight-handlers")
    ap.add_argument("--json")
    a = ap.parse_args(argv)
    root = Path(__file__).resolve().parent.parent
    os.makedirs(a.work, exist_ok=True)

    files = {}
    for line in open(os.path.join(a.game, "FILES.jsonl"), encoding="utf-8"):
        p = json.loads(line)["path"]
        if p.startswith(WWW + "/"):
            files.setdefault(re.sub(r"%3F.*$", "", p[len(WWW) + 1:]), p)
    site = set()
    for d, _, ns in os.walk(os.path.join(a.site, WWW)):
        for n in ns:
            site.add(re.sub(r"%3F.*$", "", os.path.relpath(os.path.join(d, n), os.path.join(a.site, WWW))))
    for d, _, ns in os.walk(root / "rebuild" / "static" / WWW):
        for n in ns:
            site.add(re.sub(r"%3F.*$", "", os.path.relpath(os.path.join(d, n), root / "rebuild" / "static" / WWW)))

    # The libraries and play.swf.
    known: dict[str, str] = {}
    libs = []
    for line in open(root / "rebuild" / "build" / "libs.txt", encoding="utf-8"):
        if line.strip() and not line.startswith("#"):
            name, f = line.split()
            libs.append((name, os.path.join(a.game, f)))
    with concurrent.futures.ThreadPoolExecutor(4) as ex:
        outs = list(ex.map(lambda nf: decompile(a.ffdec, nf[1], os.path.join(a.work, "lib_" + nf[0])), libs))
    for o in outs:
        known.update(classes_in(o))
    for src in ("control", "shared"):
        known.update(classes_in(str(root / "rebuild" / "src" / src)))
    modules: dict[str, str] = {}
    for d in sorted((root / "rebuild" / "src").iterdir()):
        if d.is_dir() and d.name not in ("control", "shared"):
            for c in classes_in(str(d)):
                modules.setdefault(c, d.name)
    sigs: dict[str, dict] = {}

    handlers = set(open(a.handlers, encoding="utf-8").read().split()) if a.handlers else None
    fights = set(open(a.fight_handlers, encoding="utf-8").read().split()) if a.fight_handlers else None

    targets = [l.strip().replace(".swf", "") for l in open(a.list, encoding="utf-8") if l.strip()]

    def dec(t: str) -> str | None:
        f = files.get(t + ".swf")
        if f is None:
            return None
        # The build's copy where it changed the file (tools/abc_rename.py …): what the game loads.
        built = os.path.join(a.site, f)
        if os.path.isfile(built):
            st = os.stat(built)
            return decompile(a.ffdec, built, os.path.join(a.work, "site_" + t.replace("/", "__") + f"_{int(st.st_mtime)}_{st.st_size}"))
        return decompile(a.ffdec, os.path.join(a.game, f), os.path.join(a.work, t.replace("/", "__")))

    with concurrent.futures.ThreadPoolExecutor(6) as ex:
        decs = list(ex.map(dec, targets))
    report = {}
    for t, d in zip(targets, decs):
        r = {"classes": [], "modules": [], "calls": [], "files": [], "commands": [], "fights": []}
        if d is None:
            r["missing"] = True
            report[t] = r
            continue
        own = classes_in(d)
        body_all = ""
        for cls, f in own.items():
            body = open(f, encoding="utf-8", errors="replace").read()
            body_all += body + "\n"
            imports = IMPORT_RE.findall(body)
            short = {}
            for imp in imports:
                short[imp.split(".")[-1]] = imp
                if imp in own or imp in known or imp.split(".")[0] in ("flash", "adobe", "__AS3__") or imp in TOP_LEVEL:
                    continue
                if imp.endswith("*"):
                    continue
                (r["modules"] if imp in modules else r["classes"]).append(imp + (f" ({modules[imp]})" if imp in modules else ""))
            # Calls on library / play.swf classes.
            for m in re.finditer(r"\b([A-Z]\w*)\s*\.\s*(?:(instance|getInstance\(\))\s*\.\s*)?(\w+)\s*\(", body):
                c, single, meth = m.group(1), m.group(2), m.group(3)
                fq = short.get(c)
                if not fq or fq not in known or fq in own:
                    continue
                if fq not in sigs:
                    sigs[fq] = signatures(known[fq])
                s = sigs[fq]
                if meth in ("getInstance", "instance"):
                    continue
                n = args_of(body, m.end() - 1)
                if meth not in s:
                    # Inherited or dynamic: only report when the class has no parent of its own; a
                    # static call is reported all the same (statics are not inherited).
                    src = open(known[fq], encoding="utf-8", errors="replace").read()
                    if single is not None and re.search(r"class\s+\w+\s+extends", src):
                        continue
                    if single is None and not re.search(r"\bstatic\b", src):
                        continue
                    r["calls"].append(f"{c}{'.' + single if single else ''}.{meth}: not in the 2013 class")
                    continue
                req, most, _st = s[meth]
                if n is not None and (n < req or (most is not None and n > most)):
                    r["calls"].append(f"{c}{'.' + single if single else ''}.{meth}: {n} arguments, takes {req}–{'…' if most is None else most}")
        for p in sorted(set(PATH_RE.findall(body_all))):
            top = p.split("/")[0]
            if not os.path.isdir(os.path.join(a.game, WWW, top)) and not os.path.isdir(os.path.join(a.site, WWW, top)):
                continue
            if p + ".swf" in files or p in files or p + ".swf" in site or p in site:
                continue
            # A path the code finishes ("…/banbievolutionmovie" + id): files of that beginning.
            if re.search(re.escape('"' + p + '"') + r"\s*\+", body_all) and any(f.startswith(p) for f in list(files) + list(site)):
                continue
            r["files"].append(p)
        if handlers is not None:
            consts = dict(re.findall(r'(\w+):String\s*=\s*"([\w-]+)"', body_all))
            # And those put together: CMD_GET:String = CMDHEAD + "_get".
            for k, head, tail in re.findall(r'(\w+):String\s*=\s*(\w+)\s*\+\s*"([\w-]*)"', body_all):
                if head in consts:
                    consts[k] = consts[head] + tail
            wrapped = set()
            for m in re.finditer(r'sendXtMessage\(\s*([\w."]+)\s*,\s*([\w."+ -]+?)\s*,', body_all):
                ext = consts.get(m.group(1).split(".")[-1], m.group(1)).strip('"')
                raw = m.group(2).strip()
                if "+" in raw:
                    parts = [consts.get(x.strip().split(".")[-1], x.strip()).strip('"') for x in raw.split("+")]
                    cmd = "".join(parts)
                else:
                    cmd = consts.get(raw.split(".")[-1], raw).strip('"')
                if not re.fullmatch(r"\w+Extension", ext):
                    continue
                if re.fullmatch(r"param\d+|_loc\d+_", raw):
                    # A panel's own sender (sendXTMessage(CMD_BUY, {…})): its calls name the commands.
                    wrapped.add(ext)
                    continue
                if not re.fullmatch(r"[\w-]+", cmd):
                    continue
                if f"{ext}.{cmd}" not in handlers and f"{ext}.*" not in handlers:
                    r["commands"].append(f"{ext}.{cmd}")
            for ext in wrapped:
                for m in re.finditer(r'\b\w*[sS]end\w*\(\s*([\w.]+)\s*,', body_all):
                    name = m.group(1).split(".")[-1]
                    if name not in consts or name.startswith("param"):
                        continue
                    cmd = consts[name]
                    if re.fullmatch(r"\w+Extension", cmd) or not re.fullmatch(r"[\w-]+", cmd):
                        continue
                    if f"{ext}.{cmd}" not in handlers and f"{ext}.*" not in handlers:
                        r["commands"].append(f"{ext}.{cmd}")
        if fights is not None:
            for h in re.findall(r'"handler"\s*:\s*"([\w.]+)"', body_all):
                if h not in fights:
                    r["fights"].append(h)
        for k in r:
            if isinstance(r[k], list):
                r[k] = sorted(set(r[k]))
        report[t] = r
    if a.json:
        json.dump(report, open(a.json, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    bad = 0
    for t, r in report.items():
        lines = []
        if r.get("missing"):
            lines.append("  not in game/")
        for k in ("classes", "calls", "files", "commands", "fights", "modules"):
            for x in r.get(k, []):
                lines.append(f"  {k}: {x}")
        if lines:
            bad += 1
            print(t)
            print("\n".join(lines))
    print(f"{len(report)} SWFs checked, {bad} with findings", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
