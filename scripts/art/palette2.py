# -*- coding: utf-8 -*-
"""A palette that can still paint a red fire hydrant.

`wide_palette` took the 96 most FREQUENT colours in the shipped art.
Act 1 is a desert, so that is 96 shades of sand, brown and sage — and
quantising a red hydrant into it produced a brown hydrant.

Frequency alone is the wrong basis for a palette. This keeps the most
common colours, which carry the house style, and then guarantees a
spread: the most frequent colour in each hue bucket at each lightness
band, so the reds, blues and greens that exist in the art survive even
though they are rare.
"""
import colorsys
import os
from collections import Counter

from PIL import Image

REPO = r'C:\dev\bikebrowser'
PACK = r'C:\Users\admin\bb-art-act1\bb-art\assets'

HUE_BUCKETS = 12
LIGHT_BANDS = 3


def _sources():
    out = []
    chars = os.path.join(REPO, 'public', 'assets', 'game', 'act1', 'characters')
    out += [os.path.join(chars, n) for n in os.listdir(chars) if n.endswith('.png')]
    out.append(os.path.join(REPO, 'public', 'assets', 'game', 'atlases', 'zuzu.png'))
    out.append(os.path.join(REPO, 'public', 'assets', 'game', 'atlases', 'neighborhood.png'))
    for root, _d, files in os.walk(PACK):
        out += [os.path.join(root, f) for f in files if f.lower().endswith('.png')]
    return out


def _is_key_residue(r, g, b):
    """Chroma-key magenta, not a colour anyone drew with.

    The shipped art still carries key residue on some edges (436 pixels
    came off the neighborhood atlas alone). Frequency-ranked palettes
    ignored it because it is rare; a HUE-balanced one promotes it,
    because it is the only thing in the magenta bucket. A maroon park
    bench then quantised to bright pink.
    """
    return r > 120 and b > 120 and g < r - 40 and g < b - 40


def balanced_palette(common=120):
    counts = Counter()
    for p in _sources():
        try:
            img = Image.open(p).convert('RGBA')
        except Exception:  # noqa: BLE001
            continue
        img.thumbnail((160, 160))
        for r, g, b, a in img.getdata():
            if a > 40 and not _is_key_residue(r, g, b):
                counts[(r // 8 * 8, g // 8 * 8, b // 8 * 8)] += 1

    palette = [c for c, _n in counts.most_common(common)]
    have = set(palette)

    # One representative per hue bucket per lightness band, so a colour
    # that is rare in a desert — red, blue — is still in the palette.
    buckets = {}
    for (r, g, b), n in counts.items():
        h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
        if s < 0.25:
            continue                      # greys carry no hue
        key = (int(h * HUE_BUCKETS) % HUE_BUCKETS, min(LIGHT_BANDS - 1, int(l * LIGHT_BANDS)))
        if key not in buckets or n > buckets[key][1]:
            buckets[key] = ((r, g, b), n)

    added = 0
    for colour, _n in buckets.values():
        if colour not in have:
            palette.append(colour)
            have.add(colour)
            added += 1

    # Pure-ish anchors the art uses for signal colours, if they are missing.
    for anchor in ((216, 40, 40), (250, 204, 21), (40, 110, 200), (255, 255, 255), (16, 16, 20)):
        if anchor not in have:
            palette.append(anchor)
            have.add(anchor)
            added += 1

    return palette, added


if __name__ == '__main__':
    pal, extra = balanced_palette()
    print('palette %d colours (%d added for hue coverage)' % (len(pal), extra))
