/**
 * Board #260: the Quechua counting match, 1 to 10.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { QUECHUA_NUMBERS, COUNTING_ROUNDS } from '../src/renderer/game/data/andes.js';
import { openStation, applyAction } from '../src/renderer/game/systems/altiplanoFlow.js';
import { countingTarget, countingSigns, isAndesQuestDone } from '../src/renderer/game/systems/andesQuests.js';
import { getRegionRecord } from '../src/renderer/game/systems/regionSystem.js';
import { isAltiplanoComplete } from '../src/renderer/game/systems/altiplanoQuest.js';
import { readyState } from './helpers/andesState.mjs';

test('ten words, one per number, all flagged for native review', () => {
  assert.deepEqual(QUECHUA_NUMBERS.map((n) => n.value), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.equal(new Set(QUECHUA_NUMBERS.map((n) => n.quechua)).size, 10);
  assert.ok(QUECHUA_NUMBERS.every((n) => n.needsNativeReview));
  assert.deepEqual([...COUNTING_ROUNDS].sort((a, b) => a - b), QUECHUA_NUMBERS.map((n) => n.value));
});

test('every tray offers three different signs with the right one among them', () => {
  for (const value of COUNTING_ROUNDS) {
    const signs = countingSigns(value).map((n) => n.value);
    assert.equal(new Set(signs).size, 3, String(value));
    assert.ok(signs.includes(value), String(value));
  }
});

test('the dots match the tray, and only the matching sign moves on', () => {
  const s = readyState();
  assert.equal((openStation(s, 'counting_guide') && applyAction(s, { t: 'andes_count' }).dialog.text.match(/●/g)).length, COUNTING_ROUNDS[0]);
  const wrong = countingSigns(countingTarget(s)).find((n) => n.value !== countingTarget(s));
  assert.equal(applyAction(s, { t: 'andes_number', value: wrong.value }).state, s);
});

test('all ten trays finish the job once; the brine quest never needed it', () => {
  let s = readyState();
  assert.equal(isAltiplanoComplete(s), false);
  for (const value of COUNTING_ROUNDS) s = applyAction(s, { t: 'andes_number', value }).state;
  assert.equal(countingTarget(s), null);
  assert.equal(isAndesQuestDone(JSON.parse(JSON.stringify(s)), 'andes_counting'), true);
  assert.deepEqual(getRegionRecord(s, 'andes').quests.map((q) => q.id), ['andes_counting']);
});
