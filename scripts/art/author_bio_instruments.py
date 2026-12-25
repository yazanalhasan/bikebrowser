# -*- coding: utf-8 -*-
"""Authored (deterministic, no model, no GPU) art for the Act 2 Biology Workbench, Stage 2:
the instruments of the four Stage 2 quests (extract_dna, understand_expression,
engineer_bacteria, bio_battery_integration).

    python scripts/art/author_bio_instruments.py [--out public/game/bioworkbench]

Same method as scripts/art/author_battery_quest.py: Pillow, 1-px warm-brown outline (#2a1a14),
key light from the top left (light rim on top / left, shade on bottom / right). Instruments only:
no text, letters, compound names, doses or recipes inside any sprite. Re-running writes
byte-identical PNGs. Provenance is written by scripts/art/register_bio_instruments.py.
"""
import argparse
import math
import os

from PIL import Image

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OUT_DEFAULT = os.path.join(REPO, 'public', 'game', 'bioworkbench')

OL = (42, 26, 20, 255)


def C(r, g, b, a=255):
    return (r, g, b, a)


# ramps: (hi, light, base, shade, dark)
STEEL = (C(228, 232, 238), C(186, 192, 202), C(146, 152, 162), C(106, 112, 124), C(72, 76, 88))
BRASS = (C(250, 222, 148), C(228, 182, 92), C(200, 146, 62), C(152, 100, 44), C(104, 64, 30))
WOOD = (C(206, 152, 92), C(176, 120, 68), C(146, 96, 52), C(110, 70, 38), C(80, 48, 28))
RED = (C(250, 150, 124), C(228, 92, 72), C(200, 60, 52), C(150, 40, 40), C(104, 28, 32))
BLUE = (C(164, 218, 250), C(104, 176, 228), C(60, 132, 200), C(40, 96, 160), C(26, 66, 116))
GREEN = (C(190, 244, 150), C(130, 206, 96), C(84, 164, 70), C(54, 120, 54), C(34, 84, 42))
PINK = (C(255, 206, 178), C(244, 150, 122), C(222, 100, 84), C(172, 66, 58), C(120, 44, 40))
PURPLE = (C(170, 232, 218), C(112, 196, 182), C(70, 160, 150), C(46, 120, 118), C(32, 84, 88))
CREAM = (C(255, 250, 230), C(244, 232, 196), C(226, 208, 164), C(188, 168, 128), C(142, 122, 92))
AGAR = (C(255, 236, 170), C(244, 214, 120), C(228, 186, 84), C(190, 146, 58), C(146, 104, 42))
GLASS = (C(236, 248, 252, 150), C(206, 230, 242, 120), C(184, 214, 232, 96), C(150, 186, 210, 96), C(118, 156, 184, 110))
LIQ_GREEN = (C(214, 250, 160), C(160, 224, 104), C(112, 190, 72), C(78, 150, 58), C(52, 112, 46))
LIQ_AMBER = (C(255, 230, 150), C(246, 196, 96), C(226, 156, 56), C(184, 114, 40), C(140, 82, 32))
DARK = (C(98, 98, 106), C(68, 68, 76), C(50, 50, 58), C(36, 34, 40), C(26, 24, 28))
WHITE = C(255, 255, 255)


def canvas(w, h):
    return Image.new('RGBA', (w, h), (0, 0, 0, 0))


def px(im, x, y, c):
    x, y = int(x), int(y)
    if 0 <= x < im.width and 0 <= y < im.height:
        if c[3] == 255:
            im.putpixel((x, y), c)
        else:
            d = im.getpixel((x, y))
            a = c[3] / 255.0
            if d[3] == 0:
                im.putpixel((x, y), c)
            else:
                im.putpixel((x, y), (int(d[0] * (1 - a) + c[0] * a), int(d[1] * (1 - a) + c[1] * a), int(d[2] * (1 - a) + c[2] * a), 255))


def rect(im, x0, y0, x1, y1, c):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            px(im, x, y, c)


def shade_pick(ramp, t):
    """t in -1 (lit, top-left) .. 1 (shade, bottom-right)."""
    if t < -0.55:
        return ramp[0]
    if t < -0.12:
        return ramp[1]
    if t < 0.3:
        return ramp[2]
    if t < 0.65:
        return ramp[3]
    return ramp[4]


