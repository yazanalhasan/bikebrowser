# -*- coding: utf-8 -*-
"""Finish comfy_ebike_parts.py raws into game-grid candidates (no GPU).

    python scripts/art/finish_ebike_parts.py --stage <dir>

Uses comfy_ebike.cut (key the grey ground, 8x centre sample, locked palette,
1-px #2a1a14 outline), fits each to the size of its authored init so layouts and
contract caps do not change, runs ebike_gates.clean_sprite, and writes
<stage>/sheet_<part>.png (authored first, then candidates, 4x).
"""
import argparse
import glob
import os
import re

import numpy as np
from PIL import Image, ImageDraw

import comfy_ebike as ce
import comfy_ebike_parts as cp
import ebike_gates as eg


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--stage', required=True)
    stage = ap.parse_args().stage
    for short, (slot, _prompt) in cp.PARTS.items():
        authored = Image.open(os.path.join(cp.INIT_DIR, slot + '.png')).convert('RGBA')
        done = []
        for raw in sorted(glob.glob(os.path.join(stage, short + '*_d[0-9][0-9]_*_raw.png'))):
            tag, seed = re.match(r'(.*_d\d+)_(\d+)_raw', os.path.basename(raw)).groups()
            # Sample on the init's own pixel grid, so the candidate is 1:1 with
            # the authored part instead of being resampled twice.
            z = 800 // max(authored.size)
            off = [(1024 - side * z) // 2 % z for side in authored.size]
            img = np.array(Image.open(raw).convert('RGB'))
            Image.fromarray(np.roll(img, (-off[1], -off[0]), axis=(0, 1))).save(
                os.path.join(stage, '%sg_%s_raw.png' % (tag, seed)))
            ce.SCALE = z
            ce.SPECS[tag + 'g'] = {'max_px': max(authored.size) + 4}
            path = ce.cut(tag + 'g', int(seed), stage)
            clean, _n = eg.clean_sprite(np.array(Image.open(path).convert('RGBA')))
            Image.fromarray(clean, 'RGBA').save(path)
            done.append((os.path.basename(path)[:-4], Image.open(path)))
        if not done:
            continue
        cells = [('authored', authored)] + done
        cw, ch, per = 260, 260, 5
        sheet = Image.new('RGBA', (cw * per, ch * ((len(cells) + per - 1) // per)), (74, 58, 44, 255))
        draw = ImageDraw.Draw(sheet)
        for i, (name, im) in enumerate(cells):
            x, y = (i % per) * cw, (i // per) * ch
            big = im.resize((im.width * 4, im.height * 4), Image.NEAREST)
            sheet.alpha_composite(big, (x + (cw - big.width) // 2, y + 16))
            draw.text((x + 4, y + 2), name, fill=(255, 255, 255, 255))
        sheet.save(os.path.join(stage, 'sheet_%s.png' % short))


if __name__ == '__main__':
    main()
