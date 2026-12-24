# -*- coding: utf-8 -*-
"""Review MUST 7 — a character does not change clothes when it speaks.

Every talk sheet was a separate ControlNet render of the same prompt,
and two renders of "a woman in a green uniform" are two different
women's clothes. The review caught Pete gaining teal blotches and
Nita's shirt changing colour; Ramirez and Mariam happened to match,
which is luck, not a property. Measured before this change, the talk
sheets differed from their idle sheets across 9-26% of their pixels,
with the difference's bounding box covering the whole sheet.

So the talk sheet is not rendered any more. It is DERIVED from the
idle sheet, and the only thing that changes is a one-pixel lift on
alternate frames — a speech bob. Clothes, hair and colour cannot
differ, because they are the same pixels.

I tried to paint a mouth instead, three ways, and threw all three
away:
  * a bounding box over skin tones — Pete's straw hat is the same tan
    as skin, so his "face" started at the brim and the mouth landed on
    his chin: three of five characters came out with a moustache;
  * eyes as dark pixels inside skin — at 96px Maya's face is a flat
    block of one tone, with no eye pixels in it at all;
  * the lowest tall run of skin — found Maya's hands and Pete's hat.
A mouth placed by a detector that is wrong a third of the time is
worse than no mouth. If the owner wants mouths, that is 15 frames of
hand work in Aseprite — the same call they already made for Mr Chen's
cap.

Usage:
    python talk_from_idle.py            # report + preview
    python talk_from_idle.py --write    # write the sheets into the repo
"""
import argparse
import os

from PIL import Image

REPO = r'C:\dev\bikebrowser'
CHARS = os.path.join(REPO, 'public', 'assets', 'game', 'act1', 'characters')
CELL = 96
ROWS = ['down', 'left', 'right', 'up']
NAMES = ['pete', 'nita', 'maya', 'ramirez', 'mariam']

# Column -> how far the figure lifts, in pixels. Column 0 is the idle
# frame untouched, so anything that shows a single talk frame shows the
# character exactly as it stands.
LIFT = [0, 1, 0, 1]


def lift(cell, px):
    """The same pixels, px higher in the cell."""
    if px == 0:
        return cell
    out = Image.new('RGBA', cell.size, (0, 0, 0, 0))
    out.paste(cell.crop((0, px, cell.width, cell.height)), (0, 0))
    return out


def derive(name):
    src = Image.open(os.path.join(CHARS, f'{name}_idle.png')).convert('RGBA')
    out = src.copy()
    for row in range(len(ROWS)):
        for col, px in enumerate(LIFT):
            if px == 0:
                continue
            cell = src.crop((col * CELL, row * CELL, (col + 1) * CELL, (row + 1) * CELL))
            out.paste(lift(cell, px), (col * CELL, row * CELL))
    return out


def feet_row(sheet, col, row):
    """The lowest row of this frame that has any pixel in it."""
    cell = sheet.crop((col * CELL, row * CELL, (col + 1) * CELL, (row + 1) * CELL))
    for y in range(CELL - 1, -1, -1):
        if any(cell.getpixel((x, y))[3] > 40 for x in range(CELL)):
            return y
    return None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--write', action='store_true')
    args = ap.parse_args()

    tiles = []
    for name in NAMES:
        sheet = derive(name)
        idle = Image.open(os.path.join(CHARS, f'{name}_idle.png')).convert('RGBA')
        feet = [feet_row(sheet, c, 0) for c in range(4)]
        same = all(
            sheet.crop((0, r * CELL, CELL, (r + 1) * CELL)).tobytes()
            == idle.crop((0, r * CELL, CELL, (r + 1) * CELL)).tobytes()
            for r in range(4)
        )
        print(f'{name:9s} col0 identical to idle: {same}   feet rows {feet}')
        if args.write:
            sheet.save(os.path.join(CHARS, f'{name}_talk.png'))
        tiles.append((name, sheet))

    w = CELL * 4
    pv = Image.new('RGBA', (w, CELL * len(tiles)), (36, 38, 44, 255))
    for i, (_name, sheet) in enumerate(tiles):
        strip = sheet.crop((0, 0, w, CELL))
        pv.paste(strip, (0, i * CELL), strip)
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'talk_preview.png')
    pv.resize((pv.width * 3, pv.height * 3), Image.NEAREST).save(out)
    print('preview ->', out)


if __name__ == '__main__':
    main()
