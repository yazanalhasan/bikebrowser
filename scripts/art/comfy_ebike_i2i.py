# -*- coding: utf-8 -*-
"""Act 2 e-bike hero art by img2img from the real Act 1 sprites (low denoise).

    python scripts/art/comfy_ebike_i2i.py --stage <dir> --key ebike_workbench_overlay --seed 1 2 --denoise 0.5
    python scripts/art/comfy_ebike_i2i.py --stage <dir> --key ebike_workbench_overlay --pick 1 --denoise 0.5 --write

The structure/style reference is an actual Act 1 sprite (workbench.png, zuzu_bike.png,
wire_spool.png), nearest-neighbour enlarged onto a flat grey ground, with the e-bike
parts pasted on as a rough collage (the generated battery, the authored controller,
display, hub motor). Same chain as comfy_ebike.py (sd_xl_base_1.0 + bbact1style_v2 +
pixel-art-xl + sdxl_vae) but the empty latent is replaced by the VAE-encoded collage and
the sampler runs at denoise < 1. The result is keyed, sampled 8x, snapped to the exact
Act 1 palette (64 colours taken from the Act 1 props) with the 1-px #2a1a14 outline.
ComfyUI must be running pinned to GPU1 (CUDA_VISIBLE_DEVICES=1).
"""
import argparse
import math
import hashlib
import io
import json
import os
import time
import urllib.request
import uuid

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

import comfy_backdrop as cb
import comfy_ebike as ce

REPO = ce.REPO
A1 = os.path.join(REPO, 'public', 'assets', 'game', 'act1')
OUT_DIR = ce.OUT_DIR
GROUND = (136, 136, 140)
STYLE = ce.STYLE
SCALE = 8
INITS = os.environ.get('EBIKE_INITS', '')
PALETTE_FILES = ['props/workbench.png', 'props/zuzu_bike.png', 'props/toolbox.png', 'props/parts_bin.png',
                 'props/pool_filter_unit.png', 'props/multi_tool.png', 'items/wire_spool.png',
                 'showcase/bike_on_stand.png', 'props/utm_frame.png', 'props/pegboard.png',
                 '../ui/icons/item_display_unit.png', '../ui/icons/item_battery_pack_kit.png',
                 '../ui/icons/item_motor_controller_kit.png', '../ui/icons/item_bms_module.png']

TAIL = (', pixel art game sprite, 16-bit SNES era, rich shading with many tones, '
        'soft light from the top left, dark warm brown outline, detailed texture')
NEG = ('text, letters, numbers, logo, brand name, watermark, person, hand, rider, photo, '
       'realistic, blurry, background scenery, floor, cropped, ')

