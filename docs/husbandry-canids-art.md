# Canids artwork (card #728)

The four dog pairs were painted from the `58db04c1~1` pre-render cuts. Blender supplied pose/facing reference only; ComfyUI used SDXL base, `bbact1style_v2`, `pixel-art-xl`, and ControlNet union. Krita normalized the selected PNGs (with non-fatal Fontconfig warnings), and Aseprite applied hard alpha plus the warm native-grid boundary. The sled pair retains the parent paint because its raised-paw action read more clearly than the controlled repaint. The existing silver fox is the finish target.

| key | size | sha256 | seed |
|---|---:|---|---:|
| `dog_sled_idle` | 56x65 | `b5f21bbfed2d1f3b` | 2074 |
| `dog_sled_action` | 56x65 | `9f2e89346a6c2e9f` | 4074 |
| `dog_wool_idle` | 58x47 | `12c003d95820357c` | 728301 |
| `dog_wool_action` | 58x53 | `5562cc2506559436` | 728302 |
| `dog_mastiff_idle` | 78x67 | `fff1cdf0580b7ab9` | 728101 |
| `dog_mastiff_action` | 78x68 | `c5b2613f75e8cf3f` | 728102 |
| `dog_swahili_idle` | 66x61 | `7465965091e9e646` | 728401 |
| `dog_swahili_action` | 66x60 | `fab07db829e16d39` | 728402 |
| `fox_silver_idle` | 52x53 | `28d35eb9805ed681` | 2074 |
| `fox_silver_action` | 68x46 | `f1a76e6e392fafa8` | 4007 |

Card #431 (ChatGPT FIX on 48fb6a9d): `fox_silver_action` is now a pounce (`scripts/art/pounce_fox.py`, seed 4007, then `pad_canids.lua` and `fox_pounce_face.lua`). Every sprite has 1 px clear at the left, top and right; the feet stay on the bottom row.

## Rebuild

```powershell
python scripts/art/paint_canids.py --stage <stage> --pose-dir <blender-reference-dir>
python scripts/art/pounce_fox.py --stage <stage>
Aseprite -b --script-param input=<cut> --script-param output=<sprite> [--script-param despeckle=1 --script-param outline=1 | declump=1] --script scripts/art/pad_canids.lua
Aseprite -b --script-param file=public/game/husbandry/canids/fox_silver_action.png --script scripts/art/fox_pounce_face.lua
```

Evidence: `docs/husbandry-canids-art-evidence/` holds captures of the running game (`scripts/art/capture_canids.mjs`): the ten sprites, staged over StreetBlockScene with the HUD hidden, at 1x and 3x beside Act 1 `dog_brown` (mirrored to face left) and `bighorn_sheep`. No scene draws these sprites yet, so this is not a wired-in review.
