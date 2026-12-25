# Repair rigs and demo scenes

One demo scene per build, three hands-on stations per scene. Only the
bicycle has a scene so far; the data for all eight builds is written.

| Piece | File |
|---|---|
| Content: steps, tools, failures, concept, unlock, notebook card | `src/renderer/game/data/repairRigs.js` |
| Step rules (pure, no Phaser, no save) | `src/renderer/game/systems/repairRigEngine.js` |
| The shared scene | `src/renderer/game/scenes/RepairRigScene.js` |
| Every position | `public/layouts/repair-rig.layout.json` |
| A build's scene | `src/renderer/game/scenes/BicycleDemoScene.js` |
| Tests | `tests/repair-rigs.test.mjs`, `tests/e2e/repair-rigs.smoke.spec.js` |

## Add a build's demo scene

The content is already in `REPAIR_BUILDS`. For `ebike`:

1. Add `scenes/EbikeDemoScene.js`, a copy of `BicycleDemoScene.js` with
   `super('EbikeDemoScene', 'ebike')` and the same key in
   `registerSceneHmr`.
2. Register the key in these shared files, next to the bicycle's line:
   - `config.js`: the import and a `SCENE_LIST` entry
   - `systems/sceneRegistry.js`: a scene definition, and a spawn in the
     scene the child comes from
   - `ui/zoneLabel.js`: the on-screen name
   - `systems/sceneAmbience.js`: `INDOOR_SCENES`, if it has a roof
   - `systems/backNavigation.js`: where Back goes
3. Add a way in: an interactable that calls
   `this.scene.start('EbikeDemoScene')`, with its positions in that
   scene's layout JSON.
4. `RepairRigScene.leaveScene()` returns to the garage. A build entered
   from its region needs to override it.

No layout or engine change is needed for three rigs of up to 10 steps.

## Change or add a rig

Edit `repairRigs.js`. The order of `steps` is the right order. Each step
has an `action`: `tap`, `drag` (onto the bench) or `hold`. A `failures`
entry gives a special hint when `attempt` is tried before `needs`.
`placeholder` picks the stand-in drawing (`_drawPlaceholder`).
`node --test tests/repair-rigs.test.mjs` checks the shape of every rig.

## Test one rig alone

No quest or save is needed. In the dev server console:

```js
window.__phaserGame.scene.start('BicycleDemoScene', { rigId: 'brakes' });
```

(Stop the running scene first, or use `openScene` in the e2e spec.)
`rigId` opens the station even if it is locked.

## Unlocking

Station 1: the build is owned. Station 2: the build's first quest is done.
Station 3: the region is done. For the bicycle these are: always,
`flat_tire_repair`, and Act 1 complete.

The other builds are locked until the game records them:
`state.ownedBuilds` is written by nothing yet, their first-quest ids are
`null`, and only the `home` region has a completion rule.

## Not done yet

- Art: every rig picture is a shape drawn in code. No image files.
- Progress is not saved; a station starts fresh each time it is opened.
- The procedures have not been checked against a service manual or a
  manufacturer datasheet (the spec asks for this where they are used
  precisely).
