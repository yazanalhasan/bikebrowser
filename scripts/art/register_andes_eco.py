# -*- coding: utf-8 -*-
"""Register the Altiplano species + field-kit art (card #192): manifest entries (slot == contract key), sha256,
provenance JSON (generation recipe for the species from <stage>/gen_log.jsonl) and docs/act2-eco-altiplano-art.md.

    python scripts/art/comfy_andes_species.py --stage <dir> --key vicuna --seed ...        (and llama viscacha flamingo quenua)
    python scripts/art/author_andes_eco.py --stage <picks dir>
    python scripts/art/ebike_gates.py --files public/game/ecology-andes/*.png --json docs/act2-eco-altiplano-art.gates.json
    python scripts/art/register_andes_eco.py --stage <dir>
    node scripts/generate-act1-art-registry.mjs

Idempotent: drops earlier public/game/ecology-andes/ entries from docs/act1-art-manifest.json first.
"""
import argparse
import hashlib
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import author_andes_eco as ae  # noqa: E402

REPO = os.path.abspath(os.path.join(HERE, '..', '..'))
OUT = os.path.join(REPO, 'public', 'game', 'ecology-andes')
MANIFEST = os.path.join(REPO, 'docs', 'act1-art-manifest.json')
PROV = os.path.join(REPO, 'docs', 'act2-eco-altiplano-art.provenance.json')
DOC = os.path.join(REPO, 'docs', 'act2-eco-altiplano-art.md')
CONTRACT_JS = os.path.join(REPO, 'src', 'renderer', 'game', 'data', 'ecologyAndesArt.js')
DATE = '2026-12-25'
GEN = {k: v[0] for k, v in ae.PICKS.items()}        # key -> '<gen key>_<seed>'


def sha(path):
    return hashlib.sha256(open(path, 'rb').read()).hexdigest()


def size(path):
    b = open(path, 'rb').read(26)
    return int.from_bytes(b[16:20], 'big'), int.from_bytes(b[20:24], 'big')


