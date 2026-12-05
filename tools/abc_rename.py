#!/usr/bin/env python3
"""Rename names in a SWF's bytecode (its ABC string pools).

Some games the revival runs as later copies call a method the January 2013
libraries do not have: SocketClient.startGame(name), which the later
SocketClient added (it told the server a game had begun) and nothing waits on.
The call throws in the 2013 client and the game never draws its board. This
writes a copy of the SWF where every string of the bytecode's string pools
equal to OLD is NEW instead, so the call goes to a method the 2013 class has
and that does nothing harmful (startGame -> hasEventListener: one String in,
a Boolean out, nothing sent). Use it only where OLD names nothing else in the
SWF (no method of the game's own of that name).

  tools/abc_rename.py --rename startGame=hasEventListener --note "…" in.swf out.swf

--drop-arg NAME:ARGC=COUNT drops the last argument of COUNT calls of NAME with ARGC arguments,
where that argument is a constant (true, false, null, or a small integer: pushbyte), calls or
constructions (new NAME(…): the 道馆's 奖励兑换 builds the later UserPetCard2(id, card, count, exp),
of three arguments in 2013): the later panels heal with
IPetDataService.recureAllPet(callback, true), which the 2013 method (one argument) refuses
(ArgumentError #1063). The constant's push becomes a nop and the call takes one argument fewer
(same length, no offset moves). The build stops when the calls found are not COUNT.

--nop-seq PATTERN=COUNT makes nops (same length) of COUNT runs of instructions matching PATTERN: hex
bytes, where {Name} stands for the u30 index of a multiname named Name (any of them): 圣盾奇凌王合体's
panel asks the later service IBuffCache, which the 2013 ServiceContainer cannot give, for its buff
icons ("60{ServiceContainer}60{IBuffCache}46{getService}01 … 4f{addBuffView}04"; spaces ignored).
"""
from __future__ import annotations

import argparse
import struct
import sys
import zlib
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from peticon_fill import _u30, _w30  # noqa: E402
from swf_transplant import parse, write_tag  # noqa: E402

T_DOABC1, T_DOABC, T_METADATA, T_SYMBOLCLASS = 72, 82, 77, 76


def rename_abc(abc: bytes, names: dict[str, str]) -> tuple[bytes, int]:
    p = 4  # minor, major
    n, p = _u30(abc, p)
    for _ in range(max(0, n - 1)):
        _, p = _u30(abc, p)
    n, p = _u30(abc, p)
    for _ in range(max(0, n - 1)):
        _, p = _u30(abc, p)
    n, p = _u30(abc, p)
    p += 8 * max(0, n - 1)
    head = abc[:p]
    n, p = _u30(abc, p)
    out, hits = [], 0
    for _ in range(max(0, n - 1)):
        ln, p = _u30(abc, p)
        s = abc[p:p + ln].decode("utf-8", "surrogatepass")
        p += ln
        if s in names:
            s = names[s]
            hits += 1
        out.append(s)
    pool = _w30(n) + b"".join(_w30(len(s.encode("utf-8", "surrogatepass"))) + s.encode("utf-8", "surrogatepass") for s in out)
    return head + pool + abc[p:], hits


def _skip_pools(abc: bytes) -> tuple[int, list[str], int]:
    """Past the int, uint and double pools: (where the string pool starts, its strings, where it ends)."""
    p = 4
    for size in (None, None, 8):
        n, p = _u30(abc, p)
        for _ in range(max(0, n - 1)):
            if size:
                p += size
            else:
                _, p = _u30(abc, p)
    start = p
    n, p = _u30(abc, p)
    strings = [""]
    for _ in range(max(0, n - 1)):
        ln, p = _u30(abc, p)
        strings.append(abc[p:p + ln].decode("utf-8", "surrogatepass"))
        p += ln
    return start, strings, p


