/**
 * Zuzu's garage welcome is said once (owner playtest, 2026-11-28).
 *
 * The rule lives in systems/garageWelcome.js; the garage must use it and
 * must not go back to writing the flag from inside its 600 ms timer.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  claimGarageWelcome,
  resetGarageWelcomeForTests,
} from '../src/renderer/game/systems/garageWelcome.js';

const fresh = (saveId = 'save-a') => ({ saveId, hasSeenOnboarding: false, inventory: [] });

test('a new save is welcomed, and the flag is set by the claim itself', () => {
  resetGarageWelcomeForTests();
  const claimed = claimGarageWelcome(fresh());
  assert.equal(claimed.hasSeenOnboarding, true);
  assert.deepEqual(claimed.inventory, []);
});

test('a save that has been welcomed is not welcomed again', () => {
  resetGarageWelcomeForTests();
  assert.equal(claimGarageWelcome({ saveId: 'save-a', hasSeenOnboarding: true }), null);
});

test('a save that LOSES the flag is still not welcomed twice in one sitting', () => {
  resetGarageWelcomeForTests();
  assert.ok(claimGarageWelcome(fresh()));
  // Something wrote an older copy of the save back: the flag is false again.
  assert.equal(claimGarageWelcome(fresh()), null);
  assert.equal(claimGarageWelcome(fresh()), null);
});

test('a new adventure on the same page is welcomed', () => {
  resetGarageWelcomeForTests();
  assert.ok(claimGarageWelcome(fresh('save-a')));
  assert.ok(claimGarageWelcome(fresh('save-b')));
});

test('no state, no welcome', () => {
  resetGarageWelcomeForTests();
  assert.equal(claimGarageWelcome(null), null);
  assert.equal(claimGarageWelcome(undefined), null);
});

test('the garage claims the welcome before its timer, not inside it', () => {
  const source = readFileSync(
    new URL('../src/renderer/game/scenes/ZuzuGarageScene.js', import.meta.url), 'utf8',
  ).replace(/\r/g, '');
  const start = source.indexOf('// === ONBOARDING ===');
  assert.notEqual(start, -1, 'the onboarding block is still marked');
  const block = source.slice(start, source.indexOf('\n  }\n}', start));
  const claim = block.indexOf('claimGarageWelcome(');
  const timer = block.indexOf('delayedCall(');
  assert.ok(claim !== -1, 'the garage asks claimGarageWelcome');
  assert.ok(timer !== -1 && claim < timer, 'the claim comes before the timer');
  const save = block.indexOf('saveGame(');
  assert.ok(save !== -1 && save < timer, 'the flag is saved before the timer');
  assert.ok(!/hasSeenOnboarding:\s*true/.test(block), 'the scene does not set the flag by hand');
});
