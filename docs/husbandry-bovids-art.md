# Husbandry art: cattle, zebu and water buffalo (card #727): provenance

The six frames are Blender 5.1.2 poses, painted procedurally by scripts/art/paint_bovids.py and finished in Aseprite 1.3.17.2. ComfyUI coat studies were rendered (scripts/art/comfy_bovids_paint.py) but the paint script does not read them: no generated pixels are in these sprites. Krita 5.3.5 was attempted once and hung without output. All assets have reference status pending curation.

| key | origin | size | max | anchor | sha256 |
|---|---|---|---|---|---|
| `hus_cattle_idle` | authored | 69x63 | 72 | ground | `75fca830a9edd09e787d6456f04f0b8fa2d579276b7f99001233f7672d928acc` |
| `hus_cattle_act` | authored | 68x55 | 72 | ground | `cf78d5a78adc3048b0cb87b38a859a281fdfc6f7e44f3ccd5417a9400a60a00e` |
| `hus_zebu_idle` | authored | 64x57 | 72 | ground | `3463ef239eead5e5c9fe1b683119c0ebc5e3cfef019cb5127ff97f9bd0b63a0d` |
| `hus_zebu_act` | authored | 61x57 | 72 | ground | `97ba635b73f6920ee86a4024e48b7f802dfbd6890dbf543fd892c5414acbf1ca` |
| `hus_buffalo_idle` | authored | 68x58 | 76 | ground | `76b51941d78301ce7b601d79da3c8c4bbf6d840352246be684bdf15704ec0494` |
| `hus_buffalo_act` | authored | 66x58 | 76 | ground | `7411966a5a63a5529d2d35d08ab71a02e254628276bfcd5bcf9a2766bef3a68d` |

## Generated recipes

## Reproduce

```
# pose frames: git show 132b0ce6:public/game/husbandry/bovids/<name>.png > <poses>/<name>.png
python scripts/art/paint_bovids.py --source <poses> --stage <paint-stage>
Aseprite batch: scripts/art/poses_bovids/paint_finish.lua (paint-stage -> public/game/husbandry/bovids)
python scripts/art/register_art_set.py --config docs/husbandry-bovids-art.picks.json --stage <dir>
node scripts/generate-act1-art-registry.mjs
```
