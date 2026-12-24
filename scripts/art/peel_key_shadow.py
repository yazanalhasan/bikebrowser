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


# ── the halo pass ────────────────────────────────────────────────────
#
# Review of 51c6d36, item 5: 4,250 dark-magenta edge pixels across the
# art, pinned and not fixed. On everything but the mine cart it is a
# halo one pixel thick, so this pass is much narrower than `clean`:
#
#   * the colour test is the one the unit test counts by - green at or
#     under 12, red and blue both 40 or more and close together. That
#     is saturated dark magenta and nothing else: Jamilla's shorts (sheets formerly named lina_*)
#     (110, 70, 190) and the crystal are nowhere near it;
#   * at most two layers come off. A halo is one. A third layer would
#     mean it had started eating something that was drawn;
#   * nothing is dropped for being a separate shape. A sheet of sixteen
#     frames is sixteen separate shapes;
#   * every file is named. None of them is a bike, and in the two
#     atlases every frame with "bike" in its name is masked off: the
#     purple spokes sit between transparent gaps, so each of them is an
#     edge pixel in the key hue, and the owner has ruled they stay.
HALO_FILES = [
    'act1/animals/frog.png', 'act1/animals/hawk.png', 'act1/animals/heron.png',
    'act1/challenges/conductivity.png', 'act1/challenges/depth_marker.png',
    'act1/challenges/flow_rate.png', 'act1/challenges/food_chain.png',
    'act1/challenges/load_weight.png', 'act1/challenges/plant_ratio.png',
    'act1/challenges/thermometer.png', 'act1/challenges/water_math.png',
    'act1/characters/jamilla_idle.png', 'act1/characters/jamilla_walk.png',
    'act1/characters/mariam_idle.png', 'act1/characters/mariam_talk.png',
    'act1/characters/ramirez_idle.png', 'act1/characters/ramirez_talk.png',
    'act1/grounds/drywash_bank.png', 'act1/grounds/drywash_ground.png',
    'act1/grounds/saltriver_bank.png', 'act1/grounds/saltriver_water.png',
    'act1/items/agave_fiber.png', 'act1/items/algae_sample.png',
    'act1/items/deep_copper_ore.png', 'act1/items/microbial_sample_jar.png',
    'act1/items/mineral_deposit.png', 'act1/items/reed_fiber.png',
    'act1/items/surface_copper.png', 'act1/items/wire_spool.png',
    'act1/items/yucca_fiber.png', 'act1/plants/ponderosa_pine.png',
    'act1/props/bleachers.png', 'act1/props/clipboard.png',
    'act1/props/diving_board.png', 'act1/props/driftwood.png',
    'act1/props/hex_key_set.png', 'act1/props/lantern.png',
    'act1/props/living_basin.png', 'act1/props/multi_tool.png',
    'act1/props/old_crate.png', 'act1/props/parts_bin.png',
    'act1/props/pool_slide.png', 'act1/props/towel_rack.png',
    'atlases/neighborhood.png', 'atlases/zuzu.png',
]
HALO_LAYERS = 2
NEVER = ('zuzu_bike',)


def halo_colour(a):
    """Saturated dark magenta: exactly what act1-no-key-residue counts."""
    r, g, b = a[..., 0].astype(int), a[..., 1].astype(int), a[..., 2].astype(int)
    return (g <= 12) & (r >= 40) & (b >= 40) & (np.abs(r - b) <= 35)


def bike_mask(path, shape):
    """True over every atlas frame with "bike" in its name."""
    mask = np.zeros(shape, dtype=bool)
    meta_path = os.path.splitext(path)[0] + '.json'
    if not os.path.exists(meta_path):
        return mask
    import io
    import json
    frames = json.loads(io.open(meta_path, encoding='utf-8').read())['frames']
    if isinstance(frames, list):
        frames = {f['filename']: f for f in frames}
    for name, f in frames.items():
        if 'bike' in name:
            r = f['frame']
            mask[r['y']:r['y'] + r['h'], r['x']:r['x'] + r['w']] = True
    return mask


def peel_halo(a, keep_out):
    """Return (array, pixels peeled, layers used, pixels still there)."""
    a = a.copy()
    peeled = 0
    used = 0
    for _ in range(HALO_LAYERS):
        solid = a[..., 3] > 20
        # Off the canvas is not a gap, as in the test.
        edge = solid & ~ndi.binary_erosion(solid, structure=EIGHT, border_value=1)
        hit = edge & halo_colour(a) & ~keep_out
        if not hit.any():
            break
        peeled += int(hit.sum())
        used += 1
        a[hit] = 0
    solid = a[..., 3] > 20
    edge = solid & ~ndi.binary_erosion(solid, structure=EIGHT, border_value=1)
    left = int((edge & halo_colour(a) & ~keep_out).sum())
    return a, peeled, used, left


def halo(write):
    game = os.path.join(REPO, 'public', 'assets', 'game')
    total = left_total = 0
    for rel in HALO_FILES:
        if any(n in rel for n in NEVER):
            raise SystemExit('%s is a bike; it is never peeled' % rel)
        path = os.path.join(game, rel)
        src = np.array(Image.open(path).convert('RGBA'))
        out, peeled, layers, left = peel_halo(src, bike_mask(path, src.shape[:2]))
        total += peeled
        left_total += left
        if peeled or left:
            print('%-44s %4d peeled in %d layer(s), %d left' % (rel, peeled, layers, left))
        if write and peeled:
            Image.fromarray(out, 'RGBA').save(path)
    print('total: %d peeled, %d left under the two-layer limit' % (total, left_total))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--write', action='store_true')
    ap.add_argument('--halo', action='store_true',
                    help='the one-pixel halo pass over HALO_FILES')
    args = ap.parse_args()
    if args.halo:
        halo(args.write)
        return
    for rel in FILES:
        path = os.path.join(REPO, rel)
        src = np.array(Image.open(path).convert('RGBA'))
        out, dropped, peeled = clean(src)
        print(f'{rel}: {dropped} sliver px dropped, {peeled} dark-violet px peeled')
        if args.write and (dropped or peeled):
            Image.fromarray(out, 'RGBA').save(path)


if __name__ == '__main__':
    main()
