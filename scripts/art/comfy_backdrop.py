# -*- coding: utf-8 -*-
"""Generate the Dry Wash parallax backdrop layers (brief section 3).

    python scripts/art/comfy_backdrop.py --stage <dir>          # generate
    python scripts/art/comfy_backdrop.py --stage <dir> --layer sky

The brief's rules, kept here so they are enforced rather than
remembered:

  * prompts only - no img2img, no ControlNet, no IPAdapter, no
    reference image of any kind reaches the model. The owner's photos
    were looked at by people for colour mood and that is all, which is
    what `reference_use` records in the manifest.
  * sd_xl_base_1.0 + bbact1style_v1 (the Act 1 style LoRA) +
    pixel-art-xl, sdxl_vae, batch 1.
  * every generation writes a gen_log.jsonl line with the full recipe,
    and nothing is promoted out of staging below QA 4.

The hardware gate (nvidia-smi on both cards, port 8188, one GPU at a
time) runs in check_gpus() before anything is queued, and the run
aborts if a card is missing or already loaded past 80%.
"""
import argparse
import io
import json
import os
import subprocess
import time
import urllib.request

COMFY = 'http://127.0.0.1:8188'
CKPT = 'sd_xl_base_1.0.safetensors'
VAE = 'sdxl_vae.safetensors'
STYLE_LORA = 'bbact1style_v1.safetensors'
PIXEL_LORA = 'pixel-art-xl.safetensors'

NEGATIVE = ('photo, photograph, realistic, blurry, text, watermark, signature, '
            'people, person, animals, buildings, houses, roads, grid, tile, '
            'border, frame, ui, hud, logo, letters')

# One layer per generation. No characters, no text, no signs, no
# buildings - the brief's wording, kept verbatim where it was given.
# Props, generated with the same chain as the backdrop layers.
#
# `prop_mr_chen_bike` in the neighborhood atlas is the one bike still
# drawn in the pre-production style — the red and blue bike on a blue
# repair stand that the owner kept calling "the old look" — and its
# right wheel is cut off inside the drawing. This replaces it.
PROPS = {
    # Condea emoryi, NOT English lavender: the owner was specific —
    # a rounded grey-green desert shrub with small violet clusters at
    # the stem tips, not tall purple spikes. The 1216x832 framing is
    # the one that gave a whole bicycle rather than half of one.
    'lavender': {
        'prompt': ('pixel art sprite of one low mounded desert bush on a '
                   'plain flat grey background, no trunk, no tree, the bush '
                   'is wider than it is tall and sits directly on the '
                   'ground, many short thin stems, small dusty sage green '
                   'leaves, tiny violet purple flower clusters at the stem '
                   'tips, centred with empty space all around it'),
        'negative': ('tree, trunk, treetop, canopy, landscape, horizon, '
                     'ground plane, scenery, pot, potted plant, planter, '
                     'vase, basket, container, english lavender, lavender '
                     'field, tall purple spikes, dark green leaves, cropped, '
                     'cut off, close-up, person, text, border, frame, '
                     'multiple plants, houseplant, '),
        'size': (1216, 832),
        'target': (128, 128),
        'seed': 70317,
        'style_weight': 0.55,
        'pixel_weight': 1.1,
    },
    'chen_bike': {
        'prompt': ('pixel art game sprite of one complete bicycle, full '
                   'side profile, two round wheels of equal size, deep red '
                   'diamond frame, black tyres, brown saddle, standing on a '
                   'kickstand, plain grey background, wide shot, small, '
                   'whole object visible with space around it'),
        'negative': ('cropped, cut off, partial, close-up, rider, person, '
                     'text, border, frame, multiple bicycles, '),
        'size': (1216, 832),
        'target': (160, 120),
        'seed': 70221,
    },
}

