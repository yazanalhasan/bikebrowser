# Husbandry sprites, group canids (card #337): provenance

Every file is status **reference** (owner curation pending) and **generated** locally on the i9 (gpu0): ComfyUI, SDXL base + `bbact1style_v2` + `pixel-art-xl`, prompts only for idle frames; action frames are image-to-image from the picked idle frame. No people, no text, no scenery in any sprite. Machine-readable copy: `docs/husbandry-canids-art.provenance.json`; contract `src/renderer/game/data/husbandryArt/CanidsArt.js`; texture keys `husbandry.<slot>`. `tests/husbandry-art-registry.test.mjs` fails on a missing file, wrong size cap, opaque PNG, missing provenance, sha mismatch or a non-zero Act 1 gate number.

Dog culture variants (sled-style, wool-style, mastiff-style; invented-style looks, not claims about real breeds), a silver fox and a Swahili-coast working dog, each with an idle and one action pose.

| key | size | sha256 | seed | init |
|---|---|---|---|---|
| `dog_sled_idle` | 54x64 | `48349b7ccbebc2e9` | 2074 | none |
| `dog_sled_action` | 54x64 | `a993f78e87fe87a3` | 4074 | dog_sled_idle_2074_raw.png |
| `dog_wool_idle` | 56x46 | `93ad34dd50766f8f` | 1074 | none |
| `dog_wool_action` | 56x52 | `068e2c4e017bba5f` | 4000 | dog_wool_idle_1074_raw.png |
| `dog_mastiff_idle` | 76x66 | `61cda8dd14a2f6cd` | 1037 | none |
| `dog_mastiff_action` | 76x67 | `5a21a5a0a6345730` | 4074 | dog_mastiff_idle_1037_raw.png |
| `dog_swahili_idle` | 64x61 | `1082958031ebf0cb` | 1037 | none |
| `dog_swahili_action` | 64x58 | `873cb2ccf31f592e` | 4000 | dog_swahili_idle_1037_raw.png |
| `fox_silver_idle` | 50x52 | `08e21403a1f05f53` | 2074 | none |
| `fox_silver_action` | 49x52 | `b6b639d7012c83c6` | 4000 | fox_silver_idle_2074_raw.png |

## Reproduce

```
python scripts/art/comfy_husbandry.py --group canids --stage <dir> idle
python scripts/art/comfy_husbandry.py --group canids --stage <dir> action --pick key=seed ...
python scripts/art/finish_husbandry.py --group canids --stage <dir> --card 337 --pick key=idleSeed:actionSeed ...
python scripts/art/ebike_gates.py --files public/game/husbandry/canids/*.png --json docs/husbandry-canids-art.gates.json
node scripts/generate-act1-art-registry.mjs
```
