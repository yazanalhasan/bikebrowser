# -*- coding: utf-8 -*-
"""Scratch in-scene composites for a husbandry sprite group: the new sprites on the Act 1 ground at the three
review viewports (1280x720, 1024x768, 390x844), at 1x and 3x, beside Act 1 originals.
    python scripts/art/husbandry_evidence.py --group canids --ref dog_brown dog_poodle --ground dogpark_grass
Writes docs/husbandry-<group>-art-evidence/<group>_{desktop_1280x720,tablet_1024x768,phone_390x844}.png, a 3x sheet of
every sprite (<group>_3x_all.png, since the viewports only fit a few) and a contact sheet.
"""
import argparse, glob, os
from PIL import Image, ImageDraw

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
VIEWS = [('desktop', 1280, 720), ('tablet', 1024, 768), ('phone', 390, 844)]


def tile(ground, w, h):
    g = Image.open(ground).convert('RGBA')
    g = g.crop((0, 0, min(g.width, 64), min(g.height, 64))).resize((64, 64), Image.NEAREST)
    im = Image.new('RGBA', (w, h))
    for y in range(0, h, 64):
        for x in range(0, w, 64):
            im.paste(g, (x, y))
    return im


def flow(im, items, y0, w, pad=14, scale=1, label=None):
    x, y, rowh = pad, y0, 0
    for it in items:
        s = it.resize((it.width * scale, it.height * scale), Image.NEAREST) if scale != 1 else it
        if x + s.width + pad > w:
            x, y, rowh = pad, y + rowh + pad, 0
        im.alpha_composite(s, (x, y))
        x += s.width + pad
        rowh = max(rowh, s.height)
    return y + rowh + pad


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--group', required=True)
    ap.add_argument('--ref', nargs='+', required=True)
    ap.add_argument('--ground', default='dogpark_grass')
    a = ap.parse_args()
    files = sorted(glob.glob(os.path.join(REPO, 'public/game/husbandry', a.group, '*.png')))
    new = [Image.open(f).convert('RGBA') for f in files]
    ref = [Image.open(os.path.join(REPO, 'public/assets/game/act1/animals', r + '.png')).convert('RGBA') for r in a.ref]
    ref = [r.crop(r.getchannel('A').getbbox()) for r in ref]
    ground = os.path.join(REPO, 'public/assets/game/act1/grounds', a.ground + '.png')
    out = os.path.join(REPO, 'docs', 'husbandry-%s-art-evidence' % a.group)
    os.makedirs(out, exist_ok=True)
    for name, w, h in VIEWS:
        im = tile(ground, w, h)
        d = ImageDraw.Draw(im)
        y = flow(im, ref + new, 12, w)             # 1x: Act 1 originals first, then every new sprite
        d.text((8, y + 2), '3x: Act 1 original (left) beside new sprites', fill=(20, 12, 8, 255))
        y = flow(im, ref[:1] + new[: (2 if w < 600 else 4)], y + 16, w, scale=3) if h - y > 100 else y
        im.convert('RGB').save(os.path.join(out, '%s_%s_%dx%d.png' % (a.group, name, w, h)))
    big = tile(ground, 1280, 40 + (len(ref) + len(new) + 3) // 4 * 340)
    end = flow(big, ref + new, 20, big.width, scale=3)
    big.crop((0, 0, big.width, end)).convert('RGB').save(os.path.join(out, '%s_3x_all.png' % a.group))
    sheet = Image.new('RGBA', (900, 40 + ((len(new) + 4) // 5) * 150), (150, 190, 120, 255))
    flow(sheet, new, 20, 900)
    sheet.convert('RGB').save(os.path.join(REPO, 'docs', 'husbandry-%s-contact-sheet.png' % a.group))
    print('evidence written', out)


if __name__ == '__main__':
    main()
