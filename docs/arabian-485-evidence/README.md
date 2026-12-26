# AR-4 · Arabian coast (#485)

The six staged captures show the new kit before and after installing all four upgrades and switching the harbor from day to dusk. There was no earlier version of this scene. The temporary overlay in scripts/art/dhow/capture.mjs checks all 28 textures in the running game's Phaser cache, then displays the registered PNGs in a DOM preview over StreetBlockScene. Clicks exercise the desktop and tablet previews. The phone uses touch emulation and a center crop. Each control is 60 × 60 CSS pixels.

Production navigation, layout, dialogue and bench interaction belong to #481 and #482. No gameplay or save logic is included. The four inland markers are symbolic choices on the preview, not a map of their geographic positions.

## Reading the sheets

- act1-3x.png shows the Act 1 crate and toolbox beside the base and equipped dhow. The second row shows Hegra, Elephant Rock, Jabal Ikmah and the Hejaz Railway. The third row has textile rolls for the trader, a pearl for the diver and the four upgrade icons. No portraits.
- states.png shows masks 0 through 15, left to right, top to bottom. A raised stern cabin, navy hull, high prow and red-edged sails distinguish this vehicle from the reef boat. All states share one orthographic camera and a 160 × 144 transparent ground frame.
- Texture keys start with arabian. Use coastal_dhow for the base, coastal_dhow_full for all upgrades and append an underscore plus the upgrade name for single upgrades. Other combinations use an underscore and two decimal digits. Bits 1, 2, 4 and 8 correspond to sail_rigging, hull_reinforcement, navigation_light and cargo_hold. These are also the icon names.

## Reproduction

From the repository root run python scripts/art/dhow/export.py with BLENDER and ASEPRITE set to the executables. The Blender model renders on CPU. Aseprite resolves the double-size frames and inks the edges. Run Aseprite in batch mode with --script scripts/art/dhow/paint.lua and then --script scripts/art/dhow/sheet.lua in separate runs.

Run python scripts/art/dhow/register.py with Pillow, followed by node scripts/generate-act1-art-registry.mjs. The per-file hashes and tool records are in ../arabian-485.provenance.json. Test with node --test tests/act1-art-registry.test.mjs tests/arabian-art.test.mjs. Run muted bb-capture with --scenes StreetBlockScene --script scripts/art/dhow/capture.mjs for the six previews.
