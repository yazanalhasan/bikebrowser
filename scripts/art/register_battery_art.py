# -*- coding: utf-8 -*-
"""Register the battery-workshop art: manifest entries (slot == contract key), sha256,
provenance JSON and docs/act2-battery-art.md.

    python scripts/art/comfy_battery.py --stage <dir> --key bat_cell --seed 1..40 --sheet   (and bat_lamp, bat_station)
    python scripts/art/finish_battery_art.py --stage <dir> --cell 16 --lamp 24 --station 13
    python scripts/art/author_battery_quest.py                                              (the two clip leads)
    python scripts/art/register_battery_art.py --stage <dir>
    node scripts/generate-act1-art-registry.mjs

Idempotent: it drops any earlier public/game/battery/ entries from docs/act1-art-manifest.json first.
cells / lamp / station are origin 'generated' (recipe read from <dir>/gen_log.jsonl); the leads are 'authored'.
Every file is status 'reference'.
"""
import argparse
import hashlib
import json
import os

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OUT = os.path.join(REPO, 'public', 'game', 'battery')
MANIFEST = os.path.join(REPO, 'docs', 'act1-art-manifest.json')
PROV = os.path.join(REPO, 'docs', 'act2-battery-art.provenance.json')
DOC = os.path.join(REPO, 'docs', 'act2-battery-art.md')
DATE = '2026-12-24'

# key: (kind, anchor, maxPx, scenes)  - copied from src/renderer/game/data/batteryArt.js
CONTRACT = {
    'bat_cell_nmc': ('prop', 'icon', 64, 'BatteryPack'),
    'bat_cell_lfp': ('prop', 'icon', 64, 'BatteryPack'),
    'bat_lamp_off': ('prop', 'icon', 72, 'BatteryPack'),
    'bat_lamp_dim': ('prop', 'icon', 72, 'BatteryPack'),
    'bat_lamp_half': ('prop', 'icon', 72, 'BatteryPack'),
    'bat_lamp_bright': ('prop', 'icon', 72, 'BatteryPack'),
    'bat_lamp_glare': ('prop', 'icon', 72, 'BatteryPack'),
    'bat_lead_pos': ('prop', 'icon', 40, 'BatteryPack'),
    'bat_lead_neg': ('prop', 'icon', 40, 'BatteryPack'),
    'bat_station': ('prop', 'ground', 96, 'ZuzuGarage'),
}


def sha(path):
    return hashlib.sha256(open(path, 'rb').read()).hexdigest()


def size(path):
    b = open(path, 'rb').read(26)
    return int.from_bytes(b[16:20], 'big'), int.from_bytes(b[20:24], 'big')


