# -*- coding: utf-8 -*-
"""Turn the v2 panoramas into the Dry Wash sky, peaks and foothills.

    python scripts/art/backdrop_v2_finish.py --stage <dir> [--write]

Owner decisions of 2026-11-28:

  (a) "REDO the sky, peaks and hills in the newer (v2) style so the
      whole backdrop matches the ground and flat."
  (b) "ADD a little violet back (a subtle band near the top or
      horizon); keep the red-orange as the base."

Steps, per layer:

  1. DOWN   whole-number nearest-neighbour: 4x for the two mountain
            layers (the same as the near flat), 2x for the sky. Never
            a fractional fit - that is what made the old layers'
            pixels uneven.
  2. CROP   a window of the panorama as wide as the layer.
  3. CUT    the sky out of the mountain layers, column by column, and
            a straight line under them.
  4. VIOLET the sky only: a band of dusk between the clouds.
  5. LOCK   the shared 48-colour palette, with the near flat as it
            already ships (backdrop_finish.py does this part).
"""
import argparse
import colorsys
import io
import json
import os

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

import backdrop_finish as bf

# name: (downscale, width, left edge of the window, top row, bottom row)
# Rows are in the downscaled panorama. The bottom row is where the
# layer is cut straight; the layer in front hides that edge.
WINDOWS = {
    'sky': (2, 1408, 190, 0, 550),
    # 1100 wide, not the 946 of the layer it replaces. At 1280x720 the
    # camera is zoomed and its scroll is -189; a layer that follows a
    # quarter of that sits 142 px left of the world, so 946 px ended at
    # world x 804 and the range stopped dead in the sky, 96 px short of
    # the right-hand edge of the screen. 900 + 142 = 1042 is the least
    # that covers it.
    'peaks': (4, 1100, 26, 4, 140),
    'foothills': (4, 1056, 48, 22, 160),
}
SKY_HEIGHT = 720

# The violet band (b): "a subtle band near the top or horizon". It is
# near the horizon, just above the summits, because that is the only
# part of the sky both screens show. Rows of the finished 720-row sky,
# which the scene draws from world y -260:
#
#   a 390x844 phone shows the sky from about row 140 down;
#   a 1280x720 screen is zoomed and follows the player along the wash,
#   so it starts at about row 353 (world y 93);
#   the summits are at about row 410.
#
# Two earlier placements, rows 150-345 and 225-345, passed on the file
# and were measured on a desktop screen at 2.2% and 0.0%.
# A third, rows 335-430, was seen and was a slab: 61% of the sky a
# desktop shows. This one is 20 rows at full strength.
VIOLET_ROWS = (358, 376, 396, 414)      # fade in from, full from, full to, gone by
VIOLET_HUE = 266.0
# Dark pixels are open sky. So are RED ones: with darkness as the only
# rule the band existed on a phone and was a few specks along the top
# edge of a desktop screen, where the open sky is a bright red (2.2% of
# the sky on screen; the screen test said so).
VIOLET_MAX_VALUE = 0.60
VIOLET_RED_TO = 13.0
VIOLET_VALUE_CAP = 0.56                 # dusk, not lavender
VIOLET_PEAK = 0.70
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0


