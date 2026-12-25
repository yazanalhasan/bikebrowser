# Scene inventory: backgrounds, objects, layouts, defects

Board card #525 (SCN-0), by `bikebrowser-scenes`. Game code: `df4dc436` (the branch adds docs only).

## How this was captured

- Production `vite build` served locally, headless Chromium with audio muted.
- Viewports 1280x720, 1024x768, 390x844 (touch). Each image in `docs/scene-inventory/` shows them left to right, scaled to the same height.
- Fresh save. Each scene was started directly at its **default spawn**; overlays were launched over the garage. 0 console, page, HTTP and request errors in the final run.

**Not covered:** walking around a scene, so on the phone (and in large scenes at any size) only the first camera view was seen; quest-dependent states (bridge building, unlocked map places, completed goals); later steps of the overlays; arrival from a neighbouring scene, which uses a different spawn. A scene with "none seen" below has had only that one view checked.

## Missing images

None found. All 694 art paths in `ASSET_MANIFEST` and the Act 1 registry exist on disk, and no scene requested a missing file. The placeholders are shapes drawn in code, listed per scene.

## Scenes

Scene files are in `src/renderer/game/scenes/`, layouts in `public/layouts/`. Art keys are shortened (`act1.` and the group prefix dropped). Zuzu, NPC sheets and HUD icons are left out of the object lists.

