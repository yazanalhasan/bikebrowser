/**
 * Card #530: each named speaker gets its profile voice; Zuzu keeps the
 * system default. The service is run against a stand-in speechSynthesis,
 * so these check the utterance it actually builds.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

// The female voice is listed first: it is what a careless male pick lands on.
let voices = [
  { name: 'Google UK English Female', lang: 'en-GB' },
  { name: 'Google UK English Male', lang: 'en-GB' },
];
const spoken = [];
globalThis.window = {
  speechSynthesis: {
    speaking: false,
    pending: false,
    getVoices: () => voices,
    addEventListener(_type, listener) { this.refill = listener; },
    speak: (utterance) => spoken.push(utterance),
    cancel() {},
  },
};
globalThis.SpeechSynthesisUtterance = class {
  constructor(text) { this.text = text; }
};

const { speakAsNpc, resolveSpeakerToNpcId } = await import(
  '../src/renderer/game/services/npcSpeech.js'
);

function say(speaker) {
  speakAsNpc('Hello there.', undefined, { npcId: resolveSpeakerToNpcId(speaker), force: true });
  const { voice, rate, pitch } = spoken.at(-1);
  return { voice: voice?.name ?? null, rate, pitch };
}

const FEMALE = 'Google UK English Female';
const MALE = 'Google UK English Male';

test('every named speaker gets its profile voice, rate and pitch', () => {
  const wanted = {
    'Mrs. Ramirez': [FEMALE, 0.9, 1.1],
    'Mr. Chen': [MALE, 0.85, 0.95],
    'Old Miner Pete': [MALE, 0.85, 0.9],
    'Ranger Nita': [FEMALE, 0.9, 1.0],
    'Dr. Maya': [FEMALE, 0.95, 1.05],
    Mariam: [FEMALE, 0.9, 1.05],
    Jamilla: [FEMALE, 1.0, 1.2],
  };
  for (const [speaker, [voice, rate, pitch]] of Object.entries(wanted)) {
    assert.deepEqual(say(speaker), { voice, rate, pitch }, speaker);
  }
});

test('Zuzu and unnamed speakers keep the system default voice', () => {
  for (const speaker of ['Zuzu', 'Zuzu (thinking)', 'Lab', 'Lab Notes']) {
    assert.deepEqual(say(speaker), { voice: null, rate: 0.9, pitch: 1.0 }, speaker);
  }
});

test('a female voice is never the fallback for a male speaker', () => {
  voices = [{ name: 'Google UK English Female', lang: 'en-GB' }];
  window.speechSynthesis.refill();
  assert.equal(say('Mr. Chen').voice, null);
});
