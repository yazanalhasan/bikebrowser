# SW-4 · Reef boat and coast (#493)

The six coast images show a temporary preview over StreetBlockScene. The capture driver checks all 28 Phaser textures, then displays the registered images in an isolated DOM overlay. The base boat starts at high tide. Clicks on desktop and tablet and taps on the emulated phone add each upgrade, then switch to low tide. The preview checks the control bounds and a 44 px minimum. The phone crops the background at the sides.

This is new art. There was no earlier scene screenshot. The preview does not exercise navigation, quests, collision, progression or saving. Production layout and in-game review belong to #495. Motorboat work is separate (#573).

## Keys and evidence

- Use the swahili. prefix for every slot. The two swahili_creek_high and swahili_creek_low backgrounds share a 480 × 270 frame.
- In act1-3x.png the Act 1 crate and toolbox sit alongside the two boat endpoints. Below are saadani_park, wami_river and zanzibar_port. These are illustrative map markers. The fish, book and compass stand for the fisher, storyteller and guardian. No portraits or factual text.
- states.png reads across rows from mask 0 through 15. Every boat uses the same 160 × 144 frame and ground anchor. Bits 1, 2, 4 and 8 are lateen_sail, hull_caulking, reef_keel and spice_cargo respectively. These names also identify the 48 × 48 icons.
- Mask 0 uses reef_boat. Single upgrades append an underscore and the upgrade name. Mask 15 uses reef_boat_full. Other combinations append an underscore and two decimal digits.
- Source tools and PNG hashes are in ../swahili-493.provenance.json.

## Reproduce from repository root

1. Run python scripts/art/coast/export.py with BLENDER and ASEPRITE set to their executables. The script renders on CPU and finishes each state in Aseprite.
2. Run Aseprite in batch mode with --script scripts/art/coast/paint.lua and then --script scripts/art/coast/sheet.lua in separate runs.
3. Run python scripts/art/coast/register.py with Pillow installed, then node scripts/generate-act1-art-registry.mjs.
4. Run node --test tests/act1-art-registry.test.mjs tests/swahili-art.test.mjs.
5. Use muted local bb-capture with --scenes StreetBlockScene --script scripts/art/coast/capture.mjs. Keep the coast-base and coast-full screenshots for each viewport.
