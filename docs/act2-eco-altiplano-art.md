# Act 2 Altiplano ecology art (card #192): provenance

Every file is status **reference** (owner curation pending). The five species are **generated** with the Act 1 ComfyUI chain (sd_xl_base_1.0 + bbact1style_v2 0.6 + pixel-art-xl 1.0, prompts only, **GPU1 only**, GPU0 never used; no image of any kind reached the model; no paid call) and picked by eye from contact sheets, then given a documented species-accuracy recolour (vicuna sandy with a white bib, flamingo pale with yellow legs). The field recorder and the soil moisture sensor are hand-authored in Pillow. No people, no text. Machine-readable copy: `docs/act2-eco-altiplano-art.provenance.json`; registered in `docs/act1-art-manifest.json` with `slot` == key (`src/renderer/game/data/ecologyAndesArt.js`, texture keys `ecologyAndes.<slot>`). `tests/ecology-andes-art.test.mjs` fails if a key has no file, a wrong size cap, a non-transparent PNG, no provenance row, a sha256 that does not match, or a non-zero Act 1 gate number. A GPU event watch (nvlddmkm / WHEA-17 in the System log) ran after every image: none.

| key | origin | size | max | anchor | sha256 |
|---|---|---|---|---|---|
| `andes_vicuna` | generated | 49x62 | 64 | ground | `37727f61c325d21548cb7d6586433e0cc6dfbcabe99240216ce5dd2d7840259b` |
| `andes_llama` | generated | 34x64 | 64 | ground | `f00dc9664d86e6e1723350bcb2831bd642232e7d9532df65709ecb7cf3608917` |
| `andes_viscacha` | generated | 43x40 | 48 | ground | `1b61ade26d262700877044d20fe237d0ffeff94d6253885ee2e9889b87302e18` |
| `andes_flamingo` | generated | 33x64 | 64 | ground | `399f318c5cd39d9685b1c19fa1ed6a627e750ab0615e7059f601bf2837fb1440` |
| `andes_quenua` | generated | 56x94 | 96 | ground | `3b1bed181f588ae92ff531a266739609d288ad0c478f575e1d2054f1f6ca3f01` |
| `andes_field_recorder` | authored | 41x54 | 56 | icon | `c1002af14129ca2f3ea6de4aa57c067eea752988bf8be8b390a16fc836f6cbd4` |
| `andes_soil_sensor` | authored | 44x57 | 60 | ground | `7ac91fd411bb30eab4261c086aa809aa4ac8d5151aacbac9601699c0cdc99ce4` |

## Generated recipes

### andes_vicuna (seed 105, raw sha256 `43ba252281d2d7f90c8f566a7eee540700059d2969a6c7ec3bcd1084bb0265a9`, GPU 1)

Prompt: one single vicuna, a small slender wild camelid related to the llama and alpaca, long thin upright neck, small head with small pointed ears, light sandy beige-tan coat, fluffy white chest bib hanging down, white belly, thin legs, standing in side view, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, person, human, rider, herder, cage, fence, text, several animals, group, herd, baby, deer, fawn, gazelle, antelope, antlers, horns, horse, giraffe, red, orange, 

Post: comfy_ebike.cut(): grey ground keyed off, 8x centre sample, largest shape, lift 1.18/0.85, 32 colours, 1-px #2a1a14 outline, box downscale to the cap; then author_andes_eco.py: saturation x0.62 and value +8%: the generated coat was ginger-orange, vicuna is sandy beige; then ebike_gates.clean_sprite() (Act 1 Lab-purple rim clean-up)

### andes_llama (seed 111, raw sha256 `241f250eb26699350ee7d3c193a82d2d5c7b3eb749e3e59cff4ae17598a38ea4`, GPU 1)

Prompt: one single llama standing in side view, long neck, banana-shaped ears, woolly cream and brown patched coat, thick wool on the body, thin legs, calm face, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, person, human, rider, herder, cage, fence, text, several animals, group, herd, baby, horse, sheep, deer, giraffe, saddle, 

