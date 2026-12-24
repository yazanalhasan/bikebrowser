# Act 2 battery workshop art: provenance

Every file is status **reference** (owner curation pending). The cells, the lamp (five states) and the station are **generated** with the Act 1 ComfyUI chain (sd_xl_base_1.0 + bbact1style_v2 0.6 + pixel-art-xl 1.0, prompts only, **GPU1 only**; GPU0 was lost and never used); 40 seeds per cell/lamp and 24 per station were surveyed and one was picked by looking at a contact sheet. The two clip leads are hand-authored in Pillow. The finished module in the scene reuses `ebike_battery_pack` unchanged. Machine-readable copy: `docs/act2-battery-art.provenance.json`; registered in `docs/act1-art-manifest.json` with `slot` == key (`src/renderer/game/data/batteryArt.js`). `tests/battery-art.test.mjs` fails if a key has no file, a wrong size cap, a non-transparent PNG, no provenance row or a sha256 that does not match.

| key | origin | size | max | sha256 |
|---|---|---|---|---|
| `bat_cell_nmc` | generated | 49x19 | 64 | `e363a9bc2a0e48d5ffa221c4ed55ce7db2e1c392344ac2458dc839433796dd9d` |
| `bat_cell_lfp` | generated | 49x19 | 64 | `c2b0b9fcf642812e4ada06732cccc73a683bf3937268dbb52a01b426e7bf8315` |
| `bat_lamp_off` | generated | 54x72 | 72 | `86c50f8f15d4dd3da8296883dfe6c15a4597167ae980d27c45404b925c2e8ba6` |
| `bat_lamp_dim` | generated | 54x72 | 72 | `bc96b294d4bb3e66aa3b3e83d0bc5a34805cd0a12ff17d7501d430fad52efc51` |
| `bat_lamp_half` | generated | 54x72 | 72 | `6c82e84a38cd157b39df2add7c5fbaf9acc2043b2d2e1222cf2858ac22eaeef1` |
| `bat_lamp_bright` | generated | 54x72 | 72 | `7ba1eaecc1f01b434e63c94a15fe2a8d0d738377936f30d40adf6625abef0cb2` |
| `bat_lamp_glare` | generated | 54x72 | 72 | `db2a609415e98bdae7da49f6b3b1eca0ec9c765e73df44e6921add8c997f74e5` |
| `bat_lead_pos` | authored | 31x16 | 40 | `40ce5758111ce48e3fe35ff55a1f54bd36c9284b34ee05438ddbfde2b6bafdfe` |
| `bat_lead_neg` | authored | 31x16 | 40 | `ee565a456e42cc2fd022cb186ae9f62cc0686e623a30c48a08d07d8778378314` |
| `bat_station` | generated | 80x65 | 96 | `59af25dc12420460fcaec7ccff5a6a01efaeaba86d9d8f065b65f077adc7de0d` |

## Generated recipes

### bat_cell_nmc (seed 16, raw sha256 `1dd3b47680b7789a39479e387f3b494792a4a3344eb9ff29d36d521af75446a5`, GPU 1)

Prompt: one single cylindrical lithium battery cell lying flat horizontally, exact side view, glossy blue plastic wrap, flat silver steel cap on the left end, small raised gold button on the right end, a white stripe near the right end, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, battery pack, box, case, several batteries, group, row, charger, remote, flashlight, torch, 

Post: comfy_battery.py cut() (comfy_ebike.cut): grey ground keyed off, 8x centre sample, largest shape, lift 1.18/0.85, 32 colours, 1-px #2a1a14 outline

### bat_cell_lfp (seed 16, raw sha256 `1dd3b47680b7789a39479e387f3b494792a4a3344eb9ff29d36d521af75446a5`, GPU 1)

Prompt: one single cylindrical lithium battery cell lying flat horizontally, exact side view, glossy blue plastic wrap, flat silver steel cap on the left end, small raised gold button on the right end, a white stripe near the right end, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, battery pack, box, case, several batteries, group, row, charger, remote, flashlight, torch, 

Post: as bat_cell_nmc, then finish_battery_art.py lfp_from(): blue wrap hue-shifted to green, gold ends kept (hand-authored recolour)

