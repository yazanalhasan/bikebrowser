# -*- coding: utf-8 -*-
"""Authored (deterministic, no model, no GPU) art for the Act 2 lesson parts (card #191):
the model electrochemical cell, a conductor and an insulator sample, the pedal sensor (plugged and
unplugged), the controller (normal and fault), gauge / silent cues, and the thermal rig (joined strips
flat and bowed, rigid and slotted mounts, burner).

    python scripts/art/author_lesson_parts.py [--out public/game/lessons] [--sheet <png>]

Same method as scripts/art/author_battery_quest.py: Pillow, native pixel size, 1-px warm-brown outline
(#2a1a14), key light from the top left (light rim on the top / left edge, shade on the bottom / right
edge). No text or letters in a sprite; "+" and "-" on the ions are plain symbols. Values are unitless.
Re-running writes byte-identical PNGs. Provenance is written by scripts/art/register_lesson_parts.py.
"""
import argparse
import math
import os

from PIL import Image

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OUT_DEFAULT = os.path.join(REPO, 'public', 'game', 'lessons')

OL = (42, 26, 20, 255)
W_ = (250, 246, 232, 255)


def mul(c, f):
    return (max(0, min(255, int(c[0] * f))), max(0, min(255, int(c[1] * f))), max(0, min(255, int(c[2] * f))), c[3] if len(c) > 3 else 255)


def C(r, g, b, a=255):
    return (r, g, b, a)


COPPER = C(206, 118, 66)
BRASS = C(222, 176, 82)
STEEL = C(150, 160, 176)
DSTEEL = C(96, 106, 124)
GREY = C(120, 124, 134)
BLUEBOX = C(74, 110, 156)
RED = C(214, 72, 56)
GREEN = C(92, 176, 96)
TEAL = C(88, 176, 160)
WOOD = C(150, 98, 52)


def canvas(w, h):
    return Image.new('RGBA', (w, h), (0, 0, 0, 0))


def px(im, x, y, c):
    if 0 <= x < im.width and 0 <= y < im.height:
        im.putpixel((x, y), c)


def rect(im, x0, y0, x1, y1, c):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            px(im, x, y, c)


def box(im, x0, y0, x1, y1, base):
    """Flat-faced block: light top / left rim, shade bottom / right."""
    rect(im, x0, y0, x1, y1, base)
    rect(im, x0, y0, x1, y0, mul(base, 1.32))
    rect(im, x0, y0, x0, y1, mul(base, 1.2))
    rect(im, x0 + 1, y0 + 1, x1 - 1, y0 + 1, mul(base, 1.12))
    rect(im, x0, y1, x1, y1, mul(base, 0.62))
    rect(im, x1, y0, x1, y1, mul(base, 0.7))
    rect(im, x0 + 1, y1 - 1, x1 - 1, y1 - 1, mul(base, 0.82))


def cyl_h(im, x0, x1, y0, y1, base):
    """Horizontal cylinder: bands from the top row to the bottom row."""
    n = y1 - y0 + 1
    f = [1.38, 1.22, 1.08, 1.0, 1.0, 0.9, 0.78, 0.66]
    for i in range(n):
        rect(im, x0, y0 + i, x1, y0 + i, mul(base, f[min(len(f) - 1, int(i * len(f) / n))]))


def cyl_v(im, x0, x1, y0, y1, base):
    n = x1 - x0 + 1
    f = [1.38, 1.22, 1.08, 1.0, 1.0, 0.9, 0.78, 0.66]
    for i in range(n):
        rect(im, x0 + i, y0, x0 + i, y1, mul(base, f[min(len(f) - 1, int(i * len(f) / n))]))


