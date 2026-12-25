# -*- coding: utf-8 -*-
"""Andes landmark zone backdrops (card #270): Machu Picchu terraces, Qhapaq Nan stepped road, Lake Titicaca reed boats.

    python scripts/art/comfy_andes_zones.py --stage <dir> --key machu --seed 1 2 3
    python scripts/art/comfy_andes_zones.py --stage <dir> --key machu --pick 3 --out public/game/andes-zones

Same Act 1 chain as comfy_altiplano.py (sd_xl_base_1.0 + bbact1style_v2 + pixel-art-xl + sdxl_vae, prompts only,
GPU1 only; the System log is read after every image and the run stops on a new nvlddmkm / WHEA-17 event).
The 1344x768 render is reduced 4x by nearest-neighbour (336x192) and locked to a 48-colour palette.
No person is drawn.
"""
import argparse
import datetime
import io
import json
import os
import time

from PIL import Image

import comfy_backdrop as cb
import comfy_battery as cbat
import comfy_altiplano as ca

STYLE = 'bbact1style_v2.safetensors'
TAIL = (', pixel art game backdrop, 16-bit SNES era, wide side-view landscape, soft light from the top left, '
        'bright warm saturated palette, clear readable shapes, no text')
NEG = ('photo, photograph, realistic, blurry, text, letters, numbers, logo, watermark, signature, border, frame, '
       'person, people, human, tourist, crowd, hand, face, flag, soldier, weapon, car, building signs, modern, ')

ZONES = {
    'machu': dict(label='Machu Picchu terraces', neg='waterfall, desert, snow field, city, wall of bricks, ', prompt=(
        'the ruins of Machu Picchu in the Peruvian Andes: many long curved green grass-covered stone terraces '
        'stepping down a steep ridge, small grey dry-stone buildings with steep thatched roofs on the ridge, '
        'a sharp tall forested peak rising behind like Huayna Picchu, white clouds drifting through the valley, '
        'deep green mountains')),
    'qhapaq': dict(label='Qhapaq Nan stepped stone road', neg='asphalt, railway, bridge, modern road, car, ', prompt=(
        'the Inca road Qhapaq Nan in the high Andes: a narrow path of flat fitted grey stones and stone steps '
        'winding up a grassy mountain pass, low dry-stone walls along the edges, yellow ichu grass, '
        'snow-capped peaks and a pale blue sky in the distance, nobody on the road')),
    'titicaca': dict(label='Lake Titicaca reed boats', neg='sea, ocean, beach, palm, sailboat, motor boat, cruise, pier, houses, ', prompt=(
        'Lake Titicaca high in the Andes: a wide calm deep blue lake, two traditional golden totora reed boats '
        'with curved raised bow and stern floating on the water, a small floating island of yellow reeds, '
        'snow-capped peaks and low brown hills far away across the water, clear pale sky, nobody aboard')),
}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--stage', required=True)
    ap.add_argument('--key', required=True, choices=sorted(ZONES))
    ap.add_argument('--seed', type=int, nargs='*', default=[])
    ap.add_argument('--since', default=None)
    args = ap.parse_args()
    os.makedirs(args.stage, exist_ok=True)
    since = args.since or datetime.datetime.now().isoformat(timespec='seconds')
    cards = cbat.gpu_gate()
    cb.STYLE_LORA = STYLE
    spec = ZONES[args.key]
    for seed in args.seed:
        bad = ca.gpu_events(since)
        if bad:
            raise SystemExit('GPU EVENT, stopping:\n' + bad)
        prompt = spec['prompt'] + TAIL
        negative = NEG + spec['neg']
        graph = cb.workflow(prompt, 1344, 768, seed, negative=negative, style_weight=0.6, pixel_weight=1.0)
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
        raw = cb.fetch_image(images[0])
        name = '%s_%d_raw.png' % (args.key, seed)
        with open(os.path.join(args.stage, name), 'wb') as fh:
            fh.write(raw)
        im = Image.open(io.BytesIO(raw)).convert('RGB').resize((336, 192), Image.NEAREST)
        im = im.quantize(48, method=Image.MEDIANCUT, dither=Image.NONE).convert('RGB')
        im.save(os.path.join(args.stage, '%s_%d.png' % (args.key, seed)))
        entry = {
            'key': args.key, 'file': name, 'seed': seed, 'prompt': prompt, 'negative_prompt': negative,
            'model': cb.CKPT, 'vae': cb.VAE,
            'loras': [{'name': STYLE, 'weight': 0.6}, {'name': cb.PIXEL_LORA, 'weight': 1.0}],
            'sampler': 'dpmpp_2m', 'scheduler': 'karras', 'steps': 30, 'cfg': 7.0, 'resolution': '1344x768',
            'seconds': round(time.time() - started, 1), 'gpu_index': 1, 'gpus_at_start': cards,
            'date': time.strftime('%Y-%m-%d'),
            'reference_use': 'none: prompts only; no image of any kind was given to the model',
        }
        with io.open(os.path.join(args.stage, 'gen_log.jsonl'), 'a', encoding='utf-8') as fh:
            fh.write(json.dumps(entry) + chr(10))
        print(args.key, seed, 'ok')
    bad = ca.gpu_events(since)
    if bad:
        raise SystemExit('GPU EVENT after the last image:\n' + bad)
    print('no nvlddmkm / WHEA 17 events since', since)


if __name__ == '__main__':
    main()
