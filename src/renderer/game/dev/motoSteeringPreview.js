/**
 * Dev-server preview of the steering bench: /moto-preview.html
 *
 * Its own Phaser game with only this scene. Nothing in the game imports it,
 * the production build does not include it, and it never reads or writes a
 * save.
 */
import Phaser from 'phaser';
import MotoSteeringScene from '../scenes/MotoSteeringScene.js';

window.__motoPreview = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'moto-preview',
  backgroundColor: '#1d140e',
  pixelArt: true,
  roundPixels: true,
  audio: { noAudio: true },
  scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [MotoSteeringScene],
});
