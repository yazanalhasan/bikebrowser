# -*- coding: utf-8 -*-
"""Generate the Dry Wash sky, peaks and foothills in the v2 style.

    python scripts/art/comfy_backdrop_v2.py --stage <dir> [--layer sky] [--seed N ...]

Owner decision, 2026-11-28 (a): "REDO the sky, peaks and hills in the
newer (v2) style so the whole backdrop matches the ground and flat."
The ground tiles and the near flat were made with bbact1style_v2 at a
fine pixel size; the three layers behind them were still the first
pass - bbact1style_v1 at 0.9, with pixels three times the size.

Same rules as comfy_backdrop.py, which this borrows its graph and its
hardware gate from: prompts only, no reference image of any kind
reaches the model, one gen_log.jsonl line per image.

Each layer is generated as several candidate panels (one seed each).
One is chosen; backdrop_v2_pano.py continues it sideways into a
panorama and backdrop_v2_finish.py turns that into the layer.
"""
import argparse
import io
import json
import os
import time

import comfy_backdrop as cb

STYLE = 'bbact1style_v2.safetensors'
STYLE_WEIGHT = 0.5              # what the near flat used
PIXEL_WEIGHT = 1.0

NEG = ('photo, photograph, realistic, blurry, text, watermark, signature, people, '
       'person, animals, buildings, houses, roads, grid, tile, border, frame, ui, '
       'hud, logo, letters, magenta, hot pink, neon, sun disc, square, block, ')

LAYERS = {
    # First wording (seeds 71101-71104, in the log): "sonoran desert
    # sunset sky filling the whole image" came back every time as a
    # landscape - a third of the frame was desert floor, with a sun disc
    # on the horizon - and brown rather than red. This one asks for the
    # clouds themselves, seen looking up.
    'sky': {
        'prompt': ('pixel art, looking up at a vivid red and orange sunset sky, the '
                   'whole image is clouds and sky, long thin horizontal streaks of '
                   'glowing orange and gold cirrus cloud across a deep red-orange '
                   'sky, brighter gold and peach toward the bottom edge, fine '
                   'detailed pixel clouds, game background texture'),
        'negative': NEG + ('mountains, hills, ground, land, desert, plain, field, horizon, '
                           'horizon line, landscape, trees, cactus, sea, water, sun, '
                           'blue sky, daylight, brown, sepia, stars, '),
        'size': (1536, 1152),
        'seeds': [71111, 71112, 71113, 71114, 71115, 71116],
    },
    'peaks': {
        'prompt': ('pixel art, distant jagged granite mountain range at sunset seen '
                   'from far away across a desert, a long row of rocky summits, a '
                   'light dusting of snow on the highest ridges, warm red-brown and '
                   'rust rock lit orange by the low sun, dusky brown shadow side, '
                   'fine detailed pixel shading, plain flat pale peach sky above, '
                   'wide panorama game parallax layer'),
        'negative': NEG + ('cactus, saguaro, tree, foreground, close-up, clouds, purple, '
                           'violet, blue, lake, river, '),
        'size': (1536, 640),
        'seeds': [71201, 71202, 71203, 71204, 71205],
    },
    'foothills': {
        'prompt': ('pixel art, low rolling desert foothills at sunset seen from far '
                   'away, two overlapping gentle ridgelines of bare red-brown rock '
                   'and dry scrub, warm rust and sienna with darker brown folds, '
                   'fine detailed pixel shading, plain flat pale peach sky above, '
                   'wide panorama game parallax layer'),
        'negative': NEG + ('cactus, saguaro, tree, foreground, close-up, clouds, snow, '
                           'jagged peaks, purple, violet, blue, lake, river, '),
        'size': (1536, 640),
        'seeds': [71301, 71302, 71303, 71304, 71305],
    },
}


def generate(layer, seed, stage, cards):
    spec = LAYERS[layer]
    w, h = spec['size']
    cb.STYLE_LORA = STYLE
    graph = cb.workflow(spec['prompt'], w, h, seed, negative=spec['negative'],
                        style_weight=STYLE_WEIGHT, pixel_weight=PIXEL_WEIGHT)
    started = time.time()
    pid = cb.post('/prompt', {'prompt': graph})['prompt_id']
    while True:
        hist = cb.get('/history/%s' % pid)
        if pid in hist:
            break
        if time.time() - started > 900:
            raise SystemExit('%s %d: no result after 15 minutes' % (layer, seed))
        time.sleep(2)
    images = [i for node in hist[pid]['outputs'].values() for i in node.get('images', [])]
    if not images:
        raise SystemExit('%s %d: the graph produced no image' % (layer, seed))
    name = '%s_%d_raw.png' % (layer, seed)
    with open(os.path.join(stage, name), 'wb') as fh:
        fh.write(cb.fetch_image(images[0]))
    entry = {
        'layer': layer, 'file': name, 'seed': seed, 'prompt': spec['prompt'],
        'negative_prompt': spec['negative'], 'model': cb.CKPT, 'vae': cb.VAE,
        'loras': [{'name': STYLE, 'weight': STYLE_WEIGHT},
                  {'name': cb.PIXEL_LORA, 'weight': PIXEL_WEIGHT}],
        'sampler': 'dpmpp_2m', 'scheduler': 'karras', 'steps': 30, 'cfg': 7.0,
        'resolution': '%dx%d' % (w, h), 'seconds': round(time.time() - started, 1),
        'gpus_at_start': cards,
        'reference_use': 'none: prompts only; no image of any kind was given to the model',
    }
    with io.open(os.path.join(stage, 'gen_log.jsonl'), 'a', encoding='utf-8') as fh:
        fh.write(json.dumps(entry) + '\n')
    print('%s %d: %ss' % (layer, seed, entry['seconds']))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--stage', required=True)
    ap.add_argument('--layer', action='append')
    ap.add_argument('--seed', type=int, action='append')
    args = ap.parse_args()
    os.makedirs(args.stage, exist_ok=True)
    cards = cb.check_gpus()
    for layer in args.layer or list(LAYERS):
        for seed in args.seed or LAYERS[layer]['seeds']:
            generate(layer, seed, args.stage, cards)


if __name__ == '__main__':
    main()
