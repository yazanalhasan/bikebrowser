# Repair workshops · board 616

Open index.html locally and select a workshop, starting with bicycle and e-bike. Each station uses a transparent ground-anchored rig_<id> on a workshop_<vehicle> backdrop. The phone layout enlarges the selected part. These are standalone art previews. They do not run the game's repair steps or demonstrate safety prompts.

Compare act1_3x.png with the existing Act 1 toolbox in the same sheet. The desktop, tablet and phone files show each room at the preview's display scale. All 32 slots await independent review.

## Rebuild from the repository root

Use Blender 5.1.2, Aseprite 1.3.17.2, ComfyUI 0.22.0 with sd_xl_base_1.0, sdxl_vae, bbact1style_v2, pixel-art-xl and controlnet-union-sdxl promax, Python with Pillow and NumPy, and the repository's Node dependencies with Playwright Chromium. Start ComfyUI first. Use empty staging directories outside the repository. In PowerShell with the programs on PATH run

```powershell
$stage = (New-Item -ItemType Directory -Path (Join-Path $env:TEMP ([guid]::NewGuid().ToString()))).FullName
blender -b -t 3 --factory-startup --python-exit-code 1 -P scripts/art/rigs/parts.py -- "$stage/render"
Get-ChildItem "$stage/render/*.png" | ForEach-Object {
  aseprite -b --script-param "input=$($_.FullName)" --script-param "output=$stage/flat/$($_.Name)" --script scripts/art/rigs/finish.lua
}
python scripts/art/rigs/shops.py
python scripts/art/rigs/restyle.py --comfy http://127.0.0.1:8188 --flat "$stage/flat" --out "$stage/styled"
Copy-Item "$stage/styled/*.png" public/game/rigs/
aseprite -b --script scripts/art/rigs/hangar_lamps.lua
python scripts/art/rigs/register.py
node scripts/generate-act1-art-registry.mjs
node scripts/art/rigs/capture.mjs
node --test tests/act1-art-registry.test.mjs tests/repair-rig-art.test.mjs
```

Run shops.py before every restyle.py run: the restyle reads the backdrops from public/game/rigs, so restyling an already restyled backdrop gives a different picture.

## Changes after the audit of 46a11600

- Flat tire shows the tube pulled out of the tyre, with the patch on it, its valve and two levers.
- Brakes show the wheel from the side with the caliper over the top and the red pad on the silver rim.
- All 32 pictures are repainted by restyle.py for textured Act 1 style shading. Each part keeps its silhouette, size and 1 px contour.
- The eight rooms have their own wall, openings, floor, lamps and dressing. The benches stay at the same three places.
- Rig art is not loaded at boot. A rig scene loads `rigArtLoads(room, stations)` when it opens. No rig scene exists on this branch.

brakes-before-after.png records the earlier review 1043 change and does not show the current sprites.

## Hangar lamp correction (#1232)

After the surface pass, Aseprite restores plain copper shades and warm light across the three hangar stations. To reproduce the correction alone, start with workshop_airplane.png from 45db9f02f86967668a55d847e55168d01257479f and run the rebuild commands starting at hangar_lamps.lua. Compare the original left lamp with the correction in lamp-comparison.png. The three airplane previews show all lamps at desktop, tablet and phone sizes where visible.
