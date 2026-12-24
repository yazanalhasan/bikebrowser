# -*- coding: utf-8 -*-
"""Redraw the river fish, whole, with a forked tail.

    python scripts/art/comfy_fish.py --stage <dir> --seed N [N ...]      # generate + cut
    python scripts/art/comfy_fish.py --stage <dir> --pick N --write      # promote one

Owner, 2026-11-28: "Fish: redraw it with a properly forked tail rather
than outpainting it further." The fish that shipped was cut off at the
tail by the edge of its image; outpainting (eight seeds) only closed
the fin with an outline.

Prompts only, the same chain as the rest of the v2 art: sd_xl_base_1.0
+ bbact1style_v2 + pixel-art-xl, then key the grey ground, 8x nearest
downscale, keep the one largest shape, and lock it to 24 colours.

The game's fish swims with its head leading and the art must face
LEFT (SaltRiverScene flips it for the return leg). A candidate that
came out facing right is mirrored here, which is recorded.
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
TARGET = os.path.join(REPO, 'public', 'assets', 'game', 'act1', 'animals', 'fish.png')
STYLE = 'bbact1style_v2.safetensors'
# 8, the pixel size the model draws at. The fish comes out about 90 px
# long, twice the one it replaces: the model fills the frame however
# small a fish is asked for. Cutting it down 16x instead was tried and
# thrown away - it samples every second art pixel, and the fork of the
# tail, which is the point of the redraw, closed up into a dark block.
SCALE = 8
COLOURS = 24
EIGHT = np.ones((3, 3), dtype=bool)

PROMPT = ('pixel art game sprite of one small river trout, exact side view, facing left, '
          'olive green back with darker spots, pale silver belly, a deeply forked tail fin '
          'with two pointed lobes, one dorsal fin, small fins underneath, the whole fish '
          'small in the middle of the image with a lot of empty space all around it, plain '
          'flat medium grey background, dark outline')
NEGATIVE = ('cropped, cut off, two fish, school of fish, water, river, bubbles, plants, '
            'hook, fishing line, person, hand, text, border, frame, shadow, purple, magenta, '
            'photo, realistic, blurry, watermark, cartoon eyes, shark, goldfish')


def generate(seed, stage, cards):
    cb.STYLE_LORA = STYLE
    graph = cb.workflow(PROMPT, 1024, 1024, seed, negative=NEGATIVE, style_weight=0.6,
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
    name = 'fish_%d_raw.png' % seed
    with open(os.path.join(stage, name), 'wb') as fh:
        fh.write(cb.fetch_image(images[0]))
    entry = {
        'layer': 'fish', 'file': name, 'seed': seed, 'prompt': PROMPT,
        'negative_prompt': NEGATIVE, 'model': cb.CKPT, 'vae': cb.VAE,
        'loras': [{'name': STYLE, 'weight': 0.6}, {'name': cb.PIXEL_LORA, 'weight': 1.0}],
        'sampler': 'dpmpp_2m', 'scheduler': 'karras', 'steps': 30, 'cfg': 7.0,
        'resolution': '1024x1024', 'denoise': 1.0, 'init_image': None,
        'seconds': round(time.time() - started, 1), 'gpus_at_start': cards,
        'reference_use': 'none: prompts only; no image of any kind was given to the model',
    }
    with io.open(os.path.join(stage, 'gen_log.jsonl'), 'a', encoding='utf-8') as fh:
        fh.write(json.dumps(entry) + chr(10))


def cut(seed, stage, mirror=False):
    raw = np.array(Image.open(os.path.join(stage, 'fish_%d_raw.png' % seed)).convert('RGB'))
    border = np.concatenate([raw[0], raw[-1], raw[:, 0], raw[:, -1]])
    bg = np.median(border, axis=0)
    near = np.abs(raw.astype(int) - bg).sum(axis=2) <= 20 * 3
    labels, _ = ndi.label(near, structure=EIGHT)
    edge = set(np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]])))
    edge.discard(0)
    c = SCALE // 2
    small = raw[c::SCALE, c::SCALE]
    solid = (~np.isin(labels, list(edge)))[c::SCALE, c::SCALE]
    labels, count = ndi.label(solid, structure=EIGHT)
    if not count:
        raise SystemExit('seed %d: nothing but background' % seed)
    sizes = ndi.sum(solid, labels, range(1, count + 1))
    solid = labels == (int(np.argmax(sizes)) + 1)
    ys, xs = np.where(solid)
    y0, y1, x0, x1 = ys.min() - 1, ys.max() + 2, xs.min() - 1, xs.max() + 2
    rgb = Image.fromarray(small[y0:y1, x0:x1], 'RGB').quantize(
        colors=COLOURS, method=Image.MEDIANCUT, dither=Image.NONE).convert('RGB')
    out = np.dstack([np.array(rgb), np.where(solid[y0:y1, x0:x1], 255, 0).astype(np.uint8)])
    out[out[..., 3] == 0] = 0
    if mirror:
        out = out[:, ::-1]
    path = os.path.join(stage, 'fish_%d.png' % seed)
    Image.fromarray(out, 'RGBA').save(path)
    print('seed %d: %dx%d%s' % (seed, out.shape[1], out.shape[0], ' (mirrored)' if mirror else ''))
    return path


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--stage', required=True)
    ap.add_argument('--seed', type=int, nargs='*', default=[])
    ap.add_argument('--pick', type=int)
    ap.add_argument('--mirror', action='store_true', help='the picked fish faces right')
    ap.add_argument('--write', action='store_true')
    args = ap.parse_args()
    os.makedirs(args.stage, exist_ok=True)
    if args.seed:
        cards = cb.check_gpus()
        for seed in args.seed:
            generate(seed, args.stage, cards)
            cut(seed, args.stage)
    if args.pick:
        path = cut(args.pick, args.stage, args.mirror)
        print('sha256_16', hashlib.sha256(open(path, 'rb').read()).hexdigest()[:16])
        if args.write:
            Image.open(path).save(TARGET)
            print('wrote', TARGET)


if __name__ == '__main__':
    main()
