# Husbandry sprites, group lab-organisms (card #336): provenance

Every file is status **reference** (owner curation pending) and **generated** on our own hardware (Spark, NVIDIA GB10): ComfyUI, SDXL base + `bbact1style_v2` + `pixel-art-xl`. Idle frames are prompt-only; an action frame is image-to-image from the picked idle frame where the table names an init image, else prompt-only. No people, no text, no scenery in any sprite. Machine-readable copy: `docs/husbandry-lab-organisms-art.provenance.json`; contract `src/renderer/game/data/husbandryArt/LabOrganismsArt.js`; texture keys `husbandry.<slot>`. `tests/husbandry-art-registry.test.mjs` fails on a missing file, wrong size cap, opaque PNG, missing provenance, sha mismatch or a non-zero Act 1 gate number.

Fruit fly, zebrafish, lab mouse, lab rat as friendly pets and bench animals. Known limits: the fruit fly's two frames differ only in wing and leg position; the zebrafish's lengthwise stripes are painted by rule over the generated fish (the model drew vertical bars); the rat is plain cream, not hooded.

| key | size | sha256 | seed | init |
|---|---|---|---|---|
| `fruit_fly_idle` | 28x20 | `60d6fe6ec12078e8` | 1111 | none |
| `fruit_fly_action` | 28x21 | `2f186768a9a5b7fb` | 5037 | fruit_fly_idle_1111_raw.png |
| `zebrafish_idle` | 43x23 | `c3bbc3838bc7f69d` | 1037 | none |
| `zebrafish_action` | 44x23 | `1f455bbb48af6404` | 5000 | zebrafish_idle_1037_raw.png |
| `lab_mouse_idle` | 30x16 | `3f1ec1475a5afbd9` | 1074 | none |
| `lab_mouse_action` | 23x30 | `f3d49586c9a4e303` | 8037 | none |
| `lab_rat_idle` | 38x23 | `d40c7cd0ec3923cf` | 1074 | none |
| `lab_rat_action` | 31x38 | `88b3eb5bbf6d8672` | 8222 | none |

## Reproduce

```
python scripts/art/comfy_husbandry.py --group lab-organisms --stage <dir> idle
python scripts/art/comfy_husbandry.py --group lab-organisms --stage <dir> action --pick key=seed ...
python scripts/art/finish_husbandry.py --group lab-organisms --stage <dir> --card 336 --pick key=idleSeed:actionSeed ...
python scripts/art/ebike_gates.py --files public/game/husbandry/lab-organisms/*.png --json docs/husbandry-lab-organisms-art.gates.json
node scripts/generate-act1-art-registry.mjs
# in-game screenshots (bb-capture lives outside the repo)
HUS_GROUP=lab-organisms node <bb-capture>/bb-capture.mjs --worktree . --out <scratch> --scenes DogParkScene --script scripts/art/husbandry_capture.mjs
```

## Evidence

`docs/husbandry-lab-organisms-art-evidence/ingame_*.png`: the preloaded textures standing in the running DogParkScene at 1280x720, 1024x768 and 390x844 beside two Act 1 dogs (0 console, page or HTTP errors). No scene uses these sprites yet, so the capture script places them. The other three files there are flat composites with a 3x row.
