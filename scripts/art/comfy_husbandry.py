# -*- coding: utf-8 -*-
"""Husbandry animal sprites (cards #336-#343): idle + one action frame, prompts + the Act 1 v2 chain.

    python scripts/art/comfy_husbandry.py --group canids --stage <dir> idle [--seeds 4] [--only key]
    python scripts/art/comfy_husbandry.py --group canids --stage <dir> action --pick key=seed ... [--seeds 3]
    python scripts/art/comfy_husbandry.py --group canids --stage <dir> sheet

Chain: sd_xl_base_1.0 + bbact1style_v2 (0.6) + pixel-art-xl (1.0). Idle = txt2img (prompt only, no reference image).
Action = img2img from the picked idle raw (denoise 0.55-0.65) so the animal keeps its colours and build.
Cut: key the grey ground, 8x nearest down-scale, keep the largest shape, 24 colours, hard alpha.
"""
import argparse, io, json, os, sys, time, urllib.request, uuid
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import comfy_backdrop as cb
from husbandry_specs import SPECS, NEGATIVE, STYLE_PREFIX

cb.COMFY = os.environ.get('COMFY_URL', 'http://127.0.0.1:8190')
cb.STYLE_LORA = 'bbact1style_v2.safetensors'
SCALE, COLOURS = 8, 24
EIGHT = np.ones((3, 3), dtype=bool)
MAXPX = 128


def upload(path):
    name = 'hus_%s.png' % uuid.uuid4().hex[:8]
    data = open(path, 'rb').read()
    b = uuid.uuid4().hex
    body = (('--%s\r\nContent-Disposition: form-data; name="image"; filename="%s"\r\nContent-Type: image/png\r\n\r\n' % (b, name)).encode()
            + data + ('\r\n--%s--\r\n' % b).encode())
    req = urllib.request.Request(cb.COMFY + '/upload/image', data=body, headers={'Content-Type': 'multipart/form-data; boundary=' + b})
    return json.loads(urllib.request.urlopen(req, timeout=60).read())['name']


def gpu_fault_check():
    import subprocess
    q = "*[System[(Provider[@Name='nvlddmkm'] or Provider[contains(@Name,'WHEA')]) and TimeCreated[timediff(@SystemTime) <= 600000]]]"
    r = subprocess.run(['wevtutil', 'qe', 'System', '/q:' + q, '/c:1', '/f:text'], capture_output=True, text=True)
    if r.stdout.strip():
        raise SystemExit('GPU FAULT EVENT in the System log (nvlddmkm/WHEA); stopping:\n' + r.stdout[:600])


def run(graph):
    t0 = time.time()
    pid = cb.post('/prompt', {'prompt': graph})['prompt_id']
    while True:
        h = cb.get('/history/%s' % pid)
        if pid in h:
            break
        if time.time() - t0 > 600:
            raise SystemExit('no result in 10 minutes')
        time.sleep(1.5)
    imgs = [i for n in h[pid]['outputs'].values() for i in n.get('images', [])]
    for _ in range(5):
        data = cb.fetch_image(imgs[0])
        try:
            Image.open(io.BytesIO(data)).load()
            break
        except Exception:
            time.sleep(2)
    gpu_fault_check()
    return data, round(time.time() - t0, 1)


def gen(prompt, seed, init=None, denoise=1.0, negative=NEGATIVE):
    g = cb.workflow(prompt, 1024, 1024, seed, negative=negative, style_weight=0.6, pixel_weight=1.0)
    if init:
        g['11'] = {'class_type': 'LoadImage', 'inputs': {'image': upload(init)}}
        g['12'] = {'class_type': 'VAEEncode', 'inputs': {'pixels': ['11', 0], 'vae': ['2', 0]}}
        g['8']['inputs']['latent_image'] = ['12', 0]
        g['8']['inputs']['denoise'] = denoise
    return run(g)


