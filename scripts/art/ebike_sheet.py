# -*- coding: utf-8 -*-
"""Numbered contact sheet of candidate seeds, shown at N x beside the Act 1 original, for picking by eye.

    python scripts/art/ebike_sheet.py --stage <dir> --key ebike_complete_side --seeds 4001 4002 ... --out sheet.png [--zoom 2] [--cols 5]
"""
import argparse
import os

from PIL import Image, ImageDraw

ACT1 = {'ebike_complete_side': 'props/zuzu_bike.png', 'ebike_frame': 'props/zuzu_bike.png'}
BG = (58, 74, 66, 255)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--stage', required=True)
    ap.add_argument('--key', required=True)
    ap.add_argument('--seeds', type=int, nargs='+', required=True)
    ap.add_argument('--out', required=True)
    ap.add_argument('--zoom', type=int, default=2)
    ap.add_argument('--cols', type=int, default=5)
    ap.add_argument('--suffix', default='')
    a = ap.parse_args()
    repo = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
    tiles = []
    if a.key in ACT1:
        tiles.append(('Act 1', Image.open(os.path.join(repo, 'public', 'assets', 'game', 'act1', ACT1[a.key])).convert('RGBA')))
    for s in a.seeds:
        p = os.path.join(a.stage, '%s_i2i_%d%s.png' % (a.key, s, a.suffix))
        if os.path.exists(p):
            tiles.append((str(s), Image.open(p).convert('RGBA')))
    z = a.zoom
    cw = max(t.width for _, t in tiles) * z + 12
    ch = max(t.height for _, t in tiles) * z + 26
    rows = (len(tiles) + a.cols - 1) // a.cols
    sheet = Image.new('RGBA', (cw * a.cols, ch * rows), BG)
    d = ImageDraw.Draw(sheet)
    for i, (label, im) in enumerate(tiles):
        x, y = (i % a.cols) * cw, (i // a.cols) * ch
        sheet.alpha_composite(im.resize((im.width * z, im.height * z), Image.NEAREST), (x + 6, y + 22))
        d.text((x + 6, y + 4), label, fill=(255, 255, 160, 255))
    sheet.save(a.out)
    print(a.out, sheet.size, len(tiles))


if __name__ == '__main__':
    main()
