# -*- coding: utf-8 -*-
"""Generate the Dry Wash foreground art through the brief's chain (§4.5).

    python scripts/art/comfy_drywash_ground.py --stage <dir> [--only name ...]

ComfyUI SDXL + the Act 1 style LoRA + pixel-art-xl, prompts only, one
gen_log.jsonl line per image. This is the GENERATE step and nothing
else; drywash_ground_finish.py does the downscale, the quantise, the
wrap and the cut, and Aseprite copies the shared edge ring.

The review of 838f1fe and 51c6d36 rejected the tiles that shipped
before this: they were periodic value noise from a script, which meets
every number in the brief and is not painted ground.
"""
import argparse
import json
import os

import comfy_backdrop as cb

# The promoted style LoRA. Low weight: it was trained on characters and
# props, and at full strength it turns a ground texture into a sheet of
# little objects.
cb.STYLE_LORA = 'bbact1style_v2.safetensors'

NEG = ('plants, grass, bush, cactus, water, puddle, river, sky, horizon, '
       'perspective, side view, objects, character, shadow of object, '
       'dark black cracks, high contrast, bricks, paving, cobblestone, '
       'tiles, grid lines, ')

GROUND = {
    # Plain cracked earth. Two wordings were thrown away first and are
    # in the log: "hairline cracks ... hardpan" (seed 81101) came back
    # as wood grain, and "smooth caliche with a few faint cracks"
    # (81111-81113) came back as brick and dry-stone walling. What SDXL
    # draws reliably as GROUND is polygonal mud cracks, so the plain
    # tile is that at a fine scale and the heavy tile is that with wide
    # gaps - which is also what the brief means by "plain cracked-earth
    # variants" and "a heavier crack pattern".
    'earth_plain': {
        'prompt': ('pixel art, seamless deeply cracked dry mud texture, '
                   'top-down view from directly above, polygonal mud cracks '
                   'in sun-baked desert clay, warm terracotta and ochre, '
                   'medium brown crack lines, low contrast, flat even '
                   'lighting, game ground tile texture, fills the whole '
                   'image'),
        'negative': NEG + 'pebbles, stones, rocks, ',
        'size': (1024, 1024), 'target': (128, 128), 'seed': 81303,
        'style_weight': 0.35, 'pixel_weight': 1.1,
    },
    'earth_pebbles': {
        'prompt': ('pixel art, seamless cracked dry mud texture with small '
                   'rounded pebbles lying on it, top-down view from directly '
                   'above, polygonal mud cracks in sun-baked desert clay, a '
                   'scatter of little grey and tan river pebbles, warm '
                   'terracotta and ochre, low contrast, flat even lighting, '
                   'game ground tile texture, fills the whole image'),
        'negative': NEG + 'bricks, wall, ',
        'size': (1024, 1024), 'target': (128, 128), 'seed': 81221,
        'style_weight': 0.35, 'pixel_weight': 1.1,
    },
    'earth_cracks': {
        'prompt': ('pixel art, seamless dry lake bed texture, top-down view '
                   'from directly above, large curled plates of sun-baked '
                   'desert clay separated by wide deep cracks, warm '
                   'terracotta and ochre, medium brown crack lines, low '
                   'contrast, flat even lighting, game ground tile texture, '
                   'fills the whole image'),
        'negative': NEG + 'pebbles, stones, rocks, bricks, wall, ',
        'size': (1024, 1024), 'target': (128, 128), 'seed': 81331,
        'style_weight': 0.35, 'pixel_weight': 1.1,
    },
    'mud': {
        # "faint ripples" came back as floorboards (seed 81409).
        'prompt': ('pixel art, seamless damp river-bed mud texture, top-down '
                   'view from directly above, smooth wet clay with soft '
                   'rounded mottled blotches and a few tiny cracks, warm '
                   'terracotta red-brown, low contrast, flat even lighting, '
                   'game ground tile texture, fills the whole image'),
        'negative': NEG + 'pebbles, stones, rocks, wood, wood grain, planks, bark, stripes, lines, ',
        'size': (1024, 1024), 'target': (128, 128), 'seed': 81412,
        'style_weight': 0.35, 'pixel_weight': 1.1,
    },
}


# Loose pieces: each is a SHEET of small separate things on a flat grey
# ground, cut apart afterwards. Asking for one pebble gives a boulder
# that fills the frame; asking for a sheet gives pebble-sized pebbles.
SHEET_NEG = ('landscape, scenery, horizon, sky, ground texture, character, '
             'person, text, letters, border, frame, shadow on the '
             'background, gradient background, ')
BG = 'on a plain flat medium grey background, evenly spaced, not touching'

