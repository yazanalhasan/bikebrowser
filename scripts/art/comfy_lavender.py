# -*- coding: utf-8 -*-
"""Desert lavender, redone from the owner's photo.

    python scripts/art/comfy_lavender.py --stage <dir> --seed N [N ...]   # generate + cut
    python scripts/art/comfy_lavender.py --stage <dir> --pick N --write   # promote one

Owner, 2026-11-28: "I've rejected the authored version. Redo it from my
photo: a dense silvery-green dome with many violet clusters and
brighter colours."

HOW THE PHOTO WAS USED. It was looked at, and what it shows is written
into the prompt below in words: one wide dome of a shrub, taller in
the middle, fine silvery grey-green foliage, and short violet flower
spikes all over it from top to skirt - dozens of them, not a few at
the tips - on bare sandy ground. The photo itself was not given to any
model, traced or sampled; the generation is prompts only, as the brief
requires. `reference_use` in the log says exactly that.

The background is asked for as SAND, not the usual grey: this plant is
silver-grey, and a grey ground cannot be keyed away from it.
"""
import argparse
import hashlib
import io
import json
import os
import time

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

import comfy_backdrop as cb

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
TARGET = os.path.join(REPO, 'public', 'assets', 'ecology', 'plants', 'desert_lavender.png')
STYLE = 'bbact1style_v2.safetensors'
SCALE = 8
SIZE = 128
COLOURS = 32
EIGHT = np.ones((3, 3), dtype=bool)
LEAF_LIFT = 1.28
FLOWER_LIFT = 1.18
ATLAS_PNG = os.path.join(REPO, 'public', 'assets', 'game', 'atlases', 'neighborhood.png')
ATLAS_JSON = os.path.join(REPO, 'public', 'assets', 'game', 'atlases', 'neighborhood.json')
ATLAS_FRAME = 'plant_desert_lavender_01'
ATLAS_BASELINE = 117            # the row the plant it replaces stood on, in its 160x120 cell

# The first wording (seeds 94001-94008, in the log) said "desert
# lavender shrub ... rounded dome": the model drew cactus-like balls of
# scales and a stone igloo. "Desert" and "dome" are the words that did
# it. These say what the plant LOOKS like in garden words the model
# knows - a flowering sage mound - which is what the photo shows.
TAIL = (', side view, the bush sits directly on bare ground, bright clear colours, the '
        'whole bush visible in the middle of the image with empty space all around it, '
        'plain flat pale sand coloured background, dark outline')
PROMPTS = {
    'sage': ('pixel art game sprite of one big fluffy flowering sage bush, a wide soft mound '
             'wider than it is tall, feathery silver grey-green leaves, many thin upright '
             'violet purple flower spikes poking out all over the bush from top to bottom'),
    'catmint': ('pixel art game sprite of one blooming catmint shrub, a wide low rounded '
                'mound, soft pale silvery green foliage, covered in dozens of small bright '
                'violet flower spikes'),
    'russian': ('pixel art game sprite of one russian sage shrub in full bloom, a wide '
                'rounded mound, pale silver stems and small silver-green leaves, a cloud of '
                'small bright violet purple flowers all over it'),
    # 'russian' gave the right bush - a wide silver mound (94031) - with
    # no flowers on it at all. Same bush, flowers stressed.
    'bloom': ('pixel art game sprite of one russian sage shrub in full bloom, a wide '
              'rounded mound, pale silver grey-green leaves, (the whole bush studded with '
              'many bright violet purple flower clusters:1.5), (purple flowers all over:1.3), '
              'silver and violet'),
}
PROMPT = PROMPTS['sage'] + TAIL
NEGATIVE = ('pot, potted plant, planter, vase, basket, tree, trunk, bare stems, sparse, '
            'tall grass, lavender field, rows, landscape, horizon, sky, second plant, '
            'rocks, person, text, border, frame, cropped, cut off, dull, grey flowers, '
            'pink, magenta, photo, realistic, blurry, watermark')
REFERENCE_USE = ('description-only: the owner supplied one photo of the plant; it was looked '
                 'at and described in the prompt in words. The photo was not given to any '
                 'model, traced, sampled or copied')


