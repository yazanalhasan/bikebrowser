# -*- coding: utf-8 -*-
"""Act 2 Altiplano species art (card #192), generated with the Act 1 chain (same recipe as comfy_battery.py).

    python scripts/art/comfy_andes_species.py --stage <dir> --key vicuna --seed 1 2 3 ...
    python scripts/art/comfy_andes_species.py --stage <dir> --key vicuna --sheet

sd_xl_base_1.0 + bbact1style_v2 + pixel-art-xl + sdxl_vae, prompts only, GPU1 only (CUDA_VISIBLE_DEVICES=1 on the
server). After every image the System log is read and the run stops on any new nvlddmkm or WHEA-17 event.
"""
import argparse
import datetime
import os
import sys

import comfy_ebike as ce
import comfy_battery as cbat
import comfy_altiplano as ca

NEG_ANIMAL = 'person, human, rider, herder, cage, fence, text, several animals, group, herd, baby, '
ce.SPECS.update({
    'vicuna': dict(max_px=64, neg=NEG_ANIMAL + 'deer, fawn, gazelle, antelope, antlers, horns, horse, giraffe, red, orange, ', prompt=(
        'one single vicuna, a small slender wild camelid related to the llama and alpaca, long thin upright neck, '
        'small head with small pointed ears, light sandy beige-tan coat, fluffy white chest bib hanging down, '
        'white belly, thin legs, standing in side view')),
    'llama': dict(max_px=64, neg=NEG_ANIMAL + 'horse, sheep, deer, giraffe, saddle, ', prompt=(
        'one single llama standing in side view, long neck, banana-shaped ears, woolly cream and brown '
        'patched coat, thick wool on the body, thin legs, calm face')),
    'viscacha': dict(max_px=40, neg=NEG_ANIMAL + 'rabbit ears short, squirrel, cat, dog, ', prompt=(
        'one single mountain viscacha sitting upright on a rock in side view, rabbit-like rodent with a '
        'long bushy curved tail, long soft grey-brown fur, pale belly, rounded head, dark eyes')),
    'flamingo': dict(max_px=64, neg=NEG_ANIMAL + 'duck, swan, heron, two birds, flock, water, ', prompt=(
        'one single Andean flamingo standing on its long thin yellow legs in side view, pale pink-white body, '
        'long curved S neck, bent black-tipped yellow bill, pink wing edge with a black stripe')),
    'quenua': dict(max_px=96, neg=NEG_ANIMAL + 'pine, conifer, palm, flowers, fruit, leaves green bright, ', prompt=(
        'one single small gnarled queñua polylepis tree, twisted trunk with peeling reddish-orange papery bark '
        'in layers, spreading crown of small dull blue-green leaflets, rocky base')),
})


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--stage', required=True)
    ap.add_argument('--key', required=True, choices=['vicuna', 'llama', 'viscacha', 'flamingo', 'quenua'])
    ap.add_argument('--seed', type=int, nargs='*', default=[])
    ap.add_argument('--sheet', action='store_true')
    ap.add_argument('--since', default=None)
    args = ap.parse_args()
    os.makedirs(args.stage, exist_ok=True)
    since = args.since or datetime.datetime.now().isoformat(timespec='seconds')
    if args.seed:
        cards = cbat.gpu_gate()
        for seed in args.seed:
            bad = ca.gpu_events(since)
            if bad:
                raise SystemExit('GPU EVENT, stopping:\n' + bad)
            ce.generate(args.key, seed, args.stage, cards)
            try:
                ce.cut(args.key, seed, args.stage)
            except SystemExit as e:
                print('skip', seed, e)
        bad = ca.gpu_events(since)
        if bad:
            raise SystemExit('GPU EVENT after the last image:\n' + bad)
        print('no nvlddmkm / WHEA 17 events since', since)
    if args.sheet:
        cbat.sheet(args.stage, args.key)


if __name__ == '__main__':
    main()
