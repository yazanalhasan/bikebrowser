# Bovids artwork

The paired frames for hus_buffalo, hus_zebu, hus_cattle use Blender 5.1.2 (Cycles CPU) and Aseprite 1.3.17.2. Each animal keeps one mesh recipe, camera scale and facing across both poses. Unchanged frames retain the sources in the per-file JSON. All assets have reference status pending curation.

| Frame | Size | SHA-256 |
|---|---|---|
| hus_cattle_idle | 69x63 | 00e0a4d2f669ccb5f75636efaa3ded7e7cde08292138add74c3e89803fb1b411 |
| hus_cattle_act | 68x55 | 881d9d299d145a80ebf77d163d658b3117394292a4e90d4a0a903f7c244923d8 |
| hus_zebu_idle | 64x57 | d71ad485be43aa0ecc7a81dd788038aa0180ebb9852ccb3526f4cba69d4cccf1 |
| hus_zebu_act | 61x57 | add040a0a104fac83401212d95aed7a0091d6f802b1b06dc177e9ca1f9ad2a2a |
| hus_buffalo_idle | 70x60 | 5954ca79e8b3e4b10833e4a02ef1008b5490cbeb2bd376c1be4e3e2b3ac2aa9b |
| hus_buffalo_act | 68x60 | ad0bdb3e1a150b817bcd8e1f061f21c80f1a815fe9311352478bc37fb2d717ea |

## Rebuild the paired poses

Run from the repository root with Blender and Aseprite installed. The exporter uses the executable paths in BLENDER and ASEPRITE when provided.

```
python scripts/art/poses_bovids/export.py
node scripts/generate-act1-art-registry.mjs
```

Use the per-frame provenance JSON for the untouched source assets. Refresh the art gates and screenshots after changing poses.