# key: init sprite, scale of the enlargement, canvas, max_px, prompt, collage function name
SPECS = {
    'ebike_workbench_overlay': dict(
        init='props/workbench.png', zoom=11, canvas=(1536, 1280), max_px=192, collage='bench',
        prompt=('a sturdy wooden e-bike assembly workbench seen from the front, wood grain, '
                'on top a blue-grey lithium battery pack, a small silver motor controller box, a '
                'yellow multimeter with two probe leads, a coil of red and black cable, a charger '
                'with a green light, spanners and pliers and a parts tray of screws, drawers below')),
    'ebike_frame': dict(
        init='props/zuzu_bike.png', purple=True, zoom=10, canvas=(1408, 1216), max_px=160, collage=None,
        prompt=('a kid-size olive green bicycle, side view facing right, bare frame and fork with '
                'plain black tyres, bright rim highlights, bright purple wheel spokes, brown saddle and '
                'grips, no motor, no battery, no cables')),
    'ebike_complete_side': dict(
        init='props/zuzu_bike.png', purple=True, zoom=12, canvas=(1600, 1408), max_px=192, collage=os.environ.get('EBIKE_COLLAGE') or None,
        prompt=(os.environ.get('EBIKE_HERO_PROMPT') or ('a kid-size olive green electric bicycle, side view facing right, black tyres with '
                'tread and orange rims, many thin bright purple wheel spokes, a round dark steel hub motor '
                'drum at the centre of the rear wheel with the purple spokes running into it, a blue-grey '
                'battery pack strapped to the down tube, a small silver controller box on the frame, a small '
                'dark display screen on the handlebar, thin cables, brown saddle and grips'))),
    'ebike_motor_hub': dict(
        init='@init_hub.png', zoom=8, canvas=(1024, 1024), max_px=64, collage=None,
        prompt=('a bicycle hub motor, round charcoal steel drum with a copper wire winding ring and a '
                'steel centre cap, steel axle with nuts, short purple wheel spokes around it, thick '
                'black cable stub, rich shading')),
    'ebike_controller': dict(
        init='@init_controller.png', zoom=8, canvas=(1024, 1024), max_px=48, collage=None,
        prompt=('a small silver metal motor controller box with cooling fins on top, a dark green '
                'window onto a circuit board, short red black and yellow cables with a plug, rich shading')),
    'ebike_display': dict(
        init='@init_display.png', zoom=10, canvas=(1024, 1024), max_px=40, collage=None,
        prompt=('a small bicycle handlebar display unit, dark grey rounded body, blank dark glassy '
                'screen with a soft glint, three round buttons, a small clamp, no digits, no text')),
    'ebike_wiring_loom': dict(
        init='items/wire_spool.png', zoom=8, canvas=(1024, 1024), max_px=64, collage=None,
        prompt=('a neat coil of thick red and black power cable bound with a tie, with a '
                'plug connector on each end, copper tips')),
}


ZUZU_PURPLES = [(119, 9, 130), (115, 2, 140), (102, 5, 118), (140, 16, 170), (88, 4, 104), (57, 0, 52)]


def palette(n=160):
    tiles = []
    for f in PALETTE_FILES:
        im = Image.open(os.path.join(A1, f)).convert('RGBA')
        a = np.array(im)
        px = a[a[..., 3] > 200][:, :3]
        tiles.append(px)
    px = np.concatenate(tiles)
    side = int(np.ceil(np.sqrt(len(px))))
    pad = np.zeros((side * side, 3), np.uint8)
    pad[:len(px)] = px
    pad[len(px):] = px[0]
    img = Image.fromarray(pad.reshape(side, side, 3), 'RGB').quantize(colors=n, method=Image.MEDIANCUT,
                                                                        dither=Image.NONE)
    pal = np.array(img.getpalette()[:n * 3]).reshape(-1, 3).astype(int)
    return np.vstack([pal, np.array(ZUZU_PURPLES)])


def fix_wheels(rgb, alpha):
    """Decontaminate and re-draw Zuzu's purple.
    1. Any purple/magenta-ish pixel (key spill, spoke blend) outside the wheel-rim ellipses or within
       2 px of the silhouette takes a warm dark hue of the same brightness.
    2. Inside a rim ellipse, spoke pixels become vivid purple and are thickened by one pixel into dark
       gaps, like the Act 1 bike's spokes."""
    r, g, b = (rgb[..., i].astype(int) for i in range(3))
    out = rgb.copy()
    orange = (r > 140) & (g > 70) & (g < 150) & (b < 100) & (r - b > 70)
    lab, n = ndi.label(ndi.binary_dilation(orange, np.ones((3, 3), bool), iterations=2))
    inside = np.zeros(alpha.shape, bool)
    hubzone = np.zeros(alpha.shape, bool)
    if n:
        sizes = ndi.sum(orange, lab, range(1, n + 1))
        yy, xx = np.mgrid[0:alpha.shape[0], 0:alpha.shape[1]]
        for i in np.argsort(sizes)[::-1][:2]:
            ys, xs = np.where((lab == i + 1) & orange)
            cx, cy = (xs.min() + xs.max()) / 2.0, (ys.min() + ys.max()) / 2.0
            rx, ry = (xs.max() - xs.min()) / 2.0 * 0.86, (ys.max() - ys.min()) / 2.0 * 0.86
            e = ((xx - cx) / max(rx, 1)) ** 2 + ((yy - cy) / max(ry, 1)) ** 2
            inside |= e < 1.0
            hubzone |= e < 0.42
    core = ndi.binary_erosion(ndi.binary_fill_holes(alpha), np.ones((3, 3), bool), iterations=2) & alpha
    purple = (g < 60) & (((b - g) >= 8) & ((r - g) > 22) | ((b - g) > 22) & ((r - g) > 14))
    spill = purple & ~(inside & core)
    lum = (r + g + b) / 3.0
    out[spill, 0] = np.clip(lum[spill] * 1.15, 0, 255).astype(np.uint8)
    out[spill, 1] = np.clip(lum[spill] * 0.85, 0, 255).astype(np.uint8)
    out[spill, 2] = np.clip(lum[spill] * 0.7, 0, 255).astype(np.uint8)
    # spoke pixels: thin strokes darker than their surroundings inside the rim (fork/hub/tyre are not thin)
    vdark = lum < 88
    thick = ndi.binary_dilation(ndi.binary_erosion(vdark, np.ones((3, 3), bool)), np.ones((3, 3), bool))
    spokes = vdark & ~thick & inside & core & ~hubzone
    grown = np.zeros_like(spokes)
    out[spokes] = (132, 26, 168)
    ys, xs = np.where(spokes)
    up = (xs + ys) < np.median(xs + ys)
    out[ys[up], xs[up]] = (176, 72, 214)
    return out

