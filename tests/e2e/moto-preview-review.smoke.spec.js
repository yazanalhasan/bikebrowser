/** Findings from the 2026-12-25 preview review, played on /moto-preview.html. */
import { test, expect } from '../quietTest.js';
import { VIEWS, openBench } from './helpers/motoBench.js';

const BENCHES = [
  ['steering', 'MotoSteeringScene'],
  ['clutch', 'MotoClutchScene'],
  ['balancer', 'MotoBalancerScene'],
  ['swingarm', 'MotoChainScene'],
  ['countersteer', 'MotoCountersteerScene'],
];

for (const view of VIEWS) {
  test.describe(view.name, () => {
    test.use({ viewport: view.viewport, hasTouch: view.hasTouch });

    for (const [bench, scene] of BENCHES) {
      test(`${bench}: no answer looks pre-selected`, async ({ page }) => {
        const b = await openBench(page, bench, scene, view);
        expect((await b.read('debugState')).ring).toBeNull();
        // A key shows the ring and does not answer.
        await b.key('Enter');
        const state = await b.read('debugState');
        expect(state.ring).toBeTruthy();
        expect(state.step).toBe('predict');
        // A mouse or finger takes the ring away again.
        await b.press('close');
      });
    }
  });
}
