# Husbandry art: sheep and goats (card #340): provenance

Husbandry art: sheep and goats (card #340). Every file is status **reference** (owner curation pending), **generated** with the Act 1 ComfyUI chain (sd_xl_base_1.0 + bbact1style_v2 0.6 + pixel-art-xl 1.0, prompts only, **GPU1 only**, GPU0 never used; no image of any kind reached the model; no paid call), picked by eye from contact sheets, cut to the Act 1 sprite style and given the documented species-accuracy post-process listed under each recipe. Idle plus one action frame per animal; no people drawn, no text; herders are role signs elsewhere. A GPU event watch (nvlddmkm / WHEA-17 in the System log) ran after every image: none. The idle and action frames of one animal come from separate generations, so coat details can differ slightly (placeholder-grade, owner curation pending).

| key | origin | size | max | anchor | sha256 |
|---|---|---|---|---|---|
| `hus_sheep_idle` | generated | 54x44 | 56 | ground | `03e511e1928084abc05ee6398c77d4d64a7608478e786432bac866de124ad8d1` |
| `hus_sheep_act` | generated | 56x40 | 56 | ground | `f61d5c67539d2269843661ed26a0a32ce91c89efafe88de48d2ff4e28bed1ab5` |
| `hus_goat_idle` | generated | 53x54 | 56 | ground | `e1d3bd8ca5cf63d2ce64de64d36b572e70f2abfd0ea0057b4482afda1f4fc0b5` |
| `hus_goat_act` | generated | 54x47 | 56 | ground | `7ee19e81ac20004e19703e4bc2d790b35be483597bd89468c8f780d5298556df` |

## Generated recipes

### hus_sheep_idle (seed 21, raw sha256 `7a9af4c13ca1e682efdc0c2cb2db0b9ae6a4b46a9a5f0d30a75f82d91ba84dee`, GPU 1)

Prompt: one single domestic sheep, full body in exact side view facing right, standing still in exact side view, calm friendly face, thick fluffy cream-white wool on the body, a small plain pale tan face with two eyes and small ears, thin dark legs, no horns, head turned neither up nor away, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, person, human, rider, herder, farmer, cage, fence, barn, text, several animals, group, herd, baby, blood, wound, goat, cow, dog, horns, ram, bighorn, ground shadow, grass patch, front view, 

Post: comfy_ebike.cut(): grey ground keyed off, 8x centre sample, largest shape, lift 1.18/0.85, 32 colours, 1-px #2a1a14 outline, box downscale to the cap; then ebike_gates.clean_sprite() (Act 1 Lab-purple rim clean-up)

### hus_sheep_act (seed 21, raw sha256 `59de55bbeac6bc58ff1290d468843596dd57b9beac478598a084df421d130a4f`, GPU 1)

Prompt: one single domestic sheep, full body in exact side view facing right, in exact side view with its head lowered to the ground grazing, thick fluffy cream-white wool, small plain pale tan face, thin dark legs, no horns, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, person, human, rider, herder, farmer, cage, fence, barn, text, several animals, group, herd, baby, blood, wound, goat, cow, dog, horns, ram, bighorn, ground shadow, grass patch, front view, 

Post: comfy_ebike.cut(): grey ground keyed off, 8x centre sample, largest shape, lift 1.18/0.85, 32 colours, 1-px #2a1a14 outline, box downscale to the cap; then ebike_gates.clean_sprite() (Act 1 Lab-purple rim clean-up); Recompose from the registered idle fleece and face with a lowered neck in sheep_goat_poses.py. The original action candidate is superseded.

### hus_goat_idle (seed 9, raw sha256 `7d43a357a537f0e7e12a1e42df9f520dda90befe8578fe3153052e9bca641b91`, GPU 1)

Prompt: one single domestic goat standing still in exact side view, calm friendly face, short smooth tan and white coat, small curved horns, little beard under the chin, upright tail, long narrow face, ears out to the sides, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, person, human, rider, herder, farmer, cage, fence, barn, text, several animals, group, herd, baby, blood, wound, sheep, wool, cow, deer, dog, large horns, 

Post: comfy_ebike.cut(): grey ground keyed off, 8x centre sample, largest shape, lift 1.18/0.85, 32 colours, 1-px #2a1a14 outline, box downscale to the cap; then ebike_gates.clean_sprite() (Act 1 Lab-purple rim clean-up); Mirror the standing goat to face right using sheep_goat_poses.py.

### hus_goat_act (seed 9, raw sha256 `d5b3fc00b5b2dc69e036004ed3b3ea96ba224cc9f5adfae4651dea62c7585a40`, GPU 1)

Prompt: one single domestic goat in exact side view with its head lowered to the ground grazing, short smooth tan and white coat, small curved horns, little beard, upright tail, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, person, human, rider, herder, farmer, cage, fence, barn, text, several animals, group, herd, baby, blood, wound, sheep, wool, cow, deer, dog, large horns, 

Post: comfy_ebike.cut(): grey ground keyed off, 8x centre sample, largest shape, lift 1.18/0.85, 32 colours, 1-px #2a1a14 outline, box downscale to the cap; then ebike_gates.clean_sprite() (Act 1 Lab-purple rim clean-up); Mirror the moving goat to face right using sheep_goat_poses.py.

## Reproduce

```
python scripts/art/comfy_husbandry.py --stage <dir> --key <animal>_idle|<animal>_act --seed <seeds>   # server on GPU1 with --use-pytorch-cross-attention
python scripts/art/register_art_set.py --config docs/husbandry-sheep-goats-art.picks.json --stage <dir> --finish
node scripts/generate-act1-art-registry.mjs
```