def despill(rgb, alpha):
    """Purple/magenta within 2 px of the silhouette takes a warm dark hue of the same brightness."""
    r, g, b = (rgb[..., i].astype(int) for i in range(3))
    edge = ~ndi.binary_erosion(ndi.binary_fill_holes(alpha), np.ones((3, 3), bool), iterations=2)
    m = edge & (b - g > 14) & (r - g > 14)
    out = rgb.copy()
    lum = (r + g + b) / 3.0
    out[m, 0] = np.clip(lum[m] * 1.15, 0, 255).astype(np.uint8)
    out[m, 1] = np.clip(lum[m] * 0.85, 0, 255).astype(np.uint8)
    out[m, 2] = np.clip(lum[m] * 0.7, 0, 255).astype(np.uint8)
    return out


def smooth(rgb, alpha, passes=1):
    """Majority-colour filter: a pixel takes the commonest colour of its 3x3 neighbourhood when that colour
    covers at least 4 of the 9 (removes SDXL speckle, keeps edges and 1-px lines of 3+ neighbours)."""
    out = rgb.copy()
    h, w = alpha.shape
    for _ in range(passes):
        src = out.copy()
        for y in range(1, h - 1):
            for x in range(1, w - 1):
                if not alpha[y, x]:
                    continue
                blk = src[y - 1:y + 2, x - 1:x + 2].reshape(-1, 3)
                m = alpha[y - 1:y + 2, x - 1:x + 2].reshape(-1)
                cols, counts = np.unique(blk[m], axis=0, return_counts=True)
                k = counts.argmax()
                if counts[k] >= 4 and tuple(cols[k]) != tuple(src[y, x]):
                    out[y, x] = cols[k]
    return out


