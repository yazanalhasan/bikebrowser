/** Spaceship quest 3, staging (card #601), on the preview page. */
import { test, expect } from '../quietTest.js';
import { playShipBench } from './helpers/shipBench.js';

playShipBench(test, {
  quest: 'staging',
  sceneKey: 'ShipStagingScene',
  guess: 'heavier',
  settings: [1, 2, 3],
  wrongName: 'always_more',
  name: 'drop_empty',
  check: (state, value) => {
    expect(state.reading.stages).toBe(value);
    // The answer to the guess waits for the first launch that drops a tank.
    if (value === 1) expect(state.message).not.toContain('Other way');
    if (value === 2) expect(state.message).toContain('Other way');
  },
});
