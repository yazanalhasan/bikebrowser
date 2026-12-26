# Desert car art for the Zagros road trials

The [standalone preview](zagros-car-evidence/index.html) works from a local checkout. Use the four buttons to fit equipment. Choose a road and a sample temperature independently. The preview shows artwork only. It does not calculate temperature or change a save.

![All sixteen equipment combinations](zagros-car-evidence/combinations.png)

## Asset contract

The 28 original PNGs in `public/game/zagros/` have reference status pending independent review. The texture prefix is `zagros.`. Use the slot names in `src/renderer/game/data/zagrosCarArt.js` to look up the generated ART entries. All sixteen vehicle states have the same 160 × 112 canvas with both tyre contacts on row 106. Preserve this common canvas when swapping textures.

| Equipment | Bit | Visible change |
| --- | ---: | --- |
| Cooling system | 1 | Turquoise airflow fan on the hood |
| Sand tires | 2 | Chunky tread with gold rims |
| Water tank | 4 | Blue side canister with a drop symbol |
| Roof rack | 8 | Rails, orange cargo and a rolled blanket |

Add the installed bits to index `DESERT_CAR_FRAMES`. For example, the fan and roof rack use index 9. Index 0 is `desert_car` and 15 is `desert_car_full`. The separate 48 × 48 icons use the same equipment IDs as the region data.

The 128 × 80 temperature gauge includes a bare dial and cold, optimal and hot frames. The needle pivot is (64, 64) in image coordinates. The cold and hot needles stay clear of the snowflake and flame. The check at the pivot is reserved for the optimal reading. Cooling strength represents thermostat opening or airflow. The blue tank is a water reserve and has no temperature meaning. No formulas, brands, numbers or lettering are baked into the artwork.

The four 1920 × 1080 backdrops use original pixel geometry drawn at 480 × 270 and enlarged at integer scale. The steep road climbs toward the right. Its centre tangent gives a preview angle of −17.2°. The gravel and pass outcrops use sloping facets, broken strata and loose scree. Locations are illustrative. Vehicle placement and tilt in the preview are examples for review, with no changes to engine scenes or game layouts.

## Reproduce

Run from the repository root with Blender 5.1, Aseprite 1.3, Python with Pillow, Node and the project dependencies installed. Override the default Windows paths with BLENDER and ASEPRITE as needed.

```powershell
python scripts/art/zagros/export.py
python scripts/art/zagros/instruments.py
python scripts/art/zagros/roads.py
node scripts/art/zagros/register.mjs
node scripts/generate-act1-art-registry.mjs
$files = (Get-ChildItem public/game/zagros -Filter *.png | Where-Object { $_.BaseName -match '^desert_|^temperature' }).FullName
python scripts/art/ebike_gates.py --files $files --json docs/zagros-car.gates.json
node --test tests/act1-art-registry.test.mjs tests/zagros-car-art.test.mjs
node scripts/art/zagros/capture.mjs
```

Per-file sources, tooling, sizes, seeds for scenery and hashes are in [the provenance record](zagros-car.provenance.json). The [Act 1 comparison](zagros-car-evidence/act1_3x.png) shows the original bicycle beside both ends of the equipment range at 3×. The evidence folder includes all four roads at 1280 × 720, 1024 × 768 and 390 × 844. Capture uses a muted headless browser and checks the sixteen frames at every size.
