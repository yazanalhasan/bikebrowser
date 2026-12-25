# Husbandry art: camelids and camels (card #341): provenance

Husbandry art: camelids and camels (card #341). Every file is status **reference** (owner curation pending), **generated** with the Act 1 ComfyUI chain (sd_xl_base_1.0 + bbact1style_v2 0.6 + pixel-art-xl 1.0, **GPU1 only**, GPU0 never used; no paid call; prompts only, except the llama and alpaca grazing frames, which are img2img from our own idle render re-posed to a head-lowered pose; no outside image reached the model), picked by eye from contact sheets, cut to the Act 1 sprite style and given the documented species-accuracy post-process listed under each recipe. Idle plus one action frame per animal; no people drawn, no text; herders are role signs elsewhere. A GPU event watch (nvlddmkm / WHEA-17 in the System log) ran after every image: none. The camel idle and action frames come from separate generations, so coat details can differ slightly (placeholder-grade, owner curation pending).

| key | origin | size | max | anchor | sha256 |
|---|---|---|---|---|---|
| `hus_llama_idle` | generated | 50x62 | 64 | ground | `c4daf95a3c8ea312208ce3ee75741ab2694f77b5cd673491ac3a6733f2472338` |
| `hus_llama_act` | generated | 62x35 | 64 | ground | `a76ade89649baf20941da09a836b83b92294599e70b26ba68adec6c7fc240204` |
| `hus_alpaca_idle` | generated | 46x64 | 64 | ground | `465beed040b023b915e1f053326fa15b30f3967a1b115a2dbed45b86e2955587` |
| `hus_alpaca_act` | generated | 64x44 | 64 | ground | `5549bffd97ea261af3ef7c1d971f77e099af591358ba2081c360e5917fb445c9` |
| `hus_camel_idle` | generated | 62x60 | 64 | ground | `dab513ea939052c1894e8ba32ffb42d46d176ce7bd6a41c4e5de82dd82683bdb` |
| `hus_camel_act` | generated | 62x57 | 64 | ground | `b3c3c9e4e2a49729f92419d6931f03e8f3f386e2a08d5a658c1e4a5cf5e1ef89` |

## Generated recipes

### hus_llama_idle (seed 9, raw sha256 `6db76d1a72deb91183204cfb45db35f045d7a997165e356e2790b6f910d618ed`, GPU 1)

Prompt: one single llama standing still in exact side view, calm friendly face, long neck, banana-shaped curved ears, woolly cream and brown patched coat, thin legs, split upper lip, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, person, human, rider, herder, farmer, cage, fence, barn, text, several animals, group, herd, baby, blood, wound, horse, sheep, deer, giraffe, saddle, 

Post: comfy_ebike.cut(): grey ground keyed off, 8x centre sample, largest shape, lift 1.18/0.85, 32 colours, 1-px #2a1a14 outline, box downscale to the cap; then ebike_gates.clean_sprite() (Act 1 Lab-purple rim clean-up); recolour sat x0.62 val x1.06; Remove ground stripe and face right in camelid_poses.py.

### hus_llama_act (seed 66, raw sha256 `f6213965342d81eea27d20dbc9501d45867ece3080ea4a4be61d4a75465ef9e4`, GPU 1)

Prompt: one single llama in exact side view bending its neck steeply down eating, muzzle touching the ground, head far below the level of its back, woolly cream and brown patched coat, banana-shaped ears, thin legs, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, person, human, rider, herder, farmer, cage, fence, barn, text, several animals, group, herd, baby, blood, wound, horse, sheep, deer, giraffe, saddle, 

Post: comfy_ebike.cut(): grey ground keyed off, 8x centre sample, largest shape, lift 1.18/0.85, 32 colours, 1-px #2a1a14 outline, box downscale to the cap; then ebike_gates.clean_sprite() (Act 1 Lab-purple rim clean-up); recolour sat x0.62 val x1.06; img2img (denoise 0.55) from the picked idle render re-posed by husbandry_graze_init.py Face right in camelid_poses.py.

### hus_alpaca_idle (seed 8, raw sha256 `9c990de3404be692f6bfcba9ecd38ca6dc065abcbd82b235a8b8a1627da250ab`, GPU 1)

Prompt: one single alpaca standing still in exact side view, calm friendly face, very fluffy thick fleece all over the body and a fluffy topknot on the head, short straight spear-shaped ears, short neck, white and fawn fleece, small body, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, person, human, rider, herder, farmer, cage, fence, barn, text, several animals, group, herd, baby, blood, wound, horse, sheep, llama, deer, giraffe, saddle, 

Post: comfy_ebike.cut(): grey ground keyed off, 8x centre sample, largest shape, lift 1.18/0.85, 32 colours, 1-px #2a1a14 outline, box downscale to the cap; then ebike_gates.clean_sprite() (Act 1 Lab-purple rim clean-up); recolour sat x0.5 val x1.14

### hus_alpaca_act (seed 65, raw sha256 `af0e6bf88eb11b2680357887be0cd2ec132d1b67e930f53a7dffb1b877aedf4b`, GPU 1)

Prompt: one single alpaca in exact side view bending its neck steeply down eating, muzzle touching the ground, head far below the level of its back, very fluffy thick fleece, fluffy topknot, short straight ears, white and fawn fleece, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, person, human, rider, herder, farmer, cage, fence, barn, text, several animals, group, herd, baby, blood, wound, horse, sheep, llama, deer, giraffe, saddle, 

Post: comfy_ebike.cut(): grey ground keyed off, 8x centre sample, largest shape, lift 1.18/0.85, 32 colours, 1-px #2a1a14 outline, box downscale to the cap; then ebike_gates.clean_sprite() (Act 1 Lab-purple rim clean-up); recolour sat x0.5 val x1.14; img2img (denoise 0.5) from the picked idle render re-posed by husbandry_graze_init.py

### hus_camel_idle (seed 9, raw sha256 `56584fa372730fa4ece0ab7034157eac98acfcb58a73084f85779807c3a57783`, GPU 1)

Prompt: one single dromedary camel standing still in exact side view, calm friendly face, exactly ONE hump on the back, tan sandy coat, long curved neck, long legs, wide padded feet, small ears, no saddle no gear, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, person, human, rider, herder, farmer, cage, fence, barn, text, several animals, group, herd, baby, blood, wound, two humps, bactrian, horse, llama, saddle, blanket, bridle, rope, 

Post: comfy_ebike.cut(): grey ground keyed off, 8x centre sample, largest shape, lift 1.18/0.85, 32 colours, 1-px #2a1a14 outline, box downscale to the cap; then ebike_gates.clean_sprite() (Act 1 Lab-purple rim clean-up); mirrored to face right; recolour sat x0.7 val x1.04

### hus_camel_act (seed 9, raw sha256 `3172728a4f329e2c2ddfa6f34d09a9f2394ecaf19a2aa663ca1c1948937ba0ce`, GPU 1)

Prompt: one single dromedary camel walking in exact side view with one front leg lifted mid-step, exactly ONE hump on the back, tan sandy coat, long curved neck, long legs, no saddle no gear, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, person, human, rider, herder, farmer, cage, fence, barn, text, several animals, group, herd, baby, blood, wound, two humps, bactrian, horse, llama, saddle, blanket, bridle, rope, 

Post: comfy_ebike.cut(): grey ground keyed off, 8x centre sample, largest shape, lift 1.18/0.85, 32 colours, 1-px #2a1a14 outline, box downscale to the cap; then ebike_gates.clean_sprite() (Act 1 Lab-purple rim clean-up); mirrored to face right; recolour sat x0.7 val x1.04; Remove ground stripe in camelid_poses.py.

## Reproduce

```
python scripts/art/comfy_husbandry.py --stage <dir> --key <animal>_idle|<animal>_act --seed <seeds>   # server on GPU1 with --use-pytorch-cross-attention
python scripts/art/husbandry_graze_init.py <stage>   # after the idle picks
python scripts/art/comfy_husbandry.py --stage <dir> --key llama_act --seed <seeds> --init <dir>/llama_graze_init.png --denoise 0.55   # alpaca_act: alpaca_graze_init.png, 0.5
python scripts/art/register_art_set.py --config docs/husbandry-camelids-camels-art.picks.json --stage <dir> --finish
node scripts/generate-act1-art-registry.mjs
```
