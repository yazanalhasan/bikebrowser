# -*- coding: utf-8 -*-
"""Write the provenance for the Dry Wash ground atlas.

    python scripts/art/drywash_ground_manifest.py --stage <dir>

Two copies of the same record: manifest.json in the staging folder,
beside the gen_log it summarises, and docs/drywash-ground-manifest.json
in the repo, where tests/act1-drywash-ground can hold the shipped
atlas to it by hash.

Every generation is listed, kept or not, with the reason. Nothing in
here is typed from memory: the recipes come from gen_log.jsonl, the
cuts from the finish step's report, the ring result from Aseprite's.
"""
import argparse
import hashlib
import io
import json
import os

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),
                                    '..', '..'))
ATLAS = os.path.join(REPO, 'public', 'assets', 'game', 'atlases')

# What each generation was for and what became of it. Keyed by the raw
# file it wrote. QA is the 1-5 scale; nothing under 4 is in the atlas.
VERDICTS = {
    'earth_plain_raw.png': (2, 'rejected', 'wood grain, not ground ("hairline cracks ... hardpan")'),
    'earth_pebbles_raw.png': (3, 'rejected', 'even gravel with no pebbles to pick out'),
    'earth_cracks_raw.png': (4, 'used', 'polygonal mud cracks: plain tiles 1-4, cracks_1'),
    'mud_raw.png': (2, 'rejected', 'floorboards ("faint ripples")'),
    'earth_plain_81111_raw.png': (2, 'rejected', 'brick courses'),
    'earth_plain_81112_raw.png': (2, 'rejected', 'dry-stone walling'),
    'earth_plain_81113_raw.png': (2, 'rejected', 'cobble'),
    'mud_81411_raw.png': (3, 'rejected', 'cracked slabs, reads as rock not mud'),
    'mud_81412_raw.png': (4, 'used', 'smooth speckled clay: the six mud tiles'),
    'earth_plain_81304_raw.png': (3, 'rejected', 'horizontal slabs, a different hand from 81303'),
    'earth_pebbles_81221_raw.png': (2, 'rejected', 'wall-to-wall cobbles'),
    'earth_pebbles_81222_raw.png': (2, 'rejected', 'wall-to-wall cobbles'),
    'earth_cracks_81331_raw.png': (2, 'rejected', 'wood grain'),
    'earth_cracks_81332_raw.png': (3, 'rejected', 'faint, lighter than the plain tile it was meant to be heavier than'),
    'earth_plain_81305_raw.png': (3, 'rejected', 'square grid, reads as paving'),
    'earth_plain_81306_raw.png': (3, 'rejected', 'faint, horizontal bias'),
    'earth_plain_81307_raw.png': (4, 'used', 'polygonal mud cracks: plain tiles 5-8'),
    'earth_plain_81308_raw.png': (4, 'used', 'polygonal mud cracks: plain tiles 9-12, cracks_2'),
    'earth_plain_81309_raw.png': (4, 'used', 'polygonal mud cracks: the ground under the pebbles tiles'),
    'earth_plain_81310_raw.png': (3, 'rejected', 'square grid, reads as paving'),
    'sheet_pebbles_raw.png': (1, 'rejected', 'a texture, not a sheet of separate pebbles'),
    'sheet_rocks_raw.png': (4, 'used', 'pebbles and stones'),
    'sheet_twigs_raw.png': (4, 'used', 'eight twigs; the pots and baskets on the sheet are not used'),
    'sheet_puddles_raw.png': (4, 'used', 'damp patches and dirt clumps'),
    'sheet_brittlebush_raw.png': (1, 'rejected', 'five potted sunflowers'),
    'sheet_gravel_raw.png': (2, 'rejected', 'grey blobs; gravel is arranged from the pebbles instead'),
    'sheet_brittlebush_82521_raw.png': (2, 'rejected', 'dark green bushes on pot-like bases'),
    'sheet_brittlebush_82522_raw.png': (2, 'rejected', 'dark green bushes on pot-like bases'),
    'sheet_brittlebush_82523_raw.png': (3, 'rejected', 'right plant, 18 px across at the art\'s pixel size'),
    'brittlebush_82601_raw.png': (3, 'rejected', 'white daisies on a dark dome'),
    'brittlebush_82602_raw.png': (3, 'rejected', 'white daisies on a dark dome'),
    'brittlebush_82603_raw.png': (3, 'rejected', 'closest: grey-teal dome with yellow flowers, but cold and dark; read as a cactus in the scene'),
    'brittlebush_82604_raw.png': (2, 'rejected', 'white daisies, on a slab of soil'),
}


def sha(path):
    with open(path, 'rb') as fh:
        return hashlib.sha256(fh.read()).hexdigest()


