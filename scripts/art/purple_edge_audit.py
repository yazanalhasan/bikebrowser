# -*- coding: utf-8 -*-
"""Audit purple along sprite edges, and clean what is residue - by name.

    python scripts/art/purple_edge_audit.py --list     # measure, (re)write the audit table
    python scripts/art/purple_edge_audit.py            # report what cleaning would do
    python scripts/art/purple_edge_audit.py --write    # clean the files marked residue

Owner, 2026-11-28: "list the 83 sprites with their purple-edge counts
and mark each as deliberate ... or residue. Clean only the residue, by
name, with the silhouette unchanged."

The table is docs/purple-edge-audit.json. --list writes a row for every
sprite with 15 or more purple pixels within three of its edge, and
marks each from the judgements below, which were made by looking at
every one of them (contact sheets, purple shown in green). Cleaning
reads its file names from that table and touches nothing else.

Three kinds of row:

  deliberate  purple that is the drawing. Never touched.
  mixed       purple art AND a purple outline (pink ears, a tongue, red
              fruit). Only DARK purple right at the edge is recoloured.
  residue     no purple by design. Every purple pixel keeps its
              brightness and takes a warm dark hue.

No pixel is added or removed in any of them: the table records a hash
of each sprite's alpha mask from before the cleaning, and the test
checks it still matches.
"""
import argparse
import colorsys
import hashlib
import io
import json
import os
import subprocess

import numpy as np
from PIL import Image

import detint_outline as d
import lab_purple as lp

TABLE = os.path.join(d.REPO, 'docs', 'purple-edge-audit.json')
THRESHOLD = 15
MAX_AREA = 300 * 300            # sprites; backdrops, sheets and atlases are not in this audit

# Purple on purpose. Not touched, whatever they measure.
DELIBERATE = {
    'public/assets/game/act1/props/zuzu_bike.png':
        "Zuzu's bike: the spokes STAY PURPLE (owner decision)",
    'public/assets/ecology/plants/desert_lavender.png':
        'violet flowers; this sprite is being redone from the owner photo (item 6)',
    'public/assets/game/act1/items/crystal_cluster.png':
        'a purple crystal',
}
# Purple art and a purple outline in the same sprite.
MIXED = {
    'public/assets/ecology/plants/prickly_pear.png': 'red-magenta fruit',
    'public/assets/ecology/animals/rabbit.png': 'pink inside the ears',
    'public/assets/ecology/animals/kangaroo_rat.png': 'pink inside the ears',
    'public/assets/game/act1/animals/jackrabbit.png': 'pink inside the ears',
    'public/assets/game/act1/animals/dog_brown.png': 'pink tongue, red collar',
    'public/assets/ecology/animals/gila_monster.png': 'dark beaded skin with violet in it',
    'public/assets/ecology/animals/roadrunner.png': 'violet-blue in the crest and eye patch',
}
MIXED_REACH = 2
MIXED_MAX_VALUE = 0.50


def sprites():
    out = subprocess.run(['git', 'ls-files', 'public/assets'], capture_output=True, text=True,
                         cwd=d.REPO).stdout.split()
    return [f for f in out if f.endswith('.png')]


def load(rel):
    return np.array(Image.open(os.path.join(d.REPO, rel)).convert('RGBA'))


def edge_purple(a):
    solid = a[..., 3] > 20
    return int((d.purple(a) & d.near_edge(solid)).sum()) if solid.any() else 0


def alpha_sha(a):
    return hashlib.sha256(np.packbits(a[..., 3] > 20).tobytes()
                          + bytes(str(a.shape[:2]), 'ascii')).hexdigest()[:16]


def clean(a, kind):
    a = a.copy()
    solid = a[..., 3] > 20
    tint = d.purple(a) & solid
    if kind == 'mixed':
        padded = np.pad(solid, MIXED_REACH, constant_values=False)
        rim = d.ndi.binary_dilation(~padded, structure=d.EIGHT, iterations=MIXED_REACH)
        tint &= rim[MIXED_REACH:-MIXED_REACH, MIXED_REACH:-MIXED_REACH]
        value = a[..., :3].max(axis=2) / 255.0
        tint &= value <= MIXED_MAX_VALUE
    for y, x in zip(*np.where(tint)):
        value = max(int(v) for v in a[y, x, :3]) / 255.0
        r, g, b = colorsys.hsv_to_rgb(d.OUTLINE_HUE / 360.0, d.OUTLINE_SAT, value)
        a[y, x, :3] = (round(r * 255), round(g * 255), round(b * 255))
    return a, int(tint.sum())


