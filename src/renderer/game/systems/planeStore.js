/**
 * Where the airplane scenes read and write their progress.
 *
 * Inside the game that is the player's save. The preview route puts its own
 * store in the registry, so trying a quest there never touches that save.
 *
 * No Phaser, no screen text.
 */

import { loadGame, saveGame } from './saveSystem.js';

export const PLANE_STORE_KEY = 'planeStore';
// The preview route also puts its way home here: it has no scene to close to.
export const PLANE_EXIT_KEY = 'planeExit';
export const PREVIEW_SAVE_KEY = 'bikebrowser_plane_preview';

const GAME_STORE = Object.freeze({ load: loadGame, save: saveGame });

export const PREVIEW_STORE = Object.freeze({
  load() {
    try {
      const data = JSON.parse(localStorage.getItem(PREVIEW_SAVE_KEY));
      return data && typeof data === 'object' ? data : {};
    } catch {
      return {};
    }
  },
  save(state) {
    try { localStorage.setItem(PREVIEW_SAVE_KEY, JSON.stringify(state)); } catch { /* private window */ }
  },
});

export const planeStore = (registry) => registry.get(PLANE_STORE_KEY) || GAME_STORE;
