# -*- coding: utf-8 -*-
"""Name the shapes cut from the sprite sheets, and arrange the clusters.

Called by drywash_sprites_finish.py. The numbers in PICKS are the
numbers printed on the survey sheets (survey_<sheet>.png in the staging
folder), chosen by looking: whole things only, nothing cut by the edge
of its sheet, no pots or baskets from the twig sheet.
"""
import json
import os
import random

import numpy as np
from PIL import Image

PICKS = {
    # Small enough to be a pebble on the ground.
    'pebble': ('rocks', [2, 8, 12, 15, 16, 17, 20, 23, 27, 28, 38, 41, 43, 44, 45, 39]),
    # Sun-bleached stones and darker river rocks.
    'stone': ('rocks', [11, 22, 34, 0, 14, 24, 19, 33, 42]),
    'twig': ('twigs', [1, 2, 3, 4, 5, 7, 12, 13]),
    # Damp patches for the low spots. Drawn at alpha <= 0.6 in game.
    'puddle': ('mud', [17, 22, 13, 14]),
    # Eroded dirt clumps for the foot of the banks.
    'clump': ('mud', [27, 28, 35, 36, 41, 44, 42, 24]),
}

# Colours per family after the quantise.
COLOURS = {'pebble': 10, 'stone': 12, 'twig': 8, 'puddle': 6, 'clump': 6}


def quantise(images, colours):
    """One palette for a family, applied without dithering."""
    strip_w = sum(im.shape[1] for im in images)
    strip_h = max(im.shape[0] for im in images)
    strip = Image.new('RGB', (strip_w, strip_h))
    opaque = []
    for im in images:
        opaque += [tuple(p[:3]) for p in im.reshape(-1, 4) if p[3]]
    # Only real pixels vote for the palette.
    flat = Image.new('RGB', (len(opaque), 1))
    flat.putdata(opaque)
    pal = flat.quantize(colors=colours, method=Image.MEDIANCUT, dither=Image.NONE)
    out = []
    for im in images:
        rgb = Image.fromarray(im[..., :3], 'RGB').quantize(
            palette=pal, dither=Image.NONE).convert('RGB')
        arr = np.dstack([np.array(rgb), im[..., 3]])
        arr[im[..., 3] == 0] = 0
        out.append(arr)
    return out


def lifted(sprite, floor=74):
    """The sprite with its darkest pixels raised to the ground's floor.

    A pebble LAID INTO a ground tile is ground, and the brief sets a
    floor for the ground layer: no pixel under luma 70, so nothing in
    it reads as a hole. The same pebble as a loose sprite keeps its
    dark outline.
    """
    out = sprite.copy()
    rgb = out[..., :3].astype(float)
    lum = 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]
    dark = (lum < floor) & (out[..., 3] > 0)
    # Toward a warm mid brown, not toward grey: a lifted outline should
    # still read as shadow on clay.
    target = np.array([124.0, 88.0, 62.0])
    k = np.clip((floor - lum) / floor, 0, 1)[..., None]
    mixed = rgb * (1 - k) + target * k
    mixed_l = 0.2126 * mixed[..., 0] + 0.7152 * mixed[..., 1] + 0.0722 * mixed[..., 2]
    scale = np.where(mixed_l < floor, floor / np.maximum(mixed_l, 1), 1.0)[..., None]
    out[..., :3] = np.where(dark[..., None], np.clip(mixed * scale, 0, 255), rgb).astype(np.uint8)
    return out


def paste(canvas, sprite, x, y):
    h, w = sprite.shape[:2]
    region = canvas[y:y + h, x:x + w]
    solid = sprite[..., 3] > 0
    region[solid] = sprite[solid]


