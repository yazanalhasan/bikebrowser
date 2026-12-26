# Husbandry art: cattle, zebu and water buffalo (card #727): provenance

The six frames are Blender 5.1.2 poses, painted procedurally by scripts/art/paint_bovids.py and finished in Aseprite 1.3.17.2. ComfyUI coat studies were rendered (scripts/art/comfy_bovids_paint.py) but the paint script does not read them: no generated pixels are in these sprites. Krita 5.3.5 was attempted once and hung without output. All assets have reference status pending curation.

| key | origin | size | max | anchor | sha256 |
|---|---|---|---|---|---|
| `hus_cattle_idle` | authored | 69x63 | 72 | ground | `75fca830a9edd09e787d6456f04f0b8fa2d579276b7f99001233f7672d928acc` |
| `hus_cattle_act` | authored | 68x55 | 72 | ground | `493162109e827bb6c9f4545c775852aa44db568fa46660f2d05b40296c748557` |
| `hus_zebu_idle` | authored | 64x57 | 72 | ground | `3463ef239eead5e5c9fe1b683119c0ebc5e3cfef019cb5127ff97f9bd0b63a0d` |
| `hus_zebu_act` | authored | 61x57 | 72 | ground | `97ba635b73f6920ee86a4024e48b7f802dfbd6890dbf543fd892c5414acbf1ca` |
| `hus_buffalo_idle` | authored | 70x60 | 76 | ground | `7751cd0718af1241a9b009df54815f65ccdbcf1b3ac8fc8a2bfe4a91ee05d80c` |
| `hus_buffalo_act` | authored | 68x60 | 76 | ground | `00d276425d28e1547f4218749e46641c1ca8e8b0ea16ff78151ed4abd1ab4615` |

## Generated recipes

## Reproduce

```
# pose frames (scripts/art/poses_bovids/frames): rig.py with herd.py, then finish.lua (see export.py)
python scripts/art/paint_bovids.py --source scripts/art/poses_bovids/frames --stage <paint-stage>
Aseprite batch: scripts/art/poses_bovids/paint_finish.lua (paint-stage -> public/game/husbandry/bovids)
python scripts/art/register_art_set.py --config docs/husbandry-bovids-art.picks.json --stage <dir>
node scripts/generate-act1-art-registry.mjs
```
