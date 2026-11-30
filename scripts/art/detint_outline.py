# -*- coding: utf-8 -*-
"""Take the purple out of a sprite's outline, and its neighbour's off-cut out of its image.

    python scripts/art/detint_outline.py            # report
    python scripts/art/detint_outline.py --write

Review of 51c6d36, item 4: "fringe/specks on algae_sample,
surface_copper, mineral_deposit, yucca_fiber, hawk, scavenge_spot,
fire_hydrant, load_weight".

The earlier halo pass (peel_key_shadow.py --halo) removed the DARKEST
key residue: green 12 or less. What is left on these sprites is the
same residue one shade lighter. They were cut from a magenta sheet,
and where the dark outline met the key colour the two blended: the
outline is not dark brown, it is dark purple. On the hawk that is the
whole silhouette.

Two things are done, to the files named below and no others (never
the bikes: Zuzu's spokes are purple on purpose):

  1. OUTLINE  a purple pixel within three pixels of the sprite's edge
              keeps its brightness and takes a warm dark hue. Nothing
              is removed, so the silhouette does not change. A purple
              pixel deeper in is a gap in the drawing with the key
              showing through; it takes the same hue, and is made dark.
  2. OFF-CUT  a separate piece that touches the edge of the image is
              a slice of the next sprite on the sheet (load_weight has
              a strip of wood down its left side, scavenge_spot a strip
              along its top). It goes.
"""
import argparse
import colorsys
import os

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
FILES = [
    'public/assets/game/act1/items/algae_sample.png',
    'public/assets/game/act1/items/surface_copper.png',
    'public/assets/game/act1/items/mineral_deposit.png',
    'public/assets/game/act1/items/yucca_fiber.png',
    'public/assets/game/act1/animals/hawk.png',
    'public/assets/ecology/animals/hawk.png',
    'public/assets/game/act1/props/scavenge_spot.png',
    'public/assets/game/act1/props/fire_hydrant.png',
    'public/assets/game/act1/challenges/load_weight.png',
]
EIGHT = np.ones((3, 3), dtype=bool)
REACH = 3
PURPLE = (262.0, 345.0)          # degrees
MIN_SAT = 0.28
# The warm dark an outline takes: the hue and saturation of the dark
# browns these sprites are already outlined with elsewhere.
OUTLINE_HUE = 18.0
OUTLINE_SAT = 0.38
GAP_VALUE = 0.30


def purple(a):
    out = np.zeros(a.shape[:2], dtype=bool)
    for y, x in zip(*np.where(a[..., 3] > 20)):
        r, g, b = (int(v) / 255.0 for v in a[y, x, :3])
        h, s, _v = colorsys.rgb_to_hsv(r, g, b)
        out[y, x] = PURPLE[0] <= h * 360 <= PURPLE[1] and s >= MIN_SAT
    return out


def near_edge(solid):
    # Pad, so that the image border counts as an edge too.
    padded = np.pad(solid, REACH, constant_values=False)
    grown = ndi.binary_dilation(~padded, structure=EIGHT, iterations=REACH)
    return grown[REACH:-REACH, REACH:-REACH] & solid


def offcuts(solid):
    labels, count = ndi.label(solid, structure=EIGHT)
    if count < 2:
        return np.zeros_like(solid)
    sizes = ndi.sum(solid, labels, range(1, count + 1))
    main = int(np.argmax(sizes)) + 1
    edge = set(np.unique(np.concatenate(
        [labels[0], labels[-1], labels[:, 0], labels[:, -1]]))) - {0, main}
    return np.isin(labels, list(edge))


def clean(a):
    a = a.copy()
    solid = a[..., 3] > 20
    cut = offcuts(solid)
    a[cut] = 0
    solid &= ~cut
    violet = purple(a)
    rim = near_edge(solid)
    tint = violet & solid
    for y, x in zip(*np.where(tint)):
        value = max(int(v) for v in a[y, x, :3]) / 255.0
        if not rim[y, x]:
            # Deeper in, it is key colour showing through a gap in the
            # drawing (between the copper rocks, under the algae). A
            # gap is dark.
            value = min(value, GAP_VALUE)
        r, g, b = colorsys.hsv_to_rgb(OUTLINE_HUE / 360.0, OUTLINE_SAT, value)
        a[y, x, :3] = (round(r * 255), round(g * 255), round(b * 255))
    return a, int(tint.sum()), int(cut.sum())


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--write', action='store_true')
    args = ap.parse_args()
    for rel in FILES:
        if 'bike' in rel:
            raise SystemExit('never the bikes')
        path = os.path.join(REPO, rel)
        before = np.array(Image.open(path).convert('RGBA'))
        after, tinted, cut = clean(before)
        print('%-52s outline px recoloured %4d, off-cut px removed %4d'
              % (rel[len('public/assets/'):], tinted, cut))
        if args.write and (tinted or cut):
            Image.fromarray(after, 'RGBA').save(path)
    if not args.write:
        print('(report only; pass --write)')


if __name__ == '__main__':
    main()
