# Andes counting and rack repair · card 424

These 13 original transparent sprites have reference status. The art-only change keeps procedural fallbacks available and leaves #260 and #261 to wire gameplay. No numbers, words or people are baked into the images.

## Placement

- Q0 uses andes_count_tray with a separate andes_count_dot for each quantity from 1 to 10. Place the 16 px dots by their upper left corners at (16 + 28 × column, 13 + 28 × row), starting at column and row zero, five per row. The example shows eight. The blank andes_count_sign reserves x 7–56, y 6–38 for a runtime numeral. Use separate accessible targets for dragging, and keep translated words in game data.
- Q1 uses ground anchors for andes_rack_cracked, andes_rack_fraying, andes_rack_lashed and andes_rack_repaired. The crate slides on the cracked rack. A split cord, two straps and a crossed brace distinguish the next states without relying on color. All use the same two mounting points.
- The region pack's grass fibre, bundle and rope sit alongside wool, yarn and copper for the materials listed on #261. All loose pieces use icon anchors. Look up ART by slot, for example ART.andes_wool.

## Reproduction

Run from the repository root with Python and Pillow, then the repository's Node dependencies.

~~~sh
python scripts/art/andes/parts.py public/game/andes
python scripts/art/andes/register.py
node scripts/generate-act1-art-registry.mjs
node --test tests/act1-art-registry.test.mjs tests/andes-424-art.test.mjs
~~~

The muted bb-capture run uses StreetBlockScene and scripts/art/andes/capture.mjs. The driver stages loaded textures next to the Act 1 crate and toolbox in a temporary Phaser scene. The 3× phone tray is shown at 2× to fit the screen and is labeled accordingly. These images verify loading and scale. They do not demonstrate quest completion or native language review.
