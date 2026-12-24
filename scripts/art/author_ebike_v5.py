# -*- coding: utf-8 -*-
"""Hand-authored (PIL, Act 1 palette, 1-px #2a1a14 outline) e-bike parts SDXL's pixel LoRA will not draw.

    python scripts/art/author_ebike_v5.py            # writes public/game/ebike/ebike_display.png

Round 5: the handlebar display, drawn directly at 40x30 with five body tones, a teal lit screen showing a
segmented charge gauge (no digits or letters), a glint, three domed buttons and a clamp. Deterministic.
"""
import os

import numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'game', 'ebike')
OUTLINE = (42, 26, 20)
BODY = [(140, 148, 166), (112, 118, 136), (88, 94, 110), (66, 70, 84), (50, 52, 64)]
SCREEN_DARK = (16, 36, 42)
SCREEN = (28, 66, 70)
SCREEN_LIT = (60, 132, 124)
GLINT = (150, 214, 196)
GREEN = (104, 206, 104)
GREEN_D = (60, 140, 70)
YELLOW = (236, 204, 72)
RED = (214, 72, 56)
BTN = [(240, 244, 250), (196, 202, 214), (140, 146, 162)]
STEEL = [(176, 182, 194), (130, 136, 150), (92, 96, 110)]


def make_display():
    w, h = 38, 29
    a = np.zeros((h, w, 4), np.uint8)

    def px(x, y, c):
        if 0 <= x < w and 0 <= y < h:
            a[y, x] = (c[0], c[1], c[2], 255)

    # clamp / stem under the body (drawn first, the body overlaps it)
    for y in range(22, 29):
        for x in range(14, 24):
            t = 0 if x < 16 else (1 if x < 21 else 2)
            px(x, y, STEEL[t])
    px(18, 25, (222, 226, 236))
    px(19, 25, STEEL[1])
    # body with cut corners
    for y in range(0, 23):
        for x in range(0, 38):
            if (x in (0, 37) and y in (0, 22)) or (x in (0, 1, 36, 37) and y in (0, 22)) or (x in (0, 37) and y in (1, 21)):
                continue
            row = y
            tone = 0 if row <= 1 else 1 if row <= 5 else 2 if row <= 12 else 3 if row <= 18 else 4
            if x <= 1 and row > 1 and tone < 3:
                tone = max(tone - 1, 0)          # lit left edge
            if x >= 35 and row > 2:
                tone = min(tone + 1, 4)          # shaded right edge
            px(x, y, BODY[tone])
    # screen: inset, dark bezel, lit glass
    for y in range(3, 15):
        for x in range(3, 35):
            bez = x in (3, 34) or y in (3, 14)
            px(x, y, SCREEN_DARK if bez else (SCREEN if y > 8 else SCREEN))
    for y in range(4, 14):
        for x in range(4, 34):
            d = (x - 4) + (y - 4)
            if d < 9:
                px(x, y, SCREEN_LIT if d > 3 else GLINT)
    # segmented charge gauge, 7 bars rising, last two yellow/red (a LOW end), no digits
    cols = [GREEN, GREEN, GREEN, GREEN, GREEN_D, YELLOW, RED]
    for i, c in enumerate(cols):
        x0 = 6 + i * 4
        hgt = 2 + i
        for yy in range(12 - hgt + 1, 13):
            for xx in range(x0, x0 + 3):
                px(xx, yy, c)
        px(x0, 12 - hgt + 1, tuple(min(255, int(v * 1.25)) for v in c))
    # three domed buttons
    for cx in (9, 19, 29):
        for dy in range(-2, 3):
            for dx in range(-2, 3):
                if abs(dx) == 2 and abs(dy) == 2:
                    continue
                t = 0 if (dx <= -1 and dy <= -1) else 2 if (dx >= 1 and dy >= 1) else 1
                px(cx + dx, 18 + dy, BTN[t])
    # 1-px outline around the whole silhouette
    solid = a[..., 3] > 0
    pad = np.pad(solid, 1)
    ring = np.zeros_like(pad)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            ring |= np.roll(np.roll(pad, dy, 0), dx, 1)
    ring &= ~pad
    big = np.zeros((h + 2, w + 2, 4), np.uint8)
    big[1:-1, 1:-1] = a
    big[ring] = (OUTLINE[0], OUTLINE[1], OUTLINE[2], 255)
    img = Image.fromarray(big, 'RGBA')
    return img.crop(img.getbbox())


if __name__ == '__main__':
    im = make_display()
    im.save(os.path.join(OUT, 'ebike_display.png'))
    print('ebike_display', im.size)
