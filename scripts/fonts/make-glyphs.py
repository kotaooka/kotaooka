import json
import sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

CHARS = "".join(chr(c) for c in range(0x20, 0x7F)) + "·—–…’“”→"
STYLES = {
    "display": ("unbounded-latin.woff2", 800),
    "head": ("unbounded-latin.woff2", 500),
    "bold": ("manrope-latin.woff2", 700),
    "text": ("manrope-latin.woff2", 500),
}


def extract(path, weight):
    font = instantiateVariableFont(TTFont(path), {"wght": weight})
    upm = font["head"].unitsPerEm
    cmap = font.getBestCmap()
    gs = font.getGlyphSet()
    out = {}
    for ch in CHARS:
        name = cmap.get(ord(ch))
        if not name:
            continue
        pen = SVGPathPen(gs, ntos=lambda v: ("%.1f" % (v * 1000 / upm)).rstrip("0").rstrip("."))
        gs[name].draw(TransformPen(pen, (1, 0, 0, -1, 0, 0)))
        out[ch] = [round(gs[name].width * 1000 / upm), pen.getCommands()]
    os2 = font["OS/2"]
    return {"asc": round(os2.sTypoAscender * 1000 / upm), "cap": round(getattr(os2, "sCapHeight", 700) * 1000 / upm), "glyphs": out}


src = sys.argv[1]
data = {k: extract(f"{src}/{f}", w) for k, (f, w) in STYLES.items()}
json.dump(data, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print({k: len(v["glyphs"]) for k, v in data.items()})
