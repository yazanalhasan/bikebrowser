# -*- coding: utf-8 -*-
"""Deterministic spoke fill for the generated e-bikes (no GPU).

    python scripts/art/ebike_spokes.py [ebike_frame ebike_complete_side]

SDXL draws a few purple spokes, but far fewer than Act 1's Zuzu bike (Act 1: 1499 Lab-purple pixels on a 128 px
sprite; the 192 px generation had 435). This adds one-pixel spokes in Zuzu purple from each wheel's hub to its rim:
N_SPOKES rays per wheel, painted ONLY over dark wheel-interior pixels (not the orange rim, tyre, hub, frame or fork),
inside the rim (the rim radius along each ray is where the ray first meets the orange rim), upper-left rays lit,
lower-right rays shaded. The generated tread/interior texture is kept; nothing is flattened or pasted.
The hub centre of a wheel is the centre of its small orange hub ring when it has one (the hero's rear hub motor),
otherwise the centroid of the orange rim.
"""
import math
import os
import sys

import numpy as np
import scipy.ndimage as ndi
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'public', 'game', 'ebike')
N_SPOKES = 18
SPOKE = (122, 8, 146)
SPOKE_HI = (156, 36, 192)
SPOKE_LO = (98, 4, 118)


def orange_mask(a):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = (a[..., 3] > 0) & (r > 105) & (g > 45) & (g < 160) & (b < 90) & (r - b > 45) & (r > g * 1.3)
    m[: int(a.shape[0] * 0.38)] = False      # saddle and grips are orange-brown too
    return m


def ellipse_centre(xs, ys, fallback):
    """Least-squares conic fit to the rim pixels; its centre is the hub, even when the frame hides part of the rim."""
    x, y = xs.astype(float), ys.astype(float)
    D = np.column_stack([x * x, x * y, y * y, x, y])
    try:
        sol = np.linalg.lstsq(D, np.ones(len(x)), rcond=None)[0]
    except np.linalg.LinAlgError:
        return fallback
    A, B, C, Dd, E = sol
    if 4 * A * C - B * B <= 0:
        return fallback
    M = np.array([[2 * A, B], [B, 2 * C]])
    c = np.linalg.solve(M, [-Dd, -E])
    if math.hypot(c[0] - fallback[0], c[1] - fallback[1]) > 0.35 * max(np.ptp(xs), np.ptp(ys)):
        return fallback
    return float(c[0]), float(c[1])


def wheels(a):
    o = orange_mask(a)
    lab, n = ndi.label(ndi.binary_dilation(o, np.ones((3, 3), bool), iterations=3))
    comps = []
    for i in range(1, n + 1):
        ys, xs = np.where((lab == i) & o)
        if len(xs) > 20:
            comps.append((len(xs), xs.mean(), ys.mean(), (lab == i) & o, np.ptp(xs) * np.ptp(ys)))
    rims = sorted(sorted(comps, key=lambda c: -c[4])[:2], key=lambda c: c[1])
    out = []
    for size, cx, cy, mask, _ in rims:
        hub = None
        for s2, hx, hy, m2, ext in comps:
            if m2 is not mask and s2 < size * 0.5 and math.hypot(hx - cx, hy - cy) < 16 and ext < 400:
                hub = (hx, hy, math.sqrt(ext) / 2.0 + 2)
        ys, xs = np.where(mask)
        if not hub:
            cx, cy = ellipse_centre(xs, ys, (cx, cy))
        out.append((cx, cy, mask, hub, 0.6 * min(np.ptp(xs), np.ptp(ys)) / 2.0))
    return out


def spokes_for(a, cx, cy, rim_mask, hub, rmin):
    h, w = a.shape[:2]
    if hub:
        cx, cy, r0 = hub[0], hub[1], hub[2] + 1.5
    else:
        r0 = 4.5
    rim = ndi.binary_dilation(rim_mask, np.ones((3, 3), bool))
    lum = a[..., :3].mean(-1)
    sat = a[..., :3].max(-1) - a[..., :3].min(-1)
    # the wheel interior is partly see-through (keyed ground between the generated spokes): a spoke may fill those gaps
    dark = ((a[..., 3] > 0) & (lum < 118) & (sat < 90)) | (a[..., 3] == 0)
    painted = 0
    for k in range(N_SPOKES):
        t = (k + 0.37) * 2 * math.pi / N_SPOKES
        reach = None
        r = max(r0 + 2, rmin)
        while r < 60:
            x, y = int(round(cx + r * math.cos(t))), int(round(cy + r * math.sin(t)))
            if not (0 <= x < w and 0 <= y < h):
                break
            if rim[y, x]:
                reach = r
                break
            r += 0.5
        if not reach:
            continue
        col = SPOKE_HI if (math.cos(t) < 0 and math.sin(t) < 0) else SPOKE_LO if (math.cos(t) > 0 and math.sin(t) > 0) else SPOKE
        r = r0
        while r < reach - 1.5:
            x, y = int(round(cx + r * math.cos(t))), int(round(cy + r * math.sin(t)))
            if dark[y, x]:
                a[y, x, :3] = col
                a[y, x, 3] = 255
                painted += 1
            r += 0.5
    return painted


def run(name):
    p = os.path.join(OUT, name + '.png')
    a = np.array(Image.open(p).convert('RGBA')).astype(int)
    stats = [spokes_for(a, cx, cy, mask, hub, rmin) for cx, cy, mask, hub, rmin in wheels(a)]
    Image.fromarray(a.astype(np.uint8)).save(p, optimize=True)
    return stats


if __name__ == '__main__':
    for n in sys.argv[1:] or ['ebike_frame', 'ebike_complete_side']:
        print(n, run(n))
