// Swahili coast region audio (card #494): both formats on disk and credited, levels as built, seamless
// loops, soft one-shots, no key clash, and a provenance record that matches every shipped file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

import {
  ACT2_SWAHILI_AUDIO, ACT2_SWAHILI_SFX, ACT2_SWAHILI_STINGERS, ACT2_SWAHILI_RIDE, ACT2_SWAHILI_AMBIENCE,
} from '../src/renderer/game/audio/act2SwahiliAudio.js';
import { checkAudioCard } from './helpers/region-audio-checks.mjs';

checkAudioCard({ card: 'swahili effects', list: ACT2_SWAHILI_SFX,
  keys: ['swahili_reef_boat_launch', 'swahili_reef_boat_wind_shift', 'swahili_fit_lateen_sail', 'swahili_fit_hull_caulking',
    'swahili_fit_reef_keel', 'swahili_fit_spice_cargo', 'swahili_guide_greet', 'swahili_guide_hint',
    'swahili_word_pick', 'swahili_word_match', 'swahili_word_try_again', 'swahili_word_round_complete'],
  loop: false, lufs: -20, tolerance: 1, peakMax: -1, playedRange: [-30, -22], maxSeconds: 3.6 });
checkAudioCard({ card: 'swahili stinger', list: ACT2_SWAHILI_STINGERS, keys: ['swahili_region_complete'],
  loop: false, lufs: -16, tolerance: 1, peakMax: -1, playedRange: [-26, -18], maxSeconds: 3 });
checkAudioCard({ card: 'swahili ride loop', list: ACT2_SWAHILI_RIDE, keys: ['swahili_reef_boat_sailing'],
  loop: true, lufs: -20, tolerance: 1, peakMax: -1, playedRange: [-32, -26], loopSeconds: 12 });
checkAudioCard({ card: 'swahili ambience', list: ACT2_SWAHILI_AMBIENCE, keys: ['swahili_mangrove_creek'],
  loop: true, lufs: -16, tolerance: 1, peakMax: -1, playedRange: [-31, -26], maxSwing: 6 });

test('swahili provenance: tool, model and licence recorded for exactly the shipped files', () => {
  const url = (p) => new URL(`../${p}`, import.meta.url);
  const { files } = JSON.parse(readFileSync(url('scripts/audio/act2_swahili_provenance.json'), 'utf8'));
  const listed = ACT2_SWAHILI_AUDIO.flatMap((a) => a.formats.map((ext) => `public${a.path}${ext}`)).sort();
  const onDisk = readdirSync(url('public/game/audio/act2-swahili')).map((f) => `public/game/audio/act2-swahili/${f}`).sort();
  assert.deepEqual(files.map((f) => f.file).sort(), listed);
  assert.deepEqual(onDisk, listed);
  for (const f of files) {
    assert.ok(f.tool && f.licence === 'CC0-1.0' && f.model === null, f.file);
    assert.equal(createHash('sha256').update(readFileSync(url(f.file))).digest('hex'), f.sha256, `${f.file} changed`);
  }
});
