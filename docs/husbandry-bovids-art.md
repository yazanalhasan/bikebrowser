# Husbandry art: cattle, zebu and water buffalo (card #339): provenance

Husbandry art: cattle, zebu and water buffalo (card #339). Every file is status **reference** (owner curation pending), **generated** with the Act 1 ComfyUI chain (sd_xl_base_1.0 + bbact1style_v2 0.6 + pixel-art-xl 1.0, prompts only, **GPU1 only**, GPU0 never used; no image of any kind reached the model; no paid call), picked by eye from contact sheets, cut to the Act 1 sprite style and given the documented species-accuracy post-process listed under each recipe. Idle plus one action frame per animal; no people drawn, no text; herders are role signs elsewhere. A GPU event watch (nvlddmkm / WHEA-17 in the System log) ran after every image: none. The idle and action frames of one animal come from separate generations, so coat details can differ slightly (placeholder-grade, owner curation pending).

| key | origin | size | max | anchor | sha256 |
|---|---|---|---|---|---|
| `hus_cattle_idle` | generated | 70x64 | 72 | ground | `8bb489dc39173d59fbc31f5b6f69d7689851de3f27382356fba4c604dd632c9d` |
| `hus_cattle_act` | generated | 70x59 | 72 | ground | `9cea3d895a7139e2382236646fd91a123257864f5b27bdfb54cfdce2d05c73ce` |
| `hus_zebu_idle` | generated | 65x57 | 72 | ground | `bcc9bf2fbb59d4b9325f74be618305cdfa706f953bd1328e011cb1fe1fb5bcd8` |
| `hus_zebu_act` | generated | 65x57 | 72 | ground | `18628bbd617ac3c0bd47f09440c00096b40c8270280f7ccedfe975d49b5147c0` |
| `hus_buffalo_idle` | generated | 70x59 | 76 | ground | `5cd6a7053fe24f78fca1e11557cdf56567d5a02695d9a7d58767c85f83ed9db2` |
| `hus_buffalo_act` | generated | 70x59 | 76 | ground | `916e10d7c6dfe328bf64f62bfb8e011157834795c0cf1ce7e510faeea0585f4a` |

## Generated recipes

### hus_cattle_idle (seed 8, raw sha256 `afb2542284cbb386e15a5b21fc1b01c7a21bb509dd34ccfb5df1a547e9127a19`, GPU 1)

Prompt: one single dairy cow standing still in exact side view, calm friendly face, black and white patches, pink nose, small horns, hanging tail with a tuft, no hump on the back, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, person, human, rider, herder, farmer, cage, fence, barn, text, several animals, group, herd, baby, blood, wound, bull, hump, buffalo, horse, ring, 

Post: comfy_ebike.cut(): grey ground keyed off, 8x centre sample, largest shape, lift 1.18/0.85, 32 colours, 1-px #2a1a14 outline, box downscale to the cap; then ebike_gates.clean_sprite() (Act 1 Lab-purple rim clean-up)

### hus_cattle_act (seed 7, raw sha256 `47f343e016144f893e2631a525ee1286451cab0da98becb9600a84d5eac01c0e`, GPU 1)

Prompt: one single dairy cow in exact side view with its head lowered to the ground grazing, black and white patches, pink nose, small horns, no hump on the back, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, person, human, rider, herder, farmer, cage, fence, barn, text, several animals, group, herd, baby, blood, wound, bull, hump, buffalo, horse, ring, 

Post: comfy_ebike.cut(): grey ground keyed off, 8x centre sample, largest shape, lift 1.18/0.85, 32 colours, 1-px #2a1a14 outline, box downscale to the cap; then ebike_gates.clean_sprite() (Act 1 Lab-purple rim clean-up); mirrored to face right; Match grazing shoulder height to the standing cow in bovid_poses.py.

### hus_zebu_idle (seed 25, raw sha256 `d358a2e9f0faa49bde78f7a47f596f2b86dc3df43fd29d04af84cb65384bcb07`, GPU 1)

Prompt: one single Brahman zebu cow, a sturdy cow with four strong legs and a big rounded hump over the shoulders standing still in exact side view, calm friendly face, long drooping ears, loose skin under the neck, reddish-brown coat with a paler face, whole body visible, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, person, human, rider, herder, farmer, cage, fence, barn, text, several animals, group, herd, baby, blood, wound, buffalo, bison, horse, ring, spotted, grey coat, thin, skeleton, fragment, head only, front view, tree, 

Post: comfy_ebike.cut(): grey ground keyed off, 8x centre sample, largest shape, lift 1.18/0.85, 32 colours, 1-px #2a1a14 outline, box downscale to the cap; then ebike_gates.clean_sprite() (Act 1 Lab-purple rim clean-up); mirrored to face right; shoulder hump hand-painted on (the generated cow had none), re-outlined; Scale the original zebu to herd proportions in bovid_poses.py.

### hus_zebu_act (seed 25, raw sha256 `3a94c14287a9cdc05799d5607aa08a84af99315e288b14b9f5c1e09142b51190`, GPU 1)

Prompt: one single Brahman zebu cow, a sturdy cow with four strong legs and a big rounded hump over the shoulders walking in exact side view with one front leg lifted mid-step, long drooping ears, reddish-brown coat with a paler face, whole body visible, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, person, human, rider, herder, farmer, cage, fence, barn, text, several animals, group, herd, baby, blood, wound, buffalo, bison, horse, ring, spotted, grey coat, thin, skeleton, fragment, head only, front view, tree, 

Post: comfy_ebike.cut(): grey ground keyed off, 8x centre sample, largest shape, lift 1.18/0.85, 32 colours, 1-px #2a1a14 outline, box downscale to the cap; then ebike_gates.clean_sprite() (Act 1 Lab-purple rim clean-up); shoulder hump hand-painted on (the generated cow had none), re-outlined; Walking pose rearticulated from final idle coat and hump by bovid_poses.py. Earlier walking candidate superseded.

### hus_buffalo_idle (seed 15, raw sha256 `f98ecb068c57cabbc90cf8a3dbb689b020320a7d01f0d86b625b62ae67ad6a60`, GPU 1)

Prompt: one single water buffalo standing still in exact side view, calm friendly face, dark grey-black bulky body, sparse hair, long swept-back crescent horns, a clearly visible simple red rope halter around the muzzle and head with a loose rope hanging down, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, person, human, rider, herder, farmer, cage, fence, barn, text, several animals, group, herd, baby, blood, wound, bison, cow with spots, hump, nose ring, ring, chain, 

Post: comfy_ebike.cut(): grey ground keyed off, 8x centre sample, largest shape, lift 1.18/0.85, 32 colours, 1-px #2a1a14 outline, box downscale to the cap; then ebike_gates.clean_sprite() (Act 1 Lab-purple rim clean-up); mirrored to face right; red horn/eye pixels recoloured dark horn grey; plain red rope halter band and a loose lead rope painted on the muzzle (the generated halter was not legible)

### hus_buffalo_act (seed 15, raw sha256 `18fe759a50367ecb966bd6b54d93440679f6a4723a26602c5df22f4320201982`, GPU 1)

Prompt: one single water buffalo walking in exact side view with one front leg lifted mid-step, dark grey-black bulky body, long swept-back crescent horns, a clearly visible simple red rope halter around the muzzle and head with a loose rope hanging down, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, person, human, rider, herder, farmer, cage, fence, barn, text, several animals, group, herd, baby, blood, wound, bison, cow with spots, hump, nose ring, ring, chain, 

Post: comfy_ebike.cut(): grey ground keyed off, 8x centre sample, largest shape, lift 1.18/0.85, 32 colours, 1-px #2a1a14 outline, box downscale to the cap; then ebike_gates.clean_sprite() (Act 1 Lab-purple rim clean-up); mirrored to face right; red horn/eye pixels recoloured dark horn grey; plain red rope halter band and a loose lead rope painted on the muzzle (the generated halter was not legible); Walking pose rearticulated from final idle horns and halter by bovid_poses.py. Earlier walking candidate superseded.

## Reproduce

```
python scripts/art/comfy_husbandry.py --stage <dir> --key <animal>_idle|<animal>_act --seed <seeds>   # server on GPU1 with --use-pytorch-cross-attention
python scripts/art/register_art_set.py --config docs/husbandry-bovids-art.picks.json --stage <dir> --finish
node scripts/generate-act1-art-registry.mjs
```
