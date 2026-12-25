# -*- coding: utf-8 -*-
"""Act 2 Build 2 (e-bike) prop art, generated with the Act 1 chain.

    python scripts/art/comfy_ebike.py --stage <dir> --key ebike_frame --seed 1 2 3
    python scripts/art/comfy_ebike.py --stage <dir> --key ebike_frame --pick 2 --write

Same recipe as the rest of the v2 Act 1 art (comfy_fish.py): prompts only,
sd_xl_base_1.0 + bbact1style_v2 + pixel-art-xl + sdxl_vae, flat grey ground
keyed off, 8x centre-sample downscale, largest shape kept, palette locked,
a 1-px warm-brown (#2a1a14) outline guaranteed on the silhouette, then fitted
to the slot's max_px with a nearest-neighbour step if it is bigger.
No image of any kind is ever given to the model. ComfyUI must be running on
GPU1 only (CUDA_VISIBLE_DEVICES=1); check_gpus() aborts if a card is >80% full.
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
OUT_DIR = os.path.join(REPO, 'public', 'game', 'ebike')
STYLE = 'bbact1style_v2.safetensors'
SCALE = 8
COLOURS = 32
LIFT_S = 1.18
LIFT_G = 0.85
OUTLINE = (0x2a, 0x1a, 0x14)
EIGHT = np.ones((3, 3), dtype=bool)

TAIL = (', pixel art game sprite, 16-bit SNES era, one single object centred in the image with '
        'a lot of empty space all around it, plain flat medium grey background, 1 pixel dark '
        'warm brown outline, soft light from the top left, three-quarter top-down view, '
        'bright warm saturated workshop palette')
NEG = ('cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, '
       'border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, '
       'floor, table, multiple objects, background scenery, ')

# maxPx are the plan's assumed caps (see handoff status/B-requests.md).
SPECS = {
    'ebike_frame': dict(max_px=128, neg='wheels, tyres, spokes, rims, handlebar, saddle, pedals, ', prompt=(
        'a bare bicycle frame with no wheels and no parts fitted, olive green painted steel '
        'tubes, a wide flat mounting bay on the down tube, rear dropouts, seat tube, head '
        'tube with empty fork mount, exact side view')),
    'ebike_motor_hub': dict(max_px=96, neg='stand, truing stand, legs, whole bicycle, frame, fork, ', prompt=(
        'one bicycle wheel seen from the side with a very large dark grey hub motor drum '
        'in the centre with copper winding showing, thin purple wheel spokes, black tyre')),    'ebike_battery_pack': dict(max_px=64,
        neg='handheld game console, phone, remote control, screen, buttons, d-pad, ',
        prompt=(
        'one long slim lithium battery pack for an electric bicycle, a solid rectangular '
        'block of dark blue-grey plastic with rounded corners, a black carry handle loop on '
        'top, a metal key lock and bright gold metal contact pins on one end, a thin '
        'strip of tiny green light dots along the side, plain featureless case')),
    'ebike_controller': dict(max_px=48, neg='buttons, d-pad, game console, keypad, display screen, amplifier, knobs, circuit board, ', prompt=(
        'one small black plastic electronics box, smooth rounded rectangle, with a row of '
        'silver heatsink ridges along the top and three short coloured cables, red black '
        'and yellow, with plugs coming out of one end')),    'ebike_charger': dict(max_px=56, neg='game console, buttons, d-pad, screen, ', prompt=(
        'one battery charger brick, boxy charcoal grey plastic case with a green glowing '
        'status light, a coiled black cable ending in a round barrel plug, and a two-pin '
        'wall plug on the other cable')),
    'ebike_display': dict(max_px=40, prompt=(
        'one small bicycle handlebar display unit, rounded dark grey plastic body with a '
        'teal glowing screen showing only abstract bars, three small round buttons below, '
        'a short clamp bracket at the back, no text')),
    'ebike_wiring_loom': dict(max_px=64, prompt=(
        'one neat coiled bundle of insulated wires, red black blue yellow and green, '
        'wrapped with black tape, with small plastic plug connectors at both ends')),
    'ebike_workbench_overlay': dict(max_px=192, prompt=(
        'a sturdy wooden workbench seen from the front, tidy top with a few hand tools, a '
        'screwdriver, pliers, a multimeter with two probes and a small parts tray, an empty '
        'clear space in the middle of the bench top, drawers underneath')),
    'ebike_complete_side': dict(max_px=160, neg='rider, person, stand, ', prompt=(
        'one electric bicycle, side view, olive green frame, black tyres, round purple '
        'wheel spokes, a chunky blue-grey battery box mounted on the down tube, a big dark '
        'motor in the rear wheel hub, a small teal display on the handlebar, brown saddle')),}


def generate(key, seed, stage, cards):
    spec = SPECS[key]
    cb.STYLE_LORA = STYLE
    prompt = spec['prompt'] + TAIL
    negative = NEG + spec.get('neg', '')
    graph = cb.workflow(prompt, 1024, 1024, seed, negative=negative, style_weight=0.6,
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
    name = '%s_%d_raw.png' % (key, seed)
    with open(os.path.join(stage, name), 'wb') as fh:
        fh.write(cb.fetch_image(images[0]))
    entry = {
        'key': key, 'file': name, 'seed': seed, 'prompt': prompt,
        'negative_prompt': negative, 'model': cb.CKPT, 'vae': cb.VAE,
        'loras': [{'name': STYLE, 'weight': 0.6}, {'name': cb.PIXEL_LORA, 'weight': 1.0}],
        'sampler': 'dpmpp_2m', 'scheduler': 'karras', 'steps': 30, 'cfg': 7.0,
        'resolution': '1024x1024', 'denoise': 1.0, 'init_image': None,
        'seconds': round(time.time() - started, 1), 'gpu_index': 1,
        'gpus_at_start': cards, 'date': time.strftime('%Y-%m-%d'),
        'reference_use': 'none: prompts only; no image of any kind was given to the model',
    }
    with io.open(os.path.join(stage, 'gen_log.jsonl'), 'a', encoding='utf-8') as fh:
        fh.write(json.dumps(entry) + chr(10))


def lift(img):
    """The model draws a little dark and muddy next to the Act 1 props: lift value and
    saturation slightly (same for every asset, recorded in the docs)."""
    hsv = np.array(img.convert('HSV')).astype(float)
    hsv[..., 1] = np.clip(hsv[..., 1] * LIFT_S, 0, 255)
    hsv[..., 2] = np.clip(255 * (hsv[..., 2] / 255.0) ** LIFT_G, 0, 255)
    return Image.fromarray(hsv.astype(np.uint8), 'HSV').convert('RGB')


def cut(key, seed, stage):
    spec = SPECS[key]
    raw = np.array(Image.open(os.path.join(stage, '%s_%d_raw.png' % (key, seed))).convert('RGB'))
    border = np.concatenate([raw[0], raw[-1], raw[:, 0], raw[:, -1]])
    bg = np.median(border, axis=0)
    diff = np.abs(raw.astype(int) - bg).sum(axis=2)
    grey = (raw.max(axis=2).astype(int) - raw.min(axis=2).astype(int)) < 28
    # flat ground plus the soft grey drop shadow the model likes to add
    near = (diff <= 24 * 3) | (grey & (diff <= 50 * 3) &
                               (np.abs(raw.mean(axis=2) - bg.mean()) <= 55))
    labels, _ = ndi.label(near, structure=EIGHT)
    edge = set(np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]])))
    edge.discard(0)
    c = SCALE // 2
    small = raw[c::SCALE, c::SCALE]
    solid = (~np.isin(labels, list(edge)))[c::SCALE, c::SCALE]
    solid = ndi.binary_opening(solid, structure=np.ones((2, 2), bool)) | (
        solid & ndi.binary_dilation(ndi.binary_opening(solid, np.ones((2, 2), bool)), EIGHT))
    # Enclosed ground showing through a handle or a gap is cleared, not filled:
    # a flat-ground pixel that is not connected to the outside but is a clear patch.
    tight = (np.abs(raw.astype(int) - bg).sum(axis=2) <= 12 * 3)[c::SCALE, c::SCALE]
    hl, hn = ndi.label(tight & solid, structure=EIGHT)
    for i in range(1, hn + 1):
        if (hl == i).sum() >= 5:
            solid[hl == i] = False
    labels, count = ndi.label(solid, structure=EIGHT)
    if not count:
        raise SystemExit('%s seed %d: nothing but background' % (key, seed))
    sizes = ndi.sum(solid, labels, range(1, count + 1))
    solid = labels == (int(np.argmax(sizes)) + 1)
    ys, xs = np.where(solid)
    y0, y1, x0, x1 = max(ys.min() - 1, 0), ys.max() + 2, max(xs.min() - 1, 0), xs.max() + 2
    rgb_img = lift(Image.fromarray(small[y0:y1, x0:x1], 'RGB')).quantize(
        colors=COLOURS, method=Image.MEDIANCUT, dither=Image.NONE).convert('RGB')
    rgb = np.array(rgb_img)
    alpha = solid[y0:y1, x0:x1]
    # Guarantee the 1-px warm-brown outline: outline every solid pixel that touches
    # transparency and is not already dark.
    inner = ndi.binary_erosion(alpha, structure=np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], bool),
                               border_value=0)
    rim = alpha & ~inner
    lum = rgb.astype(int).sum(axis=2)
    dark = lum < 3 * 70
    rgb[rim & ~dark] = OUTLINE
    out = np.dstack([rgb, np.where(alpha, 255, 0).astype(np.uint8)])
    out[out[..., 3] == 0] = 0
    img = Image.fromarray(out, 'RGBA')
    m = spec['max_px']
    if max(img.size) > m:
        f = m / float(max(img.size))
        # style guide: premultiplied box filter, hard alpha, palette locked again
        a = np.array(img).astype(float)
        pm = Image.fromarray((a[..., :3] * (a[..., 3:] / 255.0)).astype(np.uint8), 'RGB')
        size = (max(1, round(img.width * f)), max(1, round(img.height * f)))
        pm = np.array(pm.resize(size, Image.BOX)).astype(float)
        al = np.array(img.getchannel('A').resize(size, Image.BOX)).astype(float)
        solid2 = al >= 128
        rgb2 = np.clip(pm / np.maximum(al[..., None] / 255.0, 1e-3), 0, 255).astype(np.uint8)
        q = Image.fromarray(rgb2, 'RGB').quantize(colors=COLOURS, method=Image.MEDIANCUT,
                                                  dither=Image.NONE).convert('RGB')
        rgb2 = np.array(q)
        inner2 = ndi.binary_erosion(solid2, structure=np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], bool))
        rim2 = solid2 & ~inner2
        rgb2[rim2 & (rgb2.astype(int).sum(axis=2) >= 3 * 70)] = OUTLINE
        img = Image.fromarray(np.dstack([rgb2, np.where(solid2, 255, 0).astype(np.uint8)]), 'RGBA')
    img = img.crop(img.getbbox())
    path = os.path.join(stage, '%s_%d.png' % (key, seed))
    img.save(path)
    print('%s seed %d: %dx%d (max %d)' % (key, seed, img.width, img.height, m))
    return path


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--stage', required=True)
    ap.add_argument('--key', required=True, choices=sorted(SPECS))
    ap.add_argument('--seed', type=int, nargs='*', default=[])
    ap.add_argument('--pick', type=int)
    ap.add_argument('--write', action='store_true')
    args = ap.parse_args()
    os.makedirs(args.stage, exist_ok=True)
    if args.seed:
        cards = cb.check_gpus()
        for seed in args.seed:
            generate(args.key, seed, args.stage, cards)
            cut(args.key, seed, args.stage)
    if args.pick:
        path = cut(args.key, args.pick, args.stage)
        print('sha256', hashlib.sha256(open(path, 'rb').read()).hexdigest())
        if args.write:
            os.makedirs(OUT_DIR, exist_ok=True)
            Image.open(path).save(os.path.join(OUT_DIR, args.key + '.png'))
            print('wrote', args.key)


if __name__ == '__main__':
    main()
