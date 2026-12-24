# -*- coding: utf-8 -*-
"""Finish the generated Dry Wash ground: downscale, grade, quantise, cut.

    python scripts/art/drywash_ground_finish.py --stage <dir>

The step between ComfyUI and Aseprite in the brief's chain (section 4.5):

    ComfyUI + LoRA  ->  nearest-neighbour downscale + palette quantise
                    ->  Aseprite (3-px edge ring)  ->  TexturePacker

What goes in is the raw 1024x1024 paintings in the staging folder.
What comes out, in <stage>/cut/, is eighteen 64x64 earth tiles and one
mud tile, on shared palettes, ready for drywash_ring.lua to copy the
edge ring from tile 0 into the others.

Nothing here draws. Every pixel in a tile comes from a generated
painting; this crops, scales, shifts colour, reduces the palette and
chooses WHERE one painting stops and another starts. The colour grade
is the "Krita levels" step: SDXL paints saturated orange clay, and the
brief asks for sun-baked tan that sits behind the characters, with
numbers for it.
"""
import argparse
import colorsys
import json
import os

import numpy as np
from PIL import Image
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import breadth_first_order, maximum_flow

TILE = 64

# Tile 0 is cut 12 px larger each way and folded back on itself along
# a least-difference seam, so its left edge continues its right edge
# and its top continues its bottom. Every other tile is then merged
# into the border of tile 0 along another least-difference seam, so
# all of them carry the same outer ring and the cracks join instead of
# stopping at a line 3 px in.
OVERLAP = 12
RING = 3

A = 'earth_cracks_raw.png'          # seed 81303
B = 'earth_plain_81307_raw.png'
C = 'earth_plain_81308_raw.png'
D = 'earth_plain_81309_raw.png'
# Quadrants, pulled in from the far edges so tile 0 has room to be cut
# larger for its fold.
Q = [(0, 0), (416, 0), (0, 416), (416, 416)]

# Twelve plain tiles, not four. The brief's own repetition test is "no
# 64x64 window more than three times on screen", the 1280x720 view
# shows 45 ground cells, and 70% of 45 is 31 plain cells - which four
# tiles cannot cover three at a time, with or without flips. (And a
# flipped tile does not butt against an unflipped one above it once
# the cracks are crisp: the shared ring's top row is mirrored and the
# bottom row it meets is not.) So: more paintings, no flips.
#
# name -> (raw file, x, y, source size). A source size of 512 is an 8x
# nearest-neighbour downscale: fine cracks, the plain ground. 256 is
# 4x: the same painting twice as large on screen, which is the brief's
# "heavier crack pattern" and stays in the same hand as the plain
# tiles because it IS the same painting.
CUTS = {}
for _i, (_raw, (_x, _y)) in enumerate([(r, q) for r in (A, B, C) for q in Q]):
    CUTS['drywash_plain_%d' % (_i + 1)] = (_raw, _x, _y, 512)
# Pebbles start as plain ground from a fourth painting; the pebble
# sprites are laid on in drywash_sprites_finish.py.
for _i, (_x, _y) in enumerate(Q):
    CUTS['drywash_pebbles_%d' % (_i + 1)] = (D, _x, _y, 512)
CUTS['drywash_cracks_1'] = (A, 120, 200, 256)
CUTS['drywash_cracks_2'] = (C, 620, 560, 256)
# Six mud tiles, for the same reason there are twelve plain ones: the
# wash floor is up to 80 px deep, a 64x64 window fits inside it, and
# one mud tile repeated across the screen put the same window there
# five times (the repetition test found it). Overlapping cuts of the
# one mud painting; each is merged into the border of mud tile 1.
MUD = 'mud_81412_raw.png'
for _i, (_x, _y) in enumerate([(0, 0), (416, 0), (0, 416), (416, 416),
                               (208, 208), (416, 208)]):
    CUTS['drywash_mud_%d' % (_i + 1)] = (MUD, _x, _y, 512)

FOLDED = ('drywash_plain_1', 'drywash_mud_1')

# Brief section 4.3, measured on the ground tiles.
TARGETS = {
    'mean_luma': (125, 165),
    'std_luma': (0, 22),
    'p5_luma': (70, 255),
    'p95_luma': (0, 205),
    'mean_hue_deg': (18, 38),
    'mean_sat': (0.25, 0.50),
}

GROUND_COLOURS = 14     # the earth tiles share these
MUD_COLOURS = 6


def luma(p):
    return 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2]


