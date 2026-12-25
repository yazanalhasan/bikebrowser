/**
 * Dev-server preview of the spaceship fuel bench: /ship-preview.html
 *
 * Its own Phaser game with only this scene. Nothing in the game imports it,
 * the production build does not include it, and it never reads or writes a
 * save.
 */
import Phaser from 'phaser';
import ShipPropellantScene from '../scenes/ShipPropellantScene.js';

window.__shipPreview = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'ship-preview',
  backgroundColor: '#1d140e',
  pixelArt: true,
  roundPixels: true,
  audio: { noAudio: true },
  scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [ShipPropellantScene],
});
