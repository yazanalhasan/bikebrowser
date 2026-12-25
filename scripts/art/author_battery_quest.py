# -*- coding: utf-8 -*-
"""Authored (deterministic, no model) art for the Act 2 battery workshop quest: the two pack
leads (clips). The cells, lamp and station are generated (comfy_battery.py + finish_battery_art.py);
--all also writes the authored fallbacks that the generated art replaced.

    python scripts/art/author_battery_quest.py [--out public/game/battery]

Same method as scripts/art/author_ebike.py and the Act 1 HUD icons: Pillow,
1-px warm-brown outline (#2a1a14), key light from the top left (light rim on the
top / left edge, shade on the bottom / right edge). No text or logos inside a
sprite; the "+" and "-" marks are plain symbols. Re-running writes byte-identical
PNGs. Provenance is written by scripts/art/register_battery_art.py.
"""
import argparse
import math
import os

from PIL import Image

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OUT_DEFAULT = os.path.join(REPO, 'public', 'game', 'battery')

OL = (42, 26, 20, 255)          # #2a1a14
STEEL_HI = (214, 220, 228, 255)
STEEL = (168, 175, 186, 255)
STEEL_MID = (132, 139, 151, 255)
STEEL_LO = (92, 98, 110, 255)
BRASS_HI = (240, 206, 128, 255)
BRASS = (214, 166, 78, 255)
BRASS_LO = (156, 108, 48, 255)
WOOD_HI = (196, 142, 84, 255)
WOOD = (150, 98, 52, 255)
WOOD_LO = (104, 64, 34, 255)
RED = (214, 72, 56, 255)
RED_HI = (244, 128, 104, 255)
RED_LO = (140, 40, 36, 255)
BLK = (64, 56, 54, 255)
BLK_HI = (108, 98, 92, 255)
BLK_LO = (38, 30, 28, 255)

WRAPS = {
    # name: (hi, light, base, shade, dark, accent)
    'nmc': ((130, 190, 240, 255), (84, 148, 214, 255), (52, 108, 182, 255), (36, 78, 146, 255), (26, 54, 108, 255), (250, 226, 150, 255)),
    'lfp': ((156, 218, 150, 255), (108, 184, 108, 255), (70, 146, 82, 255), (46, 110, 62, 255), (30, 78, 46, 255), (246, 246, 226, 255)),
}


def canvas(w, h):
    return Image.new('RGBA', (w, h), (0, 0, 0, 0))


def px(im, x, y, c):
    if 0 <= x < im.width and 0 <= y < im.height:
        im.putpixel((x, y), c)


def rect(im, x0, y0, x1, y1, c):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            px(im, x, y, c)


def hbands(im, x0, x1, y0, y1, bands):
    """Horizontal cylinder look: `bands` are colours from the top row to the bottom row."""
    n = y1 - y0 + 1
    for i in range(n):
        c = bands[min(len(bands) - 1, int(i * len(bands) / n))]
        rect(im, x0, y0 + i, x1, y0 + i, c)


def outline(im):
    """1-px outline around every opaque pixel, drawn into transparent neighbours (4-connected)."""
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


def trim(im, pad=0):
    box = im.getbbox()
    out = im.crop(box)
    if pad:
        c = canvas(out.width + pad * 2, out.height + pad * 2)
        c.paste(out, (pad, pad))
        return c
    return out


# ── cells ────────────────────────────────────────────────────────────────────

