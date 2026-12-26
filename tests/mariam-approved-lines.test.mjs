// Mariam's approved Act 1 identity and lines, and the approved
// neighbourhood-Spanish street words (owner approvals of 2026-11-29,
// 10:27 and 10:31 AM MST). The wording below is copied from the two
// approved briefs; a change to any of it needs a new approval, so these
// tests compare whole strings.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  LANGUAGE_CARDS, MARIAM_LINES, MARIAM_STREET_WORDS, STREET_SPANISH,
  advanceMariamRound, getMentorLine, getStreetWordLine, nextMariamTurn,
  practiceLanguageTerm,
} from '../src/renderer/game/systems/languageLayer.js';
import { COMPANIONS, pickCompanionLine } from '../src/renderer/game/data/companions.js';
import NPC_PROFILES from '../src/renderer/game/data/npcProfiles.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (p) => readFileSync(join(root, p), 'utf8');

const APPROVED_WORD_LINES = {
  ar_hello: ['مرحبا', 'Marhaba', 'Marhaba means hello. I grew up on this street. My family still says it at the door, so I do too.'],
  ar_water: ['ماء', "Maa'", "Maa' means water. Here in the Sonoran, and in the dry land my family talks about, this is the word you learn first."],
  ar_fix: ['إصلاح', 'Islaah', 'Islaah means to fix something so it works again. A bike, a gate, a loose chain — same idea.'],
};

const APPROVED_ENGLISH = {
  identity: "I was born here. My family's stories come from the Levant, on the eastern Mediterranean. Two dry lands, a lot of the same problems: heat, shade, and enough water to keep going.",
  world_map: "When your bike is ready for a bigger map, I can help you find that place. For now, this street is home — and you've already started the language they use there.",
  plant_parallel: 'This desert saves water in its leaves. My grandmother talks about olive trees and a sour red spice called sumac the same way. Different plants, same idea.',
};

const APPROVED_SPANISH = [
  ['Hola', 'OH-lah', 'hello'],
  ['Gracias', 'GRAH-syahs', 'thank you'],
  ['Por favor', 'por fah-VOR', 'please'],
  ['Agua', 'AH-gwah', 'water'],
  ['Sombra', 'SOHM-brah', 'shade'],
  ['Bici', 'BEE-see', 'bike'],
  ['Adiós', 'ah-DYOHS', 'goodbye'],
];

/** Talk to Mariam n times; return what she did each time. */
function talk(n, start = {}) {
  let state = start;
  const turns = [];
  for (let i = 0; i < n; i += 1) {
    const turn = nextMariamTurn(state);
    if (turn.kind === 'card') state = practiceLanguageTerm(state, turn.id).state;
    if (!turn.teaching) state = advanceMariamRound(state);
    turns.push(turn);
  }
  return { state, turns };
}

test('her three word lines are the approved wording: script, transliteration, meaning together', () => {
  assert.deepEqual(LANGUAGE_CARDS.map((c) => c.id), Object.keys(APPROVED_WORD_LINES));
  for (const [id, [script, said, caption]] of Object.entries(APPROVED_WORD_LINES)) {
    const line = getMentorLine(id);
    assert.equal(line.script, script);
    assert.equal(line.transliteration, said);
    assert.equal(line.caption, caption);
  }
});

test('her three English lines are the approved wording', () => {
  assert.deepEqual(MARIAM_LINES.map((l) => l.id), Object.keys(APPROVED_ENGLISH));
  for (const line of MARIAM_LINES) assert.equal(line.text, APPROVED_ENGLISH[line.id]);
});

test('she teaches hello, water, repair in that order before she says anything else', () => {
  const { turns, state } = talk(3);
  assert.deepEqual(turns.map((t) => [t.kind, t.id, t.teaching]), [
    ['card', 'ar_hello', true], ['card', 'ar_water', true], ['card', 'ar_fix', true],
  ]);
  assert.equal(state.mentorTalk, undefined, 'teaching does not use up her later lines');
  // A child who has learnt only two words is still taught the third next.
  assert.deepEqual(nextMariamTurn({ languagePractice: { ar_hello: { practiced: 4 }, ar_water: { practiced: 1 } } }),
    { kind: 'card', id: 'ar_fix', teaching: true });
});

test('after the three words: identity, the bigger map, the plant parallel, then street words and refreshers', () => {
  const { turns } = talk(3 + 8 + 2);
  assert.deepEqual(turns.slice(3).map((t) => `${t.kind}:${t.id}`), [
    'line:identity', 'line:world_map', 'line:plant_parallel',
    'street:es_hola', 'card:ar_hello', 'street:es_sombra', 'card:ar_water', 'card:ar_fix',
    'line:identity', 'line:world_map',
  ]);
});

