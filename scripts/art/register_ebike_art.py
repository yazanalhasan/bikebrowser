# -*- coding: utf-8 -*-
"""Register the Act 2 e-bike art: manifest entries (slot == contract key), sha256,
provenance JSON and docs/act2-ebike-art.md.

    python scripts/art/register_ebike_art.py --stage <comfy stage dir>

Idempotent: it drops any earlier e-bike entries from docs/act1-art-manifest.json first.
After running it, `node scripts/generate-act1-art-registry.mjs` rebuilds the registry.
The generated rows read their full recipe from the stage dir's gen_log.jsonl.
"""
import argparse
import hashlib
import json
import os
import time

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OUT = os.path.join(REPO, 'public', 'game', 'ebike')
MANIFEST = os.path.join(REPO, 'docs', 'act1-art-manifest.json')
PROV = os.path.join(REPO, 'docs', 'act2-ebike-art.provenance.json')
DOC = os.path.join(REPO, 'docs', 'act2-ebike-art.md')
DATE = '2026-12-24'

# key: (kind, anchor, maxPx)  — copied from the contract src/renderer/game/data/ebikeArt.js
CONTRACT = {
    'ebike_frame': ('prop', 'ground', 160),
    'ebike_motor_hub': ('prop', 'icon', 64),
    'ebike_battery_pack': ('prop', 'icon', 64),
    'ebike_controller': ('prop', 'icon', 48),
    'ebike_charger': ('prop', 'icon', 56),
    'ebike_display': ('prop', 'icon', 40),
    'ebike_wiring_loom': ('prop', 'icon', 64),
    'ebike_workbench_overlay': ('prop', 'ground', 192),
    'ebike_complete_side': ('prop', 'ground', 192),
    'icon_battery_full': ('icon', 'icon', 32),
    'icon_battery_mid': ('icon', 'icon', 32),
    'icon_battery_low': ('icon', 'icon', 32),
    'icon_charge': ('icon', 'icon', 32),
    'icon_range': ('icon', 'icon', 32),
    'icon_motor_temp': ('icon', 'icon', 32),
}
GENERATED = {  # key -> picked seed (round 6: only the two props that were not redrawn)
    'ebike_charger': 43,
}
V6 = ('ebike_frame', 'ebike_complete_side', 'ebike_battery_pack', 'ebike_controller', 'ebike_display',
      'ebike_motor_hub', 'ebike_wiring_loom', 'ebike_workbench_overlay')
DEVIATIONS = {
    'ebike_charger': 'cable coiled below the box; one lamp window (blank)',
    'ebike_workbench_overlay': 'round 6b: EMPTY bench (no vehicle parts on the top or shelf): bare planked top, open shelf, drawers kept from round 5, bike-stand clamp under the frame position, one spanner, one multimeter; no pegboard rack',
    'ebike_frame': 'round 6: the Act 1 Zuzu bike sprite (128x112, same wheels, baseline and size as Act 1) with isolated purple noise removed and the rim halo cleaned; it is the base of ebike_complete_side',
    'ebike_complete_side': 'round 6: ebike_frame + the authored parts composited 1:1 (hub-motor drum, battery enclosure on the down tube, controller on the seat tube, handlebar display, three cables); nothing else differs from ebike_frame (asserted pixel-for-pixel by the test)',
    'ebike_battery_pack': 'round 6: the hero battery doubled with Scale2x (1 px outline): rigid blue enclosure parallel to the down tube, dark rail, two straps, LED, connector end',
    'ebike_motor_hub': 'round 6: the hero hub motor, pixel-doubled with a 1 px outline: charcoal drum, steel flange, thin orange ring, axle cap and stub, short cable exit',
    'ebike_controller': 'round 6: the hero controller, pixel-doubled with a 1 px outline: compact pale box with two mounting tabs, vent grooves, LED and cable tail',
    'ebike_display': 'round 6: the hero display, pixel-doubled with a 1 px outline: narrow housing, lit screen with a gauge (no digits), clamp on the bar and one cable',
    'ebike_wiring_loom': 'round 6: dark insulated harness with three connectors (grey, red power, blue signal) and a source connector; pixel-doubled with a 1 px outline',
}


def sha(path):
    return hashlib.sha256(open(path, 'rb').read()).hexdigest()