def cut(raw_path, out_path, mirror=False, target=None, peel=True, key_holes=False, tol=20, stripes=False):
    raw = np.array(Image.open(raw_path).convert('RGB'))
    border = np.concatenate([raw[0], raw[-1], raw[:, 0], raw[:, -1]])
    bg = np.median(border, axis=0)
    near = np.abs(raw.astype(int) - bg).sum(axis=2) <= tol * 3
    lab, _ = ndi.label(near, structure=EIGHT)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))); edge.discard(0)

    # enclosed background (between legs, under a belly): flat patches of the exact ground grey that do not touch the edge
    flat, nf = ndi.label(np.abs(raw.astype(int) - bg).sum(axis=2) <= 30, structure=EIGHT)
    holes = [i + 1 for i, s in enumerate(ndi.sum(np.ones(flat.shape), flat, range(1, nf + 1))) if s >= 600] if nf and key_holes else []
    c = SCALE // 2
    small = raw[c::SCALE, c::SCALE]
    solid = (~(np.isin(lab, list(edge)) | np.isin(flat, holes)))[c::SCALE, c::SCALE]
    # peel the baked ground shadow: neutral mid-grey pixels in the lower third that touch empty space, layer by layer
    ys0, xs0 = np.where(solid)
    if len(ys0) and peel:
        top, bot = ys0.min(), ys0.max()
        sm = small.astype(int)
        spread = sm.max(axis=2) - sm.min(axis=2)
        if peel == 'narrow':   # grey animals: only the flat shadow tone, only near the feet
            neutral = (spread <= 10) & (sm.max(axis=2) >= 92) & (sm.max(axis=2) <= 176)
            neutral[: top + int((bot - top) * 0.78)] = False
        else:
            neutral = ((spread <= 16) | ((sm[..., 1] - np.maximum(sm[..., 0], sm[..., 2]) >= 5) & (sm.max(axis=2) >= 110))) & (sm.max(axis=2) >= 85) & (sm.max(axis=2) <= 175)
            neutral[: top + int((bot - top) * 0.62)] = False
        while True:
            empty = ~solid
            touch = ndi.binary_dilation(empty, structure=np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], dtype=bool))
            peel = solid & neutral & touch
            if not peel.any():
                break
            solid = solid & ~peel
    lab, n = ndi.label(solid, structure=EIGHT)
    if not n:
        return None
    sizes = ndi.sum(solid, lab, range(1, n + 1))
    solid = lab == (int(np.argmax(sizes)) + 1)
    ys, xs = np.where(solid)
    y0, y1, x0, x1 = max(ys.min() - 1, 0), ys.max() + 2, max(xs.min() - 1, 0), xs.max() + 2
    rgb = Image.fromarray(small[y0:y1, x0:x1], 'RGB').quantize(colors=COLOURS, method=Image.MEDIANCUT, dither=Image.NONE).convert('RGB')
    out = np.dstack([np.array(rgb), np.where(solid[y0:y1, x0:x1], 255, 0).astype(np.uint8)])
    out[out[..., 3] == 0] = 0
    if mirror:
        out = out[:, ::-1]
    im = Image.fromarray(np.ascontiguousarray(out), 'RGBA')
    im = im.crop(im.getchannel('A').getbbox())
    tgt = min(target or MAXPX, MAXPX)
    if max(im.size) != tgt and (target or max(im.size) > MAXPX):
        r = tgt / max(im.size)
        im = im.resize((max(1, round(im.width * r)), max(1, round(im.height * r))), Image.NEAREST)
    im = im.crop(im.getchannel('A').getbbox())
    if stripes:
        im = paint_stripes(im)
    im.save(out_path)
    return im.size


def cut_opts(s):
    return {'peel': s.get('peel', True), 'key_holes': s.get('holes', False), 'tol': s.get('tol', 20), 'stripes': s.get('stripes', False)}


def paint_stripes(im):
    """Zebrafish only: the model will not draw lengthwise stripes, so repaint the flank by rule: pale silver-gold body
    keeping the generated light and shade, then navy rows behind the gills. Head, eye and outline stay as generated."""
    px = np.array(im)
    solid = px[..., 3] > 0
    inner = ndi.binary_erosion(solid, structure=EIGHT)
    h, w = solid.shape
    body = np.where(solid.sum(axis=1) > w * 0.45)[0]
    mid = int(np.median(body))
    lum = px[..., :3].astype(float).mean(axis=2)
    lo, hi = np.percentile(lum[inner], [5, 95])
    step = np.clip(((lum - lo) / max(hi - lo, 1) * 3).astype(int), 0, 2)
    silver = np.array([(150, 165, 178), (196, 205, 204), (232, 228, 204)], dtype=np.uint8)
    flank = inner.copy()
    flank[:, : int(w * 0.27)] = False
    px[..., :3][flank] = silver[step[flank]]
    rows = np.zeros(h, dtype=bool)
    for off in (-4, -3, 0, 1, 4):
        if 0 <= mid + off < h:
            rows[mid + off] = True
    px[..., :3][flank & rows[:, None]] = (28, 66, 96)
    return Image.fromarray(px, 'RGBA')


