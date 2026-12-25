# -*- coding: utf-8 -*-
"""Finish and register the local-SDXL Altiplano ground tile, salt patch and brine jar.

    python scripts/art/register_altiplano_local.py --stage <dir from comfy_altiplano.py> \
        --rocky 91004 --fine 91026 --salt <seed> --jar 93024 [--install]

Without --install the three PNGs are only written to <stage>/final for looking at. With it they replace the
files in public/game/altiplano/ and their rows in the provenance JSON, the gates JSON and the art manifest.
The other 28 assets are not touched.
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
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import altiplano_cut as ac  # noqa: E402
import ebike_gates as eg  # noqa: E402

REPO = os.path.abspath(os.path.join(HERE, '..', '..'))
OUT = os.path.join(REPO, 'public', 'game', 'altiplano')


def sha(path):
    with open(path, 'rb') as fh:
        return hashlib.sha256(fh.read()).hexdigest()


def match_mean(path, reference):
    """Keep the ground's value and hue where the reviewed scene had them: shift the mean, not the detail."""
    a = np.array(Image.open(path).convert('RGB')).astype(float)
    a += np.array(reference, float) - a.reshape(-1, 3).mean(axis=0)
    ac.quantize(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)), 48).save(path)


def ground(stage, final, rocky, fine):
    tiles = []
    for tag, seed in (('rocky', rocky), ('fine', fine)):
        path = os.path.join(final, 'tile_%s.png' % tag)
        ac.cut_tile(os.path.join(stage, 'ground_%d_raw.png' % seed), path, 256)
        tiles.append(path)
    out = os.path.join(final, 'altiplano_ground.png')
    ac.ground_mix(tiles[0], tiles[1], out, rock_contrast=0.45, fine_gain=0.8)
    # mean colour of the tile this replaces (the one the ChatGPT rounds passed)
    match_mean(out, REFERENCE_MEAN)


def salt(stage, final, seed):
    tile = os.path.join(final, 'tile_salt.png')
    ac.cut_tile(os.path.join(stage, 'salt_%d_raw.png' % seed), tile, 256)
    out = os.path.join(final, 'altiplano_salt_patch.png')
    ac.salt_patch(tile, out)
    # the local render is tan; bring the crust to the value of the reviewed patch so it still reads as salt
    a = np.array(Image.open(out).convert('RGBA')).astype(float)
    on = a[..., 3] > 0
    a[on, :3] = np.clip(a[on, :3] + (REFERENCE_SALT - a[on, :3].mean(axis=0)), 0, 255)
    Image.fromarray(a.astype(np.uint8), 'RGBA').save(out)


def jar(stage, final, seed):
    """SDXL paints a flat grey ground, not magenta. Keyed by the maroon outline; the empty upper glass, which is
    the ground colour seen through the jar, becomes transparent so the game's background really shows through."""
    rgb = np.array(Image.open(os.path.join(stage, 'jar_%d_raw.png' % seed)).convert('RGB')).astype(float)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    lum = rgb.mean(axis=2)
    bg = np.median(rgb[:64].reshape(-1, 3), axis=0)
    line = (r > g + 10) & (lum < 110)
    solid = line | (lum < 85) | (lum > lum[:64].mean() + 30)
    closed = ndi.binary_closing(np.pad(solid, 40), structure=ac.EIGHT, iterations=8)
    sil = ndi.binary_opening(ndi.binary_fill_holes(closed)[40:-40, 40:-40], iterations=4)
    labels, n = ndi.label(sil)
    sil = labels == 1 + int(np.argmax(ndi.sum(sil, labels, range(1, n + 1))))
    ys, xs = np.nonzero(sil)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    h = y1 - y0
    row = (np.arange(rgb.shape[0])[:, None] - y0) / float(h)
    empty = sil & (np.abs(rgb - bg).max(axis=2) < 22)
    empty &= ndi.binary_erosion(sil, structure=ac.EIGHT, iterations=24) & (row > 0.36)
    empty = ndi.binary_opening(empty, structure=ac.EIGHT, iterations=6)
    brine = sil & (r > b + 18) & (row > 0.55) & ~ndi.binary_dilation(~sil, iterations=18)
    brine = ndi.binary_fill_holes(ndi.binary_closing(brine, iterations=4))
    shade = lum[brine] - lum[brine].mean()
    rgb[brine] = np.clip(np.array([168.0, 184.0, 160.0]) + shade[:, None] * 0.9, 0, 255)
    alpha = (sil & ~empty).astype(np.uint8)
    im = ac.finish_sprite(rgb[y0:y1, x0:x1].astype(np.uint8), alpha[y0:y1, x0:x1], 34)
    im.save(os.path.join(final, 'altiplano_brine_jar.png'))


REFERENCE_MEAN = None
REFERENCE_SALT = None


