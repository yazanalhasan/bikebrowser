# -*- coding: utf-8 -*-
"""Put Mrs. Ramirez back to the art the owner preferred.

Owner decision, 2026-11-28: "he does not like the current Mrs. Ramirez
sprite (grey curly hair, teal jacket, white top, dark pants). The
PREVIOUS Mrs. Ramirez was better. Restore it."

What the two versions actually are:

  PREVIOUS  one static frame in the neighborhood atlas,
            `npc_mrs_ramirez_idle`, 160x120 with the base line at
            y=117: brown curly hair, teal hoodie, holding a bike
            helmet. She had this from df605936 until 2e179d6d.
  CURRENT   `ramirez_idle.png` / `ramirez_talk.png`, 384x384 sheets of
            96px cells added by 2e179d6d: grey hair, teal jacket.

The previous version is ONE pose. It never had a four-direction sheet,
so "restore the previous art for every sheet she uses" cannot mean
copying four directions back - there are none. This rebuilds her 4x4
sheet out of that single pose, which is exactly how she looked before:
the same drawing whichever way she turned. Keeping the sheet geometry
means no code changes, and she keeps the talking animation that
scripts/art/talk_from_idle.py derives from column 0.

    python scripts/art/restore_ramirez.py            # report
    python scripts/art/restore_ramirez.py --write
"""
import argparse
import io
import json
import os

from PIL import Image

REPO = r'C:\dev\bikebrowser'
ATLAS_PNG = os.path.join(REPO, 'public', 'assets', 'game', 'atlases', 'neighborhood.png')
ATLAS_JSON = os.path.join(REPO, 'public', 'assets', 'game', 'atlases', 'neighborhood.json')
CHARS = os.path.join(REPO, 'public', 'assets', 'game', 'act1', 'characters')
FRAME = 'npc_mrs_ramirez_idle'
CELL = 96
FEET_Y = 91          # the row the sheets put feet on
HEAD_ROOM = 4        # pixels of air above the tallest hair


def atlas_frame():
    sheet = Image.open(ATLAS_PNG).convert('RGBA')
    meta = json.loads(io.open(ATLAS_JSON, encoding='utf-8').read())
    frames = meta['frames']
    if isinstance(frames, list):
        frames = {f['filename']: f for f in frames}
    f = frames[FRAME]['frame']
    return sheet.crop((f['x'], f['y'], f['x'] + f['w'], f['y'] + f['h']))


def subject(img):
    """Crop to what is actually drawn."""
    box = img.getbbox()
    if not box:
        raise SystemExit('the atlas frame is empty')
    return img.crop(box)


def fit_cell(sub):
    """Scale the pose into a 96px cell with its feet on FEET_Y."""
    max_h = FEET_Y - HEAD_ROOM
    scale = min(max_h / sub.height, (CELL - 6) / sub.width, 1.0)
    w = max(1, int(round(sub.width * scale)))
    h = max(1, int(round(sub.height * scale)))
    # NEAREST: this is pixel art and a smooth resample would fog the
    # edges and reintroduce the half-transparent fringe that MUST 20
    # cleared out.
    small = sub.resize((w, h), Image.NEAREST)
    cell = Image.new('RGBA', (CELL, CELL), (0, 0, 0, 0))
    cell.alpha_composite(small, ((CELL - w) // 2, FEET_Y - h))
    return cell, scale


def build(cell):
    sheet = Image.new('RGBA', (CELL * 4, CELL * 4), (0, 0, 0, 0))
    for row in range(4):
        for col in range(4):
            sheet.alpha_composite(cell, (col * CELL, row * CELL))
    return sheet


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--write', action='store_true')
    args = ap.parse_args()

    frame = atlas_frame()
    sub = subject(frame)
    cell, scale = fit_cell(sub)
    sheet = build(cell)

    print(f'previous pose: {frame.width}x{frame.height} atlas cell, '
          f'subject {sub.width}x{sub.height}')
    print(f'scaled x{scale:.3f} into a {CELL}px cell, feet on y={FEET_Y}')
    print(f'sheet: {sheet.width}x{sheet.height} (4x4, one pose in every cell, '
          'which is how she looked before 2e179d6d)')

    out = os.path.join(CHARS, 'ramirez_idle.png')
    if args.write:
        sheet.save(out)
        print('wrote', out)
        print('now run: python scripts/art/talk_from_idle.py --write')
    else:
        print('(report only; pass --write)')


if __name__ == '__main__':
    main()