| Scene | Layout file | Background | Objects (art) | Drawn in code / placeholder | Seen in screenshots |
|---|---|---|---|---|---|
| [ZuzuGarageScene](scene-inventory/ZuzuGarageScene.jpg) | `zuzu-garage.layout.json`, `ebike-garage.layout.json` | `zuzugarage_wall_backdrop`, `zuzugarage_floor` | pegboard, workbench, zuzu_bike, toolbox, multi_tool, hex_key_set, parts_bin, beaker, string_lights, notebook, pencil, water_bottle, thermometer, bike map icon, e-bike frame and bench, battery station | doorway light, mats, window and wall rectangles | SCN-2 pegboard cut off; SCN-3 boxy doorway light |
| [StreetBlockScene](scene-inventory/StreetBlockScene.jpg) | `street-block.layout.json` | `lakeedge_grass`, `streetblock_road`, `streetblock_sidewalk` | houses (neighborhood atlas), cottonwood, mailbox, fire_hydrant, street_sign_blank, exclaim badge | none seen | Jamilla (follows Zuzu) stands over Mr. Chen at the default spawn (see Observed); #204 area not reached |
| [DogParkScene](scene-inventory/DogParkScene.jpg) | `dog-park.layout.json` | `dogpark_grass`, `dogpark_path` | three dogs, collar, water bowl, ball, benches, dirt patches, broken fence, cottonwood, creosote, ephedra | fence outline | SCN-1 "Leave Park" hidden at 1280x720 |
| [LakeEdgeScene](scene-inventory/LakeEdgeScene.jpg) | `lake-edge.layout.json` | `lakeedge_water_backdrop`, `lakeedge_grass` | cattail, cottonwood, cave_entrance, fishing_rod, boulders, contaminated spring, shell, sparkle | dock and posts, sand band, path | SCN-1 "Leave Lake" hidden; SCN-7 dock |
| [SportsFieldsScene](scene-inventory/SportsFieldsScene.jpg) | `sports-fields.layout.json` | `sportsfields_grass`, `sportsfields_court` | soccer ball, hoops, bleachers, drinking fountain, start flag, scoreboard, cottonwood | field lines, goals, bleacher pad, side bench, stumps | SCN-1 "Leave Fields" hidden; SCN-7 |
| [CommunityPoolScene](scene-inventory/CommunityPoolScene.jpg) | `community-pool.layout.json` | `lakeedge_grass`, `communitypool_deck`, `communitypool_pool_water` | clipboard, diving board, lifeguard chair, umbrellas, filter unit, slide, towel rack | fence, lounge chairs, blocks under slide and guard chair, lane lines | SCN-7 |
| [DesertEdgeScene](scene-inventory/DesertEdgeScene.jpg) | `desert-edge.layout.json` | `desertforaging_ground` | coyote, jackrabbit, javelina, agave, barrel cactus, creosote, lavender, ephedra, jojoba, mesquite, prickly pear, saguaro, yucca, wilted plant | sand path | phone: Home Street sign clipped and "Desert Edge" label under the side buttons (same area as #204) |
| [DesertTrailScene](scene-inventory/DesertTrailScene.jpg) | `desert-trail.layout.json` | `deserttrail_ground` | saguaro, shrubs, boulders, lizard, skull, crate, scavenge spot, signpost, trail marker | path and heat patch | none that blocks; "Leave Trail" is clipped at the left edge at 1024x768 before the camera moves |
| [MountainScene](scene-inventory/MountainScene.jpg) | `mountain.layout.json` | `mountain_ground`, `lakeedge_grass` | bighorn sheep, hawk, crystals, ponderosa pine, cave, spring, boulders, telescope | ledges, cliff marker, switchback path | SCN-8 |
| [OverworldScene](scene-inventory/OverworldScene.jpg) | `overworld.layout.json` | road and grass tiles | home and lock icons, dog, exclaim badge | zone rectangles | Zuzu stands on the Desert Mountain lock at the default spawn; chat button and D-pad cover map places (see Observed) |
| [WorldMapScene](scene-inventory/WorldMapScene.jpg) | none (`data/worldMapData.js`) | `worldmap_sky_day` | home icon (fresh save: only Neighborhood revealed) | terrain tiles, fog, buttons | SCN-6 phone heading hidden; cactus marks are #166 / #211; phone controls are #412 |
| [DesertForagingScene](scene-inventory/DesertForagingScene.jpg) | `desert-foraging.layout.json` | `desertforaging_ground` | saguaro, boulders, hawk, lizard, agave and yucca fiber, creosote resin, cactus water, lesson markers | ridge strip art | SCN-1 "Return to Map" partly covered at 1024x768; phone and tablet title pill is truncated or under the toast |
| [CopperMineScene](scene-inventory/CopperMineScene.jpg) | `copper-mine.layout.json` | `coppermine_wall_backdrop`, `coppermine_floor` | lanterns, mine cart, boulders, ores, wire spool, lesson markers, sparkle | entrance arch, beams, side blocks | SCN-9 |
| [SaltRiverScene](scene-inventory/SaltRiverScene.jpg) | `salt-river.layout.json` | `saltriver_water`, `saltriver_bank`, `lakeedge_grass` | fish, frog, heron, cattail, cottonwood, driftwood, stepping stones, samples, lesson markers | channel lines | SCN-1 "Return to Map" hidden |
| [DryWashScene](scene-inventory/DryWashScene.jpg) | `dry-wash.layout.json` | parallax sky, peaks, foothills, flat; baked ground; `drywash_bank` | broken bridge, monsoon sign, trail lock marker, saguaro, shrubs, barrel cactus, creosote, prickly pear | none seen | none new; see #411, #414 |
| [MaterialLabScene](scene-inventory/MaterialLabScene.jpg) | `material-lab.layout.json` | `materiallab_wall_backdrop`, `materiallab_floor` | utm_frame, utm_crosshead, balance scale, test coupons | panels, chart, buttons | SCN-5; phone overlaps are #203; the backdrop is strongly upscaled and soft |
| [ThermalRigScene](scene-inventory/ThermalRigScene.jpg) | none (computed in `LabRigBase.js`) | same as Materials Lab | burner_flame, thermometer | rig supports, rod, base | SCN-4, SCN-5, SCN-6, SCN-10 |
| [AltiplanoScene](scene-inventory/AltiplanoScene.jpg) | `altiplano.layout.json` | `altiplano_backdrop`, `altiplano_ground` | terraces, adobe hall, counter, records window, gate, stone walls, route and courtesy boards, scale, ponds, channel, ropes, quinoa, ichu, cairn, ore, brine jar, solar post, e-bike | none seen | none seen |

## Overlays

| Overlay | Layout file | Art | Seen in screenshots |
|---|---|---|---|
| [ExplainerScene (flat tire)](scene-inventory/ExplainerScene.jpg) | `flat-tire-explainer.layout.json` | all drawn in code (wheel, patch) | first step only; overflow on later steps is #279 |
| [CognitiveQuestScene (flat tire)](scene-inventory/CognitiveQuestScene.jpg) | `cognitive-flat-tire.layout.json` | all drawn in code | Home/Back buttons overlap the panel corner on the phone |
| [EbikeBenchScene](scene-inventory/EbikeBenchScene.jpg) | `ebike-bench.layout.json` | e-bike parts and icons | small phone preview bike with part chips over it is #174 |
| [BatteryPackScene](scene-inventory/BatteryPackScene.jpg) | `battery-pack.layout.json` | NMC cells, leads | none seen at stage 1 |

## Defect cards

| ID | Card | Owner | Defect | Screenshot |
|---|---|---|---|---|
| SCN-1 | #535 | engine-gameplay | Heat pill covers bottom exit labels | `DogParkScene.jpg`, `LakeEdgeScene.jpg`, `SportsFieldsScene.jpg`, `SaltRiverScene.jpg`, `DesertForagingScene.jpg` |
| SCN-2 | #536 | scenes | Garage pegboard cut off (starts at y=-83 / -59 / -21) | `ZuzuGarageScene.jpg` |
| SCN-3 | #537 | engine-gameplay | Garage doorway light is stacked rectangles | `ZuzuGarageScene.jpg` |
| SCN-4 | #538 | engine-gameplay | START TEST covers the thermal rig | `ThermalRigScene.jpg` |
| SCN-5 | #539 | engine-gameplay | Lab captions unreadable | `MaterialLabScene.jpg`, `ThermalRigScene.jpg` |
| SCN-6 | #540 | engine-gameplay | Phone headings under the title pill | `ThermalRigScene.jpg`, `WorldMapScene.jpg` |
| SCN-7 | #541 | scenes | Placeholder shapes: fields, pool, dock | `SportsFieldsScene.jpg`, `CommunityPoolScene.jpg`, `LakeEdgeScene.jpg` |
| SCN-8 | #542 | scenes | Placeholder shapes: mountain ledges | `MountainScene.jpg` |
| SCN-9 | #543 | scenes | Placeholder shapes: copper mine | `CopperMineScene.jpg` |
| SCN-10 | #544 | scenes | Thermal rig has no art | `ThermalRigScene.jpg` |

## Observed, not carded

These need a real walk-in to confirm; the direct start may have caused them.

- Home Street: Jamilla's label covers Mr. Chen's face at the default spawn (400,300). Jamilla follows Zuzu, and the spawn used when arriving from the garage is well clear of Mr. Chen.
- Neighborhood map: Zuzu on the Desert Mountain lock, and HUD buttons over map places.
- Toasts cover much of the middle of the phone screen while they are up.
- 9 of the 10 cognitive quests have no layout file. Launching `bridge_load_logic` by hand threw "Layout not found in cache" and stopped the game rendering. `startCognitiveQuest` has no caller and the only explainer link is to `flat_tire_reasoning`, so no player path was found. Check this before anything wires the other quests in.
