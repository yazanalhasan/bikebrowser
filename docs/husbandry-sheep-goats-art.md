# Husbandry art: sheep and goats (card #726)

Card #726 restores the ComfyUI-painted pre-render set at 1c739c63~1. The grazing sheep's flat neck patch now carries fleece texture; the idle goat keeps its painted texture with readable horn and beard pixels, and the action goat is the idle goat grazing, built from the idle frame.

| Frame | Size | SHA-256 |
|---|---|---|
| `hus_sheep_idle` | 54x44 | `03e511e1928084abc05ee6398c77d4d64a7608478e786432bac866de124ad8d1` |
| `hus_sheep_act` | 56x40 | `023960eabbc1b44e2c931ac4e0c18fcc05df67228a7014f4700671697b0b9293` |
| `hus_goat_idle` | 53x54 | `0f7d66f5877495f66de0f7a79f61290738b58c5ddc13c9eaf49f49d39d815e39` |
| `hus_goat_act` | 56x36 | `88d32e693f5aa7aa992fd7047115f1797874077fafd7223794e9f683e36a3d0f` |

## Tool record

- Blender 5.1.2 pose renders remain reference only.
- The retained paint is the local ComfyUI SDXL + `bbact1style_v2` + `pixel-art-xl` pre-render at `1c739c63~1`; prompts and seeds are in the per-file JSON.
- Krita 5.3.5 successfully opened and exported the goat source during this pass.
- Pillow adds the idle goat horn/beard pixels and builds `hus_goat_act` from it (`act_from_idle.py`); Aseprite 1.3.17.2 performs the hard-alpha export and repaints the grazing head with `head.lua` (#1085).

## Rebuild

```
python scripts/art/poses_sheep_goats/paint_pre_render.py
node scripts/generate-act1-art-registry.mjs
```
