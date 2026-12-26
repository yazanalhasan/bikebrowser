"""Give the repair-rig art the Act 1 surface: textured pixel shading.

    python scripts/art/rigs/restyle.py --comfy http://127.0.0.1:8188 --flat <dir> --out <dir>

--flat holds the finish.lua sprites; the backdrops are read from
public/game/rigs as shops.py wrote them. Each picture goes through SDXL with
bbact1style_v2 and pixel-art-xl as img2img, held to its own edges by
ControlNet. Parts keep the input's exact alpha and 1 px contour, so size,
anchor and silhouette do not change; only the surface inside is repainted.
"""
import argparse
import io
import json
import time
import urllib.request
import uuid
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

CKPT, VAE = 'sd_xl_base_1.0.safetensors', 'sdxl_vae.safetensors'
CONTROLNET = 'controlnet-union-sdxl-1.0-promax.safetensors'
LORAS = [('bbact1style_v2.safetensors', .9), ('pixel-art-xl.safetensors', .8)]
OUTLINE = np.array([42, 26, 20])
STYLE = ('pixel art game sprite, 16-bit SNES style, detailed textured pixel shading, '
         'worn surfaces with highlights and shadow dithering, warm light from the top left, ')
NEGATIVE = ('smooth plastic, glossy toy, 3d render, flat vector, blurry, photo, text, letters, '
            'logo, watermark, person, hands, purple, magenta')
PARTS = {
    'flat_tire': 'black rubber bicycle inner tube with an orange rubber patch, valve stem and tyre levers',
    'brakes': 'bicycle wheel with silver rim, spokes, black tyre and a rim brake caliper with red pad',
    'true_wheel': 'bicycle wheel mounted in a teal steel truing stand',
    'battery_swap': 'e-bike battery pack in its cradle, painted metal case with green lights',
    'cargo_rack': 'steel bicycle cargo rack made of welded tubes',
    'brake_cable': 'coiled black bicycle brake cable with a red lever end',
    'air_filter': 'engine air filter with yellow pleated foam in a red frame',
    'chain_tension': 'steel drive chain on two toothed sprockets',
    'bleed_brakes': 'yellow brake fluid bottle with a clear tube and a small wrench',
    'coolant': 'car radiator with metal fins, a fan and a cap',
    'brake_pads': 'steel car brake disc with red caliper pads',
    'ev_conversion': 'row of battery modules with red cable in a metal tray',
    'caulk': 'wooden boat planks with a caulking iron in the seam',
    'sail': 'canvas lateen sail on wooden spars',
    'hull_patch': 'wooden boat planks with a riveted red patch plate',
    'outboard': 'small outboard boat motor with red cowling and brass propeller',
    'propeller': 'three blade brass boat propeller, scratched metal',
    'fuel_service': 'red fuel can with a yellow fuel filter and black hose',
    'tire_brake': 'airplane wheel with rubber tyre, steel hub brake and a yellow wooden chock',
    'wing_patch': 'cream painted wing fabric panel with a stitched red patch',
    'oil_change': 'teal engine oil bottle and a metal oil filter can',
    'heat_tile': 'spacecraft heat shield tiles, scorched black ceramic with one orange new tile',
    'propellant_line': 'teal metal pipe bend with two silver valve fittings',
    'life_support': 'sealed life support canister with glowing green tubes and brass cap',
}
ROOMS = {
    'bicycle': 'bicycle repair garage with green plank walls and a wide window',
    'ebike': 'andean mountain workshop with stone block walls and arched windows',
    'motorcycle': 'central asian steppe yurt workshop with wooden lattice and felt walls, woven rug',
    'car': 'desert salt flat garage with brick walls and a roll-up door',
    'dhow': 'wooden boatshed on the coast, tarred beams, sailboats outside',
    'motorboat': 'seaside dock workshop with striped awning and railing',
    'airplane': 'highland aircraft hangar with corrugated metal walls, mountains outside',
    'spaceship': 'spaceship assembly bay with riveted hull panels and round portholes',
}


def seed_for(name):
    return 62900 + sorted(list(PARTS) + ['workshop_' + r for r in ROOMS]).index(name)