def generate(seed, stage, cards, variant='sage'):
    global PROMPT
    PROMPT = PROMPTS[variant] + TAIL
    cb.STYLE_LORA = STYLE
    graph = cb.workflow(PROMPT, 1024, 1024, seed, negative=NEGATIVE, style_weight=0.55,
                        pixel_weight=1.0)
    started = time.time()
    pid = cb.post('/prompt', {'prompt': graph})['prompt_id']
    while True:
        hist = cb.get('/history/%s' % pid)
        if pid in hist:
            break
        if time.time() - started > 600:
            raise SystemExit('no result after 10 minutes')
        time.sleep(2)
    images = [i for node in hist[pid]['outputs'].values() for i in node.get('images', [])]
    name = 'lavender_%d_raw.png' % seed
    with open(os.path.join(stage, name), 'wb') as fh:
        fh.write(cb.fetch_image(images[0]))
    entry = {
        'layer': 'desert_lavender', 'variant': variant, 'file': name, 'seed': seed, 'prompt': PROMPT,
        'negative_prompt': NEGATIVE, 'model': cb.CKPT, 'vae': cb.VAE,
        'loras': [{'name': STYLE, 'weight': 0.55}, {'name': cb.PIXEL_LORA, 'weight': 1.0}],
        'sampler': 'dpmpp_2m', 'scheduler': 'karras', 'steps': 30, 'cfg': 7.0,
        'resolution': '1024x1024', 'denoise': 1.0, 'init_image': None,
        'seconds': round(time.time() - started, 1), 'gpus_at_start': cards,
        'reference_use': REFERENCE_USE,
    }
    with io.open(os.path.join(stage, 'gen_log.jsonl'), 'a', encoding='utf-8') as fh:
        fh.write(json.dumps(entry) + chr(10))


def silver(rgb):
    """The foliage from teal to silvery sage. A grade; nothing is redrawn.

    The model's idea of "silver grey-green" leaves is a clear teal, and
    the plant in the owner's photo is silver with a little green in
    it. Leaf-coloured pixels (hue 130-205) lose half their colour, move
    toward green and brighten a little. The violet flowers are outside
    that arc and are not touched.
    """
    import colorsys
    out = rgb.copy()
    for y in range(rgb.shape[0]):
        for x in range(rgb.shape[1]):
            r, g, b = (int(v) / 255.0 for v in rgb[y, x])
            h, s, v = colorsys.rgb_to_hsv(r, g, b)
            deg = h * 360.0
            if 130.0 <= deg <= 205.0 and s > 0.08:
                deg = 118.0 + (deg - 130.0) * 0.35
                r2, g2, b2 = colorsys.hsv_to_rgb(deg / 360.0, s * 0.48, min(1.0, v * LEAF_LIFT))
                out[y, x] = (round(r2 * 255), round(g2 * 255), round(b2 * 255))
            elif 250.0 <= deg <= 330.0 and s > 0.2 and v > 0.35:
                # "Brighter": the flowers a clearer, lighter violet.
                r2, g2, b2 = colorsys.hsv_to_rgb(h, min(1.0, s * 1.05), min(1.0, v * FLOWER_LIFT))
                out[y, x] = (round(r2 * 255), round(g2 * 255), round(b2 * 255))
    return out


def keyish(a):
    """The residue test's own idea of "magenta-ish" (act1-no-key-residue)."""
    r, g, b = (a[..., i].astype(int) for i in range(3))
    return (a[..., 3] > 20) & (r > 120) & (b > 120) & (g < r - 40) & (g < b - 40)


def flowers(a):
    """Violet in clusters of three or more: the flowers."""
    k = keyish(a)
    labels, count = ndi.label(k, structure=EIGHT)
    if not count:
        return k
    sizes = ndi.sum(k, labels, range(1, count + 1))
    big = [i + 1 for i, n in enumerate(sizes) if n >= 3]
    return np.isin(labels, big)


def no_stray_violet(a):
    """A lone violet pixel or two is not a flower; it takes a leaf's colour.

    The residue test allows violet on this sprite's edge only where the
    flower mask says so, and the mask is clusters of three or more. A
    stray one would be read, rightly, as fringe.
    """
    a = a.copy()
    stray = keyish(a) & ~flowers(a)
    leaf = (a[..., 3] > 20) & ~keyish(a)
    for y, x in zip(*np.where(stray)):
        best = None
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                ny, nx = y + dy, x + dx
                if 0 <= ny < a.shape[0] and 0 <= nx < a.shape[1] and leaf[ny, nx]:
                    best = a[ny, nx, :3]
        if best is None:
            a[y, x] = 0
        else:
            a[y, x, :3] = best
    return a


def write_mask(a, path):
    mask = np.where(flowers(a), 255, 0).astype(np.uint8)
    Image.fromarray(np.dstack([mask, mask, mask, np.full_like(mask, 255)]), 'RGBA').save(path)
    return int((mask > 0).sum())


