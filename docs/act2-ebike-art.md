# Act 2 Build 2 (e-bike) art: provenance

Every file below is status **reference** (owner curation pending). Machine-readable copy: `docs/act2-ebike-art.provenance.json`; registered in `docs/act1-art-manifest.json` with `slot` == contract key (`src/renderer/game/data/ebikeArt.js`). A test (`tests/ebike-art.test.mjs`) fails if a contract key has no file, a wrong size, a non-transparent PNG, no provenance row or a sha256 that does not match.

Generated on 2026-12-24 with the local ComfyUI (`C:\AI\ComfyUI`, `--use-pytorch-cross-attention`) pinned to **GPU1 only** (`CUDA_VISIBLE_DEVICES=1`); GPU0 was never used. Recipe: sd_xl_base_1.0 + bbact1style_v2 (0.6) + pixel-art-xl (1.0) + sdxl_vae, dpmpp_2m/karras, 30 steps, cfg 7, 1024x1024, prompts only (no init image).

| key | origin | size | max | seed | sha256 | notes |
|---|---|---|---|---|---|---|
| `ebike_frame` | authored | 144x77 | 160 | - | `4daf9be3da638112cb959c66205c6a5e72c83dab361da20687325588006942f2` |  |
| `ebike_motor_hub` | authored | 59x59 | 64 | - | `5cc0b899f274b5190b1510d01c3b6e162f63a385a14d43f56a9fb4822307308b` |  |
| `ebike_battery_pack` | generated | 62x58 | 64 | 22 | `198efd3b925bcb223b205e4cfc6e2312d06c0a664df4a28f15740540babfd984` | lamps are lit green dots on the side, not four unlit lamps; strap loop at one end |
| `ebike_controller` | authored | 46x33 | 48 | - | `ab3b72a287626e8a3c8f85306751ba22a70f95222397a2fadceb2cafca9b4aa9` |  |
| `ebike_charger` | generated | 54x56 | 56 | 43 | `f003c2e7d222643e938fa09af74dac5d8611b916ce44a70a4cc8a96142224d66` | cable coiled below the box; one lamp window (blank) |
| `ebike_display` | authored | 37x30 | 40 | - | `79a6075fcab38889ee69733ba8e4f32a6d7aa8c3ca1433bff5e7aebf7bcb1a0e` |  |
| `ebike_wiring_loom` | generated | 64x41 | 64 | 54 | `5508dc449a7e21c742f26182e19bc23590ac1c24c5195e6f07675593ba01d49d` | coil is red and teal, not red and black |
| `ebike_workbench_overlay` | generated | 92x70 | 192 | 61 | `193ff43a154948d46fdcfdef36b948d8d966ff1e1d1205b0e779e41d665ab8ff` | bench with tools, multimeter-style box and a parts row; no bike-stand clamp or pegboard rack |
| `ebike_complete_side` | authored | 144x82 | 192 | - | `4261612713c1c826ed386f01fdd144fbfb81dd0f6716d459db1f0cd9f360cc44` | battery on the down tube is the generated battery sprite; controller is a plain box on the seat tube |
| `icon_battery_full` | authored | 32x32 | 32 | - | `c9b17fd128d2b1ef33fb6ef01eb523009b56401c789df1e835555e60195189c0` |  |
| `icon_battery_mid` | authored | 32x32 | 32 | - | `943a0fc6e26fa419c6ec8b1eb142f0e9ad8166d502e5ac1020d021ee3046f98c` |  |
| `icon_battery_low` | authored | 32x32 | 32 | - | `d867803c61b80450711d7b212b8ba60452dbc4cefed6caac9c6e816681bc6c57` |  |
| `icon_charge` | authored | 32x32 | 32 | - | `49b0e7469d1514bbdcc155625e623a4cf6bafdd2d5fc3f7984fe758c34fe2d4a` |  |
| `icon_range` | authored | 32x32 | 32 | - | `8e6cd1c9c5bcdad0cd810d8ca1fb3e471781df2357e8839da16f72c6515089a6` |  |
| `icon_motor_temp` | authored | 32x32 | 32 | - | `1d28f4efc3f9a10be70acc85074585de33ebcbd0932370a1e60065768798ff11` |  |

## Generated prompts

### ebike_battery_pack (seed 22, raw sha256 `80529c1b86b3d8839f44ba07b68310b27ce8bb83f6756edc5eaeff2e70cf1eeb`, GPU 1)

Prompt: one long slim lithium battery pack for an electric bicycle, a solid rectangular block of dark blue-grey plastic with rounded corners, a black carry handle loop on top, a metal key lock and bright gold metal contact pins on one end, a thin strip of tiny green light dots along the side, plain featureless case, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, warm workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, handheld game console, phone, remote control, screen, buttons, d-pad, 

### ebike_charger (seed 43, raw sha256 `42f7dd8791229a3a81d15f3574918b1686fbc6e154b1704a9ad1bd3aaf800cc8`, GPU 1)

Prompt: one battery charger brick, boxy charcoal grey plastic case with a green glowing status light, a coiled black cable ending in a round barrel plug, and a two-pin wall plug on the other cable, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, game console, buttons, d-pad, screen, 

### ebike_wiring_loom (seed 54, raw sha256 `bd83157dc97c5fef519a770bb0b818f7dfe8bca82ba73a0ac86255915aadc1a5`, GPU 1)

Prompt: one neat coiled bundle of insulated wires, red black blue yellow and green, wrapped with black tape, with small plastic plug connectors at both ends, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, 

### ebike_workbench_overlay (seed 61, raw sha256 `49e4442db08d5bc7c70ffa2d760506b5acb9ec50d183a3fad556466173b80620`, GPU 1)

Prompt: a sturdy wooden workbench seen from the front, tidy top with a few hand tools, a screwdriver, pliers, a multimeter with two probes and a small parts tray, an empty clear space in the middle of the bench top, drawers underneath, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, 

## Authored

`ebike_frame`, `ebike_motor_hub`, `ebike_display`, `ebike_controller`, `ebike_complete_side` and the six `icon_*` files are painted by `scripts/art/author_ebike.py` (deterministic Pillow, the same method as the Act 1 HUD icons). SDXL kept returning a whole bicycle or a games console for "frame", "controller" and "display", and printed letter-like glyphs on screens, so those were authored. The hero reuses the generated battery sprite.

## Reproduce

```
python scripts/art/comfy_ebike.py --stage <dir> --key <key> --pick <seed> --write
python scripts/art/author_ebike.py
python scripts/art/register_ebike_art.py --stage <dir>
node scripts/generate-act1-art-registry.mjs
```