def write_table(rows):
    with io.open(TABLE, 'w', encoding='utf-8', newline='\n') as fh:
        json.dump({
            'what': 'every sprite with %d or more purple pixels within %d px of its edge, '
                    'and whether that purple is the drawing or key residue'
                    % (THRESHOLD, d.REACH),
            'purple': 'hue %d-%d degrees, saturation >= %.2f' % (d.PURPLE[0], d.PURPLE[1],
                                                                  d.MIN_SAT),
            'scope': 'sprite files up to 300x300 under public/assets; backdrops, character '
                     'sheets and atlases are not in this audit',
            'rows': rows,
        }, fh, indent=1)
        fh.write('\n')


def make_list():
    rows = []
    for rel in sprites():
        a = load(rel)
        if a.shape[0] * a.shape[1] > MAX_AREA:
            continue
        n = edge_purple(a)
        if n < THRESHOLD:
            continue
        if rel in DELIBERATE:
            kind, note = 'deliberate', DELIBERATE[rel]
        elif rel in MIXED:
            kind, note = 'mixed', MIXED[rel] + '; only the dark purple outline is residue'
        else:
            kind, note = 'residue', 'nothing in this sprite is purple by design'
        rows.append({'file': rel, 'kind': kind, 'note': note, 'purple_edge_before': n,
                     'purple_edge_after': n, 'alpha_sha256_16': alpha_sha(a)})
    rows.sort(key=lambda r: -r['purple_edge_before'])
    write_table(rows)
    kinds = [r['kind'] for r in rows]
    print('%d sprites, %d purple edge px: %d deliberate, %d mixed, %d residue'
          % (len(rows), sum(r['purple_edge_before'] for r in rows), kinds.count('deliberate'),
             kinds.count('mixed'), kinds.count('residue')))


LAB_TABLE = os.path.join(d.REPO, 'docs', 'purple-ring-lab.json')
RED_LEAN = 6                    # red at least this far above green: key colour, not blue
LAB_REACH = 3


def key_tinted(a):
    """Lab-purple AND leaning red: the key colour mixed into an outline.

    Lab hue cannot tell violet from navy - pure blue sits at 306
    degrees, between violet and magenta - so the navy outline of a blue
    slide, a blue parts bin or a blue badge reads as "purple" too. Key
    residue is magenta mixed down, and magenta has red in it: these
    pixels have red above green. A blue thing's outline does not.
    """
    r = a[..., 0].astype(int)
    g = a[..., 1].astype(int)
    return lp.purple(a) & (r >= g + RED_LEAN)


