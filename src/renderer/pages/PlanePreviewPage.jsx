import { useEffect, useRef } from 'react';
import Phaser from 'phaser';

import PlaneRunwayScene from '../game/scenes/PlaneRunwayScene.js';

// Preview of the airplane quests on their own, before they are wired into
// the game. Dev builds only, or a build made with VITE_PLANE_PREVIEW=true
// (see App.jsx). It reads and writes the normal game save.
export default function PlanePreviewPage() {
  const holder = useRef(null);

  useEffect(() => {
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: holder.current,
      width: holder.current.clientWidth,
      height: holder.current.clientHeight,
      backgroundColor: '#120c08',
      pixelArt: true,
      roundPixels: true,
      audio: { noAudio: true },
      scale: { mode: Phaser.Scale.RESIZE },
      scene: [PlaneRunwayScene],
    });
    if (import.meta.env.DEV) window.__planeGame = game;
    return () => {
      delete window.__planeGame;
      game.destroy(true);
    };
  }, []);

  return (
    <div
      ref={holder}
      data-testid="plane-preview"
      className="w-full overflow-hidden"
      style={{ height: 'calc(100dvh - 90px)', touchAction: 'none' }}
    />
  );
}