Post: comfy_ebike.cut(): grey ground keyed off, 8x centre sample, largest shape, lift 1.18/0.85, 32 colours, 1-px #2a1a14 outline, box downscale to the cap; then author_andes_eco.py: saturation x0.85 (kept: cream chest bib, brown patching); then ebike_gates.clean_sprite() (Act 1 Lab-purple rim clean-up)

### andes_viscacha (seed 204, raw sha256 `8d19f1818aaf5fc15e65aa568afdf9cc6d57b02ce4bb5f0bc56ad525f7b53c2b`, GPU 1)

Prompt: one single mountain viscacha sitting upright on a rock in side view, rabbit-like rodent with a long bushy curved tail, long soft grey-brown fur, pale belly, rounded head, dark eyes, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, person, human, rider, herder, cage, fence, text, several animals, group, herd, baby, rabbit ears short, squirrel, cat, dog, 

Post: comfy_ebike.cut(): grey ground keyed off, 8x centre sample, largest shape, lift 1.18/0.85, 32 colours, 1-px #2a1a14 outline, box downscale to the cap; then author_andes_eco.py: long bushy curved tail hand-painted onto the rump (ChatGPT review #290: the generated sprite had none): 3-4 px wide, separated outer contour, dark tip, canvas widened then trimmed; then ebike_gates.clean_sprite() (Act 1 Lab-purple rim clean-up)

### andes_flamingo (seed 213, raw sha256 `01fbe682749168db4c710a11ae03aa13513405cc29ea9ab67615523136d7ed4c`, GPU 1)

Prompt: one single Andean flamingo standing on its long thin yellow legs in side view, pale pink-white body, long curved S neck, bent black-tipped yellow bill, pink wing edge with a black stripe, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, person, human, rider, herder, cage, fence, text, several animals, group, herd, baby, duck, swan, heron, two birds, flock, water, 

Post: comfy_ebike.cut(): grey ground keyed off, 8x centre sample, largest shape, lift 1.18/0.85, 32 colours, 1-px #2a1a14 outline, box downscale to the cap; then author_andes_eco.py: pink body desaturated to pale (saturation x0.52, value +14%); legs and feet repainted yellow (Andean flamingo has yellow legs); bill base painted yellow; then ebike_gates.clean_sprite() (Act 1 Lab-purple rim clean-up)

### andes_quenua (seed 205, raw sha256 `3a04e640ececb1b03703852ad0ba55f06d1985e24fb276a19fba22d37fce15a5`, GPU 1)

Prompt: one single small gnarled queñua polylepis tree, twisted trunk with peeling reddish-orange papery bark in layers, spreading crown of small dull blue-green leaflets, rocky base, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, person, human, rider, herder, cage, fence, text, several animals, group, herd, baby, pine, conifer, palm, flowers, fruit, leaves green bright, 

Post: comfy_ebike.cut(): grey ground keyed off, 8x centre sample, largest shape, lift 1.18/0.85, 32 colours, 1-px #2a1a14 outline, box downscale to the cap; then author_andes_eco.py: none beyond the shared cut (twisted trunk, peeling red bark, blue-green crown); then ebike_gates.clean_sprite() (Act 1 Lab-purple rim clean-up)

## Act 1 gates

Raw output of `scripts/art/ebike_gates.py`: `docs/act2-eco-altiplano-art.gates.json` (every number 0).

## Reproduce

```
python scripts/art/comfy_andes_species.py --stage <dir> --key <species> --seed <seeds>   # server on GPU1 with --use-pytorch-cross-attention
python scripts/art/author_andes_eco.py --stage <picks dir>
python scripts/art/ebike_gates.py --files public/game/ecology-andes/*.png --json docs/act2-eco-altiplano-art.gates.json
python scripts/art/register_andes_eco.py --stage <dir>
node scripts/generate-act1-art-registry.mjs
```