def lab_pass(write):
    """The second pass (review of 537f25b, MUST 4), by Lab hue on the ring.

    Every sprite that is not marked deliberate: key-tinted pixels
    within three of the edge take a warm dark hue at the same
    brightness (no more colourful than they were). Mixed sprites: only
    the dark ones, within two. Writes docs/purple-ring-lab.json with
    every file that has any Lab-purple on its ring, before and after.
    """
    rows = []
    recoloured = 0
    for rel in sprites():
        a = load(rel)
        if a.shape[0] * a.shape[1] > MAX_AREA or not (a[..., 3] > 20).any():
            continue
        before = lp.ring_purple(a)
        if not before:
            continue
        if rel in DELIBERATE:
            rows.append({'file': rel, 'kind': 'deliberate', 'note': DELIBERATE[rel],
                         'ring_purple_before': before, 'ring_purple': before,
                         'ring_key_tinted': int((key_tinted(a) & lp.ring(a)).sum())})
            continue
        if 'zuzu_bike' in rel or '/atlases/' in rel:
            raise SystemExit('never the bike')
        mask = key_tinted(a) & lp.ring(a, LAB_REACH)
        if rel in MIXED:
            mask &= lp.ring(a, MIXED_REACH) & (a[..., :3].max(axis=2) <= MIXED_MAX_VALUE * 255)
        out = a.copy()
        for y, x in zip(*np.where(mask)):
            r, g, b = (int(v) / 255.0 for v in a[y, x, :3])
            _h, sat, value = colorsys.rgb_to_hsv(r, g, b)
            r2, g2, b2 = colorsys.hsv_to_rgb(d.OUTLINE_HUE / 360.0, min(sat, d.OUTLINE_SAT), value)
            out[y, x, :3] = (round(r2 * 255), round(g2 * 255), round(b2 * 255))
        if alpha_sha(out) != alpha_sha(a):
            raise SystemExit('%s: the silhouette would change' % rel)
        n = int(mask.sum())
        recoloured += n
        if write and n:
            Image.fromarray(out, 'RGBA').save(os.path.join(d.REPO, rel))
        after = lp.ring_purple(out)
        tinted = int((key_tinted(out) & lp.ring(out)).sum())
        kind = 'mixed' if rel in MIXED else ('blue' if after >= 5 else 'residue')
        rows.append({'file': rel, 'kind': kind,
                     'note': (MIXED[rel] if rel in MIXED else
                              'blue or blue-grey in the drawing: what is left has no red in it'
                              if kind == 'blue' else 'cleaned'),
                     'ring_purple_before': before, 'ring_purple': after,
                     'ring_key_tinted': tinted})
    rows.sort(key=lambda r: -r['ring_purple_before'])
    if write:
        with io.open(LAB_TABLE, 'w', encoding='utf-8', newline=chr(10)) as fh:
            json.dump({
                'what': 'every sprite with Lab-purple on its outer ring, before and after the '
                        'second cleaning pass',
                'purple': 'CIELAB hue %d-%d degrees, chroma >= %d, on opaque pixels touching '
                          'transparency' % (lp.HUE[0], lp.HUE[1], lp.CHROMA),
                'key_tinted': 'purple with red at least %d above green' % RED_LEAN,
                'scope': 'sprite files up to 300x300 under public/assets; backdrops, character '
                         'sheets and atlases are not in this audit',
                'rows': rows,
            }, fh, indent=1)
            fh.write(chr(10))
    kinds = [r['kind'] for r in rows]
    print('%d files, %d px recoloured%s; ring purple %d -> %d (deliberate aside: %d -> %d); '
          'kinds %s'
          % (len(rows), recoloured, '' if write else ' (report only)',
             sum(r['ring_purple_before'] for r in rows), sum(r['ring_purple'] for r in rows),
             sum(r['ring_purple_before'] for r in rows if r['kind'] != 'deliberate'),
             sum(r['ring_purple'] for r in rows if r['kind'] != 'deliberate'),
             {k: kinds.count(k) for k in sorted(set(kinds))}))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--list', action='store_true')
    ap.add_argument('--lab', action='store_true', help='the second pass, by Lab hue')
    ap.add_argument('--write', action='store_true')
    args = ap.parse_args()
    if args.lab:
        return lab_pass(args.write)
    if args.list:
        return make_list()
    table = json.load(io.open(TABLE, encoding='utf-8'))
    total = 0
    for row in table['rows']:
        rel = row['file']
        if row['kind'] == 'deliberate':
            continue
        if 'zuzu_bike' in rel or '/atlases/' in rel:
            raise SystemExit('never the bike')
        before = load(rel)
        after, n = clean(before, row['kind'])
        if alpha_sha(after) != row['alpha_sha256_16']:
            raise SystemExit('%s: the silhouette would change' % rel)
        total += n
        row['purple_edge_after'] = edge_purple(after)
        if args.write and n:
            Image.fromarray(after, 'RGBA').save(os.path.join(d.REPO, rel))
    if args.write:
        write_table(table['rows'])
    left = sum(r['purple_edge_after'] for r in table['rows'] if r['kind'] != 'deliberate')
    print('%d px recoloured%s; %d purple edge px left on mixed and residue sprites'
          % (total, '' if args.write else ' (report only; pass --write)', left))


if __name__ == '__main__':
    main()
