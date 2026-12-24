# -*- coding: utf-8 -*-
"""Finish the generated battery-workshop sprites (picked from contact sheets by eye) into public/game/battery/.

    python scripts/art/finish_battery_art.py --stage <dir> --cell 16 --lamp 24 [--station N]

  bat_cell_nmc   the picked bat_cell cut, as generated
  bat_cell_lfp   the same cut with the blue wrap hue-shifted to green (hand-authored recolour, gold ends kept)
  bat_lamp_*     the picked bulb: glass pixels re-lit per state (off / dim / half / bright / glare) and a dithered
                 halo for the bright states; one shared canvas so the lamp never jumps between frames
  bat_station    the picked bat_station cut (only if --station is given; else the authored one stays)

Also prints the QA numbers the Act 1 process asks for: purple pixels within 3 px of the edge, magenta key
residue next to transparency, and the share of silhouette-rim pixels that are dark outline.
"""
import argparse
import colorsys
import json
import os

import numpy as np
from PIL import Image

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OUT = os.path.join(REPO, 'public', 'game', 'battery')
OL = (0x2a, 0x1a, 0x14)
STATION_ERASE = {13: [(50, 50, 71, 66)]}


def hsv(px):
    return colorsys.rgb_to_hsv(px[0] / 255.0, px[1] / 255.0, px[2] / 255.0)


def rgb(h, s, v):
    r, g, b = colorsys.hsv_to_rgb(h % 1.0, max(0, min(1, s)), max(0, min(1, v)))
    return (int(round(r * 255)), int(round(g * 255)), int(round(b * 255)))


def lfp_from(img):
    out = img.copy()
    a = np.array(out)
    for y in range(a.shape[0]):
        for x in range(a.shape[1]):
            if a[y, x, 3] == 0:
                continue
            h, s, v = hsv(a[y, x])
            if 0.52 <= h <= 0.72 and s > 0.25:        # the blue wrap only
                a[y, x, :3] = rgb(0.33 + (h - 0.6) * 0.5, s * 0.92, v * 0.95)
    return Image.fromarray(a, 'RGBA')


def glass_mask(a):
    from scipy import ndimage as ndi
    h, w = a.shape[:2]
    m = np.zeros((h, w), bool)
    solid = a[..., 3] > 0
    rim = solid & ~ndi.binary_erosion(solid, structure=np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], bool), border_value=0)
    for y in range(int(h * 0.72)):
        for x in range(w):
            if a[y, x, 3] == 0 or rim[y, x]:
                continue
            hh, s, v = hsv(a[y, x])
            if 0.04 <= hh <= 0.17 and s > 0.4 and v > 0.45:
                m[y, x] = True
    return m


def lamp_state(img, level, pad):
    a = np.array(img).astype(int)
    m = glass_mask(a)
    off_glass = np.array([196, 210, 222])
    amount = {'off': 0.0, 'dim': 0.30, 'half': 0.62, 'bright': 1.0, 'glare': 1.0}[level]
    for y, x in zip(*np.where(m)):
        src = a[y, x, :3]
        _, _, v = hsv(src)
        shade = off_glass * (0.55 + 0.45 * v)
        lit = src.copy()
        if level == 'glare':
            lit = lit * 0.45 + np.array([255, 252, 220]) * 0.55
        a[y, x, :3] = np.clip(shade * (1 - amount) + lit * amount, 0, 255)
    out = Image.new('RGBA', (img.width + pad * 2, img.height + pad * 2), (0, 0, 0, 0))
    base = Image.fromarray(a.astype(np.uint8), 'RGBA')
    out.alpha_composite(base, (pad, pad))
    halo = {'off': None, 'dim': ((255, 232, 150), 0.16, 5), 'half': ((255, 226, 120), 0.28, 7),
            'bright': ((255, 238, 140), 0.42, 9), 'glare': ((255, 250, 200), 0.62, 10)}[level]
    if halo:
        col, alpha, rad = halo
        arr = np.array(out)
        solid = arr[..., 3] == 255
        ys, xs = np.where(glass_mask(np.pad(a, ((pad, pad), (pad, pad), (0, 0))).astype(np.uint8)) if False else solid)
        cy, cx = ys.mean(), xs.mean()
        from scipy import ndimage as ndi
        dist = ndi.distance_transform_edt(~solid)
        for y in range(arr.shape[0]):
            for x in range(arr.shape[1]):
                d = dist[y, x]
                if 0 < d <= rad and arr[y, x, 3] == 0:
                    t = 1 - d / rad
                    if ((x + y) % 2 == 0 and t > 0.2) or (x % 2 == 0 and y % 2 == 0 and t > 0.04):
                        arr[y, x] = (col[0], col[1], col[2], int(255 * alpha * (0.5 + t)))
        out = Image.fromarray(arr, 'RGBA')
    return out


