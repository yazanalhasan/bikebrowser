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
GENERATED = {  # key -> picked seed
    'ebike_battery_pack': 22,
    'ebike_frame': 2112,
    'ebike_complete_side': 3301,
    'ebike_motor_hub': 3002,
    'ebike_controller': 3002,
    'ebike_display': 3001,
    'ebike_wiring_loom': 2302,
    'ebike_charger': 43,
    'ebike_workbench_overlay': 2004,
}
DEVIATIONS = {
    'ebike_battery_pack': 'lamps are lit green dots on the side, not four unlit lamps; strap loop at one end',
    'ebike_wiring_loom': 'coil is copper/red cable, not strictly red and black; connectors small',
    'ebike_charger': 'cable coiled below the box; one lamp window (blank)',
    'ebike_workbench_overlay': 'bench with e-bike parts, tools and a cable coil; no bike-stand clamp or pegboard rack',
    'ebike_frame': 'Act 1 Zuzu bike lightly re-drawn (img2img 0.3): bare, plain wheels; faces right in 3/4 view; spokes read dark purple',
    'ebike_complete_side': 'Act 1 Zuzu bike + shaded battery strapped to the down tube, hub motor, controller and display, re-drawn (img2img 0.4); spokes dark purple, purple only inside the rims',
    'ebike_motor_hub': 'img2img (0.4) of the shaded authored hub drawing; the purple spoke stubs were cleaned away',
    'ebike_controller': 'img2img (0.4) of the shaded authored drawing; thin wires lost, plug kept',
    'ebike_display': 'img2img (0.4) of the shaded authored drawing; blank screen, glint, three buttons',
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
                'post': ('scripts/art/comfy_ebike_i2i.py cut(): key flat grey ground, 8x centre sample, largest shape, lift, snap to the 160-colour Act 1 prop + icon palette, 1-px #2a1a14 outline, box-filter fit to max_px with hard alpha' + ('; purple spill outside the rim ellipses and within 2 px of the edge turned warm dark; then scripts/art/cleanup_ebike_wheels.py (deterministic: 16 one-pixel Zuzu-purple spokes converging on a redrawn hub, bracket stubs removed, crisp standalone-pack battery on the hero)' if key in ('ebike_frame','ebike_complete_side') else '') if i2i else 'scripts/art/comfy_ebike.py cut(): key flat grey ground + shadow, 8x centre sample, '
                        'largest shape, value/saturation lift (1.18 / gamma 0.85), 32 colours, '
                        '1-px #2a1a14 outline, box-filter fit to max_px with hard alpha'),
                'raw_sha256': sha(raw), 'raw_file': g['file'],
                'gpu_index': g['gpu_index'], 'generation_seconds': g['seconds'],
            })
        else:
            row.update({
                'origin': 'authored', 'source': 'scripts/art/author_ebike.py (Pillow, deterministic, no model)',
                'seed': None, 'prompt': None, 'model': None, 'loras': None, 'workflow': None,
                'gpu_index': None,
                'post': 'shapes painted with per-part 1-px outline and top-left light/bottom-right shade',
            })
            if key == 'ebike_complete_side':
                row['composites'] = {'ebike_battery_pack': sha(os.path.join(OUT, 'ebike_battery_pack.png'))}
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
                                                 'gpu_index')}
            e['provenance']['tool'] = 'COMFYUI'
        else:
            e['provenance'] = {'tool': 'Pillow (scripts/art/author_ebike.py)', 'seed': 'deterministic',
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
             'Generated on 2026-12-24 with the local ComfyUI (`C:\\AI\\ComfyUI`, `--use-pytorch-cross-attention`) pinned to '
             '**GPU1 only** (`CUDA_VISIBLE_DEVICES=1`); GPU0 was never used. Recipe: sd_xl_base_1.0 + bbact1style_v2 (0.6) + '
             'pixel-art-xl (1.0) + sdxl_vae, dpmpp_2m/karras, 30 steps, cfg 7, 1024x1024, prompts only (no init image).', '',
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
    lines += ['## Authored', '',
              'the six `icon_*` files are painted by `scripts/art/author_ebike.py` (deterministic Pillow, the same method as the Act 1 HUD icons). The shaded `ebike_motor_hub`, `ebike_controller` and `ebike_display` drawings (`author_ebike.py --inits`) are the img2img starting images for those three sprites.', '',
              '## img2img from Act 1', '',
              '`ebike_frame`, `ebike_complete_side`, `ebike_wiring_loom`, `ebike_workbench_overlay`, `ebike_motor_hub`, `ebike_controller` and `ebike_display` are img2img (low denoise) '
              'from the real Act 1 sprites (workbench, Zuzu bike, wire spool) with the e-bike parts pasted on as a collage, then '
              'palette-snapped to the 64 colours of the Act 1 props. The earlier txt2img and flat-painted versions were below the '
              'Act 1 bar and were replaced. Zuzu purple is restored on the spokes (see `post`).', '',
              '## Reproduce', '', '```',
              'python scripts/art/comfy_ebike.py --stage <dir> --key <key> --pick <seed> --write',
              'python scripts/art/comfy_ebike_i2i.py --stage <dir> --key <key> --pick <seed> --denoise <d> --write',
              'python scripts/art/author_ebike.py', 'python scripts/art/register_ebike_art.py --stage <dir>',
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
