# -*- coding: utf-8 -*-
"""Icons for the four Andes e-bike upgrades (card #271): suspension, cargo rack, altitude battery, spoke reinforcement.

    python scripts/art/author_andes_upgrades.py [--out public/game/ebike-andes]

Authored in Pillow with the Build 2 icon method (author_ebike.py Canvas): 32x32, 1-px #2a1a14 outline, key light
from the top left, no text. Per upgrade three files: the icon (available), `_installed` (the icon with a green check
badge, bottom right) and `_locked` (the icon dimmed with a padlock badge). Deterministic, no model, no GPU.
"""
import argparse
import math
import os

import numpy as np
from PIL import Image

import author_ebike as ae

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OUT_DEFAULT = os.path.join(REPO, 'public', 'game', 'ebike-andes')
OL = ae.ICON_OUTLINE
STEEL = (176, 184, 196)
RED = (222, 70, 60)
GOLD = (246, 208, 68)
BLUE = (58, 126, 178)
BROWN = (160, 104, 56)


def suspension():
    """A telescoping shock fork: mount eyes top and bottom, a red coil spring, a steel piston."""
    cv = ae.Canvas(32, 32)
    cv.part(lambda d: d.ellipse([12, 1, 19, 8]), STEEL, outline=OL, hi=1.2, lo=0.75)
    cv.paint(lambda d: d.ellipse([14, 3, 17, 6]), (36, 42, 52))
    cv.part(lambda d: d.rectangle([13, 8, 18, 12]), (108, 116, 130), outline=OL, hi=1.2, lo=0.75)
    cv.part(lambda d: d.rectangle([13, 12, 18, 23]), (92, 100, 114), outline=OL, hi=1.1, lo=0.8)
    for i, y in enumerate((12, 15, 18, 21)):
        x0, x1 = (9, 22) if i % 2 == 0 else (10, 21)
        cv.part(lambda d, y=y, x0=x0, x1=x1: d.rounded_rectangle([x0, y, x1, y + 2], radius=1), RED, outline=OL, hi=1.3, lo=0.7)
    cv.part(lambda d: d.rectangle([14, 24, 17, 28]), STEEL, outline=OL, hi=1.2, lo=0.75)
    cv.part(lambda d: d.ellipse([12, 26, 19, 31]), (108, 116, 130), outline=OL, hi=1.2, lo=0.75)
    return cv.image()


def cargo_rack():
    """A rear rack: rails over a wheel arc, two struts, a wooden crate strapped on top."""
    cv = ae.Canvas(32, 32)
    cv.part(lambda d: d.pieslice([2, 14, 30, 42], 180, 360), (60, 66, 78), outline=OL, hi=1.15, lo=0.8)
    cv.part(lambda d: d.rectangle([5, 4, 26, 15]), BROWN, outline=OL, hi=1.25, lo=0.75)
    cv.paint(lambda d: d.line([(5, 9), (26, 9)], fill=255), (120, 74, 38))
    cv.paint(lambda d: d.line([(15, 5), (15, 14)], fill=255), (120, 74, 38))
    cv.part(lambda d: d.rectangle([3, 17, 28, 19]), STEEL, outline=OL, hi=1.2, lo=0.75)
    cv.part(lambda d: d.polygon([(6, 20), (8, 20), (12, 29), (10, 29)]), (108, 116, 130), outline=OL, hi=1.1, lo=0.8)
    cv.part(lambda d: d.polygon([(23, 20), (25, 20), (21, 29), (19, 29)]), (108, 116, 130), outline=OL, hi=1.1, lo=0.8)
    return cv.image()


def altitude_battery():
    """The shared battery shell with a snow-capped peak over the cells (thin air, less range)."""
    cv = ae.Canvas(32, 32)
    cv.part(lambda d: d.rectangle([3, 15, 25, 28]), BLUE, outline=OL, hi=1.25, lo=0.8)
    cv.part(lambda d: d.rectangle([26, 19, 28, 24]), (192, 198, 206), outline=OL)
    cv.paint(lambda d: d.rectangle([5, 17, 23, 26]), (30, 52, 70))
    for i in range(3):
        x = 6 + i * 6
        cv.paint(lambda d, x=x: d.rectangle([x, 18, x + 4, 25]), (92, 206, 108))
        cv.paint(lambda d, x=x: d.line([(x, 18), (x + 4, 18)], fill=255), (150, 234, 160))
    cv.part(lambda d: d.polygon([(2, 14), (11, 2), (20, 14)]), (118, 124, 138), outline=OL, hi=1.2, lo=0.8)
    cv.part(lambda d: d.polygon([(11, 2), (14, 7), (11, 6), (9, 8), (8, 6)]), (246, 248, 252), outline=OL, hi=1.0, lo=0.9)
    cv.part(lambda d: d.polygon([(15, 14), (22, 6), (30, 14)]), (98, 104, 118), outline=OL, hi=1.2, lo=0.8)
    return cv.image()


