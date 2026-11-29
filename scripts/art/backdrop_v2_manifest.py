# -*- coding: utf-8 -*-
"""Promote the v2 backdrop out of staging and record how it was made.

    python scripts/art/backdrop_v2_manifest.py --stage <dir>

Copies sky, peaks, foothills and flat from the stage into the game,
rewrites their entries in docs/act1-art-manifest.json from the stage's
gen_log.jsonl, and writes the stage's own manifest.json. Nothing here
is typed by hand that the log already knows.
"""
import argparse
import hashlib
import io
import json
import os
import shutil

from PIL import Image

import backdrop_v2_finish as fin
import backdrop_v2_pano as pano
import comfy_backdrop_v2 as v2

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
DEST = 'public/assets/game/act1/backdrop/drywash_%s.png'
HEROES = {'sky': 71116, 'peaks': 71204, 'foothills': 71305}
QA = {
    'sky': (4, 'L0 sunset sky: red-orange with orange and gold cloud, gold streaks low down, '
               'and a band of violet dusk between the clouds near the top (owner decision b); '
               '4 world px per art pixel; the bottom 170 rows are behind the other layers'),
    'peaks': (4, 'L1 far range: snow-capped granite behind rust-brown ridges; 2 world px per art '
                 'pixel, the same as the near flat; joins between panels healed; the pale crag '
                 'in the saddle removed (owner, 2026-11-28)'),
    'foothills': (4, 'L2 foothills: rounded red-brown hills over a sunlit plain; 2 world px per '
                     'art pixel; the far mesas in the haze are cut away with the sky; the '
                     'change of tone where two panels met is healed (owner, 2026-11-28)'),
}
DECISION = ('owner decision 2026-11-28 (a): redo the sky, peaks and hills in the v2 style so '
            'the whole backdrop matches the ground and flat')


