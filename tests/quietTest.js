// The Playwright `test` every e2e spec uses: the same as Playwright's own,
// except that the game is not allowed to make a sound on the machine the
// suite runs on.
//
// Owner report, 2026-11-28/29: "Welcome to my garage! I'm Zuzu..." and the
// labs' greetings kept repeating out of the i9's speakers. It was this
// suite. The game speaks its dialogue with the browser's speech engine,
// headless Chromium on Windows hands that to SAPI, and SAPI plays through
// the default audio device - `--mute-audio` does not touch it. Every test
// starts a new game in the garage, so 650 tests said the welcome 650
// times, at night, on the owner's desk.
//
// Every utterance is spoken at volume 0. It is still really spoken:
// `speechSynthesis.speaking`, the start/end events and the queue behave as
// they do for a child, and a spec that counts or reads utterances sees
// exactly what it saw before. Only the loudspeaker is left out.
//
// tests/e2e-specs-are-silent.test.mjs fails if a spec imports `test` from
// Playwright directly instead of from here.
import { test as base, expect } from 'playwright/test';

export const SILENCE_SPEECH = () => {
  const synth = window.speechSynthesis;
  if (!synth || synth.__quiet) return;
  const speak = synth.speak.bind(synth);
  synth.speak = (utterance) => {
    try { utterance.volume = 0; } catch { /* not an utterance */ }
    return speak(utterance);
  };
  synth.__quiet = true;
};

export const test = base.extend({
  context: async ({ context }, use) => {
    await context.addInitScript(SILENCE_SPEECH);
    await use(context);
  },
});

export { expect };