def spoke_reinforcement():
    """A wheel with thick golden cross-braced spokes and a bright rim band."""
    cv = ae.Canvas(32, 32)
    cx, cy = 16, 16
    cv.part(lambda d: d.ellipse([2, 2, 29, 29]), (60, 66, 78), outline=OL, hi=1.2, lo=0.8)
    cv.paint(lambda d: d.ellipse([4, 4, 27, 27]), (170, 176, 188))
    cv.paint(lambda d: d.ellipse([5, 5, 26, 26]), (40, 48, 60))
    spokes = []
    for i in range(8):
        a = i * math.pi / 4 + math.pi / 8
        spokes.append(((cx, cy), (cx + 10.5 * math.cos(a), cy + 10.5 * math.sin(a))))
    for p, q in spokes:
        cv.paint(lambda d, p=p, q=q: d.line([p, q], fill=255, width=2), GOLD)
    for i in range(8):
        a, b = i * math.pi / 4 + math.pi / 8, (i + 1) * math.pi / 4 + math.pi / 8
        p = (cx + 9.0 * math.cos(a), cy + 9.0 * math.sin(a))
        q = (cx + 9.0 * math.cos(b), cy + 9.0 * math.sin(b))
        cv.paint(lambda d, p=p, q=q: d.line([p, q], fill=255, width=1), (250, 236, 150))
    cv.part(lambda d: d.ellipse([12, 12, 19, 19]), (230, 232, 236), outline=OL, hi=1.05, lo=0.85)
    cv.paint(lambda d: d.ellipse([14, 14, 17, 17]), (60, 66, 78))
    return cv.image()


def badge_check():
    cv = ae.Canvas(32, 32)
    cv.part(lambda d: d.ellipse([20, 20, 30, 30]), (70, 178, 96), outline=OL, hi=1.25, lo=0.8)
    cv.paint(lambda d: d.line([(22, 25), (24, 27), (28, 22)], fill=255, width=2), (250, 252, 246))
    return cv.image()


def badge_lock():
    cv = ae.Canvas(32, 32)
    cv.part(lambda d: d.arc([22, 16, 29, 24], 180, 360, fill=255, width=2) or d.rectangle([22, 19, 23, 22]) or d.rectangle([28, 19, 29, 22]),
            (176, 184, 196), outline=OL, hi=1.1, lo=0.8)
    cv.part(lambda d: d.rectangle([20, 22, 31, 30]), GOLD, outline=OL, hi=1.2, lo=0.75)
    cv.paint(lambda d: d.rectangle([25, 24, 26, 27]), (60, 40, 20))
    return cv.image()


def dimmed(img):
    a = np.array(img).astype(float)
    grey = a[..., :3].mean(axis=2, keepdims=True)
    a[..., :3] = a[..., :3] * 0.15 + grey * 0.85
    keep = (np.abs(a[..., :3] - np.array([58, 35, 21])).sum(axis=2) < 12)
    a[..., :3] = np.where(keep[..., None], a[..., :3], a[..., :3] * 0.62 + 40)
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')


def over(base, badge):
    out = base.copy()
    out.alpha_composite(badge)
    return out


ICONS = {'suspension': suspension, 'cargo_rack': cargo_rack, 'altitude_battery': altitude_battery,
         'spoke_reinforcement': spoke_reinforcement}


def build():
    files = {}
    for name, fn in ICONS.items():
        base = fn()
        files['upgrade_%s' % name] = base
        files['upgrade_%s_installed' % name] = over(base, badge_check())
        files['upgrade_%s_locked' % name] = over(dimmed(base), badge_lock())
    return files


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default=OUT_DEFAULT)
    args = ap.parse_args()
    os.makedirs(args.out, exist_ok=True)
    for key, im in build().items():
        im.save(os.path.join(args.out, key + '.png'))
        print(key, im.size)


if __name__ == '__main__':
    main()