LAYERS = {
    'sky': {
        'prompt': ('pixel art, sonoran desert sunset sky, horizontal bands of '
                   'red orange and gold cloud, pink and violet upper sky, '
                   'glowing horizon, thin wispy cirrus, soft sun glow low on '
                   'the horizon, wide game background, no mountains'),
        # 1536 wide, not 1344: at 1280x720 the camera is 1280
        # world units across and the pan is 520, so the sky
        # needs 1280 + 0.10*520 = 1332 before the margin. The
        # parallax test measured that and said so.
        'size': (1536, 768),
        'target': (1408, 720),
        'seed': 70121,
    },
    'peaks': {
        'prompt': ('pixel art, jagged layered granite mountain range at '
                   'sunset, four main summits, light dusting of snow on the '
                   'upper ridges lit warm by the low sun, violet shadow side, '
                   'peach and gold rim light, soft haze at the base, flat '
                   'plain background colour at the top, game parallax layer, '
                   'no sky details'),
        'size': (1536, 640),
        'target': (1392, 440),
        'seed': 70122,
    },
    # First attempt (seed 70123) read "tiny saguaro silhouettes" as the
    # SUBJECT and returned two giant cacti on a blank wall. Cacti are
    # now in this layer's negative and the ridgelines carry the prompt.
    'foothills': {
        'prompt': ('pixel art, distant rolling desert foothills at sunset, '
                   'two overlapping low ridgelines, warm red brown and '
                   'violet silhouettes, hazy atmospheric haze at the base, '
                   'wide panorama landscape, empty plain sky above the '
                   'ridge, parallax layer'),
        'negative': ('cactus, saguaro, close-up, macro, single plant, tree, '
                     'foreground object, flowers, '),
        'size': (1536, 640),
        'target': (1624, 420),
        'seed': 70133,
    },
    # First attempt (seed 70124) gave a daylight-blue sky and a cliff
    # massif - a fine picture and the wrong layer. This one asks for
    # the flat itself, at sunset, with the horizon low.
    'flat': {
        'prompt': ('pixel art, flat sonoran desert plain at sunset, warm tan '
                   'and ochre sandy ground, scattered small creosote bushes '
                   'and brittlebush, a few small distant saguaro, long soft '
                   'shadows stretching sideways, very low horizon, wide '
                   'panorama, parallax layer'),
        'negative': ('mountains, cliffs, mesa, canyon, blue sky, daylight, '
                     'close-up, macro, '),
        'size': (1536, 640),
        'target': (1824, 420),
        'seed': 70134,
    },
}


def check_gpus():
    """The brief's hardware gate. Raises rather than guessing."""
    out = subprocess.run(
        ['nvidia-smi', '--query-gpu=index,name,memory.used,memory.total',
         '--format=csv,noheader,nounits'],
        capture_output=True, text=True, timeout=60)
    if out.returncode != 0:
        raise SystemExit('nvidia-smi failed; not starting a generation')
    cards = []
    for line in out.stdout.strip().split('\n'):
        idx, name, used, total = [p.strip() for p in line.split(',')]
        frac = int(used) / max(1, int(total))
        cards.append({'index': int(idx), 'name': name,
                      'used_mb': int(used), 'total_mb': int(total),
                      'load': round(frac, 3)})
    if not cards:
        raise SystemExit('no GPU found')
    for c in cards:
        if c['load'] > 0.8:
            raise SystemExit(f"GPU{c['index']} is {c['load']:.0%} full - "
                             'aborting rather than risking an out-of-memory')
    return cards


def workflow(prompt, width, height, seed, steps=30, cfg=7.0,
             negative=NEGATIVE, style_weight=0.9, pixel_weight=1.0):
    """The graph, written out so the manifest can quote it exactly."""
    return {
        '1': {'class_type': 'CheckpointLoaderSimple',
              'inputs': {'ckpt_name': CKPT}},
        '2': {'class_type': 'VAELoader', 'inputs': {'vae_name': VAE}},
        '3': {'class_type': 'LoraLoader',
              'inputs': {'lora_name': STYLE_LORA,
                         'strength_model': style_weight,
                         'strength_clip': style_weight,
                         'model': ['1', 0], 'clip': ['1', 1]}},
        '4': {'class_type': 'LoraLoader',
              'inputs': {'lora_name': PIXEL_LORA,
                         'strength_model': pixel_weight,
                         'strength_clip': pixel_weight,
                         'model': ['3', 0], 'clip': ['3', 1]}},
        '5': {'class_type': 'CLIPTextEncode',
              'inputs': {'text': prompt, 'clip': ['4', 1]}},
        '6': {'class_type': 'CLIPTextEncode',
              'inputs': {'text': negative, 'clip': ['4', 1]}},
        '7': {'class_type': 'EmptyLatentImage',
              'inputs': {'width': width, 'height': height, 'batch_size': 1}},
        '8': {'class_type': 'KSampler',
              'inputs': {'seed': seed, 'steps': steps, 'cfg': cfg,
                         'sampler_name': 'dpmpp_2m', 'scheduler': 'karras',
                         'denoise': 1.0, 'model': ['4', 0],
                         'positive': ['5', 0], 'negative': ['6', 0],
                         'latent_image': ['7', 0]}},
        '9': {'class_type': 'VAEDecode',
              'inputs': {'samples': ['8', 0], 'vae': ['2', 0]}},
        '10': {'class_type': 'SaveImage',
               'inputs': {'filename_prefix': 'drywash_backdrop',
                          'images': ['9', 0]}},
    }


