// Anatolia region audio (card #470): both formats on disk and credited, levels as built, seamless
// loops, soft one-shots, no key clash, and a provenance record that matches every shipped file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

import {
  ACT2_TURKISH_AUDIO, ACT2_TURKISH_SFX, ACT2_TURKISH_STINGERS, ACT2_TURKISH_RIDE, ACT2_TURKISH_AMBIENCE,
} from '../src/renderer/game/audio/act2TurkishAudio.js';
import { checkAudioCard } from './helpers/region-audio-checks.mjs';

checkAudioCard({ card: 'turkish effects', list: ACT2_TURKISH_SFX,
  keys: ['anatolia_motorcycle_start', 'anatolia_motorcycle_climb', 'anatolia_fit_fuel_tank', 'anatolia_fit_knobby_tires',
    'anatolia_fit_windshield', 'anatolia_fit_tool_roll', 'anatolia_guide_greet', 'anatolia_guide_hint',
    'anatolia_word_pick', 'anatolia_word_match', 'anatolia_word_try_again', 'anatolia_word_round_complete'],
  loop: false, lufs: -20, tolerance: 1, peakMax: -1, playedRange: [-30, -22], maxSeconds: 3.6 });
checkAudioCard({ card: 'turkish stinger', list: ACT2_TURKISH_STINGERS, keys: ['anatolia_region_complete'],
  loop: false, lufs: -16, tolerance: 1, peakMax: -1, playedRange: [-26, -18], maxSeconds: 3 });
checkAudioCard({ card: 'turkish ride loop', list: ACT2_TURKISH_RIDE, keys: ['anatolia_motorcycle_ride'],
  loop: true, lufs: -20, tolerance: 1, peakMax: -1, playedRange: [-32, -26], loopSeconds: 8 });
checkAudioCard({ card: 'turkish ambience', list: ACT2_TURKISH_AMBIENCE, keys: ['anatolia_mountain_road'],
  loop: true, lufs: -16, tolerance: 1, peakMax: -1, playedRange: [-31, -26], maxSwing: 6 });

test('turkish provenance: tool, model and licence recorded for exactly the shipped files', () => {
  const url = (p) => new URL(`../${p}`, import.meta.url);
  const { files } = JSON.parse(readFileSync(url('scripts/audio/act2_turkish_provenance.json'), 'utf8'));
  const listed = ACT2_TURKISH_AUDIO.flatMap((a) => a.formats.map((ext) => `public${a.path}${ext}`)).sort();
  const onDisk = readdirSync(url('public/game/audio/act2-turkish')).map((f) => `public/game/audio/act2-turkish/${f}`).sort();
  assert.deepEqual(files.map((f) => f.file).sort(), listed);
  assert.deepEqual(onDisk, listed);
  for (const f of files) {
    assert.ok(f.tool && f.licence === 'CC0-1.0' && f.model === null, f.file);
    assert.equal(createHash('sha256').update(readFileSync(url(f.file))).digest('hex'), f.sha256, `${f.file} changed`);
  }
});
