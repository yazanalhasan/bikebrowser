# Act 2 battery workshop art: provenance

Every file is status **reference** (owner curation pending). The two cells are **generated** with the Act 1 ComfyUI chain (sd_xl_base_1.0 + bbact1style_v2 0.6 + pixel-art-xl 1.0, prompts only, **GPU1 only**; GPU0 was lost and never used); 40 seeds per cell were surveyed and one was picked by looking at a contact sheet; round 2 paints a permanent +/- on each body by hand. The five lamp states, the station (with its +/- faceplate), the two pack leads and the two terminal clamps are hand-authored in Pillow (round 2: the generated lamp/station were softer and the lamp states looked alike). The finished module in the scene reuses `ebike_battery_pack` unchanged. Machine-readable copy: `docs/act2-battery-art.provenance.json`; registered in `docs/act1-art-manifest.json` with `slot` == key (`src/renderer/game/data/batteryArt.js`). `tests/battery-art.test.mjs` fails if a key has no file, a wrong size cap, a non-transparent PNG, no provenance row or a sha256 that does not match.

| key | origin | size | max | sha256 |
|---|---|---|---|---|
| `bat_cell_nmc` | generated | 49x19 | 64 | `51fb219d2fa7ba2d7cf08494bd8258a965f99f48d6f268f4e88ac433c931a9af` |
| `bat_cell_lfp` | generated | 49x19 | 64 | `27981b0d307a4e3449bc307b3557a868e9409c42ce6b97560b880c1edddac604` |
| `bat_lamp_off` | authored | 83x82 | 96 | `90fe1c1022d84cf6a2857fcdc595660931ab2373b831e2bae008918b42642726` |
| `bat_lamp_dim` | authored | 83x82 | 96 | `7e691d150376f067fc624b14b2060754d298e3819940eb5c671ab9c334a28a08` |
| `bat_lamp_half` | authored | 83x82 | 96 | `fd5169ef4e477237309c3de839727d283354950f0e313264c4d19d77ab6e6efc` |
| `bat_lamp_bright` | authored | 83x82 | 96 | `8bb95ef022195fa97f0575fae82cb75380a6728dee0301fb7e2a7abed4053fd1` |
| `bat_lamp_glare` | authored | 83x82 | 96 | `ad32799547bb312799a650b9e0aefa71e186f852bc6c4e75ba47941e69021463` |
| `bat_lead_pos` | authored | 40x22 | 40 | `14f926efc9f079958640d9a1446afa9aac9465b641cd4a9af94b855e8c450f54` |
| `bat_lead_neg` | authored | 40x22 | 40 | `17b8becaecec2721d7c7a4bd27dbae6f572f1dab002031f98b8aee54b597b1f7` |
| `bat_clamp_pos` | authored | 22x13 | 32 | `71fff444db6b7a2e480c5a231cd8c7a9c7e8cc0313b3a852bf58b11cda3ffd1f` |
| `bat_clamp_neg` | authored | 22x13 | 32 | `8a5756c52909e41351dc267af52f47925d01ff75ba8a2335a34b1a026e19c186` |
| `bat_station` | authored | 131x121 | 140 | `32456a0d6c27cdbbf502cb65f38fd0b0626e28f530e2bb4d071bb80658503020` |

## Generated recipes

### bat_cell_nmc (seed 16, raw sha256 `1dd3b47680b7789a39479e387f3b494792a4a3344eb9ff29d36d521af75446a5`, GPU 1)

Prompt: one single cylindrical lithium battery cell lying flat horizontally, exact side view, glossy blue plastic wrap, flat silver steel cap on the left end, small raised gold button on the right end, a white stripe near the right end, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, battery pack, box, case, several batteries, group, row, charger, remote, flashlight, torch, 

Post: comfy_battery.py cut() (comfy_ebike.cut): grey ground keyed off, 8x centre sample, largest shape, lift 1.18/0.85, 32 colours, 1-px #2a1a14 outline; then author_battery_quest.py mark_cell(): permanent + (right, by the nub) and - (left, flat end) painted on the body, cream with a 1-px #2a1a14 halo

### bat_cell_lfp (seed 16, raw sha256 `1dd3b47680b7789a39479e387f3b494792a4a3344eb9ff29d36d521af75446a5`, GPU 1)

Prompt: one single cylindrical lithium battery cell lying flat horizontally, exact side view, glossy blue plastic wrap, flat silver steel cap on the left end, small raised gold button on the right end, a white stripe near the right end, pixel art game sprite, 16-bit SNES era, one single object centred in the image with a lot of empty space all around it, plain flat medium grey background, 1 pixel dark warm brown outline, soft light from the top left, three-quarter top-down view, bright warm saturated workshop palette

Negative: cropped, cut off, text, letters, numbers, logo, brand name, watermark, signature, border, frame, person, hand, rider, photo, realistic, blurry, shadow on ground, floor, table, multiple objects, background scenery, battery pack, box, case, several batteries, group, row, charger, remote, flashlight, torch, 

Post: as bat_cell_nmc, then finish_battery_art.py lfp_from(): blue wrap hue-shifted to green, gold ends kept (hand-authored recolour); then author_battery_quest.py mark_cell(): permanent + (right, by the nub) and - (left, flat end) painted on the body, cream with a 1-px #2a1a14 halo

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
