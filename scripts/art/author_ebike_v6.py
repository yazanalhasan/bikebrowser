# -*- coding: utf-8 -*-
"""Round 6: every e-bike part is authored ONCE (Pillow/numpy, no SDXL) and the same pixels are used twice:
    * 1x, composited onto the Act 1 Zuzu bike sprite -> ebike_complete_side
    * 2x with a 1 px outline as the standalone prop  -> ebike_battery_pack / controller / display / motor_hub
ebike_frame is the bare base bike. complete_side = frame + added parts ONLY, so wheels, tubes, saddle, fork, crank,
bars, baseline and bounding box are identical by construction (a test asserts this pixel-for-pixel).

    python scripts/art/author_ebike_v6.py --out DIR            # writes the 8 sprites + parts into DIR
Base bike = the Act 1 `zuzu_bike.png` (128x112): same wheel diameter, same ground baseline as Act 1, the rim-only
purple halo is removed by scripts/art/ebike_gates.py --clean afterwards (the gates run on the finished files).
"""
import argparse
import math
import os
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, HERE)
BASE = os.path.join(ROOT, 'public', 'assets', 'game', 'act1', 'props', 'zuzu_bike.png')
OUTLINE = (42, 26, 20)


def px(im, x, y, c):
    if 0 <= x < im.width and 0 <= y < im.height:
        im.putpixel((x, y), tuple(c) + (255,))


def finish(mask, colour):
    """mask HxW bool, colour HxWx3 -> RGBA with a 1-px warm-brown outline (canvas grown by 1 on every side)."""
    h, w = mask.shape
    m = np.zeros((h + 2, w + 2), bool); m[1:-1, 1:-1] = mask
    c = np.zeros((h + 2, w + 2, 3), np.uint8); c[1:-1, 1:-1] = colour
    nb = np.zeros_like(m)
    nb[1:] |= m[:-1]; nb[:-1] |= m[1:]; nb[:, 1:] |= m[:, :-1]; nb[:, :-1] |= m[:, 1:]
    ring = nb & ~m
    out = np.zeros((h + 2, w + 2, 4), np.uint8)
    out[m, :3] = c[m]; out[m, 3] = 255
    out[ring, :3] = OUTLINE; out[ring, 3] = 255
    return Image.fromarray(out, 'RGBA')


def lit(base, f):
    return tuple(int(max(0, min(255, v * f))) for v in base)


