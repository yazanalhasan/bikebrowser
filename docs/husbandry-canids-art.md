# Canids artwork

The paired frames for dog_mastiff, dog_sled, dog_wool, dog_swahili use Blender 5.1.2 (Cycles CPU) and Aseprite 1.3.17.2. Each animal keeps one mesh recipe, camera scale and facing across both poses. Unchanged frames retain the sources in the per-file JSON. All assets have reference status pending curation.

| Frame | Size | SHA-256 |
|---|---|---|
| dog_sled_idle | 55x64 | 082dfaf4d411d074ede8b603c5a6d141c1d9bfda30ca5a1e6c996aa006366378 |
| dog_sled_action | 55x64 | 3fd777312e01529ad9bc0500dc4e7f30830512b1456de79db75d3b34138cb6bb |
| dog_wool_idle | 56x49 | 9312ba6291ae693745fd1e377cd2d6cb28d04ecb3fd96bb096687d9ae4d0aab6 |
| dog_wool_action | 56x49 | 28096f184b353cce5fde0d1270bc2eade152b9eeb673f8703832db4a3644acd9 |
| dog_mastiff_idle | 77x66 | 4a201577f8f268603cb48b093ba2832ab6bb726c93bf6bfc531891ea2ec4f51a |
| dog_mastiff_action | 77x66 | 65050897262d4740e9e2e3f70b98c5ecc106614ec3f818f0858eca4e7ddeb5ea |
| dog_swahili_idle | 64x61 | 07e1a5e99a58762deb39b215b5b265ba8b8a7f5ce032cfd5a595694984d11d96 |
| dog_swahili_action | 64x61 | 82aa776b1128dc1ed69159bdefdd29305d3cc83334d82c1bc4d6c0f90e471840 |
| fox_silver_idle | 50x52 | 08e21403a1f05f53eb2baad98f502f20fa6069cc58e9410491facdcb360e3084 |
| fox_silver_action | 49x52 | b6b639d7012c83c6fda6af70bd692e19b71bbf46f64a10063fea874e3a5e357f |

## Rebuild the paired poses

Run from the repository root with Blender and Aseprite installed. The exporter uses the executable paths in BLENDER and ASEPRITE when provided.

```
python scripts/art/poses_canids/export.py
node scripts/generate-act1-art-registry.mjs
```

Use the per-frame provenance JSON for the untouched source assets. Refresh the art gates and screenshots after changing poses.
