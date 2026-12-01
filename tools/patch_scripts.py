#!/usr/bin/env python3
"""Small fixes to era SWFs, made when the site is built.

Code: FFDec decompiles the classes named below, the lines quoted are
replaced, and FFDec compiles the classes back into a copy of the SWF
(-importScript); it can only where the class needs nothing from outside the
SWF. Each line quoted must be found once, or the build stops: nothing is
changed by guess. Pictures: a named child put into a symbol, or the blend
mode of a symbol's parts set back to normal (FFDec swf2xml / xml2swf).
Nothing is downloaded; the files come from game/.

  library/common (January 2013), PanelProxy.dispose: a panel of
      FloatPanelManager that removes itself in its own dispose() (the 2010
      亚比特训 pet/pettraining and pet/petbetraining, the 亚比孵化器
      pet/pethatchegg) went round without end: removeFloatPanel disposes the
      proxy, the proxy disposes the panel, the panel asks removeFloatPanel
      again while the proxy still holds it. Flash stopped the call with a
      stack error; Ruffle stops altogether. The proxy now lets go of the
      panel before it disposes it.
  pet/pettraining (2010), PetWareCard (symbol 3): the card's picture has no
      "iconcontainer" for the 亚比's icon, which the card's code puts the icon
      into (the getChildByName fails, the icon never shows): an empty clip of
      that name at the middle of its frame (the icon is centred on it). The
      class declares no variable of that name: Ruffle says so and keeps the
      clip.
  game/catchanimal (2017), 天空乐园's clouds (sprite 704, the map's layer1):
      the game draws each layer of its map into a transparent bitmap; the
      clouds are put on in hard light, which over nothing Flash showed as
      they are and Ruffle shows black (the whole sky hidden): they are put
      on normally.
  dailyactivity/dailyboss10093 (the 守护者 木面侠's picture; the copy that
      survives is of 2016, when the boss was its 超系 form 木面御剑侠): the
      figure of its sleep, waking and standing (sprite 43) is 木面侠's own,
      the standing frame of its battle figure (fightassets/pet93, pet93_1,
      turned to face the other way) at the same height; the purple bud with
      the sword over it as it sleeps (sprite 46) is left out, its dash (82)
      is 木面侠 with a trail, and the name under it reads 木面侠.
  game/flygame (飞越时间海, a later copy), WaveControl.gameover: its 进化泽分模式 evolved the first
      亚比 (泽秒) at the end of every game finished in time. Its help says "完成游戏分数越高进化泽分
      机会越大，3000分以上则一定会进化成泽分" (and the 泽家三兄弟 panel: from 1000 a chance): the roll
      is back, its bands EvolutonUtil.canEvolution's (unused in the copy, and its chances falling as
      the score grows: as written, 95% at 1000 and 20% at 2999), its numbers taken as the chances
      (5% from 1000 … 80% to 2999, then sure). Won, the evolution and 进化成功 as before (54e_1; the
      server evolves 泽秒 once the score has come, clockstar.ts); lost, 进化失败 (ELosePanel). In
      WaveControl: EvolutonUtil does not compile back (it needs classes outside the file).

  tools/patch_scripts.py --ffdec ffdec.jar --game <game root> --out-root <site root> [name ...]
"""
from __future__ import annotations

import argparse
import copy
import shutil
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET
from pathlib import Path

PROXY_DISPOSE = (
    '''         if(this._window != null)
         {
            this._window.removeEventListener(MouseEvent.MOUSE_DOWN,this.onMouseClickWindow);
            this._window.removeEventListener(Event.REMOVED_FROM_STAGE,this.onRemoveFromStage);
            if(this._window is IDispose)
            {
               IDispose(this._window).dispose();
            }
            this._window = null;
         }''',
    '''         var w:DisplayObject = this._window;
         if(w != null)
         {
            w.removeEventListener(MouseEvent.MOUSE_DOWN,this.onMouseClickWindow);
            w.removeEventListener(Event.REMOVED_FROM_STAGE,this.onRemoveFromStage);
            this._window = null;
            if(w is IDispose)
            {
               IDispose(w).dispose();
            }
         }''',
)

