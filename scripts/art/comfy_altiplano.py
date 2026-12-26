# -*- coding: utf-8 -*-
"""Generate the Altiplano ground tile, salt crust and brine jar with the local Act 1 SDXL chain.

    python scripts/art/comfy_altiplano.py --stage <dir> [--only ground salt jar] [--seeds 32]

Prompts only (no image of any kind reaches the model). sd_xl_base_1.0 + bbact1style_v2 + pixel-art-xl +
sdxl_vae through a ComfyUI already listening on 127.0.0.1:8188; start it with CUDA_VISIBLE_DEVICES set to the
card you mean to use. After every image the Windows System log is read, and the run stops on any new
nvlddmkm or WHEA-17 event. Every image gets a line in <stage>/gen_log.jsonl. Cutting is altiplano_cut.py.
"""
import argparse
import datetime
import os
import subprocess

import comfy_backdrop as cb

cb.STYLE_LORA = 'bbact1style_v2.safetensors'

NEG_TILE = ('plants, grass tufts, bush, cactus, water, sky, horizon, perspective, side view, objects, character, '
            'shadow of object, high contrast, bricks, paving, cobblestone, tiles, grid lines, boulders, ')

SPECS = {
    'ground': {
        'prompt': ('pixel art, seamless dusty high desert ground texture, top-down view from directly above, flat '
                   'packed tan earth with fine grit and many tiny small pebbles, muted warm ochre and light brown, '
                   'very low contrast, quiet and even, flat lighting, 16-bit game ground tile, fills the whole image'),
        'negative': NEG_TILE, 'seed': 91000, 'style_weight': 0.35, 'pixel_weight': 1.1,
    },
    # "salt flat crust ... low polygonal ridges" (seeds 92000-92031) came back as brick walling. Cracked dry mud
    # is what SDXL draws reliably as ground, so the crust is that, pale.
    'salt': {
        'prompt': ('pixel art, seamless deeply cracked dry lake bed texture, top-down view from directly above, large '
                   'irregular polygonal plates of pale cream dried clay, thin soft tan crack lines, low contrast, flat '
                   'even lighting, game ground tile texture, fills the whole image'),
        'negative': NEG_TILE + 'pebbles, stones, rocks, wall, rows, stripes, squares, pure white, snow, blue, ',
        'seed': 92100, 'style_weight': 0.3, 'pixel_weight': 1.1,
    },
    'jar': {
        'prompt': ('pixel art game item icon of one single clear glass jar with a plain grey metal screw lid, a '
                   'little cloudy brine in the bottom third, the upper glass empty and see-through so the background '
                   'shows through it, small white highlight on the glass, dark brown outline, centred, on a plain '
                   'flat solid magenta background'),
        'negative': ('label, text, letters, hand, table, shadow, multiple jars, sprite sheet, lavender, flowers, '
                     'full jar, opaque, cork, ribbon, cropped, border, frame, '),
        'seed': 93000, 'style_weight': 0.6, 'pixel_weight': 1.1,
    },
}

# Get-WinEvent: nvlddmkm carries the Xid reports; WHEA-Logger 17 is a corrected PCIe error.
EVENTS = ("$e = Get-WinEvent -FilterHashtable @{LogName='System';StartTime=[datetime]'%s'} -ErrorAction "
          "SilentlyContinue | Where-Object { $_.ProviderName -eq 'nvlddmkm' -or ($_.ProviderName -match "
          "'WHEA' -and $_.Id -eq 17) }; if ($e) { $e | ForEach-Object { '{0} {1} {2}' -f "
          "$_.TimeCreated, $_.ProviderName, $_.Id } }")


def gpu_events(since):
    out = subprocess.run(['powershell', '-NoProfile', '-Command', EVENTS % since],
                         capture_output=True, text=True, timeout=90)
    return out.stdout.strip()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--stage', required=True)
    ap.add_argument('--only', nargs='+', choices=sorted(SPECS), default=list(SPECS))
    ap.add_argument('--seeds', type=int, default=32)
    ap.add_argument('--since', default=None, help='watch for GPU events from this local ISO time')
    args = ap.parse_args()
    os.makedirs(args.stage, exist_ok=True)
    since = args.since or datetime.datetime.now().isoformat(timespec='seconds')
    cards = cb.check_gpus()
    for name in args.only:
        for i in range(args.seeds):
            bad = gpu_events(since)
            if bad:
                raise SystemExit('GPU EVENT, stopping:\n' + bad)
            spec = dict(SPECS[name], size=(1024, 1024), target=(128, 128))
            spec['seed'] += i
            cb.generate('%s_%d' % (name, spec['seed']), spec, args.stage, cards)
    bad = gpu_events(since)
    if bad:
        raise SystemExit('GPU EVENT after the last image:\n' + bad)
    print('done, no nvlddmkm / WHEA 17 events since', since)


if __name__ == '__main__':
    main()
