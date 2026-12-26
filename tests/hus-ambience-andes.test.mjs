// Andean herd ambience layer (card #347): both formats on disk and credited, ambient level
// (-16 LUFS), seamless loop point, nothing that startles, and the altiplano loop left alone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { HUS_ANDES_AMBIENCE } from '../src/renderer/game/audio/husAndesAudio.js';
import { checkAudioCard } from './helpers/audio-card-checks.mjs';

checkAudioCard({ card: 'andes herd layer', list: HUS_ANDES_AMBIENCE, keys: ['hus_andes_herd_ambience'],
  loop: true, lufs: -16, tolerance: 1, peakMax: -1, playedRange: [-34, -26], maxSwing: 6 });

test('the layer is a separate key and file: altiplano_ambience is not replaced', () => {
  assert.notEqual(HUS_ANDES_AMBIENCE[0].key, 'altiplano_ambience');
  assert.ok(!HUS_ANDES_AMBIENCE[0].path.includes('act2-ecology'));
  assert.ok(HUS_ANDES_AMBIENCE[0].volume < 0.22, 'plays under the altiplano loop (0.22)');
});
