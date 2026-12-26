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
    ac.salt_patch(tile, out, size=(384, 224))
    # the local render is tan; bring the crust to the value of the reviewed patch so it still reads as salt
    a = np.array(Image.open(out).convert('RGBA')).astype(float)
    on = a[..., 3] > 0
    mean = a[on, :3].mean(axis=0)
    delta = (a[on, :3] - mean) * 1.9
    delta = np.where(delta < 0, delta * np.array([0.8, 1.0, 1.2]), delta)  # brown cracks, not grey ones
    a[on, :3] = np.clip(REFERENCE_SALT + np.array([8.0, 1.0, -10.0]) + delta, 0, 255)
    # Act 1 edge: a 2 px warm-brown rim with the outline colour on the outermost pixel
    depth = ndi.distance_transform_edt(np.pad(on, 1))[1:-1, 1:-1]
    a[on & (depth <= 3), :3] = (120, 92, 70)
    a[on & (depth <= 1.5), :3] = ac.OUTLINE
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
    # Holes here made the lid float and the jar read as a padlock at game size (ChatGPT review 4), so the glass
    # is solid and pale: tinted, one bright glint, and a clear surface line on the brine.
    inner = ndi.binary_erosion(sil, structure=ac.EIGHT, iterations=22)
    glass = inner & (np.abs(rgb - bg).max(axis=2) < 30) & (row > 0.34)
    rgb[glass] = [182.0, 208.0, 212.0]
    lid = sil & (row < 0.32)
    rgb[lid] = np.clip(rgb[lid] * 1.25 + 28, 0, 255)
    brine = sil & (r > b + 18) & (row > 0.55) & ~ndi.binary_dilation(~sil, iterations=18)
    brine = ndi.binary_fill_holes(ndi.binary_closing(brine, iterations=4))
    shade = lum[brine] - lum[brine].mean()
    rgb[brine] = np.clip(np.array([140.0, 164.0, 122.0]) + shade[:, None] * 0.9, 0, 255)
    top = np.nonzero(brine.any(axis=1))[0].min()
    surface = brine & (np.arange(rgb.shape[0])[:, None] < top + 30)
    rgb[surface] = [222.0, 232.0, 196.0]
    w = x1 - x0
    glint = inner & ~brine & (row > 0.40) & (row < 0.84)
    glint[:, :x0 + int(w * 0.18)] = False
    glint[:, x0 + int(w * 0.30):] = False
    rgb[glint] = [244.0, 250.0, 248.0]
    alpha = sil.astype(np.uint8)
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
                                 'tile, pulled toward warm bone, crack contrast raised, warmed, outlined rim'),
        'altiplano_brine_jar': ('jar_%d' % a.jar, None,
                                'SDXL render -> keyed on its outline; glass tinted pale with a glint; sediment '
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
