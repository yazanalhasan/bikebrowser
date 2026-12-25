// Arabia region audio (card #486): both formats on disk and credited, levels as built, seamless
// loops, soft one-shots, no key clash, and a provenance record that matches every shipped file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

import {
  ACT2_ARABIAN_AUDIO, ACT2_ARABIAN_SFX, ACT2_ARABIAN_STINGERS, ACT2_ARABIAN_RIDE, ACT2_ARABIAN_AMBIENCE,
} from '../src/renderer/game/audio/act2ArabianAudio.js';
import { checkAudioCard } from './helpers/region-audio-checks.mjs';

checkAudioCard({ card: 'arabian effects', list: ACT2_ARABIAN_SFX,
  keys: ['arabia_dhow_cast_off', 'arabia_dhow_float_level', 'arabia_fit_sail_rigging', 'arabia_fit_hull_reinforcement',
    'arabia_fit_navigation_light', 'arabia_fit_cargo_hold', 'arabia_guide_greet', 'arabia_guide_hint',
    'arabia_word_pick', 'arabia_word_match', 'arabia_word_try_again', 'arabia_word_round_complete'],
  loop: false, lufs: -20, tolerance: 1, peakMax: -1, playedRange: [-30, -22], maxSeconds: 3.6 });
checkAudioCard({ card: 'arabian stinger', list: ACT2_ARABIAN_STINGERS, keys: ['arabia_region_complete'],
  loop: false, lufs: -16, tolerance: 1, peakMax: -1, playedRange: [-26, -18], maxSeconds: 3 });
checkAudioCard({ card: 'arabian ride loop', list: ACT2_ARABIAN_RIDE, keys: ['arabia_dhow_sailing'],
  loop: true, lufs: -20, tolerance: 1, peakMax: -1, playedRange: [-32, -26], loopSeconds: 12 });
checkAudioCard({ card: 'arabian ambience', list: ACT2_ARABIAN_AMBIENCE, keys: ['arabia_quiet_harbour'],
  loop: true, lufs: -16, tolerance: 1, peakMax: -1, playedRange: [-31, -26], maxSwing: 6 });

test('arabian provenance: tool, model and licence recorded for exactly the shipped files', () => {
  const url = (p) => new URL(`../${p}`, import.meta.url);
  const { files } = JSON.parse(readFileSync(url('scripts/audio/act2_arabian_provenance.json'), 'utf8'));
  const listed = ACT2_ARABIAN_AUDIO.flatMap((a) => a.formats.map((ext) => `public${a.path}${ext}`)).sort();
  const onDisk = readdirSync(url('public/game/audio/act2-arabian')).map((f) => `public/game/audio/act2-arabian/${f}`).sort();
  assert.deepEqual(files.map((f) => f.file).sort(), listed);
  assert.deepEqual(onDisk, listed);
  for (const f of files) {
    assert.ok(f.tool && f.licence === 'CC0-1.0' && f.model === null, f.file);
    assert.equal(createHash('sha256').update(readFileSync(url(f.file))).digest('hex'), f.sha256, `${f.file} changed`);
  }
});