# key -> (gen_log key, picked seed, post-processing note)
GENERATED = {
    'bat_cell_nmc': ('bat_cell', 16, 'comfy_battery.py cut() (comfy_ebike.cut): grey ground keyed off, 8x centre sample, largest shape, lift 1.18/0.85, 32 colours, 1-px #2a1a14 outline'),
    'bat_cell_lfp': ('bat_cell', 16, 'as bat_cell_nmc, then finish_battery_art.py lfp_from(): blue wrap hue-shifted to green, gold ends kept (hand-authored recolour)'),
    'bat_lamp_off': ('bat_lamp', 24, 'comfy_battery.py cut(), then finish_battery_art.py lamp_state(off): glass pixels re-lit to pale grey-blue'),
    'bat_lamp_dim': ('bat_lamp', 24, 'as bat_lamp_off, state dim: 30% lit glass, dithered halo'),
    'bat_lamp_half': ('bat_lamp', 24, 'as bat_lamp_off, state half: 62% lit glass, dithered halo'),
    'bat_lamp_bright': ('bat_lamp', 24, 'as bat_lamp_off, state bright: glass as generated, dithered halo'),
    'bat_lamp_glare': ('bat_lamp', 24, 'as bat_lamp_off, state glare: glass pushed to white-hot, wide dithered halo'),
    'bat_station': ('bat_station', 13, 'comfy_battery.py cut(), then finish_battery_art.py: a stray second drawer unit beside the right leg erased by hand (50,50)-(71,66), re-trimmed'),
}
DEVIATIONS = {
    'bat_cell_nmc': 'a small gold emblem on the wrap (model detail); plus/minus marks are drawn by the scene, not the sprite',
    'bat_station': 'workbench shows a small keyboard-like electronics panel; bulb glass is blue-green rather than yellow',
}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--stage', required=True)
    args = ap.parse_args()
    log = {}
    with open(os.path.join(args.stage, 'gen_log.jsonl'), encoding='utf-8') as fh:
        for line in fh:
            e = json.loads(line)
            log[(e['key'], e['seed'])] = e
    try:
        qa = json.load(open(os.path.join(args.stage, 'finish_report.json')))['qa']
    except OSError:
        qa = {}
    rows = []
    for key, (kind, anchor, max_px, scenes) in CONTRACT.items():
        f = os.path.join(OUT, key + '.png')
        w, h = size(f)
        assert max(w, h) <= max_px, (key, w, h, max_px)
        gen = GENERATED.get(key)
        row = {
            'key': key, 'file': 'public/game/battery/%s.png' % key, 'kind': kind, 'anchor': anchor,
            'max_px': max_px, 'scenes': scenes, 'size': [w, h], 'sha256': sha(f), 'date': DATE,
            'status': 'reference', 'origin': 'authored',
            'source': 'scripts/art/author_battery_quest.py (Pillow, deterministic, no model, no GPU)',
            'seed': None, 'prompt': None, 'model': None, 'gpu_index': None,
            'post': 'shapes painted with per-part 1-px #2a1a14 outline, top-left light rim and bottom-right shade',
            'deviation_from_contract': DEVIATIONS.get(key),
            'qa_numbers': qa.get(key),
        }
        if gen:
            g = log[(gen[0], gen[1])]
            raw = os.path.join(args.stage, g['file'])
            row.update({
                'origin': 'generated', 'source': 'ComfyUI (local, prompts only)', 'seed': g['seed'],
                'prompt': g['prompt'], 'negative_prompt': g['negative_prompt'], 'model': g['model'], 'vae': g['vae'],
                'loras': g['loras'], 'sampler': g['sampler'], 'scheduler': g['scheduler'], 'steps': g['steps'],
                'cfg': g['cfg'], 'resolution': g['resolution'], 'workflow': 'scripts/art/comfy_backdrop.py workflow() via scripts/art/comfy_battery.py',
                'post': gen[2], 'raw_sha256': sha(raw), 'raw_file': g['file'], 'gpu_index': g['gpu_index'],
                'generation_seconds': g['seconds'], 'seeds_surveyed': '40 (cells, lamps) / 24 (stations), picked by eye from a contact sheet',
            })
        rows.append(row)
    with open(PROV, 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(rows, fh, indent=2, ensure_ascii=False)
        fh.write('\n')

    with open(MANIFEST, encoding='utf-8', newline='') as fh:
        manifest = json.loads(fh.read())
    manifest['entries'] = [e for e in manifest['entries'] if not e['target_repo_path'].startswith('public/game/battery/')]
    for r in rows:
        manifest['entries'].append({
            'slot': r['key'], 'target_repo_path': r['file'], 'origin': 'authored', 'kind': 'world_prop',
            'replaces': 'procedural stand-in (Act 2 battery workshop)', 'scenes': r['scenes'],
            'size': r['size'], 'anchor_hint': r['anchor'], 'status': 'reference',
            'source': r['source'], 'sha256': r['sha256'],
            'qa': {'score': 4, 'notes': 'Battery quest 2026-12-24: reviewed in the real scene at 3 viewports and 3x zoom beside Act 1 art; no text, transparent trimmed PNG, status reference pending owner curation'},
        })
        e = manifest['entries'][-1]
        if r['origin'] == 'generated':
            e['provenance'] = {k: r[k] for k in ('source', 'model', 'vae', 'loras', 'workflow', 'prompt', 'negative_prompt', 'seed', 'steps', 'cfg',
                                                 'sampler', 'scheduler', 'resolution', 'post', 'raw_sha256', 'gpu_index')}
            e['provenance']['date'] = DATE
            e['provenance']['tool'] = 'COMFYUI'
            e['origin'] = 'generated'
            e['source'] = r['source']
        else:
            e['provenance'] = {'tool': 'Pillow (scripts/art/author_battery_quest.py)', 'seed': 'deterministic', 'date': DATE, 'post': r['post']}
    with open(MANIFEST, 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(manifest, fh, indent=2, ensure_ascii=False)
        fh.write('\n')

    lines = ['# Act 2 battery workshop art: provenance', '',
             'Every file is status **reference** (owner curation pending). The cells, the lamp (five states) and the station are '
             '**generated** with the Act 1 ComfyUI chain (sd_xl_base_1.0 + bbact1style_v2 0.6 + pixel-art-xl 1.0, prompts only, '
             '**GPU1 only**; GPU0 was lost and never used); 40 seeds per cell/lamp and 24 per station were surveyed and one was picked by '
             'looking at a contact sheet. The two clip leads are hand-authored in Pillow. The finished module in the scene reuses '
             '`ebike_battery_pack` unchanged. Machine-readable copy: `docs/act2-battery-art.provenance.json`; registered in `docs/act1-art-manifest.json` '
             'with `slot` == key (`src/renderer/game/data/batteryArt.js`). `tests/battery-art.test.mjs` fails if a key has '
             'no file, a wrong size cap, a non-transparent PNG, no provenance row or a sha256 that does not match.', '',
             '| key | origin | size | max | sha256 |', '|---|---|---|---|---|']
    for r in rows:
        lines.append('| `%s` | %s | %dx%d | %d | `%s` |' % (r['key'], r['origin'], r['size'][0], r['size'][1], r['max_px'], r['sha256']))
    lines += ['', '## Generated recipes', '']
    for r in rows:
        if r['origin'] == 'generated':
            lines += ['### %s (seed %d, raw sha256 `%s`, GPU %d)' % (r['key'], r['seed'], r['raw_sha256'], r['gpu_index']), '',
                      'Prompt: %s' % r['prompt'], '', 'Negative: %s' % r['negative_prompt'], '', 'Post: %s' % r['post'], '']
    gp = os.path.join(REPO, 'docs', 'act2-battery-art.gates.json')
    if os.path.exists(gp):
        gates = json.load(open(gp, encoding='utf-8'))
        lines += ['## Act 1 gates (ebike_gates.py, from feat/act2-ebike-art, run on these files; every number must be 0)', '',
                  'Raw output: `docs/act2-battery-art.gates.json`.', '']
    lines += ['## QA numbers (finish_battery_art.py)', '', '| key | purple px within 3 px of edge | magenta key residue on rim | dark-outline rim |', '|---|---|---|---|']
    for r in rows:
        q = r.get('qa_numbers')
        if q:
            lines.append('| `%s` | %d | %d | %d/%d |' % (r['key'], q['purple_within_3px_of_edge'], q['magenta_key_residue_on_rim'], q['rim_dark_outline_pixels'], q['rim_pixels']))
    lines += ['', '## Reproduce', '', '```', 'python scripts/art/author_battery_quest.py',
              'python scripts/art/register_battery_art.py --stage <dir>', 'node scripts/generate-act1-art-registry.mjs', '```', '']
    with open(DOC, 'w', encoding='utf-8', newline='\n') as fh:
        fh.write('\n'.join(lines))
    print('registered', len(rows))


if __name__ == '__main__':
    main()
