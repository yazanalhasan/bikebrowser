// Yunnan region audio (card #502): both formats on disk and credited, levels as built, seamless
// loops, soft one-shots, no key clash, and a provenance record that matches every shipped file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

import {
  ACT2_CHINESE_AUDIO, ACT2_CHINESE_SFX, ACT2_CHINESE_STINGERS, ACT2_CHINESE_RIDE, ACT2_CHINESE_AMBIENCE,
} from '../src/renderer/game/audio/act2ChineseAudio.js';
import { checkAudioCard } from './helpers/region-audio-checks.mjs';

checkAudioCard({ card: 'chinese effects', list: ACT2_CHINESE_SFX,
  keys: ['yunnan_plane_start', 'yunnan_plane_take_off', 'yunnan_fit_monsoon_radar', 'yunnan_fit_bamboo_frame_repair',
    'yunnan_fit_cargo_bay', 'yunnan_fit_short_runway_gear', 'yunnan_guide_greet', 'yunnan_guide_hint',
    'yunnan_word_pick', 'yunnan_word_match', 'yunnan_word_try_again', 'yunnan_word_round_complete'],
  loop: false, lufs: -20, tolerance: 1, peakMax: -1, playedRange: [-30, -22], maxSeconds: 3.6 });
checkAudioCard({ card: 'chinese stinger', list: ACT2_CHINESE_STINGERS, keys: ['yunnan_region_complete'],
  loop: false, lufs: -16, tolerance: 1, peakMax: -1, playedRange: [-26, -18], maxSeconds: 3 });
checkAudioCard({ card: 'chinese ride loop', list: ACT2_CHINESE_RIDE, keys: ['yunnan_plane_flight'],
  loop: true, lufs: -20, tolerance: 1, peakMax: -1, playedRange: [-32, -26], loopSeconds: 12 });
checkAudioCard({ card: 'chinese ambience', list: ACT2_CHINESE_AMBIENCE, keys: ['yunnan_rainy_airfield_night'],
  loop: true, lufs: -16, tolerance: 1, peakMax: -1, playedRange: [-31, -26], maxSwing: 6 });

test('chinese provenance: tool, model and licence recorded for exactly the shipped files', () => {
  const url = (p) => new URL(`../${p}`, import.meta.url);
  const { files } = JSON.parse(readFileSync(url('scripts/audio/act2_chinese_provenance.json'), 'utf8'));
  const listed = ACT2_CHINESE_AUDIO.flatMap((a) => a.formats.map((ext) => `public${a.path}${ext}`)).sort();
  const onDisk = readdirSync(url('public/game/audio/act2-chinese')).map((f) => `public/game/audio/act2-chinese/${f}`).sort();
  assert.deepEqual(files.map((f) => f.file).sort(), listed);
  assert.deepEqual(onDisk, listed);
  for (const f of files) {
    assert.ok(f.tool && f.licence === 'CC0-1.0' && f.model === null, f.file);
    assert.equal(createHash('sha256').update(readFileSync(url(f.file))).digest('hex'), f.sha256, `${f.file} changed`);
  }
});
