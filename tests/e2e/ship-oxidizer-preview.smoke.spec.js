/** Spaceship quest 2, oxidizer (card #600), on the preview page. */
import { test, expect } from '../quietTest.js';
import { playShipBench } from './helpers/shipBench.js';

playShipBench(test, {
  quest: 'oxidizer',
  sceneKey: 'ShipOxidizerScene',
  guess: 'nothing_burns',
  settings: [0, 10, 6],
  wrongName: 'more_is_better',
  name: 'own_supply',
  check: (state, value) => {
    expect(state.reading.thrust > 0).toBe(value > 0);
    // "I put oxidizer in the tank, and it burns" waits until it does burn.
    if (value === 0) expect(state.message).not.toContain('it burns');
    if (value === 10) expect(state.message).toContain('it burns');
  },
});