def size(path):
    b = open(path, 'rb').read(26)
    return int.from_bytes(b[16:20], 'big'), int.from_bytes(b[20:24], 'big')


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
    for key, (kind, anchor, max_px) in CONTRACT.items():
        f = os.path.join(OUT, key + '.png')
        w, h = size(f)
        assert max(w, h) <= max_px, (key, w, h, max_px)
        row = {'key': key, 'file': 'public/game/ebike/%s.png' % key, 'kind': kind, 'anchor': anchor,
               'max_px': max_px, 'size': [w, h], 'sha256': sha(f), 'date': DATE,
               'status': 'reference', 'deviation_from_contract': DEVIATIONS.get(key)}
        if key in GENERATED:
            seed = GENERATED[key]
            g = log[(key, seed)]
            i2i = g.get('mode') == 'img2img'
            raw = os.path.join(args.stage, g['file'])
            row.update({
                'origin': 'generated', 'source': 'ComfyUI (local, prompts only)', 'seed': seed,
                'prompt': g['prompt'], 'negative_prompt': g['negative_prompt'],
                'model': g['model'], 'vae': g['vae'], 'loras': g['loras'], 'sampler': g['sampler'],
                'scheduler': g['scheduler'], 'steps': g['steps'], 'cfg': g['cfg'],
                'resolution': g['resolution'], 'init_image': g.get('init_image'), 'denoise': g.get('denoise'), 'mode': g.get('mode', 'txt2img'),
                'workflow': ('scripts/art/comfy_backdrop.py workflow() with the empty latent replaced by LoadImage+VAEEncode, via scripts/art/comfy_ebike_i2i.py' if i2i else 'scripts/art/comfy_backdrop.py workflow() via scripts/art/comfy_ebike.py'),
                'post': ('scripts/art/comfy_ebike_i2i.py cut() with EBIKE_NOFIX=1 EBIKE_NOLIFT=1 EBIKE_SMOOTH=2 (1 for the small parts) EBIKE_BOOST=1 (bikes): key flat grey ground, 8x centre sample, largest shape, snap to the 160-colour Act 1 prop + icon palette plus Zuzu purples, majority-colour smoothing, 1-px #2a1a14 outline, box-filter fit to max_px with hard alpha' + ('; pre-snap purple pixels well inside the silhouette become the vivid Zuzu spoke purple (blobs and edge spill turned warm dark)' if key in ('ebike_frame','ebike_complete_side') else '') + '; then scripts/art/ebike_spokes.py on the bikes (18 one-pixel Zuzu-purple rays per wheel from the hub to the rim, only over dark or see-through interior pixels; Act 1 has 1499 purple px on its 128 px sprite, the generation only 435 on 192 px) and scripts/art/ebike_gates.py --clean (Act 1 detint_outline / dekey_fringe / peel_key_shadow rules on the outer silhouette)' if i2i else 'scripts/art/comfy_ebike.py cut(): key flat grey ground + shadow, 8x centre sample, '
                        'largest shape, value/saturation lift (1.18 / gamma 0.85), 32 colours, '
                        '1-px #2a1a14 outline, box-filter fit to max_px with hard alpha'),
                'raw_sha256': sha(raw), 'raw_file': g['file'],
                'gpu_index': g['gpu_index'], 'host': g.get('host', 'i9-windows-local'), 'generation_seconds': g['seconds'],
            })
        else:
            row.update({
                'origin': 'authored', 'source': ('scripts/art/author_ebike_bench.py' if key == 'ebike_workbench_overlay' else ('scripts/art/author_ebike_v6.py' if key in V6 else 'scripts/art/author_ebike.py')) + ' (Pillow, deterministic, no model)',
                'seed': None, 'prompt': None, 'model': None, 'loras': None, 'workflow': None,
                'gpu_index': None,
                'post': ('authored once, same pixels at 1x in the hero and 2x with a 1 px outline as the prop (battery Scale2x, others nearest); then scripts/art/ebike_gates.py --clean' if key in V6 else 'shapes painted with per-part 1-px outline and top-left light/bottom-right shade'),
            })
            if key == 'ebike_complete_side':
                row['composites'] = {'ebike_frame': sha(os.path.join(OUT, 'ebike_frame.png'))}
        rows.append(row)
    with open(PROV, 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(rows, fh, indent=2, ensure_ascii=False)
        fh.write('\n')

    with open(MANIFEST, encoding='utf-8', newline='') as fh:
        manifest = json.loads(fh.read())
    manifest['entries'] = [e for e in manifest['entries'] if not e['target_repo_path'].startswith('public/game/ebike/')]
    for r in rows:
        e = {
            'slot': r['key'], 'target_repo_path': r['file'], 'origin': r['origin'],
            'kind': 'hud_icon' if r['kind'] == 'icon' else 'world_prop',
            'replaces': 'procedural stand-in (Act 2 Build 2 e-bike bench)', 'scenes': 'ZuzuGarage',
            'size': r['size'], 'anchor_hint': r['anchor'], 'status': 'reference',
            'source': r['source'], 'sha256': r['sha256'],
            'qa': {'score': 4, 'notes': 'WS-B 2026-12-24: reviewed on a contact sheet beside Act 1 art; no text, '
                   'transparent trimmed PNG, status reference pending owner curation'
                   + ('; deviation: ' + r['deviation_from_contract'] if r['deviation_from_contract'] else '')},
        }
        if r['origin'] == 'generated':
            e['provenance'] = {k: r[k] for k in ('source', 'model', 'vae', 'loras', 'workflow', 'prompt',
                                                 'negative_prompt', 'seed', 'steps', 'cfg', 'sampler', 'scheduler',
                                                 'resolution', 'init_image', 'post', 'raw_sha256', 'date',
                                                 'gpu_index', 'host')}
            e['provenance']['tool'] = 'COMFYUI'
        else:
            e['provenance'] = {'tool': 'Pillow (' + r['source'].split(' ')[0] + ')', 'seed': 'deterministic',
                               'date': DATE, 'post': r['post']}
        manifest['entries'].append(e)
    with open(MANIFEST, 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(manifest, fh, indent=2, ensure_ascii=False)
        fh.write('\n')

    lines = ['# Act 2 Build 2 (e-bike) art: provenance', '',
             'Every file below is status **reference** (owner curation pending). Machine-readable copy: '
             '`docs/act2-ebike-art.provenance.json`; registered in `docs/act1-art-manifest.json` with `slot` == contract key '
             '(`src/renderer/game/data/ebikeArt.js`). A test (`tests/ebike-art.test.mjs`) fails if a contract key has no file, '
             'a wrong size, a non-transparent PNG, no provenance row or a sha256 that does not match.', '',
             'Round 6 art is authored (no GPU). The two remaining generated props were made on 2026-12-24 with the local ComfyUI (`C:\\AI\\ComfyUI`, `--use-pytorch-cross-attention`), GPU1 for everything except the 16 hub candidates '
             '(seeds 5001-5016, GPU0 on port 8189, which then lost the GPU with a corrected PCIe AER error at 14:10; the instance was stopped by PID and nothing further ran on GPU0). '
             'Each row records gpu_index and host. Recipe: sd_xl_base_1.0 + bbact1style_v2 (0.6) + pixel-art-xl (1.0) + sdxl_vae, dpmpp_2m/karras, 30 steps, cfg 7; img2img rows list their init image and denoise.', '',
             '| key | origin | size | max | seed | sha256 | notes |', '|---|---|---|---|---|---|---|']
    for r in rows:
        lines.append('| `%s` | %s | %dx%d | %d | %s | `%s` | %s |' % (
            r['key'], r['origin'], r['size'][0], r['size'][1], r['max_px'], r['seed'] if r['seed'] else '-',
            r['sha256'], r['deviation_from_contract'] or ''))
    lines += ['', '## Generated prompts', '']
    for r in rows:
        if r['origin'] == 'generated':
            lines += ['### %s (seed %d, raw sha256 `%s`, GPU %d)' % (r['key'], r['seed'], r['raw_sha256'], r['gpu_index']),
                      '', 'Mode: %s, denoise: %s' % (r.get('mode'), r.get('denoise')),
                      '', 'Init image: %s' % r.get('init_image'),
                      '', 'Prompt: %s' % r['prompt'], '', 'Negative: %s' % r['negative_prompt'], '']
    gates = os.path.join(REPO, 'docs', 'act2-ebike-art-gates.json')
    if os.path.exists(gates):
        gj = json.load(open(gates, encoding='utf-8'))
        lines += ['## Act 1 measured gates (scripts/art/ebike_gates.py)', '',
                  'The predicates of `purple_edge_audit.edge_purple`, `lab_purple.ring_purple`, `dekey_fringe.is_keyish` and `peel_key_shadow.dark_violet`, on the OUTER silhouette (the see-through gaps between spokes are filled; Act 1 exempts the bikes there). Counts of defect pixels before and after `ebike_gates.py --clean` (round 6 rows: the raw authored output vs the shipped file; the other rows: round 5). Zero is a pass.', '',
                  '| sprite | edge_purple before | after | ring_purple before | after | keyish before | after | dark_violet before | after |', '|---|---|---|---|---|---|---|---|---|']
        for name in sorted(gj['after']):
            b = gj['before'].get(name)
            a = gj['after'][name]
            if not b:
                continue
            lines.append('| %s | %d | %d | %d | %d | %d | %d | %d | %d |' % (name, b['edge_purple'], a['edge_purple'], b['ring_purple'], a['ring_purple'], b['keyish'], a['keyish'], b['dark_violet'], a['dark_violet']))
        lines += ['', 'With the spoke gaps counted as transparency (what the Act 1 tools see on a bike): ' + gj['raw_note'], '']
    lines += ['## Authored (round 6)', '',
              'Seven sprites are authored in Pillow by `scripts/art/author_ebike_v6.py`, the six `icon_*` by `scripts/art/author_ebike.py`. '
              'Each part is drawn ONCE; the hero uses it at 1x and the standalone prop is the same pixels doubled with a 1 px outline (the battery with Scale2x, which also smooths its diagonals), so standalone and installed parts cannot disagree. '
              '`ebike_frame` is the Act 1 Zuzu bike (same wheel diameter and ground baseline as Act 1); `ebike_complete_side` is that exact sprite plus the added parts only. '
              'No SDXL pass: round 5 used whole-object generation and ChatGPT review found the standalone parts and the hero parts were different designs and both bikes ~25% larger than Act 1.', '',
              '## ChatGPT image-edit trial (not shipped)', '',
              'Three gpt-image-2 edits (`gpt_edit_sprite.py`, host api.openai.com, 3 API calls) of the authored hero were tried (`docs/act2-ebike-art-gpt-trial/hero_{a,b,c}_cmp.png`, input left / candidate right). '
              'They harmonised shading but redrew the bike (perspective drift, thinner spokes, hub orange ring and the controller/battery shapes changed), which would break the requirement that ebike_frame and ebike_complete_side are the IDENTICAL base bike and that standalone parts equal the installed parts, so the authored composite was kept.', '',
              '## Generated (unchanged since round 5)', '',
              '`ebike_charger` (txt2img seed 43) keeps its round-5 generation; see the prompts below. `ebike_workbench_overlay` is now authored (`scripts/art/author_ebike_bench.py`, edited from the round-5 bench kept in `docs/act2-ebike-art-bench-round5-source.png`).', '',
              '## Reproduce', '', '```',
              'python scripts/art/comfy_ebike.py --stage <dir> --key <key> --pick <seed> --write',
              'python scripts/art/comfy_ebike_i2i.py --stage <dir> --key <key> --pick <seed> --denoise <d> --write',
              'python scripts/art/author_ebike.py --out <dir>', 'python scripts/art/author_ebike_v6.py --out <dir>', 'python scripts/art/ebike_gates.py --clean --files <dir>/*.png', 'python scripts/art/register_ebike_art.py --stage <dir>',
              'node scripts/generate-act1-art-registry.mjs', '```', '',
              '## Test fail-before / pass-after (2026-12-24)', '',
              'Mutations run against `tests/ebike-art.test.mjs`, each restored afterwards: flipping one byte of '
              '`ebike_frame.png` fails with "ebike_frame: sha256 differs from provenance"; moving `icon_range.png` away fails with '
              '"icon_range.png missing"; replacing `icon_charge.png` with a 40x32 image fails (sha256 / 32x32 check). '
              'Restored tree: 3/3 pass.', '']
    with open(DOC, 'w', encoding='utf-8', newline='\n') as fh:
        fh.write('\n'.join(lines))
    print('registered', len(rows))


if __name__ == '__main__':
    main()
