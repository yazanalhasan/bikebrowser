# -*- coding: utf-8 -*-
"""Register the breeding-bench UI art (card #344): manifest entries (slot == texture slot), provenance JSON,
contract module and docs/husbandry-bench-ui-art.md.

    python scripts/art/author_husbandry_bench_ui.py
    python scripts/art/ebike_gates.py --files public/game/husbandry/bench-ui/*.png --json docs/husbandry-bench-ui-art.gates.json
    python scripts/art/register_husbandry_bench_ui.py
    node scripts/generate-act1-art-registry.mjs

Idempotent. Every file is origin 'authored', status 'reference'.
"""
import hashlib, json, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from author_husbandry_bench_ui import SPRITES

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
GROUP = 'bench-ui'
DATE = '2026-12-25'
PARTS = {
    'bench_trait_bar_frame': 'trait bar: empty steel trough with tick marks (the fill sprite sits inside it)',
    'bench_trait_bar_fill': 'trait bar fill: green notched strip, crop it to the trait value',
    'bench_slider_rail': 'slider rail: steel groove with end ticks',
    'bench_slider_knob': 'slider knob: brass disc',
    'bench_predict_card': 'predict card: blank cream card with a folded corner, ruled lines and an empty guess box',
    'bench_herd_bar_frame': 'abstract herd bar: empty trough (no animal icons)',
    'bench_herd_bar_fill_a': 'abstract herd bar fill, teal',
    'bench_herd_bar_fill_b': 'abstract herd bar fill, amber',
    'bench_gen_strip': 'generation strip: five empty pods on a track',
    'bench_gen_marker': 'generation marker: red pointer for the current generation',
    'bench_concept_stamp': 'concept stamp: round red seal with a star (no text)',
    'bench_tick': 'prediction tick: green disc with a check',
    'bench_cross': 'prediction cross: red disc with an X, for a wrong guess only (never drawn over an animal)',
    'bench_dot_full': 'population dot, filled',
    'bench_dot_empty': 'population dot, empty',
}


def sha(p):
    return hashlib.sha256(open(p, 'rb').read()).hexdigest()


def main():
    rows = []
    for key in SPRITES:
        f = os.path.join(REPO, 'public', 'game', 'husbandry', GROUP, key + '.png')
        b = open(f, 'rb').read(26)
        w, h = int.from_bytes(b[16:20], 'big'), int.from_bytes(b[20:24], 'big')
        assert max(w, h) <= 128
        rows.append({'key': key, 'file': 'public/game/husbandry/%s/%s.png' % (GROUP, key), 'kind': 'prop', 'anchor': 'icon', 'max_px': 128,
                     'size': [w, h], 'sha256': sha(f), 'date': DATE, 'status': 'reference', 'origin': 'authored', 'part': PARTS[key],
                     'source': 'scripts/art/author_husbandry_bench_ui.py (Pillow, deterministic, no model, no GPU)', 'seed': None, 'prompt': None, 'model': None,
                     'post': 'shapes painted per part with a 1-px #2a1a14 outline, top-left light rim and bottom-right shade, trimmed to the bounding box', 'card': 344})
    json.dump(rows, open(os.path.join(REPO, 'docs', 'husbandry-%s-art.provenance.json' % GROUP), 'w', encoding='utf-8', newline='\n'), indent=2, ensure_ascii=False)
    open(os.path.join(REPO, 'docs', 'husbandry-%s-art.provenance.json' % GROUP), 'a', encoding='utf-8', newline='\n').write('\n')
    cdir = os.path.join(REPO, 'src', 'renderer', 'game', 'data', 'husbandryArt')
    os.makedirs(cdir, exist_ok=True)
    lines = ["/**", " * Breeding-bench UI parts (card #344, Jamilla-side bench). Written by scripts/art/register_husbandry_bench_ui.py; do not edit by hand.",
             " * Texture keys are `husbandry.<slot>`; a slot that is not registered or not loaded is absent and the scene draws its procedural stand-in.",
             " * Hand-authored (Pillow, deterministic, no model). No text, letters or numbers inside any sprite; herd bars are abstract.", " */", "",
             "export const GROUP = 'bench-ui';", "", "export const SLOTS = Object.freeze(["]
    for r in rows:
        lines.append("  Object.freeze({ key: '%s', file: '%s.png', kind: 'prop', anchor: 'icon', maxPx: 128, description: %s })," % (r['key'], r['key'], json.dumps(r['part'])))
    lines += ["]);", ""]
    open(os.path.join(cdir, GROUP + 'Art.js'), 'w', encoding='utf-8', newline='\n').write('\n'.join(lines))
    mp = os.path.join(REPO, 'docs', 'act1-art-manifest.json')
    m = json.loads(open(mp, encoding='utf-8', newline='').read())
    pref = 'public/game/husbandry/%s/' % GROUP
    m['entries'] = [e for e in m['entries'] if not e['target_repo_path'].startswith(pref)]
    for r in rows:
        m['entries'].append({'slot': r['key'], 'target_repo_path': r['file'], 'origin': 'authored', 'kind': 'world_prop', 'replaces': 'procedural stand-in (husbandry breeding bench UI)',
                             'scenes': 'husbandry breeding bench', 'size': r['size'], 'anchor_hint': 'icon', 'status': 'reference', 'source': r['source'], 'sha256': r['sha256'],
                             'qa': {'score': 4, 'notes': 'Bench UI %s: reviewed on a contact sheet and in a scratch composite at 3 viewports and 3x beside the biology workbench art; no text, transparent trimmed PNG, status reference pending owner curation' % DATE},
                             'provenance': {'tool': 'Pillow (scripts/art/author_husbandry_bench_ui.py)', 'seed': 'deterministic', 'date': DATE, 'post': r['post']}})
    json.dump(m, open(mp, 'w', encoding='utf-8', newline='\n'), indent=2, ensure_ascii=False)
    open(mp, 'a', encoding='utf-8', newline='\n').write('\n')
    doc = ['# Husbandry breeding-bench UI art (card #344): provenance', '',
           'Every file is status **reference** (owner curation pending) and **authored**: Pillow, deterministic, no model, no GPU. Machine-readable copy: '
           '`docs/husbandry-bench-ui-art.provenance.json`; contract `src/renderer/game/data/husbandryArt/bench-uiArt.js`; texture keys `husbandry.<slot>`. '
           'Same look as the biology workbench instruments (palette ramps and 1-px #2a1a14 outline of `scripts/art/author_bio_instruments.py`); none of those files is edited. '
           'No text, letters or numbers in any sprite; the herd bars are abstract (no animal icons, nothing crossed out); the cross is only a prediction marker.', '',
           '| key | part | size | sha256 |', '|---|---|---|---|']
    for r in rows:
        doc.append('| `%s` | %s | %dx%d | `%s` |' % (r['key'], r['part'], r['size'][0], r['size'][1], r['sha256'][:16]))
    doc += ['', '## Reproduce', '', '```', 'python scripts/art/author_husbandry_bench_ui.py',
            'python scripts/art/ebike_gates.py --files public/game/husbandry/bench-ui/*.png --json docs/husbandry-bench-ui-art.gates.json',
            'python scripts/art/register_husbandry_bench_ui.py', 'node scripts/generate-act1-art-registry.mjs', '```', '']
    open(os.path.join(REPO, 'docs', 'husbandry-bench-ui-art.md'), 'w', encoding='utf-8', newline='\n').write('\n'.join(doc))
    print('registered', len(rows))


if __name__ == '__main__':
    main()
