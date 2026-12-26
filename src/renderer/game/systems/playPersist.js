/**
 * Persist a play-session state change. Preview games never set playPersist,
 * so trying a bench there cannot touch a child's save.
 */

import { saveGame } from './saveSystem.js';

export function persistPlayState(scene, next) {
  scene.registry.set('gameState', next);
  if (scene.registry.get('playPersist')) saveGame(next);
  return next;
}
