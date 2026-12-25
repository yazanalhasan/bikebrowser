# -*- coding: utf-8 -*-
"""Higher-detail e-bike parts (art polish): one SDXL raw per part, two sizes.

    python scripts/art/comfy_ebike_parts.py --stage <dir> --key motor --seed 1 2 3 [--denoise 0.7]

The init is the round-6 authored part (our own pixels), enlarged on flat green (grey keyed away the silver rims), so
the layout is kept while the model adds Act 1 shading. ComfyUI on GPU1 only
(CUDA_VISIBLE_DEVICES=1, --use-pytorch-cross-attention). Every run appends the
recipe to <stage>/gen_log.jsonl. Finishing (key, box downsample, Act 1 palette,
1-px #2a1a14 outline) is in finish_ebike_parts.py.
"""
import argparse
import io
import json
import os
import subprocess
import time

from PIL import Image

import comfy_backdrop as cb
import comfy_ebike_i2i as i2i

REPO = i2i.REPO
INIT_DIR = os.path.join(REPO, 'docs', 'act2-ebike-art-part-inits')
TAIL = (', one single object, pixel art game item sprite, 16-bit SNES era, detailed shading '
        'with many tones, glossy highlights, soft light from the top left, dark warm brown '
        'outline, plain flat bright green background, empty space around it')
NEG = ('text, letters, numbers, logo, brand name, watermark, person, hand, photo, realistic, '
       'blurry, background scenery, floor, table, shadow on ground, cropped, multiple objects, '
       'game console, buttons grid, ')
PARTS = {
    'motor': ('ebike_motor_hub', 'electric bicycle rear hub motor seen exactly from the side, a round dark steel drum, '
              'brushed silver rim with bolts, a thin orange accent ring, silver axle nut in the centre, one black cable'),
    'battery': ('ebike_battery_pack', 'electric bicycle battery pack, long rounded blue enclosure lying diagonally, '
                'black end caps, two dark mounting straps, a tiny green light, glossy plastic'),
    'controller': ('ebike_controller', 'small aluminium motor controller box with cooling fins, two mounting tabs with '
                   'screws, a tiny green light, a black cable coming out of the bottom'),
    'display': ('ebike_display', 'bicycle handlebar display, rounded dark grey housing, glowing teal screen with a '
                'simple coloured bar gauge, silver handlebar clamp, one black cable'),
    'wiring': ('ebike_wiring_loom', 'electric wiring harness, bundled black cable branching into three chunky plastic '
               'plug connectors, one white one red one blue, brass pins, a yellow tie'),
}


def init_image(key, stage, smooth=False):
    src = Image.open(os.path.join(INIT_DIR, PARTS[key][0] + '.png')).convert('RGBA')
    z = 800 // max(src.size)
    big = src.resize((src.width * z, src.height * z), Image.BICUBIC if smooth else Image.NEAREST)
    canvas = Image.new('RGBA', (1024, 1024), (70, 175, 95, 255))
    canvas.alpha_composite(big, ((1024 - big.width) // 2, (1024 - big.height) // 2))
    path = os.path.join(stage, key + '_init.png')
    canvas.convert('RGB').save(path)
    return path


def gpu_fault_since(start_iso):
    """Any nvlddmkm / Display event, or a WHEA event naming an NVIDIA device or a GPU root port, since start."""
    ps = ("Get-WinEvent -FilterHashtable @{LogName='System'; StartTime=[datetime]'%s'} -ErrorAction SilentlyContinue | "
          "Where-Object { $_.ProviderName -eq 'nvlddmkm' -or $_.ProviderName -eq 'Display' -or "
          "($_.ProviderName -eq 'Microsoft-Windows-WHEA-Logger' -and $_.Message -match 'VEN_10DE|DEV_AE4D|DEV_AE4E') } | "
          "Select-Object -First 3 | ForEach-Object { '{0} {1} {2}' -f $_.TimeCreated, $_.ProviderName, $_.Id }" % start_iso)
    out = subprocess.run(['powershell', '-NoProfile', '-Command', ps], capture_output=True, text=True, timeout=60)
    return out.stdout.strip()


def generate(key, seed, denoise, stage, smooth=False):
    cards = cb.check_gpus()
    cb.STYLE_LORA = 'bbact1style_v2.safetensors'
    prompt = PARTS[key][1] + TAIL
    graph = cb.workflow(prompt, 1024, 1024, seed, negative=NEG, style_weight=0.6, pixel_weight=1.0)
    name = i2i.upload(init_image(key, stage, smooth))
    graph['11'] = {'class_type': 'LoadImage', 'inputs': {'image': name}}
    graph['7'] = {'class_type': 'VAEEncode', 'inputs': {'pixels': ['11', 0], 'vae': ['2', 0]}}
    graph['8']['inputs']['denoise'] = denoise
    started = time.time()
    pid = cb.post('/prompt', {'prompt': graph})['prompt_id']
    while True:
        hist = cb.get('/history/%s' % pid)
        if pid in hist:
            break
        if time.time() - started > 600:
            raise SystemExit('no result after 10 minutes')
        time.sleep(1)
    images = [i for node in hist[pid]['outputs'].values() for i in node.get('images', [])]
    raw = '%s_d%02d_%d_raw.png' % (key + ('s' if smooth else ''), round(denoise * 100), seed)
    with open(os.path.join(stage, raw), 'wb') as fh:
        fh.write(cb.fetch_image(images[0]))
    entry = {'key': PARTS[key][0], 'file': raw, 'seed': seed, 'denoise': denoise, 'prompt': prompt,
             'negative_prompt': NEG, 'model': cb.CKPT, 'vae': cb.VAE,
             'loras': [{'name': cb.STYLE_LORA, 'weight': 0.6}, {'name': cb.PIXEL_LORA, 'weight': 1.0}],
             'sampler': 'dpmpp_2m', 'scheduler': 'karras', 'steps': 30, 'cfg': 7.0, 'resolution': '1024x1024',
             'init_resample': 'bicubic' if smooth else 'nearest', 'init_image': 'docs/act2-ebike-art-part-inits/%s.png' % PARTS[key][0], 'gpu_index': 1,
             'gpus_at_start': cards, 'date': time.strftime('%Y-%m-%d'),
             'seconds': round(time.time() - started, 1)}
    with io.open(os.path.join(stage, 'gen_log.jsonl'), 'a', encoding='utf-8') as fh:
        fh.write(json.dumps(entry) + '\n')


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--stage', required=True)
    ap.add_argument('--key', nargs='+', required=True, choices=sorted(PARTS))
    ap.add_argument('--seed', type=int, nargs='+', required=True)
    ap.add_argument('--denoise', type=float, nargs='+', default=[0.7])
    ap.add_argument('--smooth', action='store_true', help='bicubic init, so the model redraws finer detail')
    a = ap.parse_args()
    os.makedirs(a.stage, exist_ok=True)
    start = time.strftime('%Y-%m-%dT%H:%M:%S')
    for k in a.key:
        for d in a.denoise:
            for s in a.seed:
                fault = gpu_fault_since(start)
                if fault:
                    raise SystemExit('GPU fault event, stopping: ' + fault)
                generate(k, s, d, a.stage, a.smooth)
        print('done', k, flush=True)
