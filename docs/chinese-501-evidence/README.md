# YN-4 · Yunnan (board 501)

This is new art. The six staged screenshots compare the highland plane before and after all four upgrades. The preview starts by day and ends at dusk. The aircraft uses a fixed propeller pose for the selection screen.

The capture driver verifies that all 28 registered textures loaded in Phaser. It displays the PNGs in a temporary DOM preview over StreetBlockScene. Clicks on desktop and tablet and taps on an emulated phone switch the equipment and scenery. The controls are 60 × 60 CSS pixels. The preview checks the 44 px minimum and viewport bounds. The phone crops the sides of the valley.

Production scene layout, dialogue and actual flight testing remain with cards 497 and 498. This draft contains no gameplay or save changes.

## Review sheets

- act1-3x.png compares the Act 1 crate and toolbox with the two plane endpoints. The three illustrative landmark markers show Manyuan Village, rice terraces and tea mountains. A house, sprig and compass stand for the three guide roles without depicting people.
- states.png shows all equipment masks from 0 to 15 across rows. Each frame is 160 × 144 with the same camera and orientation.
- Keys start with chinese. The base uses highland_plane. The complete plane uses highland_plane_full. Single upgrades append an underscore and their name. Other combinations append an underscore and two decimal digits. Bits 1, 2, 4 and 8 are monsoon_radar, bamboo_frame_repair, cargo_bay and short_runway_gear. The 48 × 48 icons use the same four names.

## Reproduce

From the repository root run python scripts/art/flight/export.py with BLENDER and ASEPRITE set to their executable paths. Blender renders on CPU and Aseprite finishes the frames. Run Aseprite in batch mode with --script scripts/art/flight/paint.lua and then --script scripts/art/flight/sheet.lua in separate runs.

Run python scripts/art/flight/register.py with Pillow, then node scripts/generate-act1-art-registry.mjs. See ../chinese-501.provenance.json for per-file tools and hashes. Run node --test tests/act1-art-registry.test.mjs tests/chinese-art.test.mjs. Use muted bb-capture with --scenes StreetBlockScene --script scripts/art/flight/capture.mjs for the previews.
