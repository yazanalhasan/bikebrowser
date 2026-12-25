# HUD icon slots (P4 hookup)

> **Status verified 2026-12-24** (main @ 63b95522): `HUD_ICON_ART` in `src/renderer/game/ui/hudIcons.js` has **97 entries** and `pendingHudIcons()` returns **0**; `public/assets/game/ui/icons/` holds 97 files and the manifest lists 97 `hud_icon` entries. The switch is **still off by default**: `hudIconsEnabled()` is true only with `?hudicons` in the URL or localStorage `bikebrowser_hud_icons` = `1`; the consumer is `components/HudIcon.jsx` used from `GameContainer.jsx`. Turning it on by default is an open owner decision (audit item 4). Not re-verified in a browser in this docs pass.

Generated from `src/renderer/game/ui/hudIcons.js`. A test fails if a slot is missing here.

The HUD and inventory still show emoji. Each row below is a slot where a painted 32 x 32 icon (or a 16 x 16 icon drawn at 2x) can be plugged in. **The owner approved the painted 32 x 32 look for all 100 slots (the last 3, Altiplano items, are `reference` art added 2026-12-24 and not yet owner-approved) (Card #44, 2026-12-23), and every slot now has art in `HUD_ICON_ART`.** The switch is still off by default, so the emoji shows until `?hudicons` is added or the saved setting is on.

To see painted icons (art exists for all 97 slots): add `?hudicons` to the address, or set localStorage `bikebrowser_hud_icons` to `1`. With the switch off, or for a slot with no art, the emoji shows exactly as before.

To add an approved icon: put the file under `public/`, add it to `docs/act1-art-manifest.json` with its provenance, and add `'<slot>': '/path/to/file.png'` to `HUD_ICON_ART`.

Pending: 0 icons. Approved or reference: 100 icons (13 HUD buttons and marks, 3 toast marks, 80 items, 4 shop rows), in `public/assets/game/ui/icons/`.

## HUD buttons and marks

| Slot | Shows today | What it is |
|---|---|---|
| `hud:home` | 🏠 | home |
| `hud:quests` | 📋 | quests |
| `hud:shop` | 🏪 | shop |
| `hud:inventory` | 🎒 | inventory |
| `hud:notebook` | 📓 | notebook |
| `hud:crafting` | ⚗️ | crafting |
| `hud:milestones` | 🏆 | milestones |
| `hud:sound_on` | 🔊 | sound on |
| `hud:sound_off` | 🔇 | sound off |
| `hud:assistant` | 🧠 | assistant |
| `hud:pause` | ⏸️ | pause |
| `hud:resume` | ▶️ | resume |
| `hud:item_fallback` | 📦 | item fallback |

## Toast marks

| Slot | Shows today | What it is |
|---|---|---|
| `toast:critical` | 🚨 | critical |
| `toast:warning` | ⚠️ | warning |
| `toast:info` | 💡 | info |

## Items

| Slot | Shows today | What it is |
|---|---|---|
| `item:tire_lever` | 🔧 | Tire Lever |
| `item:patch_kit` | 🩹 | Patch Kit |
| `item:basic_pump` | 💨 | Basic Pump |
| `item:wrench` | 🔩 | Wrench |
| `item:inner_tube` | ⭕ | Inner Tube |
| `item:chain_lube` | 🫗 | Chain Lube |
| `item:multi_tool` | 🛠️ | Multi-Tool |
| `item:tool_rack` | 🗄️ | Tool Rack |
| `item:creosote_leaves` | 🌿 | Creosote Leaves |
| `item:mesquite_pods` | 🫘 | Mesquite Pods |
| `item:prickly_pear_fruit` | 🍐 | Prickly Pear Fruit |
| `item:prickly_pear_pads` | 🌵 | Prickly Pear Pads |
| `item:saguaro_fruit` | 🔴 | Saguaro Fruit |
| `item:jojoba_seeds` | 🫒 | Jojoba Seeds |
| `item:barrel_cactus_pulp` | 💧 | Barrel Cactus Pulp |
| `item:ephedra_stems` | 🪵 | Ephedra Stems |
| `item:yerba_mansa_root` | 🫚 | Yerba Mansa Root |
| `item:desert_lavender_flowers` | 💜 | Desert Lavender |
| `item:agave_fiber` | 🧵 | Agave Fiber & Sap |
| `item:yucca_root` | 🌴 | Yucca Root |
| `item:bio_sample_agave` | 🧬 | Agave Tissue Sample |
| `item:bio_sample_bacteria` | 🦠 | Desert Soil Bacteria |
| `item:palo_verde_pods` | 🫘 | Palo Verde Pods |
| `item:healing_salve` | 🧴 | Healing Salve |
| `item:energy_cake` | 🍰 | Desert Energy Cake |
| `item:stimulant_tea` | 🍵 | Mormon Tea |
| `item:wound_poultice` | 🩹 | Wound Poultice |
| `item:calming_tea` | ☕ | Lavender Focus Tea |
| `item:sun_balm` | ☀️ | Desert Sun Balm |
| `item:hydration_jelly` | 🧊 | Cactus Water Jelly |
| `item:plant_composite` | 🧱 | Plant Composite |
| `item:protective_coating` | 🛡️ | Protective Coating |
| `item:scrap_metal` | 🔩 | Scrap Metal |
| `item:scrap_rubber` | ⚫ | Scrap Rubber |
| `item:raw_rubber` | 🟤 | Raw Rubber |
| `item:fiber` | 🧵 | Fiber |
| `item:copper_wire` | 🧶 | Copper Wire |
| `item:aluminum` | 🪨 | Aluminum |
| `item:components` | 🔌 | Electronic Components |
| `item:circuit_boards` | 💚 | Circuit Boards |
| `item:lithium_cell` | 🔋 | Lithium Cell (18650) |
| `item:nickel_strip` | 🔗 | Nickel Strip |
| `item:casing_material` | 📦 | Casing Material |
| `item:tire_material` | 🛞 | Tire Material |
| `item:inner_tube_material` | ⭕ | Inner Tube Material |
| `item:brake_pads` | 🛑 | Brake Pads |
| `item:steel_tubing` | 🔧 | Steel Tubing |
| `item:brackets` | 📎 | Brackets |
| `item:frame_components` | 🚲 | Frame Components |
| `item:wiring_harness` | 🔌 | Wiring Harness |
| `item:basic_sensor` | 📡 | Basic Sensor |
| `item:motor_controller_kit` | 🖥️ | Controller Kit |
| `item:display_unit` | 📟 | Display Unit |
| `item:tested_cell` | ✅ | Tested Cell |
| `item:cell_holder` | 🧱 | Cell Holder |
| `item:bms_module` | 🛡️ | BMS Module |
| `item:battery_pack_kit` | 🔋 | Battery Pack Kit |
| `item:wheel_assembly` | ⭕ | Wheel Assembly |
| `item:brake_assembly` | 🛑 | Brake Assembly |
| `item:drivetrain_assembly` | ⛓️ | Drivetrain Assembly |
| `item:ebike_conversion_kit` | ⚡ | E-Bike Kit |
| `item:pickaxe` | ⛏️ | Pickaxe |
| `item:drill` | 🔩 | Mining Drill |
| `item:surface_copper` | 🟢 | Surface Copper |
| `item:deep_copper` | 🔶 | Deep Copper Ore |
| `item:wire_spool` | 🧶 | Wire Spool |
| `item:yucca_fiber` | 🧵 | Yucca Fiber |
| `item:jojoba_extract` | 🫧 | Jojoba Extract |
| `item:creosote_resin` | 🧴 | Creosote Resin |
| `item:cactus_water` | 💧 | Cactus Water |
| `item:algae_sample` | 🧪 | Algae Sample |
| `item:microbial_sample` | 🔬 | Microbial Sample |
| `item:river_minerals` | 💎 | River Minerals |
| `item:reed_fiber` | 🌿 | Reed Fiber |
| `item:mesquite_wood_sample` | 🪵 | Mesquite Wood Sample |
| `item:copper_ore_sample` | 🟤 | Copper Ore Sample |
| `item:steel_sample` | 🔩 | Steel Bracket |

## Shop rows

| Slot | Shows today | What it is |
|---|---|---|
| `shop:tool_rack` | 🗄️ | Tool Rack |
| `shop:work_light` | 💡 | Work Light |
| `shop:repair_stand` | 🔩 | Repair Stand |
| `shop:extra_patch_kit` | 🩹 | Extra Patch Kit |

## Emoji not on a slot yet

These are emoji inside a line of text in `GameContainer.jsx` (panel titles, pause-menu rows, quest-track marks, the slider labels, the d-pad arrows, the physics readout). They are left as they are; each needs a decision on whether it becomes an icon or plain words.
