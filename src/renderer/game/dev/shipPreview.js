/**
 * Dev-server preview of the spaceship benches:
 *   /ship-preview.html                  fuel (quest 1)
 *   /ship-preview.html?quest=oxidizer   and so on
 *
 * Its own Phaser game with only the one scene. Nothing in the game imports it,
 * the production build does not include it, and it never reads or writes a
 * save.
 */
import Phaser from 'phaser';
import ShipPropellantScene from '../scenes/ShipPropellantScene.js';
import ShipOxidizerScene from '../scenes/ShipOxidizerScene.js';
import ShipStagingScene from '../scenes/ShipStagingScene.js';
import ShipHeatShieldScene from '../scenes/ShipHeatShieldScene.js';
import ShipLaunchWindowScene from '../scenes/ShipLaunchWindowScene.js';

const BENCHES = {
  propellant: ShipPropellantScene,
  oxidizer: ShipOxidizerScene,
  staging: ShipStagingScene,
  heatShield: ShipHeatShieldScene,
  launchWindow: ShipLaunchWindowScene,
};
const quest = new URLSearchParams(window.location.search).get('quest');

window.__shipPreview = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'ship-preview',
  backgroundColor: '#1d140e',
  pixelArt: true,
  roundPixels: true,
  audio: { noAudio: true },
  scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [BENCHES[quest] || ShipPropellantScene],
});
