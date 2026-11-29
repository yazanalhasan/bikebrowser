# -*- coding: utf-8 -*-
"""Remove chroma-key residue without touching anything drawn purple.

Review MUST 20: about 880 dark-magenta pixels left in the atlas art.
They are the remains of a magenta background that was keyed out —
the keyer took the field and left a fringe one pixel wide where the
field met the subject.

The trap is that some art IS purple. Jamilla's clothes (her sheets were
named lina_* until 2026-11-29) are violet and
the crystal cluster is a purple crystal; a global "remove magenta"
would eat both. The two cases look completely different once
measured:

    jamilla_idle.png        267 magenta-ish px, 2 touching transparency
    crystal_cluster.png  184 magenta-ish px, 3 touching transparency
    beaker.png            85 magenta-ish px, 69 touching transparency
    zuzu_bike.png         80 magenta-ish px, 77 touching transparency

Key residue lives on the silhouette, because that is where the
background was. Drawn purple lives inside the shape. So this only
touches a magenta-ish pixel that is ADJACENT TO TRANSPARENCY, and it
replaces it with the colour of its own neighbours rather than
deleting it, so the silhouette keeps its edge.

    python scripts/art/dekey_fringe.py            # report only
    python scripts/art/dekey_fringe.py --write
"""
import argparse
import glob
import os

from PIL import Image

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),
                                    '..', '..'))
ROOTS = [
    os.path.join(REPO, 'public', 'assets', 'game', 'atlases'),
    os.path.join(REPO, 'public', 'assets', 'game', 'act1'),
]


def is_keyish(r, g, b):
    """Magenta-ish: red and blue both strong, green well below both.

    Deliberately does NOT catch the dark magenta of zuzu_bike's
    spokes. I flagged those as probable key residue — the key hue,
    uniform across both wheels, on a part that is steel on a real
    bike — and the owner's answer on 2026-11-28 was that they stay.
    tests/act1-no-key-residue.test.mjs counts them so a future widening
    of this rule cannot take them without someone noticing.
    """
    return r > 120 and b > 120 and g < r - 40 and g < b - 40


def neighbours(px, w, h, x, y):
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1),
                   (1, 1), (1, -1), (-1, 1), (-1, -1)):
        nx, ny = x + dx, y + dy
        if 0 <= nx < w and 0 <= ny < h:
            yield px[nx, ny]


def fix_image(img):
    """Returns (fixed image, residue count, interior-purple count)."""
    w, h = img.size
    px = img.load()
    residue = []
    interior = 0

    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a <= 20 or not is_keyish(r, g, b):
                continue
            touches_gap = any(n[3] <= 20 for n in neighbours(px, w, h, x, y))
            if touches_gap:
                residue.append((x, y))
            else:
                interior += 1

    # Replace, not delete: take the average of the opaque neighbours
    # that are NOT themselves residue, so the edge keeps its shape in
    # the colour the subject actually is.
    out = img.copy()
    opx = out.load()
    resid_set = set(residue)
    for x, y in residue:
        good = [n for i, n in enumerate(neighbours(px, w, h, x, y))
                if n[3] > 20 and not is_keyish(*n[:3])]
        if not good:
            opx[x, y] = (0, 0, 0, 0)       # nothing to borrow: it was fringe
            continue
        rr = sum(c[0] for c in good) // len(good)
        gg = sum(c[1] for c in good) // len(good)
        bb = sum(c[2] for c in good) // len(good)
        opx[x, y] = (rr, gg, bb, px[x, y][3])
    _ = resid_set
    return out, len(residue), interior


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--write', action='store_true')
    args = ap.parse_args()

    files = []
    for root in ROOTS:
        files += glob.glob(os.path.join(root, '**', '*.png'), recursive=True)

    total_res = 0
    total_int = 0
    for path in sorted(files):
        img = Image.open(path).convert('RGBA')
        fixed, res, interior = fix_image(img)
        if not res and not interior:
            continue
        total_res += res
        total_int += interior
        rel = os.path.relpath(path, REPO)
        note = []
        if res:
            note.append(f'{res} fringe')
        if interior:
            note.append(f'{interior} interior (left alone — drawn purple)')
        print(f'{rel}: ' + ', '.join(note))
        if args.write and res:
            fixed.save(path)

    print(f'\nfringe residue {total_res}, interior purple {total_int}')
    if not args.write:
        print('(report only; pass --write to fix)')


if __name__ == '__main__':
    main()
