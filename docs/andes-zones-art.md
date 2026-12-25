# Andes landmark zone backdrops (card #270): provenance

Three zone backdrops for the Altiplano scene (ruling #368: extend the existing scene). Every file is status **reference** (owner curation pending), **generated** with the Act 1 ComfyUI chain (sd_xl_base_1.0 + bbact1style_v2 0.6 + pixel-art-xl 1.0, prompts only, **GPU1 only**, GPU0 never used; no image of any kind reached the model; no paid call), 1344x768 render reduced 4x nearest-neighbour to 336x192 and locked to 48 colours. No people, no text, no flag. The reed boats are drawn as curved-ended golden reed boats; the exact boat type is unverified placeholder art. Machine-readable copy: the .provenance.json beside this file.

| key | origin | size | max | anchor | sha256 |
|---|---|---|---|---|---|
| `andes_zone_machu_picchu` | generated | 336x192 | 336 | backdrop | `286b836b19defe1a47157809bf0d1cf6e027fd8e67ddd79bc2768294b2bc36cd` |
| `andes_zone_qhapaq_nan` | generated | 336x192 | 336 | backdrop | `0165734702ffaf15c32b06831ee6f729419b565a81c7bee71a0ca106fb9068d3` |
| `andes_zone_titicaca` | generated | 336x192 | 336 | backdrop | `c8ec87739827a8fbed652447e14ba3af103aad8de57dd5c48a724902bfdb5b26` |

## Generated recipes

### andes_zone_machu_picchu (seed 5, raw sha256 `15f4d3544e3d605a8d776380263b0baf54bec52e69849dbd221978378f0d748b`, GPU 1)

Prompt: the ruins of Machu Picchu in the Peruvian Andes: many long curved green grass-covered stone terraces stepping down a steep ridge, small grey dry-stone buildings with steep thatched roofs on the ridge, a sharp tall forested peak rising behind like Huayna Picchu, white clouds drifting through the valley, deep green mountains, pixel art game backdrop, 16-bit SNES era, wide side-view landscape, soft light from the top left, bright warm saturated palette, clear readable shapes, no text

Negative: photo, photograph, realistic, blurry, text, letters, numbers, logo, watermark, signature, border, frame, person, people, human, tourist, crowd, hand, face, flag, soldier, weapon, car, building signs, modern, waterfall, desert, snow field, city, wall of bricks, 

Post: nearest 4x down to 336x192, 48-colour median cut

### andes_zone_qhapaq_nan (seed 6, raw sha256 `c48230a00ac68bb21497275695eceb1553233c208b29f48f353a2038ab255607`, GPU 1)

Prompt: the Inca road Qhapaq Nan in the high Andes: a narrow path of flat fitted grey stones and stone steps winding up a grassy mountain pass, low dry-stone walls along the edges, yellow ichu grass, snow-capped peaks and a pale blue sky in the distance, nobody on the road, pixel art game backdrop, 16-bit SNES era, wide side-view landscape, soft light from the top left, bright warm saturated palette, clear readable shapes, no text

Negative: photo, photograph, realistic, blurry, text, letters, numbers, logo, watermark, signature, border, frame, person, people, human, tourist, crowd, hand, face, flag, soldier, weapon, car, building signs, modern, asphalt, railway, bridge, modern road, car, 

Post: nearest 4x down to 336x192, 48-colour median cut

### andes_zone_titicaca (seed 3, raw sha256 `a3199972c9b472482b8e95f65dd0ea18bd074c0be40ccc3eeb986da33306d535`, GPU 1)

Prompt: Lake Titicaca high in the Andes: a wide calm deep blue lake, two traditional golden totora reed boats with curved raised bow and stern floating on the water, a small floating island of yellow reeds, snow-capped peaks and low brown hills far away across the water, clear pale sky, nobody aboard, pixel art game backdrop, 16-bit SNES era, wide side-view landscape, soft light from the top left, bright warm saturated palette, clear readable shapes, no text

Negative: photo, photograph, realistic, blurry, text, letters, numbers, logo, watermark, signature, border, frame, person, people, human, tourist, crowd, hand, face, flag, soldier, weapon, car, building signs, modern, sea, ocean, beach, palm, sailboat, motor boat, cruise, pier, houses, 

Post: nearest 4x down to 336x192, 48-colour median cut

## Reproduce

```
python scripts/art/comfy_andes_zones.py --stage <dir> --key machu --seed 1 2 3 4 5 6   # server on GPU1 with --use-pytorch-cross-attention
python scripts/art/comfy_andes_zones.py --stage <dir> --key qhapaq --seed 1 2 3 4 5 6
python scripts/art/comfy_andes_zones.py --stage <dir> --key titicaca --seed 1 2 3 4 5 6
python scripts/art/register_art_set.py --config docs/andes-zones-art.picks.json --stage <dir> --finish
node scripts/generate-act1-art-registry.mjs
```