def cell(kind):
    hi, light, base, shade, dark, accent = WRAPS[kind]
    im = canvas(50, 24)
    # body: x 6..40, y 2..21 (20 rows) ; negative flat cap x 3..6 ; positive cap + nub right
    hbands(im, 6, 40, 2, 21, [hi, light, light, base, base, base, base, base, base, base, base, base, shade, shade, shade, dark, dark, dark, dark, dark])
    # left flat cap (negative, steel), slightly smaller than the body
    hbands(im, 3, 6, 3, 20, [STEEL_HI, STEEL, STEEL, STEEL, STEEL, STEEL_MID, STEEL_MID, STEEL_MID, STEEL_MID, STEEL_MID, STEEL_MID, STEEL_LO, STEEL_LO, STEEL_LO, STEEL_LO, STEEL_LO, STEEL_LO, STEEL_LO])
    # right steel collar + nub (positive)
    hbands(im, 41, 43, 3, 20, [STEEL_HI, STEEL, STEEL, STEEL, STEEL, STEEL_MID, STEEL_MID, STEEL_MID, STEEL_MID, STEEL_MID, STEEL_MID, STEEL_LO, STEEL_LO, STEEL_LO, STEEL_LO, STEEL_LO, STEEL_LO, STEEL_LO])
    hbands(im, 44, 46, 8, 15, [BRASS_HI, BRASS, BRASS, BRASS, BRASS_LO, BRASS_LO, BRASS_LO, BRASS_LO])
    # label strip, then the symbols: a plus beside the positive end, a minus beside the negative end
    rect(im, 28, 2, 29, 21, accent)
    if kind == 'nmc':
        rect(im, 28, 3, 28, 20, (255, 255, 255, 255))
    W_ = (246, 246, 246, 255)
    rect(im, 33, 11, 39, 12, W_)      # plus: horizontal bar
    rect(im, 35, 8, 36, 15, W_)       # plus: vertical bar
    rect(im, 9, 11, 15, 12, W_)       # minus
    rect(im, 18, 2, 18, 21, shade)
    # specular glint down the top
    rect(im, 8, 3, 30, 3, (255, 255, 255, 140))
    return trim(outline(im), 0)


def module():
    im = canvas(64, 44)
    # case with a lighter lid band, bevelled
    hbands(im, 6, 57, 3, 40, [(112, 158, 212, 255), (84, 130, 196, 255), (70, 114, 184, 255)] + [(58, 98, 168, 255)] * 20 + [(44, 78, 142, 255)] * 8 + [(32, 58, 112, 255)] * 7)
    rect(im, 6, 3, 57, 3, (156, 196, 236, 255))
    rect(im, 6, 4, 6, 40, (122, 168, 220, 255))
    rect(im, 57, 4, 57, 40, (28, 50, 98, 255))
    # nickel strip tabs: negative left, positive right (copper-brass), with a bolt
    hbands(im, 1, 6, 15, 28, [BRASS_HI, BRASS, BRASS, BRASS, BRASS, BRASS_LO, BRASS_LO, BRASS_LO, BRASS_LO, BRASS_LO, BRASS_LO, BRASS_LO, BRASS_LO, BRASS_LO])
    hbands(im, 57, 62, 15, 28, [BRASS_HI, BRASS, BRASS, BRASS, BRASS, BRASS_LO, BRASS_LO, BRASS_LO, BRASS_LO, BRASS_LO, BRASS_LO, BRASS_LO, BRASS_LO, BRASS_LO])
    # cell grid hint: 4 x 2 round caps under a translucent window
    for r in range(2):
        for c in range(4):
            cx, cy = 14 + c * 11, 13 + r * 15
            for dy in range(-4, 5):
                for dx in range(-4, 5):
                    if dx * dx + dy * dy <= 17:
                        t = (dx + dy) / 8.0
                        col = STEEL_HI if t < -0.45 else STEEL if t < 0.1 else STEEL_MID if t < 0.5 else STEEL_LO
                        px(im, cx + dx, cy + dy, col)
            px(im, cx - 1, cy - 1, (255, 255, 255, 255))
    # strap
    rect(im, 10, 33, 53, 34, (74, 60, 52, 255))
    rect(im, 10, 33, 53, 33, (116, 94, 78, 255))
    # plus / minus marks on the two tabs
    dark = (84, 52, 24, 255)
    rect(im, 2, 21, 4, 21, dark)              # minus on the left tab
    rect(im, 58, 21, 60, 21, dark)            # plus on the right tab
    rect(im, 59, 20, 59, 22, dark)
    return trim(outline(im), 0)


# ── lamp ─────────────────────────────────────────────────────────────────────
# Round 2: the five states differ in FOUR ways, not hue alone: how much of the glass is lit,
# the filament colour and thickness, the halo radius and the halo density (glare also grows rays).

