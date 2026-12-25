# -*- coding: utf-8 -*-
"""Run the Act 1 measured purple/key-residue gates on the e-bike sprites.

    python scripts/art/ebike_gates.py            # measure every public/game/ebike/*.png (prints a table)
    python scripts/art/ebike_gates.py --json out.json
    python scripts/art/ebike_gates.py --files a.png b.png

It does not re-implement the gates: it calls the predicates of the Act 1 tools themselves.

    edge_purple   purple_edge_audit.edge_purple   Lab-hue purple within 3 px of the silhouette (detint_outline rule)
    ring_purple   lab_purple.ring_purple          Lab-hue purple on the 1-px outer ring
    keyish        dekey_fringe.is_keyish          bright magenta touching a transparent pixel (key residue)
    dark_violet   peel_key_shadow.dark_violet     dark violet touching transparency (key shadow)

Every number must be 0 for a prop. The bike's purple spokes are inside the rims, so they are not on
the silhouette; a sprite that has none of those four defects passes.
"""
import argparse
import glob
import json
import os
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import dekey_fringe as dk  # noqa: E402
import lab_purple as lp  # noqa: E402
import peel_key_shadow as pk  # noqa: E402
import purple_edge_audit as pea  # noqa: E402

REPO = os.path.abspath(os.path.join(HERE, '..', '..'))
EBIKE = os.path.join(REPO, 'public', 'game', 'ebike')


def outer(a):
    """The sprite with the see-through gaps INSIDE the silhouette (between the spokes) filled with dark: the outer ring only."""
    from scipy import ndimage as ndi
    solid = a[..., 3] > 20
    holes = ndi.binary_fill_holes(solid) & ~solid
    b = a.copy()
    b[holes] = (40, 30, 30, 255)
    return b


def measure(a, whole=False):
    if not whole:
        a = outer(a)
    solid = a[..., 3] > 20
    h, w = solid.shape
    padded = np.pad(solid, 1, constant_values=False)
    gap = np.zeros_like(solid)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            if dx or dy:
                gap |= ~padded[1 + dy:1 + dy + h, 1 + dx:1 + dx + w]
    r, g, b = (a[..., i].astype(int) for i in range(3))
    keyish = solid & gap & (r > 120) & (b > 120) & (g < r - 40) & (g < b - 40)
    dv = pk.dark_violet(a) & solid & gap
    return {
        'edge_purple': int(pea.edge_purple(a)),
        'ring_purple': int(lp.ring_purple(a)),
        'keyish': int(keyish.sum()),
        'dark_violet': int(dv.sum()),
    }


def clean_sprite(a, reach=3):
    """The Act 1 clean-ups, rim-only so the spokes survive: Lab-purple within each px of the silhouette (detint_outline) and
    bright-magenta key residue touching transparency (dekey_fringe) take a warm dark hue of the same brightness; dark violet touching
    transparency (peel_key_shadow) too. The silhouette never changes."""
    import colorsys
    a = a.copy()
    full = a.copy()
    a = outer(a)
    solid = a[..., 3] > 20
    near = ~pk_near_inside(solid, reach)
    rim_purple = (lp.purple(a) | pea.d.purple(a)) & near
    r, g, b = (a[..., i].astype(int) for i in range(3))
    padded = np.pad(solid, 1, constant_values=False)
    h, w = solid.shape
    gap = np.zeros_like(solid)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            if dx or dy:
                gap |= ~padded[1 + dy:1 + dy + h, 1 + dx:1 + dx + w]
    keyish = solid & gap & (r > 120) & (b > 120) & (g < r - 40) & (g < b - 40)
    bad = rim_purple | keyish | (pk.dark_violet(a) & solid & gap)
    for y, x in zip(*np.where(bad)):
        v = max(int(c) for c in a[y, x, :3]) / 255.0
        rr, gg, bb = colorsys.hsv_to_rgb(18.0 / 360.0, 0.38, max(v, 0.16))
        a[y, x, :3] = (round(rr * 255), round(gg * 255), round(bb * 255))
    full[bad, :3] = a[bad, :3]
    return full, int(bad.sum())


def pk_near_inside(solid, reach):
    from scipy import ndimage as ndi
    padded = np.pad(solid, reach, constant_values=False)
    grown = ndi.binary_dilation(~padded, structure=np.ones((3, 3), bool), iterations=reach)
    return ~(grown[reach:-reach, reach:-reach] & solid) | ~solid


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--raw', action='store_true', help='measure with the spoke gaps counted as transparency (what the Act 1 tools do on a bike)')
    ap.add_argument('--clean', action='store_true', help='rewrite the files with clean_sprite() first')
    ap.add_argument('--files', nargs='*')
    ap.add_argument('--json')
    args = ap.parse_args()
    files = args.files or sorted(glob.glob(os.path.join(EBIKE, '*.png')))
    out = {}
    print('%-28s %11s %11s %7s %11s' % ('sprite', 'edge_purple', 'ring_purple', 'keyish', 'dark_violet'))
    for f in files:
        a = np.array(Image.open(f).convert('RGBA'))
        if args.clean:
            a, n = clean_sprite(a)
            Image.fromarray(a).save(f)
        m = measure(a, args.raw)
        out[os.path.basename(f)] = m
        print('%-28s %11d %11d %7d %11d' % (os.path.basename(f), m['edge_purple'], m['ring_purple'], m['keyish'], m['dark_violet']))
    if args.json:
        with open(args.json, 'w') as fh:
            json.dump(out, fh, indent=1)
    return out


if __name__ == '__main__':
    main()
