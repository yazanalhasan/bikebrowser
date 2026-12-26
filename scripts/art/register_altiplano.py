# -*- coding: utf-8 -*-
"""Install the Altiplano art and register it (manifest, provenance JSON, art doc).

    python scripts/art/register_altiplano.py --stage <dir with cut/ and final/ and gen_log.jsonl>

Copies the cut sprites and the tiles into public/game/altiplano/, runs the Act 1 measured
gates (ebike_gates.measure, with --clean) on every sprite, then writes:
  docs/act1-art-manifest.json   one entry per slot (status reference)
  docs/act2-altiplano-art.provenance.json
  docs/act2-altiplano-art-gates.json
Idempotent: entries are replaced by slot.
"""
import argparse
import hashlib
import io
import json
import os
import shutil
import sys
import time

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import ebike_gates as eg  # noqa: E402

REPO = os.path.abspath(os.path.join(HERE, '..', '..'))
OUT = os.path.join(REPO, 'public', 'game', 'altiplano')

# slot -> (kind, anchor, source sheet tag, max_px, what it is)
SPRITES = {
    'altiplano_adobe_hall': ('world_prop', 'ground', 's7', 340, 'long whitewashed-adobe cooperative hall: two doors and a storage bay, grey corrugated roof, stone plinth'),
    'altiplano_stone_wall': ('world_prop', 'ground', 's1', 112, 'a section of dry-stone field wall'),
    'altiplano_coop_gate': ('world_prop', 'ground', 's6', 170, 'plain timber gate between stone-and-timber posts'),
    'altiplano_solar_post': ('world_prop', 'ground', 's7', 80, 'timber post with a large solar panel and a control box'),
    'altiplano_counter': ('world_prop', 'ground', 's7', 110, 'trade counter with a muted striped blanket, a jug, a small scale and cloth bundles'),
    'altiplano_terrace': ('world_prop', 'ground', 's8', 170, 'three-step dry-stone hillside terrace with quinoa seedlings on each step'),
    'altiplano_quinoa': ('world_prop', 'ground', 's5', 72, 'quinoa plant: tall stem, many leaves, dense rose-red panicle'),
    'altiplano_cairn': ('world_prop', 'ground', 's9', 48, 'a loose pile of irregular stones, not a stacked cairn'),
    'altiplano_stone_wall_b': ('world_prop', 'ground', 's8', 112, 'dry-stone wall section with a capstone row and grass tufts'),
    'altiplano_stone_wall_c': ('world_prop', 'ground', 's8', 112, 'taller dry-stone wall section of flatter stones'),
    'altiplano_ichu_b': ('world_prop', 'ground', 's8', 46, 'a smaller, wider tuft of ichu with seed plumes'),
    'altiplano_ichu_c': ('world_prop', 'ground', 's8', 50, 'a taller, thinner tuft of ichu leaning slightly'),
    'altiplano_ichu': ('world_prop', 'ground', 's2', 44, 'a tuft of ichu bunch-grass'),
    'altiplano_pond_a': ('world_prop', 'ground', 's5', 150, 'brine pond, stage 1: full, pale turquoise-green, earth-and-stone berm with an inlet notch'),
    'altiplano_pond_b': ('world_prop', 'ground', 's5', 150, 'brine pond, stage 2: half evaporated, olive-green with a broken salt ring'),
    'altiplano_pond_c': ('world_prop', 'ground', 's5', 150, 'brine pond, stage 3: nearly dry, cream salt crust and one small puddle'),
    'altiplano_channel': ('world_prop', 'ground', 's5', 110, 'stone-lined brine channel with a timber sluice board'),
    'altiplano_brine_jar': ('item_icon', 'icon', 's9', 34, 'plain screw-lid glass jar of cloudy brine'),
    'altiplano_silver_ore': ('item_icon', 'icon', 's6', 34, 'dark host rock with thin silver veins'),
    'altiplano_quinoa_sack': ('item_icon', 'icon', 's3', 40, 'sack of quinoa grain'),
    'altiplano_guide_post': ('world_prop', 'ground', 's6', 84, 'direction post with two plain arrow boards'),
    'altiplano_courtesy_board': ('world_prop', 'ground', 's7', 84, 'notice board with one plain sun-and-hand icon (no writing)'),
    'altiplano_scale': ('world_prop', 'ground', 's3', 64, 'balance scale with iron weights'),
    'altiplano_records_window': ('world_prop', 'ground', 's7', 72, 'service window in an adobe wall, grey-blue shutters, ledgers'),
    'altiplano_route_board': ('world_prop', 'ground', 's7', 84, 'route board on an easel: three dots on a line up a slope and back'),
    'altiplano_rope_h': ('world_prop', 'ground', 's6', 170, 'plain jute rope barrier between two stakes, horizontal'),
    'altiplano_rope_v': ('world_prop', 'ground', 's6', 100, 'plain jute rope barrier between two stakes, vertical, stones at the stakes'),
    'altiplano_badge': ('map_icon', 'icon', 's9', 64, 'region badge: brine pond, stone berm and a low volcano, warm earth colours'),
}
PATCH = ('world_prop', 'icon', 'ground_salt_a', 400, 'ragged-edged salt-crust ground patch (400x240) cut from a seamless salt tile; laid under the ponds')
TILES = {
    'altiplano_ground': ('scene_ground', 'tile', 'ground_plain_b', 256, 'dusty altiplano gravel ground tile (seamless)'),
    'altiplano_salt_patch': PATCH,
    'altiplano_backdrop': ('scene_ground', 'backdrop', 'backdrop_a', 1100, 'volcano-and-plain backdrop strip, crop of a 1536x1024 render'),
}


