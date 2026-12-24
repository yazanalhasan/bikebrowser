# -*- coding: utf-8 -*-
"""Recut Mr. Chen's parked bike with a clean alpha and a ground shadow.

    python scripts/art/recut_chen_bike.py            # report only
    python scripts/art/recut_chen_bike.py --write

Review of 838f1fe and 51c6d36, item 3: "the grey dithered slab under
both wheels is still in the frame (946 grey px)".

The bike was generated on a "plain grey background" and that
background was keyed out by flooding in from the edges. The flood
stopped at the tyres. Everything it could not reach - the grey showing
through the lower half of each wheel, and the strip of floor between
and under them, which the generator had shaded as a ground plane -
stayed in the frame as a slab.

It is two colours, and nothing on the bike is either of them:

    (109, 103, 99)   the floor
    (114, 128, 114)  the dither the quantiser laid over it

So this removes exactly those two colours from the frame, wherever
they are, and nothing else; then seats the bike on a small hard-edged
shadow under each wheel, in the colour the green bike beside it in the
same atlas already uses for its own.

The frame is edited in place in the atlas sheet. Its rectangle and
baseline do not move, so nothing that draws it changes.
"""
import argparse
import hashlib
import io
import json
import os

import numpy as np
from PIL import Image

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),
                                    '..', '..'))
ATLAS_PNG = os.path.join(REPO, 'public', 'assets', 'game', 'atlases', 'neighborhood.png')
ATLAS_JSON = os.path.join(REPO, 'public', 'assets', 'game', 'atlases', 'neighborhood.json')
FRAME = 'prop_mr_chen_bike'

SLAB = [(109, 103, 99), (114, 128, 114)]
# The green bike's own ground shadow, sampled from prop_flat_tire_bike.
SHADOW = (43, 36, 33)


def frame_rect():
    meta = json.loads(io.open(ATLAS_JSON, encoding='utf-8').read())
    frames = meta['frames']
    if isinstance(frames, list):
        frames = {f['filename']: f for f in frames}
    r = frames[FRAME]['frame']
    return r['x'], r['y'], r['w'], r['h']


def frame_sha(arr):
    """sha256 of the frame's RGBA bytes, row-major: the art, not the file."""
    return hashlib.sha256(np.ascontiguousarray(arr).tobytes()).hexdigest()


def wheel_feet(solid):
    """Where each wheel meets the ground: (centre x, bottom y), left and right."""
    ys, xs = np.where(solid)
    bottom = ys.max()
    mid = (xs.min() + xs.max()) // 2
    feet = []
    for lo, hi in ((xs.min(), mid), (mid + 1, xs.max())):
        col = [x for x in range(lo, hi + 1) if solid[bottom - 2:bottom + 1, x].any()]
        feet.append(((min(col) + max(col)) // 2, bottom))
    return feet


def recut(frame):
    out = frame.copy()
    rgb = out[..., :3]
    slab = np.zeros(out.shape[:2], dtype=bool)
    for colour in SLAB:
        slab |= (rgb == np.array(colour, dtype=np.uint8)).all(axis=2)
    slab &= out[..., 3] > 0
    out[slab] = 0

    # Taking the slab away strands a few of its neighbours: single
    # anti-aliased pixels that were neither bike nor floor. Anything
    # under four pixels that touches nothing goes with it.
    from scipy import ndimage as ndi
    labels, count = ndi.label(out[..., 3] > 20, structure=np.ones((3, 3)))
    sizes = ndi.sum(out[..., 3] > 20, labels, range(1, count + 1))
    specks = np.isin(labels, [i + 1 for i, n in enumerate(sizes) if n < 4])
    out[specks] = 0

    solid = out[..., 3] > 20
    drawn = 0
    for cx, by in wheel_feet(solid):
        # A flat ellipse, 30 wide and 5 tall, centred a pixel above the
        # tyre's lowest row so the wheel sits IN it and the whole of it
        # is inside the frame (the first cut put it two rows lower and
        # the frame edge sliced it flat). Hard edge, one colour: it is
        # pixel art, not a blur.
        for dy in range(-3, 2):
            y = by + dy
            if not 0 <= y < out.shape[0]:
                continue
            half = int(round(15 * (1 - ((dy + 1) / 2.6) ** 2) ** 0.5)) if abs(dy + 1) <= 2.6 else 0
            for x in range(cx - half, cx + half + 1):
                if 0 <= x < out.shape[1] and out[y, x, 3] == 0:
                    out[y, x] = (*SHADOW, 255)
                    drawn += 1
    return out, int(slab.sum()) + int(specks.sum()), drawn


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--write', action='store_true')
    args = ap.parse_args()
    x, y, w, h = frame_rect()
    sheet = np.array(Image.open(ATLAS_PNG).convert('RGBA'))
    before = sheet[y:y + h, x:x + w].copy()
    after, removed, drawn = recut(before)
    print('%s: %d slab px removed, %d shadow px drawn' % (FRAME, removed, drawn))
    print('frame sha256 before %s' % frame_sha(before))
    print('frame sha256 after  %s' % frame_sha(after))
    if args.write and (removed or drawn):
        sheet[y:y + h, x:x + w] = after
        Image.fromarray(sheet, 'RGBA').save(ATLAS_PNG)
        print('wrote', ATLAS_PNG)


if __name__ == '__main__':
    main()
