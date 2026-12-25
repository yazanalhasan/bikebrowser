# -*- coding: utf-8 -*-
"""Register the lesson-part art (card #191): manifest entries (slot == contract key), sha256,
provenance JSON and docs/act2-lesson-parts-art.md.

    python scripts/art/author_lesson_parts.py
    python scripts/art/ebike_gates.py --files public/game/lessons/*.png --json docs/act2-lesson-parts-art.gates.json
    python scripts/art/register_lesson_parts.py
    node scripts/generate-act1-art-registry.mjs

Idempotent: drops any earlier public/game/lessons/ entries from docs/act1-art-manifest.json first.
The contract is read from src/renderer/game/data/lessonArt.js. Every file is origin 'authored', status 'reference'.
"""
import hashlib
import json
import os
import re

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OUT = os.path.join(REPO, 'public', 'game', 'lessons')
MANIFEST = os.path.join(REPO, 'docs', 'act1-art-manifest.json')
PROV = os.path.join(REPO, 'docs', 'act2-lesson-parts-art.provenance.json')
DOC = os.path.join(REPO, 'docs', 'act2-lesson-parts-art.md')
CONTRACT_JS = os.path.join(REPO, 'src', 'renderer', 'game', 'data', 'lessonArt.js')
DATE = '2026-12-25'
SCENES = {'lesson_cell_jar': 'model cell lesson', 'lesson_ion_pos': 'model cell lesson', 'lesson_ion_neg': 'model cell lesson',
          'lesson_wire_gap': 'model cell lesson', 'lesson_wire_closed': 'model cell lesson', 'lesson_meter': 'model cell lesson',
          'lesson_meter_needle': 'model cell lesson', 'lesson_bar_copper': 'model cell lesson', 'lesson_bar_plastic': 'model cell lesson',
          'lesson_pedal_sensor': 'sensor fault lesson', 'lesson_pedal_sensor_unplugged': 'sensor fault lesson',
          'lesson_controller': 'sensor fault lesson', 'lesson_controller_fault': 'sensor fault lesson',
          'lesson_gauge_full': 'sensor fault lesson', 'lesson_cue_silent': 'sensor fault lesson', 'lesson_motor_hub': 'sensor fault lesson'}


def sha(path):
    return hashlib.sha256(open(path, 'rb').read()).hexdigest()


def size(path):
    b = open(path, 'rb').read(26)
    return int.from_bytes(b[16:20], 'big'), int.from_bytes(b[20:24], 'big')


def contract():
    rows = []
    for m in re.finditer(r"key: '(\w+)', file: '[\w.]+', kind: 'prop', anchor: '(\w+)', maxPx: (\d+)", open(CONTRACT_JS, encoding='utf-8').read()):
        rows.append((m.group(1), m.group(2), int(m.group(3))))
    assert len(rows) >= 14, rows
    return rows


def main():
    rows = []
    for key, anchor, max_px in contract():
        f = os.path.join(OUT, key + '.png')
        w, h = size(f)
        assert max(w, h) <= max_px, (key, w, h, max_px)
        rows.append({
            'key': key, 'file': 'public/game/lessons/%s.png' % key, 'kind': 'prop', 'anchor': anchor, 'max_px': max_px,
            'scenes': SCENES.get(key, 'heat joint lesson'), 'size': [w, h], 'sha256': sha(f), 'date': DATE, 'status': 'reference',
            'origin': 'authored', 'source': 'scripts/art/author_lesson_parts.py (Pillow, deterministic, no model, no GPU)',
            'seed': None, 'prompt': None, 'model': None, 'gpu_index': None,
            'post': 'shapes painted per part with a 1-px #2a1a14 outline, top-left light rim and bottom-right shade',
        })
    with open(PROV, 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(rows, fh, indent=2, ensure_ascii=False)
        fh.write('\n')
    with open(MANIFEST, encoding='utf-8', newline='') as fh:
        manifest = json.loads(fh.read())
    manifest['entries'] = [e for e in manifest['entries'] if not e['target_repo_path'].startswith('public/game/lessons/')]
    for r in rows:
        manifest['entries'].append({
            'slot': r['key'], 'target_repo_path': r['file'], 'origin': 'authored', 'kind': 'world_prop',
            'replaces': 'procedural stand-in (Act 2 lesson parts)', 'scenes': r['scenes'], 'size': r['size'],
            'anchor_hint': r['anchor'], 'status': 'reference', 'source': r['source'], 'sha256': r['sha256'],
            'qa': {'score': 4, 'notes': 'Lesson parts 2026-12-25: reviewed on a contact sheet and in a scratch in-scene composite at 3 viewports and 3x beside Act 1 art; no text, transparent trimmed PNG, status reference pending owner curation'},
            'provenance': {'tool': 'Pillow (scripts/art/author_lesson_parts.py)', 'seed': 'deterministic', 'date': DATE, 'post': r['post']},
        })
    with open(MANIFEST, 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(manifest, fh, indent=2, ensure_ascii=False)
        fh.write('\n')
    lines = ['# Act 2 lesson-part art (card #191): provenance', '',
             'Every file is status **reference** (owner curation pending) and **authored**: Pillow, deterministic, no model, no GPU, '
             'no image call of any kind. Machine-readable copy: `docs/act2-lesson-parts-art.provenance.json`; registered in '
             '`docs/act1-art-manifest.json` with `slot` == key (`src/renderer/game/data/lessonArt.js`, texture keys `lessons.<slot>`). '
             '`tests/lesson-art.test.mjs` fails if a key has no file, a wrong size cap, a non-transparent PNG, no provenance row, '
             'a sha256 that does not match, or a non-zero Act 1 gate number.', '',
             'Content is unitless and simplified (model cell, conductor vs insulator, pedal sensor, controller fault, thermal strip '
             'and mounts); no dosing, recipes or medical content; no text in any sprite.', '',
             '| key | size | max | anchor | sha256 |', '|---|---|---|---|---|']
    for r in rows:
        lines.append('| `%s` | %dx%d | %d | %s | `%s` |' % (r['key'], r['size'][0], r['size'][1], r['max_px'], r['anchor'], r['sha256']))
    lines += ['', '## Act 1 gates', '', 'Raw output of `scripts/art/ebike_gates.py` on these files: `docs/act2-lesson-parts-art.gates.json` (every number 0).', '',
              '## Reproduce', '', '```', 'python scripts/art/author_lesson_parts.py',
              'python scripts/art/ebike_gates.py --files public/game/lessons/*.png --json docs/act2-lesson-parts-art.gates.json',
              'python scripts/art/register_lesson_parts.py', 'node scripts/generate-act1-art-registry.mjs', '```', '']
    with open(DOC, 'w', encoding='utf-8', newline='\n') as fh:
        fh.write('\n'.join(lines))
    print('registered', len(rows))


if __name__ == '__main__':
    main()
