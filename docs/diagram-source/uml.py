"""Tiny SVG toolkit that draws UML in StarUML's default look:
white fills, 1px black lines, Arial/Liberation Sans 13px, straight
(rectilinear) connectors, open 'vee' arrowheads for flows and messages."""
import math, subprocess
from xml.sax.saxutils import escape
from PIL import ImageFont

FONT = "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf"
FONTB = "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"
_f = {}
def tw(s, size=13, bold=False):
    key = (size, bold)
    if key not in _f:
        _f[key] = ImageFont.truetype(FONTB if bold else FONT, size)
    return _f[key].getlength(s)

class SVG:
    def __init__(self, w, h):
        self.w, self.h, self.e = w, h, []

    # ---------- primitives
    def rect(self, x, y, w, h, rx=0, fill="#ffffff", sw=1, dash=False, stroke="#000"):
        d = ' stroke-dasharray="6,4"' if dash else ""
        self.e.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" ry="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{d}/>')

    def ellipse(self, cx, cy, rx, ry, fill="#ffffff"):
        self.e.append(f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{fill}" stroke="#000" stroke-width="1"/>')

    def circle(self, cx, cy, r, fill="#ffffff", sw=1):
        self.e.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{fill}" stroke="#000" stroke-width="{sw}"/>')

    def poly(self, pts, fill="#ffffff", close=True, sw=1):
        p = " ".join(f"{x:.1f},{y:.1f}" for x, y in pts)
        tag = "polygon" if close else "polyline"
        self.e.append(f'<{tag} points="{p}" fill="{fill if close else "none"}" stroke="#000" stroke-width="{sw}"/>')

    def text(self, x, y, s, anchor="middle", bold=False, italic=False, size=13, underline=False, bg=False):
        if bg:
            w = tw(s, size, bold)
            x0 = x - (w / 2 if anchor == "middle" else (w if anchor == "end" else 0))
            self.e.append(f'<rect x="{x0-2:.1f}" y="{y-size+1:.1f}" width="{w+4:.1f}" height="{size+4}" fill="#ffffff"/>')
        st = (' font-weight="bold"' if bold else "") + (' font-style="italic"' if italic else "") + (' text-decoration="underline"' if underline else "")
        self.e.append(f'<text x="{x:.1f}" y="{y:.1f}" font-family="Liberation Sans, Arial, sans-serif" font-size="{size}" text-anchor="{anchor}"{st} fill="#000">{escape(s)}</text>')

    def lines_text(self, x, y, lines, lh=16, **kw):
        for i, s in enumerate(lines):
            self.text(x, y + i * lh, s, **kw)

    # ---------- connectors
    def path(self, pts, dash=False, head="vee", tail=None, sw=1):
        d = ' stroke-dasharray="6,4"' if dash else ""
        p = " ".join(f"{x:.1f},{y:.1f}" for x, y in pts)
        self.e.append(f'<polyline points="{p}" fill="none" stroke="#000" stroke-width="{sw}"{d}/>')
        if head:
            self._end(pts[-2], pts[-1], head)
        if tail:
            self._end(pts[1], pts[0], tail)

    def _end(self, a, b, kind):
        ang = math.atan2(b[1] - a[1], b[0] - a[0])
        def pt(dist, off):
            return (b[0] - dist * math.cos(ang) + off * math.cos(ang + math.pi / 2),
                    b[1] - dist * math.sin(ang) + off * math.sin(ang + math.pi / 2))
        if kind == "vee":
            self.poly([pt(11, 5.5), b, pt(11, -5.5)], close=False)
        elif kind == "filled":
            self.poly([pt(11, 5), b, pt(11, -5)], fill="#000")
        elif kind == "tri":
            self.poly([pt(14, 8), b, pt(14, -8)])
        elif kind in ("diamond", "odiamond"):
            self.poly([b, pt(9, 5), pt(18, 0), pt(9, -5)], fill="#000" if kind == "diamond" else "#fff")

    # ---------- UML shapes
    def actor(self, cx, top, name, lines=None):
        h = top
        self.circle(cx, h + 9, 9)
        self.e.append(f'<line x1="{cx}" y1="{h+18}" x2="{cx}" y2="{h+42}" stroke="#000"/>')
        self.e.append(f'<line x1="{cx-15}" y1="{h+26}" x2="{cx+15}" y2="{h+26}" stroke="#000"/>')
        self.e.append(f'<line x1="{cx}" y1="{h+42}" x2="{cx-13}" y2="{h+60}" stroke="#000"/>')
        self.e.append(f'<line x1="{cx}" y1="{h+42}" x2="{cx+13}" y2="{h+60}" stroke="#000"/>')
        for i, s in enumerate(lines or [name]):
            self.text(cx, h + 78 + i * 15, s)

    def save(self, base, scale=2):
        svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{self.w}" height="{self.h}" viewBox="0 0 {self.w} {self.h}">'
               f'<rect width="100%" height="100%" fill="#ffffff"/>' + "".join(self.e) + "</svg>")
        open(base + ".svg", "w").write(svg)
        subprocess.run(["rsvg-convert", "-z", str(scale), "-b", "white", base + ".svg", "-o", base + ".png"], check=True)