FLY_EVOLUTION = (
    '''               callBack = function():void
               {
                  gm.evolutionState = true;
                  EvolutonUtil.playMovie(showSucPanel);
               };''',
    '''               callBack = function():void
               {
                  var bands:Array = [[1000,0],[1099,0.05],[1199,0.1],[1299,0.15],[1399,0.2],[1499,0.25],[1799,0.4],[2099,0.5],[2399,0.6],[2699,0.7],[2999,0.8]];
                  var chance:Number = 1;
                  for each(var band:Array in bands)
                  {
                     if(gm.score < band[0])
                     {
                        chance = band[1];
                        break;
                     }
                  }
                  if(Math.random() < chance)
                  {
                     gm.evolutionState = true;
                     EvolutonUtil.playMovie(showSucPanel);
                  }
                  else
                  {
                     showLosePanel();
                  }
               };''',
)

# name: (file in www.9aola.com/, {class: [(old, new), ...]}, [(sprite id, child name, x, y in twips, depth), ...],
#        [sprite ids whose parts lose their blend mode])
PATCHES: dict[str, tuple[str, dict[str, list[tuple[str, str]]], list[tuple[int, str, int, int, int]], list[int]]] = {
    "common": ("library/common.swf%3F130124", {"mmo.common.utils.panel.PanelProxy": [PROXY_DISPOSE]}, [], []),
    # The frame (sprite 2 at 1.105 x 1.093) spans -20..980 x -14..984 twips: its middle.
    "pettraining": ("pet/pettraining.swf%3F1210", {}, [(3, "iconcontainer", 530, 530, 2)], []),
    "catchanimal": ("game/catchanimal.swf%3F1210", {}, [], [704]),
    "flygame": ("game/flygame.swf%3F1210", {"mmo.game.flygame.WaveControl": [FLY_EVOLUTION]}, [], []),
}


# Figures put in place of another's: name: (file, donor file, donor sprite, the donor sprite's depths left
# out, sprite replaced, sprite emptied, dash sprite, (old name, new name)). The donor's first frame is
# copied (its parts and what they use, with new ids) as a still figure.
FIGURES: dict[str, tuple[str, str, int, list[int], int, int, int, tuple[str, str]]] = {
    # pet93_1 (sprite 165) stands as sprite 151; its depth 1 is its shadow (the picture has its own).
    "woodmask": ("dailyactivity/dailyboss10093.swf%3F1210", "fightassets/pet93.swf%3F1210", 151, [1], 43, 46, 82, ("木面御剑侠", "木面侠")),
}

ID_KEYS = ("spriteId", "shapeId", "characterID", "characterId", "buttonId", "fontId", "fontID", "bitmapId")


