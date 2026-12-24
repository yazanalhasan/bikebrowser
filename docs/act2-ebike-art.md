# Act 2 Build 2 (e-bike) art: provenance

Every file below is status **reference** (owner curation pending). Machine-readable copy: `docs/act2-ebike-art.provenance.json`; registered in `docs/act1-art-manifest.json` with `slot` == contract key (`src/renderer/game/data/ebikeArt.js`). A test (`tests/ebike-art.test.mjs`) fails if a contract key has no file, a wrong size, a non-transparent PNG, no provenance row or a sha256 that does not match.

Generated on 2026-12-24 with the local ComfyUI (`C:\AI\ComfyUI`, `--use-pytorch-cross-attention`) pinned to **GPU1 only** (`CUDA_VISIBLE_DEVICES=1`); GPU0 was never used. Recipe: sd_xl_base_1.0 + bbact1style_v2 (0.6) + pixel-art-xl (1.0) + sdxl_vae, dpmpp_2m/karras, 30 steps, cfg 7, 1024x1024, prompts only (no init image).

| key | origin | size | max | seed | sha256 | notes |
|---|---|---|---|---|---|---|
| `ebike_frame` | generated | 160x140 | 160 | 2112 | `14db0ba6e597a2e576d7697b4bf88d072136b4e716981a266903162084631bda` | Act 1 Zuzu bike lightly re-drawn (img2img 0.3): bare, plain wheels; faces right in 3/4 view; spokes read dark purple |
| `ebike_motor_hub` | authored | 59x59 | 64 | - | `5cc0b899f274b5190b1510d01c3b6e162f63a385a14d43f56a9fb4822307308b` |  |
| `ebike_battery_pack` | generated | 62x58 | 64 | 22 | `198efd3b925bcb223b205e4cfc6e2312d06c0a664df4a28f15740540babfd984` | lamps are lit green dots on the side, not four unlit lamps; strap loop at one end |
| `ebike_controller` | authored | 46x33 | 48 | - | `ab3b72a287626e8a3c8f85306751ba22a70f95222397a2fadceb2cafca9b4aa9` |  |
| `ebike_charger` | generated | 54x56 | 56 | 43 | `f003c2e7d222643e938fa09af74dac5d8611b916ce44a70a4cc8a96142224d66` | cable coiled below the box; one lamp window (blank) |
| `ebike_display` | authored | 37x30 | 40 | - | `79a6075fcab38889ee69733ba8e4f32a6d7aa8c3ca1433bff5e7aebf7bcb1a0e` |  |
| `ebike_wiring_loom` | generated | 36x45 | 64 | 2302 | `337a77db38309d643f63226b543067924fd4c14d61c7f6fb3039e3849f9c6a34` | coil is copper/red cable, not strictly red and black; connectors small |
| `ebike_workbench_overlay` | generated | 176x124 | 192 | 2004 | `83f7befee2fa961380bb24ad6115941dc4c8830783382a3debea0627fc1e11ed` | bench with e-bike parts, tools and a cable coil; no bike-stand clamp or pegboard rack |
| `ebike_complete_side` | generated | 192x168 | 192 | 2222 | `4157682cb395fda1ce81d52985b9e5e3514f4c6cc56011e8c970c04f4be5bc61` | Act 1 Zuzu bike + plain battery box, hub-motor disc, controller and display collage re-drawn (img2img 0.42); spokes read dark purple; small controller blob near the seat tube |
| `icon_battery_full` | authored | 32x32 | 32 | - | `c9b17fd128d2b1ef33fb6ef01eb523009b56401c789df1e835555e60195189c0` |  |
| `icon_battery_mid` | authored | 32x32 | 32 | - | `943a0fc6e26fa419c6ec8b1eb142f0e9ad8166d502e5ac1020d021ee3046f98c` |  |
| `icon_battery_low` | authored | 32x32 | 32 | - | `d867803c61b80450711d7b212b8ba60452dbc4cefed6caac9c6e816681bc6c57` |  |
| `icon_charge` | authored | 32x32 | 32 | - | `49b0e7469d1514bbdcc155625e623a4cf6bafdd2d5fc3f7984fe758c34fe2d4a` |  |
| `icon_range` | authored | 32x32 | 32 | - | `8e6cd1c9c5bcdad0cd810d8ca1fb3e471781df2357e8839da16f72c6515089a6` |  |
| `icon_motor_temp` | authored | 32x32 | 32 | - | `1d28f4efc3f9a10be70acc85074585de33ebcbd0932370a1e60065768798ff11` |  |

## Generated prompts

### ebike_frame (seed 2112, raw sha256 `7029e8666f117620cfa939a7c9108dc49a209bd8332c2628045655f615a441eb`, GPU 1)

Mode: img2img, denoise: 0.3

Init image: Act 1 sprite props/zuzu_bike.png enlarged 10x nearest on flat grey; init sha256 ea98438cd7681f0f0d4c67a0a2c42117f1a45c3cd8955d1a612996aaf0ab3d2e

Prompt: a kid-size olive green bicycle, side view facing right, bare frame and fork with plain black tyres, bright rim highlights, bright purple wheel spokes, brown saddle and grips, no motor, no battery, no cables, pixel art game sprite, 16-bit SNES era, rich shading with many tones, soft light from the top left, dark warm brown outline, detailed texture

Negative: text, letters, numbers, logo, brand name, watermark, person, hand, rider, photo, realistic, blurry, background scenery, floor, cropped, 