# ------------------------------------------------------------------ battery
def battery():
    """Rigid elongated enclosure, axis parallel to the down tube (slope -14/24), straight sides, dark mounting rail
    under the long edge, two brackets/straps, a connector end cap and a status LED. No fish/bag silhouette."""
    L, T = 26.0, 8.0
    ang = math.atan2(14, 24)
    dx, dy = math.cos(ang), -math.sin(ang)          # along the pack (up and to the right)
    nx, ny = math.sin(ang), math.cos(ang)           # across the pack, pointing down-right ("under")
    W = int(L * math.cos(ang) + T * math.sin(ang)) + 3
    H = int(L * math.sin(ang) + T * math.cos(ang)) + 3
    # origin: the lower-left end of the upper long edge
    ox, oy = 0.5, H - 1.5 - T * math.cos(ang) + 0.0
    mask = np.zeros((H, W), bool); col = np.zeros((H, W, 3), np.uint8)
    BLUE = (66, 118, 176); HI = (112, 168, 222); LO = (42, 78, 128); DEEP = (28, 50, 84)
    RAIL = (34, 38, 48); STRAP = (46, 44, 54); STRAP_HI = (96, 94, 108)
    for y in range(H):
        for x in range(W):
            rx, ry = x + 0.5 - ox, y + 0.5 - oy
            u = rx * dx + ry * dy
            v = rx * nx + ry * ny
            strap = (5.5 <= u < 8.5 or 20.5 <= u < 23.5)
            inside = 0 <= u < L and 0 <= v < T
            sinside = strap and -0.5 <= u and u < L and -0.2 <= v < T + 1.6 and (5.0 <= u < 9.0 or 20.0 <= u < 24.0)
            if not (inside or sinside):
                continue
            mask[y, x] = True
            if strap and (v < 0 or v >= T - 0.1 or True) and (inside or sinside):
                if (5.5 <= u < 8.5 or 20.5 <= u < 23.5):
                    c = STRAP_HI if v < 1.4 and 0 <= v else STRAP
                    if inside or sinside:
                        col[y, x] = c
                        continue
            if v >= T - 2.0:                      # dark rail along the lower long edge
                col[y, x] = RAIL if v >= T - 1.3 else lit(RAIL, 1.5)
            elif v < 1.3:
                col[y, x] = HI
            elif v < 3.2:
                col[y, x] = lit(BLUE, 1.12)
            elif v < T - 4.2:
                col[y, x] = BLUE
            else:
                col[y, x] = LO
            if u < 2.2:                           # connector end cap (lower end)
                col[y, x] = DEEP if 1.5 < v < T - 2.5 else lit(DEEP, 1.4)
            elif u >= L - 2.0:
                col[y, x] = lit(LO, 0.85)
    # status LED + two cell-window ticks on the pack face
    for (uu, vv, c) in ((L - 5.0, 3.3, (112, 226, 124)), (11.5, 4.2, HI), (14.0, 3.6, HI), (16.5, 3.0, HI)):
        x = int(round(ox + uu * dx + vv * nx - 0.5)); y = int(round(oy + uu * dy + vv * ny - 0.5))
        if 0 <= x < W and 0 <= y < H and mask[y, x]:
            col[y, x] = c
    return finish(mask, col)


# ------------------------------------------------------------------ controller
def controller():
    """Compact pale box, leaned to the seat-tube angle, two mounting tabs with bolts and a cable out of the bottom."""
    w, h = 10, 13
    W, H = w + 8, h + 9
    mask = np.zeros((H, W), bool); col = np.zeros((H, W, 3), np.uint8)
    BODY = (150, 168, 186); HI = (206, 220, 232); LO = (92, 108, 128); DK = (60, 72, 90)
    for r in range(h):
        sx = 3 + int(round(r * 0.18))         # lean ~10 deg, matching the seat tube
        for k in range(w):
            x, y = sx + k, r
            mask[y, x] = True
            c = BODY
            if r == 0 or k == 0: c = HI
            elif r == h - 1 or k == w - 1: c = LO
            elif r in (h - 4, h - 6) and 1 < k < w - 2: c = lit(BODY, 0.82)   # vent grooves
            col[y, x] = c
        # LED
    # tabs (left and right flanges) + bolts
    for r0 in (1, h - 4):
        sx = 3 + int(round(r0 * 0.18))
        for rr in range(r0, r0 + 3):
            for x in (sx - 2, sx - 1, sx + w, sx + w + 1):
                if 0 <= x < W:
                    mask[rr, x] = True; col[rr, x] = DK
        col[r0 + 1, sx - 2] = HI; col[r0 + 1, sx + w + 1] = HI
    col[1, 3 + 8 + 0] = (112, 226, 124)
    # cable tail from the bottom, bending right
    sx = 3 + int(round((h - 1) * 0.18))
    tail = [(sx + 4, h), (sx + 4, h + 1), (sx + 4, h + 2), (sx + 5, h + 3), (sx + 6, h + 4), (sx + 7, h + 5),
            (sx + 8, h + 5), (sx + 9, h + 6), (sx + 10, h + 7)]
    for (x, y) in tail:
        if 0 <= x < W and 0 <= y < H:
            mask[y, x] = True; col[y, x] = (38, 40, 50)
    im = finish(mask, col)
    return im