def graph(image, prompt, seed, denoise, strength):
    g = {
        'ck': ('CheckpointLoaderSimple', dict(ckpt_name=CKPT)),
        'vae': ('VAELoader', dict(vae_name=VAE)),
        'l1': ('LoraLoader', dict(lora_name=LORAS[0][0], strength_model=LORAS[0][1],
                                  strength_clip=LORAS[0][1], model=['ck', 0], clip=['ck', 1])),
        'l2': ('LoraLoader', dict(lora_name=LORAS[1][0], strength_model=LORAS[1][1],
                                  strength_clip=LORAS[1][1], model=['l1', 0], clip=['l1', 1])),
        'pos': ('CLIPTextEncode', dict(text=prompt, clip=['l2', 1])),
        'neg': ('CLIPTextEncode', dict(text=NEGATIVE, clip=['l2', 1])),
        'img': ('LoadImage', dict(image=image)),
        'edge': ('Canny', dict(image=['img', 0], low_threshold=.1, high_threshold=.3)),
        'cn': ('ControlNetLoader', dict(control_net_name=CONTROLNET)),
        'union': ('SetUnionControlNetType', dict(control_net=['cn', 0], type='canny/lineart/anime_lineart/mlsd')),
        'apply': ('ControlNetApplyAdvanced', dict(positive=['pos', 0], negative=['neg', 0],
                  control_net=['union', 0], image=['edge', 0], strength=strength,
                  start_percent=0.0, end_percent=.85, vae=['vae', 0])),
        'latent': ('VAEEncode', dict(pixels=['img', 0], vae=['vae', 0])),
        'sample': ('KSampler', dict(seed=seed, steps=30, cfg=6.5, sampler_name='dpmpp_2m',
                   scheduler='karras', denoise=denoise, model=['l2', 0], positive=['apply', 0],
                   negative=['apply', 1], latent_image=['latent', 0])),
        'decode': ('VAEDecode', dict(samples=['sample', 0], vae=['vae', 0])),
        'save': ('SaveImage', dict(filename_prefix='rig_restyle', images=['decode', 0])),
    }
    return {k: {'class_type': c, 'inputs': i} for k, (c, i) in g.items()}


class Comfy:
    def __init__(self, url):
        self.url = url.rstrip('/')

    def call(self, path, data=None, headers=None):
        req = urllib.request.Request(self.url + path, data=data, headers=headers or {})
        with urllib.request.urlopen(req, timeout=120) as r:
            return r.read()

    def upload(self, img, name):
        buf = io.BytesIO()
        img.save(buf, 'PNG')
        edge = uuid.uuid4().hex
        body = (f'--{edge}\r\nContent-Disposition: form-data; name="image"; filename="{name}"\r\n'
                f'Content-Type: image/png\r\n\r\n').encode() + buf.getvalue() + (
                f'\r\n--{edge}\r\nContent-Disposition: form-data; name="overwrite"\r\n\r\ntrue'
                f'\r\n--{edge}--\r\n').encode()
        self.call('/upload/image', body, {'Content-Type': 'multipart/form-data; boundary=' + edge})

    def run(self, g):
        pid = json.loads(self.call('/prompt', json.dumps({'prompt': g}).encode(),
                                   {'Content-Type': 'application/json'}))['prompt_id']
        started = time.time()
        while True:
            hist = json.loads(self.call('/history/' + pid))
            if pid in hist:
                break
            if time.time() - started > 900:
                raise SystemExit('no result after 15 minutes')
            time.sleep(1)
        images = [i for n in hist[pid]['outputs'].values() for i in n.get('images', [])]
        if not images:
            raise SystemExit('no image: ' + json.dumps(hist[pid].get('status'))[:800])
        q = '/view?filename=%s&subfolder=%s&type=%s' % tuple(
            images[0][k] for k in ('filename', 'subfolder', 'type'))
        return Image.open(io.BytesIO(self.call(q))).convert('RGB')


