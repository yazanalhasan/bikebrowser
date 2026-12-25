import { useEffect, useRef } from 'react';
import Phaser from 'phaser';

import PlaneRunwayScene from '../game/scenes/PlaneRunwayScene.js';
import { PLANE_STORE_KEY, PREVIEW_STORE } from '../game/systems/planeStore.js';

// Preview of the airplane quests on their own, before they are wired into
// the game. Dev builds only, or a build made with VITE_PLANE_PREVIEW=true
// (see App.jsx). It keeps its own preview save and never touches the player's.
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
      callbacks: { preBoot: (g) => g.registry.set(PLANE_STORE_KEY, PREVIEW_STORE) },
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
