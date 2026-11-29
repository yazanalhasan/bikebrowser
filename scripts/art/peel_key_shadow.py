# -*- coding: utf-8 -*-
"""Peel dark key residue off a sprite, and drop stray slivers.

Review of 838f1fe, the Copper Mine screenshot: the mine cart has a
purple band under its wheels and a sliver of some other object down
its left edge.

dekey_fringe.py cannot see this. It looks for BRIGHT magenta (red and
blue over 120), and this residue is dark: where the keyed magenta
background met the cart's own drop shadow, the keyer left pixels like
(51, 0, 63) and (57, 1, 71) - the key hue at a third of its value. And
it is not one pixel thick, so recolouring each from its neighbours
(what dekey_fringe does) would smear a band of mud under the wheels.

So this PEELS: any dark-violet pixel touching transparency becomes
transparent, repeated until none is left. A band comes off layer by
layer; a violet pixel walled in by drawn pixels is never reached.

It also keeps only the largest connected shape. The cart was cut from
a sheet a few pixels too wide and brought the edge of its neighbour
with it.

Files are named explicitly. This is not safe to run over all the art:
the bike's purple spokes sit between transparent gaps, so every one of
them "touches transparency", and the owner has ruled they stay.

    python scripts/art/peel_key_shadow.py            # report only
    python scripts/art/peel_key_shadow.py --write
"""
import argparse
import os

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),
                                    '..', '..'))

FILES = [
    'public/assets/game/act1/props/mine_cart.png',
]

EIGHT = np.ones((3, 3), dtype=bool)


def dark_violet(a):
    """The key hue, dark: green well under red and blue, which are close."""
    r, g, b = a[..., 0].astype(int), a[..., 1].astype(int), a[..., 2].astype(int)
    return (g < r - 25) & (g < b - 25) & (b >= r - 35)


def clean(a):
    """Return (cleaned array, slivers dropped, pixels peeled)."""
    a = a.copy()
    solid = a[..., 3] > 20

    labels, count = ndi.label(solid, structure=EIGHT)
    dropped = 0
    if count > 1:
        sizes = ndi.sum(solid, labels, range(1, count + 1))
        keep = int(np.argmax(sizes)) + 1
        stray = solid & (labels != keep)
        dropped = int(stray.sum())
        a[stray] = 0
        solid = a[..., 3] > 20

    peeled = 0
    while True:
        edge = solid & ~ndi.binary_erosion(solid, structure=EIGHT, border_value=1)
        hit = edge & dark_violet(a)
        if not hit.any():
            break
        peeled += int(hit.sum())
        a[hit] = 0
        solid = a[..., 3] > 20
    return a, dropped, peeled


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--write', action='store_true')
    args = ap.parse_args()
    for rel in FILES:
        path = os.path.join(REPO, rel)
        src = np.array(Image.open(path).convert('RGBA'))
        out, dropped, peeled = clean(src)
        print(f'{rel}: {dropped} sliver px dropped, {peeled} dark-violet px peeled')
        if args.write and (dropped or peeled):
            Image.fromarray(out, 'RGBA').save(path)


if __name__ == '__main__':
    main()