def cluster(rng, sprites, count, box):
    """Several of the same sprites laid down together, back to front."""
    w, h = box
    canvas = np.zeros((h, w, 4), dtype=np.uint8)
    placed = []
    for _ in range(count * 30):
        if len(placed) == count:
            break
        s = rng.choice(sprites)
        sh, sw = s.shape[:2]
        if sw >= w or sh >= h:
            continue
        x = rng.randrange(0, w - sw)
        y = rng.randrange(0, h - sh)
        # Loose, not stacked: a pebble may touch another, not sit on it.
        if any(abs(x - px) < (sw + pw) * 0.45 and abs(y - py) < (sh + ph) * 0.45
               for px, py, pw, ph in placed):
            continue
        placed.append((x, y, sw, sh))
    for (x, y, sw, sh), s in sorted(
            zip(placed, [None] * len(placed)), key=lambda t: t[0][1]):
        pass
    # Draw in y order so nearer pebbles overlap farther ones.
    order = sorted(range(len(placed)), key=lambda i: placed[i][1] + placed[i][3])
    chosen = {}
    rng2 = random.Random(len(placed) * 977 + w)
    for i in order:
        x, y, sw, sh = placed[i]
        fits = [s for s in sprites if s.shape[1] == sw and s.shape[0] == sh]
        chosen[i] = rng2.choice(fits)
        paste(canvas, chosen[i], x, y)
    # Trim to what was drawn.
    ys, xs = np.where(canvas[..., 3] > 0)
    return canvas[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def build(stage, shapes, sheets, tolerance):
    out_dir = os.path.join(stage, 'sprites')
    os.makedirs(out_dir, exist_ok=True)
    found = {k: shapes(os.path.join(stage, raw), tolerance[k])
             for k, raw in sheets.items()}

    families = {}
    for family, (sheet, picks) in PICKS.items():
        imgs = [found[sheet][i]['img'] for i in picks]
        families[family] = quantise(imgs, COLOURS[family])

    written = {}

    def save(name, arr, source):
        Image.fromarray(arr, 'RGBA').save(os.path.join(out_dir, name + '.png'))
        written[name] = {'size': [int(arr.shape[1]), int(arr.shape[0])], **source}

    for family, imgs in families.items():
        sheet, picks = PICKS[family]
        for n, (img, pick) in enumerate(zip(imgs, picks), start=1):
            name = 'dw_%s_%02d' % (family, n)
            save(name, img, {'sheet': sheets[sheet], 'shape': pick,
                             'downscale': '8x nearest-neighbour'})

    # Clusters and gravel: arrangements of the pebbles above.
    rng = random.Random(51207)
    pebbles = families['pebble']
    tiny = [p for p in pebbles if p.shape[0] * p.shape[1] <= 60]
    for n in range(1, 5):
        save('dw_pebble_cluster_%02d' % n, cluster(rng, pebbles, rng.randint(3, 5), (30, 18)),
             {'arranged_from': 'dw_pebble_*', 'seed': 51207})
    for n in range(1, 4):
        save('dw_gravel_%02d' % n, cluster(rng, tiny, rng.randint(7, 10), (44, 22)),
             {'arranged_from': 'dw_pebble_* (the small ones)', 'seed': 51207})

    # The pebbles tiles: plain ground with pebbles lying on it. Kept
    # clear of the outer 6 px so the shared ring is untouched.
    cut = os.path.join(stage, 'cut')
    for n in range(1, 5):
        path = os.path.join(cut, 'drywash_pebbles_%d.png' % n)
        base_path = os.path.join(cut, 'drywash_pebbles_%d_base.png' % n)
        if not os.path.exists(base_path):
            Image.open(path).save(base_path)
        tile = np.dstack([np.array(Image.open(base_path).convert('RGB')),
                          np.full((64, 64), 255, dtype=np.uint8)])
        placed = []
        want = rng.randint(4, 6)
        for _ in range(400):
            if len(placed) == want:
                break
            s = rng.choice(pebbles)
            sh, sw = s.shape[:2]
            x = rng.randrange(6, 58 - sw)
            y = rng.randrange(6, 58 - sh)
            if any(abs(x - px) < 14 and abs(y - py) < 12 for px, py in placed):
                continue
            placed.append((x, y))
            paste(tile, lifted(s), x, y)
        Image.fromarray(tile[..., :3], 'RGB').save(path)
        written['drywash_pebbles_%d' % n] = {'pebbles_laid': len(placed)}

    with open(os.path.join(out_dir, 'sprites_report.json'), 'w', encoding='utf-8') as fh:
        json.dump(written, fh, indent=2)
    print(len(written), 'pieces written')
