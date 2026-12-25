/**
 * Dev-server preview of the motorcycle benches: /moto-preview.html shows the
 * steering bench, ?bench=<system> one of the others.
 *
 * Its own Phaser game with only this scene. Nothing in the game imports it,
 * the production build does not include it, and it never reads or writes a
 * save.
 */
import Phaser from 'phaser';
import MotoSteeringScene from '../scenes/MotoSteeringScene.js';
import MotoClutchScene from '../scenes/MotoClutchScene.js';
import MotoBalancerScene from '../scenes/MotoBalancerScene.js';
import MotoChainScene from '../scenes/MotoChainScene.js';
import MotoCountersteerScene from '../scenes/MotoCountersteerScene.js';

const BENCHES = {
  steering: MotoSteeringScene,
  clutch: MotoClutchScene,
  balancer: MotoBalancerScene,
  swingarm: MotoChainScene,
  countersteer: MotoCountersteerScene,
};
const asked = new URLSearchParams(window.location.search).get('bench');
const Bench = Object.hasOwn(BENCHES, asked) ? BENCHES[asked] : MotoSteeringScene;

window.__motoPreview = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'moto-preview',
  backgroundColor: '#1d140e',
  pixelArt: true,
  roundPixels: true,
  audio: { noAudio: true },
  scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [Bench],
});