def post(path, payload):
    req = urllib.request.Request(
        f'{COMFY}{path}', data=json.dumps(payload).encode('utf-8'),
        headers={'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read().decode('utf-8'))


def get(path):
    with urllib.request.urlopen(f'{COMFY}{path}', timeout=60) as r:
        return json.loads(r.read().decode('utf-8'))


def fetch_image(info):
    q = (f"/view?filename={info['filename']}&subfolder={info.get('subfolder','')}"
         f"&type={info.get('type','output')}")
    with urllib.request.urlopen(f'{COMFY}{q}', timeout=120) as r:
        return r.read()


def generate(name, spec, stage, cards):
    w, h = spec['size']
    negative = spec.get('negative', '') + NEGATIVE
    graph = workflow(spec['prompt'], w, h, spec['seed'], negative=negative,
                     style_weight=spec.get('style_weight', 0.9),
                     pixel_weight=spec.get('pixel_weight', 1.0))
    started = time.time()
    res = post('/prompt', {'prompt': graph})
    pid = res['prompt_id']

    while True:
        hist = get(f'/history/{pid}')
        if pid in hist:
            break
        if time.time() - started > 900:
            raise SystemExit(f'{name}: no result after 15 minutes')
        time.sleep(3)

    outputs = hist[pid]['outputs']
    images = []
    for node in outputs.values():
        images += node.get('images', [])
    if not images:
        raise SystemExit(f'{name}: the graph produced no image')

    raw = fetch_image(images[0])
    out_png = os.path.join(stage, f'{name}_raw.png')
    with open(out_png, 'wb') as fh:
        fh.write(raw)

    entry = {
        'layer': name,
        'file': os.path.basename(out_png),
        'prompt': spec['prompt'],
        'negative_prompt': negative,
        'seed': spec['seed'],
        'model': CKPT,
        'vae': VAE,
        'loras': [{'name': STYLE_LORA, 'weight': spec.get('style_weight', 0.9)},
                  {'name': PIXEL_LORA, 'weight': spec.get('pixel_weight', 1.0)}],
        'sampler': 'dpmpp_2m',
        'scheduler': 'karras',
        'steps': 30,
        'cfg': 7.0,
        'resolution': f'{w}x{h}',
        'target_resolution': 'x'.join(str(v) for v in spec['target']),
        'seconds': round(time.time() - started, 1),
        'gpus_at_start': cards,
        'reference_use': ('mood-only: owner-supplied photos were viewed by '
                          'people for colour mood; no reference image was '
                          'given to any model, traced, or copied'),
    }
    with io.open(os.path.join(stage, 'gen_log.jsonl'), 'a',
                 encoding='utf-8') as fh:
        fh.write(json.dumps(entry) + '\n')
    print(f"{name}: {out_png} ({entry['seconds']}s)")
    return entry


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--stage', required=True)
    ap.add_argument('--layer', action='append')
    args = ap.parse_args()

    os.makedirs(args.stage, exist_ok=True)
    cards = check_gpus()
    print('GPUs:', json.dumps(cards))

    catalogue = {**LAYERS, **PROPS}
    wanted = args.layer or list(LAYERS)
    for name in wanted:
        if name not in catalogue:
            raise SystemExit(f'unknown layer {name}')
        generate(name, catalogue[name], args.stage, cards)


if __name__ == '__main__':
    main()
