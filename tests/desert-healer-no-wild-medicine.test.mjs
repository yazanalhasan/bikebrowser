// Card #418: Desert Healer must not put a wild plant on a person. The child
// is told to wash a scrape and tell a grown-up; the craft goes on the bike.
import { test } from 'node:test';
import assert from 'node:assert/strict';

import QUESTS from '../src/renderer/game/data/quests.js';
import ITEMS from '../src/renderer/game/data/items.js';
import { FORAGE_PLANTS } from '../src/renderer/game/data/foragePlants.js';
import { RECIPES } from '../src/renderer/game/systems/craftingSystem.js';

const quest = QUESTS.desert_healer;
const step = (id) => quest.steps.find((s) => s.id === id);
const text = [quest.description, ...quest.steps.flatMap((s) => [s.text, s.hint])].join('\n');
const MEDICAL = /salve|heals?\b|healing|anti-inflammatory|for cuts|fights? (swelling|germs)/i;

test('the scrape gets soap, water and a grown-up, never a plant', () => {
  assert.match(step('talk_healer').text, /soap and clean water, and you tell a grown-up/);
  assert.match(step('learn_creosote').text, /not medicine for us\. Never put one on a cut/);
  assert.match(step('complete_healer').text, /never use a wild plant as medicine/);
  assert.doesNotMatch(step('complete_healer').text, /feels much better/);
  assert.match(step('quiz_healer').choices.find((c) => c.correct).label, /grown-up/);
});

test('what the child makes is used on the bike, not on a person', () => {
  assert.match(step('use_salve').text, /spoke end on Mrs\. Ramirez's bike/);
  assert.doesNotMatch(step('use_salve').text, /arm|scrape\b(?!.*anyone)/i);
  assert.doesNotMatch(text, MEDICAL);
});

test('neither the pack, the recipe nor the plants call it medicine for skin', () => {
  for (const s of [ITEMS.healing_salve, RECIPES.healing_salve]) {
    assert.equal(s.name, 'Resin Wax');
    assert.doesNotMatch(s.description, MEDICAL);
  }
  for (const id of ['creosote_leaves', 'agave_fiber']) {
    assert.doesNotMatch(ITEMS[id].description, MEDICAL, id);
  }
  for (const id of ['creosote', 'agave']) {
    assert.doesNotMatch(FORAGE_PLANTS[id].desc, MEDICAL, id);
  }
});

test('saved games keep the same step ids', () => {
  assert.deepEqual(quest.steps.map((s) => s.id), [
    'talk_healer', 'find_creosote', 'learn_creosote', 'find_agave',
    'craft_salve', 'use_salve', 'quiz_healer', 'complete_healer',
  ]);
});
