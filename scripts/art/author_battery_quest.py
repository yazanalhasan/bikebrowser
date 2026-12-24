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

def lamp(level):
    W, H = 64, 72
    im = canvas(W, H)
    cx, cy, R = 32, 28, 16
    glow = {
        'off': None,
        'dim': ((255, 232, 150), 0.18, 20),
        'half': ((255, 226, 120), 0.32, 24),
        'bright': ((255, 238, 140), 0.5, 28),
        'glare': ((255, 250, 200), 0.7, 31),
    }[level]
    # halo (dithered, so it stays pixel art)
    if glow:
        col, a, rad = glow
        for y in range(H):
            for x in range(W):
                d = math.hypot(x - cx, y - cy)
                if R < d <= rad:
                    t = 1 - (d - R) / (rad - R)
                    if (x + y) % 2 == 0 and t > 0.25 or (x % 2 == 0 and y % 2 == 0 and t > 0.05):
                        px(im, x, y, (col[0], col[1], col[2], int(255 * a * (0.5 + t))))
    # glass
    fills = {
        'off': ((200, 214, 224, 255), (170, 188, 204, 255), (130, 150, 170, 255)),
        'dim': ((236, 232, 196, 255), (222, 208, 150, 255), (190, 170, 110, 255)),
        'half': ((255, 244, 176, 255), (248, 224, 120, 255), (214, 178, 70, 255)),
        'bright': ((255, 252, 214, 255), (255, 238, 130, 255), (236, 196, 70, 255)),
        'glare': ((255, 255, 246, 255), (255, 250, 190, 255), (250, 222, 120, 255)),
    }[level]
    for y in range(cy - R, cy + R + 1):
        for x in range(cx - R, cx + R + 1):
            d = math.hypot(x - cx, y - cy)
            if d <= R:
                t = ((x - cx) + (y - cy)) / (2.0 * R)
                px(im, x, y, fills[0] if t < -0.35 else fills[1] if t < 0.3 else fills[2])
    # neck from the bulb to the base
    for y in range(cy + R - 3, cy + R + 8):
        w = 8 if y < cy + R + 3 else 7
        for x in range(cx - w, cx + w + 1):
            t = (x - cx) / float(w)
            px(im, x, y, fills[0] if t < -0.4 else fills[1] if t < 0.4 else fills[2])
    # filament: two posts and a coil
    post = (74, 66, 66, 255)
    for y in range(cy - 2, cy + R + 6):
        px(im, cx - 4, y, post)
        px(im, cx + 4, y, post)
    coil_hot = {'off': (96, 84, 84, 255), 'dim': (226, 150, 70, 255), 'half': (255, 190, 80, 255),
                'bright': (255, 236, 160, 255), 'glare': (255, 255, 255, 255)}[level]
    for i, x in enumerate(range(cx - 4, cx + 5)):
        px(im, x, cy - 3 + (1 if i % 2 else 0), coil_hot)
        px(im, x, cy - 2 + (1 if i % 2 else 0), coil_hot)
    # glint
    px(im, cx - 9, cy - 9, (255, 255, 255, 255))
    px(im, cx - 8, cy - 10, (255, 255, 255, 255))
    px(im, cx - 10, cy - 8, (255, 255, 255, 255))
    # screw base: three brass rings, a dark foot
    y0 = cy + R + 8
    for i in range(3):
        hbands(im, cx - 9, cx + 9, y0 + i * 4, y0 + i * 4 + 2, [BRASS_HI, BRASS, BRASS_LO])
        rect(im, cx - 9, y0 + i * 4 + 3, cx + 9, y0 + i * 4 + 3, BRASS_LO)
    rect(im, cx - 5, y0 + 12, cx + 5, y0 + 14, BLK)
    rect(im, cx - 5, y0 + 12, cx + 5, y0 + 12, BLK_HI)
    # outline the physical lamp only (not the halo)
    body = canvas(W, H)
    for y in range(H):
        for x in range(W):
            r_, g_, b_, a_ = im.getpixel((x, y))
            if a_ == 255:
                body.putpixel((x, y), (r_, g_, b_, 255))
    olb = outline(body.copy())
    for y in range(H):
        for x in range(W):
            if olb.getpixel((x, y)) == OL and im.getpixel((x, y))[3] != 255:
                im.putpixel((x, y), OL)
    return im  # raw canvas; main() crops all five frames to one shared box


