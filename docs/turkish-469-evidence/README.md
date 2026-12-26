# AT-4 · Anatolia (#469)

The preview starts with a stock trail motorcycle in daylight. The four controls add a larger gold tank, tread blocks, a cyan windshield and a strapped tool roll. Dusk changes only the valley backdrop. This is new art with no previous scene to compare.

The temporary overlay in scripts/art/trail/capture.mjs checks that all 29 keys exist in the running game's Phaser cache and then displays the registered PNGs over StreetBlockScene. Clicks exercise the desktop and tablet previews. A phone emulator uses touch and a center crop. Each control is 60 × 60 CSS pixels. The capture checks the 44 px minimum and viewport bounds.

Production layout, navigation, dialogue and motorcycle bench interaction belong to #465 and #466. No gameplay or save logic is included. The four landmarks are symbolic selections in the preview. Their positions carry no geographic meaning.

## Reading the sheets

- act1-3x.png shows the Act 1 crate and toolbox beside the stock and equipped motorcycle. The second row shows Cappadocia, Pamukkale, Göbekli Tepe and a caravanserai. A question mark, a book and a quill stand for the three guides without portraying anyone. The remaining icons show the upgrades.
- states.png shows masks 0 through 15, left to right, top to bottom. All states share an orthographic camera and a 160 × 144 transparent frame. The axles stay fixed.
- Keys start with turkish. Use trail_motorcycle for the base, trail_motorcycle_full for all upgrades and append an underscore plus the upgrade name for single upgrades. Other combinations use an underscore and two decimal digits. Bits 1, 2, 4 and 8 correspond to fuel_tank, knobby_tires, windshield and tool_roll. These are also the icon names.

## Reproduction

From the repository root run python scripts/art/trail/export.py with BLENDER and ASEPRITE set to the executables. The Blender model renders on CPU. Aseprite reduces the double-size frames and inks the edges. Run Aseprite in batch mode with --script scripts/art/trail/paint.lua and then --script scripts/art/trail/sheet.lua in separate runs.

Run python scripts/art/trail/register.py with Pillow, followed by node scripts/generate-act1-art-registry.mjs. The per-file hashes and tool records are in ../turkish-469.provenance.json. Test with node --test tests/act1-art-registry.test.mjs tests/turkish-art.test.mjs. Run muted bb-capture with --scenes StreetBlockScene --script scripts/art/trail/capture.mjs for the six previews.
