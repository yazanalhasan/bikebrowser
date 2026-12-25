import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import CarCoolingScene from '../game/scenes/CarCoolingScene.js';
import { loadGame } from '../game/systems/saveSystem.js';

/**
 * Preview of car Quest 1 (board #474), dev builds only. It runs the scene by
 * itself: nothing in the game links here. It reads and writes the normal save,
 * in the car fields only.
 */
export default function CarCoolingPreviewPage() {
  const parentRef = useRef(null);

  useEffect(() => {
    const el = parentRef.current;
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: el,
      width: el.clientWidth,
      height: el.clientHeight,
      pixelArt: true,
      audio: { noAudio: true },
      scale: { mode: Phaser.Scale.RESIZE },
      scene: [CarCoolingScene],
      callbacks: { preBoot: (g) => g.registry.set('gameState', loadGame()) },
    });
    window.__carPreview = game;
    return () => {
      delete window.__carPreview;
      // destroy() waits for the next frame; take the canvas out now, or a remount
      // (React strict mode) measures its own canvas as below this one and taps miss
      game.canvas?.remove();
      game.destroy(true);
    };
  }, []);

  return <div ref={parentRef} className="fixed inset-0 z-50 bg-black" />;
}
