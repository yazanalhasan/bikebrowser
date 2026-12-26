# Husbandry art: cat and guinea pig (card #342): provenance

The paired hus_cat frames use shortened-neck Blender pose references, ComfyUI with the Act 1 LoRAs and ControlNet union, Krita cleanup and Aseprite hard-alpha finishing. The guinea pig pair remains the finish target. All assets have reference status pending curation.

| key | origin | size | max | anchor | sha256 |
|---|---|---|---|---|---|
| `hus_cat_idle` | generated | 38x40 | 40 | ground | `2514532d8dafc6b62750ff220979b5fcbece000a6505db9544a7e13d1c53a94c` |
| `hus_cat_act` | generated | 37x34 | 40 | ground | `034dd8935396506c07741f92cf4b4523836fc3fed4dc10068a4b885e95d6a06f` |
| `hus_guineapig_idle` | generated | 30x21 | 32 | ground | `946c8a8cea4efc9aef33b54b665e5d16cf243f7bffc1b3bf92dce619ba511e6b` |
| `hus_guineapig_act` | generated | 32x25 | 32 | ground | `ee507378adb32042ae1d8dcd53cbdfcc713dee63dc8b2b9c0efc190c3dd0c89c` |

## Generated recipes

### hus_cat_idle (seed 72523, raw sha256 `bb3539fa3ec68e1e1d722e5314cce47555341db807d945f1eccc92773fcca439`, GPU 1)

Prompt: one single house cat sitting upright in side view with tail curled around its feet, orange tabby stripes, white chest, pointed ears, calm friendly face, exact right-facing side profile, one visible eye, short natural neck, compact readable silhouette, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, person, human, rider, herder, farmer, cage, fence, barn, text, several animals, group, herd, baby, blood, wound, dog, lion, tiger, kitten, blood, front view, facing camera, two visible eyes, long neck,

Post: Selected after ControlNet pose paint; exported through Krita, then hard alpha and solid #2a1a14 silhouette outline in Aseprite; grey floor keyed out (paint_finish.lua ground=6d534f floor_y=31).

### hus_cat_act (seed 72533, raw sha256 `2c722cfb6ba44c46729d1f9a10cf589a599f1072af7827de5150444f6c536e77`, GPU 1)

Prompt: one single house cat in side view walking with its tail held high, orange tabby stripes, white chest, pointed ears, relaxed face, exact right-facing side profile, one visible eye, short natural neck, compact readable silhouette, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, person, human, rider, herder, farmer, cage, fence, barn, text, several animals, group, herd, baby, blood, wound, dog, lion, tiger, kitten, blood, front view, facing camera, two visible eyes, long neck,

Post: Selected after ControlNet pose paint; exported through Krita, then hard alpha and solid #2a1a14 silhouette outline in Aseprite.

### hus_guineapig_idle (seed 9, raw sha256 `5690a94272b7c6320044c69af2fc923bb7e72198f77f6500bca9ec132d60a7f4`, GPU 1)

Prompt: one single guinea pig sitting in side view, round chunky body with no tail, short rounded ears, small round face, short legs, brown white and orange patched short fur, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, person, human, rider, herder, farmer, cage, fence, barn, text, several animals, group, herd, baby, blood, wound, rabbit, hamster, rat, mouse, tail, long ears, cage,

Post: comfy_ebike.cut(): grey ground keyed off, 8x centre sample, largest shape, lift 1.18/0.85, 32 colours, 1-px #2a1a14 outline, box downscale to the cap; then ebike_gates.clean_sprite() (Act 1 Lab-purple rim clean-up)

### hus_guineapig_act (seed 5, raw sha256 `733f3192dd4e0014b4c2958311e40fbd2201f989b0c388b429b041695648ecf6`, GPU 1)

Prompt: one single guinea pig in side view nibbling a green leaf held in its front paws, round chunky body with no tail, short rounded ears, brown white and orange patched short fur, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, person, human, rider, herder, farmer, cage, fence, barn, text, several animals, group, herd, baby, blood, wound, rabbit, hamster, rat, mouse, tail, long ears, cage,

Post: mirrored to face right; comfy_ebike.cut(): grey ground keyed off, 8x centre sample, largest shape, lift 1.18/0.85, 32 colours, 1-px #2a1a14 outline, box downscale to the cap; then ebike_gates.clean_sprite() (Act 1 Lab-purple rim clean-up)

## Reproduce

```
python scripts/art/poses_small_animals/export.py
python scripts/art/comfy_small_animals_control.py --stage <stage> --key cat_idle --reference <stage>/hus_cat_idle.png --seed 72523
python scripts/art/comfy_small_animals_control.py --stage <stage> --key cat_act --reference <stage>/hus_cat_act.png --seed 72533
python scripts/art/register_art_set.py --config docs/husbandry-small-animals-art.picks.json --stage <dir> --finish
node scripts/generate-act1-art-registry.mjs
```