def boost_purple(pre, snapped, solid):
    """Zuzu's spokes: pixels that were purple before the palette snap become the vivid Act 1 spoke purple, lit ones lighter."""
    r, g, b = (pre[..., i].astype(int) for i in range(3))
    pm = solid & ((b - g) > 22) & ((r - g) > 10) & (r < 210)
    out = snapped.copy()
    lum = (r + g + b) / 3.0
    # spokes only well inside the silhouette (>= 4 px from the outer edge); purple on the edge ring is key spill -> warm dark
    inside = ndi.binary_erosion(ndi.binary_fill_holes(solid), np.ones((3, 3), bool), iterations=4)
    spill = pm & ~inside
    out[spill, 0] = np.clip(lum[spill] * 1.15, 0, 255).astype(np.uint8)
    out[spill, 1] = np.clip(lum[spill] * 0.85, 0, 255).astype(np.uint8)
    out[spill, 2] = np.clip(lum[spill] * 0.7, 0, 255).astype(np.uint8)
    pm = pm & inside
    # spokes are thin: a purple pixel with 5+ purple neighbours is a blob (paint-splash on the fork), not a spoke
    cnt = ndi.convolve(pm.astype(int), np.ones((3, 3), int), mode='constant') - pm.astype(int)
    blob = pm & (cnt >= 6)
    out[blob, 0] = np.clip(lum[blob] * 1.1, 0, 255).astype(np.uint8)
    out[blob, 1] = np.clip(lum[blob] * 0.9, 0, 255).astype(np.uint8)
    out[blob, 2] = np.clip(lum[blob] * 0.8, 0, 255).astype(np.uint8)
    pm = pm & ~blob
    if os.environ.get('EBIKE_BOOST') == '2':
        # thin dark lines inside a filled wheel disc (the rim ring closed and filled) are spokes too
        sr, sg, sb = (snapped[..., i].astype(int) for i in range(3))
        orange = solid & (sr > 150) & (sg > 70) & (sg < 160) & (sb < 100) & (sr - sb > 70)
        ring = ndi.binary_dilation(orange, np.ones((3, 3), bool), iterations=2)
        disc = ndi.binary_fill_holes(ndi.binary_closing(ring, np.ones((9, 9), bool), iterations=2))
        disc = ndi.binary_erosion(disc, np.ones((3, 3), bool), iterations=3) & inside
        vd = (lum < 80) & solid
        thick = ndi.binary_dilation(ndi.binary_erosion(vd, np.ones((3, 3), bool)), np.ones((3, 3), bool))
        extra = vd & ~thick & disc & ~pm
        out[extra & (lum >= 40)] = (122, 10, 150)
        out[extra & (lum < 40)] = (96, 6, 118)
    out[pm & (lum >= 105)] = (150, 30, 185)
    out[pm & (lum < 105)] = (122, 10, 150)
    return out


def snap(rgb, pal):
    flat = rgb.reshape(-1, 3).astype(int)
    d = ((flat[:, None, :] - pal[None, :, :]) ** 2).sum(axis=2)
    return pal[d.argmin(axis=1)].reshape(rgb.shape).astype(np.uint8)


def paste_fit(base, path, cx, cy, height):
    im = Image.open(path).convert('RGBA')
    f = height / float(im.height)
    im = im.resize((max(1, round(im.width * f)), max(1, round(im.height * f))), Image.NEAREST)
    base.alpha_composite(im, (int(cx - im.width / 2), int(cy - im.height / 2)))


def plain_battery(canvas, cx, cy):
    """A blank blue-grey battery box, tilted along the down tube (no dots, no marks)."""
    from PIL import ImageDraw
    w, h = 300, 96
    b = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(b)
    d.rounded_rectangle([0, 0, w - 1, h - 1], radius=14, fill=(42, 26, 20, 255))
    d.rounded_rectangle([6, 6, w - 7, h - 7], radius=10, fill=(78, 104, 140, 255))
    d.rectangle([14, 12, w - 15, 26], fill=(124, 150, 184, 255))
    d.rectangle([14, h - 24, w - 15, h - 12], fill=(52, 72, 104, 255))
    b = b.rotate(33, expand=True, resample=Image.NEAREST)
    canvas.alpha_composite(b, (int(cx - b.width / 2), int(cy - b.height / 2)))


