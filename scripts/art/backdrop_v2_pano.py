# -*- coding: utf-8 -*-
"""Widen one generated backdrop panel into a panorama.

    python scripts/art/backdrop_v2_pano.py --stage <dir> --layer peaks --hero 71204 \
        --width 4608 --seed 71250

A parallax layer is far wider than one SDXL image. The near flat was
made by joining three separate paintings along a least-difference
seam, which works for flat ground; three separate mountain ranges do
not join, their ridges simply stop at different heights.

So the panel is CONTINUED instead. The last 512 px of what exists is
put at one edge of a new canvas, the rest is left for the model to
paint (the same checkpoint, LoRAs and prompt as the panel), and the
new part is appended. Right, then left, until the panorama is as wide
as asked. The existing pixels are never replaced.

The image the model is given is its own previous output for this
layer - nothing from outside the chain, no owner photo.
"""
import argparse
import io
import json
import os
import time

from PIL import Image

import comfy_backdrop as cb
import comfy_backdrop_v2 as v2
from outpaint_mine_cart import upload

KEEP = 512                      # how much of the existing picture the model sees
FEATHER = 32                    # of that, how much it may repaint to make the join
DENOISE = 0.9
CANVAS_W = 1536


def graph(image_name, mask_name, seed, layer):
    spec = v2.LAYERS[layer]
    return {
        '1': {'class_type': 'CheckpointLoaderSimple', 'inputs': {'ckpt_name': cb.CKPT}},
        '2': {'class_type': 'VAELoader', 'inputs': {'vae_name': cb.VAE}},
        '3': {'class_type': 'LoraLoader',
              'inputs': {'lora_name': v2.STYLE, 'strength_model': v2.STYLE_WEIGHT,
                         'strength_clip': v2.STYLE_WEIGHT, 'model': ['1', 0],
                         'clip': ['1', 1]}},
        '4': {'class_type': 'LoraLoader',
              'inputs': {'lora_name': cb.PIXEL_LORA, 'strength_model': v2.PIXEL_WEIGHT,
                         'strength_clip': v2.PIXEL_WEIGHT, 'model': ['3', 0],
                         'clip': ['3', 1]}},
        '5': {'class_type': 'CLIPTextEncode',
              'inputs': {'text': spec['prompt'], 'clip': ['4', 1]}},
        '6': {'class_type': 'CLIPTextEncode',
              'inputs': {'text': spec['negative'], 'clip': ['4', 1]}},
        '11': {'class_type': 'LoadImage', 'inputs': {'image': image_name}},
        '12': {'class_type': 'VAEEncode', 'inputs': {'pixels': ['11', 0], 'vae': ['2', 0]}},
        '14': {'class_type': 'LoadImageMask',
               'inputs': {'image': mask_name, 'channel': 'red'}},
        '13': {'class_type': 'SetLatentNoiseMask',
               'inputs': {'samples': ['12', 0], 'mask': ['14', 0]}},
        '8': {'class_type': 'KSampler',
              'inputs': {'seed': seed, 'steps': 30, 'cfg': 7.0,
                         'sampler_name': 'dpmpp_2m', 'scheduler': 'karras',
                         'denoise': DENOISE, 'model': ['4', 0], 'positive': ['5', 0],
                         'negative': ['6', 0], 'latent_image': ['13', 0]}},
        '9': {'class_type': 'VAEDecode', 'inputs': {'samples': ['8', 0], 'vae': ['2', 0]}},
        '10': {'class_type': 'SaveImage',
               'inputs': {'filename_prefix': 'backdrop_v2_pano', 'images': ['9', 0]}},
    }


