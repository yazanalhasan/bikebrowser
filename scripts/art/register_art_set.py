# -*- coding: utf-8 -*-
"""Register one art set (husbandry groups #339-#342, Andes zones #270, Andes upgrade icons #271).

    python scripts/art/register_art_set.py --config docs/<set>.picks.json --stage <dir with the cut / raw PNGs> [--finish]
    node scripts/generate-act1-art-registry.mjs

The picks file (committed) lists every item: key, file, kind, anchor, max_px, description and, for generated art, the
stage stem (`<gen key>_<seed>`). With --finish the picked cut PNGs from --stage are cleaned (ebike_gates.clean_sprite,
the Act 1 Lab-purple rim clean-up) and written to the set's directory; authored items are expected to be written already.
Then: contract JS (slot == key), provenance JSON (recipe from <stage>/gen_log.jsonl), manifest entries (status reference),
Act 1 gate numbers and the provenance .md. Idempotent: drops the set's earlier manifest entries first.
"""
import argparse
import hashlib
import json
import os
import subprocess
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import ebike_gates as eg  # noqa: E402

REPO = os.path.abspath(os.path.join(HERE, '..', '..'))
DATE = '2026-12-25'


def sha(path):
    with open(path, 'rb') as fh:
        return hashlib.sha256(fh.read()).hexdigest()


def size(path):
    with open(path, 'rb') as fh:
        b = fh.read(26)
    return int.from_bytes(b[16:20], 'big'), int.from_bytes(b[20:24], 'big')