def sha16(path):
    return hashlib.sha256(open(path, 'rb').read()).hexdigest()[:16]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--stage', required=True)
    args = ap.parse_args()
    stage = args.stage.replace('\\', '/')
    log = [json.loads(line) for line in io.open(os.path.join(stage, 'gen_log.jsonl'),
                                                encoding='utf-8') if line.strip()]

    for name in ('sky', 'peaks', 'foothills', 'flat'):
        shutil.copyfile(os.path.join(stage, name + '.png'), os.path.join(REPO, DEST % name))

    path = os.path.join(REPO, 'docs', 'act1-art-manifest.json')
    raw = io.open(path, encoding='utf-8').read()
    doc = json.loads(raw)
    entries = {}

    def walk(o):
        if isinstance(o, list):
            for v in o:
                walk(v)
        elif isinstance(o, dict):
            if isinstance(o.get('slot'), str):
                entries[o['slot']] = o
            for v in o.values():
                walk(v)

    walk(doc)
    record = {'what': 'Dry Wash sky, peaks and foothills in the v2 style, with a violet band',
              'decisions': [DECISION,
                            'owner decision 2026-11-28 (b): add a little violet back (a subtle '
                            'band near the top or horizon); keep the red-orange as the base'],
              'reference_use': 'none: prompts only. No owner photo or outside image reached '
                               'any model; continuation panels start from the layer\'s own '
                               'generated panel',
              'gpu': {'used': 0, 'note': 'the ComfyUI on 8188 holds its models on GPU 0. '
                                         'Not the Spark.',
                      'gpu_seconds': round(sum(g['seconds'] for g in log), 1)},
              'layers': {}, 'generations': log}

    for name in ('sky', 'peaks', 'foothills'):
        file = os.path.join(REPO, DEST % name)
        hero = [g for g in log if g['layer'] == name and g['seed'] == HEROES[name]][-1]
        # Only the continuations that are in the panorama that shipped.
        # The first attempt (blank canvas, denoise 1.0) is in the log
        # and in the stage's rejected folder.
        cont = [g for g in log if g['layer'] == name + '_pano' and g['denoise'] == pano.DENOISE]
        heals = [g for g in log if g['layer'] == name + '_heal']
        rejected = [{'file': g['file'], 'seed': g['seed'],
                     'why': 'not chosen; see the contact sheets in the stage'}
                    for g in log if g['layer'] == name and g['seed'] != HEROES[name]]
        scale, width, left, top, bottom = fin.WINDOWS[name]
        post = ('scripts/art/backdrop_v2_pano.py: the hero panel continued sideways %d times '
                '(each continuation keeps %d px of the picture so far and repaints the rest, '
                'started from that picture mirrored, denoise %.1f); '
                'scripts/art/backdrop_v2_finish.py: %dx nearest downscale, a %d-wide window '
                'from column %d, rows %d-%d'
                % (len(cont), pano.KEEP, pano.DENOISE, scale, width, left, top, bottom))
        if heals:
            post += ('; scripts/art/backdrop_v2_pano.py --heal: a %d px band across each of '
                     'the %d joins repainted with both sides in view (denoise %.2f)'
                     % (2 * pano.HEAL_BAND, len(heals), pano.HEAL_DENOISE))
        if fin.ERASE.get(name):
            post += '; taken off the skyline by hand (columns, row): %s' % fin.ERASE[name]
        if name == 'sky':
            post += ('; rows below the art filled with its own last rows turned over (hidden '
                     'behind the other layers); violet band: dark sky pixels (value <= %.2f) in '
                     'rows %d-%d set to hue %d by an ordered dither, full strength rows %d-%d; '
                     'shared 48-colour palette with %d places kept for the violet'
                     % (fin.VIOLET_MAX_VALUE, fin.VIOLET_ROWS[0], fin.VIOLET_ROWS[3],
                        fin.VIOLET_HUE, fin.VIOLET_ROWS[1], fin.VIOLET_ROWS[2],
                        fin.VIOLET_COLOURS))
        else:
            post += ('; sky flooded away from the top edge and anything not standing on the '
                     'bottom edge dropped; shared 48-colour palette')
        e = entries['drywash_' + name]
        e['source'] = ('comfyui sdxl + bbact1style_v2 + pixel-art-xl, one panel continued into '
                       'a panorama; staging ' + stage)
        e['size'] = list(Image.open(file).size)
        e['qa'] = {'score': QA[name][0], 'notes': QA[name][1]}
        e['provenance'] = {
            'tool': 'COMFYUI', 'host': 'i9 C:\\AI\\ComfyUI 0.22.0',
            'model': hero['model'], 'vae': hero['vae'], 'loras': hero['loras'],
            'workflow': 'scripts/art/comfy_backdrop_v2.py, scripts/art/backdrop_v2_pano.py',
            'prompt': hero['prompt'], 'negative': hero['negative_prompt'],
            'seed': [hero['seed']] + [g['seed'] for g in cont],
            'steps': 30, 'cfg': 7.0, 'sampler': 'dpmpp_2m', 'scheduler': 'karras',
            'denoise': 1.0, 'continuation_denoise': pano.DENOISE,
            'init_image': None,
            'continuation_init_image': cont[0]['init_image'] if cont else None,
            'resolution': hero['resolution'], 'post': post, 'staging': stage,
            'reference_use': 'none: prompts only. No reference image was given to any model, '
                             'traced, or copied; continuations start from this layer\'s own '
                             'generated panel',
            'heal_seeds': [g['seed'] for g in heals],
            'sha256_16': sha16(file), 'gpu_used': 0,
            'decision': DECISION, 'rejected': rejected,
        }
        if name == 'sky':
            e['provenance']['violet_band'] = (
                'owner decision 2026-11-28 (b): add a little violet back; keep the red-orange '
                'as the base')
        record['layers'][name] = {'file': DEST % name, 'size': e['size'],
                                  'sha256_16': e['provenance']['sha256_16'],
                                  'seeds': e['provenance']['seed'], 'qa': QA[name][0],
                                  'notes': QA[name][1]}

    flat = entries['drywash_flat']
    flat_file = os.path.join(REPO, DEST % 'flat')
    flat['provenance']['sha256_16'] = sha16(flat_file)
    flat['provenance']['repalette'] = {
        'date': '2026-11-28', 'stage': stage,
        'what': 'same stitched art (flat_stitched.png, unchanged); requantised to the shared '
                'palette rebuilt with the v2 sky, peaks and foothills',
    }
    record['layers']['flat'] = {'file': DEST % 'flat', 'size': list(Image.open(flat_file).size),
                                'sha256_16': flat['provenance']['sha256_16'],
                                'notes': 'art unchanged; requantised to the new shared palette'}

    io.open(path, 'w', encoding='utf-8', newline='').write(
        json.dumps(doc, indent=2, ensure_ascii=False) + ('\n' if raw.endswith('\n') else ''))
    io.open(os.path.join(stage, 'manifest.json'), 'w', encoding='utf-8', newline='\n').write(
        json.dumps(record, indent=2) + '\n')
    print(json.dumps({k: (v['size'], v['sha256_16']) for k, v in record['layers'].items()}))


if __name__ == '__main__':
    main()
