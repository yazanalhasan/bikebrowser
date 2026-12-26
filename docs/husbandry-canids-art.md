# Canids artwork (card #728)

The four dog pairs were painted from the `58db04c1~1` pre-render cuts. Blender supplied pose/facing reference only; ComfyUI used SDXL base, `bbact1style_v2`, `pixel-art-xl`, and ControlNet union. Krita normalized the selected PNGs (with non-fatal Fontconfig warnings), and Aseprite applied hard alpha plus the warm native-grid boundary. The sled pair retains the parent paint because its raised-paw action read more clearly than the controlled repaint. The existing silver fox is the finish target.

| key | size | sha256 | seed |
|---|---:|---|---:|
| `dog_sled_idle` | 54x64 | `ee1f15adb590aa75` | 2074 |
| `dog_sled_action` | 54x64 | `f9f1b367a6842369` | 4074 |
| `dog_wool_idle` | 56x46 | `66acd9f0d0e9ba01` | 728301 |
| `dog_wool_action` | 56x52 | `928d24b66a41afd4` | 728302 |
| `dog_mastiff_idle` | 76x66 | `cf58a108e804940c` | 728101 |
| `dog_mastiff_action` | 76x67 | `4c4b64f1507ec891` | 728102 |
| `dog_swahili_idle` | 64x60 | `c2d6fd29f546c316` | 728401 |
| `dog_swahili_action` | 64x59 | `ffefcb79d72f3fef` | 728402 |
| `fox_silver_idle` | 50x52 | `08e21403a1f05f53` | 2074 |
| `fox_silver_action` | 49x52 | `b6b639d7012c83c6` | 4000 |

## Rebuild

```powershell
python scripts/art/paint_canids.py --stage <stage> --pose-dir <blender-reference-dir>
python scripts/art/husbandry_evidence.py --group canids --ref dog_brown bighorn_sheep --ground dogpark_grass
```

## Direction and preview verification (#728, #904)

The dogs face left. The silver fox faces right. The manifest supplies native facing to faceTravel for both frames of each animal. Run node --test tests/canids-facing.test.mjs tests/husbandry-art-registry.test.mjs tests/act1-art-registry.test.mjs to verify the assets and travel in both directions.

In docs/husbandry-canids-art-evidence, before.png shows the prior 58db04c1 poses. The StreetBlockScene screenshots use the comparison driver from 255e7835 (scripts/art/capture_canids.mjs) in the running game. The driver stages the textures beside Act 1 references at 1x and 3x. These captures do not verify natural encounters or scene wiring. The other three images are standalone sheets. No animal pixels changed during direction verification.

## Review corrections (#1076)

To reproduce the four cuts exactly, export public/game/husbandry/canids from b8ee8164b7f5d162f15023aad577deb521ce67ae into a separate input folder. Run Aseprite from the repository root with `-b --script-param input=<input-folder> --script scripts/art/poses_canids/retouch.lua` after the previous paint pass and before updating hashes. The pixel coordinates apply only to those selected cuts.

Compare review-before.png and review-after.png at 8x. The top row shows the Swahili dog's neck and flank and the sled dog's shaded far foreleg. The lower row shows the wool dog's cleaned action and idle outlines. The refreshed scene previews are staged comparisons. Natural encounter review remains pending.