def hero2_init(stage):
    """Whole-bike init: a generated Act 1-style bike (EBIKE_BASE_RAW, a 1600x1408 raw on grey) with the e-bike
    parts drawn in at the right places, to be re-drawn together by img2img into ONE object."""
    base = Image.open(os.environ['EBIKE_BASE_RAW']).convert('RGBA')
    a = np.array(base.convert('RGB')).astype(int)
    border = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]])
    bg = np.median(border, axis=0)
    mask = np.abs(a - bg).sum(axis=2) > 90
    mask = ndi.binary_opening(mask, np.ones((3, 3), bool))
    lab, n = ndi.label(mask)
    big = 1 + int(np.argmax(ndi.sum(mask, lab, range(1, n + 1))))
    ys, xs = np.where(lab == big)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    w, h = x1 - x0, y1 - y0
    sa = np.array(base).astype(int)
    orange = (sa[..., 0] > 150) & (sa[..., 1] > 70) & (sa[..., 1] < 160) & (sa[..., 2] < 100) & (sa[..., 0] - sa[..., 2] > 70) & (lab == big)
    ol, on = ndi.label(ndi.binary_dilation(orange, np.ones((3, 3), bool), iterations=6))
    comps = []
    for i in range(1, on + 1):
        oy_, ox_ = np.where((ol == i) & orange)
        if len(ox_) > 1500:
            comps.append((ox_.mean(), oy_.mean(), oy_.max() - oy_.min()))
    left = orange & (np.arange(orange.shape[1])[None, :] < x0 + 0.45 * w) & (np.arange(orange.shape[0])[:, None] > y0 + 0.45 * h)
    ly, lx = np.where(left)
    rear = ((lx.min() + lx.max()) / 2.0, (ly.min() + ly.max()) / 2.0, ly.max() - ly.min())
    if os.environ.get('EBIKE_HUB'):
        rear = tuple(float(v) for v in os.environ['EBIKE_HUB'].split(','))
        rear = (rear[0], rear[1], rear[2] / 0.30)
    bx, by, bang = [float(v) for v in os.environ.get('EBIKE_BATT', '0.55,0.54,-49').split(',')]
    canvas = base.copy()
    ebike = OUT_DIR
    pack = Image.open(os.path.join(ebike, 'ebike_battery_pack.png')).convert('RGBA')
    pack = pack.crop(pack.getbbox()).transpose(Image.FLIP_LEFT_RIGHT)
    L = int(w * 0.21)
    pack = pack.resize((L, max(8, int(L * pack.height / pack.width))), Image.NEAREST)
    pack = pack.rotate(float(os.environ.get('EBIKE_ROT', '58')), expand=True, resample=Image.NEAREST)
    cx, cy = x0 + bx * w, y0 + by * h
    canvas.alpha_composite(pack, (int(cx - pack.width / 2), int(cy - pack.height / 2)))
    for off in (-0.36, 0.36):   # two steel clamp straps across the pack
        sx = cx + off * L * math.cos(math.radians(-bang)) * 0.5
        sy = cy + off * L * math.sin(math.radians(-bang)) * 0.5
        strap = Image.new('RGBA', (14, int(L * 0.42)), (150, 156, 166, 255)).rotate(-bang + 90 - 90 + 0, expand=True, resample=Image.NEAREST)
        canvas.alpha_composite(strap, (int(sx - strap.width / 2), int(sy - strap.height / 2)))
    paste_fit(canvas, os.path.join(INITS, 'init_hub_bare.png'), rear[0], rear[1], rear[2] * 0.30)
    ctrl = [float(v) for v in os.environ.get('EBIKE_CTRL', '0.37,0.40').split(',')]
    paste_fit(canvas, os.path.join(INITS, 'init_controller.png'), x0 + ctrl[0] * w, y0 + ctrl[1] * h, h * 0.105)
    disp = [float(v) for v in os.environ.get('EBIKE_DISP', '0.745,0.085').split(',')]
    paste_fit(canvas, os.path.join(INITS, 'init_display.png'), x0 + disp[0] * w, y0 + disp[1] * h, h * 0.085)
    path = os.path.join(stage, 'ebike_complete_side_init.png')
    canvas.convert('RGB').save(path)
    return path


