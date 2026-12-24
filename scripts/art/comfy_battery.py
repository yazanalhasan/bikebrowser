# -*- coding: utf-8 -*-
"""Act 2 battery-workshop prop art, generated with the Act 1 chain (same recipe as comfy_ebike.py).

    python scripts/art/comfy_battery.py --stage <dir> --key bat_cell --seed 1 2 3 ...
    python scripts/art/comfy_battery.py --stage <dir> --key bat_cell --sheet     # contact sheet of every cut

sd_xl_base_1.0 + bbact1style_v2 + pixel-art-xl + sdxl_vae, prompts only, flat grey ground keyed off,
8x centre-sample, largest shape, 32 colours, 1-px #2a1a14 outline (comfy_ebike.cut). GPU gate: only GPU1 is
used; GPU0 is not touched (it is also currently lost, see the PR). The server on :8188 is reused, never stopped.
"""
import argparse
import os
import subprocess

from PIL import Image, ImageDraw

import comfy_backdrop as cb
import comfy_ebike as ce

ce.SPECS.update({
    'bat_cell': dict(max_px=72, neg='battery pack, box, case, several batteries, group, row, charger, remote, flashlight, torch, ', prompt=(
        'one single cylindrical lithium battery cell lying flat horizontally, exact side view, '
        'glossy blue plastic wrap, flat silver steel cap on the left end, small raised gold button '
        'on the right end, a white stripe near the right end')),
    'bat_lamp': dict(max_px=80, neg='lamp shade, table lamp, lamp post, lantern, fixture, wire, cord, socket, two bulbs, ', prompt=(
        'one single classic glass light bulb standing upright, clear glass with a thin glowing '
        'wire filament inside, gold screw base, glowing warm yellow light')),
    'bat_station': dict(max_px=96, neg='person, chair, shelf unit, cupboard, large, room, ', prompt=(
        'one small wooden workbench seen from the front, a plastic cell holder on top with three '
        'round battery cells standing in it, a glowing yellow light bulb on the top, drawer below')),
})


def gpu_gate():
    out = subprocess.run(['nvidia-smi', '--query-gpu=index,memory.used,memory.total', '--format=csv,noheader,nounits'],
                         capture_output=True, text=True).stdout.strip().splitlines()
    rows = [l.split(',') for l in out]
    if not any(r[0].strip() == '1' and int(r[1]) < 0.8 * int(r[2]) for r in rows):
        raise SystemExit('GPU1 not available / over 80% full: %s' % out)
    return [{'index': int(r[0]), 'used_mib': int(r[1]), 'total_mib': int(r[2])} for r in rows]


def sheet(stage, key, cols=10, cell=120):
    files = sorted(f for f in os.listdir(stage) if f.startswith(key + '_') and f.endswith('.png') and '_raw' not in f)
    rows = (len(files) + cols - 1) // cols
    W = Image.new('RGB', (cols * cell, rows * (cell + 14)), (96, 84, 72))
    d = ImageDraw.Draw(W)
    for i, f in enumerate(files):
        im = Image.open(os.path.join(stage, f)).convert('RGBA')
        k = max(1, min((cell - 8) // max(im.size), 4))
        im = im.resize((im.width * k, im.height * k), Image.NEAREST)
        x, y = (i % cols) * cell, (i // cols) * (cell + 14)
        W.paste(im, (x + 4, y + 4), im)
        d.text((x + 4, y + cell), f[len(key) + 1:-4], fill=(255, 255, 255))
    out = os.path.join(stage, key + '_sheet.png')
    W.save(out)
    print(out)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--stage', required=True)
    ap.add_argument('--key', required=True, choices=['bat_cell', 'bat_lamp', 'bat_station'])
    ap.add_argument('--seed', type=int, nargs='*', default=[])
    ap.add_argument('--sheet', action='store_true')
    args = ap.parse_args()
    os.makedirs(args.stage, exist_ok=True)
    if args.seed:
        cards = gpu_gate()
        for seed in args.seed:
            ce.generate(args.key, seed, args.stage, cards)
            try:
                ce.cut(args.key, seed, args.stage)
            except SystemExit as e:
                print('skip', seed, e)
    if args.sheet:
        sheet(args.stage, args.key)


if __name__ == '__main__':
    main()
