"""Deterministic pixel clean-up for ebike_frame / ebike_complete_side (no GPU).

1. removes light bracket stubs next to the hero's rear hub motor (inpaints them from neighbours);
2. repaints each wheel's spokes: 16 one-pixel purple spokes (Zuzu purple, as dense as the Act 1 sprite) from the
   hub centre to the rim, only over the dark wheel interior and only inside the rim;
3. replaces the blurry down-tube battery of the hero by the standalone ebike_battery_pack, nearest-neighbour scaled,
   rotated and outlined, so it has the same crispness.

Run after comfy_ebike_i2i.py --write and before register_ebike_art.py:  python scripts/art/cleanup_ebike_wheels.py
"""
import math
import os

import numpy as np
import scipy.ndimage as ndi
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'public', 'game', 'ebike')
OUTLINE = (42, 26, 20)
BASE = (44, 32, 50)
SPOKE = (140, 16, 170)
SPOKE_HI = (176, 72, 214)
SPOKE_LO = (108, 6, 130)
N_SPOKES = 16


def orange_mask(a):
    return (a[..., 3] > 0) & (a[..., 0] > 150) & (a[..., 1] > 70) & (a[..., 1] < 150) & (a[..., 2] < 90) & (a[..., 0] - a[..., 2] > 70)


def rims(a):
    o = orange_mask(a)
    lab, n = ndi.label(ndi.binary_dilation(o, np.ones((3, 3), bool), iterations=3))
    out = []
    for i in range(1, n + 1):
        ys, xs = np.where((lab == i) & o)
        out.append((len(xs), xs.mean(), ys.mean(), (lab == i) & o))
    two = sorted(out, key=lambda r: -r[0])[:2]
    return sorted([(x, y, m) for _, x, y, m in two], key=lambda r: r[0])


def inpaint(a, mask):
    """Replace masked pixels with the nearest unmasked opaque pixel colour."""
    ok = (a[..., 3] > 0) & ~mask
    idx = ndi.distance_transform_edt(~ok, return_distances=False, return_indices=True)
    a[mask] = a[idx[0][mask], idx[1][mask]]


def clean_wheel(a, hub, rim_mask, r0, hub_disc):
    h, w = a.shape[:2]
    cx, cy = hub
    rim = ndi.binary_dilation(rim_mask, np.ones((3, 3), bool))
    # rim radius along each angle: first rim pixel met marching out from r0
    R = []
    for k in range(720):
        t = k * math.pi / 360
        hit = None
        for r10 in range(int(r0 * 10), 600):
            r = r10 / 10.0
            x, y = int(round(cx + r * math.cos(t))), int(round(cy + r * math.sin(t)))
            if not (0 <= x < w and 0 <= y < h):
                break
            if rim[y, x]:
                hit = r
                break
        R.append(hit)
    known = [i for i, r in enumerate(R) if r]
    if not known:
        return 0
    xs_k = np.array(known)
    full = np.interp(np.arange(720), xs_k, np.array([R[i] for i in known]), period=720)
    full = ndi.median_filter(full, size=15, mode='wrap')
    R = [float(v) for v in full]
    yy, xx = np.mgrid[0:h, 0:w]
    ang = (np.arctan2(yy - cy, xx - cx) % (2 * math.pi)) / (2 * math.pi) * 720
    dist = np.hypot(xx - cx, yy - cy)
    Rmap = np.array([r if r else 0 for r in R])[np.clip(ang.astype(int), 0, 719)]
    interior = (a[..., 3] > 0) & (dist > r0) & (dist < Rmap - 1.0)
    lum = a[..., :3].mean(-1)
    sat = a[..., :3].max(-1) - a[..., :3].min(-1)
    purple = (a[..., 2] - a[..., 1] > 20) & (a[..., 0] - a[..., 1] > 15)
    dark = (lum < 105) & (sat < 70) | purple
    a[interior & dark, :3] = BASE
    painted = np.zeros((h, w), bool)
    for k in range(N_SPOKES):
        t = (k + 0.5) * 2 * math.pi / N_SPOKES
        Rk = R[int(t / (2 * math.pi) * 720) % 720]
        if not Rk:
            continue
        if math.cos(t) < 0 and math.sin(t) < 0:
            col = SPOKE_HI
        elif k % 3 == 0:
            col = SPOKE_LO
        else:
            col = SPOKE
        r = r0
        while r < Rk - 1.5:
            x, y = int(round(cx + r * math.cos(t))), int(round(cy + r * math.sin(t)))
            if interior[y, x] and dark[y, x]:
                a[y, x, :3] = col
                painted[y, x] = True
            r += 0.5
    if not hub_disc:
        for dy in range(-1, 2):
            for dx in range(-1, 2):
                x, y = int(round(cx)) + dx, int(round(cy)) + dy
                edge = abs(dx) == 1 and abs(dy) == 1
                a[y, x, :3] = OUTLINE if edge or max(abs(dx), abs(dy)) == 1 else (122, 116, 124)
        a[int(round(cy)), int(round(cx)), :3] = (170, 164, 172)
    return int(painted.sum())


def steel_disc(a, near, radius=14):
    """Centre and bounding mask of the grey hub disc closest to `near` (hero rear hub)."""
    lum = a[..., :3].mean(-1)
    sat = a[..., :3].max(-1) - a[..., :3].min(-1)
    g = (a[..., 3] > 0) & (sat < 30) & (lum > 115) & (lum < 225)
    lab, n = ndi.label(g)
    best = None
    for i in range(1, n + 1):
        ys, xs = np.where(lab == i)
        if len(xs) < 100:
            continue
        d = math.hypot(xs.mean() - near[0], ys.mean() - near[1])
        if best is None or d < best[0]:
            best = (d, xs.mean(), ys.mean(), xs, ys)
    return best