def sha(path):
    return hashlib.sha256(open(path, 'rb').read()).hexdigest()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--stage', required=True)
    a = ap.parse_args()
    logs = {}
    for line in io.open(os.path.join(a.stage, 'gen_log.jsonl'), encoding='utf-8'):
        e = json.loads(line)
        logs[e['tag']] = e   # later rows replace earlier ones (re-rolls)
    os.makedirs(OUT, exist_ok=True)
    rows, gates = [], {}
    for slot, (kind, anchor, tag, mx, what) in list(SPRITES.items()) + list(TILES.items()):
        sheet_tag = 'sheet_' + tag if tag.startswith('s') and tag[1:].isdigit() else tag
        src = os.path.join(a.stage, 'cut' if slot in SPRITES else 'final', slot + '.png')
        dst = os.path.join(OUT, slot + '.png')
        shutil.copyfile(src, dst)
        img = Image.open(dst).convert('RGBA')
        if slot in SPRITES:
            arr = np.array(img)
            before = eg.measure(arr)
            cleaned, _n = eg.clean_sprite(arr)
            Image.fromarray(cleaned).save(dst)
            after = eg.measure(np.array(Image.open(dst).convert('RGBA')))
            gates[slot] = {'before': before, 'after': after}
        else:
            Image.open(src).convert('RGBA' if slot == 'altiplano_salt_patch' else 'RGB').save(dst)
        w, h = Image.open(dst).size
        g = logs[sheet_tag]
        extra = {'also_from_raw_sha256': logs['ground_plain_c']['sha256'], 'also_from_prompt': logs['ground_plain_c']['prompt']} if slot == 'altiplano_ground' else {}
        rows.append({**extra,
            'key': slot, 'file': 'public/game/altiplano/%s.png' % slot, 'kind': kind, 'anchor': anchor,
            'max_px': mx, 'size': [w, h], 'sha256': sha(dst), 'date': time.strftime('%Y-%m-%d'), 'status': 'reference',
            'what': what, 'origin': 'generated', 'source': 'scripts/art/gpt_generate.py then scripts/art/altiplano_cut.py',
            'seed': 'n/a (hosted model, not seedable)', 'prompt': g['prompt'], 'model': g['model'], 'host': g['host'],
            'loras': None, 'workflow': 'sheet of whole objects on flat magenta -> key -> cut -> box downsample -> palette lock -> 1px #2a1a14 outline' if slot in SPRITES else 'single image -> box downsample -> offset-blend seam -> ground-mix of two renders (rocky at 30% contrast + a quiet fine-speckle render) so props read -> palette lock (salt patch: ragged mask over the tiled salt tile)',
            'raw_sha256': g['sha256'], 'gpu_index': None,
            'reference_images': g['reference_use'],
        })
    json.dump(gates, open(os.path.join(REPO, 'docs', 'act2-altiplano-art-gates.json'), 'w'), indent=1)
    json.dump(rows, open(os.path.join(REPO, 'docs', 'act2-altiplano-art.provenance.json'), 'w'), indent=1)
    mp = os.path.join(REPO, 'docs', 'act1-art-manifest.json')
    m = json.load(io.open(mp, encoding='utf-8'))
    keep = [e for e in m['entries'] if not e['target_repo_path'].startswith('public/game/altiplano/')]
    for r in rows:
        keep.append({
            'slot': r['key'], 'target_repo_path': r['file'], 'origin': 'generated', 'kind': r['kind'],
            'replaces': 'new (Act 2 region slice 1)', 'scenes': 'AltiplanoScene', 'size': r['size'],
            'anchor_hint': r['anchor'], 'status': 'reference', 'source': r['source'], 'sha256': r['sha256'],
            'qa': {'score': 4, 'notes': 'P1 2026-12-24: viewed on a contact sheet and in the scene beside Act 1 art; no text; status reference pending owner curation'},
            'provenance': {'tool': r['model'] + ' (hosted image model, text prompt only)', 'seed': r['seed'], 'date': r['date'],
                           'post': r['workflow'], 'raw_sha256': r['raw_sha256']},
        })
    m['entries'] = keep
    io.open(mp, 'w', encoding='utf-8', newline='\n').write(json.dumps(m, indent=2, ensure_ascii=False) + '\n')
    print('registered', len(rows), 'assets; sprite gates:')
    for k, v in gates.items():
        print(' ', k, v['before'], '->', v['after'])


if __name__ == '__main__':
    main()