def quantise(rgb, colours):
    q = Image.fromarray(rgb).quantize(colours, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    out = np.array(q.convert('RGB')).astype(int)
    # No violet cast in the shadows (the same rule as finish.lua).
    bad = (out[..., 2] > out[..., 1]) & (out[..., 1] <= out[..., 0])
    out[bad] = out[bad].mean(axis=1, keepdims=True)
    return out.astype(np.uint8)


def keep_hue(made, flat):
    """Light and texture from the repaint, most of the colour from the authored
    picture, so a red pad stays red and a silver rim stays silver."""
    ycc = lambda a: np.array(Image.fromarray(a).convert('YCbCr')).astype(float)
    m, f = ycc(made), ycc(flat)
    out = m * [.85, .3, .3] + f * [.15, .7, .7]
    return np.array(Image.fromarray(out.round().astype(np.uint8), 'YCbCr').convert('RGB'))


def part(comfy, key, src, dst, denoise, strength):
    flat = np.array(Image.open(src).convert('RGBA'))
    h, w = flat.shape[:2]
    scale = 1024 // max(h, w)
    canvas = Image.new('RGB', (1024, 1024), (150, 146, 138))
    big = Image.fromarray(flat).resize((w * scale, h * scale), Image.NEAREST)
    at = ((1024 - w * scale) // 2, (1024 - h * scale) // 2)
    canvas.paste(big, at, big)
    comfy.upload(canvas, 'rig_%s.png' % key)
    made = comfy.run(graph('rig_%s.png' % key, STYLE + PARTS[key], seed_for(key), denoise, strength))
    crop = made.crop((at[0], at[1], at[0] + w * scale, at[1] + h * scale))
    rgb = keep_hue(np.array(crop.resize((w, h), Image.BOX)), flat[..., :3].copy())
    rgb = quantise(rgb, 40)
    # Signal red marks brake pads and caps. Pin it after the palette cut, which
    # otherwise folds a small red patch into the nearest brown.
    f = flat[..., :3].astype(int)
    red = (f[..., 0] > 170) & (f[..., 1] < 110) & (f[..., 2] < 90)
    rgb[red] = (rgb[red] * .35 + f[red] * .65).round().astype(np.uint8)
    contour = (np.abs(flat[..., :3].astype(int) - OUTLINE).sum(axis=2) == 0)
    rgb[contour] = OUTLINE
    out = np.dstack([rgb, flat[..., 3]])
    out[flat[..., 3] == 0] = 0
    Image.fromarray(out, 'RGBA').save(dst)


def restore_authored(pic, flat, key):
    """Put back the parts of shops.py's drawing that the repaint must not touch.
    Works on the 480x270 arrays."""
    mask = Image.new('L', (480, 270), 0)
    d = ImageDraw.Draw(mask)
    if key == 'airplane':  # the repaint wrote lettering on the lamp shades
        for x in (80, 240, 400):
            d.polygon([(x - 20, 10), (x + 20, 10), (x + 28, 20), (x - 28, 20)], 255, 255)
            d.rectangle((x - 24, 21, x + 23, 23), 255)
    if key == 'car':  # the parked cars came back grey, with turrets, like armour
        d.rectangle((62, 40, 417, 90), 255)  # the whole view inside the door frame
    return np.where(np.array(mask)[..., None] > 0, flat, pic)


def room(comfy, key, src, dst, denoise, strength):
    flat = Image.open(src).convert('RGB').resize((480, 270), Image.NEAREST)
    name = 'workshop_%s.png' % key
    comfy.upload(flat.resize((1536, 864), Image.NEAREST), name)
    made = comfy.run(graph(name, STYLE + 'game background, front view, ' + ROOMS[key] +
                           ', three empty wooden workbenches', seed_for('workshop_' + key), denoise, strength))
    out = quantise(keep_hue(np.array(made.resize((480, 270), Image.BOX)), np.array(flat)), 56)
    out = restore_authored(out, np.array(flat), key)
    Image.fromarray(out).resize((1920, 1080), Image.NEAREST).save(dst)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--comfy', default='http://127.0.0.1:8188')
    ap.add_argument('--flat', required=True)
    ap.add_argument('--out', required=True)
    ap.add_argument('--only', nargs='*')
    ap.add_argument('--denoise', type=float, default=.75)
    ap.add_argument('--strength', type=float, default=.6)
    a = ap.parse_args()
    comfy, out = Comfy(a.comfy), Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    rigs = Path(__file__).resolve().parents[3] / 'public/game/rigs'
    for key in PARTS:
        if not a.only or 'rig_' + key in a.only:
            part(comfy, key, Path(a.flat) / ('rig_%s.png' % key), out / ('rig_%s.png' % key),
                 a.denoise, a.strength)
            print('rig_' + key, flush=True)
    for key in ROOMS:
        if not a.only or 'workshop_' + key in a.only:
            room(comfy, key, rigs / ('workshop_%s.png' % key), out / ('workshop_%s.png' % key),
                 a.denoise, a.strength)
            print('workshop_' + key, flush=True)


if __name__ == '__main__':
    main()