# ------------------------------------------------------------------ display
def display():
    """Handlebar display: narrow dark housing, small LIT screen with a 5-bar gauge, clamp ring on the bar, one cable."""
    W, H = 15, 17
    mask = np.zeros((H, W), bool); col = np.zeros((H, W, 3), np.uint8)
    HOUSE = (52, 56, 70); HI = (110, 116, 132); LO = (30, 32, 42)
    for y in range(0, 8):
        for x in range(2, 13):
            mask[y, x] = True
            col[y, x] = HI if (y == 0 or x == 2) else (LO if (y == 7 or x == 12) else HOUSE)
    # lit screen
    for y in range(2, 6):
        for x in range(4, 11):
            col[y, x] = (146, 238, 200) if y == 2 else (96, 206, 170)
    for i, x in enumerate(range(4, 11, 1)):
        if i % 2 == 0 and i < 7:
            col[5, x] = (252, 226, 96) if i < 4 else (222, 70, 60)
    # stem + clamp ring around the bar
    for y in range(8, 11):
        for x in (6, 7, 8):
            mask[y, x] = True; col[y, x] = (126, 128, 142) if x == 6 else (84, 86, 100)
    for y in range(11, 14):
        for x in range(3, 12):
            mask[y, x] = True
            col[y, x] = (176, 180, 194) if y == 11 else ((70, 72, 86) if y == 13 else (118, 122, 136))
    col[12, 4] = (212, 214, 224); col[12, 10] = (212, 214, 224)
    # cable
    for (x, y) in ((7, 14), (7, 15), (8, 16)):
        mask[y, x] = True; col[y, x] = (38, 40, 50)
    return finish(mask, col)


