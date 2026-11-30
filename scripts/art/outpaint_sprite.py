# -*- coding: utf-8 -*-
"""Finish a sprite that was cut off at the edge of its image.

    python scripts/art/outpaint_sprite.py --stage <dir> --sprite fish --seed N [--write]
    python scripts/art/outpaint_sprite.py --stage <dir> --sprite fish --seed N --finish-only

Review of 51c6d36, item 4: the fish's tail, the food-chain tray and the
old crate each run into the edge of their image and stop in a straight
line. The same route as the mine cart and the six plants
(outpaint_mine_cart.py, outpaint_plant.py), made general: the shipped
sprite is set into a larger canvas, the model paints what is outside
it, and every original pixel is put back exactly. From the model only
the pixels BEYOND the old image on the side that was cut are kept.

Input image: the project's own shipped sprite. No owner photo, no
outside image.
"""
import argparse
import colorsys
import hashlib
import io
import json
import os
import time

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

import comfy_backdrop as cb
from outpaint_mine_cart import upload

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
GREY = (128, 128, 128)
EIGHT = np.ones((3, 3), dtype=bool)

# scale * grid = 1024. `offset` is where the sprite sits on the grid;
# `grow` is how many pixels may be added on each side that was cut.
SPRITES = {
    'fish': {
        'file': 'public/assets/game/act1/animals/fish.png',
        'subject': ('one small olive green trout fish, side view, swimming to the left, '
                    'with a whole forked tail fin at the right'),
        'scale': 16, 'grid': 64, 'offset': (8, 24), 'grow': {'right': 8},
        # The tail the model painted is a dull grey-green, close to the
        # grey ground: at the usual 26 most of it was keyed away.
        'tolerance': 9,
    },
    'food_chain': {
        'file': 'public/assets/game/act1/challenges/food_chain.png',
        'subject': ('one white enamel sorting tray seen from above at an angle, shallow '
                    'water and small river insects in it, a pair of steel tweezers '
                    'resting on its rim'),
        'scale': 8, 'grid': 128, 'offset': (22, 34), 'grow': {'right': 22},
    },
    'old_crate': {
        'file': 'public/assets/game/act1/props/old_crate.png',
        'subject': ('one old open wooden crate made of slats with rusty iron corner '
                    'brackets, standing on the ground'),
        'scale': 8, 'grid': 128, 'offset': (40, 28), 'grow': {'left': 26, 'bottom': 22},
        'dekey': True,
    },
}

NEGATIVE = ('cropped, cut off, straight edge, landscape, horizon, sky, second object, '
            'person, hand, text, border, frame, purple, magenta, photo, blurry, watermark')


def prompt_for(name):
    return ('pixel art game sprite of %s, the whole object visible with empty space all '
            'around it, plain flat medium grey background, dark outline'
            % SPRITES[name]['subject'])


def graph(image_name, seed, name):
    return {
        '1': {'class_type': 'CheckpointLoaderSimple', 'inputs': {'ckpt_name': cb.CKPT}},
        '2': {'class_type': 'VAELoader', 'inputs': {'vae_name': cb.VAE}},
        '3': {'class_type': 'LoraLoader',
              'inputs': {'lora_name': 'bbact1style_v2.safetensors', 'strength_model': 0.6,
                         'strength_clip': 0.6, 'model': ['1', 0], 'clip': ['1', 1]}},
        '4': {'class_type': 'LoraLoader',
              'inputs': {'lora_name': cb.PIXEL_LORA, 'strength_model': 1.0,
                         'strength_clip': 1.0, 'model': ['3', 0], 'clip': ['3', 1]}},
        '5': {'class_type': 'CLIPTextEncode',
              'inputs': {'text': prompt_for(name), 'clip': ['4', 1]}},
        '6': {'class_type': 'CLIPTextEncode', 'inputs': {'text': NEGATIVE, 'clip': ['4', 1]}},
        '11': {'class_type': 'LoadImage', 'inputs': {'image': image_name}},
        '12': {'class_type': 'VAEEncodeForInpaint',
               'inputs': {'pixels': ['11', 0], 'vae': ['2', 0], 'mask': ['11', 1],
                          'grow_mask_by': 0}},
        '8': {'class_type': 'KSampler',
              'inputs': {'seed': seed, 'steps': 30, 'cfg': 7.0,
                         'sampler_name': 'dpmpp_2m', 'scheduler': 'karras',
                         'denoise': 1.0, 'model': ['4', 0], 'positive': ['5', 0],
                         'negative': ['6', 0], 'latent_image': ['12', 0]}},
        '9': {'class_type': 'VAEDecode', 'inputs': {'samples': ['8', 0], 'vae': ['2', 0]}},
        '10': {'class_type': 'SaveImage',
               'inputs': {'filename_prefix': 'sprite_outpaint', 'images': ['9', 0]}},
    }