def grade(img, sat_scale, luma_centre, luma_gain, hue_shift=0.0):
    """Levels and saturation, per pixel. No blur, no resampling."""
    out = Image.new('RGB', img.size)
    src = img.load()
    dst = out.load()
    pixels = [src[x, y] for y in range(img.height) for x in range(img.width)]
    mean = sum(luma(p) for p in pixels) / len(pixels)
    for y in range(img.height):
        for x in range(img.width):
            r, g, b = src[x, y]
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            s = min(1.0, s * sat_scale)
            h = (h + hue_shift) % 1.0
            r2, g2, b2 = colorsys.hsv_to_rgb(h, s, v)
            # Pull contrast toward the mean, then move the mean.
            l0 = luma((r2 * 255, g2 * 255, b2 * 255))
            target = luma_centre + (l0 - mean) * luma_gain
            k = target / max(1.0, l0)
            dst[x, y] = tuple(max(0, min(255, int(round(c * 255 * k))))
                              for c in (r2, g2, b2))
    return out


def measure(images):
    lum, hue, sat = [], [], []
    for img in images:
        for p in img.getdata():
            lum.append(luma(p))
            h, s, _v = colorsys.rgb_to_hsv(p[0] / 255, p[1] / 255, p[2] / 255)
            hue.append(h * 360)
            sat.append(s)
    lum.sort()
    n = len(lum)
    mean = sum(lum) / n
    return {
        'mean_luma': round(mean, 1),
        'std_luma': round((sum((v - mean) ** 2 for v in lum) / n) ** 0.5, 1),
        'p5_luma': round(lum[int(n * 0.05)], 1),
        'p95_luma': round(lum[int(n * 0.95)], 1),
        'mean_hue_deg': round(sum(hue) / n, 1),
        'mean_sat': round(sum(sat) / n, 3),
    }


def shared_palette(images, colours):
    strip = Image.new('RGB', (TILE * len(images), TILE))
    for i, img in enumerate(images):
        strip.paste(img.crop((0, 0, TILE, TILE)), (i * TILE, 0))
    return strip.quantize(colors=colours, method=Image.MEDIANCUT, dither=Image.NONE)


def apply_palette(img, pal):
    return img.quantize(palette=pal, dither=Image.NONE).convert('RGB')


def graphcut(first, second, force_first, force_second):
    """Composite two same-size images along the cheapest seam.

    Texture graph cut (Kwatra et al.): a seam between neighbouring
    pixels p and q costs how different the two images are AT p and q,
    so the cut runs where they already agree - down the middle of a
    clay plate, or along a crack both happen to share. Pixels are
    taken whole from one image or the other; nothing is blended.
    """
    h, w = first.shape[:2]
    d = np.abs(first.astype(int) - second.astype(int)).sum(axis=2) + 1
    n = h * w
    src, snk = n, n + 1
    idx = np.arange(n).reshape(h, w)
    rows, cols, caps = [], [], []

    def link(p, q, c):
        rows.extend((int(p), int(q)))
        cols.extend((int(q), int(p)))
        caps.extend((int(c), int(c)))

    for y in range(h):
        for x in range(w):
            if x + 1 < w:
                link(idx[y, x], idx[y, x + 1], d[y, x] + d[y, x + 1])
            if y + 1 < h:
                link(idx[y, x], idx[y + 1, x], d[y, x] + d[y + 1, x])
    big = 10 ** 7
    for p in idx[force_first]:
        rows.append(src)
        cols.append(int(p))
        caps.append(big)
    for p in idx[force_second]:
        rows.append(int(p))
        cols.append(snk)
        caps.append(big)
    graph = csr_matrix((caps, (rows, cols)), shape=(n + 2, n + 2), dtype=np.int32)
    flow = maximum_flow(graph, src, snk).flow
    residual = (graph - flow).tocsr()
    residual.data = (residual.data > 0).astype(np.int32)
    residual.eliminate_zeros()
    reach = breadth_first_order(residual, src, return_predecessors=False)
    take_first = np.zeros(n + 2, dtype=bool)
    take_first[reach] = True
    mask = take_first[:n].reshape(h, w)
    return np.where(mask[..., None], first, second)