# ── pack leads ───────────────────────────────────────────────────────────────

def lead(color):
    hi, base, lo = (RED_HI, RED, RED_LO) if color == 'red' else (BLK_HI, BLK, BLK_LO)
    im = canvas(32, 22)
    # insulated handle (right), steel jaws (left), a short wire stub on the right
    hbands(im, 12, 27, 4, 17, [hi, base, base, base, base, base, base, lo, lo, lo, lo, lo, lo, lo])
    rect(im, 12, 4, 27, 4, hi)
    hbands(im, 2, 11, 6, 9, [STEEL_HI, STEEL, STEEL_MID, STEEL_MID])
    hbands(im, 2, 11, 12, 15, [STEEL_HI, STEEL, STEEL_MID, STEEL_LO])
    for x in range(3, 11, 2):  # teeth
        px(im, x, 10, STEEL_LO)
        px(im, x, 11, STEEL_LO)
    rect(im, 28, 9, 31, 12, base)
    rect(im, 28, 9, 31, 9, hi)
    # symbol on the handle
    mark = (250, 250, 250, 255)
    for i in range(-2, 3):
        px(im, 20 + i, 10, mark)
    if color == 'red':
        for i in range(-2, 3):
            px(im, 20, 10 + i, mark)
    return trim(outline(im), 0)


# ── garage station ───────────────────────────────────────────────────────────

def station():
    W, H = 88, 76
    im = canvas(W, H)
    # small workbench: top slab, drawer front, legs
    rect(im, 2, 38, 85, 50, WOOD)
    hbands(im, 2, 85, 38, 50, [WOOD_HI, WOOD_HI, WOOD, WOOD, WOOD, WOOD, WOOD, WOOD, WOOD_LO, WOOD_LO, WOOD_LO, WOOD_LO, WOOD_LO])
    for x in (14, 30, 46, 62, 76):
        rect(im, x, 41, x, 47, WOOD_LO)
    hbands(im, 6, 81, 51, 66, [WOOD, WOOD, WOOD_LO, WOOD_LO, WOOD_LO, WOOD_LO, WOOD_LO, WOOD_LO, WOOD_LO, WOOD_LO, WOOD_LO, WOOD_LO, WOOD_LO, WOOD_LO, WOOD_LO, WOOD_LO])
    rect(im, 8, 53, 79, 64, (126, 80, 42, 255))
    rect(im, 8, 53, 79, 53, WOOD)
    rect(im, 40, 57, 47, 59, BRASS)
    rect(im, 40, 57, 47, 57, BRASS_HI)
    rect(im, 6, 66, 10, 74, WOOD_LO)
    rect(im, 77, 66, 81, 74, WOOD_LO)
    # cell holder with three cells standing in it (left)
    rect(im, 8, 30, 38, 38, (70, 74, 84, 255))
    rect(im, 8, 30, 38, 31, (112, 118, 130, 255))
    for i, k in enumerate(('nmc', 'nmc', 'lfp')):
        hi, light, base, shade, dark, _ = WRAPS[k]
        x0 = 10 + i * 9
        hbands(im, x0, x0 + 6, 18, 31, [hi, light, base, base, base, shade, dark, dark])
        rect(im, x0 + 2, 15, x0 + 4, 17, BRASS)
        rect(im, x0 + 2, 15, x0 + 4, 15, BRASS_HI)
    # a lit lamp (right) from the lamp sprite, scaled by 0.5
    lamp_im = trim(lamp('bright'))
    lamp_im = lamp_im.resize((lamp_im.width // 2, lamp_im.height // 2), Image.NEAREST)
    im.alpha_composite(lamp_im, (50, 4))
    # leads coiled in front (red + black)
    for i, c in enumerate((RED, BLK)):
        for t in range(0, 14):
            px(im, 42 + t, 36 - (t // 4) * 0 - (i), c)
    return trim(outline(im), 0)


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
    for name, fn in FILES.items():
        if not args.all and name not in ('bat_lead_pos.png', 'bat_lead_neg.png'):
            continue
        im = fn() if not name.startswith('bat_lamp_') else lamps[name]
        im.save(os.path.join(args.out, name), optimize=False)
        print(name, im.size)


if __name__ == '__main__':
    main()