def source(name, stage):
    """The sprite as it shipped: from the stage if already saved, else the repo."""
    keep = os.path.join(stage, '%s_shipped.png' % name)
    if not os.path.exists(keep):
        Image.open(os.path.join(REPO, SPRITES[name]['file'])).save(keep)
    return np.array(Image.open(keep).convert('RGBA'))


def generate(name, seed, stage, cards):
    spec = SPRITES[name]
    old = source(name, stage)
    h, w = old.shape[:2]
    g = spec['grid']
    grid = np.zeros((g, g, 4), dtype=np.uint8)
    grid[..., :3] = GREY
    ox, oy = spec['offset']
    solid = old[..., 3] > 20
    region = grid[oy:oy + h, ox:ox + w]
    region[solid] = old[solid]
    region[solid, 3] = 255
    big = Image.fromarray(grid, 'RGBA').resize((g * spec['scale'],) * 2, Image.NEAREST)
    path = os.path.join(stage, '%s_input.png' % name)
    big.save(path)
    uploaded = upload(path, 'bb_sprite_outpaint_%s.png' % name)

    started = time.time()
    pid = cb.post('/prompt', {'prompt': graph(uploaded, seed, name)})['prompt_id']
    while True:
        hist = cb.get('/history/%s' % pid)
        if pid in hist:
            break
        if time.time() - started > 600:
            raise SystemExit('no result after 10 minutes')
        time.sleep(2)
    images = [i for node in hist[pid]['outputs'].values() for i in node.get('images', [])]
    if not images:
        raise SystemExit('no image: %s' % json.dumps(hist[pid].get('status')))
    out = '%s_%d_raw.png' % (name, seed)
    with open(os.path.join(stage, out), 'wb') as fh:
        fh.write(cb.fetch_image(images[0]))
    entry = {
        'layer': name, 'file': out, 'seed': seed, 'prompt': prompt_for(name),
        'negative_prompt': NEGATIVE, 'model': cb.CKPT, 'vae': cb.VAE,
        'loras': [{'name': 'bbact1style_v2.safetensors', 'weight': 0.6},
                  {'name': cb.PIXEL_LORA, 'weight': 1.0}],
        'sampler': 'dpmpp_2m', 'scheduler': 'karras', 'steps': 30, 'cfg': 7.0,
        'resolution': '1024x1024', 'denoise': 1.0,
        'init_image': ('%s (the shipped sprite, %dx nearest, kept unmasked; everything '
                       'outside it inpainted)' % (spec['file'], spec['scale'])),
        'seconds': round(time.time() - started, 1), 'gpus_at_start': cards,
        'reference_use': ('own shipped art only: the input image is the project\'s own '
                          'sprite. No owner photo or outside image.'),
    }
    with io.open(os.path.join(stage, 'gen_log.jsonl'), 'a', encoding='utf-8') as fh:
        fh.write(json.dumps(entry) + '\n')


