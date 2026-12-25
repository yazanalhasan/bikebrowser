# -*- coding: utf-8 -*-
"""Husbandry animal sprites (cards #339-#342), generated with the Act 1 chain (same recipe as comfy_andes_species.py).

    python scripts/art/comfy_husbandry.py --stage <dir> --key sheep_idle --seed 1 2 3 ...
    python scripts/art/comfy_husbandry.py --stage <dir> --key sheep_idle --sheet

sd_xl_base_1.0 + bbact1style_v2 + pixel-art-xl + sdxl_vae, prompts only (except --init, the grazing frames), GPU1 only (CUDA_VISIBLE_DEVICES=1 on the
server). After every image the System log is read and the run stops on any new nvlddmkm or WHEA-17 event.
No person is drawn: herders are role signs elsewhere.
"""
import argparse
import datetime
import hashlib
import json
import os
import time
import urllib.request
import uuid

import comfy_ebike as ce
import comfy_battery as cbat
import comfy_altiplano as ca

NEG_A = 'person, human, rider, herder, farmer, cage, fence, barn, text, several animals, group, herd, baby, blood, wound, '

IDLE = 'standing still in exact side view, calm friendly face, '
ACT = {
    'graze': 'in exact side view bending its neck steeply down eating, muzzle touching the ground, head far below the level of its back, ',
    'walk': 'walking in exact side view with one front leg lifted mid-step, ',
}


def A(prompt, neg, max_px, **kw):
    return dict(max_px=max_px, neg=NEG_A + neg, prompt=prompt, **kw)


ce.SPECS.update({
    # ---- camelids and camels (#341)
    'llama_idle': A('one single llama ' + IDLE + 'long neck, banana-shaped curved ears, woolly cream and brown patched coat, thin legs, split upper lip', 'horse, sheep, deer, giraffe, saddle, ', 64),
    'llama_act': A('one single llama ' + ACT['graze'] + 'woolly cream and brown patched coat, banana-shaped ears, thin legs', 'horse, sheep, deer, giraffe, saddle, ', 64),
    'alpaca_idle': A('one single alpaca ' + IDLE + 'very fluffy thick fleece all over the body and a fluffy topknot on the head, short straight spear-shaped ears, short neck, white and fawn fleece, small body', 'horse, sheep, llama, deer, giraffe, saddle, ', 64),
    'alpaca_act': A('one single alpaca ' + ACT['graze'] + 'very fluffy thick fleece, fluffy topknot, short straight ears, white and fawn fleece', 'horse, sheep, llama, deer, giraffe, saddle, ', 64),
    'camel_idle': A('one single dromedary camel ' + IDLE + 'exactly ONE hump on the back, tan sandy coat, long curved neck, long legs, wide padded feet, small ears, no saddle no gear', 'two humps, bactrian, horse, llama, saddle, blanket, bridle, rope, ', 64),
    'camel_act': A('one single dromedary camel ' + ACT['walk'] + 'exactly ONE hump on the back, tan sandy coat, long curved neck, long legs, no saddle no gear', 'two humps, bactrian, horse, llama, saddle, blanket, bridle, rope, ', 64),
    # ---- small animals (#342)
    'cat_idle': A('one single house cat sitting upright in side view with tail curled around its feet, orange tabby stripes, white chest, pointed ears, calm friendly face', 'dog, lion, tiger, kitten, blood, ', 40),
    'cat_act': A('one single house cat in side view walking with its tail held high, orange tabby stripes, white chest, pointed ears, relaxed face', 'dog, lion, tiger, kitten, blood, ', 40),
    'guineapig_idle': A('one single guinea pig sitting in side view, round chunky body with no tail, short rounded ears, small round face, short legs, brown white and orange patched short fur', 'rabbit, hamster, rat, mouse, tail, long ears, cage, ', 32),
    'guineapig_act': A('one single guinea pig in side view nibbling a green leaf held in its front paws, round chunky body with no tail, short rounded ears, brown white and orange patched short fur', 'rabbit, hamster, rat, mouse, tail, long ears, cage, ', 32),
    # ---- sheep and goats (#340)
    'sheep_idle': A('one single domestic sheep, full body in exact side view facing right, ' + IDLE + 'thick fluffy cream-white wool on the body, a small plain pale tan face with two eyes and small ears, thin dark legs, no horns, head turned neither up nor away', 'goat, cow, dog, horns, ram, bighorn, ground shadow, grass patch, front view, ', 56),
    'sheep_act': A('one single domestic sheep, full body in exact side view facing right, ' + ACT['graze'] + 'thick fluffy cream-white wool, small plain pale tan face, thin dark legs, no horns', 'goat, cow, dog, horns, ram, bighorn, ground shadow, grass patch, front view, ', 56),
    'goat_idle': A('one single domestic goat ' + IDLE + 'short smooth tan and white coat, small curved horns, little beard under the chin, upright tail, long narrow face, ears out to the sides', 'sheep, wool, cow, deer, dog, large horns, ', 56),
    'goat_act': A('one single domestic goat ' + ACT['graze'] + 'short smooth tan and white coat, small curved horns, little beard, upright tail', 'sheep, wool, cow, deer, dog, large horns, ', 56),
    # ---- bovids (#339)
    'cattle_idle': A('one single dairy cow ' + IDLE + 'black and white patches, pink nose, small horns, hanging tail with a tuft, no hump on the back', 'bull, hump, buffalo, horse, ring, ', 72),
    'cattle_act': A('one single dairy cow ' + ACT['graze'] + 'black and white patches, pink nose, small horns, no hump on the back', 'bull, hump, buffalo, horse, ring, ', 72),
    'zebu_idle': A('one single Brahman zebu cow, a sturdy cow with four strong legs and a big rounded hump over the shoulders ' + IDLE + 'long drooping ears, loose skin under the neck, reddish-brown coat with a paler face, whole body visible', 'buffalo, bison, horse, ring, spotted, grey coat, thin, skeleton, fragment, head only, front view, tree, ', 72),
    'zebu_act': A('one single Brahman zebu cow, a sturdy cow with four strong legs and a big rounded hump over the shoulders ' + ACT['walk'] + 'long drooping ears, reddish-brown coat with a paler face, whole body visible', 'buffalo, bison, horse, ring, spotted, grey coat, thin, skeleton, fragment, head only, front view, tree, ', 72),
    'buffalo_idle': A('one single water buffalo ' + IDLE + 'dark grey-black bulky body, sparse hair, long swept-back crescent horns, a clearly visible simple red rope halter around the muzzle and head with a loose rope hanging down', 'bison, cow with spots, hump, nose ring, ring, chain, ', 72),
    'buffalo_act': A('one single water buffalo ' + ACT['walk'] + 'dark grey-black bulky body, long swept-back crescent horns, a clearly visible simple red rope halter around the muzzle and head with a loose rope hanging down', 'bison, cow with spots, hump, nose ring, ring, chain, ', 72),
})


