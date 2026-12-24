# -*- coding: utf-8 -*-
"""Cut the outpainted mine cart down to a sprite.

    python scripts/art/finish_mine_cart.py --stage <dir> --seed N [--write]

The step after outpaint_mine_cart.py: key the grey ground the model
painted round the cart, bring the picture down 8x by nearest neighbour,
and put the ORIGINAL sprite's pixels back exactly where it had any, so
the only new pixels are the ones that were missing - the coupling at
the right-hand end and the bottoms of the wheels.

The new pixels are snapped to colours the cart already uses, so the
added iron is the same iron.
"""
import argparse
import hashlib
import os

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

from outpaint_mine_cart import CART, OFFSET, SCALE

EIGHT = np.ones((3, 3), dtype=bool)
TOLERANCE = 26


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--stage', required=True)
    ap.add_argument('--seed', type=int, required=True)
    ap.add_argument('--write', action='store_true')
    args = ap.parse_args()

    raw = np.array(Image.open(
        os.path.join(args.stage, 'outpaint_%d_raw.png' % args.seed)).convert('RGB'))
    old = np.array(Image.open(CART).convert('RGBA'))
    oh, ow = old.shape[:2]
    ox, oy = OFFSET

    # Background: whatever the flood from the border reaches at about
    # the border's own colour, at full resolution.
    border = np.concatenate([raw[0], raw[-1], raw[:, 0], raw[:, -1]])
    bg = np.median(border, axis=0)
    near = np.abs(raw.astype(int) - bg).sum(axis=2) <= TOLERANCE * 3
    labels, _ = ndi.label(near, structure=EIGHT)
    edge = set(np.unique(np.concatenate(
        [labels[0], labels[-1], labels[:, 0], labels[:, -1]])))
    edge.discard(0)
    solid_big = ~np.isin(labels, list(edge))

    c = SCALE // 2
    small = raw[c::SCALE, c::SCALE]
    solid = solid_big[c::SCALE, c::SCALE]
    # One shape: the cart. Anything else the model left lying about goes.
    labels, count = ndi.label(solid, structure=EIGHT)
    sizes = ndi.sum(solid, labels, range(1, count + 1))
    solid = labels == (int(np.argmax(sizes)) + 1)

    out = np.zeros(small.shape[:2] + (4,), dtype=np.uint8)
    out[..., :3] = small
    out[..., 3] = np.where(solid, 255, 0)

    # New pixels take the nearest colour the cart already has.
    palette = np.unique(old[old[..., 3] > 20][:, :3], axis=0).astype(int)
    was = np.zeros(solid.shape, dtype=bool)
    was[oy:oy + oh, ox:ox + ow] = old[..., 3] > 20
    new = solid & ~was
    for y, x in zip(*np.where(new)):
        d = np.abs(palette - out[y, x, :3].astype(int)).sum(axis=1)
        out[y, x, :3] = palette[int(np.argmin(d))]
    # The original, back exactly.
    region = out[oy:oy + oh, ox:ox + ow]
    keep = old[..., 3] > 20
    region[keep] = old[keep]
    out[~(solid | was)] = 0

    ys, xs = np.where(out[..., 3] > 0)
    pad = 2
    y0, y1 = max(0, ys.min() - pad), min(out.shape[0], ys.max() + 1 + pad)
    x0, x1 = max(0, xs.min() - pad), min(out.shape[1], xs.max() + 1 + pad)
    final = out[y0:y1, x0:x1]
    kept = int((keep).sum())
    added = int(new.sum())
    print('mine cart: %dx%d (was %dx%d), %d original px kept, %d new px'
          % (final.shape[1], final.shape[0], ow, oh, kept, added))
    preview = os.path.join(args.stage, 'mine_cart_final.png')
    Image.fromarray(final, 'RGBA').save(preview)
    print('sha256_16', hashlib.sha256(open(preview, 'rb').read()).hexdigest()[:16])
    if args.write:
        Image.fromarray(final, 'RGBA').save(CART)
        print('wrote', CART)


if __name__ == '__main__':
    main()
