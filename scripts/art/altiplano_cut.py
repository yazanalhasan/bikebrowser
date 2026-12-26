# -*- coding: utf-8 -*-
"""Cut generated Altiplano art into game sprites with the Act 1 post-processing.

    python scripts/art/altiplano_cut.py tile  --raw <png> --out <png> --size 128 [--colors 40] [--sat 1.12]
    python scripts/art/altiplano_cut.py sheet --raw <png> --stage <dir> --spec <json>

The steps are the style guide's pipeline (docs/act1-art-style-guide.md): key
the flat magenta ground, keep each separate object, premultiplied box
downsample, hard alpha, palette lock, then a 1-px #2a1a14 outline on the
outer silhouette. Tiles are made seamless by offset-blending. A sheet spec is
{"objects": [{"key": ..., "box": [x0, y0, x1, y1] (optional crop in the raw
image), "max_px": int, "index": n (which component, left to right,
top to bottom)}]}.
"""
import argparse
import json
import os

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

OUTLINE = (0x2a, 0x1a, 0x14)
EIGHT = np.ones((3, 3), dtype=bool)
CROSS = np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], bool)


def lift(img, sat=1.1, gamma=0.92):
    """The same small value / saturation lift for every asset (the model draws a touch dull)."""
    hsv = np.array(img.convert('HSV')).astype(float)
    hsv[..., 1] = np.clip(hsv[..., 1] * sat, 0, 255)
    hsv[..., 2] = np.clip(255 * (hsv[..., 2] / 255.0) ** gamma, 0, 255)
    return Image.fromarray(hsv.astype(np.uint8), 'HSV').convert('RGB')


def quantize(img, colors):
    return img.quantize(colors=colors, method=Image.MEDIANCUT, dither=Image.NONE).convert('RGB')


