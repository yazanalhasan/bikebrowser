# Small Animals artwork

The paired frames for hus_cat use Blender 5.1.2 (Cycles CPU) and Aseprite 1.3.17.2. Each animal keeps one mesh recipe, camera scale and facing across both poses. Unchanged frames retain the sources in the per-file JSON. All assets have reference status pending curation.

| Frame | Size | SHA-256 |
|---|---|---|
| hus_cat_idle | 34x39 | e8aa19c032ba07e0c6b0c8852343447f991406f598b3072a2d609cbd922c46c9 |
| hus_cat_act | 40x28 | 5497e24982e2f5fe07167819b88b80f97016cf3ba243efa9479fa4f3a1740990 |
| hus_guineapig_idle | 30x21 | 946c8a8cea4efc9aef33b54b665e5d16cf243f7bffc1b3bf92dce619ba511e6b |
| hus_guineapig_act | 32x25 | ee507378adb32042ae1d8dcd53cbdfcc713dee63dc8b2b9c0efc190c3dd0c89c |

## Rebuild the paired poses

Run from the repository root with Blender and Aseprite installed. The exporter uses the executable paths in BLENDER and ASEPRITE when provided.

```
python scripts/art/poses_small_animals/export.py
node scripts/generate-act1-art-registry.mjs
```

Use the per-frame provenance JSON for the untouched source assets. Refresh the art gates and screenshots after changing poses.