def build_init(key, stage):
    s = SPECS[key]
    if s['collage'] == 'hero2':
        return hero2_init(stage)
    sprite = Image.open(os.path.join(INITS, s['init'][1:]) if s['init'].startswith('@') else os.path.join(A1, s['init'])).convert('RGBA')
    z = s['zoom']
    sprite = sprite.resize((sprite.width * z, sprite.height * z), Image.NEAREST)
    W, H = s['canvas']
    canvas = Image.new('RGBA', (W, H), GROUND + (255,))
    ox, oy = (W - sprite.width) // 2, (H - sprite.height) // 2
    canvas.alpha_composite(sprite, (ox, oy))
    ebike = os.path.join(OUT_DIR)
    if s['collage'] == 'bench':
        # bench top spans roughly the top 45% of the sprite
        top = oy + int(sprite.height * 0.22)
        left, w = ox, sprite.width
        paste_fit(canvas, os.path.join(ebike, 'ebike_battery_pack.png'), left + w * 0.24, top, 190)
        paste_fit(canvas, os.path.join(ebike, 'ebike_controller.png'), left + w * 0.52, top - 10, 150)
        paste_fit(canvas, os.path.join(ebike, 'ebike_charger.png'), left + w * 0.76, top + 10, 130)
        paste_fit(canvas, os.path.join(ebike, 'ebike_wiring_loom.png'), left + w * 0.38, top + 90, 100)
    elif s['collage'] == 'hero':
        w, h = sprite.width, sprite.height
        paste_fit(canvas, os.path.join(ebike, 'ebike_battery_pack.png'), ox + w * 0.60, oy + h * 0.44, 230)
        for f in (0.52, 0.70):            # two steel clamp straps across the pack
            cx, cy = ox + w * f, oy + h * (0.44 + (0.60 - f) * 0.55)
            strap = Image.new('RGBA', (16, 120), (150, 156, 166, 255)).rotate(33, expand=True, resample=Image.NEAREST)
            canvas.alpha_composite(strap, (int(cx - strap.width / 2), int(cy - strap.height / 2)))
        sa = np.array(sprite).astype(int)
        orange = (sa[..., 3] > 200) & (sa[..., 0] > 140) & (sa[..., 1] > 70) & (sa[..., 1] < 150) & (sa[..., 2] < 100) & (sa[..., 0] - sa[..., 2] > 70)
        lab, n = ndi.label(ndi.binary_dilation(orange, np.ones((3, 3), bool), iterations=6))
        comps = []
        for i in range(1, n + 1):
            ys, xs = np.where((lab == i) & orange)
            if len(xs) > 2000:
                comps.append(((xs.min() + xs.max()) / 2.0, (ys.min() + ys.max()) / 2.0, ys.max() - ys.min()))
        rear = min(comps, key=lambda c: c[0])
        paste_fit(canvas, os.path.join(INITS, 'init_hub_bare.png'), ox + rear[0], oy + rear[1], rear[2] * 0.55)
        paste_fit(canvas, os.path.join(INITS, 'init_controller.png'), ox + w * 0.40, oy + h * 0.50, 110)
        paste_fit(canvas, os.path.join(INITS, 'init_display.png'), ox + w * 0.69, oy + h * 0.115, 80)
    path = os.path.join(stage, '%s_init.png' % key)
    canvas.convert('RGB').save(path)
    return path


def upload(path):
    name = 'bbi2i_%s' % uuid.uuid4().hex[:8] + '.png'
    boundary = uuid.uuid4().hex
    data = open(path, 'rb').read()
    body = (('--%s\r\nContent-Disposition: form-data; name="image"; filename="%s"\r\n'
             'Content-Type: image/png\r\n\r\n' % (boundary, name)).encode() + data +
            ('\r\n--%s--\r\n' % boundary).encode())
    req = urllib.request.Request(cb.COMFY + '/upload/image', data=body, headers={
        'Content-Type': 'multipart/form-data; boundary=' + boundary})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read().decode())['name']


