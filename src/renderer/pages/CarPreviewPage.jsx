import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Phaser from 'phaser';
import CarQuestScene from '../game/scenes/CarQuestScene.js';
import { CAR_SCENES } from '../game/systems/carQuests/index.js';

/** The preview's own save. The player's save is never read or written here. */
export const CAR_PREVIEW_SAVE_KEY = 'bikebrowser_car_preview_save';

function loadPreview() {
  try {
    return JSON.parse(localStorage.getItem(CAR_PREVIEW_SAVE_KEY)) || {};
  } catch {
    return {};
  }
}

/**
 * Preview of the car build (board #474), dev builds only. It runs the car
 * scenes by themselves: nothing in the game links here. `?quest=<id>` starts
 * at that scene.
 */
export default function CarPreviewPage() {
  const parentRef = useRef(null);
  const navigate = useNavigate();
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;

  useEffect(() => {
    const el = parentRef.current;
    const wanted = new URLSearchParams(window.location.search).get('quest');
    const first = CAR_SCENES.find((d) => d.id === wanted) || CAR_SCENES[0];
    // Phaser starts the first scene in the list
    const order = [first, ...CAR_SCENES.filter((d) => d !== first)];
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: el,
      width: el.clientWidth,
      height: el.clientHeight,
      pixelArt: true,
      audio: { noAudio: true },
      scale: { mode: Phaser.Scale.RESIZE },
      scene: order.map((d) => new CarQuestScene(d.id)),
      callbacks: {
        preBoot: (g) => {
          g.registry.set('gameState', loadPreview());
          g.registry.set('closeCar', () => navigateRef.current('/'));
          g.registry.set('persistCar', (state) => localStorage.setItem(CAR_PREVIEW_SAVE_KEY, JSON.stringify(state)));
        },
      },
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
