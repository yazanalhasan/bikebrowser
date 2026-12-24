# Act 2 Build 2 (e-bike) art: provenance

Every file below is status **reference** (owner curation pending). Machine-readable copy: `docs/act2-ebike-art.provenance.json`; registered in `docs/act1-art-manifest.json` with `slot` == contract key (`src/renderer/game/data/ebikeArt.js`). A test (`tests/ebike-art.test.mjs`) fails if a contract key has no file, a wrong size, a non-transparent PNG, no provenance row or a sha256 that does not match.

Round 6 art is authored (no GPU). The two remaining generated props were made on 2026-12-24 with the local ComfyUI (`C:\AI\ComfyUI`, `--use-pytorch-cross-attention`), GPU1 for everything except the 16 hub candidates (seeds 5001-5016, GPU0 on port 8189, which then lost the GPU with a corrected PCIe AER error at 14:10; the instance was stopped by PID and nothing further ran on GPU0). Each row records gpu_index and host. Recipe: sd_xl_base_1.0 + bbact1style_v2 (0.6) + pixel-art-xl (1.0) + sdxl_vae, dpmpp_2m/karras, 30 steps, cfg 7; img2img rows list their init image and denoise.

| key | origin | size | max | seed | sha256 | notes |
|---|---|---|---|---|---|---|
| `ebike_frame` | authored | 128x112 | 160 | - | `17ec2adba50921f8ab11c907d8c9a94555573664c3423c5c7571418036c53863` | round 6: the Act 1 Zuzu bike sprite (128x112, same wheels, baseline and size as Act 1) with isolated purple noise removed and the rim halo cleaned; it is the base of ebike_complete_side |
| `ebike_motor_hub` | authored | 40x48 | 64 | - | `a2b28d5a5470952fde203bc819d3d63cf981ee7f6b037f46b347afb9d2b5adcf` | round 6: the hero hub motor, pixel-doubled: charcoal drum, steel flange, thin orange ring, axle cap and stub, short cable exit |
| `ebike_battery_pack` | authored | 56x42 | 64 | - | `50605b50d9f42b87d822941d92f4019a82b3588793520aecc4e264d9d207894a` | round 6: the hero battery, pixel-doubled: rigid blue enclosure parallel to the down tube, dark rail, two straps, LED, connector end |
| `ebike_controller` | authored | 36x46 | 48 | - | `021f05c353ce579b5501e824214e701dcd0f08e8dff3c877716effe28f766d80` | round 6: the hero controller, pixel-doubled: compact pale box with two mounting tabs, vent grooves, LED and cable tail |
| `ebike_charger` | generated | 54x56 | 56 | 43 | `f003c2e7d222643e938fa09af74dac5d8611b916ce44a70a4cc8a96142224d66` | cable coiled below the box; one lamp window (blank) |
| `ebike_display` | authored | 26x38 | 40 | - | `9f129a248a245d5515484cd312412d5bd6a73a2e99c9536550e45ab03543993c` | round 6: the hero display, pixel-doubled: narrow housing, lit screen with a gauge (no digits), clamp on the bar and one cable |
| `ebike_wiring_loom` | authored | 60x40 | 64 | - | `a9183cb92d33e0dc7749b0f15521ef0e93e158738667348b5e8363946cbd56bd` | round 6: dark insulated harness with three connectors (grey, red power, blue signal) and a source connector; pixel-doubled |
| `ebike_workbench_overlay` | generated | 176x124 | 192 | 2004 | `cad587f9370c941eaef22c56bfde007d3cc9d1feb12ee19cfc94c5a05a2721f8` | bench with e-bike parts, tools and a cable coil; no bike-stand clamp or pegboard rack |
| `ebike_complete_side` | authored | 128x112 | 192 | - | `47ac8d5c9c0db99b73df0455f0d7db69c8678c3151ad7b5318e70d90f87c2837` | round 6: ebike_frame + the authored parts composited 1:1 (hub-motor drum, battery enclosure on the down tube, controller on the seat tube, handlebar display, three cables); nothing else differs from ebike_frame (asserted pixel-for-pixel by the test) |
| `icon_battery_full` | authored | 32x32 | 32 | - | `c9b17fd128d2b1ef33fb6ef01eb523009b56401c789df1e835555e60195189c0` |  |
| `icon_battery_mid` | authored | 32x32 | 32 | - | `f3b8f3b7f749cf177e020902b670595665918f99c1ed7dc3646d6564dc400b93` |  |
| `icon_battery_low` | authored | 32x32 | 32 | - | `f6c87f4ab4cef98fa3c4ce07c4c02b07321c90b9c2303a19feeeed5bd218fe42` |  |
| `icon_charge` | authored | 32x32 | 32 | - | `89f840a8dc19f4a5262c4393ae81b246512270fbe48e40be167b937537d6ae02` |  |
| `icon_range` | authored | 32x32 | 32 | - | `30502dd004257b5a7e5b60db4a2c20d19726e4fe2e1f03b8854717748177c3c8` |  |
| `icon_motor_temp` | authored | 32x32 | 32 | - | `039c2b0644f3aec82ac69e41e016441e2c90b3b4a5707387cbb0b42cb436591f` |  |

## Generated prompts

### ebike_charger (seed 43, raw sha256 `42f7dd8791229a3a81d15f3574918b1686fbc6e154b1704a9ad1bd3aaf800cc8`, GPU 1)

Mode: txt2img, denoise: 1.0

Init image: None

Prompt: one battery charger brick, boxy charcoal grey plastic case with a green glowing status light, a coiled black cable ending in a round barrel plug, and a two-pin wall plug on the other cable, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, game console, buttons, d-pad, screen, 

