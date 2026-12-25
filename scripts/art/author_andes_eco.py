# -*- coding: utf-8 -*-
"""Altiplano species + field kit (card #192): finish the picked generated species and author the recorder and soil sensor.

    python scripts/art/author_andes_eco.py --stage <dir with the cut PNGs> [--out public/game/ecology-andes]

Species (vicuna, llama, viscacha, flamingo, quenua) are the PICKS from comfy_andes_species.py (cut PNGs in --stage);
this script applies the recorded hand post-process (species-accuracy recolours) and writes them to --out.
The field recorder and the soil moisture sensor are authored in Pillow (same method as author_battery_quest.py):
1-px #2a1a14 outline, top-left light rim, bottom-right shade, no text. Re-running writes identical PNGs.
"""
import argparse
import colorsys
import math
import os
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import author_battery_quest as ab  # noqa: E402
import ebike_gates as eg  # noqa: E402  (clean_sprite: the Act 1 Lab-purple rim clean-up)  (canvas/px/rect/hbands/outline/trim + palette)

REPO = os.path.abspath(os.path.join(HERE, '..', '..'))
OUT_DEFAULT = os.path.join(REPO, 'public', 'game', 'ecology-andes')

PICKS = {  # key: (stage file stem, post note)
    'andes_vicuna': ('vicuna_105', 'saturation x0.62 and value +8%: the generated coat was ginger-orange, vicuna is sandy beige'),
    'andes_llama': ('llama_111', 'saturation x0.85 (kept: cream chest bib, brown patching)'),
    'andes_viscacha': ('viscacha_204', 'long bushy curved tail hand-painted onto the rump (ChatGPT review #290: the generated sprite had none): 3-4 px wide, separated outer contour, dark tip, canvas widened then trimmed'),
    'andes_flamingo': ('flamingo_213', 'pink body desaturated to pale (saturation x0.52, value +14%); legs and feet repainted yellow (Andean flamingo has yellow legs); bill base painted yellow'),
    'andes_quenua': ('quenua_205', 'none beyond the shared cut (twisted trunk, peeling red bark, blue-green crown)'),
}


def recolour(im, sat=1.0, val=1.0, mask=None):
    a = np.array(im.convert('RGBA'))
    rgb = a[..., :3].astype(float) / 255.0
    out = rgb.copy()
    h, w = a.shape[:2]
    for y in range(h):
        for x in range(w):
            if a[y, x, 3] == 0 or (mask is not None and not mask[y, x]):
                continue
            r, g, b = rgb[y, x]
            hh, ss, vv = colorsys.rgb_to_hsv(r, g, b)
            if vv < 0.30:      # keep the dark outline / shadow ramp
                continue
            out[y, x] = colorsys.hsv_to_rgb(hh, min(1.0, ss * sat), min(1.0, vv * val))
    a[..., :3] = np.clip(out * 255 + 0.5, 0, 255).astype(np.uint8)
    return Image.fromarray(a, 'RGBA')


def bib(im):
    """Vicuna's fluffy white chest bib: tint the lighter coat pixels at the base of the neck / chest cream."""
    a = np.array(im.convert('RGBA'))
    h, w = a.shape[:2]
    cream = np.array([244, 232, 206])
    cx, cy, rx, ry = 0.74 * w, 0.47 * h, 0.10 * w, 0.125 * h
    for y in range(h):
        for x in range(w):
            d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2
            if d <= 1.0 and a[y, x, 3] and int(a[y, x, :3].astype(int).sum()) > 300:
                k = 0.75 if d < 0.55 else 0.4          # soft edge: a fluffy bib, not a patch
                a[y, x, :3] = (k * cream + (1 - k) * a[y, x, :3]).astype(np.uint8)
    return Image.fromarray(a, 'RGBA')


