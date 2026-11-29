/**
 * What an editor-built training level needs to run inside the game.
 *
 * The six `Training*.scene` files in this folder are Phaser Editor v5
 * scenes (overnight plan step 6, 2026-11-29). The editor compiles each
 * to the `Training*.js` beside it; those files are generated, so the
 * only hand-written lines in them are between the USER markers, and
 * they call the two functions here.
 *
 * Dev only. `attachTrainingLevels` in ../../config.js is the one way in,
 * and it is behind `import.meta.env.DEV`, so none of this is in a build.
 */
import { preloadGameAssets } from '../../../../game/assets/preloadGameAssets.js';

/**
 * Load the art. The same loader the real scenes use, so a training level
 * places the texture the game already has under that key (the editor's
 * asset pack is generated from the same manifest:
 * scripts/generate-editor-asset-pack.mjs).
 *
 * @param {Phaser.Scene} scene
 */
export function preloadTrainingLevel(scene) {
  preloadGameAssets(scene);
}

/**
 * Show the whole level, at a whole-number zoom, centred.
 *
 * @param {Phaser.Scene} scene
 * @param {number} width  the level's width (the editor's border)
 * @param {number} height
 */
export function frameTrainingLevel(scene, width, height) {
  const cam = scene.cameras.main;
  const fit = () => {
    const zoom = Math.max(1, Math.floor(Math.min(cam.width / width, cam.height / height)));
    cam.setZoom(zoom);
    cam.centerOn(width / 2, height / 2);
  };
  fit();
  scene.scale.on('resize', fit);
  scene.events.once('shutdown', () => scene.scale.off('resize', fit));
}
