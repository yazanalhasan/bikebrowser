/**
 * Board #509: the Andes guide roster, lines and story beats are complete.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { ANDES_GUIDES, STORY_BEATS } from '../src/renderer/game/data/andesNpcs.js';
import { getRegion } from '../src/renderer/game/data/regions.js';

const andes = getRegion('andes');

test('a named guide for every guide role, all flagged not real', () => {
  assert.deepEqual(ANDES_GUIDES.map((g) => g.role), andes.guides.map((g) => g.role));
  for (const g of ANDES_GUIDES) {
    assert.ok(g.name && g.why && g.story, g.role);
    assert.equal(g.real, false, g.role);
  }
});

test('a legend figure has a why-note and opened sources, and is told as a story', () => {
  for (const g of ANDES_GUIDES.filter((x) => x.legend)) {
    assert.ok(g.sources.length > 0 && g.sources.every((s) => s.startsWith('https://')));
    assert.match(g.story, /story/i);
  }
});

test('greeting, thanks and help point at region phrases', () => {
  for (const g of ANDES_GUIDES) {
    for (const kind of ['greeting', 'thanks', 'help']) {
      assert.ok(andes.languages.phrases[g.lines[kind]], `${g.role} ${kind}`);
    }
  }
});

test('Zuzu and Jamilla each have a beat for each of the four quests', () => {
  assert.deepEqual(Object.keys(STORY_BEATS), ['andes_altitude', 'andes_counting', 'andes_repair', 'husbandry_andes_llama']);
  for (const beat of Object.values(STORY_BEATS)) assert.ok(beat.zuzu && beat.jamilla);
});