def apply_ops(im, ops):
    """Documented hand post-process: flip (face right), recolour (species-accuracy HSV scale, outline/shadow ramp kept)."""
    import colorsys
    for op in ops or []:
        if op['op'] == 'hump':
            # zebu: the generated cow has no shoulder hump; paint one (body colour, top-left light, bottom-right shade) and re-outline
            a = np.array(im.convert('RGBA'))
            pad = int(op.get('pad', 8))
            a = np.pad(a, ((pad, 0), (0, 0), (0, 0)))
            h, w = a.shape[:2]
            cx = int(op.get('cx', 0.6) * w)
            col = int(op.get('sample_x', cx))
            ys = [y for y in range(h) if a[y, col, 3] > 0]
            top = min(ys)
            cand = [a[y, x, :3].astype(int) for y in range(h // 3, h) for x in range(w // 4, 3 * w // 4)
                    if a[y, x, 3] > 0 and int(a[y, x, :3].astype(int).sum()) > 260]
            body = np.median(np.array(cand), axis=0).astype(int)
            rx, ry = int(op.get('rx', 0.14) * w), int(op.get('ry', 0.14) * h)
            cy = top + int(0.35 * ry)
            for y in range(h):
                for x in range(w):
                    d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2
                    if d <= 1.0 and y <= top + int(0.7 * ry) + 2:
                        k = 1.18 if (x - cx) + (y - cy) < -rx * 0.6 else 0.86 if (x - cx) > rx * 0.55 else 1.0
                        a[y, x] = (*np.clip(body * k, 0, 255).astype(np.uint8), 255)
            src = a.copy()
            for y in range(h):
                for x in range(w):
                    if src[y, x, 3] == 0 and any(0 <= x + dx < w and 0 <= y + dy < h and src[y + dy, x + dx, 3] > 0 for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                        a[y, x] = (42, 26, 20, 255)
            im = Image.fromarray(a, 'RGBA')
            bb = im.getbbox()
            im = im.crop(bb)
        elif op['op'] == 'redfix':
            # buffalo: the generator painted horns and eyes red; recolour the red pixels in the head band to dark horn grey (the halter rope below stays red)
            a = np.array(im.convert('RGBA'))
            lim = int(op.get('frac', 0.55) * a.shape[0])
            to = np.array(op.get('to', [84, 74, 68]), float)
            for y in range(lim):
                for x in range(a.shape[1]):
                    r, g, b, al = [int(v) for v in a[y, x]]
                    if al and r > g + 40 and r > b + 40:
                        k = max(0.55, min(1.4, r / 190.0))
                        a[y, x, :3] = np.clip(to * k, 0, 255).astype(np.uint8)
            im = Image.fromarray(a, 'RGBA')
        elif op['op'] == 'halter':
            # water buffalo (faces right): a plain red rope halter band around the muzzle and a loose lead rope hanging to the ground
            a = np.array(im.convert('RGBA'))
            pad = 3
            a = np.pad(a, ((0, 0), (0, pad), (0, 0)))
            h, w = a.shape[:2]
            head = [(x, y) for y in range(int(0.35 * h), int(0.7 * h)) for x in range(w) if a[y, x, 3] > 0]
            xr = max(x for x, _ in head)
            ys = [y for x, y in head if x >= xr - 3]
            ym = int(np.mean(ys)) + int(op.get('dy', 2))
            red, red_hi, ol = (206, 58, 48, 255), (240, 120, 100, 255), (42, 26, 20, 255)
            for dy in range(-4, 5):
                for dx in (0, 1, 2):
                    a[ym + dy, xr - 11 + dx] = red_hi if dx == 0 else red
            rope = [(xr - 9, ym + 5), (xr - 8, ym + 7), (xr - 7, ym + 9), (xr - 6, ym + 11), (xr - 6, ym + 13), (xr - 7, ym + 15), (xr - 7, ym + 17)]
            for x, y in rope:
                if y < h - 1:
                    a[y, x] = red
                    a[y, x + 1] = red
            src = a.copy()
            for y in range(h):
                for x in range(w):
                    if src[y, x, 3] == 0 and any(0 <= x + dx < w and 0 <= y + dy < h and src[y + dy, x + dx, 3] > 0 and tuple(src[y + dy, x + dx, :3]) in ((206, 58, 48), (240, 120, 100)) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                        a[y, x] = ol
            im = Image.fromarray(a, 'RGBA')
            im = im.crop(im.getbbox())
        elif op['op'] == 'flip':
            im = im.transpose(Image.FLIP_LEFT_RIGHT)
        elif op['op'] == 'recolour':
            a = np.array(im.convert('RGBA'))
            rgb = a[..., :3].astype(float) / 255.0
            out = rgb.copy()
            for y in range(a.shape[0]):
                for x in range(a.shape[1]):
                    if a[y, x, 3] == 0:
                        continue
                    hh, ss, vv = colorsys.rgb_to_hsv(*rgb[y, x])
                    if vv < 0.30:
                        continue
                    out[y, x] = colorsys.hsv_to_rgb((hh + op.get('hue', 0.0)) % 1.0, min(1.0, ss * op.get('sat', 1.0)), min(1.0, vv * op.get('val', 1.0)))
            a[..., :3] = np.clip(out * 255 + 0.5, 0, 255).astype(np.uint8)
            im = Image.fromarray(a, 'RGBA')
    return im


def ops_note(ops):
    bits = []
    for op in ops or []:
        bits.append('shoulder hump hand-painted on (the generated cow had none), re-outlined' if op['op'] == 'hump' else 'red horn/eye pixels recoloured dark horn grey' if op['op'] == 'redfix' else 'plain red rope halter band and a loose lead rope painted on the muzzle (the generated halter was not legible)' if op['op'] == 'halter' else 'mirrored to face right' if op['op'] == 'flip' else 'recolour sat x%s val x%s%s' % (op.get('sat', 1), op.get('val', 1), ' hue %+.2f' % op['hue'] if op.get('hue') else ''))
    return '; '.join(bits)


def contract_js(cfg):
    c = cfg['const']
    lines = ['/**', ' * %s (card #%d): the picture slots. Generated by scripts/art/register_art_set.py from %s.' % (cfg['title'], cfg['card'], cfg['picks']),
             ' * Registered in docs/act1-art-manifest.json with `slot` == `key`; provenance in %s. Texture keys are `%s.<slot>`.' % (cfg['provenance'], cfg['prefix']),
             ' * A slot that is not registered (or not loaded) is absent: `%s()` returns null and the scene draws its procedural stand-in.' % cfg['fn'],
             ' * Style: docs/act1-art-style-guide.md. No text in any sprite, no people. status "reference" until the owner curates.', ' */', '',
             "import { ART } from '../../../game/assets/act1ArtRegistry.js';", '',
             "export const %s_ART_DIR = '%s';" % (c, cfg['dir'].replace('public/', '', 1)), '',
             'export const %s_ART_SLOTS = Object.freeze([' % c]
    for it in cfg['items']:
        parts = ["key: '%s'" % it['key'], "file: '%s'" % it['file'], "kind: '%s'" % it['kind'], "anchor: '%s'" % it['anchor'],
                 'maxPx: %d' % it['max_px'], "description: %s" % json.dumps(it['description'], ensure_ascii=False)]
        if it.get('state'):
            parts.insert(3, "state: '%s'" % it['state'])
        if it.get('species'):
            parts.insert(3, "species: '%s'" % it['species'])
        lines.append('  Object.freeze({ %s }),' % ', '.join(parts))
    lines += [']);', '', 'export const %s_ART_BY_KEY = Object.freeze(' % c,
              '  Object.fromEntries(%s_ART_SLOTS.map((s) => [s.key, s])),' % c, ');', '',
              '/** The texture key for a slot, or null when the art is not registered (or not loaded in `scene`). */',
              'export function %s(key, scene = null) {' % cfg['fn'], '  const textureKey = ART?.[key];', '  if (!textureKey) return null;',
              '  if (scene && !scene.textures?.exists?.(textureKey)) return null;', '  return textureKey;', '}', '']
    return '\n'.join(lines)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--config', required=True)
    ap.add_argument('--stage', required=True)
    ap.add_argument('--finish', action='store_true')
    args = ap.parse_args()
    cfg = json.load(open(os.path.join(REPO, args.config), encoding='utf-8'))
    cfg['picks'] = args.config.replace('\\', '/')
    out = os.path.join(REPO, cfg['dir'])
    os.makedirs(out, exist_ok=True)
    log = {}
    glog = os.path.join(args.stage, 'gen_log.jsonl')
    if os.path.exists(glog):
        with open(glog, encoding='utf-8') as fh:
            for line in fh:
                e = json.loads(line)
                log[(e['key'], e['seed'])] = e
    existing = {}
    existing_path = os.path.join(REPO, cfg['provenance'])
    if os.path.exists(existing_path):
        existing = {row['key']: row for row in json.load(open(existing_path, encoding='utf-8'))}
    if args.finish:
        for it in cfg['items']:
            if it['origin'] != 'generated':
                continue
            im = apply_ops(Image.open(os.path.join(args.stage, it['stem'] + '.png')).convert('RGBA'), it.get('ops'))
            if it['kind'] == 'sprite':
                arr, _n = eg.clean_sprite(np.array(im))
                im = Image.fromarray(arr, 'RGBA')
            im.save(os.path.join(out, it['file']))
    rows = []
    for it in cfg['items']:
        f = os.path.join(out, it['file'])
        assert os.path.exists(f), f
        w, h = size(f)
        assert max(w, h) <= it['max_px'], (it['key'], w, h)
        row = {'key': it['key'], 'file': '%s/%s' % (cfg['dir'], it['file']), 'kind': it['kind'], 'anchor': it['anchor'], 'max_px': it['max_px'],
               'scenes': cfg['scenes'], 'size': [w, h], 'sha256': sha(f), 'date': DATE, 'status': 'reference', 'origin': it['origin'],
               'description': it['description'], 'post': ((cfg.get('post_base', '') + '; ' if cfg.get('post_base') else '') + ops_note(it.get('ops')) + ('; ' if it.get('ops') else '') + it.get('post', '')).strip('; ')}
        if it['origin'] == 'generated':
            gkey, seed = it['stem'].rsplit('_', 1)
            if gkey.endswith('_raw'):
                gkey = gkey[:-4]
            g = log.get((gkey, int(seed)))
            if g is None:
                old = existing.get(it['key'])
                if old is None:
                    raise KeyError('no generation log or existing provenance for %s' % it['key'])
                for k, v in old.items():
                    if k not in ('key', 'file', 'kind', 'anchor', 'max_px', 'scenes', 'size',
                                 'sha256', 'date', 'status', 'origin', 'description', 'post'):
                        row[k] = v
                if not row['post']:
                    row['post'] = old.get('post', '')
                rows.append(row)
                continue
            raw = os.path.join(args.stage, g['file'])
            source = ('ComfyUI (local, Blender Canny/ControlNet pose reference)'
                      if g.get('controlnet') else 'ComfyUI (local, prompts only)')
            row.update({'source': source, 'seed': g['seed'], 'prompt': g['prompt'], 'negative_prompt': g['negative_prompt'],
                        'model': g['model'], 'vae': g['vae'], 'loras': g['loras'], 'sampler': g['sampler'], 'scheduler': g['scheduler'],
                        'steps': g['steps'], 'cfg': g['cfg'], 'resolution': g['resolution'], 'workflow': cfg['workflow'],
                        'raw_sha256': sha(raw), 'raw_file': g['file'], 'gpu_index': g['gpu_index'], 'generation_seconds': g['seconds'],
                        'seeds_surveyed': cfg.get('seeds_surveyed', '')})
            if g.get('controlnet'):
                row['controlnet'] = g['controlnet']
        else:
            row.update({'source': cfg['authored_source'], 'seed': None, 'prompt': None, 'model': None, 'gpu_index': None})
        rows.append(row)
    # gates (Act 1 purple / key residue) for transparent art
    sprites = [os.path.join(out, it['file']) for it in cfg['items'] if it['kind'] != 'zone']
    if sprites:
        subprocess.run([sys.executable, os.path.join(HERE, 'ebike_gates.py'), '--files'] + sprites + ['--json', os.path.join(REPO, cfg['gates'])],
                       check=True, capture_output=True)
    with open(os.path.join(REPO, cfg['provenance']), 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(rows, fh, indent=2, ensure_ascii=False)
        fh.write('\n')
    with open(os.path.join(REPO, cfg['contract']), 'w', encoding='utf-8', newline='\n') as fh:
        fh.write(contract_js(cfg))
    mpath = os.path.join(REPO, 'docs', 'act1-art-manifest.json')
    with open(mpath, encoding='utf-8', newline='') as fh:
        manifest = json.loads(fh.read())
    manifest['entries'] = [e for e in manifest['entries'] if not e['target_repo_path'].startswith(cfg['dir'] + '/')]
    for r in rows:
        e = {'slot': r['key'], 'target_repo_path': r['file'], 'origin': r['origin'], 'kind': cfg['manifest_kind'][r['kind']],
             'replaces': cfg['replaces'], 'scenes': r['scenes'], 'size': r['size'], 'anchor_hint': r['anchor'], 'status': 'reference',
             'source': r['source'], 'sha256': r['sha256'],
             'qa': {'score': 4, 'notes': cfg['qa_note']}}
        if r['origin'] == 'generated':
            e['provenance'] = {k: r[k] for k in ('source', 'model', 'vae', 'loras', 'workflow', 'prompt', 'negative_prompt', 'seed', 'steps', 'cfg',
                                                 'sampler', 'scheduler', 'resolution', 'post', 'raw_sha256', 'gpu_index')}
            if r.get('controlnet'):
                e['provenance']['controlnet'] = r['controlnet']
            e['provenance'].update({'date': DATE, 'tool': 'COMFYUI'})
        else:
            e['provenance'] = {'tool': 'Pillow (%s)' % cfg['authored_source'], 'seed': 'deterministic', 'date': DATE, 'post': r['post']}
        manifest['entries'].append(e)
    with open(mpath, 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(manifest, fh, indent=2, ensure_ascii=False)
        fh.write('\n')
    lines = ['# %s (card #%d): provenance' % (cfg['title'], cfg['card']), '', cfg['intro'], '',
             '| key | origin | size | max | anchor | sha256 |', '|---|---|---|---|---|---|']
    for r in rows:
        lines.append('| `%s` | %s | %dx%d | %d | %s | `%s` |' % (r['key'], r['origin'], r['size'][0], r['size'][1], r['max_px'], r['anchor'], r['sha256']))
    lines += ['', '## Generated recipes', '']
    for r in rows:
        if r['origin'] == 'generated':
            lines += ['### %s (seed %d, raw sha256 `%s`, GPU %d)' % (r['key'], r['seed'], r['raw_sha256'], r['gpu_index']), '',
                      'Prompt: %s' % r['prompt'].rstrip(), '', 'Negative: %s' % r['negative_prompt'].rstrip(), '',
                      'Post: %s' % r['post'].rstrip(), '']
    lines += ['## Reproduce', '', '```'] + cfg['reproduce'] + ['python scripts/art/register_art_set.py --config %s --stage <dir> --finish' % cfg['picks'],
                                                             'node scripts/generate-act1-art-registry.mjs', '```', '']
    with open(os.path.join(REPO, cfg['doc']), 'w', encoding='utf-8', newline='\n') as fh:
        fh.write('\n'.join(lines))
    print('registered', len(rows), 'items for', cfg['title'])


if __name__ == '__main__':
    main()