LAMP_STATES = {
    #        lit-glass radius (0 = none, 99 = all), halo radius, halo density (0..1), filament, glass base
    'off':    (0, 0, 0.0, (92, 80, 80, 255), ((204, 216, 226, 255), (174, 190, 206, 255), (132, 150, 170, 255))),
    'dim':    (6, 5, 0.22, (214, 126, 60, 255), ((220, 218, 200, 255), (196, 188, 160, 255), (150, 142, 124, 255))),
    'half':   (11, 11, 0.50, (255, 176, 70, 255), ((244, 226, 160, 255), (230, 200, 110, 255), (186, 150, 70, 255))),
    'bright': (99, 18, 0.75, (255, 232, 140, 255), ((255, 244, 170, 255), (255, 222, 96, 255), (232, 176, 52, 255))),
    'glare':  (99, 25, 0.95, (255, 255, 255, 255), ((255, 255, 244, 255), (255, 250, 200, 255), (255, 226, 120, 255))),
}
HALO_RGB = {'dim': (255, 226, 150), 'half': (255, 214, 110), 'bright': (255, 226, 96), 'glare': (255, 250, 210)}


def bulb(im, cx, cy, level, R=17, base=True):
    lit_r, _, _, fil, glass = LAMP_STATES[level]
    for y in range(cy - R, cy + R + 12):
        for x in range(cx - R, cx + R + 1):
            neck = y > cy + R - 4
            inside = (math.hypot(x - cx, y - cy) <= R) if not neck else (abs(x - cx) <= (9 if y < cy + R + 4 else 8) and y <= cy + R + 9)
            if not inside:
                continue
            t = ((x - cx) + (y - cy)) / (2.0 * R)
            c = glass[0] if t < -0.35 else glass[1] if t < 0.3 else glass[2]
            if lit_r:
                d = math.hypot(x - cx, y - (cy - 1))
                if d <= lit_r:       # the lit part of the glass, brightest at the filament
                    k = d / float(lit_r)
                    hot = {'dim': (234, 160, 84), 'half': (255, 196, 84), 'bright': (255, 238, 150), 'glare': (255, 255, 250)}[level]
                    if lit_r == 99 or k < 0.75:
                        c = (hot[0], hot[1], hot[2], 255) if (lit_r == 99 or k < 0.45) else c
                    if lit_r != 99 and 0.45 <= k < 0.75:
                        c = (min(255, (c[0] + hot[0]) // 2), min(255, (c[1] + hot[1]) // 2), min(255, (c[2] + hot[2]) // 2), 255)
            px(im, x, y, c)
    post = (74, 66, 66, 255)
    for y in range(cy - 2, cy + R + 6):
        px(im, cx - 4, y, post)
        px(im, cx + 4, y, post)
    thick = 2 if level in ('off', 'dim', 'half') else 3
    for i, x in enumerate(range(cx - 4, cx + 5)):
        for k in range(thick):
            px(im, x, cy - 3 + (1 if i % 2 else 0) + k, fil)
    px(im, cx - 9, cy - 9, (255, 255, 255, 255))
    px(im, cx - 8, cy - 10, (255, 255, 255, 255))
    px(im, cx - 10, cy - 8, (255, 255, 255, 255))
    if base:
        y0 = cy + R + 8
        for i in range(3):
            hbands(im, cx - 9, cx + 9, y0 + i * 4, y0 + i * 4 + 2, [BRASS_HI, BRASS, BRASS_LO])
            rect(im, cx - 9, y0 + i * 4 + 3, cx + 9, y0 + i * 4 + 3, BRASS_LO)
        rect(im, cx - 5, y0 + 12, cx + 5, y0 + 14, BLK)
        rect(im, cx - 5, y0 + 12, cx + 5, y0 + 12, BLK_HI)


def lamp(level):
    W, H = 88, 104
    im = canvas(W, H)
    cx, cy, R = 44, 40, 17
    _, rad, dens, _, _ = LAMP_STATES[level]
    # solid body first (to know where the halo may not paint), then the halo behind it
    body = canvas(W, H)
    bulb(body, cx, cy, level, R)
    if rad:
        col = HALO_RGB[level]
        every = {'dim': 4, 'half': 2, 'bright': 1, 'glare': 1}[level]
        for y in range(H):
            for x in range(W):
                if body.getpixel((x, y))[3]:
                    continue
                d = min(math.hypot(x - cx, y - cy) - R, 99)
                if d <= 0 or d > rad:
                    continue
                t = 1 - d / rad
                keep = (x + y) % 2 == 0 if every == 2 else (x % 2 == 0 and y % 2 == 0) if every == 4 else (not (x % 2 == 1 and y % 2 == 1) if dens < 0.9 else True)
                if keep and t > (1 - dens) * 0.5:
                    px(im, x, y, (col[0], col[1], col[2], int(255 * (0.35 + 0.5 * t))))
        if level == 'glare':   # rays, so the over-driven lamp has a different silhouette, not only a bigger halo
            for ang in range(0, 360, 45):
                for r_ in range(R + 8, R + 24):
                    x = int(round(cx + r_ * math.cos(math.radians(ang))))
                    y = int(round(cy + r_ * math.sin(math.radians(ang))))
                    if body.getpixel((x, y))[3] == 0 and 0 <= x < W and 0 <= y < H:
                        px(im, x, y, (255, 252, 228, 255))
                        px(im, x + 1, y, (255, 252, 228, 255))
    im.alpha_composite(body)
    # outline the physical lamp only
    olb = outline(body.copy())
    for y in range(H):
        for x in range(W):
            if olb.getpixel((x, y)) == OL and im.getpixel((x, y))[3] != 255:
                im.putpixel((x, y), OL)
    return im  # raw canvas; main() crops all five frames to one shared box


# ── clip leads and clamps ────────────────────────────────────────────────────
# One insulated clip, drawn natively at the size it is shown: boot (colour), ribbed grip, steel jaws with
# teeth, a short cable stub on the left. Points right. Warm-brown (#2a1a14) outline, light from the top left.

CLIP = {
    'red': ((244, 128, 104, 255), (206, 70, 54, 255), (146, 42, 38, 255)),
    'blue': ((122, 136, 160, 255), (78, 90, 114, 255), (52, 58, 78, 255)),
}


def clip(w, h, color, mark=None):
    hi, base, lo = CLIP[color]
    im = canvas(w, h)
    mid = h // 2
    stub = max(3, w // 10)
    boot_w = int(w * 0.46)
    bx0, bx1 = stub, stub + boot_w
    # cable stub
    rect(im, 0, mid - 1, stub, mid + 1, base)
    rect(im, 0, mid - 1, stub, mid - 1, hi)
    rect(im, 0, mid + 1, stub, mid + 1, lo)
    # boot with rounded corners
    for y in range(1, h - 1):
        band = hi if y == 1 else lo if y >= h - 3 else base
        for x in range(bx0, bx1 + 1):
            if (y in (1, h - 2)) and (x in (bx0, bx1)):
                continue
            px(im, x, y, band)
    for x in range(bx0 + 3, bx1 - 1, 3):   # grip ribs
        for y in range(3, h - 3):
            px(im, x, y, lo)
    # jaws
    jl = w - bx1 - 1
    gap0 = max(2, h // 5)
    for i in range(jl):
        x = bx1 + 1 + i
        gap = max(1, gap0 - (i * gap0) // max(1, jl - 1))
        thick = max(2, h // 5)
        top_y1 = mid - gap // 2 - 1
        bot_y0 = mid + (gap + 1) // 2
        for k in range(thick):
            c = STEEL_HI if k == 0 else STEEL if k == 1 else STEEL_MID
            px(im, x, top_y1 - k, c)
            c2 = STEEL_MID if k == 0 else STEEL_LO if k >= 1 else STEEL
            px(im, x, bot_y0 + k, c2)
        if i % 2 == 1 and i > jl // 3:    # teeth on the inner edges
            px(im, x, top_y1 + 1 if gap > 1 else top_y1, STEEL_LO)
            px(im, x, bot_y0 - 1 if gap > 1 else bot_y0, STEEL_LO)
    if mark and w >= 30:
        cream = (250, 244, 226, 255)
        mx, my = bx0 + boot_w // 2 + 1, mid
        for i in range(-2, 3):
            px(im, mx + i, my, cream)
        if mark == '+':
            for i in range(-2, 3):
                px(im, mx, my + i, cream)
    return trim(outline(im), 0)


def lead(color):
    return clip(40, 22, 'red' if color == 'red' else 'blue', '+' if color == 'red' else '-')


def clamp(color):
    return clip(22, 13, 'red' if color == 'red' else 'blue')


# ── marks painted on the cell bodies (applied to the generated cell sprites) ──

def mark_cell(path):
    """Permanent +/- on a cell body: minus near the flat (negative) end at the left, plus near the nub at the right."""
    im = Image.open(path).convert('RGBA')
    w, h = im.size
    cy = h // 2
    cream = (250, 244, 226, 255)

    def sym(cx, plus):
        pts = [(cx + i, cy) for i in range(-2, 3)] + ([(cx, cy + i) for i in range(-2, 3) if i] if plus else [])
        halo = set()
        for (x, y) in pts:
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    halo.add((x + dx, y + dy))
        for (x, y) in halo - set(pts):
            if 0 <= x < w and 0 <= y < h and im.getpixel((x, y))[3]:
                im.putpixel((x, y), OL)
        for (x, y) in pts:
            if 0 <= x < w and 0 <= y < h:
                im.putpixel((x, y), cream)

    sym(7, False)
    sym(w - 12, True)
    return im


# ── garage station ───────────────────────────────────────────────────────────

def station():
    """Round 3: reads at exploration scale without its label. A hanging battery-and-bolt sign on two chains,
    a tall +/- faceplate with big terminals, a cell rack, and a glowing lamp on the bench."""
    W, H = 132, 122
    im = canvas(W, H)
    CREAM = (250, 244, 226, 255)
    AMB = (246, 176, 58, 255)
    AMB_LO = (176, 108, 30, 255)
    # bench: top slab, drawer front, legs
    hbands(im, 2, 129, 86, 97, [WOOD_HI, WOOD_HI, WOOD, WOOD, WOOD, WOOD, WOOD, WOOD, WOOD_LO, WOOD_LO, WOOD_LO, WOOD_LO])
    for x in (16, 36, 56, 76, 96, 116):
        rect(im, x, 89, x, 94, WOOD_LO)
    hbands(im, 7, 124, 98, 114, [WOOD, WOOD] + [WOOD_LO] * 15)
    rect(im, 9, 100, 122, 112, (126, 80, 42, 255))
    rect(im, 9, 100, 122, 100, WOOD)
    rect(im, 58, 104, 72, 106, BRASS)
    rect(im, 58, 104, 72, 104, BRASS_HI)
    rect(im, 7, 115, 12, 121, WOOD_LO)
    rect(im, 119, 115, 124, 121, WOOD_LO)
    # cell rack (left): two posts, three shelves, a cell on each
    for sx in (4, 50):
        rect(im, sx, 52, sx + 2, 85, WOOD_LO)
        rect(im, sx, 52, sx, 85, WOOD)
    for i, k in enumerate(('nmc', 'nmc', 'lfp')):
        y = 55 + i * 10
        hi, light, base, shade, dark, _ = WRAPS[k]
        rect(im, 7, y + 9, 49, y + 9, WOOD)
        hbands(im, 9, 44, y, y + 8, [hi, light, base, base, shade, shade, dark, dark, dark])
        rect(im, 45, y + 2, 47, y + 6, BRASS)
        rect(im, 7, y + 2, 8, y + 6, STEEL)
        px(im, 38, y + 4, CREAM); px(im, 37, y + 4, CREAM); px(im, 39, y + 4, CREAM); px(im, 38, y + 3, CREAM); px(im, 38, y + 5, CREAM)  # + on each cell
    # +/- faceplate (centre), tall and dark, with two big terminals and big marks
    rect(im, 54, 36, 85, 85, (58, 66, 82, 255))
    rect(im, 54, 36, 85, 37, (112, 122, 140, 255))
    rect(im, 54, 36, 55, 85, (92, 102, 120, 255))
    rect(im, 84, 38, 85, 85, (34, 40, 54, 255))
    for tx, col, plus in ((63, (214, 70, 54, 255), True), (77, (84, 96, 118, 255), False)):
        for dy in range(-5, 6):
            for dx in range(-5, 6):
                if dx * dx + dy * dy <= 25:
                    px(im, tx + dx, 72 + dy, col if dx * dx + dy * dy > 6 else (28, 20, 16, 255))
        for i in range(-3, 4):
            px(im, tx + i, 50, CREAM); px(im, tx + i, 51, CREAM)
            if plus:
                px(im, tx, 50 + i, CREAM); px(im, tx + 1, 50 + i, CREAM)
    rect(im, 66, 40, 73, 42, (126, 214, 98, 255))
    rect(im, 59, 58, 80, 59, (34, 40, 54, 255))
    # lamp (right), enlarged, lit and glowing: halo first, then the bulb on a post
    halo = canvas(W, H)
    for y in range(H):
        for x in range(W):
            d = math.hypot(x - 107, y - 56)
            if 15 < d <= 27 and (x + y) % 2 == 0 and y < 84:
                px(halo, x, y, (255, 226, 96, int(210 * (1 - (d - 15) / 12.0))))
    im.alpha_composite(halo)
    rect(im, 92, 84, 122, 85, STEEL_MID)
    rect(im, 92, 84, 122, 84, STEEL_HI)
    bulb(im, 107, 56, 'bright', R=14, base=False)
    for i in range(3):
        hbands(im, 99, 115, 74 + i * 4, 74 + i * 4 + 2, [BRASS_HI, BRASS, BRASS_LO])
    rect(im, 102, 86 - 2, 112, 86, BLK)
    # hanging sign: two chains from the sign to the faceplate, a dark plate with an amber border, a battery with a bolt
    for cx in (46, 92):
        for y in range(18, 37, 2):
            px(im, cx, y, STEEL_HI); px(im, cx, y + 1, STEEL_LO)
    rect(im, 36, 2, 100, 20, AMB_LO)
    rect(im, 37, 3, 99, 19, AMB)
    rect(im, 39, 5, 97, 17, (40, 30, 30, 255))
    rect(im, 48, 8, 83, 15, CREAM)          # battery body
    rect(im, 49, 9, 82, 14, (40, 30, 30, 255))
    rect(im, 84, 10, 86, 13, CREAM)         # nub
    rect(im, 51, 10, 62, 13, (126, 214, 98, 255))  # charge bars
    rect(im, 64, 10, 69, 13, (126, 214, 98, 255))
    for y, x0 in ((8, 73), (9, 72), (10, 71), (11, 70)):  # a bolt
        rect(im, x0, y, x0 + 4, y, (255, 232, 96, 255))
    for i in range(-2, 3):                  # + and - marks beside the plate
        px(im, 91 + i, 11, CREAM)
        px(im, 44 + i, 11, CREAM)
    px(im, 91, 9, CREAM); px(im, 91, 10, CREAM); px(im, 91, 12, CREAM); px(im, 91, 13, CREAM)
    return trim(outline(im), 0)


ROUND2 = ('bat_lead_pos.png', 'bat_lead_neg.png', 'bat_clamp_pos.png', 'bat_clamp_neg.png', 'bat_station.png') + tuple(f'bat_lamp_{k}.png' for k in LAMP_STATES)

FILES = {
    'bat_cell_nmc.png': lambda: cell('nmc'),
    'bat_cell_lfp.png': lambda: cell('lfp'),
    'bat_module.png': module,
    'bat_lamp_off.png': lambda: lamp('off'),
    'bat_lamp_dim.png': lambda: lamp('dim'),
    'bat_lamp_half.png': lambda: lamp('half'),
    'bat_lamp_bright.png': lambda: lamp('bright'),
    'bat_lamp_glare.png': lambda: lamp('glare'),
    'bat_lead_pos.png': lambda: lead('red'),
    'bat_lead_neg.png': lambda: lead('black'),
    'bat_clamp_pos.png': lambda: clamp('red'),
    'bat_clamp_neg.png': lambda: clamp('black'),
    'bat_station.png': station,
}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default=OUT_DEFAULT)
    ap.add_argument('--all', action='store_true', help='also write the authored fallbacks the generated art replaced')
    args = ap.parse_args()
    os.makedirs(args.out, exist_ok=True)
    # lamps share one canvas size: build all, crop to the union box of the five frames
    lamps = {k: v() for k, v in FILES.items() if k.startswith('bat_lamp_')}
    ub = [None, None, None, None]
    for im in lamps.values():
        b = im.getbbox()
        ub = list(b) if ub[0] is None else [min(ub[0], b[0]), min(ub[1], b[1]), max(ub[2], b[2]), max(ub[3], b[3])]
    lamps = {k: im.crop(tuple(ub)) for k, im in lamps.items()}
    for cname in ('bat_cell_nmc.png', 'bat_cell_lfp.png'):
        cp = os.path.join(args.out, cname)
        if not args.all and os.path.exists(cp):
            mark_cell(cp).save(cp, optimize=False)
            print(cname, 'marked')
    for name, fn in FILES.items():
        if not args.all and name not in ROUND2:
            continue
        im = fn() if not name.startswith('bat_lamp_') else lamps[name]
        im.save(os.path.join(args.out, name), optimize=False)
        print(name, im.size)


if __name__ == '__main__':
    main()