def viscacha_tail(im):
    """The mountain viscacha's defining long, bushy, up-curved tail (the generated sprite lost it in the 36x40 reduction)."""
    a = ab.canvas(im.width + 11, im.height)
    a.paste(im, (0, 0))
    fur_hi, fur, fur_lo, tip = (166, 142, 128, 255), (130, 108, 98, 255), (92, 74, 68, 255), (66, 50, 46, 255)
    # centre line of the tail: leaves the rump low, sweeps out to the right and curls up
    path = [(31, 21), (33, 21), (35, 20), (37, 19), (39, 17), (40, 14), (40, 11), (39, 8), (38, 6)]
    for i, (x, y) in enumerate(path):
        wdt = 5 if i < 6 else 4
        for dy in range(-(wdt // 2), wdt - wdt // 2):
            for dx in (-1, 0, 1):
                t = dy + (dx * 0.3)
                c = fur_hi if t < -1.2 else fur if t < 0.9 else fur_lo
                if i >= len(path) - 2:
                    c = tip
                ab.px(a, x + dx, y + dy, c)
    # a few fur tufts on the outer edge
    for (x, y, c) in ((41, 15, fur), (41, 12, fur_lo), (38, 18, fur_hi)):
        ab.px(a, x, y, c)
    # re-draw the outline around the new silhouette (existing outline pixels are kept: only transparent neighbours change)
    return ab.trim(ab.outline(a), 0)


def flamingo(im):
    a = np.array(im.convert('RGBA'))
    h, w = a.shape[:2]
    # legs: below 62% of the height, non-outline pixels that are pink/dark-pink and thin (<= 3 px wide at that row)
    legs = np.zeros((h, w), bool)
    for y in range(int(h * 0.62), h):
        xs = [x for x in range(w) if a[y, x, 3] > 0 and int(a[y, x, :3].astype(int).sum()) > 130]
        if xs and (max(xs) - min(xs)) <= 14:
            for x in xs:
                legs[y, x] = True
    body = ~legs
    im2 = recolour(im, sat=0.52, val=1.14, mask=body)
    b = np.array(im2)
    yel = [(250, 226, 120, 255), (232, 192, 70, 255), (196, 148, 44, 255)]
    for y in range(h):
        for x in range(w):
            if legs[y, x]:
                b[y, x] = yel[0] if x % 3 == 0 else yel[1] if x % 3 == 1 else yel[2]
    # the bill: warm yellow base, dark tip kept (pixels in the top 14% that are pink-red)
    for y in range(0, int(h * 0.14)):
        for x in range(w):
            r, g, bl, al = b[y, x]
            if al and r > 150 and g < 140 and bl < 160 and (r - g) > 60:
                b[y, x] = yel[1]
    return Image.fromarray(b, 'RGBA')


def species(stage, out):
    for key, (stem, _) in PICKS.items():
        im = Image.open(os.path.join(stage, stem + '.png')).convert('RGBA')
        if key == 'andes_vicuna':
            im = bib(recolour(im, sat=0.62, val=1.08))
        elif key == 'andes_llama':
            im = recolour(im, sat=0.85)
        elif key == 'andes_viscacha':
            im = viscacha_tail(im)
        elif key == 'andes_flamingo':
            im = flamingo(im)
        arr, _n = eg.clean_sprite(np.array(im.convert('RGBA')))
        Image.fromarray(arr, 'RGBA').save(os.path.join(out, key + '.png'))


# ── field recorder: a rugged hand-held logger (screen, two dials, a button row, probe lead, wrist loop) ──
OLIVE_HI = (172, 188, 104, 255)
OLIVE = (128, 150, 70, 255)
OLIVE_MID = (100, 122, 56, 255)
OLIVE_LO = (70, 88, 44, 255)
SCR_HI = (198, 232, 188, 255)
SCR = (136, 190, 140, 255)
SCR_LO = (84, 138, 104, 255)
INK = (34, 70, 56, 255)


def recorder():
    im = ab.canvas(44, 56)
    # case
    ab.hbands(im, 4, 37, 6, 53, [OLIVE_HI, OLIVE] + [OLIVE] * 18 + [OLIVE_MID] * 14 + [OLIVE_LO] * 12)
    ab.rect(im, 4, 7, 4, 52, OLIVE_HI)
    ab.rect(im, 37, 7, 37, 52, OLIVE_LO)
    # rubber bumper corners
    for (x0, y0) in ((4, 6), (35, 6), (4, 51), (35, 51)):
        ab.rect(im, x0, y0, x0 + 2, y0 + 2, ab.BLK)
    # screen bezel + screen
    ab.rect(im, 8, 10, 33, 27, ab.BLK_LO)
    ab.rect(im, 9, 11, 32, 26, ab.BLK)
    for i in range(14):
        ab.rect(im, 10, 12 + i, 31, 12 + i, SCR_HI if i < 3 else SCR if i < 9 else SCR_LO)
    # a tiny trace on the screen: a rising wavy line (a logged reading) and two tick marks
    pts = [(11, 23), (13, 22), (15, 23), (17, 20), (19, 21), (21, 18), (23, 19), (25, 16), (27, 17), (29, 14)]
    for (x, y) in pts:
        ab.px(im, x, y, INK)
        ab.px(im, x + 1, y, INK)
    ab.rect(im, 10, 25, 31, 25, SCR_LO)
    ab.px(im, 11, 13, (255, 255, 255, 255))
    # two dials
    for cx in (14, 28):
        for dy in range(-4, 5):
            for dx in range(-4, 5):
                if dx * dx + dy * dy <= 16:
                    t = (dx + dy) / 8.0
                    c = ab.STEEL_HI if t < -0.45 else ab.STEEL if t < 0.1 else ab.STEEL_MID if t < 0.5 else ab.STEEL_LO
                    ab.px(im, cx + dx, 36 + dy, c)
        ab.rect(im, cx, 32, cx, 36, ab.BLK_LO)         # dial pointer
        ab.px(im, cx - 2, 34, (255, 255, 255, 255))
    # button row (red record, two grey)
    ab.rect(im, 9, 44, 13, 47, ab.RED)
    ab.rect(im, 9, 44, 13, 44, ab.RED_HI)
    ab.rect(im, 9, 47, 13, 47, ab.RED_LO)
    for x0 in (17, 24):
        ab.rect(im, x0, 44, x0 + 4, 47, ab.STEEL)
        ab.rect(im, x0, 44, x0 + 4, 44, ab.STEEL_HI)
        ab.rect(im, x0, 47, x0 + 4, 47, ab.STEEL_LO)
    # status lamp
    ab.rect(im, 30, 44, 33, 47, (96, 220, 110, 255))
    ab.rect(im, 30, 44, 31, 44, (200, 255, 200, 255))
    # probe lead hanging from the right side
    for y in range(30, 48):
        ab.px(im, 38, y, ab.BLK)
        ab.px(im, 39, y, ab.BLK_HI)
    for x in range(38, 42):
        ab.px(im, x, 48, ab.BLK)
    ab.rect(im, 41, 48, 42, 52, ab.STEEL)
    # wrist loop (rope) at the top
    for x in range(14, 25):
        ab.px(im, x, 2 if 16 <= x <= 22 else 3, (214, 170, 96, 255))
    ab.px(im, 13, 4, (214, 170, 96, 255))
    ab.px(im, 25, 4, (214, 170, 96, 255))
    ab.px(im, 14, 5, (170, 124, 64, 255))
    ab.px(im, 24, 5, (170, 124, 64, 255))
    return ab.trim(ab.outline(im), 0)


# ── soil moisture sensor: a two-prong probe stuck in a mound of soil, body with a lamp and a lead ──
SOIL_HI = (186, 138, 92, 255)
SOIL = (150, 104, 66, 255)
SOIL_LO = (108, 72, 46, 255)
BLUE = (70, 130, 206, 255)
BLUE_HI = (132, 184, 240, 255)
BLUE_LO = (40, 82, 152, 255)


def soil_sensor():
    im = ab.canvas(44, 60)
    # mound
    for y in range(43, 58):
        half = 3 + 19.0 * math.sqrt(max(0.0, (y - 43) / 14.0))
        for x in range(int(22 - half), int(22 + half) + 1):
            t = (y - 44) / 14.0 + (x - 22) / 60.0
            ab.px(im, x, y, SOIL_HI if t < 0.22 else SOIL if t < 0.6 else SOIL_LO)
    for (x, y) in ((10, 54), (30, 55), (18, 50), (27, 51), (34, 57), (8, 57)):
        ab.px(im, x, y, SOIL_LO)
        ab.px(im, x + 1, y, SOIL_HI)
    # two metal prongs going into the soil
    for x0 in (15, 27):
        ab.hbands(im, x0, x0 + 2, 36, 54, [ab.STEEL_HI] * 2 + [ab.STEEL] * 8 + [ab.STEEL_MID] * 8 + [ab.STEEL_LO] * 1)
    # body (blue case with a lighter lid)
    ab.hbands(im, 9, 34, 10, 36, [BLUE_HI, BLUE_HI] + [(96, 156, 224, 255)] * 6 + [BLUE] * 10 + [BLUE_LO] * 9)
    ab.rect(im, 9, 11, 9, 35, (120, 176, 236, 255))
    ab.rect(im, 34, 11, 34, 35, (30, 60, 116, 255))
    # sealed seam + gland
    ab.rect(im, 11, 28, 32, 28, BLUE_LO)
    ab.rect(im, 12, 29, 31, 29, (84, 140, 210, 255))
    # indicator: moisture bar of three cells (two lit blue-cyan, one dark) - symbols only, no text
    ab.rect(im, 12, 15, 31, 23, ab.BLK_LO)
    for i, lit in enumerate((True, True, False)):
        x0 = 14 + i * 6
        ab.rect(im, x0, 17, x0 + 3, 21, (110, 226, 236, 255) if lit else (52, 64, 78, 255))
        if lit:
            ab.rect(im, x0, 17, x0 + 3, 17, (214, 255, 255, 255))
    # lamp + lead out the top-right with a small loop
    ab.rect(im, 29, 12, 31, 13, (252, 220, 90, 255))
    for y in range(4, 10):
        ab.px(im, 30, y, ab.BLK)
        ab.px(im, 31, y, ab.BLK_HI)
    for x in range(30, 38):
        ab.px(im, x, 3, ab.BLK)
        ab.px(im, x, 4, ab.BLK_HI)
    ab.px(im, 38, 4, ab.BLK)
    ab.px(im, 38, 5, ab.BLK)
    # bottom steel collar where the prongs leave the body
    ab.rect(im, 13, 37, 31, 38, ab.STEEL_MID)
    ab.rect(im, 13, 37, 31, 37, ab.STEEL_HI)
    return ab.trim(ab.outline(im), 0)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--stage', required=True)
    ap.add_argument('--out', default=OUT_DEFAULT)
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    species(a.stage, a.out)
    recorder().save(os.path.join(a.out, 'andes_field_recorder.png'))
    soil_sensor().save(os.path.join(a.out, 'andes_soil_sensor.png'))
    print('wrote', len(os.listdir(a.out)), 'files to', a.out)


if __name__ == '__main__':
    main()