def warm_rim(img):
    """Hand-set the 1-px silhouette ring to the Act 1 outline colour (the model's dark navy/violet rim reads purple)."""
    from scipy import ndimage as ndi
    a = np.array(img)
    solid = a[..., 3] == 255
    rim = solid & ~ndi.binary_erosion(solid, structure=np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], bool), border_value=0)
    a[rim, :3] = OL
    # then the Act 1 tool's own 'mixed' clean: only DARK purple right at the edge takes the warm outline hue
    import sys
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import purple_edge_audit as pea
    a = pea.clean(a, 'mixed')
    a = a[0] if isinstance(a, tuple) else a
    # whatever the gates still flag (Lab-hue purple on the outer ring / within 3 px of the edge) is recoloured warm, brightness kept
    import lab_purple as lp
    import detint_outline as d
    flagged = (lp.purple(a) & lp.ring(a)) | (d.purple(a) & d.near_edge(a[..., 3] > 20))
    for y, x in zip(*np.where(flagged)):
        v = max(int(c) for c in a[y, x, :3]) / 255.0
        r, g, b = colorsys.hsv_to_rgb(d.OUTLINE_HUE / 360.0, d.OUTLINE_SAT, v)
        a[y, x, :3] = (int(r * 255), int(g * 255), int(b * 255))
    return Image.fromarray(a, 'RGBA')


def qa(name, img):
    a = np.array(img)
    solid = a[..., 3] == 255
    from scipy import ndimage as ndi
    inner = ndi.binary_erosion(solid, structure=np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], bool), border_value=0)
    rim = solid & ~inner
    dist = ndi.distance_transform_edt(solid)
    purple = 0
    residue = 0
    for y, x in zip(*np.where(solid)):
        h, s, v = hsv(a[y, x])
        if 0.72 <= h <= 0.9 and s > 0.3 and v > 0.2:
            if dist[y, x] <= 3:
                purple += 1
        if 0.8 <= h <= 0.92 and s > 0.5 and rim[y, x]:
            residue += 1
    dark = sum(1 for y, x in zip(*np.where(rim)) if int(a[y, x, 0]) + int(a[y, x, 1]) + int(a[y, x, 2]) < 3 * 90)
    rows = int(rim.sum())
    print('QA %-16s purple<=3px:%3d  magenta-key-rim:%3d  dark-outline-rim: %d/%d (%.0f%%)' % (
        name, purple, residue, dark, rows, 100.0 * dark / max(1, rows)))
    return {'purple_within_3px_of_edge': purple, 'magenta_key_residue_on_rim': residue,
            'rim_pixels': rows, 'rim_dark_outline_pixels': dark}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--stage', required=True)
    ap.add_argument('--cell', type=int, required=True)
    ap.add_argument('--lamp', type=int, required=True)
    ap.add_argument('--station', type=int)
    args = ap.parse_args()
    os.makedirs(OUT, exist_ok=True)
    report = {}
    cell = Image.open(os.path.join(args.stage, 'bat_cell_%d.png' % args.cell)).convert('RGBA')
    cell = warm_rim(cell)
    cell.save(os.path.join(OUT, 'bat_cell_nmc.png'))
    lfp_from(cell).save(os.path.join(OUT, 'bat_cell_lfp.png'))
    report['bat_cell_nmc'] = qa('bat_cell_nmc', cell)
    report['bat_cell_lfp'] = qa('bat_cell_lfp', Image.open(os.path.join(OUT, 'bat_cell_lfp.png')))
    lamp = Image.open(os.path.join(args.stage, 'bat_lamp_%d.png' % args.lamp)).convert('RGBA')
    pad = 11
    for level in ('off', 'dim', 'half', 'bright', 'glare'):
        im = lamp_state(lamp, level, pad)
        im.save(os.path.join(OUT, 'bat_lamp_%s.png' % level))
        report['bat_lamp_' + level] = qa('bat_lamp_' + level, im)
    if args.station:
        st = Image.open(os.path.join(args.stage, 'bat_station_%d.png' % args.station)).convert('RGBA')
        # seed 13 drew a second small drawer unit beside the right leg (not part of the bench): erased by hand
        for (x0, y0, x1, y1) in STATION_ERASE.get(args.station, []):
            st.paste((0, 0, 0, 0), (x0, y0, x1, y1))
        st = st.crop(st.getbbox())
        # the model's bench top is a saturated orange, hotter than the e-bike bench beside it: pull it toward the garage's wood
        sa = np.array(st)
        for y, x in zip(*np.where(sa[..., 3] > 0)):
            h, sat, v = hsv(sa[y, x])
            if 0.05 <= h <= 0.13 and sat > 0.7 and v > 0.78:
                sa[y, x, :3] = rgb(h - 0.004, sat * 0.72, v * 0.84)
        st = warm_rim(Image.fromarray(sa, 'RGBA'))
        st.save(os.path.join(OUT, 'bat_station.png'))
        report['bat_station'] = qa('bat_station', st)
    with open(os.path.join(args.stage, 'finish_report.json'), 'w') as fh:
        json.dump({'cell_seed': args.cell, 'lamp_seed': args.lamp, 'station_seed': args.station, 'qa': report}, fh, indent=2)


if __name__ == '__main__':
    main()