def multinames_named(abc: bytes, name: str) -> tuple[set[int], int]:
    """The multiname indices whose name is NAME, and where the constant pool ends."""
    _, strings, p = _skip_pools(abc)
    n, p = _u30(abc, p)  # namespaces
    for _ in range(max(0, n - 1)):
        p += 1
        _, p = _u30(abc, p)
    n, p = _u30(abc, p)  # namespace sets
    for _ in range(max(0, n - 1)):
        c, p = _u30(abc, p)
        for _ in range(c):
            _, p = _u30(abc, p)
    n, p = _u30(abc, p)
    hits = set()
    for i in range(1, max(1, n)):
        kind = abc[p]
        p += 1
        nm = None
        if kind in (0x07, 0x0D):
            _, p = _u30(abc, p)
            nm, p = _u30(abc, p)
        elif kind in (0x0F, 0x10):
            nm, p = _u30(abc, p)
        elif kind in (0x11, 0x12):
            pass
        elif kind in (0x09, 0x0E):
            nm, p = _u30(abc, p)
            _, p = _u30(abc, p)
        elif kind in (0x1B, 0x1C):
            _, p = _u30(abc, p)
        elif kind == 0x1D:
            _, p = _u30(abc, p)
            c, p = _u30(abc, p)
            for _ in range(c):
                _, p = _u30(abc, p)
        else:
            raise SystemExit(f"multiname kind {kind:#x} not known")
        if nm is not None and strings[nm] == name:
            hits.add(i)
    return hits, p


PUSH_CONSTANTS = {0x26, 0x27, 0x20}  # pushtrue, pushfalse, pushnull
PUSH_BYTE = 0x24  # pushbyte n (a small integer: one byte more)
DUP = 0x2A
CALLS = {0x4F, 0x46, 0x4A}  # callpropvoid, callproperty, constructprop


def drop_args(abc: bytes, name: str, argc: int) -> tuple[bytes, int]:
    """Calls of NAME with ARGC arguments whose last is a constant: the push a nop, one argument fewer."""
    ids, start = multinames_named(abc, name)
    b = bytearray(abc)
    hits = 0
    p = start
    while p < len(b) - 3:
        # The constant's push: one byte (true, false, null) or pushbyte n (two); or a dup of the constant
        # just pushed (two equal constants last: new UserPetCard2(1, card, 0, 0) is "pushbyte 0, dup").
        size = 1 if b[p] in PUSH_CONSTANTS else 2 if b[p] == PUSH_BYTE else 0
        if b[p] == DUP and p >= 2 and (b[p - 1] in PUSH_CONSTANTS or b[p - 2] == PUSH_BYTE):
            size = 1
        if size and p + size < len(b) and b[p + size] in CALLS:
            idx, q = _u30(b, p + size + 1)
            if idx in ids and q < len(b) and b[q] == argc and argc < 0x80:
                for k in range(size):
                    b[p + k] = 0x02  # nop
                b[q] = argc - 1
                hits += 1
                p = q + 1
                continue
        p += 1
    return bytes(b), hits


def _u30_bytes(v: int) -> bytes:
    out = bytearray()
    while True:
        c = v & 0x7F
        v >>= 7
        out.append(c | (0x80 if v else 0))
        if not v:
            return bytes(out)


def nop_seq(abc: bytes, pattern: str) -> tuple[bytes, int]:
    """Runs of bytes matching PATTERN (hex with {Name} multinames) made nops."""
    import re

    parts = re.split(r"(\{\w+\})", pattern.replace(" ", ""))
    _, start = multinames_named(abc, "")
    rx = b""
    for part in parts:
        if not part:
            continue
        if part.startswith("{"):
            ids, _ = multinames_named(abc, part[1:-1])
            if not ids:
                return abc, 0
            rx += b"(?:" + b"|".join(re.escape(_u30_bytes(i)) for i in sorted(ids)) + b")"
        else:
            rx += re.escape(bytes.fromhex(part))
    b = bytearray(abc)
    hits = 0
    for m in re.finditer(rx, bytes(b[start:]), re.S):
        for k in range(start + m.start(), start + m.end()):
            b[k] = 0x02
        hits += 1
    return bytes(b), hits