# ------------------------------------------------------------------ hub motor
def hub_motor():
    """Charcoal/steel hub-motor drum, THIN orange ring, visible axle, short cable exit. Elliptical to sit in the
    perspective of the rear wheel; the spokes finish behind its steel flange."""
    rx, ry = 7.2, 9.2
    W, H = 20, 26
    mask = np.zeros((H, W), bool); col = np.zeros((H, W, 3), np.uint8)
    cx, cy = 8.5, 11.5
    for y in range(H):
        for x in range(W):
            nx_, ny_ = (x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry
            r = math.hypot(nx_, ny_)
            if r > 1.0:
                continue
            mask[y, x] = True
            lightv = -(nx_ * 0.6 + ny_ * 0.8)               # top-left light
            if r > 0.84:                                      # steel flange
                c = lit((150, 158, 170), 1.0 + 0.3 * lightv)
            elif r > 0.74:                                    # thin orange ring
                c = lit((232, 134, 44), 1.0 + 0.25 * lightv)
            elif r > 0.30:                                    # charcoal drum
                c = lit((62, 66, 78), 1.0 + 0.45 * lightv)
                if abs(r - 0.52) < 0.045: c = lit((34, 36, 46), 1.0)   # drum split line
            elif r > 0.17:
                c = (40, 42, 52)
            else:
                c = (188, 194, 204)                           # axle cap
            col[y, x] = tuple(int(v) for v in c)
    # axle stub poking out to the right (the drop-out side) and a short cable exit lower right
    for x in (16, 17, 18):
        mask[11, x] = True; mask[12, x] = True
        col[11, x] = (200, 206, 216); col[12, x] = (112, 118, 132)
    for (x, y) in ((14, 19), (15, 20), (16, 21), (16, 22), (17, 23)):
        mask[y, x] = True; col[y, x] = (38, 40, 50)
        mask[y, x + 1 if x < 17 else x - 1] = mask[y, x + 1 if x < 17 else x - 1] or False
    return finish(mask, col)


# ------------------------------------------------------------------ wiring loom
def loom():
    """Dark insulated harness: trunk + three branches ending in connectors (NOT a coil). 34x22 at 1x."""
    W, H = 36, 24
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    cab = (40, 42, 54); cabhi = (84, 88, 106)
    def line(pts, c=cab, hi=cabhi):
        for (a, b) in zip(pts, pts[1:]):
            n = int(max(abs(b[0] - a[0]), abs(b[1] - a[1]))) + 1
            for i in range(n + 1):
                x = int(round(a[0] + (b[0] - a[0]) * i / n)); y = int(round(a[1] + (b[1] - a[1]) * i / n))
                for (ox, oy) in ((0, 0), (0, 1)):
                    px(im, x + ox, y + oy, c)
                px(im, x, y - 1 if False else y, hi)
    trunk = [(4, 12), (8, 12), (12, 11), (15, 11)]
    line(trunk)
    line([(15, 11), (19, 7), (23, 5)])
    line([(15, 11), (21, 11), (23, 11)])
    line([(15, 11), (19, 15), (23, 18)])
    def conn(x0, y0, w, h, body, pins):
        for y in range(y0, y0 + h):
            for x in range(x0, x0 + w):
                px(im, x, y, lit(body, 1.25 if (y == y0 or x == x0) else (0.7 if (y == y0 + h - 1 or x == x0 + w - 1) else 1.0)))
        for i in range(pins):
            px(im, x0 + w, y0 + 1 + i * 2 if h > 4 else y0 + 1 + i, (238, 190, 70))
    conn(23, 3, 5, 5, (176, 180, 194), 2)       # grey connector
    conn(23, 9, 5, 5, (214, 70, 60), 2)          # red power connector
    conn(23, 16, 5, 5, (92, 130, 196), 2)        # blue signal connector
    conn(1, 10, 4, 5, (176, 180, 194), 2)        # source end connector
    # tape wrap at the junction
    for y in range(10, 13):
        px(im, 13, y, (222, 190, 84)); px(im, 14, y, (176, 144, 56))
    out = finish(np.asarray(im)[..., 3] > 0, np.asarray(im)[..., :3])
    return out.crop(out.getbbox())


# ------------------------------------------------------------------ assembly
def paste(dst, part, x, y):
    dst.alpha_composite(part, (x, y))


def cable(im, pts, c=(38, 40, 50), hi=(84, 88, 106)):
    """1.5px dark cable polyline with a top-left highlight pixel and a warm outline underneath."""
    for (a, b) in zip(pts, pts[1:]):
        n = int(max(abs(b[0] - a[0]), abs(b[1] - a[1]))) + 1
        for i in range(n + 1):
            x = int(round(a[0] + (b[0] - a[0]) * i / n)); y = int(round(a[1] + (b[1] - a[1]) * i / n))
            px(im, x, y, c)
            if i % 3 == 0:
                px(im, x, y - 1, hi) if im.getpixel((x, y - 1))[3] == 0 or True else None


def drop_isolated_purple(im):
    """Round-6 review point 'remove isolated dark/purple noise pixels': a purple pixel with no purple 8-neighbour is
    noise (spokes are connected rays). Outside the silhouette it is erased, inside it takes its neighbours' colour."""
    a = np.asarray(im).copy()
    r, g, b, al = (a[..., i].astype(int) for i in range(4))
    pur = (al > 0) & (b > g + 25) & (r > g + 25)
    h, w = pur.shape
    n = 0
    for y in range(h):
        for x in range(w):
            if not pur[y, x]:
                continue
            ys, xs = slice(max(0, y - 1), y + 2), slice(max(0, x - 1), x + 2)
            if pur[ys, xs].sum() - 1 > 0:
                continue
            n += 1
            if (al[ys, xs] == 0).any():
                a[y, x, 3] = 0
            else:
                nb = a[ys, xs][~pur[ys, xs] & (al[ys, xs] > 0)][:, :3]
                if len(nb):
                    a[y, x, :3] = np.median(nb, axis=0).astype(np.uint8)
    print('isolated purple pixels removed:', n)
    return Image.fromarray(a, 'RGBA')


def scale2x(im):
    """EPX / Scale2x: doubles the sprite using only its own colours, with diagonals smoothed."""
    a = np.pad(np.asarray(im), ((1, 1), (1, 1), (0, 0)))
    p = a[1:-1, 1:-1]
    up_, down, left, right = a[:-2, 1:-1], a[2:, 1:-1], a[1:-1, :-2], a[1:-1, 2:]

    def eq(x, y):
        return (x == y).all(axis=2)

    out = np.repeat(np.repeat(p, 2, axis=0), 2, axis=1).copy()
    for (row, col, v, h, ov, oh) in ((0, 0, up_, left, down, right), (0, 1, up_, right, down, left),
                                     (1, 0, down, left, up_, right), (1, 1, down, right, up_, left)):
        take = eq(v, h) & ~eq(v, oh) & ~eq(h, ov)
        out[row::2, col::2][take] = v[take]
    return Image.fromarray(out, 'RGBA')


def thin_outline(im):
    """Doubling makes the outline 2 px; Act 1 uses 1. Outline pixels with no transparent neighbour take the
    colour of an adjacent body pixel. The silhouette does not change."""
    a = np.asarray(im).copy()
    solid = a[..., 3] > 0
    line = solid & (a[..., :3] == OUTLINE).all(axis=2)
    pad = np.pad(solid, 1)
    edge = solid & ~(pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:])
    body = solid & ~line
    h, w = solid.shape
    src = a.copy()
    for y, x in zip(*np.where(line & ~edge)):
        for dy, dx in ((1, 0), (0, 1), (-1, 0), (0, -1), (1, 1), (-1, -1), (1, -1), (-1, 1)):
            yy, xx = y + dy, x + dx
            if 0 <= yy < h and 0 <= xx < w and body[yy, xx]:
                a[y, x] = src[yy, xx]
                break
    return Image.fromarray(a, 'RGBA')


