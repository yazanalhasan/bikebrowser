# Husbandry art: cattle, zebu and water buffalo (card #727): provenance

The six frames are Blender 5.1.2 poses, shaded procedurally by scripts/art/paint_bovids.py and finished in Aseprite 1.3.17.2. ComfyUI coat studies were rendered (scripts/art/comfy_bovids_paint.py) but the paint script does not read them: no generated pixels are in these sprites. Krita 5.3.5 was attempted once and hung without output. All assets have reference status pending curation.

| key | origin | size | max | anchor | sha256 |
|---|---|---|---|---|---|
| `hus_cattle_idle` | authored | 69x63 | 72 | ground | `01735c1d6b314e3d26a587d0e515f6dd0475f6350ec8f81557b9e0b26a1edb74` |
| `hus_cattle_act` | authored | 68x55 | 72 | ground | `ffe85e8ee222faf8362f4c442764e40e7ce59e878ba6053d3f595cc3f28de39f` |
| `hus_zebu_idle` | authored | 64x58 | 72 | ground | `3b67fc485dd331566c756d4db9e67fe13a56e505442dda587c29c5852e04255c` |
| `hus_zebu_act` | authored | 61x58 | 72 | ground | `c04bf872a79743c1dea2ac872762b0d2afe6b0052f87f6772ab8182ca6089ef9` |
| `hus_buffalo_idle` | authored | 70x60 | 76 | ground | `2a714db437a76661a786bbc655497d7a794eed1d128eac8cf7f3fb3fd7f745cd` |
| `hus_buffalo_act` | authored | 68x60 | 76 | ground | `5aaf97f5c1434f0ddb0291d9ccdb412abb92300438a629553a11bf679c37de7d` |

## Generated recipes

## Reproduce

```
# pose frames (scripts/art/poses_bovids/frames): rig.py with herd.py, then finish.lua (see export.py)
python scripts/art/paint_bovids.py --source scripts/art/poses_bovids/frames --stage <paint-stage>
Aseprite batch: scripts/art/poses_bovids/paint_finish.lua (paint-stage -> public/game/husbandry/bovids)
python scripts/art/register_art_set.py --config docs/husbandry-bovids-art.picks.json --stage <dir>
node scripts/generate-act1-art-registry.mjs
```