def ball(im, cx, cy, rx, ry, ramp, spec=True):
    for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
        for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
            dx, dy = (x - cx) / float(rx), (y - cy) / float(ry)
            if dx * dx + dy * dy <= 1.0:
                t = (dx + dy) * 0.62 + 0.1
                px(im, x, y, shade_pick(ramp, t))
    if spec:
        px(im, cx - rx * 0.4, cy - ry * 0.45, WHITE)
        px(im, cx - rx * 0.4 + 1, cy - ry * 0.45, WHITE)


def vcyl(im, x0, x1, y0, y1, ramp):
    """Vertical cylinder look: light on the left."""
    n = x1 - x0 + 1
    for i in range(n):
        t = -1 + 2.0 * i / max(1, n - 1)
        rect(im, x0 + i, y0, x0 + i, y1, shade_pick(ramp, t * 0.95))


def hcyl(im, x0, x1, y0, y1, ramp):
    n = y1 - y0 + 1
    for i in range(n):
        t = -1 + 2.0 * i / max(1, n - 1)
        rect(im, x0, y0 + i, x1, y0 + i, shade_pick(ramp, t * 0.95))


def box(im, x0, y0, x1, y1, ramp, rim=True):
    """Bevelled flat box: lit top/left rim, shaded bottom/right, base fill."""
    rect(im, x0, y0, x1, y1, ramp[2])
    if rim:
        rect(im, x0, y0, x1, y0, ramp[0])
        rect(im, x0, y0, x0, y1, ramp[1])
        rect(im, x0, y1, x1, y1, ramp[4])
        rect(im, x1, y0 + 1, x1, y1, ramp[3])
        # soft lower band
        rect(im, x0 + 1, y1 - 2, x1 - 1, y1 - 1, ramp[3])