def build(out):
    os.makedirs(out, exist_ok=True)
    base = drop_isolated_purple(Image.open(BASE).convert('RGBA'))
    parts = {'battery': battery(), 'controller': controller(), 'display': display(),
             'hub': hub_motor(), 'loom': loom()}
    for k, v in parts.items():
        v.save(os.path.join(out, 'part_%s.png' % k))
    # ---- hero: frame + added parts only
    hero = base.copy()
    cable(hero, [(26, 78), (32, 82), (42, 82), (44, 74), (41, 66)])         # hub -> controller (along the chainstay)
    cable(hero, [(60, 62), (54, 64), (49, 63)])                            # battery -> controller
    cable(hero, [(92, 23), (90, 30), (88, 38), (84, 44)])                  # display -> battery (down the head tube)
    paste(hero, parts['hub'], 11, 62)
    paste(hero, parts['battery'], 54, 40)
    paste(hero, parts['controller'], 33, 49)
    paste(hero, parts['display'], 85, 6)
    hero.save(os.path.join(out, 'ebike_complete_side.png'))
    base.save(os.path.join(out, 'ebike_frame.png'))
    # ---- standalone props: the same pixels doubled, outline kept 1 px wide (battery: diagonals also smoothed)
    def up(im, smooth=False):
        im = im.crop(im.getbbox())
        big = scale2x(im) if smooth else im.resize((im.width * 2, im.height * 2), Image.NEAREST)
        return thin_outline(big)
    up(parts['battery'], smooth=True).save(os.path.join(out, 'ebike_battery_pack.png'))
    up(parts['controller']).save(os.path.join(out, 'ebike_controller.png'))
    up(parts['display']).save(os.path.join(out, 'ebike_display.png'))
    up(parts['hub']).save(os.path.join(out, 'ebike_motor_hub.png'))
    up(parts['loom']).save(os.path.join(out, 'ebike_wiring_loom.png'))
    for k in ('battery', 'controller', 'display', 'hub', 'loom'):
        print(k, parts[k].size)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', required=True)
    build(ap.parse_args().out)
