# -*- coding: utf-8 -*-
"""Cut the generated sprite sheets into the Dry Wash's loose pieces.

    python scripts/art/drywash_sprites_finish.py --stage <dir> --survey
    python scripts/art/drywash_sprites_finish.py --stage <dir>

The same step of the chain as drywash_ground_finish.py, for the things
that sit ON the ground: pebbles, small stones, dry twigs, the damp
patches that go in low spots.

    ComfyUI + LoRA  ->  key out the flat ground, nearest-neighbour
                        downscale, palette quantise  ->  TexturePacker

Nothing is drawn here. A sheet is keyed (flood fill from the border,
so a grey stone is not eaten by a grey background), split into its
separate shapes, and the shapes named in PICKS are brought down to the
art's pixel size and saved. `--survey` writes every shape with its
number so PICKS can be chosen by looking.

Clusters and patches are made by laying several of those same sprites
down together with a seeded generator - arrangement, not painting.
"""
import argparse
import json
import os
import random

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

SCALE = 8            # pixel-art-xl paints 8 raw pixels to the pixel
EIGHT = np.ones((3, 3), dtype=bool)

SHEETS = {
    'rocks': 'sheet_rocks_raw.png',
    'twigs': 'sheet_twigs_raw.png',
    'mud': 'sheet_puddles_raw.png',
}

# Tolerance for "this is still the flat background", per sheet.
# The pale stones are nearly the colour of the grey they sit on. At 26
# the flood walked in over the lit top of every one of them and left
# only the shadowed underside; 10 stops at the stone.
KEY_TOLERANCE = {'rocks': 10, 'twigs': 30, 'mud': 30, 'bush': 30}


def key_background(rgb, tol):
    """Alpha mask: everything the border flood cannot reach."""
    h, w = rgb.shape[:2]
    border = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]])
    bg = np.median(border, axis=0)
    near = np.abs(rgb.astype(int) - bg).sum(axis=2) <= tol * 3
    labels, _ = ndi.label(near, structure=EIGHT)
    edge_labels = set(np.unique(np.concatenate(
        [labels[0], labels[-1], labels[:, 0], labels[:, -1]])))
    edge_labels.discard(0)
    background = np.isin(labels, list(edge_labels))
    # A patch of background colour walled in by an outline is the
    # middle of a thing, not a hole in it.
    return ndi.binary_fill_holes(~background)


def shapes(path, tol):
    """Each separate thing on a sheet, at the art's pixel size, RGBA."""
    raw = np.array(Image.open(path).convert('RGB'))
    solid = key_background(raw, tol)
    # Down to pixel size first, so a shape is measured in the pixels
    # it will ship at. Nearest neighbour: the centre sample of each
    # 8x8 block, colour and mask alike.
    c = SCALE // 2
    small = raw[c::SCALE, c::SCALE]
    mask = solid[c::SCALE, c::SCALE]
    mask = ndi.binary_opening(mask, structure=np.ones((2, 2)))
    labels, count = ndi.label(mask, structure=EIGHT)
    out = []
    for i, box in enumerate(ndi.find_objects(labels), start=1):
        part = labels[box] == i
        if part.sum() < 6:
            continue
        rgba = np.zeros(part.shape + (4,), dtype=np.uint8)
        rgba[..., :3] = small[box]
        rgba[..., 3] = np.where(part, 255, 0)
        rgba[~part] = 0
        out.append({'box': box, 'img': rgba, 'area': int(part.sum())})
    # Reading order, so the numbers on the survey sheet are findable.
    out.sort(key=lambda s: (s['box'][0].start // 12, s['box'][1].start))
    return out


def survey(stage):
    for key, raw in SHEETS.items():
        found = shapes(os.path.join(stage, raw), KEY_TOLERANCE[key])
        zoom = 4
        cell = max(max(s['img'].shape[:2]) for s in found) * zoom + 14
        cols = 10
        rows = (len(found) + cols - 1) // cols
        sheet = Image.new('RGB', (cols * cell, rows * cell), (196, 160, 120))
        from PIL import ImageDraw
        draw = ImageDraw.Draw(sheet)
        for i, s in enumerate(found):
            im = Image.fromarray(s['img'], 'RGBA')
            im = im.resize((im.width * zoom, im.height * zoom), Image.NEAREST)
            x, y = (i % cols) * cell, (i // cols) * cell
            sheet.paste(im, (x + 2, y + 12), im)
            draw.text((x + 2, y), '%d %dx%d' % (i, s['img'].shape[1], s['img'].shape[0]),
                      fill=(0, 0, 0))
        sheet.save(os.path.join(stage, 'survey_%s.png' % key))
        print(key, len(found), 'shapes')


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--stage', required=True)
    ap.add_argument('--survey', action='store_true')
    args = ap.parse_args()
    if args.survey:
        survey(args.stage)
    else:
        from drywash_sprites_build import build
        build(args.stage, shapes, SHEETS, KEY_TOLERANCE)
