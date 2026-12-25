# Jamilla’s lab gallery · #626

Open [the standalone art preview](lab626-evidence/index.html) locally. Click or tap each picture to switch stations. The [3× review sheet](lab626-evidence/comparison_3x.png) starts with the existing Act 1 workbench for scale. Screenshots cover stages 0 and 1 at desktop, tablet and phone sizes. In-game placement, labels, controls and progression remain with the engine team.

The 1920 × 1080 lab_gallery backdrop leaves a clear rug for one 153-pixel-wide station at a time. Use a common bottom-center anchor. The illustrated lock badge lab_locked can sit alongside station thumbnails.

| Stage | Art slot | Visual cue |
| --- | --- | --- |
| 0 | lab_life_needs | Leafy pot, lamp and watering can |
| 1 | lab_alpine | Magnified colorful shapes |
| 2 | lab_folding | Looped string of beads |
| 3 | lab_cell | Blue porthole |
| 4 | lab_membrane | Double gold band |
| 5 | lab_reef | Coral and bubbles |
| 6 | lab_thin_air | Red leaves |
| 7 | lab_capstone_link | Arrow toward the existing space capstone |

For separate props use lab_desk, lab_plant, lab_watering_can, lab_lamp, lab_bottle and lab_dial. Independent review is pending. These are original pixel illustrations drawn with Python and Pillow. See [source and hashes](lab626.provenance.json).

## Rebuild from repository root

```
python scripts/art/lab626/draw.py
python scripts/art/lab626/register.py
node scripts/generate-act1-art-registry.mjs
node scripts/art/lab626/capture.mjs
node --test tests/act1-art-registry.test.mjs tests/lab626-art.test.mjs
```