def make_wrapping(big):
    """A (64+OVERLAP) square cut, folded into a 64x64 tile that wraps."""
    # Left-right: the first OVERLAP columns may come from the columns
    # just past the right edge (which continue it) or from the tile's
    # own left side.
    own = big[:, :TILE]
    cont = np.concatenate([big[:, TILE:], big[:, OVERLAP:TILE]], axis=1)
    fa = np.zeros(own.shape[:2], dtype=bool)
    fa[:, OVERLAP:] = True
    fb = np.zeros(own.shape[:2], dtype=bool)
    fb[:, 0] = True
    wide = graphcut(own, cont, fa, fb)
    # Top-bottom, on the result.
    own = wide[:TILE]
    cont = np.concatenate([wide[TILE:], wide[OVERLAP:TILE]], axis=0)
    fa = np.zeros(own.shape[:2], dtype=bool)
    fa[OVERLAP:, :] = True
    fb = np.zeros(own.shape[:2], dtype=bool)
    fb[0, :] = True
    return graphcut(own, cont, fa, fb)


def into_ring(tile0, variant):
    """The middle of the variant inside the border of tile 0."""
    yy, xx = np.mgrid[0:TILE, 0:TILE]
    depth = np.minimum.reduce([xx, yy, TILE - 1 - xx, TILE - 1 - yy])
    return graphcut(tile0, variant, depth < RING, depth >= OVERLAP)


def to_image(arr):
    return Image.fromarray(arr.astype('uint8'), 'RGB')


# ── the sand-to-mud transition set (brief section 4.2) ──────────────
#
# Six strips each way, 64 wide and 32 tall. `sand_to_mud` has sand on
# top (the far bank) and mud below; `mud_to_sand` is the near bank.
# Every strip meets its neighbours at the same height with the same
# columns, so any one butts against any other, and the top and bottom
# rows are the plain tiles' own ring rows and the mud tile's own rows,
# so the strips butt against the fields above and below them.
#
# The boundary inside each strip is a seeded pixel-stepped path. The
# brief's border test sets the rules: 1-3 px steps, 6-14 px of
# amplitude, and no slope held for more than three steps - so no flat
# shelf longer than four pixels and no straight ramp.
STRIP_H = 32
STRIPS = 6


def step_path(rng):
    """One 64-px boundary profile, returning to height 0 at both ends."""
    for _ in range(20000):
        ys = [0]
        slopes = []
        while len(ys) < TILE:
            choices = [-3, -2, -1, 0, 0, 1, 2, 3]
            step = rng.choice(choices)
            # No slope more than three times running.
            if len(slopes) >= 3 and slopes[-1] == slopes[-2] == slopes[-3] == step:
                continue
            nxt = ys[-1] + step
            if abs(nxt) > 7:
                continue
            ys.append(nxt)
            slopes.append(step)
        span = max(ys) - min(ys)
        # Both ends step away from the shared height at once: two strips
        # side by side must not make a flat shelf across the join.
        if ys[-1] == 0 and 6 <= span <= 14 and abs(ys[1]) == 1 and abs(ys[-2]) == 1:
            return ys
    raise SystemExit('no boundary path found; loosen step_path')


