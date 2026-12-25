# -*- coding: utf-8 -*-
"""Paint the Blender small-animal pose references in the Act 1 style.

The Blender render is used only as a Canny/ControlNet pose guide.  The final
sprite is cut and palette-resolved by the same helpers used for the guinea pig.
Every generation appends its complete recipe to ``gen_log.jsonl``.
"""
import argparse
import datetime
import hashlib
import io
import json
import os
import time

import requests
from PIL import Image

import comfy_altiplano as ca
import comfy_backdrop as cb
import comfy_ebike as ce
import comfy_husbandry  # registers the small-animal specs in ce.SPECS


CONTROLNET = 'controlnet-union-sdxl-1.0-promax.safetensors'
STYLE = 'bbact1style_v2.safetensors'
PREFIX = 'hus_small_animals_control'


def reference_canvas(source, output):
    """Put the transparent Blender pose on the same grey field as generation."""
    src = Image.open(source).convert('RGBA')
    box = src.getbbox()
    if not box:
        raise SystemExit('empty Blender reference: ' + source)
    src = src.crop(box)
    scale = min(720 / src.width, 720 / src.height)
    size = (max(1, round(src.width * scale)), max(1, round(src.height * scale)))
    src = src.resize(size, Image.Resampling.LANCZOS)
    canvas = Image.new('RGBA', (1024, 1024), (128, 128, 128, 255))
    canvas.alpha_composite(src, ((1024 - src.width) // 2, (1024 - src.height) // 2))
    canvas.convert('RGB').save(output)


def upload(path):
    with open(path, 'rb') as fh:
        response = requests.post(cb.COMFY + '/upload/image',
                                 files={'image': (os.path.basename(path), fh, 'image/png')},
                                 data={'type': 'input', 'overwrite': 'true'}, timeout=60)
    response.raise_for_status()
    return response.json()['name']


def workflow(key, seed, image_name):
    spec = ce.SPECS[key]
    prompt = (spec['prompt'] + ', exact right-facing side profile, one visible eye, '
              'short natural neck, compact readable silhouette' + ce.TAIL)
    negative = ce.NEG + spec.get('neg', '') + 'front view, facing camera, two visible eyes, long neck, '
    return {
        '1': {'class_type': 'CheckpointLoaderSimple', 'inputs': {'ckpt_name': cb.CKPT}},
        '2': {'class_type': 'VAELoader', 'inputs': {'vae_name': cb.VAE}},
        '3': {'class_type': 'LoraLoader', 'inputs': {
            'lora_name': STYLE, 'strength_model': 0.6, 'strength_clip': 0.6,
            'model': ['1', 0], 'clip': ['1', 1]}},
        '4': {'class_type': 'LoraLoader', 'inputs': {
            'lora_name': cb.PIXEL_LORA, 'strength_model': 1.0, 'strength_clip': 1.0,
            'model': ['3', 0], 'clip': ['3', 1]}},
        '5': {'class_type': 'CLIPTextEncode', 'inputs': {'text': prompt, 'clip': ['4', 1]}},
        '6': {'class_type': 'CLIPTextEncode', 'inputs': {'text': negative, 'clip': ['4', 1]}},
        '7': {'class_type': 'EmptyLatentImage', 'inputs': {
            'width': 1024, 'height': 1024, 'batch_size': 1}},
        '11': {'class_type': 'LoadImage', 'inputs': {'image': image_name}},
        '12': {'class_type': 'Canny', 'inputs': {
            'image': ['11', 0], 'low_threshold': 0.25, 'high_threshold': 0.75}},
        '13': {'class_type': 'ControlNetLoader', 'inputs': {'control_net_name': CONTROLNET}},
        '14': {'class_type': 'SetUnionControlNetType', 'inputs': {
            'control_net': ['13', 0], 'type': 'canny/lineart/anime_lineart/mlsd'}},
        '15': {'class_type': 'ControlNetApplyAdvanced', 'inputs': {
            'positive': ['5', 0], 'negative': ['6', 0], 'control_net': ['14', 0],
            'image': ['12', 0], 'strength': 0.9, 'start_percent': 0.0,
            'end_percent': 0.9, 'vae': ['2', 0]}},
        '8': {'class_type': 'KSampler', 'inputs': {
            'seed': seed, 'steps': 30, 'cfg': 7.0, 'sampler_name': 'dpmpp_2m',
            'scheduler': 'karras', 'denoise': 1.0, 'model': ['4', 0],
            'positive': ['15', 0], 'negative': ['15', 1], 'latent_image': ['7', 0]}},
        '9': {'class_type': 'VAEDecode', 'inputs': {'samples': ['8', 0], 'vae': ['2', 0]}},
        '10': {'class_type': 'SaveImage', 'inputs': {
            'filename_prefix': PREFIX, 'images': ['9', 0]}},
    }, prompt, negative


def generate(key, seed, reference, stage, cards, since):
    print('checking GPU events for', key, seed, flush=True)
    bad = ca.gpu_events(since)
    if bad:
        raise SystemExit('GPU EVENT, stopping:\n' + bad)
    canvas = os.path.join(stage, key + '_blender_control.png')
    print('building ControlNet reference', canvas, flush=True)
    reference_canvas(reference, canvas)
    print('uploading ControlNet reference', flush=True)
    image_name = upload(canvas)
    graph, prompt, negative = workflow(key, seed, image_name)
    started = time.time()
    print('queueing ComfyUI paint', key, seed, flush=True)
    pid = cb.post('/prompt', {'prompt': graph})['prompt_id']
    while True:
        hist = cb.get('/history/%s' % pid)
        if pid in hist:
            break
        if time.time() - started > 600:
            raise SystemExit('no result after 10 minutes')
        time.sleep(2)
    images = [i for node in hist[pid]['outputs'].values() for i in node.get('images', [])]
    if not images:
        raise SystemExit('ComfyUI returned no image for %s seed %d' % (key, seed))
    raw_name = '%s_%d_raw.png' % (key, seed)
    raw_path = os.path.join(stage, raw_name)
    with open(raw_path, 'wb') as fh:
        fh.write(cb.fetch_image(images[0]))
    print('finishing generated sprite', raw_path, flush=True)
    ce.cut(key, seed, stage)
    entry = {
        'key': key, 'file': raw_name, 'seed': seed, 'prompt': prompt,
        'negative_prompt': negative, 'model': cb.CKPT, 'vae': cb.VAE,
        'loras': [{'name': STYLE, 'weight': 0.6},
                  {'name': cb.PIXEL_LORA, 'weight': 1.0}],
        'controlnet': {'name': CONTROLNET, 'type': 'canny/lineart/anime_lineart/mlsd',
                       'strength': 0.9, 'start': 0.0, 'end': 0.9,
                       'canny_low': 0.25, 'canny_high': 0.75,
                       'reference': os.path.basename(reference),
                       'reference_sha256': hashlib.sha256(open(reference, 'rb').read()).hexdigest()},
        'sampler': 'dpmpp_2m', 'scheduler': 'karras', 'steps': 30, 'cfg': 7.0,
        'resolution': '1024x1024', 'seconds': round(time.time() - started, 1),
        'gpu_index': 1, 'gpus_at_start': cards, 'date': time.strftime('%Y-%m-%d'),
        'reference_use': 'Blender pose reference via Canny and ControlNet union only',
    }
    with io.open(os.path.join(stage, 'gen_log.jsonl'), 'a', encoding='utf-8') as fh:
        fh.write(json.dumps(entry) + '\n')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--stage', required=True)
    ap.add_argument('--key', required=True, choices=['cat_idle', 'cat_act'])
    ap.add_argument('--reference', required=True)
    ap.add_argument('--seed', type=int, nargs='+', required=True)
    ap.add_argument('--since')
    args = ap.parse_args()
    os.makedirs(args.stage, exist_ok=True)
    since = args.since or datetime.datetime.now().isoformat(timespec='seconds')
    print('checking GPU capacity', flush=True)
    cards = cb.check_gpus()
    for seed in args.seed:
        generate(args.key, seed, args.reference, args.stage, cards, since)
    bad = ca.gpu_events(since)
    if bad:
        raise SystemExit('GPU EVENT after the last image:\n' + bad)
    print('done, no nvlddmkm / WHEA 17 events since', since)


if __name__ == '__main__':
    main()