GROUND.update({
    'sheet_pebbles': {
        'prompt': ('pixel art sprite sheet, many small smooth rounded desert '
                   f'river pebbles and little stones, {BG}, top-down view, '
                   'warm tan, sandy beige and soft grey-brown stones, dark '
                   'outline, game item sprites'),
        'negative': SHEET_NEG + 'gems, crystals, coins, ',
        'size': (1024, 1024), 'target': (128, 128), 'seed': 82101,
        'style_weight': 0.6, 'pixel_weight': 1.1,
    },
    'sheet_rocks': {
        'prompt': ('pixel art sprite sheet, several sun-bleached desert rocks '
                   f'and small boulders, {BG}, three-quarter top-down view, '
                   'pale cream and bone-white stone with warm tan shadows, '
                   'dark outline, game prop sprites'),
        'negative': SHEET_NEG + 'gems, crystals, moss, grass, ',
        'size': (1024, 1024), 'target': (128, 128), 'seed': 82203,
        'style_weight': 0.6, 'pixel_weight': 1.1,
    },
    'sheet_twigs': {
        'prompt': ('pixel art sprite sheet, several small dry twigs, dead '
                   f'sticks and bits of driftwood lying flat, {BG}, top-down '
                   'view, pale grey-brown weathered wood, dark outline, game '
                   'decal sprites'),
        'negative': SHEET_NEG + 'leaves, green, tree, logs, planks, ',
        'size': (1024, 1024), 'target': (128, 128), 'seed': 82305,
        'style_weight': 0.6, 'pixel_weight': 1.1,
    },
    'sheet_puddles': {
        'prompt': ('pixel art sprite sheet, several small shallow muddy '
                   f'puddles of different sizes, irregular rounded blobs, {BG}, '
                   'top-down view, dull brown water with a darker wet mud '
                   'rim, muted, no shine, game decal sprites'),
        'negative': SHEET_NEG + 'blue water, bright highlights, white, reflections, sparkle, ',
        'size': (1024, 1024), 'target': (128, 128), 'seed': 82407,
        'style_weight': 0.6, 'pixel_weight': 1.1,
    },
    # First wording ("brittlebush shrubs ... yellow daisy flowers on
    # thin stems", seed 82509) came back as five potted sunflowers.
    'sheet_brittlebush': {
        'prompt': ('pixel art sprite sheet, four low mounded desert bushes, '
                   f'{BG}, each bush is a wide round dome of pale silvery '
                   'grey-green leaves sitting directly on the ground, wider '
                   'than it is tall, dotted all over with many tiny yellow '
                   'flowers, no stem, no trunk, dark outline, game prop '
                   'sprites'),
        'negative': SHEET_NEG + ('pot, planter, vase, container, sunflower, '
                                 'tall stem, single flower, tree, trunk, '
                                 'dark green, '),
        'size': (1024, 1024), 'target': (128, 128), 'seed': 82521,
        'style_weight': 0.7, 'pixel_weight': 1.1,
    },
    'sheet_gravel': {
        'prompt': ('pixel art sprite sheet, several small flat patches of '
                   f'scattered gravel and grit, irregular shapes, {BG}, '
                   'top-down view, tiny tan and grey-brown stones, game '
                   'decal sprites'),
        'negative': SHEET_NEG + 'gems, crystals, coins, ',
        'size': (1024, 1024), 'target': (128, 128), 'seed': 82611,
        'style_weight': 0.6, 'pixel_weight': 1.1,
    },
})


# One bush to a frame. The sheet above gets the plant right but each
# bush is about 18 pixels wide once it is brought down to the art's
# pixel size - a weed beside a 96-pixel child. One bush filling the
# frame comes down to 128, the size the other desert plants ship at.
GROUND['brittlebush'] = {
    'prompt': ('pixel art game sprite of one low mounded desert bush on a '
               'plain flat medium grey background, a wide round dome of pale '
               'silvery grey-green leaves sitting directly on the ground, '
               'wider than it is tall, dotted all over with many small '
               'yellow daisy flowers, no stem, no trunk, dark outline, '
               'centred with empty space all around it'),
    'negative': SHEET_NEG + ('pot, planter, vase, container, sunflower, tall '
                             'stem, tree, trunk, dark green, multiple '
                             'plants, cropped, cut off, '),
    'size': (1024, 1024), 'target': (128, 128), 'seed': 82601,
    'style_weight': 0.7, 'pixel_weight': 1.1,
}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--stage', required=True)
    ap.add_argument('--only', action='append')
    ap.add_argument('--seed', type=int)
    ap.add_argument('--suffix', default='')
    args = ap.parse_args()
    os.makedirs(args.stage, exist_ok=True)
    cards = cb.check_gpus()
    print('GPUs:', json.dumps(cards))
    for name in (args.only or [n for n in GROUND if n.startswith(('earth_', 'mud'))]):
        spec = dict(GROUND[name])
        if args.seed is not None:
            spec['seed'] = args.seed
        cb.generate(name + args.suffix, spec, args.stage, cards)


if __name__ == '__main__':
    main()