def remove_stubs(a, hub):
    """Light grey / white pixels around the hub outside the disc are the pasted bracket stubs."""
    cx, cy = hub
    h, w = a.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    dist = np.hypot(xx - cx, yy - cy)
    lum = a[..., :3].mean(-1)
    sat = a[..., :3].max(-1) - a[..., :3].min(-1)
    stub = (a[..., 3] > 0) & (sat < 45) & (lum > 120) & (dist > 12.5) & (dist < 24)
    stub = ndi.binary_dilation(stub, np.ones((3, 3), bool)) & (a[..., 3] > 0) & (sat < 60) & (dist > 12.5) & (dist < 24) & (lum > 95) & ~orange_mask(a)
    inpaint(a, stub)
    return int(stub.sum())


def draw_hub(a, hub):
    """A clean hub-motor drum centred where the spokes converge: outline, 3 charcoal tones, light cap (top-left light)."""
    cx, cy = hub
    h, w = a.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    d = np.hypot(xx - cx, yy - cy)
    zone = (a[..., 3] > 0) & (d < 12.6)
    a[zone, :3] = BASE
    lx, ly = cx - 3.0, cy - 3.0
    dl = np.hypot(xx - lx, yy - ly)
    disc = d < 11.5
    a[disc & (d >= 10.5), :3] = OUTLINE
    body = d < 10.5
    tones = [(54, 52, 60), (78, 76, 86), (104, 102, 112), (136, 134, 144)]
    a[body, :3] = tones[0]
    a[body & (dl < 11), :3] = tones[1]
    a[body & (dl < 7.5), :3] = tones[2]
    cap = d < 4.5
    a[cap, :3] = (60, 58, 68)
    a[cap & (np.hypot(xx - (cx - 1), yy - (cy - 1)) < 3.2), :3] = tones[3]
    a[(d < 5.5) & (d >= 4.5), :3] = OUTLINE
    a[(d < 11.5) & (d >= 10.5) & (a[..., 3] > 0), :3] = OUTLINE


def battery(a):
    """Swap the blurry down-tube battery (the blue blob) for the crisp standalone pack."""
    blue = (a[..., 3] > 0) & (a[..., 2] - a[..., 0] > 25) & (a[..., 2] > a[..., 1])
    lab, n = ndi.label(ndi.binary_dilation(blue, np.ones((3, 3), bool)))
    best = max(range(1, n + 1), key=lambda i: ((lab == i) & blue).sum())
    comp = (lab == best) & blue
    ys, xs = np.where(comp)
    if len(xs) < 80:
        return 0
    cx, cy = xs.mean(), ys.mean()
    cov = np.cov(np.vstack([xs - cx, ys - cy]))
    vals, vecs = np.linalg.eigh(cov)
    major = vecs[:, 1]
    ang = math.degrees(math.atan2(major[1], major[0]))
    length = 4.2 * math.sqrt(vals[1]) + 2
    width = 4.2 * math.sqrt(vals[0]) + 2
    pack = Image.open(os.path.join(OUT, 'ebike_battery_pack.png')).convert('RGBA')
    pack = pack.crop(pack.getbbox()).transpose(Image.FLIP_LEFT_RIGHT)  # slopes down-left like the down tube
    span = max(xs.max() - xs.min(), ys.max() - ys.min()) + 6
    tw = int(round(span * 0.78))
    th = max(8, int(round(tw * pack.height / pack.width)))
    pal_src = np.array(pack).reshape(-1, 4)
    pal = np.unique(pal_src[pal_src[:, 3] > 0][:, :3], axis=0).astype(int)
    pk = np.array(pack.resize((tw, th), Image.BOX)).astype(int)
    q = pk[..., :3].reshape(-1, 3)
    pk[..., :3] = pal[((q[:, None, :] - pal[None, :, :]) ** 2).sum(-1).argmin(1)].reshape(pk.shape[:2] + (3,))
    pk[..., 3] = np.where(pk[..., 3] > 127, 255, 0)
    # force a 1-px outline around the silhouette
    sil = pk[..., 3] > 0
    edge = sil & ~ndi.binary_erosion(sil, np.ones((3, 3), bool))
    pk[edge, :3] = OUTLINE
    rot = Image.fromarray(pk.astype(np.uint8))
    inpaint(a, ndi.binary_dilation(comp, np.ones((3, 3), bool)) & (a[..., 3] > 0))
    base = Image.fromarray(a.astype(np.uint8))
    base.alpha_composite(rot, (int(round(cx - rot.width / 2)), int(round(cy - rot.height / 2))))
    a[:] = np.array(base)
    return int(len(xs))


def run(name, hero):
    p = os.path.join(OUT, name + '.png')
    a = np.array(Image.open(p).convert('RGBA')).astype(int)
    rs = rims(a)
    assert len(rs) >= 2, name
    stats = {}
    rear, front = rs[0], rs[-1]
    rear_hub = (rear[0], rear[1])
    r0_rear = 3
    disc = False
    if hero:
        d = steel_disc(a, rear_hub)
        if d and d[0] < 14:
            rear_hub = (d[1], d[2])
            r0_rear = 12
            disc = True
            stats['stubs'] = remove_stubs(a, rear_hub)
            draw_hub(a, rear_hub)
        stats['battery'] = battery(a)
    stats['rear'] = clean_wheel(a, rear_hub, rear[2], r0_rear, disc)
    stats['front'] = clean_wheel(a, (front[0], front[1]), front[2], 3, False)
    Image.fromarray(a.astype(np.uint8)).save(p, optimize=True)
    return stats


if __name__ == '__main__':
    print('ebike_frame', run('ebike_frame', False))
    print('ebike_complete_side', run('ebike_complete_side', True))