def ffdec(jar: str, *args: str) -> None:
    subprocess.run(["java", "-jar", jar, *args], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def patch(jar: str, src: Path, dst: Path, classes: dict[str, list[tuple[str, str]]]) -> None:
    with tempfile.TemporaryDirectory() as tmp:
        out = Path(tmp) / "dec"
        ffdec(jar, "-selectclass", ",".join(classes), "-export", "script", str(out), str(src))
        imp = Path(tmp) / "imp"
        for cls, edits in classes.items():
            rel = Path("scripts", *cls.split(".")).with_suffix(".as")
            text = (out / rel).read_text(encoding="utf-8")
            for old, new in edits:
                if text.count(old) != 1:
                    sys.exit(f"patch_scripts: {cls} in {src.name}: the line to change is not there once")
                text = text.replace(old, new)
            (imp / rel).parent.mkdir(parents=True, exist_ok=True)
            (imp / rel).write_text(text, encoding="utf-8")
        tmp_out = Path(tmp) / "out.swf"
        ffdec(jar, "-importScript", str(src), str(tmp_out), str(imp))
        # FFDec writes the SWF unchanged when a class does not compile: check each change took.
        chk = Path(tmp) / "chk"
        ffdec(jar, "-selectclass", ",".join(classes), "-export", "script", str(chk), str(tmp_out))
        for cls, edits in classes.items():
            rel = Path("scripts", *cls.split(".")).with_suffix(".as")
            got = (chk / rel).read_text(encoding="utf-8")
            if any(old in got for old, _ in edits):
                sys.exit(f"patch_scripts: {cls} in {src.name} did not compile back")
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(tmp_out, dst)


def edit_art(jar: str, src: Path, dst: Path, kids: list[tuple[int, str, int, int, int]], plain: list[int]) -> None:
    """Put an empty clip, named, into each sprite listed (above what it has at that depth);
    the parts of the sprites in plain are put on without their blend mode."""
    with tempfile.TemporaryDirectory() as tmp:
        x = Path(tmp) / "swf.xml"
        ffdec(jar, "-swf2xml", str(src), str(x))
        tree = ET.parse(x)
        root = tree.getroot()
        tags = root.find("tags")
        ids = [int(e.get(k)) for e in tree.iter("item") for k in ("spriteId", "shapeId", "characterID", "fontID", "buttonId", "characterId") if e.get(k, "").isdigit()]
        new_id = max(ids) + 1
        for sprite_id, name, tx, ty, depth in kids:
            at = next((i for i, e in enumerate(list(tags)) if e.get("type") == "DefineSpriteTag" and e.get("spriteId") == str(sprite_id)), None)
            if at is None:
                sys.exit(f"patch_scripts: no sprite {sprite_id} in {src.name}")
            host = tags[at]
            sub = host.find("subTags")
            if any(e.get("name") == name for e in sub):
                sys.exit(f"patch_scripts: sprite {sprite_id} of {src.name} has a {name} already")
            if any(e.get("depth") == str(depth) for e in sub):
                sys.exit(f"patch_scripts: depth {depth} of sprite {sprite_id} in {src.name} is taken")
            empty = ET.Element("item", {"type": "DefineSpriteTag", "forceWriteAsLong": "true", "frameCount": "1", "hasEndTag": "true", "spriteId": str(new_id)})
            ET.SubElement(ET.SubElement(empty, "subTags"), "item", {"type": "ShowFrameTag", "forceWriteAsLong": "false"})
            tags.insert(at, empty)
            place = ET.Element("item", {"type": "PlaceObject2Tag", "characterId": str(new_id), "depth": str(depth), "forceWriteAsLong": "true", "name": name,
                                        "placeFlagHasCharacter": "true", "placeFlagHasClipActions": "false", "placeFlagHasClipDepth": "false",
                                        "placeFlagHasColorTransform": "false", "placeFlagHasMatrix": "true", "placeFlagHasName": "true",
                                        "placeFlagHasRatio": "false", "placeFlagMove": "false"})
            ET.SubElement(place, "matrix", {"type": "MATRIX", "hasRotate": "false", "hasScale": "false", "nRotateBits": "0", "nScaleBits": "0",
                                            "nTranslateBits": "16", "translateX": str(tx), "translateY": str(ty)})
            first_show = next(i for i, e in enumerate(list(sub)) if e.get("type") == "ShowFrameTag")
            sub.insert(first_show, place)
            new_id += 1
        for sprite_id in plain:
            host = next((e for e in tags if e.get("type") == "DefineSpriteTag" and e.get("spriteId") == str(sprite_id)), None)
            if host is None:
                sys.exit(f"patch_scripts: no sprite {sprite_id} in {src.name}")
            n = 0
            for e in host.find("subTags"):
                if e.get("placeFlagHasBlendMode") == "true":
                    e.set("placeFlagHasBlendMode", "false")
                    e.attrib.pop("blendMode", None)
                    n += 1
            if n == 0:
                sys.exit(f"patch_scripts: sprite {sprite_id} of {src.name} has no blend mode to take off")
        tree.write(x, encoding="utf-8", xml_declaration=True)
        dst.parent.mkdir(parents=True, exist_ok=True)
        ffdec(jar, "-xml2swf", str(x), str(dst))


def _def_id(e: ET.Element) -> int | None:
    if not e.get("type", "").startswith("Define"):
        return None
    for k in ("spriteId", "shapeId", "buttonId", "characterID", "fontId", "fontID", "characterId", "bitmapId"):
        if e.get(k, "").isdigit():
            return int(e.get(k))
    return None


def _refs(e: ET.Element) -> set[int]:
    """The characters a definition uses (its parts; the bitmaps of its bitmap fills)."""
    out = set()
    for x in e.iter():
        if x is e:
            continue
        if x.get("characterId", "").isdigit() and x.get("placeFlagHasCharacter", "true") == "true":
            out.add(int(x.get("characterId")))
        if x.get("bitmapId", "").isdigit() and x.get("fillStyleType", "").isdigit() and 64 <= int(x.get("fillStyleType")) <= 67:
            out.add(int(x.get("bitmapId")))
    out.discard(65535)
    return out


def _mat(place: ET.Element) -> tuple[float, float, float, float, float, float]:
    """(a, b, c, d, tx, ty): x' = a x + c y + tx, y' = b x + d y + ty."""
    m = place.find("matrix")
    if m is None:
        return (1.0, 0.0, 0.0, 1.0, 0.0, 0.0)
    sc, ro = m.get("hasScale") == "true", m.get("hasRotate") == "true"
    return (float(m.get("scaleX")) if sc else 1.0, float(m.get("rotateSkew0")) if ro else 0.0, float(m.get("rotateSkew1")) if ro else 0.0,
            float(m.get("scaleY")) if sc else 1.0, float(m.get("translateX", 0)), float(m.get("translateY", 0)))


def _frame1(sprite: ET.Element) -> dict[int, ET.Element]:
    """The display list of a sprite's first frame: depth -> its PlaceObject."""
    dl: dict[int, ET.Element] = {}
    for e in sprite.find("subTags"):
        t = e.get("type")
        if t == "ShowFrameTag":
            break
        if t in ("PlaceObject2Tag", "PlaceObject3Tag") and e.get("placeFlagHasCharacter") == "true":
            dl[int(e.get("depth"))] = e
        elif t in ("RemoveObject2Tag", "RemoveObjectTag"):
            dl.pop(int(e.get("depth")), None)
    return dl


def _bounds(defs: dict[int, ET.Element], cid: int, skip: tuple[int, ...] = ()) -> tuple[float, float, float, float]:
    """The bounds (twips) of a shape, or of a sprite's first frame."""
    e = defs[cid]
    r = e.find("shapeBounds")
    if r is not None:
        return (float(r.get("Xmin")), float(r.get("Ymin")), float(r.get("Xmax")), float(r.get("Ymax")))
    box = [float("inf"), float("inf"), float("-inf"), float("-inf")]
    for depth, p in _frame1(e).items():
        if depth in skip:
            continue
        x0, y0, x1, y1 = _bounds(defs, int(p.get("characterId")))
        a, b, c, d, tx, ty = _mat(p)
        for x, y in ((x0, y0), (x1, y0), (x0, y1), (x1, y1)):
            X, Y = a * x + c * y + tx, b * x + d * y + ty
            box = [min(box[0], X), min(box[1], Y), max(box[2], X), max(box[3], Y)]
    return tuple(box)  # type: ignore[return-value]


def _sbits(*vals: int) -> int:
    return max([0] + [(v if v >= 0 else ~v).bit_length() + 1 for v in vals if v])


def _matrix(a: float, b: float, c: float, d: float, tx: float, ty: float) -> ET.Element:
    sc, ro = (a, d) != (1.0, 1.0), (b, c) != (0.0, 0.0)
    tx, ty = round(tx), round(ty)
    m = ET.Element("matrix", {"type": "MATRIX", "hasRotate": str(ro).lower(), "hasScale": str(sc).lower(),
                              "nRotateBits": str(_sbits(round(b * 65536), round(c * 65536)) if ro else 0),
                              "nScaleBits": str(_sbits(round(a * 65536), round(d * 65536)) if sc else 0),
                              "nTranslateBits": str(_sbits(tx, ty)), "translateX": str(tx), "translateY": str(ty)})
    if sc:
        m.set("scaleX", repr(a))
        m.set("scaleY", repr(d))
    if ro:
        m.set("rotateSkew0", repr(b))
        m.set("rotateSkew1", repr(c))
    return m


def _place(cid: int, depth: int, m: tuple[float, float, float, float, float, float], alpha: int | None = None) -> ET.Element:
    p = ET.Element("item", {"type": "PlaceObject2Tag", "characterId": str(cid), "depth": str(depth), "forceWriteAsLong": "false",
                            "placeFlagHasCharacter": "true", "placeFlagHasClipActions": "false", "placeFlagHasClipDepth": "false",
                            "placeFlagHasColorTransform": "true" if alpha is not None else "false", "placeFlagHasMatrix": "true",
                            "placeFlagHasName": "false", "placeFlagHasRatio": "false", "placeFlagMove": "false"})
    p.append(_matrix(*m))
    if alpha is not None:
        ET.SubElement(p, "colorTransform", {"type": "CXFORMWITHALPHA", "alphaMultTerm": str(alpha), "redMultTerm": "256", "greenMultTerm": "256",
                                            "blueMultTerm": "256", "hasAddTerms": "false", "hasMultTerms": "true", "nbits": "10"})
    return p


def _show() -> ET.Element:
    return ET.Element("item", {"type": "ShowFrameTag", "forceWriteAsLong": "false"})


def graft(jar: str, src: Path, donor_src: Path, dst: Path, donor: int, skip: list[int], target: int, emptied: int, dash: int,
          names: tuple[str, str]) -> None:
    """Put the first frame of the donor's sprite, still, in place of the target sprite (see FIGURES)."""
    with tempfile.TemporaryDirectory() as tmp:
        x, dx = Path(tmp) / "swf.xml", Path(tmp) / "donor.xml"
        ffdec(jar, "-swf2xml", str(src), str(x))
        ffdec(jar, "-swf2xml", str(donor_src), str(dx))
        tree = ET.parse(x)
        tags = tree.getroot().find("tags")
        dtags = ET.parse(dx).getroot().find("tags")
        defs = {i: e for e in tags if (i := _def_id(e)) is not None}
        ddefs = {i: e for e in dtags if (i := _def_id(e)) is not None}
        for need, where in ((target, src), (emptied, src), (dash, src)):
            if need not in defs or defs[need].get("type") != "DefineSpriteTag":
                sys.exit(f"patch_scripts: no sprite {need} in {where.name}")
        if donor not in ddefs:
            sys.exit(f"patch_scripts: no sprite {donor} in {donor_src.name}")
        # The donor's first frame and everything its parts use, with new ids.
        parts = [p for depth, p in sorted(_frame1(ddefs[donor]).items()) if depth not in skip]
        used: set[int] = set()
        todo = [int(p.get("characterId")) for p in parts]
        while todo:
            i = todo.pop()
            if i not in used:
                used.add(i)
                todo.extend(_refs(ddefs[i]))
        next_id = max(int(e.get(k)) for e in tree.iter("item") for k in ID_KEYS if e.get(k, "").isdigit()) + 1
        new = {}
        for e in dtags:
            i = _def_id(e)
            if i in used:
                new[i] = next_id
                next_id += 1

        def renumber(e: ET.Element) -> ET.Element:
            e = copy.deepcopy(e)
            for y in e.iter():
                for k in ID_KEYS:
                    if y.get(k, "").isdigit() and int(y.get(k)) in new:
                        y.set(k, str(new[int(y.get(k))]))
            return e

        figure = next_id
        at = list(tags).index(defs[target])
        made = [renumber(e) for e in dtags if _def_id(e) in used]
        still = ET.Element("item", {"type": "DefineSpriteTag", "forceWriteAsLong": "true", "frameCount": "1", "hasEndTag": "true", "spriteId": str(figure)})
        sub = ET.SubElement(still, "subTags")
        for p in parts:
            q = renumber(p)
            q.set("placeFlagMove", "false")
            sub.append(q)
        sub.append(_show())
        for k, e in enumerate(made + [still]):
            tags.insert(at + k, e)
        both = {**defs, **{int(_def_id(e)): e for e in made + [still]}}  # type: ignore[arg-type]
        fx0, fy0, fx1, fy1 = _bounds(both, figure)
        # The target: the figure turned round, as tall as the one it replaces, standing where it stood.
        tx0, ty0, tx1, ty1 = _bounds(defs, target)
        s = (ty1 - ty0) / (fy1 - fy0)
        host = defs[target].find("subTags")
        for e in list(host):
            host.remove(e)
        host.append(_place(figure, 1, (-s, 0.0, 0.0, s, (tx0 + tx1) / 2 + s * (fx0 + fx1) / 2, ty1 - s * fy1)))
        host.append(_show())
        defs[target].set("frameCount", "1")
        # The sprite left out: empty.
        host = defs[emptied].find("subTags")
        for e in [e for e in host if e.get("type") != "ShowFrameTag"]:
            host.remove(e)
        # The dash: the figure running ahead of fainter copies of itself (to the right, as the blur it replaces).
        dx0, dy0, dx1, dy1 = _bounds(defs, dash)
        s = 0.8 * (dy1 - dy0) / (fy1 - fy0)
        step = 0.2 * (dx1 - dx0)
        host = defs[dash].find("subTags")
        for e in list(host):
            host.remove(e)
        for depth, (k, alpha) in enumerate(((3, 40), (2, 80), (1, 140), (0, None)), start=1):
            host.append(_place(figure, depth, (s, 0.0, 0.0, s, dx1 - s * fx1 - k * step, dy1 - s * fy1), alpha))
        host.append(_show())
        # The name under it.
        old, new_name = names
        texts = [e for e in tags if e.get("type") == "DefineEditTextTag" and old in (e.get("initialText") or "")]
        if len(texts) != 1:
            sys.exit(f"patch_scripts: the name {old} is not in one text of {src.name}")
        t = texts[0]
        t.set("initialText", t.get("initialText").replace(old, new_name).replace('align="left"', 'align="center"'))
        t.set("align", "2")
        tree.write(x, encoding="utf-8", xml_declaration=True)
        dst.parent.mkdir(parents=True, exist_ok=True)
        ffdec(jar, "-xml2swf", str(x), str(dst))


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--ffdec", required=True)
    ap.add_argument("--game", required=True, help="game root (with www.9aola.com/)")
    ap.add_argument("--out-root", required=True, help="site root the patched copies go to (with www.9aola.com/)")
    ap.add_argument("names", nargs="*", help="which (default: all)")
    a = ap.parse_args()
    for name in a.names or list(PATCHES) + list(FIGURES):
        if name in FIGURES:
            rel, donor_rel, donor, skip, target, emptied, dash, names = FIGURES[name]
            graft(a.ffdec, Path(a.game, "www.9aola.com", rel), Path(a.game, "www.9aola.com", donor_rel), Path(a.out_root, "www.9aola.com", rel),
                  donor, skip, target, emptied, dash, names)
            print(f"patched {rel}")
            continue
        rel, classes, kids, plain = PATCHES[name]
        src = Path(a.game, "www.9aola.com", rel)
        dst = Path(a.out_root, "www.9aola.com", rel)
        if classes:
            patch(a.ffdec, src, dst, classes)
            src = dst
        if kids or plain:
            edit_art(a.ffdec, src, dst, kids, plain)
        print(f"patched {rel}")


if __name__ == "__main__":
    main()