def main():
    global REFERENCE_MEAN, REFERENCE_SALT
    ap = argparse.ArgumentParser()
    ap.add_argument('--stage', required=True)
    for name in ('rocky', 'fine', 'salt', 'jar'):
        ap.add_argument('--' + name, type=int, required=True)
    ap.add_argument('--reference-ground', help='tile whose mean colour to keep (default: the installed one)')
    ap.add_argument('--reference-salt', help='patch whose mean colour to keep (default: the installed one)')
    ap.add_argument('--install', action='store_true')
    a = ap.parse_args()
    final = os.path.join(a.stage, 'final')
    os.makedirs(final, exist_ok=True)
    ref = a.reference_ground or os.path.join(OUT, 'altiplano_ground.png')
    REFERENCE_MEAN = np.array(Image.open(ref).convert('RGB')).reshape(-1, 3).mean(axis=0)
    patch = np.array(Image.open(a.reference_salt or os.path.join(OUT, 'altiplano_salt_patch.png')).convert('RGBA'))
    REFERENCE_SALT = patch[patch[..., 3] > 0][:, :3].mean(axis=0)
    ground(a.stage, final, a.rocky, a.fine)
    salt(a.stage, final, a.salt)
    jar(a.stage, final, a.jar)
    if not a.install:
        return

    logs = {}
    with io.open(os.path.join(a.stage, 'gen_log.jsonl'), encoding='utf-8') as fh:
        for line in fh:
            e = json.loads(line)
            logs[e['layer']] = e
    picks = {
        'altiplano_ground': ('ground_%d' % a.rocky, 'ground_%d' % a.fine,
                             'two SDXL renders -> box downsample -> offset-blend seam -> ground-mix (rocky at 45% '
                             'contrast + the quiet render speckle) -> mean colour matched to the reviewed tile -> '
                             'palette lock'),
        'altiplano_salt_patch': ('salt_%d' % a.salt, None,
                                 'SDXL render -> box downsample -> offset-blend seam -> ragged mask over the tiled '
                                 'tile, pulled toward warm bone, mean colour matched to the reviewed patch'),
        'altiplano_brine_jar': ('jar_%d' % a.jar, None,
                                'SDXL render -> keyed on its outline; empty glass made transparent; sediment '
                                'recoloured to pale brine -> box downsample -> palette lock -> 1px #2a1a14 outline'),
    }
    prov_path = os.path.join(REPO, 'docs', 'act2-altiplano-art.provenance.json')
    gates_path = os.path.join(REPO, 'docs', 'act2-altiplano-art-gates.json')
    manifest_path = os.path.join(REPO, 'docs', 'act1-art-manifest.json')
    with io.open(prov_path, encoding='utf-8') as fh:
        rows = json.load(fh)
    with io.open(gates_path, encoding='utf-8') as fh:
        gates = json.load(fh)
    with io.open(manifest_path, encoding='utf-8') as fh:
        manifest = json.load(fh)
    for slot, (tag, extra, workflow) in picks.items():
        dst = os.path.join(OUT, slot + '.png')
        shutil.copyfile(os.path.join(final, slot + '.png'), dst)
        if slot == 'altiplano_brine_jar':
            arr = np.array(Image.open(dst).convert('RGBA'))
            before = eg.measure(arr)
            cleaned, _n = eg.clean_sprite(arr)
            Image.fromarray(cleaned).save(dst)
            gates[slot] = {'before': before, 'after': eg.measure(np.array(Image.open(dst).convert('RGBA')))}
        g = logs[tag]
        row = next(r for r in rows if r['key'] == slot)
        row.pop('also_from_raw_sha256', None)
        row.pop('also_from_prompt', None)
        if extra:
            row['also_from_raw_sha256'] = sha(os.path.join(a.stage, extra + '_raw.png'))
            row['also_from_prompt'] = logs[extra]['prompt']
        row.update({
            'size': list(Image.open(dst).size), 'sha256': sha(dst), 'date': time.strftime('%Y-%m-%d'),
            'source': 'scripts/art/comfy_altiplano.py then scripts/art/register_altiplano_local.py',
            'seed': g['seed'], 'prompt': g['prompt'], 'model': g['model'], 'host': 'local ComfyUI (GPU1)',
            'loras': g['loras'], 'workflow': workflow,
            'raw_sha256': sha(os.path.join(a.stage, tag + '_raw.png')), 'gpu_index': 1,
            'reference_images': 'none: text prompt only; no image of any kind was given to the model',
        })
        entry = next(e for e in manifest['entries'] if e['slot'] == slot)
        entry.update({'size': row['size'], 'sha256': row['sha256'], 'source': row['source']})
        entry['provenance'] = {'tool': g['model'] + ' + ' + ' + '.join(x['name'] for x in g['loras']) + ' (local ComfyUI)',
                               'seed': g['seed'], 'date': row['date'], 'post': workflow, 'raw_sha256': row['raw_sha256']}
        print(slot, row['size'], row['sha256'][:12])
    with io.open(prov_path, 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(rows, fh, indent=1)
    with io.open(gates_path, 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(gates, fh, indent=1)
    with io.open(manifest_path, 'w', encoding='utf-8', newline='\n') as fh:
        fh.write(json.dumps(manifest, indent=2, ensure_ascii=False) + '\n')


if __name__ == '__main__':
    main()