def disc(im, cx, cy, r, base, glint=True):
    for y in range(cy - r, cy + r + 1):
        for x in range(cx - r, cx + r + 1):
            d = math.hypot(x - cx, y - cy)
            if d <= r + 0.2:
                t = ((x - cx) + (y - cy)) / (2.0 * r)
                f = 1.3 if t < -0.5 else 1.15 if t < -0.15 else 1.0 if t < 0.2 else 0.84 if t < 0.55 else 0.68
                px(im, x, y, mul(base, f))
    if glint and r >= 3:
        px(im, cx - r // 2, cy - r // 2, C(255, 255, 255))


def ring(im, cx, cy, r0, r1, base):
    for y in range(cy - r1, cy + r1 + 1):
        for x in range(cx - r1, cx + r1 + 1):
            d = math.hypot(x - cx, y - cy)
            if r0 <= d <= r1 + 0.2:
                t = ((x - cx) + (y - cy)) / (2.0 * r1)
                f = 1.3 if t < -0.4 else 1.1 if t < 0 else 0.9 if t < 0.4 else 0.68
                px(im, x, y, mul(base, f))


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


def trim(im):
    return im.crop(im.getbbox())


def fin(im):
    """Pad 1 px so the outline fits, outline, crop to the bounding box."""
    big = canvas(im.width + 2, im.height + 2)
    big.alpha_composite(im, (1, 1))
    return trim(outline(big))


def bolt(im, cx, cy, r=3):
    disc(im, cx, cy, r, STEEL)
    rect(im, cx - r + 2, cy, cx + r - 2, cy, DSTEEL)


# -- model cell ---------------------------------------------------------------

def cell_jar():
    im = canvas(104, 96)
    # back glass: pale, see-through
    glass = (206, 232, 240, 70)
    for y in range(22, 92):
        inset = 0 if y < 86 else (86 - y + 5) * 0 + (y - 85) * 2
        for x in range(14 + inset, 90 - inset):
            px(im, x, y, glass)
    # electrodes (copper left, zinc-grey right), poking above the jar
    box(im, 30, 6, 40, 78, COPPER)
    box(im, 64, 6, 74, 78, C(176, 184, 196))
    for x0 in (30, 64):                 # top terminal caps
        box(im, x0 + 1, 2, x0 + 9, 8, BRASS)
        rect(im, x0 + 4, 0, x0 + 6, 2, BRASS)
    # electrolyte over the lower part of the electrodes
    for y in range(48, 90):
        inset = 0 if y < 86 else (y - 85) * 2
        for x in range(15 + inset, 89 - inset):
            under = (30 <= x <= 40) or (64 <= x <= 74)
            base = C(92, 184, 168, 205)
            if under:
                base = mul(C(60, 140, 130, 235), 1.0)
            px(im, x, y, base)
    rect(im, 15, 48, 88, 49, C(176, 236, 214, 235))       # surface
    rect(im, 15, 50, 88, 50, C(120, 204, 184, 235))
    # glass: rim lip, light left edge, shade right edge, glint
    box(im, 11, 18, 92, 24, C(196, 224, 234))
    for y in range(25, 89):
        inset = 0 if y < 86 else (y - 85) * 2
        px(im, 13 + inset, y, C(236, 250, 255))
        px(im, 14 + inset, y, C(216, 240, 248, 230))
        px(im, 89 - inset, y, C(118, 160, 176))
        px(im, 90 - inset, y, C(96, 138, 156))
    for i in range(86, 91):
        o = (i - 85) * 2
        rect(im, 14 + o, i, 89 - o, i, C(150, 190, 204))
    rect(im, 17, 28, 18, 56, C(255, 255, 255, 235))
    rect(im, 17, 60, 18, 66, C(255, 255, 255, 200))
    # bubbles / sparkle on the electrolyte
    for (x, y) in ((50, 60), (53, 72), (46, 80), (56, 54)):
        px(im, x, y, C(214, 250, 240))
    return fin(im)


def ion(positive):
    im = canvas(14, 14)
    base = C(236, 112, 68) if positive else C(84, 140, 226)
    disc(im, 6, 6, 6, base)
    m = W_
    rect(im, 4, 6, 8, 6, m)
    if positive:
        rect(im, 6, 4, 6, 8, m)
    return fin(im)


def wire(closed):
    im = canvas(96, 28)
    ins = RED
    cy = 12
    # left insulated run, right insulated run
    def run(x0, x1):
        cyl_h(im, x0, x1, cy - 4, cy + 4, ins)
    run(0, 34 if not closed else 38)
    run(61 if not closed else 57, 95)
    # bare tips
    if not closed:
        cyl_h(im, 35, 44, cy - 2, cy + 2, COPPER)
        cyl_h(im, 51, 60, cy - 2, cy + 2, COPPER)
        # tiny dark dots in the gap so it reads as air
        for x in (47, 48):
            px(im, x, cy, C(0, 0, 0, 0))
    else:
        cyl_h(im, 39, 56, cy - 2, cy + 2, COPPER)
        cyl_h(im, 43, 52, cy - 4, cy + 4, STEEL)         # crimp sleeve
        rect(im, 47, cy - 4, 47, cy + 4, mul(STEEL, 0.7))
    # strain relief bands
    for x in ((33, 34) if not closed else (37, 38)):
        rect(im, x, cy - 5, x, cy + 5, mul(ins, 0.7))
    for x in ((61, 62) if not closed else (57, 58)):
        rect(im, x, cy - 5, x, cy + 5, mul(ins, 0.7))
    return fin(im)


def meter():
    im = canvas(64, 64)
    cx = cy = 32
    disc(im, cx, cy, 30, STEEL, glint=False)
    ring(im, cx, cy, 26, 30, C(170, 178, 192))
    disc(im, cx, cy, 25, C(240, 232, 208), glint=False)
    # shade the face a little (bottom right)
    for y in range(64):
        for x in range(64):
            if im.getpixel((x, y))[3] and math.hypot(x - cx, y - cy) <= 24 and (x - cx) + (y - cy) > 20:
                px(im, x, y, C(222, 212, 184))
    # scale arc: green zone then amber then red, ticks
    for a in range(200, -21, -4):
        for r in (15, 16, 17, 18):
            x = int(round(cx + r * math.cos(math.radians(a))))
            y = int(round(cy - r * math.sin(math.radians(a))))
            k = (200 - a) / 220.0
            col = GREEN if k < 0.62 else C(232, 176, 60) if k < 0.82 else RED
            px(im, x, y, col)
    for a in range(200, -21, -22):
        for r in range(19, 23):
            x = int(round(cx + r * math.cos(math.radians(a))))
            y = int(round(cy - r * math.sin(math.radians(a))))
            px(im, x, y, OL)
    disc(im, cx, cy, 5, C(206, 196, 168), glint=False)    # pivot seat (the needle is its own sprite)
    return fin(im)


def meter_needle():
    im = canvas(30, 8)
    cyl_h(im, 3, 28, 3, 4, RED)
    px(im, 29, 3, RED)
    disc(im, 4, 3, 3, C(70, 64, 62))
    return fin(im)


# -- conductor / insulator ------------------------------------------------------

def bar(base, ends):
    im = canvas(76, 26)
    # top face (lighter), front face, right end face
    for y in range(0, 7):
        for x in range(8 - y // 2 * 0, 70):
            px(im, x + (6 - y), y, mul(base, 1.34))
    box(im, 6, 6, 69, 21, base)
    rect(im, 6, 7, 69, 7, mul(base, 1.18))
    # end face
    for i in range(6):
        for y in range(6 - i, 22 - i):
            px(im, 70 + i, y, mul(base, 0.62 if i < 5 else 0.5))
    rect(im, 70, 6, 75, 6, mul(base, 0.9))
    if ends == 'metal':
        # polished glints and a faint grain
        rect(im, 12, 10, 40, 10, mul(base, 1.45))
        rect(im, 46, 10, 50, 10, mul(base, 1.45))
        for x in range(14, 64, 9):
            rect(im, x, 15, x + 3, 15, mul(base, 0.88))
    else:
        for x in range(12, 66, 14):
            rect(im, x, 10, x + 6, 10, mul(base, 1.2))
        rect(im, 12, 17, 63, 17, mul(base, 0.84))
    return fin(im)


# -- pedal sensor ---------------------------------------------------------------

def pedal_sensor(connected):
    im = canvas(96, 72)
    # chain-ring disc with magnet studs
    cx, cy = 34, 30
    disc(im, cx, cy, 26, STEEL, glint=False)
    ring(im, cx, cy, 22, 26, C(176, 184, 198))
    for a in range(0, 360, 60):
        x = int(round(cx + 17 * math.cos(math.radians(a))))
        y = int(round(cy - 17 * math.sin(math.radians(a))))
        disc(im, x, y, 3, BRASS)
    disc(im, cx, cy, 8, DSTEEL)
    disc(im, cx, cy, 4, C(190, 196, 208))
    # sensor puck on a bracket at the top right of the disc
    box(im, 56, 6, 76, 18, C(58, 66, 84))
    rect(im, 60, 10, 72, 14, C(36, 42, 54))
    px(im, 74, 8, GREEN if connected else C(120, 70, 60))
    rect(im, 52, 12, 56, 14, DSTEEL)
    # cable down to the socket
    for i in range(20):
        x, y = 70, 18 + i
        cyl_v(im, x - 1, x + 1, y, y, C(58, 62, 76))
    cyl_h(im, 54, 71, 36, 40, C(58, 62, 76))
    # connector pair: socket block on the right side and plug
    box(im, 76, 44, 92, 62, C(84, 90, 108))
    rect(im, 79, 49, 81, 57, C(24, 22, 26))
    rect(im, 85, 49, 87, 57, C(24, 22, 26))
    if connected:
        box(im, 52, 46, 77, 60, BLUEBOX)
        rect(im, 54, 49, 60, 50, mul(BLUEBOX, 1.4))
        cyl_h(im, 40, 52, 51, 55, C(58, 62, 76))
        # latch tab
        rect(im, 60, 44, 66, 45, mul(BLUEBOX, 0.7))
    else:
        # plug hangs loose, left of the socket, with bare pins and air between
        box(im, 36, 50, 58, 64, BLUEBOX)
        rect(im, 38, 53, 44, 54, mul(BLUEBOX, 1.4))
        rect(im, 59, 53, 62, 54, C(214, 214, 224))
        rect(im, 59, 59, 62, 60, C(214, 214, 224))
        cyl_h(im, 22, 36, 55, 59, C(58, 62, 76))
        cyl_h(im, 54, 71, 36, 40, C(58, 62, 76))
    return fin(im)


# -- controller -----------------------------------------------------------------

def controller(fault):
    im = canvas(84, 60)
    # heat-sink fins on top
    for x in range(14, 72, 6):
        box(im, x, 0, x + 3, 12, C(176, 184, 198))
    # case
    box(im, 8, 10, 76, 50, C(88, 116, 142))
    rect(im, 10, 13, 74, 13, C(118, 146, 172))
    # lid seam and screws
    rect(im, 9, 22, 75, 22, C(62, 84, 106))
    for (x, y) in ((13, 17), (71, 17), (13, 45), (71, 45)):
        bolt(im, x, y, 2)
    # connectors on the left end: three coloured plugs
    for i, col in enumerate((RED, C(78, 80, 78), C(232, 190, 70))):
        box(im, 0, 26 + i * 8, 9, 31 + i * 8, col)
    # status window + led
    box(im, 40, 28, 70, 44, C(40, 44, 56))
    if not fault:
        disc(im, 50, 36, 4, GREEN)
        rect(im, 58, 34, 66, 35, C(86, 150, 110))
        rect(im, 58, 38, 64, 39, C(86, 150, 110))
    else:
        disc(im, 50, 36, 4, RED)
        # warning triangle: symbol only
        for r in range(0, 9):
            rect(im, 62 - r // 2, 30 + r, 62 + r // 2, 30 + r, C(240, 198, 60))
        rect(im, 62, 33, 62, 36, OL)
        px(im, 62, 38, OL)
        # heat stain on the case and a slight lid sag: a darker scorch band
        for x in range(14, 36):
            for y in (26, 27):
                px(im, x, y, C(150, 96, 70))
        rect(im, 14, 31, 30, 31, C(126, 80, 62))
        rect(im, 16, 35, 26, 35, C(110, 72, 58))
    return fin(im)


# -- cue icons --------------------------------------------------------------------

def gauge_full():
    im = canvas(72, 36)
    box(im, 0, 0, 62, 35, C(58, 62, 76))
    rect(im, 3, 3, 59, 32, C(32, 36, 46))
    for i in range(5):
        x = 5 + i * 11
        box(im, x, 6, x + 8, 29, GREEN)
        rect(im, x + 2, 8, x + 2, 24, C(190, 238, 190))
    box(im, 63, 12, 69, 23, C(98, 104, 120))
    return fin(im)


def cue_silent():
    im = canvas(52, 52)
    disc(im, 26, 26, 24, C(58, 62, 76), glint=False)
    ring(im, 26, 26, 21, 24, C(98, 104, 120))
    # speaker body
    rect(im, 12, 21, 18, 31, C(222, 226, 236))
    for i in range(10):
        rect(im, 19 + i, 21 - i, 19 + i, 31 + i, mul(C(222, 226, 236), 1.0 - i * 0.03))
    # slash
    for i in range(30):
        x, y = 12 + i, 10 + i
        for k in range(3):
            px(im, x + k, y, RED)
            px(im, x + k, y + 1, mul(RED, 0.75))
    return fin(im)


def motor_hub():
    im = canvas(60, 60)
    disc(im, 30, 30, 28, DSTEEL, glint=False)
    ring(im, 30, 30, 22, 28, C(150, 160, 176))
    ring(im, 30, 30, 15, 21, COPPER)
    for a in range(0, 360, 30):
        x = int(round(30 + 18 * math.cos(math.radians(a))))
        y = int(round(30 - 18 * math.sin(math.radians(a))))
        px(im, x, y, mul(COPPER, 0.55))
    disc(im, 30, 30, 9, C(176, 184, 198))
    disc(im, 30, 30, 4, DSTEEL)
    return fin(im)


# -- thermal rig ------------------------------------------------------------------

TOP = C(226, 178, 84)        # brass-like, expands more
BOT = C(128, 142, 168)       # steel-like


def strip(bowed):
    W, T = 112, 9
    H = 24 if not bowed else 52
    im = canvas(W, H)
    c = (W - 1) / 2.0
    for x in range(W):
        k = ((x - c) / c) ** 2
        y0 = 2 + (int(round(26 * k)) if bowed else 0)
        for j in range(T):
            col = mul(TOP, [1.3, 1.12, 1.0, 1.0, 0.88][min(4, j * 5 // T)])
            px(im, x, y0 + j, col)
        for j in range(T):
            col = mul(BOT, [1.3, 1.1, 1.0, 0.9, 0.74][min(4, j * 5 // T)])
            px(im, x, y0 + T + j, col)
        px(im, x, y0 + T - 1, mul(TOP, 0.62))     # the join
        if x < 3:
            for j in range(2 * T):
                px(im, x, y0 + j, mul(im.getpixel((x, y0 + j)), 0.8))
        if x >= W - 3:
            for j in range(2 * T):
                px(im, x, y0 + j, mul(im.getpixel((x, y0 + j)), 0.72))
    # rivets
    for xr in (9, 56, 102):
        k = ((xr - c) / c) ** 2
        y0 = 2 + (int(round(26 * k)) if bowed else 0)
        disc(im, xr, y0 + T, 2, C(220, 224, 232))
    return fin(im)


def mount(slotted):
    im = canvas(112, 36)
    box(im, 0, 8, 111, 30, C(98, 108, 128))
    rect(im, 2, 12, 109, 12, C(124, 134, 156))
    # left bolt, always tight
    disc(im, 9, 19, 5, C(196, 202, 214))
    rect(im, 6, 19, 12, 19, DSTEEL)
    if not slotted:
        disc(im, 102, 19, 5, C(196, 202, 214))
        rect(im, 99, 19, 105, 19, DSTEEL)
        # small clamp lips so it reads as locked
        rect(im, 89, 13, 90, 26, mul(C(98, 108, 128), 0.6))
        rect(im, 17, 13, 18, 26, mul(C(98, 108, 128), 0.6))
    else:
        # long dark slot with the bolt sitting at its near end, air beyond
        rect(im, 64, 14, 108, 25, C(24, 20, 24))
        rect(im, 64, 14, 108, 14, C(52, 46, 52))
        for x in range(65, 108):
            px(im, x, 25, C(150, 158, 176))
        disc(im, 70, 19, 5, C(196, 202, 214))
        rect(im, 67, 19, 73, 19, DSTEEL)
        # shine inside slot at the free end
        rect(im, 100, 17, 106, 17, C(72, 64, 72))
    return fin(im)


def burner():
    im = canvas(56, 84)
    # flame: teardrop with a blue core
    def flame(cx, y_top, y_bot, w):
        for y in range(y_top, y_bot + 1):
            t = (y - y_top) / float(y_bot - y_top)
            hw = int(round(w * math.sin(min(1.0, t * 1.25) * math.pi / 2) ** 0.9 * (1 - 0.0 * t)))
            if t > 0.8:
                hw = int(round(hw * (1.0 - (t - 0.8) * 1.4)))
            for x in range(cx - hw, cx + hw + 1):
                u = abs(x - cx) / float(max(1, hw))
                col = C(255, 244, 170) if (u < 0.35 and t > 0.45) else C(255, 196, 70) if u < 0.7 else C(238, 112, 48)
                if t > 0.75 and u < 0.6:
                    col = C(120, 170, 240)
                px(im, x, y, col)
    flame(28, 2, 44, 10)
    # burner: base disc, stem, collar
    box(im, 8, 74, 47, 82, C(88, 96, 112))
    rect(im, 8, 74, 47, 74, C(132, 142, 162))
    cyl_v(im, 22, 33, 50, 74, STEEL)
    box(im, 18, 44, 37, 52, BRASS)
    rect(im, 21, 47, 34, 47, mul(BRASS, 0.7))
    # air hole on the stem
    disc(im, 27, 62, 2, C(30, 26, 30), glint=False)
    return fin(im)


PARTS = {
    'lesson_cell_jar': cell_jar,
    'lesson_ion_pos': lambda: ion(True),
    'lesson_ion_neg': lambda: ion(False),
    'lesson_wire_gap': lambda: wire(False),
    'lesson_wire_closed': lambda: wire(True),
    'lesson_meter': meter,
    'lesson_meter_needle': meter_needle,
    'lesson_bar_copper': lambda: bar(COPPER, 'metal'),
    'lesson_bar_plastic': lambda: bar(TEAL, 'plastic'),
    'lesson_pedal_sensor': lambda: pedal_sensor(True),
    'lesson_pedal_sensor_unplugged': lambda: pedal_sensor(False),
    'lesson_controller': lambda: controller(False),
    'lesson_controller_fault': lambda: controller(True),
    'lesson_gauge_full': gauge_full,
    'lesson_cue_silent': cue_silent,
    'lesson_motor_hub': motor_hub,
    'lesson_strip_flat': lambda: strip(False),
    'lesson_strip_bowed': lambda: strip(True),
    'lesson_mount_rigid': lambda: mount(False),
    'lesson_mount_slotted': lambda: mount(True),
    'lesson_burner': burner,
}


def contact_sheet(out, path, scale=3):
    ims = [(k, Image.open(os.path.join(out, k + '.png')).convert('RGBA')) for k in PARTS]
    bg = (200, 170, 120, 255)
    x = y = 8
    rowh = 0
    maxw = 1500
    placed = []
    for k, im in ims:
        w, h = im.width * scale, im.height * scale
        if x + w + 8 > maxw:
            x, y, rowh = 8, y + rowh + 10, 0
        placed.append((im, x, y, w, h))
        x += w + 10
        rowh = max(rowh, h)
    sheet = Image.new('RGBA', (maxw, y + rowh + 10), bg)
    for im, x, y, w, h in placed:
        sheet.alpha_composite(im.resize((w, h), Image.NEAREST), (x, y))
    sheet.save(path)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default=OUT_DEFAULT)
    ap.add_argument('--sheet')
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    for key, fn in PARTS.items():
        fn().save(os.path.join(a.out, key + '.png'), optimize=False)
    print('wrote', len(PARTS))
    if a.sheet:
        contact_sheet(a.out, a.sheet)


if __name__ == '__main__':
    main()
