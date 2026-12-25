import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Phaser from 'phaser';

import PlaneRunwayScene from '../game/scenes/PlaneRunwayScene.js';
import PlaneStallScene from '../game/scenes/PlaneStallScene.js';
import PlaneBalanceScene from '../game/scenes/PlaneBalanceScene.js';
import PlaneDragScene from '../game/scenes/PlaneDragScene.js';
import PlaneEngineScene from '../game/scenes/PlaneEngineScene.js';
import PlaneControlsScene from '../game/scenes/PlaneControlsScene.js';
import { PLANE_EXIT_KEY, PLANE_STORE_KEY, PREVIEW_STORE } from '../game/systems/planeStore.js';

// Preview of the airplane quests on their own, before they are wired into
// the game. Dev builds only, or a build made with VITE_PLANE_PREVIEW=true
// (see App.jsx). It keeps its own preview save and never touches the player's.
// ?quest=<id> picks the quest to start on; the runway is the default.
const QUESTS = { runway: PlaneRunwayScene, stall: PlaneStallScene, balance: PlaneBalanceScene, drag: PlaneDragScene, engine: PlaneEngineScene, controls: PlaneControlsScene };

export default function PlanePreviewPage() {
  const holder = useRef(null);
  // The website bar is hidden here, so the game's X button is the way home.
  const navigate = useNavigate();
  const goHome = useRef(navigate);
  goHome.current = navigate;

  useEffect(() => {
    const asked = QUESTS[new URLSearchParams(window.location.search).get('quest')] || PlaneRunwayScene;
    // Phaser starts the first scene in the list and only registers the rest.
    const scenes = [asked, ...Object.values(QUESTS).filter((s) => s !== asked)];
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
      scene: scenes,
      callbacks: {
        preBoot: (g) => {
          g.registry.set(PLANE_STORE_KEY, PREVIEW_STORE);
          g.registry.set(PLANE_EXIT_KEY, () => goHome.current('/'));
        },
      },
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
      style={{ height: '100dvh', touchAction: 'none' }}
    />
  );
}
