# Husbandry sprites, group equids (card #338): provenance

Every file is status **reference** (owner curation pending) and **generated** on our own hardware (i9 GPU0): ComfyUI, SDXL base + `bbact1style_v2` + `pixel-art-xl`. Idle frames are prompt-only; an action frame is image-to-image from the picked idle frame where the table names an init image, else prompt-only. No people, no text, no scenery in any sprite. Machine-readable copy: `docs/husbandry-equids-art.provenance.json`; contract `src/renderer/game/data/husbandryArt/EquidsArt.js`; texture keys `husbandry.<slot>`. `tests/husbandry-art-registry.test.mjs` fails on a missing file, wrong size cap, opaque PNG, missing provenance, sha mismatch or a non-zero Act 1 gate number.

Light riding horse (bay, slim), draft horse (chestnut, broad, white feet) and Arabian horse (white-grey, arched neck). No riders, saddles or harness.

| key | size | sha256 | seed | init |
|---|---|---|---|---|
| `horse_light_idle` | 88x77 | `d36b6400b9efb8b7` | 6111 | none |
| `horse_light_action` | 88x72 | `4c481c3c67289bfb` | 9074 | horse_light_idle_6111_raw.png |
| `horse_draft_idle` | 89x100 | `b18020c57f19d325` | 1037 | none |
| `horse_draft_action` | 100x100 | `6d5fc8c04dbf39dc` | 5074 | horse_draft_idle_1037_raw.png |
| `horse_arabian_idle` | 90x92 | `b4bccbaae6b0cce1` | 3037 | none |
| `horse_arabian_action` | 90x92 | `1d9ca11519b5a02d` | 5111 | horse_arabian_idle_3037_raw.png |

## Reproduce

```
python scripts/art/comfy_husbandry.py --group equids --stage <dir> idle
python scripts/art/comfy_husbandry.py --group equids --stage <dir> action --pick key=seed ...
python scripts/art/finish_husbandry.py --group equids --stage <dir> --card 338 --pick key=idleSeed:actionSeed ...
python scripts/art/ebike_gates.py --files public/game/husbandry/equids/*.png --json docs/husbandry-equids-art.gates.json
node scripts/generate-act1-art-registry.mjs
# in-game screenshots (bb-capture lives outside the repo)
HUS_GROUP=equids node <bb-capture>/bb-capture.mjs --worktree . --out <scratch> --scenes DogParkScene --script scripts/art/husbandry_capture.mjs
```

## Evidence

`docs/husbandry-equids-art-evidence/ingame_*.png`: the preloaded textures standing in the running DogParkScene at 1280x720, 1024x768 and 390x844 beside two Act 1 dogs (0 console, page or HTTP errors). No scene uses these sprites yet, so the capture script places them. The other three files there are flat composites with a 3x row.
