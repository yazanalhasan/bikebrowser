# -*- coding: utf-8 -*-
"""Record the outpainted sprites in the art manifest and the stage.

    python scripts/art/outpaint_sprite_manifest.py --stage <dir> fish=92005 food_chain=92002 ...

Run after outpaint_sprite.py --write. Reads the stage's gen_log.jsonl,
so nothing about a generation is typed twice.
"""
import argparse
import hashlib
import io
import json
import os

from PIL import Image

import outpaint_sprite as osp

NOTES = {
    'fish': 'the tail fin is closed with its outline and two fork tips instead of ending '
            'on the image edge; eight seeds tried, the others grew a second fin or debris',
    'food_chain': 'the tray\'s right-hand rim closes round its corner and the tweezers are '
                  'whole',
    'old_crate': 'the left side and the bottom of the crate, which the image edge cut off; '
                 'the left edge is a little ragged. 66 magenta key pixels between the slats '
                 'set to the sprite\'s darkest colour',
}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--stage', required=True)
    ap.add_argument('picks', nargs='+', help='name=seed')
    args = ap.parse_args()
    stage = args.stage.replace('\\', '/')
    picks = {p.split('=')[0]: int(p.split('=')[1]) for p in args.picks}
    log = [json.loads(line) for line in io.open(os.path.join(stage, 'gen_log.jsonl'),
                                                encoding='utf-8') if line.strip()]
    path = os.path.join(osp.REPO, 'docs', 'act1-art-manifest.json')
    raw = io.open(path, encoding='utf-8').read()
    doc = json.loads(raw)
    entries = {}

    def walk(o):
        if isinstance(o, list):
            for v in o:
                walk(v)
        elif isinstance(o, dict):
            if isinstance(o.get('slot'), str):
                entries[o.get('target_repo_path', '')] = o
            for v in o.values():
                walk(v)

    walk(doc)
    reference = ('own shipped art only: each input image is the project\'s own sprite. '
                 'No owner photo or outside image.')
    record = {'what': 'three sprites finished where the edge of their image had cut them',
              'review': '51c6d36 item 4: fish tail, food_chain, old_crate',
              'chain': ['scripts/art/outpaint_sprite.py: the shipped sprite nearest-upscaled '
                        'on a 1024 canvas, everything outside it inpainted (sd_xl_base_1.0 + '
                        'bbact1style_v2 0.6 + pixel-art-xl 1.0); then keyed, downscaled, only '
                        'pixels beyond the old image on the cut side kept, snapped to the '
                        'sprite\'s own colours, original pixels restored exactly'],
              'gpu': {'used': 0, 'note': 'the ComfyUI on 8188 holds its models on GPU 0. '
                                         'Not the Spark.',
                      'gpu_seconds': round(sum(g['seconds'] for g in log), 1)},
              'reference_use': reference, 'sprites': {}, 'generations': log}
    for name, seed in picks.items():
        rel = osp.SPRITES[name]['file']
        full = os.path.join(osp.REPO, rel)
        size = list(Image.open(full).size)
        sha = hashlib.sha256(open(full, 'rb').read()).hexdigest()[:16]
        tried = sorted({g['seed'] for g in log if g['layer'] == name})
        e = entries[rel]
        e['size'] = size
        e['outpaint'] = {
            'date': '2026-11-28', 'script': 'scripts/art/outpaint_sprite.py', 'seed': seed,
            'seeds_tried': tried, 'sha256_16': sha, 'gpu_used': 0,
            'staging': stage.split('executive-brain/')[-1],
            'reference_use': reference, 'what': NOTES[name],
        }
        record['sprites'][name] = {'file': rel, 'size': size, 'sha256_16': sha, 'seed': seed,
                                   'seeds_tried': tried, 'qa': 4 if name != 'fish' else 3,
                                   'notes': NOTES[name]}
    io.open(path, 'w', encoding='utf-8', newline='').write(
        json.dumps(doc, indent=2, ensure_ascii=False) + ('\n' if raw.endswith('\n') else ''))
    io.open(os.path.join(stage, 'manifest.json'), 'w', encoding='utf-8', newline='\n').write(
        json.dumps(record, indent=2) + '\n')
    print(json.dumps({k: (v['size'], v['sha256_16']) for k, v in record['sprites'].items()}))


if __name__ == '__main__':
    main()
