// Zagros region audio (card #478): both formats on disk and credited, levels as built, seamless
// loops, soft one-shots, no key clash, and a provenance record that matches every shipped file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

import {
  ACT2_PERSIAN_AUDIO, ACT2_PERSIAN_SFX, ACT2_PERSIAN_STINGERS, ACT2_PERSIAN_RIDE, ACT2_PERSIAN_AMBIENCE,
} from '../src/renderer/game/audio/act2PersianAudio.js';
import { checkAudioCard } from './helpers/region-audio-checks.mjs';

checkAudioCard({ card: 'persian effects', list: ACT2_PERSIAN_SFX,
  keys: ['zagros_car_start', 'zagros_car_cooling', 'zagros_fit_cooling_system', 'zagros_fit_sand_tires',
    'zagros_fit_water_tank', 'zagros_fit_roof_rack', 'zagros_guide_greet', 'zagros_guide_hint',
    'zagros_word_pick', 'zagros_word_match', 'zagros_word_try_again', 'zagros_word_round_complete'],
  loop: false, lufs: -20, tolerance: 1, peakMax: -1, playedRange: [-30, -22], maxSeconds: 3.6 });
checkAudioCard({ card: 'persian stinger', list: ACT2_PERSIAN_STINGERS, keys: ['zagros_region_complete'],
  loop: false, lufs: -16, tolerance: 1, peakMax: -1, playedRange: [-26, -18], maxSeconds: 3 });
checkAudioCard({ card: 'persian ride loop', list: ACT2_PERSIAN_RIDE, keys: ['zagros_car_ride'],
  loop: true, lufs: -20, tolerance: 1, peakMax: -1, playedRange: [-32, -26], loopSeconds: 8 });
checkAudioCard({ card: 'persian ambience', list: ACT2_PERSIAN_AMBIENCE, keys: ['zagros_workshop_channel'],
  loop: true, lufs: -16, tolerance: 1, peakMax: -1, playedRange: [-31, -26], maxSwing: 6 });

test('persian provenance: tool, model and licence recorded for exactly the shipped files', () => {
  const url = (p) => new URL(`../${p}`, import.meta.url);
  const { files } = JSON.parse(readFileSync(url('scripts/audio/act2_persian_provenance.json'), 'utf8'));
  const listed = ACT2_PERSIAN_AUDIO.flatMap((a) => a.formats.map((ext) => `public${a.path}${ext}`)).sort();
  const onDisk = readdirSync(url('public/game/audio/act2-persian')).map((f) => `public/game/audio/act2-persian/${f}`).sort();
  assert.deepEqual(files.map((f) => f.file).sort(), listed);
  assert.deepEqual(onDisk, listed);
  for (const f of files) {
    assert.ok(f.tool && f.licence === 'CC0-1.0' && f.model === null, f.file);
    assert.equal(createHash('sha256').update(readFileSync(url(f.file))).digest('hex'), f.sha256, `${f.file} changed`);
  }
});
