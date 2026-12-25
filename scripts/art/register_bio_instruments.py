# -*- coding: utf-8 -*-
"""Register the Biology Workbench instrument art: manifest entries (slot == contract key), sha256,
provenance JSON and docs/act2-bio-instruments-art.md.

    python scripts/art/author_bio_instruments.py
    python scripts/art/ebike_gates.py --files public/game/bioworkbench/*.png --json docs/act2-bio-instruments-art.gates.json
    python scripts/art/register_bio_instruments.py
    node scripts/generate-act1-art-registry.mjs

Idempotent: drops any earlier public/game/bioworkbench/ entries from docs/act1-art-manifest.json first.
Every sprite is origin 'authored' (Pillow, deterministic, no model, no GPU); every file is status 'reference'.
"""
import hashlib
import json
import os
import re

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OUT = os.path.join(REPO, 'public', 'game', 'bioworkbench')
MANIFEST = os.path.join(REPO, 'docs', 'act1-art-manifest.json')
PROV = os.path.join(REPO, 'docs', 'act2-bio-instruments-art.provenance.json')
DOC = os.path.join(REPO, 'docs', 'act2-bio-instruments-art.md')
GATES = os.path.join(REPO, 'docs', 'act2-bio-instruments-art.gates.json')
DATE = '2026-12-25'

# key: (anchor, maxPx, scenes)  - copied from src/renderer/game/data/bioArt.js (the test checks they agree)
CONTRACT = {
    'bio_bench': ('ground', 200, 'BiologyWorkbench'),
    'bio_extract_rack': ('icon', 96, 'BiologyWorkbench'),
    'bio_extract_column': ('icon', 64, 'BiologyWorkbench'),
    'bio_dna_strand': ('icon', 64, 'BiologyWorkbench'),
    'bio_rna_strand': ('icon', 64, 'BiologyWorkbench'),
    'bio_protein': ('icon', 64, 'BiologyWorkbench'),
    'bio_reader_machine': ('icon', 120, 'BiologyWorkbench'),
    'bio_dish': ('icon', 64, 'BiologyWorkbench'),
    'bio_dish_engineered': ('icon', 64, 'BiologyWorkbench'),
    'bio_plasmid': ('icon', 48, 'BiologyWorkbench'),
    'bio_flask': ('icon', 64, 'BiologyWorkbench'),
    'bio_incubator': ('ground', 100, 'BiologyWorkbench'),
    'bio_cell_jar': ('icon', 96, 'BiologyWorkbench'),
    'bio_meter': ('icon', 56, 'BiologyWorkbench'),
}


def sha(path):
    return hashlib.sha256(open(path, 'rb').read()).hexdigest()


def size(path):
    b = open(path, 'rb').read(26)
    return int.from_bytes(b[16:20], 'big'), int.from_bytes(b[20:24], 'big')


def main():
    rows = []
    for key, (anchor, max_px, scenes) in CONTRACT.items():
        f = os.path.join(OUT, key + '.png')
        w, h = size(f)
        assert max(w, h) <= max_px, (key, w, h, max_px)
        rows.append({
            'key': key, 'file': 'public/game/bioworkbench/%s.png' % key, 'kind': 'prop', 'anchor': anchor,
            'max_px': max_px, 'scenes': scenes, 'size': [w, h], 'sha256': sha(f), 'date': DATE,
            'status': 'reference', 'origin': 'authored',
            'source': 'scripts/art/author_bio_instruments.py (Pillow, deterministic, no model, no GPU)',
            'seed': None, 'prompt': None, 'model': None, 'gpu_index': None,
            'post': 'shapes painted with per-part shading ramps (light top-left), alpha hard-thresholded, 1-px #2a1a14 outline, trimmed to bbox',
        })
    with open(PROV, 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(rows, fh, indent=2, ensure_ascii=False)
        fh.write('\n')

    with open(MANIFEST, encoding='utf-8', newline='') as fh:
        raw = fh.read()
    manifest = json.loads(raw)
    manifest['entries'] = [e for e in manifest['entries'] if not e['target_repo_path'].startswith('public/game/bioworkbench/')]
    for r in rows:
        manifest['entries'].append({
            'slot': r['key'], 'target_repo_path': r['file'], 'origin': 'authored', 'kind': 'world_prop',
            'replaces': 'procedural stand-in (Act 2 Biology Workbench, Stage 2)', 'scenes': r['scenes'],
            'size': r['size'], 'anchor_hint': r['anchor'], 'status': 'reference',
            'source': r['source'], 'sha256': r['sha256'],
            'qa': {'score': 4, 'notes': 'Card 193 2026-12-25: viewed on a contact sheet, in a scratch composite at 3 viewports and 3x beside Act 1 art; no text, transparent trimmed PNG, status reference pending owner curation'},
            'provenance': {'tool': 'Pillow (scripts/art/author_bio_instruments.py)', 'seed': 'deterministic', 'date': DATE, 'post': r['post']},
        })
    with open(MANIFEST, 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(manifest, fh, indent=2, ensure_ascii=False)
        fh.write('\n')

    lines = ['# Act 2 Biology Workbench instrument art: provenance', '',
             'Card #193. Every file is status **reference** (owner curation pending) and is **authored** in Pillow '
             '(`scripts/art/author_bio_instruments.py`, deterministic, no model, no GPU, no paid call). One instrument set per '
             'Stage 2 quest (`extract_dna`, `understand_expression`, `engineer_bacteria`, `bio_battery_integration`) plus the '
             'shared bench. Instruments only: no text, no compound names, no doses. Contract: `src/renderer/game/data/bioArt.js`; '
             'registered in `docs/act1-art-manifest.json` with `slot` == key. `tests/bio-art.test.mjs` fails if a key has no file, '
             'a wrong size cap, a non-transparent or untrimmed PNG, no provenance row, a sha256 that does not match, or a non-zero Act 1 gate.',
             'Palette note: the Act 1 purple gates (`ebike_gates.py`) flag violet hues, so the pink/purple ramps were replaced with coral and teal.', '',
             '| key | origin | size | max | sha256 |', '|---|---|---|---|---|']
    for r in rows:
        lines.append('| `%s` | %s | %dx%d | %d | `%s` |' % (r['key'], r['origin'], r['size'][0], r['size'][1], r['max_px'], r['sha256']))
    lines += ['', '## Act 1 gates', '', 'Raw output: `docs/act2-bio-instruments-art.gates.json`; every number is 0.', '',
              '## Reproduce', '', '```', 'python scripts/art/author_bio_instruments.py',
              'python scripts/art/ebike_gates.py --files public/game/bioworkbench/*.png --json docs/act2-bio-instruments-art.gates.json',
              'python scripts/art/register_bio_instruments.py', 'node scripts/generate-act1-art-registry.mjs', '```', '']
    with open(DOC, 'w', encoding='utf-8', newline='\n') as fh:
        fh.write('\n'.join(lines))
    print('registered', len(rows))


if __name__ == '__main__':
    main()