test('the street words are the approved seven, each with its pronunciation and meaning', () => {
  assert.deepEqual(STREET_SPANISH.map((w) => [w.word, w.pronunciation, w.meaning]), APPROVED_SPANISH);
  for (const w of STREET_SPANISH) {
    const line = getStreetWordLine(w.id);
    assert.equal(line.word, w.word);
    assert.equal(line.pronunciation, w.pronunciation);
    assert.equal(line.caption, `${w.word} means ${w.meaning}. It is a word people use on this street.`);
  }
});

test('Mariam offers one or two street words, and they are not a second deck', () => {
  assert.ok(MARIAM_STREET_WORDS.length >= 1 && MARIAM_STREET_WORDS.length <= 2);
  const { turns, state } = talk(3 + 16);
  const street = new Set(turns.filter((t) => t.kind === 'street').map((t) => t.id));
  assert.deepEqual([...street].sort(), [...MARIAM_STREET_WORDS].sort());
  // Nothing Spanish is recorded as practised, and the deck is still three Arabic cards.
  assert.deepEqual(Object.keys(state.languagePractice).sort(), ['ar_fix', 'ar_hello', 'ar_water']);
  assert.equal(LANGUAGE_CARDS.length, 3);
  assert.equal(LANGUAGE_CARDS.some((c) => c.languageSlot !== 'ar'), false);
  // She never calls Spanish her own or her family's language.
  for (const id of MARIAM_STREET_WORDS) {
    assert.doesNotMatch(getStreetWordLine(id).caption, /my family|my grandmother|at home|we say/i);
  }
});

test('Jamilla still greets in English and never says a Spanish word', () => {
  const spanish = new RegExp(`\\b(${APPROVED_SPANISH.map(([w]) => w).join('|')})\\b|[¡¿]`, 'i');
  assert.doesNotMatch(JSON.stringify(COMPANIONS.jamilla.lines), spanish);
  assert.equal(pickCompanionLine(COMPANIONS.jamilla, {}).id, 'jamilla_greet');
  // Even after Mariam has said every line she has, Jamilla only has Arabic to repeat.
  const { state } = talk(3 + 16);
  for (let i = 0; i < 8; i += 1) {
    const line = pickCompanionLine(COMPANIONS.jamilla, { ...state, languagePractice: { ...state.languagePractice, ar_fix: { practiced: 1 + i } } });
    assert.doesNotMatch(line.text, spanish);
  }
  assert.deepEqual(NPC_PROFILES.jamilla.languages, ['english', 'arabic_msa']);
});

test('no other character is given Spanish, a heritage, or a new mentor', () => {
  // The street words live in one file. No scene, quest, profile or
  // companion line spells one out.
  const words = /\b(Hola|Gracias|Por favor|Sombra|Bici|Adiós|Adios)\b/;
  const files = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(js|jsx|json)$/.test(name)) files.push(p);
    }
  };
  walk(join(root, 'src/renderer/game'));
  walk(join(root, 'public/layouts'));
  const hits = files
    .filter((f) => !/(systems\/languageLayer|data\/altiplano)\.js$/.test(f.replace(/\\/g, '/')))
    .filter((f) => words.test(readFileSync(f, 'utf8')))
    .map((f) => f.slice(root.length));
  assert.deepEqual(hits, []);

  for (const [id, profile] of Object.entries(NPC_PROFILES)) {
    assert.doesNotMatch(JSON.stringify(profile), /spanish|hispanic|latino|latina/i, `${id} is not given Spanish or a heritage`);
  }
  assert.match(NPC_PROFILES.mariam.role, /born and raised here in a mixed Levantine family/);
  assert.deepEqual(NPC_PROFILES.mariam.languages, ['english', 'arabic_msa']);
});

test('the scene authors no line of its own, and Mariam starts no quest and opens no travel', () => {
  const scene = read('src/renderer/game/scenes/StreetBlockScene.js');
  const body = scene.slice(scene.indexOf('  _handleMariamInteract() {'), scene.indexOf('  // ── NPC Interaction'));
  assert.match(body, /nextMariamTurn\(state\)/);
  assert.doesNotMatch(body, /[؀-ۿ]/, 'no Arabic written in the scene');
  assert.doesNotMatch(body, /Hola|Sombra|Levant|sumac/, 'no approved line retyped in the scene');
  assert.doesNotMatch(body, /startQuest|advanceQuest|transitionTo|scene\.start|inventory/);
  assert.match(body, /choices: null/);
});

test('nothing here is Act 2: her lines and the street words add no region, map or scene', () => {
  const layer = read('src/renderer/game/systems/languageLayer.js');
  assert.doesNotMatch(layer, /^import .*scenes\//m);
  assert.doesNotMatch(layer, /regionId|worldMap|unlockRegion/);
});
