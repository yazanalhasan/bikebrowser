# Husbandry art: cat and guinea pig (card #342): provenance

Husbandry art: cat and guinea pig (card #342). Every file is status **reference** (owner curation pending), **generated** with the Act 1 ComfyUI chain (sd_xl_base_1.0 + bbact1style_v2 0.6 + pixel-art-xl 1.0, prompts only, **GPU1 only**, GPU0 never used; no image of any kind reached the model; no paid call), picked by eye from contact sheets, cut to the Act 1 sprite style and given the documented species-accuracy post-process listed under each recipe. Idle plus one action frame per animal; no people drawn, no text; herders are role signs elsewhere. A GPU event watch (nvlddmkm / WHEA-17 in the System log) ran after every image: none. The idle and action frames of one animal come from separate generations, so coat details can differ slightly (placeholder-grade, owner curation pending).

| key | origin | size | max | anchor | sha256 |
|---|---|---|---|---|---|
| `hus_cat_idle` | generated | 40x40 | 40 | ground | `45690b7c42e14ca0014466984a590a435ff1f1103f54bff0a62dd38fd408d3ca` |
| `hus_cat_act` | generated | 39x25 | 40 | ground | `162a8485a3bb86b8c871b3b48b5cc4a9cfd8bf53d2531ea65d00e4c7a37f4f3e` |
| `hus_guineapig_idle` | generated | 30x21 | 32 | ground | `946c8a8cea4efc9aef33b54b665e5d16cf243f7bffc1b3bf92dce619ba511e6b` |
| `hus_guineapig_act` | generated | 32x25 | 32 | ground | `ee507378adb32042ae1d8dcd53cbdfcc713dee63dc8b2b9c0efc190c3dd0c89c` |

## Generated recipes

### hus_cat_idle (seed 10, raw sha256 `d90b23cfd377465ab6f6d213c5b9858909f929058718f62fe576d692bc86d7a1`, GPU 1)

Prompt: one single house cat sitting upright in side view with tail curled around its feet, orange tabby stripes, white chest, pointed ears, calm friendly face, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, person, human, rider, herder, farmer, cage, fence, barn, text, several animals, group, herd, baby, blood, wound, dog, lion, tiger, kitten, blood, 

Post: comfy_ebike.cut(): grey ground keyed off, 8x centre sample, largest shape, lift 1.18/0.85, 32 colours, 1-px #2a1a14 outline, box downscale to the cap; then ebike_gates.clean_sprite() (Act 1 Lab-purple rim clean-up); mirrored to face right

### hus_cat_act (seed 7, raw sha256 `783fdaf1bc9bd2d7fbca3cbf2b5c0b58a4ee639c27582cd7be56675638d3822c`, GPU 1)

Prompt: one single house cat in side view walking with its tail held high, orange tabby stripes, white chest, pointed ears, relaxed face, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, person, human, rider, herder, farmer, cage, fence, barn, text, several animals, group, herd, baby, blood, wound, dog, lion, tiger, kitten, blood, 

Post: comfy_ebike.cut(): grey ground keyed off, 8x centre sample, largest shape, lift 1.18/0.85, 32 colours, 1-px #2a1a14 outline, box downscale to the cap; then ebike_gates.clean_sprite() (Act 1 Lab-purple rim clean-up); mirrored to face right

### hus_guineapig_idle (seed 9, raw sha256 `5690a94272b7c6320044c69af2fc923bb7e72198f77f6500bca9ec132d60a7f4`, GPU 1)

Prompt: one single guinea pig sitting in side view, round chunky body with no tail, short rounded ears, small round face, short legs, brown white and orange patched short fur, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, person, human, rider, herder, farmer, cage, fence, barn, text, several animals, group, herd, baby, blood, wound, rabbit, hamster, rat, mouse, tail, long ears, cage, 

Post: comfy_ebike.cut(): grey ground keyed off, 8x centre sample, largest shape, lift 1.18/0.85, 32 colours, 1-px #2a1a14 outline, box downscale to the cap; then ebike_gates.clean_sprite() (Act 1 Lab-purple rim clean-up)

### hus_guineapig_act (seed 5, raw sha256 `733f3192dd4e0014b4c2958311e40fbd2201f989b0c388b429b041695648ecf6`, GPU 1)

Prompt: one single guinea pig in side view nibbling a green leaf held in its front paws, round chunky body with no tail, short rounded ears, brown white and orange patched short fur, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, person, human, rider, herder, farmer, cage, fence, barn, text, several animals, group, herd, baby, blood, wound, rabbit, hamster, rat, mouse, tail, long ears, cage, 

Post: comfy_ebike.cut(): grey ground keyed off, 8x centre sample, largest shape, lift 1.18/0.85, 32 colours, 1-px #2a1a14 outline, box downscale to the cap; then ebike_gates.clean_sprite() (Act 1 Lab-purple rim clean-up); mirrored to face right

## Reproduce

```
python scripts/art/comfy_husbandry.py --stage <dir> --key <animal>_idle|<animal>_act --seed <seeds>   # server on GPU1 with --use-pytorch-cross-attention
python scripts/art/register_art_set.py --config docs/husbandry-small-animals-art.picks.json --stage <dir> --finish
node scripts/generate-act1-art-registry.mjs
```
