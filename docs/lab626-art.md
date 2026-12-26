# Jamilla’s lab gallery · #626

Open [the standalone art preview](lab626-evidence/index.html) locally. Click or tap each picture to switch stations. The [3× review sheet](lab626-evidence/comparison_3x.png) starts with the existing Act 1 workbench for scale. Screenshots cover stages 0 and 1 at desktop, tablet and phone sizes. In-game placement, labels, controls and progression remain with the engine team.

The 1920 × 1080 lab_gallery backdrop leaves open floor for one 153-pixel-wide station at a time. Use a common bottom-center anchor. The illustrated lock badge lab_locked can sit alongside station thumbnails.

| Stage | Art slot | Visual cue |
| --- | --- | --- |
| 0 | lab_life_needs | Leafy pot, lamp and watering can |
| 1 | lab_alpine | Magnified microbes |
| 2 | lab_folding | Bead chain, part folded and part loose |
| 3 | lab_cell | Cell with its nucleus |
| 4 | lab_membrane | Two-layer membrane with a channel |
| 5 | lab_reef | Brain coral and branching coral |
| 6 | lab_thin_air | Red leaves |
| 7 | lab_capstone_link | Rocket heading to a planet, toward the existing space capstone |

For separate props use lab_desk, lab_plant, lab_watering_can, lab_lamp, lab_bottle and lab_dial. Independent review is pending. The pictures are painted locally with ComfyUI (SDXL base, bbact1style_v2 and pixel-art-xl) and finished on the game grid by script (card 752). Some are painted over colour guides drawn in guides.py. No outside reference image reaches the model. See [source and hashes](lab626.provenance.json).

## Rebuild from repository root

The finishing steps rebuild the sprites byte for byte from the picked sources in `scripts/art/lab626/src/`:

```
C:/AI/ComfyUI/venv/Scripts/python.exe scripts/art/lab626/finish.py
python scripts/art/lab626/register.py
node scripts/generate-act1-art-registry.mjs
node scripts/art/lab626/capture.mjs
node --test tests/act1-art-registry.test.mjs tests/lab626-art.test.mjs
```

Painting new sources needs a local ComfyUI: `python scripts/art/lab626/gen.py <stage folder>`, then `finish.py --import <stage folder>`.

Card 628 added green algae tufts to the reef (`ALGAE` in finish.py), which the art review asked for and the painted source lacked. [Current lab menu at three sizes](lab626-evidence/in_scene_reef.png): a scratch copy of `feat/bio-lab-art@26f28260` with this art, benches unlocked in memory. The reef bench is not built there, so the reef shows as its menu picture. This is not the wired-in approval.

Older in-game captures of this set (reef without algae) in the engine branch `feat/bio-lab-4-6@e750144d` (scratch copy, not the wiring commit): [desktop](lab626-evidence/in_scene_desktop.png), [tablet](lab626-evidence/in_scene_tablet.png), [phone](lab626-evidence/in_scene_phone.png).
