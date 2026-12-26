# Canids artwork (card #728)

The four dog pairs were painted from the `58db04c1~1` pre-render cuts. Blender supplied pose/facing reference only; ComfyUI used SDXL base, `bbact1style_v2`, `pixel-art-xl`, and ControlNet union. Krita normalized the selected PNGs (with non-fatal Fontconfig warnings), and Aseprite applied hard alpha plus the warm native-grid boundary. The sled pair retains the parent paint because its raised-paw action read more clearly than the controlled repaint. The existing silver fox is the finish target.

| key | size | sha256 | seed |
|---|---:|---|---:|
| `dog_sled_idle` | 54x64 | `7a3617a51cc90c81` | 2074 |
| `dog_sled_action` | 54x64 | `43a10d9e9faa8917` | 4074 |
| `dog_wool_idle` | 56x46 | `e0116ad4b70723aa` | 728301 |
| `dog_wool_action` | 56x52 | `3197b817538f6da4` | 728302 |
| `dog_mastiff_idle` | 76x66 | `d8ca07a12c4d058a` | 728101 |
| `dog_mastiff_action` | 75x67 | `8253324a3dc87df7` | 728102 |
| `dog_swahili_idle` | 64x60 | `7533ecee511fc621` | 728401 |
| `dog_swahili_action` | 64x59 | `bcc2e9d046fb791d` | 728402 |
| `fox_silver_idle` | 50x52 | `08e21403a1f05f53` | 2074 |
| `fox_silver_action` | 49x52 | `b6b639d7012c83c6` | 4000 |

## Rebuild

```powershell
python scripts/art/paint_canids.py --stage <stage> --pose-dir <blender-reference-dir>
python scripts/art/fix_canids_455.py block
python scripts/art/fix_canids_455.py legs
python scripts/art/fix_canids_455.py specks
node scripts/generate-act1-art-registry.mjs
python scripts/art/husbandry_evidence.py --group canids --ref dog_brown bighorn_sheep --ground dogpark_grass
```
