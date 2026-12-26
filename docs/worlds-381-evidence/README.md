# Four target worlds · CAP-A1

The world picker in these captures is a staging fixture. It mounts above StreetBlockScene in a running build after all eight Phaser texture keys load. The fixture is confined to scripts/art/worlds. It does not add game controls, change saves or implement the capstone bench.

The initial compositions are on board #914. The mockups used earlier ComfyUI studies (#556), a DOM layout and Krita batch export. The production files are original pixel landscapes authored in Aseprite Lua. No study pixels or generated text are used in the shipped artwork. Study prompts, seeds and hashes are in scripts/art/worlds/studies.json.

## Inspection

- Compare act1-3x.png to the Act 1 crate and toolbox. Each row has one 80×56 card and one 384×120 backdrop. The sheet uses nearest-neighbour enlargement.
- Pick a world in each viewport. Desktop and tablet show the full 768×240 banner. A 390×844 phone crops 200 CSS pixels on each side and keeps the central 368×240. Cards are always 160×112. Only the evidence driver draws words.
- Ember Basin's twin rock formations and pale sun now fit on a phone. Saltglass has a bright orange star over white crust. Tidewarm shows a narrow sunset reflected between dark headlands. Glass Moon uses the same dark sky and cracked ice on both canvases.
- Read ART[worldId + '_card'] or ART[worldId + '_backdrop']. ACT1_ART supplies safe, focal, scale and cropsSides. Check hasArt before addArt and preserve the caller's procedural fallback. Independent review is required again after wiring.

## Reproduction

From the repository root with Aseprite 1.3.17.2, Python 3 and the repository's Node dependencies installed, run

~~~sh
aseprite -b --script scripts/art/worlds/paint.lua
aseprite -b --script scripts/art/worlds/sheet.lua
python scripts/art/worlds/register.py
node scripts/generate-act1-art-registry.mjs
node --test tests/act1-art-registry.test.mjs tests/space-capstone-art-registry.test.mjs
~~~

Use the local bb-capture tool with a muted headless browser, a separate scratch output folder, --scenes StreetBlockScene and --script scripts/art/worlds/capture.mjs. The driver clicks or taps all four choices per viewport and asserts image dimensions, crop, rows, visibility and separation. Phone input is emulated.
