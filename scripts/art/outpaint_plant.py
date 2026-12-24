# -*- coding: utf-8 -*-
"""Give a cut-flat plant its base back.

    python scripts/art/outpaint_plant.py --stage <dir> --plant agave --seed N [--write]

Review of 51c6d36, item 4: "cut-flat plants (agave, lavender, ephedra,
jojoba, yucca, barrel cactus)". Each of these 128x128 sprites was cut
from a larger picture a few rows too high: the plant runs down to row
123 and stops in a straight line 60 to 100 pixels long, where it
should round off into the ground. (The agave is cut down its right
side as well. The lavender is its own item.)

The same route as the mine cart, because it keeps the painting: the
shipped sprite is set into a larger canvas, the model paints what is
outside it, and the original's pixels are put back exactly. Only the
new rows below the old cut line - and, for the agave, the new columns
to its right - are kept from the model.

The sprite grows by the rows that were added (128 wide, 140 to 150
tall). It is anchored on its bottom edge wherever it is drawn, so the
plant stands where it stood, on the new base.

Input image: the project's own shipped sprite. No owner photo, no
outside image.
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
from outpaint_mine_cart import upload

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),
                                    '..', '..'))
PLANTS = os.path.join(REPO, 'public', 'assets', 'ecology', 'plants')
SIZE = 128
SCALE = 6
GRID = 170                      # 170 * 6 = 1020, padded to 1024
OFFSET = (21, 6)                # the sprite's place on the working grid
GREY = (128, 128, 128)
EIGHT = np.ones((3, 3), dtype=bool)
# A base rounds off within about twenty rows at this size.
MAX_BASE_ROWS = 22

SUBJECTS = {
    'agave': 'one blue-grey agave rosette with pointed leaves',
    'barrel_cactus': 'one round green barrel cactus with a yellow flower on top',
    'ephedra': 'one clump of thin green ephedra stems, mormon tea shrub',
    'jojoba': 'one rounded jojoba bush with grey-green leaves and brown nuts',
    'mesquite': 'one small twisted mesquite tree with a brown trunk',
    'yucca': 'one yucca plant with long narrow green leaves and a skirt of dry leaves',
}
# Which sides were cut, besides the bottom.
ALSO_RIGHT = {'agave'}

NEGATIVE = ('pot, planter, vase, container, cropped, cut off, flat bottom, straight '
            'edge, landscape, horizon, sky, second plant, person, text, border, frame, '
            'purple, magenta, photo, blurry, watermark')


def prompt_for(plant):
    return ('pixel art game sprite of %s growing out of the ground, its base rounding '
            'off into a small low mound of sandy desert soil with a few pebbles, the '
            'whole plant visible with empty space all around and below it, plain flat '
            'medium grey background, dark outline' % SUBJECTS[plant])


def graph(image_name, seed, plant):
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
              'inputs': {'text': prompt_for(plant), 'clip': ['4', 1]}},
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
               'inputs': {'filename_prefix': 'plant_outpaint', 'images': ['9', 0]}},
    }


def source(plant, stage):
    """The sprite as it shipped: from the stage if already saved, else the repo."""
    keep = os.path.join(stage, '%s_shipped.png' % plant)
    if not os.path.exists(keep):
        Image.open(os.path.join(PLANTS, plant + '.png')).save(keep)
    return np.array(Image.open(keep).convert('RGBA'))


def generate(plant, seed, stage, cards):
    old = source(plant, stage)
    grid = np.zeros((GRID, GRID, 4), dtype=np.uint8)
    grid[..., :3] = GREY
    ox, oy = OFFSET
    solid = old[..., 3] > 20
    # The sprite's own size, not SIZE: a plant that has already been
    # given its base is taller than 128.
    region = grid[oy:oy + old.shape[0], ox:ox + old.shape[1]]
    region[solid] = old[solid]
    region[solid, 3] = 255
    big = Image.fromarray(grid, 'RGBA').resize((GRID * SCALE, GRID * SCALE), Image.NEAREST)
    canvas = Image.new('RGBA', (1024, 1024), GREY + (0,))
    canvas.paste(big, (0, 0))
    path = os.path.join(stage, '%s_input.png' % plant)
    canvas.save(path)
    name = upload(path, 'bb_plant_outpaint_%s.png' % plant)

    started = time.time()
    pid = cb.post('/prompt', {'prompt': graph(name, seed, plant)})['prompt_id']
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
    out = os.path.join(stage, '%s_%d_raw.png' % (plant, seed))
    with open(out, 'wb') as fh:
        fh.write(cb.fetch_image(images[0]))
    entry = {
        'layer': plant, 'file': os.path.basename(out), 'seed': seed,
        'prompt': prompt_for(plant), 'negative_prompt': NEGATIVE, 'model': cb.CKPT,
        'vae': cb.VAE,
        'loras': [{'name': 'bbact1style_v2.safetensors', 'weight': 0.6},
                  {'name': cb.PIXEL_LORA, 'weight': 1.0}],
        'sampler': 'dpmpp_2m', 'scheduler': 'karras', 'steps': 30, 'cfg': 7.0,
        'resolution': '1024x1024', 'denoise': 1.0,
        'init_image': ('public/assets/ecology/plants/%s.png (the shipped sprite, 6x nearest, '
                       'kept unmasked; everything outside it inpainted)' % plant),
        'seconds': round(time.time() - started, 1), 'gpus_at_start': cards,
        'reference_use': ('own shipped art only: the input image is the project\'s own '
                          'plant sprite. No owner photo or outside image.'),
    }
    with io.open(os.path.join(stage, 'gen_log.jsonl'), 'a', encoding='utf-8') as fh:
        fh.write(json.dumps(entry) + '\n')
    return out


def finish(plant, seed, stage, write):
    old = source(plant, stage)
    raw = np.array(Image.open(
        os.path.join(stage, '%s_%d_raw.png' % (plant, seed))).convert('RGB'))
    raw = raw[:GRID * SCALE, :GRID * SCALE]
    border = np.concatenate([raw[0], raw[-1], raw[:, 0], raw[:, -1]])
    bg = np.median(border, axis=0)
    near = np.abs(raw.astype(int) - bg).sum(axis=2) <= 26 * 3
    labels, _ = ndi.label(near, structure=EIGHT)
    edge = set(np.unique(np.concatenate(
        [labels[0], labels[-1], labels[:, 0], labels[:, -1]])))
    edge.discard(0)
    solid_big = ~np.isin(labels, list(edge))
    c = SCALE // 2
    small = raw[c::SCALE, c::SCALE][:GRID, :GRID]
    solid = solid_big[c::SCALE, c::SCALE][:GRID, :GRID]

    ox, oy = OFFSET
    was = np.zeros((GRID, GRID), dtype=bool)
    was[oy:oy + SIZE, ox:ox + SIZE] = old[..., 3] > 20
    ys, xs = np.where(was)
    base, right = ys.max(), xs.max()

    # Only what the plant was missing: below its old cut line, and for
    # the agave to the right of its old cut edge. Whatever else the
    # model painted round the plant is not wanted.
    allowed = np.zeros((GRID, GRID), dtype=bool)
    allowed[base + 1:, xs.min() - 2:right + 3] = True
    if plant in ALSO_RIGHT:
        allowed[ys.min():, right + 1:] = True
    new = solid & allowed & ~was
    # Not the drop shadow. The model lays a flat grey shadow on the grey
    # ground under every plant; kept, it is a new straight slab under
    # the base, which is the fault being fixed.
    rgb = small.astype(int)
    mx = rgb.max(axis=2)
    mn = rgb.min(axis=2)
    grey = (mx - mn) <= 14
    new &= ~grey
    # No deeper than a base needs, and one piece with the plant.
    new[base + 1 + MAX_BASE_ROWS:] = False
    labels, _ = ndi.label(new | was, structure=EIGHT)
    main = labels[ys[0], xs[0]]
    new &= labels == main

    out = np.zeros((GRID, GRID, 4), dtype=np.uint8)
    palette = np.unique(old[old[..., 3] > 20][:, :3], axis=0).astype(int)
    for y, x in zip(*np.where(new)):
        d = np.abs(palette - small[y, x].astype(int)).sum(axis=1)
        out[y, x, :3] = palette[int(np.argmin(d))]
        out[y, x, 3] = 255
    region = out[oy:oy + SIZE, ox:ox + SIZE]
    keep = old[..., 3] > 20
    region[keep] = old[keep]

    # The sprite grows by what was added and nothing is squeezed: the
    # first version fitted the result back into 128x128, which left
    # room for four to eight rows of base and cut it flat all over
    # again, a little lower down. Width stays 128 unless the plant was
    # cut at the side too; height is 128 plus the new base.
    ys2, xs2 = np.where(out[..., 3] > 0)
    y0 = oy
    y1 = max(oy + SIZE, ys2.max() + 2)
    x0 = min(ox, xs2.min() - 1)
    x1 = max(ox + SIZE, xs2.max() + 2)
    final = out[y0:y1, x0:x1]
    path = os.path.join(stage, '%s_final.png' % plant)
    Image.fromarray(final, 'RGBA').save(path)
    print('%s: %dx%d (was 128x128), %d original px kept, %d new px'
          % (plant, final.shape[1], final.shape[0], int(keep.sum()), int(new.sum())))
    print('sha256_16', hashlib.sha256(open(path, 'rb').read()).hexdigest()[:16])
    if write:
        Image.fromarray(final, 'RGBA').save(os.path.join(PLANTS, plant + '.png'))
        print('wrote', plant)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--stage', required=True)
    ap.add_argument('--plant', required=True, choices=sorted(SUBJECTS))
    ap.add_argument('--seed', type=int, required=True)
    ap.add_argument('--write', action='store_true')
    ap.add_argument('--finish-only', action='store_true')
    args = ap.parse_args()
    os.makedirs(args.stage, exist_ok=True)
    if not args.finish_only:
        generate(args.plant, args.seed, args.stage, cb.check_gpus())
    finish(args.plant, args.seed, args.stage, args.write)


if __name__ == '__main__':
    main()
