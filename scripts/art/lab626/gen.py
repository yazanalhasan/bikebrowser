"""Paint the lab gallery sources with the local Act 1 pipeline (card 752).

    python scripts/art/lab626/gen.py <stage dir> [name ...]

SDXL base + bbact1style_v2 + pixel-art-xl on a local ComfyUI (COMFY_URL,
default port 8188). No outside reference image reaches the model: the only image
input is our own colour blocking from guides.py (img2img). Each image gets a
line in <stage dir>/gen_log.jsonl. finish.py turns the picked images (copied
to scripts/art/lab626/src/) into the game sprites.
"""
import io
import json
import os
import sys
import time
import urllib.request
from pathlib import Path

from PIL import Image

from guides import GUIDES, grain

COMFY = os.environ.get('COMFY_URL', 'http://127.0.0.1:8188')
STYLE = 'bbact1style, pixel art, 16-bit SNES game art, '
LOOK = (', detailed pixel shading, dark warm brown outline, warm Sonoran palette, '
        'soft light from the top left')
ITEM = (', one single object, centred, whole object visible with space around it, '
        'on a plain flat light grey background')
NEGATIVE = ('photo, 3d render, blurry, smooth vector art, flat colours, text, letters, '
            'numbers, watermark, signature, logo, people, person, hands, frame, border, '
            'cropped, cut off')

# name: (prompt, width, height, seeds, extra negative)
JOBS = {
    'room': ('interior of a cosy sunny home biology lab, adobe plaster wall, one wide '
             'wooden framed window in the middle showing desert hills, saguaro and blue sky, '
             'wooden shelves with glass jars, books and small potted plants on the left and '
             'right sides, terracotta tile floor, empty open floor and empty wall below the '
             'window, straight front view, game background', 1920, 1088, 1, 'table, desk, '),
    'desk': ('wooden laboratory workbench with two drawers and four sturdy legs, completely '
             'empty clear tabletop, front view slightly from above' + ITEM, 1344, 640, 4,
             'tools, items on table, clutter, chair, '),
    'plant': ('one healthy young leafy green plant in a terracotta clay flower pot, large '
              'broad leaves, front view' + ITEM, 896, 1152, 4, 'table, flowers, cactus, '),
    'lamp': ('small brass desk lamp with a bent jointed arm and a yellow cone shade, glowing '
             'bulb, side view' + ITEM, 896, 1152, 4, 'table, two lamps, '),
    'can': ('small teal metal watering can with a long spout and a handle, side view' + ITEM,
            1216, 832, 4, 'plant, flowers, '),
    'bottle': ('small squat amber glass medicine bottle with a teal screw cap and a blank cream '
               'paper label' + ITEM, 896, 1152, 4, 'table, two bottles, plant, leaves, flower pot, '),
    'dial': ('one round brass pressure gauge with a cream face and one dark needle, front '
             'view' + ITEM, 1024, 1024, 4, 'numbers, pipes, '),
    'lock': ('one closed golden brass padlock with a dark keyhole, front view' + ITEM,
             1024, 1024, 4, 'key, chain, '),
    'life_needs': None,  # composed from the separate props
    'alpine': ('microscope view of three large round colourful microbes with tiny hairs, '
               'mint green, coral pink and lime yellow, floating in deep blue water, bold '
               'simple shapes, close up', 1216, 832, 6, ''),
    'folding': ('one long chain of large round colourful beads, half of the chain curled '
                'into a tight spiral clump on the left and the other half loose and wavy '
                'trailing to the right, red gold and mint beads, on a plain deep teal blue '
                'background, bold simple shapes', 1216, 832, 8, 'necklace clasp, closed loop, '),
    'cell': ('one large round living cell, pale aqua membrane ring, one big dark teal '
             'nucleus, a few oval organelles, on a plain deep blue background, science '
             'illustration, bold simple shapes', 1216, 832, 4, 'eye, '),
    'membrane': ('cross section of a cell membrane, two horizontal rows of large round '
                 'golden balls with short tails between them, two big teal channel doorways '
                 'through the rows, a few small pink dots above and below, plain deep blue '
                 'background, bold simple shapes, science diagram', 1216, 832, 8, ''),
    'reef': ('underwater coral reef close up, one round brain coral dome, one wide pink '
             'purple sea fan, one orange branching staghorn coral, green algae tufts, sandy '
             'sea floor, small bubbles, blue water, bold varied silhouettes', 1216, 832, 8,
             'cactus, saguaro, tree, fish, '),
    'thin_air': ('one leafy lettuce plant with deep red and crimson ruffled leaves in a small '
                 'terracotta pot, on a plain deep blue background, bold simple shapes',
                 1216, 832, 6, 'flowers, '),
    'capstone_link': ('a large teal planet and a small silver rocket flying toward it with a '
                      'bright golden trail, deep navy starry space, bold simple shapes',
                      1216, 832, 6, 'astronaut, flag, '),
}

# How far the model may move from a guide.
DENOISE = dict(desk=0.68, plant=0.72, thin_air=0.72, folding=0.66, membrane=0.64,
               cell=0.7, alpine=0.7, capstone_link=0.7)
PAINT = ', richly textured hand painted pixel clusters, volumetric shading, highlights and shadows'