### ebike_workbench_overlay (seed 2004, raw sha256 `272e4148cf709ef7def88500bbd8c1a655d17a4b15011a41561aef5d874a8cc1`, GPU 1)

Mode: img2img, denoise: 0.6

Init image: Act 1 sprite props/workbench.png enlarged 11x nearest on flat grey with e-bike part collage (bench); init sha256 b83011d5524d694e7dfedb5aa94040c1a373ccd864054a4b68a683caa68dc772

Prompt: a sturdy wooden e-bike assembly workbench seen from the front, wood grain, on top a blue-grey lithium battery pack, a small silver motor controller box, a yellow multimeter with two probe leads, a coil of red and black cable, a charger with a green light, spanners and pliers and a parts tray of screws, drawers below, pixel art game sprite, 16-bit SNES era, rich shading with many tones, soft light from the top left, dark warm brown outline, detailed texture

Negative: text, letters, numbers, logo, brand name, watermark, person, hand, rider, photo, realistic, blurry, background scenery, floor, cropped, 

## Act 1 measured gates (scripts/art/ebike_gates.py)

The predicates of `purple_edge_audit.edge_purple`, `lab_purple.ring_purple`, `dekey_fringe.is_keyish` and `peel_key_shadow.dark_violet`, on the OUTER silhouette (the see-through gaps between spokes are filled; Act 1 exempts the bikes there). Counts of defect pixels before and after `ebike_gates.py --clean` (round 6 rows: the raw authored output vs the shipped file; the other rows: round 5). Zero is a pass.

| sprite | edge_purple before | after | ring_purple before | after | keyish before | after | dark_violet before | after |
|---|---|---|---|---|---|---|---|---|
| ebike_battery_pack.png | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 |
| ebike_charger.png | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| ebike_complete_side.png | 642 | 0 | 569 | 0 | 0 | 0 | 359 | 0 |
| ebike_controller.png | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| ebike_display.png | 0 | 0 | 2 | 0 | 0 | 0 | 0 | 0 |
| ebike_frame.png | 662 | 0 | 587 | 0 | 0 | 0 | 374 | 0 |
| ebike_motor_hub.png | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| ebike_wiring_loom.png | 0 | 0 | 7 | 0 | 0 | 0 | 0 | 0 |
| ebike_workbench_overlay.png | 20 | 0 | 5 | 0 | 0 | 0 | 0 | 0 |
| icon_battery_full.png | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| icon_battery_low.png | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| icon_battery_mid.png | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| icon_charge.png | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| icon_motor_temp.png | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| icon_range.png | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

With the spoke gaps counted as transparency (what the Act 1 tools see on a bike): Round 6: ebike_frame/ebike_complete_side are the Act 1 Zuzu bike, so with the spoke gaps counted as transparency they measure as Act 1 itself does (owner-exempt bike spokes); the outer-silhouette numbers above are what the gate checks. the spoke gaps counted as transparency (what the Act 1 tools see on a bike) are higher by design; the Act 1 original zuzu_bike.png itself measures edge 1520 / ring 1385 / dark_violet 1046 by that raw rule, and the owner ruled the spokes stay

## Authored (round 6)

Seven sprites are authored in Pillow by `scripts/art/author_ebike_v6.py`, the six `icon_*` by `scripts/art/author_ebike.py`. Each part is drawn ONCE; the hero uses it at 1x and the standalone prop is the same pixels nearest-doubled, so standalone and installed parts cannot disagree. `ebike_frame` is the Act 1 Zuzu bike (same wheel diameter and ground baseline as Act 1); `ebike_complete_side` is that exact sprite plus the added parts only. No SDXL pass: round 5 used whole-object generation and ChatGPT review found the standalone parts and the hero parts were different designs and both bikes ~25% larger than Act 1.

## ChatGPT image-edit trial (not shipped)

Three gpt-image-2 edits (`gpt_edit_sprite.py`, host api.openai.com, 3 API calls) of the authored hero were tried (`docs/act2-ebike-art-gpt-trial/hero_{a,b,c}_cmp.png`, input left / candidate right). They harmonised shading but redrew the bike (perspective drift, thinner spokes, hub orange ring and the controller/battery shapes changed), which would break the requirement that ebike_frame and ebike_complete_side are the IDENTICAL base bike and that standalone parts equal the installed parts, so the authored composite was kept.

## Generated (unchanged since round 5)

`ebike_charger` (txt2img seed 43) and `ebike_workbench_overlay` (img2img seed 2004) keep their round-5 generation; see the prompts below.

## Reproduce

```
python scripts/art/comfy_ebike.py --stage <dir> --key <key> --pick <seed> --write
python scripts/art/comfy_ebike_i2i.py --stage <dir> --key <key> --pick <seed> --denoise <d> --write
python scripts/art/author_ebike.py --out <dir>
python scripts/art/author_ebike_v6.py --out <dir>
python scripts/art/ebike_gates.py --clean --files <dir>/*.png
python scripts/art/register_ebike_art.py --stage <dir>
node scripts/generate-act1-art-registry.mjs
```

## Test fail-before / pass-after (2026-12-24)

Mutations run against `tests/ebike-art.test.mjs`, each restored afterwards: flipping one byte of `ebike_frame.png` fails with "ebike_frame: sha256 differs from provenance"; moving `icon_range.png` away fails with "icon_range.png missing"; replacing `icon_charge.png` with a 40x32 image fails (sha256 / 32x32 check). Restored tree: 3/3 pass.