def make_seamless(arr, blend=0.06):
    """Offset-blend: roll by half, cross-fade the original over the seam bands."""
    h, w, _ = arr.shape
    a = arr.astype(float)
    r = np.roll(np.roll(a, h // 2, axis=0), w // 2, axis=1)
    yy, xx = np.mgrid[0:h, 0:w]
    # weight 1 at the centre of the tile (where the original is continuous), 0 at the edges
    wy = np.clip(np.minimum(yy, h - 1 - yy) / (blend * h), 0, 1)
    wx = np.clip(np.minimum(xx, w - 1 - xx) / (blend * w), 0, 1)
    wgt = (wx * wy)[..., None]
    out = a * wgt + r * (1 - wgt)
    return np.clip(out, 0, 255).astype(np.uint8)


def cut_tile(raw_path, out_path, size, colors=40, sat=1.0, seamless=True, gamma=1.0):
    img = Image.open(raw_path).convert('RGB')
    small = img.resize((size, size), Image.BOX)
    arr = np.array(small)
    if seamless:
        arr = make_seamless(arr)
    small = lift(Image.fromarray(arr), sat, gamma)
    small = quantize(small, colors)
    small.save(out_path)
    print('tile', out_path, small.size)
    return out_path


def key_mask(raw, tol=70):
    """True where the pixel is NOT the flat magenta ground."""
    r, g, b = raw[..., 0].astype(int), raw[..., 1].astype(int), raw[..., 2].astype(int)
    magenta = (r > 170) & (b > 150) & (g < 120) & ((r - g) > 80) & ((b - g) > 70)
    # soften: anti-aliased pink fringe between object and ground
    pink = (r > 200) & (b > 160) & (g < 170) & ((r - g) > 60) & ((b - g) > 45)
    keyed = magenta | pink
    # Anti-aliased fringe: a pink / purple-leaning pixel within 3 px of the key. (Pink FLOWERS are far from the key,
    # or bounded by their own outline, so they stay.) This also clears the fringe inside enclosed gaps (a gate's rails).
    leaning = (r > g + 22) & (b > g + 22) & (r > 90)
    near = ndi.binary_dilation(keyed, structure=EIGHT, iterations=3)
    return ~(keyed | (leaning & near))


def components(mask, merge=6, min_area=400):
    """Connected shapes of the keyed mask, merged across small gaps, in reading order."""
    grown = ndi.binary_dilation(mask, structure=EIGHT, iterations=merge)
    labels, n = ndi.label(grown, structure=EIGHT)
    boxes = []
    for i, sl in enumerate(ndi.find_objects(labels), start=1):
        if sl is None:
            continue
        area = int(((labels[sl] == i) & mask[sl]).sum())
        if area < min_area:
            continue
        boxes.append((sl[0].start, sl[1].start, sl[0].stop, sl[1].stop, i, area))
    return labels, boxes


def finish_sprite(rgb_crop, alpha_crop, max_px, colors=32, sat=1.1):
    """Premultiplied box downsample, hard alpha, palette lock, 1-px outline."""
    h, w = alpha_crop.shape
    f = min(1.0, max_px / float(max(h, w)))
    size = (max(1, round(w * f)), max(1, round(h * f)))
    a = alpha_crop.astype(float)
    pm = (rgb_crop.astype(float) * a[..., None])
    pm_s = np.stack([np.array(Image.fromarray(pm[..., c].astype(np.float32), 'F').resize(size, Image.BOX)) for c in range(3)], axis=-1)
    al_s = np.array(Image.fromarray(a.astype(np.float32), 'F').resize(size, Image.BOX))
    solid = al_s >= 0.5
    rgb_s = np.clip(pm_s / np.maximum(al_s[..., None], 1e-3), 0, 255).astype(np.uint8)
    # drop speckle, keep the biggest shape plus anything of real size
    labels, cnt = ndi.label(solid, structure=EIGHT)
    if cnt > 1:
        sizes = ndi.sum(solid, labels, range(1, cnt + 1))
        keep = [i + 1 for i, s in enumerate(sizes) if s >= max(4, 0.01 * sizes.max())]
        solid = np.isin(labels, keep)
    img = lift(Image.fromarray(rgb_s, 'RGB'), sat)
    # quantize only the solid pixels' palette
    q = np.array(quantize(img, colors))
    inner = ndi.binary_erosion(solid, structure=CROSS, border_value=0)
    rim = solid & ~inner
    # Dark maroon / violet specks left by the key's shadow, within 2 px of ANY transparency (also the gaps between
    # a gate's rails, which the outer-silhouette gate does not look at): they become the outline colour.
    qi = q.astype(int)
    tint = (qi[..., 2] > qi[..., 1] + 6) & (qi[..., 0] > qi[..., 1] + 6) & (qi.sum(axis=2) < 3 * 150)
    nearclear = ndi.binary_dilation(~solid, structure=CROSS, iterations=2)
    q[solid & tint & nearclear] = OUTLINE
    # every rim pixel becomes the outline colour: that also removes any pink fringe left by the key
    q[rim] = OUTLINE
    out = np.dstack([q, np.where(solid, 255, 0).astype(np.uint8)])
    out[out[..., 3] == 0] = 0
    im = Image.fromarray(out, 'RGBA')
    return im.crop(im.getbbox())


def cut_sheet(raw_path, stage, spec):
    raw = np.array(Image.open(raw_path).convert('RGB'))
    mask = key_mask(raw)
    labels, boxes = components(mask)
    # reading order: rows of ~160 px, left to right
    boxes.sort(key=lambda b: (b[0] // 200, b[1]))
    print('components:', [(b[1], b[0], b[3] - b[1], b[2] - b[0]) for b in boxes])
    os.makedirs(stage, exist_ok=True)
    res = {}
    for obj in spec['objects']:
        if 'at' in obj:  # pick the component whose box contains this raw-image point [x, y]
            px, py = obj['at']
            hit = [b for b in boxes if b[1] <= px < b[3] and b[0] <= py < b[2]]
            if not hit:
                raise SystemExit('%s: no component at %s' % (obj['key'], obj['at']))
            y0, x0, y1, x1, lab, _ = hit[0]
        else:
            y0, x0, y1, x1, lab, _ = boxes[obj['index']]
        comp = (labels[y0:y1, x0:x1] == lab) & mask[y0:y1, x0:x1]
        # keep neighbours that merged into this component's grown area
        comp = ndi.binary_closing(comp, structure=EIGHT, iterations=2)
        comp = ndi.binary_fill_holes(comp) & mask[y0:y1, x0:x1] | comp
        rgb = raw[y0:y1, x0:x1]
        im = finish_sprite(rgb, comp.astype(np.uint8), obj['max_px'], obj.get('colors', 32), obj.get('sat', 1.1))
        path = os.path.join(stage, obj['key'] + '.png')
        im.save(path)
        res[obj['key']] = (im.size, path)
        print(obj['key'], im.size)
    return res


def cut_backdrop(raw_path, out_path, box, size=(1100, 250), colors=64, sat=0.86, flatten=0.12):
    """A horizontal strip of a wide render, box-downsampled to the scene backdrop size."""
    img = Image.open(raw_path).convert('RGB').crop(box).resize(size, Image.BOX)
    arr = np.array(img)
    # The scene mirrors the backdrop upward and sideways past the world edge, so the top rows must be plain
    # sky (a cloud touching row 0 would smear into vertical streaks): replace them with the row's median.
    for y in range(16):
        row = np.median(arr[y], axis=0)
        k = (16 - y) / 16.0
        arr[y] = (arr[y] * (1 - k) + row * k).astype(np.uint8)
    # a non-interactive layer: slightly less saturated and flatter than the props so it frames the scene
    mean = arr.reshape(-1, 3).mean(axis=0)
    arr = np.clip(arr * (1 - flatten) + mean * flatten, 0, 255).astype(np.uint8)
    img = quantize(lift(Image.fromarray(arr), sat, 1.0), colors)
    img.save(out_path)
    print('backdrop', out_path, img.size)


def soften_tile(path, amount=0.35, radius=2.2, colors=48):
    """Pull a busy ground tile toward its own blur so props read against it; wrap-safe so it stays seamless."""
    from scipy.ndimage import gaussian_filter
    a = np.array(Image.open(path).convert('RGB')).astype(float)
    blurred = np.stack([gaussian_filter(a[..., c], radius, mode='wrap') for c in range(3)], axis=-1)
    out = (1 - amount) * a + amount * blurred
    img = quantize(Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)), colors)
    img.save(path)
    print('softened', path)


def ground_mix(rocky_path, fine_path, out_path, rock_contrast=0.30, fine_gain=0.8, colors=48):
    """The Altiplano ground: the rocky render at 30% contrast around its local mean, plus the fine speckle of a
    second, quiet render. Both inputs are already seamless 256 px tiles, and the blur wraps, so the result tiles."""
    from scipy.ndimage import gaussian_filter
    b = np.array(Image.open(rocky_path).convert('RGB')).astype(float)
    c = np.array(Image.open(fine_path).convert('RGB')).astype(float)
    blur = lambda a: np.stack([gaussian_filter(a[..., i], 6, mode='wrap') for i in range(3)], -1)
    bl, cl = blur(b), blur(c)
    out = bl + rock_contrast * (b - bl) + fine_gain * (c - cl)
    img = quantize(Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)), colors)
    img.save(out_path)
    print('ground mix', out_path)


