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

const STORY = [
  ['steering', 'MotoSteeringScene'],
  ['clutch', 'MotoClutchScene'],
  ['balancer', 'MotoBalancerScene'],
  ['swingarm', 'MotoChainScene'],
  ['countersteer', 'MotoCountersteerScene'],
];

for (const view of VIEWS) {
  test.describe(`${view.name} story`, () => {
    test.use({ viewport: view.viewport, hasTouch: view.hasTouch });

    for (const [bench, scene] of STORY) {
      test(`${bench}: the story comes first, one line at a time`, async ({ page }) => {
        const b = await openBench(page, bench, scene, view);
        const choices = async () => (await b.read('debugControls')).filter((c) => c.id.startsWith('guess_'));
        const lines = [];
        for (let i = 0; i < 8; i += 1) {
          const state = await b.read('debugState');
          lines.push(state.line);
          await b.shot(`story-${i + 1}`);
          if (!state.unread) break;
          expect(await choices()).toEqual([]);
          await b.press('next');
        }
        expect(lines).toEqual((await b.read('debugState')).message.split('\n'));
        expect(lines.length).toBeGreaterThan(1);
        const shown = await choices();
        expect(shown.length).toBeGreaterThan(1);
        // The story sits above the choices on the screen.
        const story = await b.read('debugStoryTop');
        for (const c of shown) expect(c.y).toBeGreaterThan(story);
        expect(b.problems).toEqual([]);
      });
    }
  });
}

for (const view of VIEWS) {
  test.describe(`${view.name} clutch drawing`, () => {
    test.use({ viewport: view.viewport, hasTouch: view.hasTouch });

    test('the parts are named, and a stopped engine says so', async ({ page }) => {
      const b = await openBench(page, 'clutch', 'MotoClutchScene', view);
      const words = () => b.read('debugWords');
      expect(await words()).toEqual(expect.arrayContaining(['Engine', 'Plates', 'Spring', 'Wheel', 'Lever']));
      await b.story();
      await b.press('guess_let_go_fast');
      await b.story();
      await b.press('track_end');
      await b.press('test');
      expect(await words()).toContain('Engine stopped');
      await b.shot('labels-stalled');
      await b.press('track_start');
      await b.shot('labels-pulled-in');
      expect(await words()).not.toContain('Engine stopped');
    });
  });
}