### bat_lamp_off (seed 24, raw sha256 `00f5e7f31751146babaccd22063e1c55383ac1c7d3ae6d262d910cc2b03e2779`, GPU 1)

Prompt: one single classic glass light bulb standing upright, clear glass with a thin glowing wire filament inside, gold screw base, glowing warm yellow light, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, lamp shade, table lamp, lamp post, lantern, fixture, wire, cord, socket, two bulbs, 

Post: comfy_battery.py cut(), then finish_battery_art.py lamp_state(off): glass pixels re-lit to pale grey-blue

### bat_lamp_dim (seed 24, raw sha256 `00f5e7f31751146babaccd22063e1c55383ac1c7d3ae6d262d910cc2b03e2779`, GPU 1)

Prompt: one single classic glass light bulb standing upright, clear glass with a thin glowing wire filament inside, gold screw base, glowing warm yellow light, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, lamp shade, table lamp, lamp post, lantern, fixture, wire, cord, socket, two bulbs, 

Post: as bat_lamp_off, state dim: 30% lit glass, dithered halo

### bat_lamp_half (seed 24, raw sha256 `00f5e7f31751146babaccd22063e1c55383ac1c7d3ae6d262d910cc2b03e2779`, GPU 1)

Prompt: one single classic glass light bulb standing upright, clear glass with a thin glowing wire filament inside, gold screw base, glowing warm yellow light, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, lamp shade, table lamp, lamp post, lantern, fixture, wire, cord, socket, two bulbs, 

Post: as bat_lamp_off, state half: 62% lit glass, dithered halo

### bat_lamp_bright (seed 24, raw sha256 `00f5e7f31751146babaccd22063e1c55383ac1c7d3ae6d262d910cc2b03e2779`, GPU 1)

Prompt: one single classic glass light bulb standing upright, clear glass with a thin glowing wire filament inside, gold screw base, glowing warm yellow light, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, lamp shade, table lamp, lamp post, lantern, fixture, wire, cord, socket, two bulbs, 

Post: as bat_lamp_off, state bright: glass as generated, dithered halo

### bat_lamp_glare (seed 24, raw sha256 `00f5e7f31751146babaccd22063e1c55383ac1c7d3ae6d262d910cc2b03e2779`, GPU 1)

Prompt: one single classic glass light bulb standing upright, clear glass with a thin glowing wire filament inside, gold screw base, glowing warm yellow light, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, lamp shade, table lamp, lamp post, lantern, fixture, wire, cord, socket, two bulbs, 

Post: as bat_lamp_off, state glare: glass pushed to white-hot, wide dithered halo

### bat_station (seed 13, raw sha256 `e0216f7b1afb1c6e1a3ad269737285f9809905cee172f79917f3c94f4ebc8292`, GPU 1)

Prompt: one small wooden workbench seen from the front, a plastic cell holder on top with three round battery cells standing in it, a glowing yellow light bulb on the top, drawer below, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, person, chair, shelf unit, cupboard, large, room, 

Post: comfy_battery.py cut(), then finish_battery_art.py: a stray second drawer unit beside the right leg erased by hand (50,50)-(71,66), re-trimmed

## Act 1 gates (ebike_gates.py, from feat/act2-ebike-art, run on these files; every number must be 0)

Raw output: `docs/act2-battery-art.gates.json`.

## QA numbers (finish_battery_art.py)

| key | purple px within 3 px of edge | magenta key residue on rim | dark-outline rim |
|---|---|---|---|
| `bat_cell_nmc` | 0 | 0 | 119/119 |
| `bat_cell_lfp` | 0 | 0 | 119/119 |
| `bat_lamp_off` | 0 | 0 | 124/124 |
| `bat_lamp_dim` | 0 | 0 | 124/124 |
| `bat_lamp_half` | 0 | 0 | 124/124 |
| `bat_lamp_bright` | 0 | 0 | 124/124 |
| `bat_lamp_glare` | 0 | 0 | 124/124 |
| `bat_station` | 0 | 0 | 366/366 |

## Reproduce

```
python scripts/art/author_battery_quest.py
python scripts/art/register_battery_art.py --stage <dir>
node scripts/generate-act1-art-registry.mjs
```