def salt_patch(tile_path, out_path, size=(400, 240), seed=7):
    """A salt-crust patch with a ragged, pixel-clean edge, cut from the seamless salt tile."""
    from scipy.ndimage import gaussian_filter
    rng = np.random.default_rng(seed)
    w, h = size
    tile = np.array(Image.open(tile_path).convert('RGB'))
    th, tw, _ = tile.shape
    rgb = np.tile(tile, (h // th + 1, w // tw + 1, 1))[:h, :w]
    yy, xx = np.mgrid[0:h, 0:w]
    d = np.sqrt(((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2)
    noise = gaussian_filter(rng.normal(0, 1, (h, w)), 9) * 9 + gaussian_filter(rng.normal(0, 1, (h, w)), 3) * 2.2
    inside = (d + noise * 0.05) < 0.93
    # lumpy pixel-clean edge: snap the mask to a 4-px grid
    cell = 4
    small = inside[::cell, ::cell]
    inside = np.kron(small, np.ones((cell, cell), bool))[:h, :w]
    from scipy import ndimage as ndi
    dist = ndi.distance_transform_edt(inside)
    rim = inside & (dist <= 5)
    tan = np.array([166, 138, 104])
    rgb = rgb.astype(float)
    # no pure white: pull the crust toward a warm bone colour so it sits in the Act 1 palette
    rgb = (rgb * 0.60 + np.array([200.0, 184.0, 156.0]) * 0.40) * 0.90
    blend = np.clip((5.0 - dist) / 5.0, 0, 1)[..., None] * 0.55
    rgb = np.where(rim[..., None], rgb * (1 - blend) + tan * blend, rgb)
    a = np.where(inside, 255, 0).astype(np.uint8)
    out = np.dstack([np.clip(rgb, 0, 255).astype(np.uint8), a])
    Image.fromarray(out, 'RGBA').save(out_path)
    print('salt patch', out_path, out.shape)


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest='cmd', required=True)
    t = sub.add_parser('tile')
    t.add_argument('--raw', required=True)
    t.add_argument('--out', required=True)
    t.add_argument('--size', type=int, default=128)
    t.add_argument('--colors', type=int, default=40)
    t.add_argument('--sat', type=float, default=1.0)
    t.add_argument('--gamma', type=float, default=1.0)
    t.add_argument('--no-seamless', action='store_true')
    b = sub.add_parser('backdrop')
    b.add_argument('--raw', required=True)
    b.add_argument('--out', required=True)
    b.add_argument('--box', type=int, nargs=4, required=True)
    gm = sub.add_parser('ground-mix')
    gm.add_argument('--rocky', required=True)
    gm.add_argument('--fine', required=True)
    gm.add_argument('--out', required=True)
    sp = sub.add_parser('salt-patch')
    sp.add_argument('--tile', required=True)
    sp.add_argument('--out', required=True)
    sf = sub.add_parser('soften')
    sf.add_argument('--tile', required=True)
    sf.add_argument('--amount', type=float, default=0.35)
    s = sub.add_parser('sheet')
    s.add_argument('--raw', required=True)
    s.add_argument('--stage', required=True)
    s.add_argument('--spec', required=True)
    a = ap.parse_args()
    if a.cmd == 'ground-mix':
        ground_mix(a.rocky, a.fine, a.out)
    elif a.cmd == 'salt-patch':
        salt_patch(a.tile, a.out)
    elif a.cmd == 'soften':
        soften_tile(a.tile, a.amount)
    elif a.cmd == 'backdrop':
        cut_backdrop(a.raw, a.out, tuple(a.box))
    elif a.cmd == 'tile':
        cut_tile(a.raw, a.out, a.size, a.colors, a.sat, not a.no_seamless, a.gamma)
    elif a.cmd == 'sheet':
        cut_sheet(a.raw, a.stage, json.load(open(a.spec, encoding='utf-8')))


if __name__ == '__main__':
    main()