def log(stage, entry):
    with io.open(os.path.join(stage, 'gen_log.jsonl'), 'a', encoding='utf-8') as fh:
        fh.write(json.dumps(entry) + '\n')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--group', required=True)
    ap.add_argument('--stage', required=True)
    ap.add_argument('mode', choices=['idle', 'action', 'sheet', 'recut'])
    ap.add_argument('--seeds', type=int, default=4)
    ap.add_argument('--base', type=int, default=1000)
    ap.add_argument('--only')
    ap.add_argument('--pick', nargs='*', default=[])
    ap.add_argument('--denoise', type=float, default=0.6)
    a = ap.parse_args()
    spec = SPECS[a.group]
    os.makedirs(a.stage, exist_ok=True)
    cards = cb.check_gpus()
    if a.mode == 'sheet':
        files = sorted(f for f in os.listdir(a.stage) if f.endswith('.png') and not f.endswith('_raw.png') and not f.startswith('sheet'))
        ims = [Image.open(os.path.join(a.stage, f)).convert('RGBA') for f in files]
        cols = 6; cell = 136
        sh = Image.new('RGBA', (cols * cell, ((len(ims) + cols - 1) // cols) * (cell + 14)), (150, 190, 120, 255))
        from PIL import ImageDraw
        d = ImageDraw.Draw(sh)
        for i, (f, im) in enumerate(zip(files, ims)):
            x, y = (i % cols) * cell, (i // cols) * (cell + 14)
            sh.alpha_composite(im, (x + 4, y + 12))
            d.text((x + 2, y), f.replace('.png', '')[-20:], fill=(0, 0, 0, 255))
        sh.save(os.path.join(a.stage, 'sheet.png'))
        print('sheet', len(ims))
        return
    if a.mode == 'recut':
        for f in sorted(os.listdir(a.stage)):
            if f.endswith('_raw.png'):
                key = f.split('_idle_')[0].split('_action_')[0]
                if key in spec and (not a.only or key == a.only):
                    cut(os.path.join(a.stage, f), os.path.join(a.stage, f.replace('_raw', '')), mirror=spec[key].get('mirror', False), target=spec[key].get('target'), **cut_opts(spec[key]))
        return
    picks = dict(p.split('=') for p in a.pick)
    for key, s in spec.items():
        if a.only and key != a.only:
            continue
        if a.mode == 'action' and key not in picks:
            continue
        for k in range(a.seeds):
            seed = a.base + k * 37 + (hash(key) % 1000 if False else 0)
            negative = s.get('negative', '') + NEGATIVE
            if a.mode == 'idle':
                prompt = STYLE_PREFIX + s['idle']
                raw, secs = gen(prompt, seed, negative=negative)
                name = '%s_idle_%d' % (key, seed)
                init = None
            else:
                # 'action_txt': the pose is too different for image-to-image, so the action frame is prompt-only too
                init = None if s.get('action_txt') else os.path.join(a.stage, '%s_idle_%s_raw.png' % (key, picks[key]))
                prompt = STYLE_PREFIX + s['action']
                raw, secs = gen(prompt, seed, init=init, denoise=a.denoise if init else 1.0, negative=negative)
                name = '%s_action_%d' % (key, seed)
            rp = os.path.join(a.stage, name + '_raw.png')
            open(rp, 'wb').write(raw)
            sz = cut(rp, os.path.join(a.stage, name + '.png'), mirror=s.get('mirror', False), target=s.get('target'), **cut_opts(s))
            log(a.stage, {'key': key, 'frame': a.mode, 'file': name + '_raw.png', 'seed': seed, 'prompt': prompt, 'negative_prompt': negative,
                          'model': cb.CKPT, 'vae': cb.VAE, 'loras': [{'name': cb.STYLE_LORA, 'weight': 0.6}, {'name': cb.PIXEL_LORA, 'weight': 1.0}],
                          'sampler': 'dpmpp_2m', 'scheduler': 'karras', 'steps': 30, 'cfg': 7.0, 'resolution': '1024x1024',
                          'denoise': 1.0 if not init else a.denoise, 'init_image': os.path.basename(init) if init else None,
                          'seconds': secs, 'gpus_at_start': cards, 'cut_size': sz})
            print(name, sz, secs, flush=True)


if __name__ == '__main__':
    main()