def contract():
    rows = []
    for m in re.finditer(r"key: '(\w+)', file: '[\w.]+', kind: '(\w+)', anchor: '(\w+)', maxPx: (\d+)", open(CONTRACT_JS, encoding='utf-8').read()):
        rows.append((m.group(1), m.group(2), m.group(3), int(m.group(4))))
    assert len(rows) == 7, rows
    return rows


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--stage', required=True)
    args = ap.parse_args()
    log = {}
    with open(os.path.join(args.stage, 'gen_log.jsonl'), encoding='utf-8') as fh:
        for line in fh:
            e = json.loads(line)
            log[(e['key'], e['seed'])] = e
    rows = []
    for key, kind, anchor, max_px in contract():
        f = os.path.join(OUT, key + '.png')
        w, h = size(f)
        assert max(w, h) <= max_px, (key, w, h, max_px)
        row = {'key': key, 'file': 'public/game/ecology-andes/%s.png' % key, 'kind': 'world_prop', 'anchor': anchor, 'max_px': max_px,
               'scenes': 'Altiplano field trip / ecology', 'size': [w, h], 'sha256': sha(f), 'date': DATE, 'status': 'reference',
               'origin': 'authored', 'source': 'scripts/art/author_andes_eco.py (Pillow, deterministic, no model, no GPU)',
               'seed': None, 'prompt': None, 'model': None, 'gpu_index': None,
               'post': 'shapes painted per part with a 1-px #2a1a14 outline, top-left light rim and bottom-right shade'}
        if key in GEN:
            stem = GEN[key]
            gkey, seed = stem.rsplit('_', 1)
            g = log[(gkey, int(seed))]
            raw = os.path.join(args.stage, g['file'])
            row.update({
                'origin': 'generated', 'source': 'ComfyUI (local, prompts only)', 'seed': g['seed'], 'prompt': g['prompt'],
                'negative_prompt': g['negative_prompt'], 'model': g['model'], 'vae': g['vae'], 'loras': g['loras'],
                'sampler': g['sampler'], 'scheduler': g['scheduler'], 'steps': g['steps'], 'cfg': g['cfg'], 'resolution': g['resolution'],
                'workflow': 'scripts/art/comfy_backdrop.py workflow() via scripts/art/comfy_ebike.py generate()/cut() and comfy_andes_species.py',
                'post': 'comfy_ebike.cut(): grey ground keyed off, 8x centre sample, largest shape, lift 1.18/0.85, 32 colours, 1-px #2a1a14 outline, box downscale to the cap; then author_andes_eco.py: ' + ae.PICKS[key][1] + '; then ebike_gates.clean_sprite() (Act 1 Lab-purple rim clean-up)',
                'raw_sha256': sha(raw), 'raw_file': g['file'], 'gpu_index': g['gpu_index'], 'generation_seconds': g['seconds'],
                'seeds_surveyed': '12-14 per species (vicuna and llama also a first prompt that drew deer, dropped), picked by eye from a contact sheet',
            })
        rows.append(row)
    with open(PROV, 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(rows, fh, indent=2, ensure_ascii=False)
        fh.write('\n')
    with open(MANIFEST, encoding='utf-8', newline='') as fh:
        manifest = json.loads(fh.read())
    manifest['entries'] = [e for e in manifest['entries'] if not e['target_repo_path'].startswith('public/game/ecology-andes/')]
    for r in rows:
        e = {'slot': r['key'], 'target_repo_path': r['file'], 'origin': r['origin'], 'kind': 'world_prop',
             'replaces': 'procedural stand-in (Act 2 Altiplano ecology)', 'scenes': r['scenes'], 'size': r['size'],
             'anchor_hint': r['anchor'], 'status': 'reference', 'source': r['source'], 'sha256': r['sha256'],
             'qa': {'score': 4, 'notes': 'Altiplano species/kit 2026-12-25: reviewed on a contact sheet and in a scratch in-scene composite at 3 viewports and 3x beside Act 1 art; no text, no people, transparent trimmed PNG, status reference pending owner curation'}}
        if r['origin'] == 'generated':
            e['provenance'] = {k: r[k] for k in ('source', 'model', 'vae', 'loras', 'workflow', 'prompt', 'negative_prompt', 'seed', 'steps', 'cfg',
                                                 'sampler', 'scheduler', 'resolution', 'post', 'raw_sha256', 'gpu_index')}
            e['provenance'].update({'date': DATE, 'tool': 'COMFYUI'})
        else:
            e['provenance'] = {'tool': 'Pillow (scripts/art/author_andes_eco.py)', 'seed': 'deterministic', 'date': DATE, 'post': r['post']}
        manifest['entries'].append(e)
    with open(MANIFEST, 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(manifest, fh, indent=2, ensure_ascii=False)
        fh.write('\n')
    lines = ['# Act 2 Altiplano ecology art (card #192): provenance', '',
             'Every file is status **reference** (owner curation pending). The five species are **generated** with the Act 1 ComfyUI chain '
             '(sd_xl_base_1.0 + bbact1style_v2 0.6 + pixel-art-xl 1.0, prompts only, **GPU1 only**, GPU0 never used; no image of any kind '
             'reached the model; no paid call) and picked by eye from contact sheets, then given a documented species-accuracy recolour '
             '(vicuna sandy with a white bib, flamingo pale with yellow legs). The field recorder and the soil moisture sensor are hand-authored '
             'in Pillow. No people, no text. Machine-readable copy: `docs/act2-eco-altiplano-art.provenance.json`; registered in '
             '`docs/act1-art-manifest.json` with `slot` == key (`src/renderer/game/data/ecologyAndesArt.js`, texture keys `ecologyAndes.<slot>`). '
             '`tests/ecology-andes-art.test.mjs` fails if a key has no file, a wrong size cap, a non-transparent PNG, no provenance row, a sha256 '
             'that does not match, or a non-zero Act 1 gate number. A GPU event watch (nvlddmkm / WHEA-17 in the System log) ran after every image: none.', '',
             '| key | origin | size | max | anchor | sha256 |', '|---|---|---|---|---|---|']
    for r in rows:
        lines.append('| `%s` | %s | %dx%d | %d | %s | `%s` |' % (r['key'], r['origin'], r['size'][0], r['size'][1], r['max_px'], r['anchor'], r['sha256']))
    lines += ['', '## Generated recipes', '']
    for r in rows:
        if r['origin'] == 'generated':
            lines += ['### %s (seed %d, raw sha256 `%s`, GPU %d)' % (r['key'], r['seed'], r['raw_sha256'], r['gpu_index']), '',
                      'Prompt: %s' % r['prompt'], '', 'Negative: %s' % r['negative_prompt'], '', 'Post: %s' % r['post'], '']
    lines += ['## Act 1 gates', '', 'Raw output of `scripts/art/ebike_gates.py`: `docs/act2-eco-altiplano-art.gates.json` (every number 0).', '',
              '## Reproduce', '', '```', 'python scripts/art/comfy_andes_species.py --stage <dir> --key <species> --seed <seeds>   # server on GPU1 with --use-pytorch-cross-attention',
              'python scripts/art/author_andes_eco.py --stage <picks dir>', 'python scripts/art/ebike_gates.py --files public/game/ecology-andes/*.png --json docs/act2-eco-altiplano-art.gates.json',
              'python scripts/art/register_andes_eco.py --stage <dir>', 'node scripts/generate-act1-art-registry.mjs', '```', '']
    with open(DOC, 'w', encoding='utf-8', newline='\n') as fh:
        fh.write('\n'.join(lines))
    print('registered', len(rows))


if __name__ == '__main__':
    main()
