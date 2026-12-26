# CAP-A2 · Module artwork (board 382)

The eight 24 × 24 icons follow the current GENE_MODULES order. A one-pixel transparent margin leaves 44 × 44 painted pixels at 2×. Regional borders follow section 10 of the space capstone pack. The sheet compares them in color and grayscale with original Act 1 badges at 3×. Distinct silhouettes separate shared region colors. Selection is drawn by the preview, so the art carries no locked or selected state.

The population symbols use a dot and a short dash. The diversity scale has a notch near its low end. The eleven sockets on the generation strip are evenly spaced progress ticks. The movable marker is separate. The palette and sockets reference the bench art from board 344 reviewed at f475b87e972cbb98518f733086d314150270ad2e (cards 873 and 902).

The six screenshots show new art before and after selection. A temporary DOM overlay above StreetBlockScene verifies Phaser texture availability and displays the registered PNGs. The preview exercises every button by click on desktop and tablet and by emulated touch on phone. Icons use 80 × 58 targets. Numeric values and positioning are illustrative. No production panel or simulation was edited. Independent review is needed now and again after wiring under card 363.

## Reproduction

Run Aseprite in batch mode from the repository root with --script scripts/art/modules/paint.lua and then --script scripts/art/modules/sheet.lua in separate runs. Run python scripts/art/modules/register.py and node scripts/generate-act1-art-registry.mjs. Per-file provenance and hashes are in ../modules-382.provenance.json.

Run node --test tests/act1-art-registry.test.mjs tests/space-capstone-art-registry.test.mjs and use muted bb-capture with --scenes StreetBlockScene --script scripts/art/modules/capture.mjs.

The separate CAP-A1 draft also adds tests/space-capstone-art-registry.test.mjs. Preserve both suites when integrating the two drafts, as well as both sets of manifest and registry entries.
