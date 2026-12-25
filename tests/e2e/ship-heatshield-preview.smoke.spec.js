/** Spaceship quest 4, heat shield (card #602), on the preview page. */
import { test, expect } from '../quietTest.js';
import { playShipBench } from './helpers/shipBench.js';

playShipBench(test, {
  quest: 'heatShield',
  sceneKey: 'ShipHeatShieldScene',
  guess: 'lighter',
  settings: [0, 10, 6],
  wrongName: 'thicker_better',
  name: 'wears_away',
  check: (state, value) => {
    expect(state.reading.thickness).toBe(value);
    if (value === 0) expect(state.message).not.toContain('More stuff weighs more');
    if (value === 10) expect(state.message).toContain('More stuff weighs more');
  },
});
