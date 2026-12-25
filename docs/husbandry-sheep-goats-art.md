# Sheep Goats artwork

The paired frames for hus_goat, hus_sheep use Blender 5.1.2 (Cycles CPU) and Aseprite 1.3.17.2. Each animal keeps one mesh recipe, camera scale and facing across both poses. Unchanged frames retain the sources in the per-file JSON. All assets have reference status pending curation.

| Frame | Size | SHA-256 |
|---|---|---|
| hus_sheep_idle | 55x44 | 51aea1ea1adeb2bc7533824202f6118c4bf9bebc529910f17b900866bf399ec1 |
| hus_sheep_act | 54x40 | 6d740e4b4f22cfa7fe6711997825f95d40130e2535e7f07bb5f704e516ff7b89 |
| hus_goat_idle | 54x48 | f4d16c455e9f7b1d07802d99103d46bab307eae9ce88b96c16b35e739270fde9 |
| hus_goat_act | 54x47 | b5ba4c967082df38a4bc7beaee389f88e1e750d7b10d3f46eb79dd7d305d7393 |

## Rebuild the paired poses

Run from the repository root with Blender and Aseprite installed. The exporter uses the executable paths in BLENDER and ASEPRITE when provided.

```
python scripts/art/poses_sheep_goats/export.py
node scripts/generate-act1-art-registry.mjs
```

Use the per-frame provenance JSON for the untouched source assets. Refresh the art gates and screenshots after changing poses.
