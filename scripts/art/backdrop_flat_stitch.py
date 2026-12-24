# -*- coding: utf-8 -*-
"""Build the Dry Wash near flat (L3) from three generated panels.

    python scripts/art/backdrop_flat_stitch.py --stage <dir>

Review of 838f1fe and 51c6d36, brief section 3: the near flat that
shipped was one image stretched to 1186 px with a single giant saguaro
on it, a hard orange rectangle of sun-glow trapped behind the cactus,
and a hot pink ground band. "Blocky saguaro" and a good part of the
"magenta cast" were this one layer.

The brief allows a long layer to be "2-3 non-repeating panels stitched"
(3.2), and that is what this does:

  1. each panel comes down 4x by nearest neighbour - half the pixel
     size of the old layer, so a saguaro is a plant and not a tower of
     blocks;
  2. the sky and the far mountains each panel painted for itself are
     cut away: everything above the panel's own horizon goes, except
     what is plant-coloured AND rooted in the ground;
  3. the panels are lined up on their horizons and joined along a
     least-difference seam (the same graph cut the ground tiles use).

Prompts only went into the panels; nothing is drawn here.
"""
import argparse
import colorsys
import os

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

from drywash_ground_finish import graphcut

SCALE = 4
OVERLAP = 32
PANELS = ['flat_70205_raw.png', 'flat_70203_raw.png', 'flat_70204_raw.png']
EIGHT = np.ones((3, 3), dtype=bool)


def land_mask(rgb):
    """Sand or plant: a warm-to-green hue with real colour in it.

    The sky in these panels is a pale grey-green and the far range a
    grey-violet; both are low in saturation, and the range is the
    wrong hue as well.
    """
    h, w = rgb.shape[:2]
    out = np.zeros((h, w), dtype=bool)
    for y in range(h):
        for x in range(w):
            r, g, b = (int(v) for v in rgb[y, x])
            hue, sat, val = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            deg = hue * 360
            out[y, x] = 18 <= deg <= 125 and sat >= 0.24 and val < 0.86
    return out


def plant_mask(rgb):
    """Green and not pale: a cactus or a bush, not sunlit rock or cloud.

    Above the horizon the first version kept anything land-coloured,
    and the low sun had painted the far range and the cloud bellies
    exactly the colour of the sand. They came through as orange
    streaks hanging in the sky.
    """
    h, w = rgb.shape[:2]
    out = np.zeros((h, w), dtype=bool)
    for y in range(h):
        for x in range(w):
            r, g, b = (int(v) for v in rgb[y, x])
            hue, sat, val = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            out[y, x] = 52 <= hue * 360 <= 125 and sat >= 0.28 and val < 0.72
    return out


def horizon_row(land):
    """The first row that is nearly all land, and stays that way."""
    share = land.mean(axis=1)
    for y in range(len(share) - 4):
        if (share[y:y + 4] > 0.8).all():
            return y
    raise SystemExit('no horizon found in a panel')


def cut_panel(path):
    raw = Image.open(path).convert('RGB')
    small = raw.resize((raw.width // SCALE, raw.height // SCALE), Image.NEAREST)
    rgb = np.array(small)
    land = land_mask(rgb)
    hz = horizon_row(land)
    # Above the horizon, only what STANDS on the ground. Colour alone
    # cannot say: the low sun paints the far range and the cloud
    # bellies the colour of the sand (they came through as orange
    # streaks in the sky), and asking for green alone cut the sunlit
    # tops off the saguaros. Shape can: a cactus is taller than it is
    # wide and its foot is on the horizon; a lit ridge is a long low
    # streak.
    keep = np.zeros_like(land)
    keep[hz:] = True
    above = land.copy()
    above[hz:] = False
    labels, count = ndi.label(above, structure=EIGHT)
    for i, box in enumerate(ndi.find_objects(labels), start=1):
        rows, cols = box
        tall = rows.stop - rows.start
        wide = cols.stop - cols.start
        if rows.stop < hz:
            continue                      # floating: not rooted
        if tall < 4 or wide > tall * 1.6:
            continue                      # a streak or a smear
        keep |= labels == i
    rgba = np.dstack([rgb, np.where(keep, 255, 0).astype(np.uint8)])
    rgba[~keep] = 0
    return rgba, hz


def stitch(parts):
    """Panels side by side on a common horizon, seam-matched."""
    top = max(hz for _img, hz in parts)
    # As deep as the SHALLOWEST panel, so the bottom edge is flush and
    # no panel's own foreground shadow band is left as a stripe.
    below = min(img.shape[0] - hz for img, hz in parts) - 6
    parts = [(img[:hz + below], hz) for img, hz in parts]
    height = top + below
    placed = []
    for img, hz in parts:
        canvas = np.zeros((height, img.shape[1], 4), dtype=np.uint8)
        canvas[top - hz:top - hz + img.shape[0]] = img
        placed.append(canvas)

    out = placed[0]
    for nxt in placed[1:]:
        left = out[:, -OVERLAP:]
        right = nxt[:, :OVERLAP]
        # Compare what would be SEEN: transparent counts as one flat
        # key colour, so the cut also prefers to run where both panels
        # are sky.
        key = np.array([255, 0, 255])
        seen = lambda a: np.where(a[..., 3:4] > 0, a[..., :3], key)  # noqa: E731
        fa = np.zeros((height, OVERLAP), dtype=bool)
        fa[:, 0] = True
        fb = np.zeros((height, OVERLAP), dtype=bool)
        fb[:, -1] = True
        # graphcut returns pixels; run it on indices to carry alpha.
        pick = graphcut(seen(left), seen(right), fa, fb)
        from_left = (pick == seen(left)).all(axis=2)
        joined = np.where(from_left[..., None], left, right)
        out = np.concatenate([out[:, :-OVERLAP], joined, nxt[:, OVERLAP:]], axis=1)
    return out, top


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--stage', required=True)
    args = ap.parse_args()
    parts = [cut_panel(os.path.join(args.stage, p)) for p in PANELS]
    # Three paintings of the same desert are three slightly different
    # afternoons. Bring each panel's sand to the average of the three
    # (one gain per channel, a levels move) so the joins are not a step
    # in brightness.
    def sand_mean(img, hz):
        return img[hz + 4:, :, :3].reshape(-1, 3).astype(float).mean(axis=0)
    means = [sand_mean(img, hz) for img, hz in parts]
    target = np.mean(means, axis=0)
    matched = []
    for (img, hz), mean in zip(parts, means):
        out = img.copy()
        out[..., :3] = np.clip(img[..., :3].astype(float) * (target / mean), 0, 255).astype(np.uint8)
        out[img[..., 3] == 0] = 0
        matched.append((out, hz))
    parts = matched
    out, horizon = stitch(parts)
    # Trim empty rows above the tallest saguaro, leave 2 px of air.
    rows = np.where(out[..., 3].any(axis=1))[0]
    first = max(0, rows.min() - 2)
    out = out[first:]
    Image.fromarray(out, 'RGBA').save(os.path.join(args.stage, 'flat_stitched.png'))
    print('flat_stitched.png %dx%d, horizon at row %d, panels %s'
          % (out.shape[1], out.shape[0], horizon - first, PANELS))


if __name__ == '__main__':
    main()