### ebike_battery_pack (seed 22, raw sha256 `80529c1b86b3d8839f44ba07b68310b27ce8bb83f6756edc5eaeff2e70cf1eeb`, GPU 1)

Mode: txt2img, denoise: 1.0

Init image: None

Prompt: one long slim lithium battery pack for an electric bicycle, a solid rectangular block of dark blue-grey plastic with rounded corners, a black carry handle loop on top, a metal key lock and bright gold metal contact pins on one end, a thin strip of tiny green light dots along the side, plain featureless case, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, warm workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, handheld game console, phone, remote control, screen, buttons, d-pad, 

### ebike_charger (seed 43, raw sha256 `42f7dd8791229a3a81d15f3574918b1686fbc6e154b1704a9ad1bd3aaf800cc8`, GPU 1)

Mode: txt2img, denoise: 1.0

Init image: None

Prompt: one battery charger brick, boxy charcoal grey plastic case with a green glowing status light, a coiled black cable ending in a round barrel plug, and a two-pin wall plug on the other cable, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, game console, buttons, d-pad, screen, 

### ebike_wiring_loom (seed 2302, raw sha256 `c133b4a1f119c6d4a7fcf01e98a207e65ae3416f35995be5dd2efee3823895c8`, GPU 1)

Mode: img2img, denoise: 0.6

Init image: Act 1 sprite items/wire_spool.png enlarged 8x nearest on flat grey; init sha256 670cf4c7e594c955c43fbfbfd93a0f154a44b269b8cc18d7faccc5ef5ef8127e

Prompt: a neat coil of thick red and black power cable bound with a tie, with a plug connector on each end, copper tips, pixel art game sprite, 16-bit SNES era, rich shading with many tones, soft light from the top left, dark warm brown outline, detailed texture

Negative: text, letters, numbers, logo, brand name, watermark, person, hand, rider, photo, realistic, blurry, background scenery, floor, cropped, 

### ebike_workbench_overlay (seed 2004, raw sha256 `272e4148cf709ef7def88500bbd8c1a655d17a4b15011a41561aef5d874a8cc1`, GPU 1)

Mode: img2img, denoise: 0.6

Init image: Act 1 sprite props/workbench.png enlarged 11x nearest on flat grey with e-bike part collage (bench); init sha256 b83011d5524d694e7dfedb5aa94040c1a373ccd864054a4b68a683caa68dc772

Prompt: a sturdy wooden e-bike assembly workbench seen from the front, wood grain, on top a blue-grey lithium battery pack, a small silver motor controller box, a yellow multimeter with two probe leads, a coil of red and black cable, a charger with a green light, spanners and pliers and a parts tray of screws, drawers below, pixel art game sprite, 16-bit SNES era, rich shading with many tones, soft light from the top left, dark warm brown outline, detailed texture

Negative: text, letters, numbers, logo, brand name, watermark, person, hand, rider, photo, realistic, blurry, background scenery, floor, cropped, 

### ebike_complete_side (seed 2222, raw sha256 `76585b3f79438607ce5fba1c37e727c79529294ed273c3a0d453fde3f1fab322`, GPU 1)

Mode: img2img, denoise: 0.42

Init image: Act 1 sprite props/zuzu_bike.png enlarged 12x nearest on flat grey with e-bike part collage (hero); init sha256 7345895683812bcd086d5c5ff9439fd16c8a4b63b24f1caa70c960054bf236b7

Prompt: a kid-size olive green electric bicycle, side view facing right, black tyres with tread, purple wheel spokes, a large dark hub motor in the rear wheel, a blue-grey battery pack on the down tube, a small silver controller box, a small display on the handlebar, thin cables, brown saddle, bright purple wheel spokes, pixel art game sprite, 16-bit SNES era, rich shading with many tones, soft light from the top left, dark warm brown outline, detailed texture

Negative: text, letters, numbers, logo, brand name, watermark, person, hand, rider, photo, realistic, blurry, background scenery, floor, cropped, 

## Authored

`ebike_motor_hub`, `ebike_display`, `ebike_controller` and the six `icon_*` files are painted by `scripts/art/author_ebike.py` (deterministic Pillow, the same method as the Act 1 HUD icons). SDXL drew games consoles for controller/display and printed letter-like glyphs on screens, so those were authored.

## img2img from Act 1

`ebike_frame`, `ebike_complete_side`, `ebike_wiring_loom` and `ebike_workbench_overlay` are img2img (low denoise) from the real Act 1 sprites (workbench, Zuzu bike, wire spool) with the e-bike parts pasted on as a collage, then palette-snapped to the 64 colours of the Act 1 props. The earlier txt2img and flat-painted versions were below the Act 1 bar and were replaced. Zuzu purple is restored on the spokes (see `post`).

## Reproduce

```
python scripts/art/comfy_ebike.py --stage <dir> --key <key> --pick <seed> --write
python scripts/art/comfy_ebike_i2i.py --stage <dir> --key <key> --pick <seed> --denoise <d> --write
python scripts/art/author_ebike.py
python scripts/art/register_ebike_art.py --stage <dir>
node scripts/generate-act1-art-registry.mjs
```

## Test fail-before / pass-after (2026-12-24)

Mutations run against `tests/ebike-art.test.mjs`, each restored afterwards: flipping one byte of `ebike_frame.png` fails with "ebike_frame: sha256 differs from provenance"; moving `icon_range.png` away fails with "icon_range.png missing"; replacing `icon_charge.png` with a 40x32 image fails (sha256 / 32x32 check). Restored tree: 3/3 pass.