def line(im, x0, y0, x1, y1, c, w=1):
    n = int(max(abs(x1 - x0), abs(y1 - y0))) * 2 + 1
    for i in range(n + 1):
        t = i / float(n)
        x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
        for a in range(w):
            for b in range(w):
                px(im, round(x) + a - (w - 1) // 2, round(y) + b - (w - 1) // 2, c)


def outline(im):
    src = im.copy()
    for y in range(src.height):
        for x in range(src.width):
            if src.getpixel((x, y))[3] == 0:
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < src.width and 0 <= ny < src.height and src.getpixel((nx, ny))[3] > 0:
                        im.putpixel((x, y), OL)
                        break
    return im


def inner_outline(im, mask_fn):
    pass


def trim(im):
    return im.crop(im.getbbox())


def finish(im):
    """Full-alpha everything (glass is blended into opaque pixels), outline, trim."""
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = im.getpixel((x, y))
            im.putpixel((x, y), (r, g, b, 255) if a >= 110 else (0, 0, 0, 0))
    return trim(outline(im))


def drop_shadow(im, cx, y, rx, ry=2, a=70):
    for yy in range(y - ry, y + ry + 1):
        for xx in range(cx - rx, cx + rx + 1):
            dx, dy = (xx - cx) / float(rx), (yy - y) / float(ry)
            if dx * dx + dy * dy <= 1 and im.getpixel((xx, yy))[3] == 0:
                im.putpixel((xx, yy), (60, 36, 20, a))


# glass is painted as opaque tinted pixels over a pale cool base so the sprite stays hard-edged
def glass_tube(im, x0, x1, y0, y1, round_bottom=True, liquid=None, fill_from=None):
    """A test tube body from y0 (open top) to y1 (round bottom)."""
    w = x1 - x0 + 1
    cx = (x0 + x1) / 2.0
    r = w / 2.0
    for y in range(y0, y1 + 1):
        if round_bottom and y > y1 - r:
            dy = y - (y1 - r)
            half = math.sqrt(max(0, r * r - dy * dy))
        else:
            half = r
        for x in range(x0, x1 + 1):
            if abs(x + 0.5 - (cx + 0.5)) <= half:
                i = (x - x0) / max(1.0, w - 1)
                col = GLASS_OPAQUE[0] if i < 0.2 else GLASS_OPAQUE[1] if i < 0.55 else GLASS_OPAQUE[2] if i < 0.85 else GLASS_OPAQUE[3]
                if liquid and fill_from is not None and y >= fill_from:
                    col = liquid[0] if i < 0.2 else liquid[1] if i < 0.5 else liquid[2] if i < 0.8 else liquid[3]
                px(im, x, y, col)
    # rim lip
    rect(im, x0 - 1, y0, x1 + 1, y0 + 1, (232, 242, 248, 255))
    rect(im, x0 - 1, y0 + 1, x1 + 1, y0 + 1, (150, 178, 198, 255))
    # glint
    for y in range(y0 + 3, min(y1 - 3, y0 + 3 + (y1 - y0) // 2)):
        px(im, x0 + 1, y, WHITE)


GLASS_OPAQUE = (C(244, 252, 255), C(214, 232, 244), C(190, 214, 230), C(156, 188, 210))


# ── DNA extraction (quest extract_dna) ───────────────────────────────────────

def tube_rack():
    im = canvas(92, 70)
    # three tubes standing in a wooden rack
    tubes = [(14, LIQ_GREEN, 32), (40, None, 0), (66, LIQ_AMBER, 38)]
    for x, liq, fill in tubes:
        lq = (liq[0], liq[1], liq[2], liq[3]) if liq else None
        glass_tube(im, x, x + 11, 6, 52, True, lq, fill)
        if liq is None:
            # cloudy pale sample with a thin white strand floating (the extracted DNA)
            for y in range(34, 51):
                for xx in range(x + 1, x + 11):
                    t = (xx - x) / 11.0
                    px(im, xx, y, C(246, 244, 232) if t < 0.3 else C(226, 224, 206) if t < 0.7 else C(196, 194, 178))
            for i, (dx, dy) in enumerate([(3, 35), (4, 37), (5, 39), (5, 41), (6, 43), (6, 45), (7, 46)]):
                px(im, x + dx, dy, WHITE)
                px(im, x + dx + 1, dy, C(255, 255, 255))
        # screw cap
        box(im, x - 1, 2, x + 12, 7, BLUE if x < 40 else RED if x > 40 else GREEN)
    # rack: top bar with holes, two side legs, bottom bar
    box(im, 4, 30, 87, 38, WOOD)
    for x, _, _ in tubes:
        pass
    rect(im, 4, 30, 87, 30, WOOD[0])
    # tubes pass in front of the bar: redraw their fronts over it
    for x, liq, fill in tubes:
        for y in range(30, 39):
            for xx in range(x, x + 12):
                i = (xx - x) / 11.0
                if liq is not None and y >= fill:
                    c = liq[0] if i < 0.2 else liq[1] if i < 0.5 else liq[2] if i < 0.8 else liq[3]
                elif liq is None and y >= 34:
                    c = C(246, 244, 232) if i < 0.3 else C(226, 224, 206) if i < 0.7 else C(196, 194, 178)
                else:
                    c = GLASS_OPAQUE[0] if i < 0.2 else GLASS_OPAQUE[1] if i < 0.55 else GLASS_OPAQUE[2] if i < 0.85 else GLASS_OPAQUE[3]
                px(im, xx, y, c)
        for y in range(30, 39):
            px(im, x - 1, y, OL)
            px(im, x + 12, y, OL)
    box(im, 6, 38, 11, 66, WOOD)
    box(im, 80, 38, 85, 66, WOOD)
    box(im, 6, 58, 85, 63, WOOD)
    return finish(im)


def spin_column():
    """Filter column sitting in a collection tube: funnel top, white filter disc, drip."""
    im = canvas(40, 64)
    glass_tube(im, 8, 31, 24, 60, True, LIQ_AMBER, 52)
    # inner column (cream plastic) hanging in the collection tube
    vcyl(im, 11, 28, 12, 44, CREAM)
    # funnel flare at the top
    for y in range(4, 14):
        grow = (13 - y) * 0.6
        for x in range(int(10 - grow), int(30 + grow)):
            t = (x - 10 + grow) / (20 + 2 * grow)
            px(im, x, y, shade_pick(CREAM, -1 + 2 * t))
    rect(im, 4, 4, 35, 5, CREAM[0])
    rect(im, 4, 6, 35, 6, CREAM[3])
    # open mouth (dark inside)
    rect(im, 9, 7, 30, 9, CREAM[4])
    rect(im, 11, 7, 28, 8, C(118, 96, 70))
    # filter disc (white mesh) near the bottom of the column
    rect(im, 12, 38, 27, 41, WHITE)
    for x in range(12, 28, 2):
        px(im, x, 39, C(196, 196, 204))
        px(im, x + 1, 40, C(196, 196, 204))
    # drip
    px(im, 20, 44, LIQ_AMBER[1])
    px(im, 20, 45, LIQ_AMBER[1])
    ball(im, 20, 48, 2, 2, LIQ_AMBER, spec=False)
    return finish(im)


def dna_helix(w=34, h=64, strand_a=PINK, strand_b=BLUE, rungs=True):
    im = canvas(w, h)
    cx = (w - 1) / 2.0
    amp = w / 2.0 - 5
    pts = []
    for y in range(3, h - 3):
        ph = (y - 3) / 11.0 * math.pi
        pts.append((y, cx + amp * math.sin(ph), cx - amp * math.sin(ph), math.cos(ph)))
    if rungs:
        for y, xa, xb, c in pts:
            if int((y - 3)) % 5 == 0 and abs(c) < 0.97:
                x0, x1 = int(min(xa, xb)), int(max(xa, xb))
                for x in range(x0, x1 + 1):
                    px(im, x, y, CREAM[2] if (y // 5) % 2 else CREAM[1])
                    px(im, x, y + 1, CREAM[3])
    # back strand first (the one with cos < 0 is behind)
    for front in (False, True):
        for y, xa, xb, c in pts:
            for xs, ramp, vis in ((xa, strand_a, c >= 0), (xb, strand_b, c < 0)):
                if vis == front:
                    ball(im, xs, y, 3, 2.4 if front else 2.2, ramp if front else ramp, spec=False)
                    if front:
                        px(im, xs - 1, y - 1, ramp[0])
    return finish(im)


def rna_strand():
    """Single wavy strand with short nucleotide stubs, green."""
    im = canvas(60, 30)
    pts = []
    for x in range(4, 56):
        y = 14 + 6 * math.sin((x - 4) / 7.0 * math.pi * 0.9)
        pts.append((x, y))
    # stubs (bases) below the strand, alternating colours
    cols = [RED, BLUE, GREEN, PURPLE]
    for i, (x, y) in enumerate(pts):
        if i % 6 == 3:
            c = cols[(i // 5) % 4]
            for k in range(1, 6):
                px(im, x, y + 2 + k, c[2])
                px(im, x + 1, y + 2 + k, c[3])
            px(im, x, y + 8, c[0])
            px(im, x + 1, y + 8, c[1])
    for x, y in pts:
        ball(im, x, y, 2.6, 2.6, GREEN, spec=False)
        px(im, x - 1, y - 1, GREEN[0])
    return finish(im)


def protein():
    """Folded chain: a continuous looping string of beads that crosses itself (reads as a folded protein)."""
    im = canvas(62, 48)
    path = []
    n = 76
    for i in range(n):
        t = i / float(n) * 2 * math.pi
        x = 31 + 24 * math.sin(2 * t + 0.4)
        y = 24 + 16 * math.sin(3 * t + 0.9)
        path.append((x, y, math.cos(t * 1.5 + 0.3)))
    cols = [AGAR, LIQ_AMBER, RED, PINK]
    order = sorted(range(len(path)), key=lambda i: path[i][2])
    for i in order:
        x, y, d = path[i]
        ramp = cols[(i // 10) % 4]
        ball(im, x, y, 3.2, 3.2, ramp, spec=False)
        px(im, x - 1, y - 1, ramp[0])
    return finish(im)


def reader_machine():
    """Expression instrument: a ribosome-like reader (large + small subunit) with a strand threaded
    through the slot between them and a protein bead chain leaving down a chute onto a tray."""
    im = canvas(120, 80)
    box(im, 6, 70, 113, 78, STEEL)
    ball(im, 58, 50, 34, 19, BLUE, spec=False)
    ball(im, 58, 26, 23, 14, PURPLE, spec=False)
    for x in range(30, 88):
        px(im, x, 38, DARK[2])
        px(im, x, 39, DARK[3])
    for x in range(40, 56):
        px(im, x, 17, PURPLE[0])
        px(im, x + 1, 18, PURPLE[1])
    for x in range(30, 52):
        px(im, x, 44, BLUE[0])
    for x in range(2, 40):
        y = 38 + int(round(2.2 * math.sin(x / 3.0)))
        ball(im, x, y, 1.8, 1.8, GREEN, spec=False)
    for x in range(40, 62):
        px(im, x, 38, GREEN[1])
    for i, (bx, by) in enumerate(((88, 54), (95, 59), (101, 63), (106, 66), (111, 67))):
        ball(im, bx, by, 3, 3, [AGAR, LIQ_AMBER, RED, PINK, AGAR][i], spec=False)
    ball(im, 58, 14, 3, 3, GREEN)
    rect(im, 45, 52, 71, 61, DARK[2])
    rect(im, 46, 53, 70, 53, DARK[0])
    for i, c in enumerate((PINK, GREEN, AGAR)):
        ball(im, 51 + i * 8, 57, 2.4, 2.4, c, spec=False)
    box(im, 28, 66, 38, 70, DARK)
    box(im, 78, 66, 88, 70, DARK)
    return finish(im)


# ── engineered microbe (quest engineer_bacteria) ─────────────────────────────

def petri(engineered=False):
    im = canvas(60, 48)
    # lid rim (ellipse, glass) over an agar disc in 3/4 view
    cx, cy = 30, 28
    # dish wall (side band)
    for y in range(cy, cy + 10):
        for x in range(cx - 27, cx + 28):
            dx, dy = (x - cx) / 27.0, (y - 6 - cy) / 15.0
            if dx * dx + dy * dy <= 0.93 and (y - cy) <= 9:
                i = (x - (cx - 27)) / 54.0
                px(im, x, y, GLASS_OPAQUE[0] if i < 0.18 else GLASS_OPAQUE[1] if i < 0.5 else GLASS_OPAQUE[2] if i < 0.85 else GLASS_OPAQUE[3])
    # redo top face as pale glass, agar inside
    for y in range(cy - 16, cy + 16):
        for x in range(cx - 28, cx + 29):
            dx, dy = (x - cx) / 27.0, (y - cy) / 15.0
            if dx * dx + dy * dy <= 0.93:
                px(im, x, y, GLASS_OPAQUE[0] if (dx + dy) < -0.5 else GLASS_OPAQUE[1])
    for y in range(cy - 14, cy + 14):
        for x in range(cx - 26, cx + 27):
            dx, dy = (x - cx) / 24.5, (y - cy) / 13.0
            if dx * dx + dy * dy <= 0.93:
                px(im, x, y, shade_pick(AGAR, (dx + dy) * 0.5 + 0.05))
    # colonies: small dots
    cols = [CREAM, CREAM, CREAM]
    if engineered:
        cols = [LIQ_GREEN, LIQ_GREEN, LIQ_GREEN]
    spots = [(-12, -3, 3), (-5, 5, 2.4), (6, -6, 3.2), (12, 3, 2.4), (0, -1, 2), (-14, 5, 1.8), (16, -3, 1.8), (-2, 8, 1.8), (8, 7, 2)]
    for sx, sy, r in spots:
        ball(im, cx + sx, cy + sy * 0.8, r, r * 0.8, LIQ_GREEN if engineered else CREAM, spec=False)
        px(im, cx + sx - 1, cy + sy * 0.8 - 1, WHITE)
    # rim glint
    for x in range(cx - 20, cx - 8):
        px(im, x, cy - 12, WHITE)
    return finish(im)


def plasmid():
    """Plasmid ring: a coloured circle of bead segments with a bright inserted segment and two notch marks."""
    im = canvas(44, 44)
    cx, cy, R = 21.5, 21.5, 15
    segs = 40
    cols = [BLUE, BLUE, BLUE, BLUE, BLUE, BLUE, BLUE, BLUE]
    for i in range(segs):
        a = 2 * math.pi * i / segs - math.pi / 2
        x, y = cx + R * math.cos(a), cy + R * math.sin(a)
        ramp = BLUE
        if 0.30 < i / float(segs) < 0.52:
            ramp = GREEN          # the inserted gene
        if i % 20 == 0:
            ramp = RED            # marker
        ball(im, x, y, 3.6, 3.6, ramp, spec=False)
        px(im, x - 1, y - 1, ramp[0])
    # inner highlight ring so it reads as a loop, not a blob
    return finish(im)


def flask():
    """Erlenmeyer culture flask, cloudy green culture, cotton plug."""
    im = canvas(52, 64)
    cx = 26
    for y in range(18, 60):
        t = (y - 18) / 41.0
        half = 6 + t * 19
        for x in range(int(cx - half), int(cx + half) + 1):
            i = (x - (cx - half)) / (2 * half)
            if y > 60 - 2:
                pass
            glass = GLASS_OPAQUE[0] if i < 0.16 else GLASS_OPAQUE[1] if i < 0.5 else GLASS_OPAQUE[2] if i < 0.84 else GLASS_OPAQUE[3]
            c = glass
            if y >= 36:
                c = LIQ_GREEN[0] if i < 0.14 else LIQ_GREEN[1] if i < 0.45 else LIQ_GREEN[2] if i < 0.8 else LIQ_GREEN[3]
            px(im, x, y, c)
    # neck + lip
    for y in range(8, 18):
        for x in range(cx - 6, cx + 7):
            i = (x - (cx - 6)) / 12.0
            px(im, x, y, GLASS_OPAQUE[0] if i < 0.2 else GLASS_OPAQUE[1] if i < 0.55 else GLASS_OPAQUE[2] if i < 0.85 else GLASS_OPAQUE[3])
    rect(im, cx - 8, 7, cx + 8, 9, C(240, 248, 252))
    rect(im, cx - 8, 9, cx + 8, 9, GLASS_OPAQUE[3])
    # surface line + bubbles
    rect(im, cx - 14, 36, cx + 14, 36, LIQ_GREEN[0])
    for bx, by in ((18, 46), (30, 50), (24, 42), (34, 54), (14, 53)):
        px(im, bx, by, LIQ_GREEN[0])
        px(im, bx + 1, by, LIQ_GREEN[1])
    # cotton plug
    for y in range(0, 8):
        for x in range(cx - 7 + (1 if y < 2 else 0), cx + 8 - (1 if y < 2 else 0)):
            t = (x - (cx - 7)) / 14.0 + (y / 14.0)
            px(im, x, y, CREAM[0] if t < 0.3 else CREAM[1] if t < 0.7 else CREAM[2])
    # glint
    for y in range(22, 44):
        px(im, cx - 6 - (y - 22) // 3, y, WHITE)
    return finish(im)


def incubator():
    """Small warm incubator box with a glass door showing two shelves of dishes, a dial and a lamp."""
    im = canvas(100, 84)
    box(im, 4, 6, 95, 78, STEEL)
    # feet
    box(im, 10, 78, 20, 82, DARK)
    box(im, 79, 78, 89, 82, DARK)
    # door frame + glass window
    box(im, 10, 12, 70, 72, STEEL, rim=False)
    rect(im, 10, 12, 70, 12, STEEL[0])
    rect(im, 10, 12, 10, 72, STEEL[1])
    rect(im, 12, 14, 68, 70, DARK[3])
    for y in range(15, 70):
        for x in range(13, 68):
            warm = (y - 15) / 55.0
            px(im, x, y, C(int(250 - 30 * warm), int(214 - 40 * warm), int(150 - 40 * warm)))
    # shelves with dishes
    for sy in (36, 58):
        rect(im, 13, sy, 67, sy + 1, STEEL[2])
        rect(im, 13, sy + 2, 67, sy + 2, STEEL[4])
        for k, dx in enumerate((18, 34, 50)):
            rect(im, dx, sy - 5, dx + 11, sy - 1, C(244, 252, 255))
            rect(im, dx + 1, sy - 4, dx + 10, sy - 2, AGAR[1])
            px(im, dx + 3, sy - 3, CREAM[0])
            px(im, dx + 7, sy - 3, LIQ_GREEN[1] if (k + sy) % 2 else CREAM[0])
    # glass glint
    for i in range(14):
        px(im, 16 + i, 28 - i, C(255, 255, 255)) if 28 - i >= 15 else None
        px(im, 17 + i, 28 - i, C(255, 246, 210)) if 28 - i >= 15 else None
    # control panel on the right: dial (no digits), lamp, vent
    box(im, 74, 14, 91, 70, STEEL[1:] + (STEEL[4],) if False else STEEL)
    ball(im, 82.5, 30, 6, 6, BRASS)
    line(im, 82, 30, 85, 26, OL)
    ball(im, 82.5, 46, 3, 3, RED)
    for y in (56, 59, 62, 65):
        rect(im, 77, y, 88, y, DARK[1])
    # door handle
    box(im, 64, 36, 67, 50, BRASS)
    return finish(im)


# ── bio-cell (quest bio_battery_integration) ─────────────────────────────────

def bio_cell():
    """A glass jar of nutrient liquid with two electrodes, a microbe film on one, wires out, + / - marks."""
    im = canvas(96, 84)
    x0, x1, y0, y1 = 14, 74, 22, 78
    # jar body (rounded bottom corners)
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            ex = min(x - x0, x1 - x)
            ey = y1 - y
            if ey < 5 and ex < 5 - ey - 0:
                continue
            i = (x - x0) / float(x1 - x0)
            glass = GLASS_OPAQUE[0] if i < 0.1 else GLASS_OPAQUE[1] if i < 0.5 else GLASS_OPAQUE[2] if i < 0.9 else GLASS_OPAQUE[3]
            c = glass
            if y >= 36:
                c = LIQ_AMBER[0] if i < 0.08 else LIQ_AMBER[1] if i < 0.4 else LIQ_AMBER[2] if i < 0.85 else LIQ_AMBER[3]
                if y == 36:
                    c = LIQ_AMBER[0]
            px(im, x, y, c)
    # sediment / microbe film dots in the liquid
    for sx, sy in ((26, 70), (34, 74), (44, 72), (52, 68), (62, 74), (40, 62), (58, 58), (30, 56)):
        px(im, sx, sy, LIQ_AMBER[4])
        px(im, sx + 1, sy, LIQ_AMBER[3])
    # lid (dark steel) with two terminals
    box(im, 10, 14, 78, 23, STEEL)
    rect(im, 10, 22, 78, 23, STEEL[4])
    # electrodes hanging into the liquid
    # negative (left): carbon plate with green microbe film
    box(im, 27, 22, 36, 66, DARK)
    rect(im, 28, 23, 28, 66, DARK[0])
    for y in range(40, 66):
        for x in range(28, 36):
            if (x + y) % 5 != 0 or y > 44:
                px(im, x, y, LIQ_GREEN[1] if (x + y // 2) % 3 else LIQ_GREEN[2])
    px(im, 29, 41, LIQ_GREEN[0])
    px(im, 31, 45, LIQ_GREEN[0])
    px(im, 30, 52, LIQ_GREEN[0])
    # positive (right): copper-brass plate
    box(im, 52, 22, 61, 66, BRASS)
    # terminals + wires
    ball(im, 31, 11, 4, 4, BLUE, spec=False)
    ball(im, 56, 11, 4, 4, RED, spec=False)
    rect(im, 30, 12, 32, 14, STEEL[2])
    rect(im, 55, 12, 57, 14, STEEL[2])
    rect(im, 29, 9, 33, 9, BLUE[0])
    rect(im, 54, 9, 58, 9, RED[0])
    # leads out the sides
    line(im, 27, 10, 4, 10, BLUE[2], 2)
    line(im, 4, 10, 4, 14, BLUE[2], 2)
    line(im, 60, 10, 90, 10, RED[2], 2)
    line(im, 90, 10, 90, 14, RED[2], 2)
    # plus / minus marks on the lid
    rect(im, 18, 18, 22, 18, WHITE)
    rect(im, 68, 18, 72, 18, WHITE)
    rect(im, 70, 16, 70, 20, WHITE)
    # liquid shine
    for y in range(40, 62):
        px(im, 17, y, LIQ_AMBER[0])
    return finish(im)


def bio_meter():
    """Small round current meter on a stand: needle and tick marks only, no digits."""
    im = canvas(56, 56)
    cx, cy = 28, 26
    ball(im, cx, cy, 24, 24, STEEL, spec=False)
    ball(im, cx, cy, 19, 19, CREAM, spec=False)
    for y in range(cy - 19, cy + 20):
        for x in range(cx - 19, cx + 20):
            if (x - cx) ** 2 + (y - cy) ** 2 <= 19 * 19:
                t = ((x - cx) + (y - cy)) / 38.0
                px(im, x, y, CREAM[0] if t < -0.25 else CREAM[1] if t < 0.25 else CREAM[2])
    # ticks along the upper arc
    for k in range(9):
        a = math.radians(200 + k * 17.5)
        x0, y0 = cx + 17 * math.cos(a), cy + 17 * math.sin(a) + 6
        x1, y1 = cx + 13 * math.cos(a), cy + 13 * math.sin(a) + 6
        line(im, x0, y0, x1, y1, DARK[2], 1)
    # green and red zone arcs
    for k in range(40):
        a = math.radians(200 + k * 140.0 / 39)
        c = GREEN[2] if k < 26 else RED[2]
        px(im, cx + 10 * math.cos(a), cy + 10 * math.sin(a) + 6, c)
        px(im, cx + 10 * math.cos(a), cy + 10 * math.sin(a) + 7, c)
    # needle
    line(im, cx, cy + 8, cx + 10, cy - 8, RED[3], 1)
    line(im, cx - 1, cy + 8, cx + 9, cy - 8, RED[1], 1)
    ball(im, cx, cy + 8, 3, 3, DARK, spec=False)
    # glass glint
    for i in range(7):
        px(im, cx - 14 + i, cy - 9 - i // 2 + 0, WHITE)
    # base stand
    box(im, 18, 50, 38, 55, DARK)
    rect(im, 24, 46, 32, 50, STEEL[3])
    return finish(im)


def bench():
    """Workbench: a deep wooden bench with an instrument rail, five round slot pads on top."""
    im = canvas(200, 78)
    # top
    box(im, 4, 16, 195, 40, WOOD)
    rect(im, 4, 16, 195, 17, WOOD[0])
    for x in range(20, 195, 28):
        rect(im, x, 18, x, 38, WOOD[3])
    # front apron with a drawer and two legs
    box(im, 8, 40, 191, 54, WOOD[1:] + (WOOD[4],) if False else WOOD)
    rect(im, 70, 43, 130, 51, WOOD[3])
    rect(im, 70, 43, 130, 43, WOOD[4])
    rect(im, 94, 46, 106, 47, BRASS[1])
    box(im, 10, 54, 22, 76, WOOD)
    box(im, 177, 54, 189, 76, WOOD)
    # five slot pads on the top (round steel discs seen in perspective)
    for k in range(5):
        px_ = 26 + k * 37
        for y in range(22, 34):
            for x in range(px_ - 15, px_ + 16):
                dx, dy = (x - px_) / 15.0, (y - 28) / 6.0
                if dx * dx + dy * dy <= 0.93:
                    px(im, x, y, shade_pick(STEEL, (dx + dy) * 0.5) if dx * dx + dy * dy <= 0.72 else (STEEL[4] if dx + dy > 0 else STEEL[0]))
        for x in range(px_ - 13, px_ + 14):
            px(im, x, 28 + (1 if abs(x - px_) > 9 else 0), STEEL[4]) if False else None
    # instrument rail along the back
    box(im, 4, 8, 195, 14, STEEL)
    rect(im, 4, 14, 195, 15, STEEL[4])
    # rail bolts
    for x in range(14, 190, 40):
        ball(im, x, 11, 1.5, 1.5, BRASS, spec=False)
    return finish(im)


SPRITES = {
    'bio_extract_rack': tube_rack,
    'bio_extract_column': spin_column,
    'bio_dna_strand': dna_helix,
    'bio_rna_strand': rna_strand,
    'bio_protein': protein,
    'bio_reader_machine': reader_machine,
    'bio_dish': lambda: petri(False),
    'bio_dish_engineered': lambda: petri(True),
    'bio_plasmid': plasmid,
    'bio_flask': flask,
    'bio_incubator': incubator,
    'bio_cell_jar': bio_cell,
    'bio_meter': bio_meter,
    'bio_bench': bench,
}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default=OUT_DEFAULT)
    ap.add_argument('--only', nargs='*')
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    for key, fn in SPRITES.items():
        if a.only and key not in a.only:
            continue
        im = fn()
        im.save(os.path.join(a.out, key + '.png'), optimize=False)
        print(key, im.size)


if __name__ == '__main__':
    main()