def graph(prompt, negative, width, height, seed, guide=None, denoise=1.0, grid=0.9):
    nodes = {
        '1': {'class_type': 'CheckpointLoaderSimple',
              'inputs': {'ckpt_name': 'sd_xl_base_1.0.safetensors'}},
        '3': {'class_type': 'LoraLoader',
              'inputs': {'lora_name': 'bbact1style_v2.safetensors', 'strength_model': 0.75,
                         'strength_clip': 0.75, 'model': ['1', 0], 'clip': ['1', 1]}},
        '4': {'class_type': 'LoraLoader',
              'inputs': {'lora_name': 'pixel-art-xl.safetensors', 'strength_model': grid,
                         'strength_clip': grid, 'model': ['3', 0], 'clip': ['3', 1]}},
        '5': {'class_type': 'CLIPTextEncode', 'inputs': {'text': prompt, 'clip': ['4', 1]}},
        '6': {'class_type': 'CLIPTextEncode', 'inputs': {'text': negative, 'clip': ['4', 1]}},
        '7': {'class_type': 'EmptyLatentImage',
              'inputs': {'width': width, 'height': height, 'batch_size': 1}},
        '8': {'class_type': 'KSampler',
              'inputs': {'seed': seed, 'steps': 30, 'cfg': 7.0, 'sampler_name': 'dpmpp_2m',
                         'scheduler': 'karras', 'denoise': 1.0, 'model': ['4', 0],
                         'positive': ['5', 0], 'negative': ['6', 0], 'latent_image': ['7', 0]}},
        '9': {'class_type': 'VAEDecode', 'inputs': {'samples': ['8', 0], 'vae': ['1', 2]}},
        '10': {'class_type': 'PreviewImage', 'inputs': {'images': ['9', 0]}},
    }
    if guide:
        nodes['7'] = {'class_type': 'VAEEncode', 'inputs': {'pixels': ['11', 0], 'vae': ['1', 2]}}
        nodes['11'] = {'class_type': 'LoadImage', 'inputs': {'image': guide}}
        nodes['8']['inputs']['denoise'] = denoise
    return nodes


def upload(name, image=None):
    """Send one guide to ComfyUI's input folder and return its file name there."""
    buffer = io.BytesIO()
    (image or grain(GUIDES[name]())).save(buffer, 'PNG')
    boundary = 'lab752guide'
    body = (f'--{boundary}\r\nContent-Disposition: form-data; name="image"; '
            f'filename="lab752_{name}.png"\r\nContent-Type: image/png\r\n\r\n').encode()
    body += buffer.getvalue() + f'\r\n--{boundary}\r\nContent-Disposition: form-data; '.encode()
    body += f'name="overwrite"\r\n\r\ntrue\r\n--{boundary}--\r\n'.encode()
    req = urllib.request.Request(COMFY + '/upload/image', data=body, headers={
        'Content-Type': f'multipart/form-data; boundary={boundary}'})
    with urllib.request.urlopen(req, timeout=120) as response:
        return json.loads(response.read())['name']


def call(path, payload=None):
    data = None if payload is None else json.dumps(payload).encode()
    req = urllib.request.Request(COMFY + path, data=data,
                                 headers={'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=120) as response:
        return response.read()


def render(out, prompt, negative, width, height, seed, guide, denoise, grid=0.9):
    """Queue one image, wait for it, save it and log how it was made."""
    queued = json.loads(call('/prompt', {'prompt': graph(prompt, negative, width, height, seed, guide, denoise, grid)}))
    pid, started = queued['prompt_id'], time.time()
    while True:
        history = json.loads(call(f'/history/{pid}'))
        if pid in history:
            break
        if time.time() - started > 900:
            raise SystemExit(f'{name}: no result after 15 minutes')
        time.sleep(2)
    image = history[pid]['outputs']['10']['images'][0]
    out.write_bytes(call(f"/view?filename={image['filename']}&type={image['type']}"
                         f"&subfolder={image.get('subfolder', '')}"))
    with open(out.parent / 'gen_log.jsonl', 'a', encoding='utf-8') as log:
        log.write(json.dumps(dict(
            file=out.name, prompt=prompt, negative=negative, seed=seed,
            size=f'{width}x{height}', guide=bool(guide), denoise=denoise, model='sd_xl_base_1.0',
            loras={'bbact1style_v2': 0.75, 'pixel-art-xl': grid},
            sampler='dpmpp_2m karras, 30 steps, cfg 7')) + '\n')
    print(out.name, flush=True)


def run(stage, name):
    prompt, width, height, seeds, extra = JOBS[name]
    prompt, negative = STYLE + prompt + LOOK, extra + NEGATIVE
    if name in GUIDES:
        prompt += PAINT
    guide = upload(name) if name in GUIDES else None
    denoise = DENOISE.get(name, 0.6) if guide else 1.0
    for n in range(seeds):
        seed = 75200 + 100 * list(JOBS).index(name) + n
        out = stage / f"{name}_{seed}{'_g' if guide else ''}.png"
        if out.exists():
            continue
        render(out, prompt, negative, width, height, seed, guide, denoise)


def room(stage):
    """The backdrop: painted at full size over its guide with a light pixel-art LoRA, because at
    full weight its 8px blocks looked huge in the phone's portrait crop."""
    big = GUIDES['room']().resize((1920, 1088), Image.Resampling.LANCZOS)
    guide = upload('room_fine', grain(big, 26, 4))
    prompt, _, _, _, extra = JOBS['room']
    render(stage / 'room_fine.png',
           STYLE + prompt + LOOK + ', fine crisp small pixel detail, highly detailed',
           extra + 'blurry, ' + NEGATIVE, 1920, 1088, 75294, guide, 0.65, grid=0.4)


if __name__ == '__main__':
    folder = Path(sys.argv[1])
    folder.mkdir(parents=True, exist_ok=True)
    for key in sys.argv[2:] or [k for k, v in JOBS.items() if v]:
        room(folder) if key == 'room' else run(folder, key)
