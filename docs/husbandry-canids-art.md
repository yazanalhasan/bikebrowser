# Canids artwork (card #728)

The four dog pairs were painted from the `58db04c1~1` pre-render cuts. Blender supplied pose/facing reference only; ComfyUI used SDXL base, `bbact1style_v2`, `pixel-art-xl`, and ControlNet union. Krita normalized the selected PNGs (with non-fatal Fontconfig warnings), and Aseprite applied hard alpha plus the warm native-grid boundary. The sled pair retains the parent paint because its raised-paw action read more clearly than the controlled repaint. The existing silver fox is the finish target.

| key | size | sha256 | seed |
|---|---:|---|---:|
| `dog_sled_idle` | 54x64 | `ee1f15adb590aa75` | 2074 |
| `dog_sled_action` | 54x64 | `4a69ad75c18c4d1e` | 4074 |
| `dog_wool_idle` | 56x46 | `567acee6a812d4e0` | 728301 |
| `dog_wool_action` | 56x52 | `a78df82698319cae` | 728302 |
| `dog_mastiff_idle` | 76x66 | `cf58a108e804940c` | 728101 |
| `dog_mastiff_action` | 76x67 | `4c4b64f1507ec891` | 728102 |
| `dog_swahili_idle` | 64x60 | `c2d6fd29f546c316` | 728401 |
| `dog_swahili_action` | 64x59 | `16fe84541e998271` | 728402 |
| `fox_silver_idle` | 50x52 | `08e21403a1f05f53` | 2074 |
| `fox_silver_action` | 49x52 | `b6b639d7012c83c6` | 4000 |

## Rebuild

```powershell
python scripts/art/paint_canids.py --stage <stage> --pose-dir <blender-reference-dir>
python scripts/art/husbandry_evidence.py --group canids --ref dog_brown bighorn_sheep --ground dogpark_grass
```