def generate(key, seed, denoise, stage, cards):
    s = SPECS[key]
    cb.STYLE_LORA = STYLE
    prompt = s['prompt'] + TAIL
    negative = NEG
    W, H = s['canvas']
    graph = cb.workflow(prompt, W, H, seed, negative=negative, style_weight=0.6, pixel_weight=1.0)
    init_png = build_init(key, stage)
    name = upload(init_png)
    graph['11'] = {'class_type': 'LoadImage', 'inputs': {'image': name}}
    graph['7'] = {'class_type': 'VAEEncode', 'inputs': {'pixels': ['11', 0], 'vae': ['2', 0]}}
    graph['8']['inputs']['denoise'] = denoise
    started = time.time()
    pid = cb.post('/prompt', {'prompt': graph})['prompt_id']
    while True:
        hist = cb.get('/history/%s' % pid)
        if pid in hist:
            break
        if time.time() - started > 900:
            raise SystemExit('no result after 15 minutes')
        time.sleep(2)
    images = [i for node in hist[pid]['outputs'].values() for i in node.get('images', [])]
    fname = '%s_i2i_%d_raw.png' % (key, seed)
    with open(os.path.join(stage, fname), 'wb') as fh:
        fh.write(cb.fetch_image(images[0]))
    entry = {
        'key': key, 'file': fname, 'seed': seed, 'prompt': prompt, 'negative_prompt': negative,
        'model': cb.CKPT, 'vae': cb.VAE,
        'loras': [{'name': STYLE, 'weight': 0.6}, {'name': cb.PIXEL_LORA, 'weight': 1.0}],
        'sampler': 'dpmpp_2m', 'scheduler': 'karras', 'steps': 30, 'cfg': 7.0,
        'resolution': '%dx%d' % (W, H), 'denoise': denoise, 'mode': 'img2img',
        'init_image': 'Act 1 sprite %s enlarged %dx nearest on flat grey%s; init sha256 %s' % (
            s['init'], s['zoom'], (' with e-bike part collage (%s)' % s['collage']) if s['collage'] else '',
            hashlib.sha256(open(init_png, 'rb').read()).hexdigest()),
        'seconds': round(time.time() - started, 1), 'gpu_index': int(os.environ.get('EBIKE_GPU', '1')), 'host': os.environ.get('EBIKE_HOST', 'i9-windows-local'), 'gpus_at_start': cards,
        'date': time.strftime('%Y-%m-%d'),
    }
    with io.open(os.path.join(stage, 'gen_log.jsonl'), 'a', encoding='utf-8') as fh:
        fh.write(json.dumps(entry) + chr(10))


