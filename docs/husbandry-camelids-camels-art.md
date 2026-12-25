# Husbandry art: camelids and camels (card #341): provenance

Husbandry art: camelids and camels (card #341). Every file is status **reference** (owner curation pending), **generated** with the Act 1 ComfyUI chain (sd_xl_base_1.0 + bbact1style_v2 0.6 + pixel-art-xl 1.0, prompts only, **GPU1 only**, GPU0 never used; no image of any kind reached the model; no paid call), picked by eye from contact sheets, cut to the Act 1 sprite style and given the documented species-accuracy post-process listed under each recipe. Idle plus one action frame per animal; no people drawn, no text; herders are role signs elsewhere. A GPU event watch (nvlddmkm / WHEA-17 in the System log) ran after every image: none. The idle and action frames of one animal come from separate generations, so coat details can differ slightly (placeholder-grade, owner curation pending).

| key | origin | size | max | anchor | sha256 |
|---|---|---|---|---|---|
| `hus_llama_idle` | generated | 50x62 | 64 | ground | `7fcd3f5c0aeb5fd47ccc40dd65ecdbc03a3a4b49e672c66c26ceea95796cf028` |
| `hus_llama_act` | generated | 52x62 | 64 | ground | `f94bc26d6c4a9bb2b689d1498f26dca947addadc82b631f4c8e9f47a068f7945` |
| `hus_alpaca_idle` | generated | 46x64 | 64 | ground | `465beed040b023b915e1f053326fa15b30f3967a1b115a2dbed45b86e2955587` |
| `hus_alpaca_act` | generated | 50x64 | 64 | ground | `fbfea936d98f23f1c7264f1d6c538ef923bf368cf2b85f0e8b1b933728953809` |
| `hus_camel_idle` | generated | 62x60 | 64 | ground | `dab513ea939052c1894e8ba32ffb42d46d176ce7bd6a41c4e5de82dd82683bdb` |
| `hus_camel_act` | generated | 62x57 | 64 | ground | `ceb822aa224bbef8165b46dbdea4bf045ad12a53cb5e905ad6f9709764a585cc` |

## Generated recipes

### hus_llama_idle (seed 9, raw sha256 `6db76d1a72deb91183204cfb45db35f045d7a997165e356e2790b6f910d618ed`, GPU 1)

Prompt: one single llama standing still in exact side view, calm friendly face, long neck, banana-shaped curved ears, woolly cream and brown patched coat, thin legs, split upper lip, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, person, human, rider, herder, farmer, cage, fence, barn, text, several animals, group, herd, baby, blood, wound, horse, sheep, deer, giraffe, saddle, 

Post: comfy_ebike.cut(): grey ground keyed off, 8x centre sample, largest shape, lift 1.18/0.85, 32 colours, 1-px #2a1a14 outline, box downscale to the cap; then ebike_gates.clean_sprite() (Act 1 Lab-purple rim clean-up); recolour sat x0.62 val x1.06

### hus_llama_act (seed 5, raw sha256 `800ec0ab408c858b2c6c49014b21683ac12ae5fd9ea0aa1e6d43b6e7cc72db13`, GPU 1)

Prompt: one single llama in exact side view with its head lowered to the ground grazing, woolly cream and brown patched coat, banana-shaped ears, thin legs, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, person, human, rider, herder, farmer, cage, fence, barn, text, several animals, group, herd, baby, blood, wound, horse, sheep, deer, giraffe, saddle, 

Post: comfy_ebike.cut(): grey ground keyed off, 8x centre sample, largest shape, lift 1.18/0.85, 32 colours, 1-px #2a1a14 outline, box downscale to the cap; then ebike_gates.clean_sprite() (Act 1 Lab-purple rim clean-up); recolour sat x0.62 val x1.0

### hus_alpaca_idle (seed 8, raw sha256 `9c990de3404be692f6bfcba9ecd38ca6dc065abcbd82b235a8b8a1627da250ab`, GPU 1)

Prompt: one single alpaca standing still in exact side view, calm friendly face, very fluffy thick fleece all over the body and a fluffy topknot on the head, short straight spear-shaped ears, short neck, white and fawn fleece, small body, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, person, human, rider, herder, farmer, cage, fence, barn, text, several animals, group, herd, baby, blood, wound, horse, sheep, llama, deer, giraffe, saddle, 

Post: comfy_ebike.cut(): grey ground keyed off, 8x centre sample, largest shape, lift 1.18/0.85, 32 colours, 1-px #2a1a14 outline, box downscale to the cap; then ebike_gates.clean_sprite() (Act 1 Lab-purple rim clean-up); recolour sat x0.5 val x1.14

### hus_alpaca_act (seed 8, raw sha256 `3c8fb2b85f19120d010a850e677e54fdc883a9e3019d96b36fecf38ec7539e79`, GPU 1)

Prompt: one single alpaca in exact side view with its head lowered to the ground grazing, very fluffy thick fleece, fluffy topknot, short straight ears, white and fawn fleece, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, person, human, rider, herder, farmer, cage, fence, barn, text, several animals, group, herd, baby, blood, wound, horse, sheep, llama, deer, giraffe, saddle, 

Post: comfy_ebike.cut(): grey ground keyed off, 8x centre sample, largest shape, lift 1.18/0.85, 32 colours, 1-px #2a1a14 outline, box downscale to the cap; then ebike_gates.clean_sprite() (Act 1 Lab-purple rim clean-up); recolour sat x0.5 val x1.14

### hus_camel_idle (seed 9, raw sha256 `56584fa372730fa4ece0ab7034157eac98acfcb58a73084f85779807c3a57783`, GPU 1)

Prompt: one single dromedary camel standing still in exact side view, calm friendly face, exactly ONE hump on the back, tan sandy coat, long curved neck, long legs, wide padded feet, small ears, no saddle no gear, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, person, human, rider, herder, farmer, cage, fence, barn, text, several animals, group, herd, baby, blood, wound, two humps, bactrian, horse, llama, saddle, blanket, bridle, rope, 

Post: comfy_ebike.cut(): grey ground keyed off, 8x centre sample, largest shape, lift 1.18/0.85, 32 colours, 1-px #2a1a14 outline, box downscale to the cap; then ebike_gates.clean_sprite() (Act 1 Lab-purple rim clean-up); mirrored to face right; recolour sat x0.7 val x1.04

### hus_camel_act (seed 9, raw sha256 `3172728a4f329e2c2ddfa6f34d09a9f2394ecaf19a2aa663ca1c1948937ba0ce`, GPU 1)

Prompt: one single dromedary camel walking in exact side view with one front leg lifted mid-step, exactly ONE hump on the back, tan sandy coat, long curved neck, long legs, no saddle no gear, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, person, human, rider, herder, farmer, cage, fence, barn, text, several animals, group, herd, baby, blood, wound, two humps, bactrian, horse, llama, saddle, blanket, bridle, rope, 

Post: comfy_ebike.cut(): grey ground keyed off, 8x centre sample, largest shape, lift 1.18/0.85, 32 colours, 1-px #2a1a14 outline, box downscale to the cap; then ebike_gates.clean_sprite() (Act 1 Lab-purple rim clean-up); mirrored to face right; recolour sat x0.7 val x1.04

## Reproduce

```
python scripts/art/comfy_husbandry.py --stage <dir> --key <animal>_idle|<animal>_act --seed <seeds>   # server on GPU1 with --use-pytorch-cross-attention
python scripts/art/register_art_set.py --config docs/husbandry-camelids-camels-art.picks.json --stage <dir> --finish
node scripts/generate-act1-art-registry.mjs
```
