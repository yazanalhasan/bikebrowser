# Husbandry sprites, group elephant (card #343): provenance

Every file is status **reference** (owner curation pending) and **generated** on our own hardware (i9 GPU0): ComfyUI, SDXL base + `bbact1style_v2` + `pixel-art-xl`. Idle frames are prompt-only; an action frame is image-to-image from the picked idle frame where the table names an init image, else prompt-only. No people, no text, no scenery in any sprite. Machine-readable copy: `docs/husbandry-elephant-art.provenance.json`; contract `src/renderer/game/data/husbandryArt/ElephantArt.js`; texture keys `husbandry.<slot>`. `tests/husbandry-art-registry.test.mjs` fails on a missing file, wrong size cap, opaque PNG, missing provenance, sha mismatch or a non-zero Act 1 gate number.

One calm Asian elephant: standing with the trunk down, and greeting with the trunk raised. Small tusks. The raised-trunk frame is a separate prompt-only image, so its build and shade differ a little from the idle frame.

| key | size | sha256 | seed | init |
|---|---|---|---|---|
| `elephant_asian_idle` | 128x82 | `f885e608b8264414` | 4185 | none |
| `elephant_asian_action` | 128x73 | `e2d7f16667091e58` | 8333 | none |

## Reproduce

```
python scripts/art/comfy_husbandry.py --group elephant --stage <dir> idle
python scripts/art/comfy_husbandry.py --group elephant --stage <dir> action --pick key=seed ...
python scripts/art/finish_husbandry.py --group elephant --stage <dir> --card 343 --pick key=idleSeed:actionSeed ...
python scripts/art/ebike_gates.py --files public/game/husbandry/elephant/*.png --json docs/husbandry-elephant-art.gates.json
node scripts/generate-act1-art-registry.mjs
# in-game screenshots (bb-capture lives outside the repo)
HUS_GROUP=elephant node <bb-capture>/bb-capture.mjs --worktree . --out <scratch> --scenes DogParkScene --script scripts/art/husbandry_capture.mjs
```

## Evidence

`docs/husbandry-elephant-art-evidence/ingame_*.png`: the preloaded textures standing in the running DogParkScene at 1280x720, 1024x768 and 390x844 beside two Act 1 dogs (0 console, page or HTTP errors). No scene uses these sprites yet, so the capture script places them. The other three files there are flat composites with a 3x row.
