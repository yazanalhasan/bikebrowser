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
        init='props/zuzu_bike.png', purple=True, zoom=12, canvas=(1600, 1408), max_px=192, collage='hero',
        prompt=('a kid-size olive green electric bicycle, side view facing right, black tyres with '
                'tread, purple wheel spokes, a large dark hub motor in the rear wheel, a blue-grey '
                'battery pack on the down tube, a small silver controller box, a small display on '
                'the handlebar, thin cables, brown saddle, bright purple wheel spokes')),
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
    return pal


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


def build_init(key, stage):
    s = SPECS[key]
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
        'seconds': round(time.time() - started, 1), 'gpu_index': 1, 'gpus_at_start': cards,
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
    rgb = snap(np.array(ce.lift(Image.fromarray(small[y0:y1, x0:x1], 'RGB'))), pal)
    if s.get('purple'):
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
        rgb2 = snap(np.clip(pm / np.maximum(al[..., None] / 255.0, 1e-3), 0, 255).astype(np.uint8), pal)
        if s.get('purple'):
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