def extend(pano, side, seed, layer, stage, cards, step):
    h = pano.height
    # What the model starts from in the part it is to paint: the
    # existing picture folded over, like a sheet of paper. With a blank
    # there (the first version) it had nothing to continue and painted
    # a separate little mountain on an empty card; folded, the colours
    # and the height of the land are already right at the join and it
    # repaints the rest into something that is not a mirror image.
    new_w = CANVAS_W - KEEP
    canvas = Image.new('RGB', (CANVAS_W, h))
    mask = Image.new('L', (CANVAS_W, h), 255)
    if side == 'right':
        canvas.paste(pano.crop((pano.width - KEEP, 0, pano.width, h)), (0, 0))
        fold = pano.crop((pano.width - new_w, 0, pano.width, h)).transpose(
            Image.FLIP_LEFT_RIGHT)
        canvas.paste(fold, (KEEP, 0))
        mask.paste(0, (0, 0, KEEP - FEATHER, h))
    else:
        canvas.paste(pano.crop((0, 0, KEEP, h)), (new_w, 0))
        fold = pano.crop((0, 0, new_w, h)).transpose(Image.FLIP_LEFT_RIGHT)
        canvas.paste(fold, (0, 0))
        mask.paste(0, (new_w + FEATHER, 0, CANVAS_W, h))
    path = os.path.join(stage, '%s_pano_in_%d.png' % (layer, step))
    canvas.save(path)
    mask_path = os.path.join(stage, '%s_pano_mask_%d.png' % (layer, step))
    mask.convert('RGB').save(mask_path)
    name = upload(path, 'bb_backdrop_v2_%s_%d.png' % (layer, step))
    mask_name = upload(mask_path, 'bb_backdrop_v2_%s_%d_mask.png' % (layer, step))

    started = time.time()
    pid = cb.post('/prompt', {'prompt': graph(name, mask_name, seed, layer)})['prompt_id']
    while True:
        hist = cb.get('/history/%s' % pid)
        if pid in hist:
            break
        if time.time() - started > 900:
            raise SystemExit('no result after 15 minutes')
        time.sleep(2)
    images = [i for node in hist[pid]['outputs'].values() for i in node.get('images', [])]
    if not images:
        raise SystemExit('no image: %s' % json.dumps(hist[pid].get('status')))
    out_name = '%s_pano_%d_%s_%d_raw.png' % (layer, step, side, seed)
    out_path = os.path.join(stage, out_name)
    with open(out_path, 'wb') as fh:
        fh.write(cb.fetch_image(images[0]))
    painted = Image.open(out_path).convert('RGB')

    grown = Image.new('RGB', (pano.width + CANVAS_W - KEEP, h))
    if side == 'right':
        grown.paste(pano, (0, 0))
        grown.paste(painted.crop((KEEP - FEATHER, 0, CANVAS_W, h)),
                    (pano.width - FEATHER, 0))
    else:
        grown.paste(pano, (CANVAS_W - KEEP, 0))
        grown.paste(painted.crop((0, 0, CANVAS_W - KEEP + FEATHER, h)), (0, 0))

    spec = v2.LAYERS[layer]
    entry = {
        'layer': '%s_pano' % layer, 'file': out_name, 'seed': seed, 'side': side,
        'prompt': spec['prompt'], 'negative_prompt': spec['negative'],
        'model': cb.CKPT, 'vae': cb.VAE,
        'loras': [{'name': v2.STYLE, 'weight': v2.STYLE_WEIGHT},
                  {'name': cb.PIXEL_LORA, 'weight': v2.PIXEL_WEIGHT}],
        'sampler': 'dpmpp_2m', 'scheduler': 'karras', 'steps': 30, 'cfg': 7.0,
        'resolution': '%dx%d' % (CANVAS_W, h), 'denoise': 1.0,
        'init_image': ('the %d px at the %s edge of this layer\'s own panorama so far, kept '
                       'unmasked; the rest of the canvas inpainted'
                       % (KEEP, 'right' if side == 'right' else 'left')),
        'seconds': round(time.time() - started, 1), 'gpus_at_start': cards,
        'reference_use': ('none: prompts only, continued from this layer\'s own generated '
                          'panel; no owner photo or outside image'),
    }
    with io.open(os.path.join(stage, 'gen_log.jsonl'), 'a', encoding='utf-8') as fh:
        fh.write(json.dumps(entry) + '\n')
    print('%s: +%d px on the %s (seed %d, %ss)'
          % (layer, CANVAS_W - KEEP, side, seed, entry['seconds']))
    return grown


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--stage', required=True)
    ap.add_argument('--layer', required=True, choices=sorted(v2.LAYERS))
    ap.add_argument('--hero', type=int, required=True)
    ap.add_argument('--width', type=int, required=True)
    ap.add_argument('--seed', type=int, required=True, help='first seed; +1 per step')
    args = ap.parse_args()
    cards = cb.check_gpus()
    pano = Image.open(os.path.join(
        args.stage, '%s_%d_raw.png' % (args.layer, args.hero))).convert('RGB')
    step = 0
    while pano.width < args.width:
        side = 'right' if step % 2 == 0 else 'left'
        pano = extend(pano, side, args.seed + step, args.layer, args.stage, cards, step)
        step += 1
    out = os.path.join(args.stage, '%s_pano.png' % args.layer)
    pano.save(out)
    print('%s_pano.png %dx%d, hero %d, %d continuations'
          % (args.layer, pano.width, pano.height, args.hero, step))


if __name__ == '__main__':
    main()