def sha_text(path):
    """Hash of a text file with its line endings normalised.

    TexturePacker writes CRLF on this box and git stores LF, so the
    bytes on a Linux checkout are not the bytes here. The first version
    of the pin hashed the bytes and would have failed on the reviewer's
    machine with nothing wrong.
    """
    with open(path, 'rb') as fh:
        return hashlib.sha256(fh.read().replace(bytes([13, 10]), bytes([10]))).hexdigest()


def load(path):
    with io.open(path, encoding='utf-8') as fh:
        return json.load(fh)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--stage', required=True)
    args = ap.parse_args()

    gens = []
    with io.open(os.path.join(args.stage, 'gen_log.jsonl'), encoding='utf-8') as fh:
        for line in fh:
            if not line.strip():
                continue
            g = json.loads(line)
            qa, verdict, why = VERDICTS.get(g['file'], (None, 'unlisted', ''))
            gens.append({
                'file': g['file'], 'seed': g['seed'], 'prompt': g['prompt'],
                'negative_prompt': g['negative_prompt'], 'model': g['model'],
                'vae': g['vae'], 'loras': g['loras'], 'sampler': g['sampler'],
                'scheduler': g['scheduler'], 'steps': g['steps'], 'cfg': g['cfg'],
                'resolution': g['resolution'], 'seconds': g['seconds'],
                'qa': qa, 'verdict': verdict, 'why': why,
            })
    unlisted = [g['file'] for g in gens if g['verdict'] == 'unlisted']
    if unlisted:
        raise SystemExit('generations with no verdict: %s' % unlisted)

    finish = load(os.path.join(args.stage, 'cut', 'finish_report.json'))
    ring = load(os.path.join(args.stage, 'cut', 'ring_report.json'))
    sprites = load(os.path.join(args.stage, 'sprites', 'sprites_report.json'))
    paths = load(os.path.join(args.stage, 'cut', 'strip_paths.json'))

    record = {
        'what': 'Dry Wash foreground: ground tiles, mud, bank strips and loose pieces',
        'brief': 'bridge-test-brief.md sections 4.1-4.5',
        'origin': 'generated',
        'chain': [
            'ComfyUI sd_xl_base_1.0 + bbact1style_v2 + pixel-art-xl, sdxl_vae, batch 1, prompts only (scripts/art/comfy_drywash_ground.py)',
            'nearest-neighbour downscale, grade, shared palette, least-difference seams (scripts/art/drywash_ground_finish.py)',
            'Aseprite 1.3.17: 3-px ring copied from tile 1 of each family (scripts/art/drywash_ring.lua)',
            'key and cut the sprite sheets, lay pebbles on the pebbles tiles (scripts/art/drywash_sprites_finish.py)',
            'TexturePacker 9.0.0: --format json --padding 2 --extrude 1 --trim-mode Trim --disable-rotation --trim-sprite-names',
        ],
        'rebuild': 'scripts/art/drywash_ground_chain.sh <stage>',
        'gpu': {
            'used': 0,
            'note': 'the ComfyUI already running on port 8188 holds its models on GPU 0 (7.2 GB resident before and after); GPU 1 stayed at 18 MiB. Not the Spark.',
            'cards_at_start': '2x NVIDIA GeForce RTX 5090',
            'gpu_seconds': round(sum(g['seconds'] for g in gens), 1),
        },
        'reference_use': ('none: prompts only. No reference image of any kind was '
                          'given to the model, traced or copied.'),
        'atlas': {
            'png': 'public/assets/game/atlases/drywash.png',
            'json': 'public/assets/game/atlases/drywash.json',
            'png_sha256': sha(os.path.join(ATLAS, 'drywash.png')),
            'json_sha256_lf': sha_text(os.path.join(ATLAS, 'drywash.json')),
        },
        'qa': {
            'score': 4,
            'notes': ('painted polygonal mud cracks in the Act 1 pixel size; 18 earth tiles and '
                      '6 mud tiles that butt in any order; measured against the brief: '
                      + json.dumps(finish['measured_before_ring'])),
            'not_made': ('brittlebush: eight generations, best QA 3, not shipped; the shipped '
                         'desert shrub stands in its slot of the scatter'),
        },
        'ground_palette': finish['ground_palette'],
        'tiles': finish['tiles'],
        'ring': ring,
        'bank_paths': paths,
        'pieces': sprites,
        'generations': gens,
        'counts': {
            'generations': len(gens),
            'used': sum(1 for g in gens if g['verdict'] == 'used'),
            'rejected': sum(1 for g in gens if g['verdict'] == 'rejected'),
        },
    }
    for out in (os.path.join(args.stage, 'manifest.json'),
                os.path.join(REPO, 'docs', 'drywash-ground-manifest.json')):
        with io.open(out, 'w', encoding='utf-8', newline='\n') as fh:
            json.dump(record, fh, indent=2)
            fh.write('\n')
    print(record['counts'], record['gpu']['gpu_seconds'], 'GPU-seconds')


if __name__ == '__main__':
    main()