def down(layer, stage):
    scale, width, left, top, bottom = WINDOWS[layer]
    pano = Image.open(os.path.join(stage, '%s_pano.png' % layer)).convert('RGB')
    small = pano.resize((pano.width // scale, pano.height // scale), Image.NEAREST)
    if left + width > small.width:
        raise SystemExit('%s: the panorama is %d wide, the window needs %d'
                         % (layer, small.width, left + width))
    return np.array(small.crop((left, top, left + width, bottom)))


# What counts as sky when it is cut away. The old cutter walked down
# each column asking "is this darker than the sky?". These peaks have
# snow on them, which is brighter than any sky, and sunlit rock faces
# the same tan as the haze: taken a column at a time the summits came
# off and the ridges came out as a comb of spikes (both were tried).
#
# So the sky is FLOODED from the top edge instead, through pixels that
# could be sky: bright enough, and with colour in them (snow and
# granite are grey). A mountain is drawn with a dark outline, the flood
# stops at it, and a tan rock face inside the outline stays rock.
SKY = {
    'peaks': lambda luma, sat, row: (luma >= 100) & (sat >= 0.20),
    # The far mesas in the haze (luma about 107, washed out) are sky
    # here: half kept, they were a ragged fringe. The sunlit plain is
    # as bright but strongly coloured, and stays.
    # The top 20 rows are a band of dull orange cloud, the plain's own
    # colour; up there it can only be sky.
    'foothills': lambda luma, sat, row: (
        (luma >= 150) | ((luma >= 98) & ((sat < 0.47) | (row < 20)))),
}
FOUR = ndi.generate_binary_structure(2, 1)


def cut_sky(rgb, layer):
    """Alpha 0 wherever sky reaches from the top edge."""
    f = rgb.astype(float)
    luma = 0.299 * f[..., 0] + 0.587 * f[..., 1] + 0.114 * f[..., 2]
    mx = f.max(axis=2)
    sat = (mx - f.min(axis=2)) / np.maximum(mx, 1)
    row = np.arange(rgb.shape[0])[:, None]
    could = SKY[layer](luma, sat, row)
    labels, _ = ndi.label(could, structure=FOUR)
    top = set(np.unique(labels[0])) - {0}
    sky = np.isin(labels, list(top))
    # Land is what stands on the bottom edge. Anything else is a smudge
    # the model left hanging in the air.
    labels, _ = ndi.label(~sky, structure=FOUR)
    rooted = set(np.unique(labels[-1])) - {0}
    land = np.isin(labels, list(rooted))
    # And not hanging on by a thread: a wisp joined to a ridge by one or
    # two pixels goes too. Open the shape, keep what still stands on
    # the bottom, and grow that back to its own outline.
    core = ndi.binary_opening(land, structure=np.ones((3, 3), dtype=bool))
    labels, _ = ndi.label(core, structure=FOUR)
    rooted = set(np.unique(labels[-1])) - {0}
    core = np.isin(labels, list(rooted))
    land = ndi.binary_propagation(core, structure=FOUR, mask=land) & (
        ndi.binary_dilation(core, structure=np.ones((5, 5), dtype=bool)))
    alpha = np.where(land, 255, 0).astype(np.uint8)
    out = np.dstack([rgb, alpha])
    out[alpha == 0] = 0
    return out


def violet_weight(row):
    a, b, c, d = VIOLET_ROWS
    if row <= a or row >= d:
        return 0.0
    if row < b:
        return (row - a) / float(b - a)
    if row > c:
        return (d - row) / float(d - c)
    return 1.0


def violet_band(rgb):
    """Dusk between the clouds, in one band.

    Each pixel is either turned or left alone - an ordered dither
    decides which, more of them toward the middle of the band. Turning
    every pixel part of the way would walk the reds through magenta at
    the band's edges, which is the cast the last review removed.
    """
    out = rgb.copy()
    turned = 0
    for y in range(rgb.shape[0]):
        w = violet_weight(y) * VIOLET_PEAK
        if w <= 0:
            continue
        for x in range(rgb.shape[1]):
            if BAYER[y % 4, x % 4] >= w:
                continue
            r, g, b = (int(v) / 255.0 for v in rgb[y, x])
            h, s, v = colorsys.rgb_to_hsv(r, g, b)
            deg = h * 360.0
            # Sky, not cloud. Higher up the open sky is dark and the
            # clouds are bright; lower down both are bright and it is
            # the colour that tells them apart - the sky is red, the
            # cloud orange and gold.
            red = deg <= VIOLET_RED_TO or deg >= 340.0
            if not (v <= VIOLET_MAX_VALUE or red):
                continue
            r2, g2, b2 = colorsys.hsv_to_rgb(VIOLET_HUE / 360.0, s * 0.50,
                                             min(VIOLET_VALUE_CAP, v * 1.10))
            out[y, x] = (round(r2 * 255), round(g2 * 255), round(b2 * 255))
            turned += 1
    return out, turned


def build_sky(stage):
    art = down('sky', stage)
    # The art is the top of the image. Everything under it is behind
    # the hills, the flat and the ground at every screen size; it is
    # filled with the art's own last rows turned over, so that it is
    # sunset-coloured rather than empty if a layer in front ever moves.
    fill = SKY_HEIGHT - art.shape[0]
    full = np.concatenate([art, art[::-1][:fill]], axis=0)
    before = full
    full, turned = violet_band(full)
    build_sky.violet = [tuple(int(v) for v in px) for px in full[(full != before).any(axis=2)]]
    print('sky: %dx%d, %d px turned violet (%.1f%%)'
          % (full.shape[1], full.shape[0], turned, turned * 100.0 / (full.shape[0] * full.shape[1])))
    alpha = np.full(full.shape[:2] + (1,), 255, dtype=np.uint8)
    return Image.fromarray(np.concatenate([full, alpha], axis=2), 'RGBA')


VIOLET_COLOURS = 3


def quantise(pixels, count):
    strip = Image.new('RGB', (len(pixels), 1))
    strip.putdata(pixels)
    quant = strip.quantize(colors=count, method=Image.MEDIANCUT, dither=Image.NONE)
    return quant.getpalette()[:count * 3]


def palette(layers, violet):
    """backdrop_finish's shared palette, with places kept for the violet.

    Left to the median cut, the band is 3% of the sky and gets no
    colour of its own: every violet pixel snapped to the nearest thing
    in the palette, which was the granite grey of the peaks, and the
    first composite had grey smoke where the dusk should be.
    """
    assert sum(bf.SHARE.values()) <= bf.MAX_COLOURS
    turned = set(violet)
    pal = []
    for name, im in layers.items():
        opaque = [p[:3] for p in im.convert('RGBA').getdata() if p[3] > 0]
        if name == 'sky':
            rest = [p for p in opaque if p not in turned]
            pal += quantise(rest, bf.SHARE[name] - VIOLET_COLOURS)
            pal += quantise(violet, VIOLET_COLOURS)
        else:
            pal += quantise(opaque, bf.SHARE[name])
    return [min(max(v, bf.FLOOR), bf.CEIL) for v in pal]


# Things standing on a ridge that are not mountain, taken off by hand
# because no rule tells them from one: (first column, last column, the
# row the skyline is at there). Columns and rows of the finished layer.
#   peaks      the pale crag in the saddle between the two snowy
#              massifs - what was left of a smudge the model painted
#              there (owner, 2026-11-28: "remove the pale crag").
#   foothills  a puff of haze left on the horizon where a far mesa was
#              cut away, at the first join.
ERASE = {
    'peaks': [(636, 654, 92)],
    'foothills': [(186, 236, 71)],
}


def build_cut(layer, stage):
    rgba = cut_sky(down(layer, stage), layer)
    for x0, x1, skyline in ERASE.get(layer, []):
        rgba[:skyline, x0:x1 + 1] = 0
    img = bf.despeckle(Image.fromarray(rgba, 'RGBA'))
    clear = sum(1 for p in img.getdata() if p[3] == 0)
    print('%s: %dx%d, %d%% sky cut away'
          % (layer, img.width, img.height, clear * 100 // (img.width * img.height)))
    return img


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--stage', required=True)
    ap.add_argument('--write', action='store_true')
    args = ap.parse_args()

    fitted = {
        'sky': build_sky(args.stage),
        'peaks': build_cut('peaks', args.stage),
        'foothills': build_cut('foothills', args.stage),
        # The near flat, exactly as it was made for the last review.
        'flat': bf.warm(Image.open(
            os.path.join(args.stage, 'flat_stitched.png')).convert('RGBA'), 'flat'),
    }
    pal = palette(fitted, build_sky.violet)
    print('shared palette: %d colours'
          % len({tuple(pal[i:i + 3]) for i in range(0, len(pal), 3)}))
    for name, img in fitted.items():
        done = bf.apply_palette(img, pal)
        if args.write:
            done.save(os.path.join(args.stage, '%s.png' % name))
    if args.write:
        with io.open(os.path.join(args.stage, 'palette.json'), 'w', encoding='utf-8') as fh:
            json.dump({'colours': [pal[i:i + 3] for i in range(0, len(pal), 3)],
                       'max': bf.MAX_COLOURS, 'floor': bf.FLOOR, 'ceil': bf.CEIL}, fh, indent=1)
        print('wrote sky, peaks, foothills, flat and palette.json to the stage')
    else:
        print('(report only; pass --write)')


if __name__ == '__main__':
    main()