def build_strip(sand, path, side, lip):
    """A 64x32 RGBA overlay: sand on one side of the path, nothing on the other.

    `side` is where the sand is. The lip rows are drawn at the path, on
    the wash side for the far bank (its shaded face) and at the top of
    the sand for the near bank (its sunlit edge).
    """
    out = np.zeros((STRIP_H, TILE, 4), dtype=np.uint8)
    base = STRIP_H // 2
    for x in range(TILE):
        edge = base + path[x]
        if side == 'above':
            out[:edge, x, :3] = sand[:edge, x]
            out[:edge, x, 3] = 255
            rows = range(edge, edge + len(lip))
        else:
            out[edge:, x, :3] = sand[edge:, x]
            out[edge:, x, 3] = 255
            rows = range(edge - 1, edge - 1 + len(lip))
        for row, colour in zip(rows, lip):
            if 0 <= row < STRIP_H:
                out[row, x, :3] = colour
                out[row, x, 3] = 255
    return Image.fromarray(out, 'RGBA')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--stage', required=True)
    args = ap.parse_args()
    out_dir = os.path.join(args.stage, 'cut')
    os.makedirs(out_dir, exist_ok=True)

    cut = {}
    for name, (raw, x, y, size) in CUTS.items():
        src = Image.open(os.path.join(args.stage, raw)).convert('RGB')
        scale = size // TILE
        extra = OVERLAP if name in FOLDED else 0
        span = size + extra * scale
        out = TILE + extra
        # Nearest neighbour, as the brief requires: one source pixel
        # per output pixel, no averaging.
        tile = src.crop((x, y, x + span, y + span)).resize((out, out), Image.NEAREST)
        if name.startswith('drywash_mud'):
            tile = grade(tile, sat_scale=0.78, luma_centre=112, luma_gain=0.8)
        else:
            # SDXL clay is salmon (hue 22). Six degrees toward yellow is tan.
            tile = grade(tile, sat_scale=0.70, luma_centre=150, luma_gain=0.62,
                         hue_shift=6 / 360)
        cut[name] = tile

    earth = [n for n in cut if not n.startswith('drywash_mud')]
    muds = [n for n in cut if n.startswith('drywash_mud')]
    pal = shared_palette([cut[n] for n in earth], GROUND_COLOURS)
    for n in earth:
        cut[n] = apply_palette(cut[n], pal)
    mud_pal = shared_palette([cut[n] for n in muds], MUD_COLOURS)
    for n in muds:
        cut[n] = apply_palette(cut[n], mud_pal)

    # Seams are cut AFTER the palette, so "how different are these two
    # pixels" is asked of the colours that will ship.
    tile0 = make_wrapping(np.array(cut['drywash_plain_1']))
    cut['drywash_plain_1'] = to_image(tile0)
    for n in earth:
        if n != 'drywash_plain_1':
            cut[n] = to_image(into_ring(tile0, np.array(cut[n])))
    # The mud is its own family with its own ring. It never butts
    # against the earth tiles: the bank strips lie over the join.
    mud0 = make_wrapping(np.array(cut['drywash_mud_1']))
    cut['drywash_mud_1'] = to_image(mud0)
    for n in muds:
        if n != 'drywash_mud_1':
            cut[n] = to_image(into_ring(mud0, np.array(cut[n])))

    # The bank strips, cut from the finished tiles. They are OVERLAYS:
    # sand and a lip, see-through where the wash floor shows, so any
    # mud tile can lie under any strip.
    import random
    rng = random.Random(4207)
    mud_cols = sorted({p for n in muds for p in cut[n].getdata()}, key=luma)
    earth_cols = sorted({p for n in earth for p in cut[n].getdata()}, key=luma)
    paths = {}
    for i in range(STRIPS):
        # Far bank: sand above, and the bank's shaded face (the two
        # darkest earth colours) where it drops to the wash floor.
        sand = np.array(cut['drywash_plain_%d' % (i + 2)])
        name = 'drywash_sand_to_mud_%d' % (i + 1)
        paths[name] = step_path(rng)
        cut[name] = build_strip(sand[:STRIP_H], paths[name], 'above',
                                [earth_cols[1], earth_cols[0]])
        # Near bank: the sunlit lip of the sand (its lightest colour)
        # where the ground comes back up, over one row of wet shadow.
        sand = np.array(cut['drywash_plain_%d' % (i + 7)])
        name = 'drywash_mud_to_sand_%d' % (i + 1)
        paths[name] = step_path(rng)
        cut[name] = build_strip(sand[STRIP_H:], paths[name], 'below',
                                [mud_cols[0], earth_cols[-1]])

    for name, img in cut.items():
        img.save(os.path.join(out_dir, name + '.png'))
    with open(os.path.join(out_dir, 'strip_paths.json'), 'w', encoding='utf-8') as fh:
        json.dump(paths, fh)

    tiles = [n for n in earth if '_to_' not in n]
    got = measure([cut[n] for n in tiles])
    colours = sorted({p for n in tiles for p in cut[n].getdata()})
    report = {
        'tiles': {n: {'raw': CUTS[n][0], 'crop': list(CUTS[n][1:3]),
                      'source_px': CUTS[n][3],
                      'downscale': '%dx nearest-neighbour' % (CUTS[n][3] // TILE)}
                  for n in CUTS},
        'ground_palette': ['#%02x%02x%02x' % c for c in colours],
        'measured_before_ring': got,
    }
    with open(os.path.join(out_dir, 'finish_report.json'), 'w', encoding='utf-8') as fh:
        json.dump(report, fh, indent=2)
    print(json.dumps(got))
    print(len(colours), 'ground colours,', len(tiles), 'earth tiles,', len(muds), 'mud tiles')
    bad = [k for k, (lo, hi) in TARGETS.items() if not lo <= got[k] <= hi]
    if bad:
        raise SystemExit('the tiles miss the palette targets of the brief: %s' % bad)


if __name__ == '__main__':
    main()