def cut(key, seed, stage, pal):
    s = SPECS[key]
    raw = np.array(Image.open(os.path.join(stage, '%s_i2i_%d_raw.png' % (key, seed))).convert('RGB'))
    border = np.concatenate([raw[0], raw[-1], raw[:, 0], raw[:, -1]])
    bg = np.median(border, axis=0)
    diff = np.abs(raw.astype(int) - bg).sum(axis=2)
    grey = (raw.max(axis=2).astype(int) - raw.min(axis=2).astype(int)) < 28
    near = (diff <= 24 * 3) | (grey & (diff <= 40 * 3) & (np.abs(raw.mean(axis=2) - bg.mean()) <= 40))
    eight = ce.EIGHT
    labels, _ = ndi.label(near, structure=eight)
    edge = set(np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]])))
    edge.discard(0)
    c = SCALE // 2
    small = raw[c::SCALE, c::SCALE]
    solid = (~np.isin(labels, list(edge)))[c::SCALE, c::SCALE]
    tight = (diff <= 10 * 3)[c::SCALE, c::SCALE]
    hl, hn = ndi.label(tight & solid, structure=eight)
    for i in range(1, hn + 1):
        if (hl == i).sum() >= 6:
            solid[hl == i] = False
    solid = ndi.binary_opening(solid, np.ones((2, 2), bool)) | (solid & ndi.binary_dilation(
        ndi.binary_opening(solid, np.ones((2, 2), bool)), eight))
    labels, count = ndi.label(solid, structure=eight)
    sizes = ndi.sum(solid, labels, range(1, count + 1))
    solid = labels == (int(np.argmax(sizes)) + 1)
    ys, xs = np.where(solid)
    y0, y1, x0, x1 = max(ys.min() - 1, 0), ys.max() + 2, max(xs.min() - 1, 0), xs.max() + 2
    patch = Image.fromarray(small[y0:y1, x0:x1], 'RGB')
    rgb = snap(np.array(patch if os.environ.get('EBIKE_NOLIFT') else ce.lift(patch)), pal)
    if os.environ.get('EBIKE_SMOOTH'):
        rgb = smooth(rgb, solid[y0:y1, x0:x1], int(os.environ['EBIKE_SMOOTH']))
    if os.environ.get('EBIKE_BOOST'):
        rgb = boost_purple(np.array(patch), rgb, solid[y0:y1, x0:x1])
    if s.get('purple') and not os.environ.get('EBIKE_NOFIX'):
        rgb = fix_wheels(rgb, solid[y0:y1, x0:x1])
    else:
        rgb = despill(rgb, solid[y0:y1, x0:x1])
    alpha = solid[y0:y1, x0:x1]
    inner = ndi.binary_erosion(alpha, structure=np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], bool))
    rim = alpha & ~inner
    rgb[rim & (rgb.astype(int).sum(axis=2) >= 3 * 70)] = ce.OUTLINE
    img = Image.fromarray(np.dstack([rgb, np.where(alpha, 255, 0).astype(np.uint8)]), 'RGBA')
    img = img.crop(img.getbbox())
    m = s['max_px']
    if max(img.size) > m:
        f = m / float(max(img.size))
        a = np.array(img).astype(float)
        pm = Image.fromarray((a[..., :3] * (a[..., 3:] / 255.0)).astype(np.uint8), 'RGB')
        size = (round(img.width * f), round(img.height * f))
        pm = np.array(pm.resize(size, Image.BOX)).astype(float)
        al = np.array(img.getchannel('A').resize(size, Image.BOX)).astype(float)
        solid2 = al >= 128
        pre2 = np.clip(pm / np.maximum(al[..., None] / 255.0, 1e-3), 0, 255).astype(np.uint8)
        rgb2 = snap(pre2, pal)
        if os.environ.get('EBIKE_BOOST'):
            rgb2 = boost_purple(pre2, rgb2, solid2)
        if s.get('purple') and not os.environ.get('EBIKE_NOFIX'):
            rgb2 = fix_wheels(rgb2, solid2)
        else:
            rgb2 = despill(rgb2, solid2)
        rim2 = solid2 & ~ndi.binary_erosion(solid2, structure=np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], bool))
        rgb2[rim2 & (rgb2.astype(int).sum(axis=2) >= 3 * 70)] = ce.OUTLINE
        img = Image.fromarray(np.dstack([rgb2, np.where(solid2, 255, 0).astype(np.uint8)]), 'RGBA')
        img = img.crop(img.getbbox())
    path = os.path.join(stage, '%s_i2i_%d.png' % (key, seed))
    img.save(path)
    print('%s seed %d: %dx%d (max %d)' % (key, seed, img.width, img.height, m))
    return path


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--stage', required=True)
    ap.add_argument('--key', required=True, choices=sorted(SPECS))
    ap.add_argument('--seed', type=int, nargs='*', default=[])
    ap.add_argument('--denoise', type=float, default=0.5)
    ap.add_argument('--inits')
    ap.add_argument('--pick', type=int)
    ap.add_argument('--write', action='store_true')
    ap.add_argument('--recut', action='store_true', help='re-cut the listed seeds without generating')
    args = ap.parse_args()
    global INITS
    INITS = args.inits or INITS
    os.makedirs(args.stage, exist_ok=True)
    cb.COMFY = os.environ.get('EBIKE_COMFY', cb.COMFY)
    pal = palette()
    if args.seed:
        cards = cb.check_gpus()
        for seed in args.seed:
            if not args.recut:
                generate(args.key, seed, args.denoise, args.stage, cards)
            cut(args.key, seed, args.stage, pal)
    if args.pick:
        path = cut(args.key, args.pick, args.stage, pal)
        print('sha256', hashlib.sha256(open(path, 'rb').read()).hexdigest())
        if args.write:
            Image.open(path).save(os.path.join(OUT_DIR, args.key + '.png'))
            print('wrote', args.key)


if __name__ == '__main__':
    main()