def finish(name, seed, stage, write):
    spec = SPRITES[name]
    scale, g = spec['scale'], spec['grid']
    old = source(name, stage)
    h, w = old.shape[:2]
    raw = np.array(Image.open(os.path.join(stage, '%s_%d_raw.png' % (name, seed))).convert('RGB'))
    border = np.concatenate([raw[0], raw[-1], raw[:, 0], raw[:, -1]])
    bg = np.median(border, axis=0)
    near = np.abs(raw.astype(int) - bg).sum(axis=2) <= spec.get('tolerance', 26) * 3
    labels, _ = ndi.label(near, structure=EIGHT)
    edge = set(np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]])))
    edge.discard(0)
    c = scale // 2
    small = raw[c::scale, c::scale][:g, :g]
    solid = (~np.isin(labels, list(edge)))[c::scale, c::scale][:g, :g]

    ox, oy = spec['offset']
    was = np.zeros((g, g), dtype=bool)
    was[oy:oy + h, ox:ox + w] = old[..., 3] > 20
    # Only beyond the old IMAGE, on the sides that were cut, and no
    # further than the piece that was missing could reach.
    allowed = np.zeros((g, g), dtype=bool)
    grow = spec['grow']
    if 'right' in grow:
        allowed[oy - 2:oy + h + 2, ox + w:ox + w + grow['right']] = True
    if 'left' in grow:
        allowed[oy - 2:oy + h + 2, ox - grow['left']:ox] = True
    if 'bottom' in grow:
        allowed[oy + h:oy + h + grow['bottom'],
                ox - grow.get('left', 0):ox + w + grow.get('right', 0)] = True
    rgb = small.astype(int)
    # The model's drop shadow: grey AND darker than the ground. Grey
    # alone (the plants' rule) took the white enamel of the tray and
    # the pale fin of the fish with it, and left a few outline pixels.
    shadow = ((rgb.max(axis=2) - rgb.min(axis=2)) <= 14) & (rgb.max(axis=2) < 120)
    new = solid & allowed & ~was & ~shadow
    labels, _ = ndi.label(new | was, structure=EIGHT)
    ys, xs = np.where(was)
    sizes = ndi.sum(was, labels, range(1, labels.max() + 1))
    new &= labels == (int(np.argmax(sizes)) + 1)

    out = np.zeros((g, g, 4), dtype=np.uint8)
    keep = old[..., 3] > 20
    palette = np.unique(old[keep][:, :3], axis=0).astype(int)
    # Not the key colour: a few sprites still carry magenta residue and
    # the new pixels must not be matched to it.
    hsv = np.array([colorsys.rgb_to_hsv(*(p / 255.0)) for p in palette])
    palette = palette[~((hsv[:, 0] * 360 >= 270) & (hsv[:, 0] * 360 <= 335) & (hsv[:, 1] > 0.4))]
    for y, x in zip(*np.where(new)):
        d = np.abs(palette - small[y, x].astype(int)).sum(axis=1)
        out[y, x, :3] = palette[int(np.argmin(d))]
        out[y, x, 3] = 255
    region = out[oy:oy + h, ox:ox + w]
    region[keep] = old[keep]
    if spec.get('dekey'):
        # The one change to original pixels, and only where asked: key
        # colour left INSIDE the sprite (the gaps between the crate's
        # slats were magenta). Each takes the darkest colour the sprite
        # has, which is what a gap between slats is.
        dark = palette[int(np.argmin(palette.sum(axis=1)))]
        px = out[..., :3].astype(float) / 255.0
        mx = px.max(axis=2)
        mn = px.min(axis=2)
        keyish = ((out[..., 3] > 0) & (px[..., 1] == mn) & (mx - mn > 0.25 * np.maximum(mx, 1e-6))
                  & (px[..., 0] > px[..., 1] * 1.25) & (px[..., 2] > px[..., 1] * 1.25))
        out[keyish, :3] = dark
        print('%s: %d key-coloured px inside the sprite set to its darkest colour'
              % (name, int(keyish.sum())))

    ys2, xs2 = np.where(out[..., 3] > 0)
    pad = 1
    y0, y1 = min(oy, ys2.min() - pad), max(oy + h, ys2.max() + 1 + pad)
    x0, x1 = min(ox, xs2.min() - pad), max(ox + w, xs2.max() + 1 + pad)
    final = out[y0:y1, x0:x1]
    path = os.path.join(stage, '%s_final.png' % name)
    Image.fromarray(final, 'RGBA').save(path)
    print('%s: %dx%d (was %dx%d), %d original px kept, %d new px'
          % (name, final.shape[1], final.shape[0], w, h, int(keep.sum()), int(new.sum())))
    print('sha256_16', hashlib.sha256(open(path, 'rb').read()).hexdigest()[:16])
    if write:
        Image.fromarray(final, 'RGBA').save(os.path.join(REPO, spec['file']))
        print('wrote', spec['file'])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--stage', required=True)
    ap.add_argument('--sprite', required=True, choices=sorted(SPRITES))
    ap.add_argument('--seed', type=int, required=True)
    ap.add_argument('--write', action='store_true')
    ap.add_argument('--finish-only', action='store_true')
    args = ap.parse_args()
    os.makedirs(args.stage, exist_ok=True)
    if not args.finish_only:
        generate(args.sprite, args.seed, args.stage, cb.check_gpus())
    finish(args.sprite, args.seed, args.stage, args.write)


if __name__ == '__main__':
    main()