def rename_symbols(d: bytes, names: dict[str, str]) -> tuple[bytes, int]:
    """A SymbolClass tag's class names renamed as the bytecode's: the whole name, or its package and its
    class apart ("mmo.game.dragondiary.view" renamed: the class of that package is its art's too)."""
    n = struct.unpack_from("<H", d, 0)[0]
    p, out, hits = 2, [struct.pack("<H", n)], 0
    for _ in range(n):
        cid = d[p:p + 2]
        end = d.index(b"\0", p + 2)
        name = d[p + 2:end].decode("utf-8")
        p = end + 1
        new = names.get(name)
        if new is None and "." in name:
            pkg, cls = name.rsplit(".", 1)
            if pkg in names or cls in names:
                new = f"{names.get(pkg, pkg)}.{names.get(cls, cls)}"
        if new is not None:
            name, hits = new, hits + 1
        out.append(cid + name.encode("utf-8") + b"\0")
    return b"".join(out) + d[p:], hits


def main(argv=None) -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--rename", action="append", default=[], help="OLD=NEW")
    ap.add_argument("--drop-arg", action="append", default=[], help="NAME:ARGC=COUNT")
    ap.add_argument("--nop-seq", action="append", default=[], help="PATTERN=COUNT")
    ap.add_argument("--note", default="", help="what was changed, put in the SWF's metadata")
    ap.add_argument("src")
    ap.add_argument("out")
    a = ap.parse_args(argv)
    names = dict(r.split("=", 1) for r in a.rename)
    drops = []
    for r in a.drop_arg:
        call, count = r.split("=", 1)
        nm, argc = call.split(":", 1)
        drops.append((nm, int(argc), int(count)))
    seqs = [(r.rsplit("=", 1)[0], int(r.rsplit("=", 1)[1])) for r in a.nop_seq]
    if not names and not drops and not seqs:
        raise SystemExit("nothing to do: --rename, --drop-arg or --nop-seq")
    version, header, tags = parse(Path(a.src))
    total = 0
    dropped = [0] * len(drops)
    nopped = [0] * len(seqs)
    out = []

    def patch(abc: bytes) -> tuple[bytes, int]:
        # The calls first: their names are the SWF's own, before any rename.
        for k, (nm, argc, _count) in enumerate(drops):
            abc, n = drop_args(abc, nm, argc)
            dropped[k] += n
        for k, (pat, _count) in enumerate(seqs):
            abc, n = nop_seq(abc, pat)
            nopped[k] += n
        return rename_abc(abc, names) if names else (abc, 0)

    for c, d in tags:
        if c == T_DOABC:
            end = d.index(b"\0", 4)
            abc, hits = patch(d[end + 1:])
            d = d[:end + 1] + abc
            total += hits
        elif c == T_DOABC1:
            d, hits = patch(d)
            total += hits
        elif c == T_SYMBOLCLASS and names:
            d, hits = rename_symbols(d, names)
            total += hits
        elif c == T_METADATA and a.note:
            d = (
                '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">'
                '<rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/">'
                f"<dc:description>{a.note}</dc:description></rdf:Description></rdf:RDF></x:xmpmeta>"
            ).encode("utf-8")
        out.append((c, d))
    if names and total == 0:
        raise SystemExit(f"{a.src}: none of {', '.join(names)} in its bytecode")
    for (nm, argc, count), n in zip(drops, dropped):
        if n != count:
            raise SystemExit(f"{a.src}: {n} calls of {nm} with {argc} arguments and a constant last, not {count}")
    for (pat, count), n in zip(seqs, nopped):
        if n != count:
            raise SystemExit(f"{a.src}: {n} runs of {pat}, not {count}")
    body = header + b"".join(write_tag(c, d) for c, d in out)
    Path(a.out).parent.mkdir(parents=True, exist_ok=True)
    Path(a.out).write_bytes(b"CWS" + bytes([version]) + struct.pack("<I", 8 + len(body)) + zlib.compress(body, 9))
    print(f"{a.out}: {total} names changed" + "".join(f", {n} calls of {d[0]} one argument fewer" for d, n in zip(drops, dropped))
          + "".join(f", {n} runs made nops" for n in nopped))


if __name__ == "__main__":
    main()