def generate_from_init(key, seed, stage, cards, init, denoise):
    """img2img from a composed pose of our own idle render (husbandry_graze_init.py); logged like ce.generate()."""
    spec = ce.SPECS[key]
    cb = ce.cb
    cb.STYLE_LORA = ce.STYLE
    prompt, negative = spec['prompt'] + ce.TAIL, ce.NEG + spec.get('neg', '')
    data = open(init, 'rb').read()
    name = 'hus_%s_%s.png' % (key, hashlib.sha256(data).hexdigest()[:10])
    b = uuid.uuid4().hex
    body = (('--%s\r\nContent-Disposition: form-data; name="image"; filename="%s"\r\nContent-Type: image/png\r\n\r\n' % (b, name)).encode()
            + data + ('\r\n--%s--\r\n' % b).encode())
    req = urllib.request.Request(cb.COMFY + '/upload/image', data=body, headers={'Content-Type': 'multipart/form-data; boundary=' + b})
    name = json.loads(urllib.request.urlopen(req, timeout=60).read())['name']
    g = cb.workflow(prompt, 1024, 1024, seed, negative=negative, style_weight=0.6, pixel_weight=1.0)
    g['11'] = {'class_type': 'LoadImage', 'inputs': {'image': name}}
    g['12'] = {'class_type': 'VAEEncode', 'inputs': {'pixels': ['11', 0], 'vae': ['2', 0]}}
    g['8']['inputs']['latent_image'] = ['12', 0]
    g['8']['inputs']['denoise'] = denoise
    started = time.time()
    pid = cb.post('/prompt', {'prompt': g})['prompt_id']
    while True:
        hist = cb.get('/history/%s' % pid)
        if pid in hist:
            break
        if time.time() - started > 600:
            raise SystemExit('no result after 10 minutes')
        time.sleep(2)
    images = [i for node in hist[pid]['outputs'].values() for i in node.get('images', [])]
    raw = '%s_%d_raw.png' % (key, seed)
    with open(os.path.join(stage, raw), 'wb') as fh:
        fh.write(cb.fetch_image(images[0]))
    entry = {'key': key, 'file': raw, 'seed': seed, 'prompt': prompt, 'negative_prompt': negative, 'model': cb.CKPT, 'vae': cb.VAE,
             'loras': [{'name': ce.STYLE, 'weight': 0.6}, {'name': cb.PIXEL_LORA, 'weight': 1.0}],
             'sampler': 'dpmpp_2m', 'scheduler': 'karras', 'steps': 30, 'cfg': 7.0, 'resolution': '1024x1024', 'denoise': denoise,
             'init_image': '%s (sha256 %s)' % (os.path.basename(init), hashlib.sha256(data).hexdigest()),
             'seconds': round(time.time() - started, 1), 'gpu_index': 1, 'gpus_at_start': cards, 'date': time.strftime('%Y-%m-%d'),
             'reference_use': 'our own idle render, re-posed by husbandry_graze_init.py; no outside image'}
    with open(os.path.join(stage, 'gen_log.jsonl'), 'a', encoding='utf-8') as fh:
        fh.write(json.dumps(entry) + chr(10))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--stage', required=True)
    ap.add_argument('--key', required=True, choices=sorted(k for k in ce.SPECS if k.endswith(('_idle', '_act'))))
    ap.add_argument('--seed', type=int, nargs='*', default=[])
    ap.add_argument('--sheet', action='store_true')
    ap.add_argument('--since', default=None)
    ap.add_argument('--init', default=None, help='img2img init (husbandry_graze_init.py)')
    ap.add_argument('--denoise', type=float, default=0.55)
    args = ap.parse_args()
    os.makedirs(args.stage, exist_ok=True)
    since = args.since or datetime.datetime.now().isoformat(timespec='seconds')
    if args.seed:
        cards = cbat.gpu_gate()
        for seed in args.seed:
            bad = ca.gpu_events(since)
            if bad:
                raise SystemExit('GPU EVENT, stopping:\n' + bad)
            if args.init:
                generate_from_init(args.key, seed, args.stage, cards, args.init, args.denoise)
            else:
                ce.generate(args.key, seed, args.stage, cards)
            try:
                ce.cut(args.key, seed, args.stage)
            except (SystemExit, OSError) as e:
                print('skip', seed, e)
        bad = ca.gpu_events(since)
        if bad:
            raise SystemExit('GPU EVENT after the last image:\n' + bad)
        print('no nvlddmkm / WHEA 17 events since', since)
    if args.sheet:
        cbat.sheet(args.stage, args.key)


if __name__ == '__main__':
    main()
