# -*- coding: utf-8 -*-
"""Finish the mine cart: paint the part of it the source cut off.

    python scripts/art/outpaint_mine_cart.py --stage <dir> --seed N

Review of 51c6d36, item 4: "THE MINE CART IS STILL CUT at its right
frame edge (coupling, 49 px in the last column) and bottom row:
repaint it whole."

Two routes were tried. Generating a new cart from a prompt gave eight
carts, none as good as the one that ships (wooden wagons, then a steel
tub whose ore read as lava; all in the staging log, none above QA 3).
So this keeps the shipped cart, pixel for pixel, and asks the model
only for what is missing: the cart is set into a larger canvas and
everything outside it is inpainted.

The input image is the project's own shipped sprite, which the brief
allows and requires to be logged ("using your own generated layers as
the input to a later inpaint or stitch is fine"). No owner photo and
no outside image is involved.
"""
import argparse
import io
import json
import os
import time
import urllib.request
import uuid

import numpy as np
from PIL import Image

import comfy_backdrop as cb

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),
                                    '..', '..'))
CART = os.path.join(REPO, 'public', 'assets', 'game', 'act1', 'props', 'mine_cart.png')
SCALE = 8
CANVAS = 1024
# Where the 96x77 cart sits on the 128x128 working grid: room to the
# right for the coupling and below for the wheels.
OFFSET = (8, 22)
GREY = (128, 128, 128)

PROMPT = ('pixel art game sprite of one old rusty riveted iron mine cart heaped '
          'with orange copper ore, four small iron wheels, a coupling hook at the '
          'end, plain flat medium grey background, the whole cart visible with '
          'empty space all around it, dark outline')
NEGATIVE = ('cropped, cut off, rails, track, ground, floor, shadow, landscape, '
            'person, text, border, frame, second cart, purple, magenta, '
            'photo, blurry, watermark')


def upload(path, name):
    boundary = uuid.uuid4().hex
    with open(path, 'rb') as fh:
        data = fh.read()
    body = (('--%s\r\nContent-Disposition: form-data; name="image"; filename="%s"\r\n'
             'Content-Type: image/png\r\n\r\n' % (boundary, name)).encode()
            + data
            + ('\r\n--%s\r\nContent-Disposition: form-data; name="overwrite"\r\n\r\ntrue'
               '\r\n--%s--\r\n' % (boundary, boundary)).encode())
    req = urllib.request.Request(
        cb.COMFY + '/upload/image', data=body,
        headers={'Content-Type': 'multipart/form-data; boundary=' + boundary})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read().decode())['name']


def build_input(stage):
    """The cart, 8x, on grey, with alpha 0 wherever the model may paint."""
    cart = np.array(Image.open(CART).convert('RGBA'))
    grid = np.zeros((CANVAS // SCALE, CANVAS // SCALE, 4), dtype=np.uint8)
    grid[..., :3] = GREY
    h, w = cart.shape[:2]
    ox, oy = OFFSET
    solid = cart[..., 3] > 20
    region = grid[oy:oy + h, ox:ox + w]
    region[solid] = cart[solid]
    region[solid, 3] = 255          # keep
    big = Image.fromarray(grid, 'RGBA').resize((CANVAS, CANVAS), Image.NEAREST)
    path = os.path.join(stage, 'outpaint_input.png')
    big.save(path)
    return path


def graph(image_name, seed):
    return {
        '1': {'class_type': 'CheckpointLoaderSimple', 'inputs': {'ckpt_name': cb.CKPT}},
        '2': {'class_type': 'VAELoader', 'inputs': {'vae_name': cb.VAE}},
        '3': {'class_type': 'LoraLoader',
              'inputs': {'lora_name': 'bbact1style_v2.safetensors', 'strength_model': 0.6,
                         'strength_clip': 0.6, 'model': ['1', 0], 'clip': ['1', 1]}},
        '4': {'class_type': 'LoraLoader',
              'inputs': {'lora_name': cb.PIXEL_LORA, 'strength_model': 1.0,
                         'strength_clip': 1.0, 'model': ['3', 0], 'clip': ['3', 1]}},
        '5': {'class_type': 'CLIPTextEncode', 'inputs': {'text': PROMPT, 'clip': ['4', 1]}},
        '6': {'class_type': 'CLIPTextEncode', 'inputs': {'text': NEGATIVE, 'clip': ['4', 1]}},
        '11': {'class_type': 'LoadImage', 'inputs': {'image': image_name}},
        # LoadImage's mask is 1 where the image is transparent: exactly
        # the part the model is allowed to paint.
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
               'inputs': {'filename_prefix': 'mine_cart_outpaint', 'images': ['9', 0]}},
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--stage', required=True)
    ap.add_argument('--seed', type=int, required=True)
    args = ap.parse_args()
    os.makedirs(args.stage, exist_ok=True)
    cards = cb.check_gpus()
    name = upload(build_input(args.stage), 'bb_mine_cart_outpaint_input.png')
    started = time.time()
    pid = cb.post('/prompt', {'prompt': graph(name, args.seed)})['prompt_id']
    while True:
        hist = cb.get('/history/%s' % pid)
        if pid in hist:
            break
        if time.time() - started > 600:
            raise SystemExit('no result after 10 minutes')
        time.sleep(2)
    images = [i for node in hist[pid]['outputs'].values() for i in node.get('images', [])]
    if not images:
        raise SystemExit('the graph produced no image: %s' % json.dumps(hist[pid].get('status')))
    out = os.path.join(args.stage, 'outpaint_%d_raw.png' % args.seed)
    with open(out, 'wb') as fh:
        fh.write(cb.fetch_image(images[0]))
    entry = {
        'layer': 'mine_cart_outpaint', 'file': os.path.basename(out), 'seed': args.seed,
        'prompt': PROMPT, 'negative_prompt': NEGATIVE, 'model': cb.CKPT, 'vae': cb.VAE,
        'loras': [{'name': 'bbact1style_v2.safetensors', 'weight': 0.6},
                  {'name': cb.PIXEL_LORA, 'weight': 1.0}],
        'sampler': 'dpmpp_2m', 'scheduler': 'karras', 'steps': 30, 'cfg': 7.0,
        'resolution': '1024x1024', 'denoise': 1.0,
        'init_image': 'public/assets/game/act1/props/mine_cart.png (the shipped sprite, 8x '
                      'nearest, kept unmasked; everything outside it inpainted)',
        'seconds': round(time.time() - started, 1), 'gpus_at_start': cards,
        'reference_use': ('own shipped art only: the input image is the project\'s mine '
                          'cart sprite. No owner photo or outside image.'),
    }
    with io.open(os.path.join(args.stage, 'gen_log.jsonl'), 'a', encoding='utf-8') as fh:
        fh.write(json.dumps(entry) + '\n')
    print(out, entry['seconds'])


if __name__ == '__main__':
    main()
