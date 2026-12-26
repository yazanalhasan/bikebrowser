# Repair workshops · board 616

Open index.html locally and select a workshop, starting with bicycle and e-bike. Each station uses a transparent ground-anchored rig_<id> on a workshop_<vehicle> backdrop. The phone layout enlarges the selected part. These are standalone art previews. They do not run the game's repair steps or demonstrate safety prompts.

Compare act1_3x.png with the existing Act 1 toolbox in the same sheet. The desktop, tablet and phone files show each room at the preview's display scale. All 32 slots await independent review.

## Rebuild from the repository root

Use Blender 5.1.2, Aseprite 1.3.17.2, Python with Pillow and the repository's Node dependencies with Playwright Chromium. Use an empty staging directory outside the repository. In PowerShell with the programs on PATH run

```powershell
$stage = (New-Item -ItemType Directory -Path (Join-Path $env:TEMP ([guid]::NewGuid().ToString()))).FullName
blender -b -t 3 --factory-startup --python-exit-code 1 -P scripts/art/rigs/parts.py -- "$stage"
Get-ChildItem "$stage/*.png" | ForEach-Object {
  aseprite -b --script-param "input=$($_.FullName)" --script-param "output=$pwd/public/game/rigs/$($_.Name)" --script scripts/art/rigs/finish.lua
}
python scripts/art/rigs/shops.py
python scripts/art/rigs/register.py
node scripts/generate-act1-art-registry.mjs
node scripts/art/rigs/capture.mjs
node --test tests/act1-art-registry.test.mjs tests/repair-rig-art.test.mjs
```

## Brake revisions for review 1043

In brakes-before-after.png the earlier sprites are on the left and corrections on the right. The bicycle shows the top of the wheel in cross section. The two pad faces align with the silver rim below the tread. The aircraft wheel shows the brake inside the wheel, with a separate striped ground chock. For just these Blender renders append brakes tire_brake after the staging directory. Keep the original output filenames for the Aseprite finishing pass.