def cut(seed, stage, scale=SCALE, size=SIZE, tag=''):
    SCALE, SIZE = scale, size
    raw = np.array(Image.open(os.path.join(stage, 'lavender_%d_raw.png' % seed)).convert('RGB'))
    border = np.concatenate([raw[0], raw[-1], raw[:, 0], raw[:, -1]])
    bg = np.median(border, axis=0)
    near = np.abs(raw.astype(int) - bg).sum(axis=2) <= 22 * 3
    labels, _ = ndi.label(near, structure=EIGHT)
    edge = set(np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]])))
    edge.discard(0)
    c = SCALE // 2
    small = raw[c::SCALE, c::SCALE]
    solid = (~np.isin(labels, list(edge)))[c::SCALE, c::SCALE]
    # The model lays a soft shadow on the sand under the bush: sand,
    # only darker. It is not plant.
    f = small.astype(float)
    hue_like_bg = (np.abs(f / np.maximum(f.sum(axis=2, keepdims=True), 1)
                          - bg / bg.sum()).sum(axis=2) < 0.035)
    solid &= ~(hue_like_bg & (f.sum(axis=2) < bg.sum()))
    if SCALE == 8:
        solid = ndi.binary_opening(solid, structure=np.ones((2, 2), dtype=bool))
    labels, count = ndi.label(solid, structure=EIGHT)
    if not count:
        raise SystemExit('seed %d: nothing but background' % seed)
    sizes = ndi.sum(solid, labels, range(1, count + 1))
    solid = labels == (int(np.argmax(sizes)) + 1)
    solid = ndi.binary_fill_holes(solid)
    ys, xs = np.where(solid)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    rgb = Image.fromarray(silver(small[y0:y1, x0:x1]), 'RGB').quantize(
        colors=COLOURS, method=Image.MEDIANCUT, dither=Image.NONE).convert('RGB')
    part = np.dstack([np.array(rgb), np.where(solid[y0:y1, x0:x1], 255, 0).astype(np.uint8)])
    part[part[..., 3] == 0] = 0
    h, w = part.shape[:2]
    if w > SIZE - 4 or h > SIZE - 4:
        raise SystemExit('seed %d: the bush is %dx%d and does not fit %d' % (seed, w, h, SIZE))
    out = np.zeros((SIZE, SIZE, 4), dtype=np.uint8)
    ox, oy = (SIZE - w) // 2, SIZE - 3 - h          # centred, standing near the bottom
    out[oy:oy + h, ox:ox + w] = part
    out = no_stray_violet(out)
    path = os.path.join(stage, 'lavender_%d%s.png' % (seed, tag))
    Image.fromarray(out, 'RGBA').save(path)
    print('seed %d: bush %dx%d' % (seed, w, h))
    return path


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--stage', required=True)
    ap.add_argument('--seed', type=int, nargs='*', default=[])
    ap.add_argument('--pick', type=int)
    ap.add_argument('--variant', default='sage', choices=sorted(PROMPTS))
    ap.add_argument('--write', action='store_true')
    args = ap.parse_args()
    os.makedirs(args.stage, exist_ok=True)
    if args.seed:
        cards = cb.check_gpus()
        for seed in args.seed:
            generate(seed, args.stage, cards, args.variant)
            try:
                cut(seed, args.stage)
            except SystemExit as err:
                print(err)
    if args.pick:
        path = cut(args.pick, args.stage)
        print('sha256_16', hashlib.sha256(open(path, 'rb').read()).hexdigest()[:16])
        # The small one for the neighborhood atlas. The same painting
        # sampled at every second art pixel - no blending - which gives
        # a bush about the size of the one it replaces (60x46).
        small_path = cut(args.pick, args.stage, scale=16, size=64, tag='_small')
        print('small sha256_16', hashlib.sha256(open(small_path, 'rb').read()).hexdigest()[:16])
        if args.write:
            Image.open(path).save(TARGET)
            print('wrote', TARGET)
            meta = json.load(io.open(ATLAS_JSON, encoding='utf-8'))
            fr = meta['frames'][ATLAS_FRAME]['frame']
            atlas = Image.open(ATLAS_PNG).convert('RGBA')
            small = Image.open(small_path).convert('RGBA')
            small = small.crop(small.getbbox())
            atlas.paste((0, 0, 0, 0), (fr['x'], fr['y'], fr['x'] + fr['w'], fr['y'] + fr['h']))
            atlas.paste(small, (fr['x'] + (fr['w'] - small.width) // 2,
                                fr['y'] + ATLAS_BASELINE + 1 - small.height))
            atlas.save(ATLAS_PNG)
            fixtures = os.path.join(REPO, 'tests', 'fixtures')
            os.makedirs(fixtures, exist_ok=True)
            n = write_mask(np.array(Image.open(TARGET).convert('RGBA')),
                           os.path.join(fixtures, 'lavender-flowers-ecology.png'))
            cell = np.array(Image.open(ATLAS_PNG).convert('RGBA'))[
                fr['y']:fr['y'] + fr['h'], fr['x']:fr['x'] + fr['w']]
            m = write_mask(cell, os.path.join(fixtures, 'lavender-flowers-atlas.png'))
            print('flower masks: %d px (ecology), %d px (atlas frame)' % (n, m))
            print('wrote the %s frame of the neighborhood atlas (%dx%d)'
                  % (ATLAS_FRAME, small.width, small.height))


if __name__ == '__main__':
    main()
