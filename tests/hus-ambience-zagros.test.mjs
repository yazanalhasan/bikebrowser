// Zagros camp ambience (card #349): both formats on disk and credited, ambient level
// (-16 LUFS), seamless loop point, nothing that startles, no key clash.
import { HUS_ZAGROS_AMBIENCE } from '../src/renderer/game/audio/husZagrosAudio.js';
import { checkAudioCard } from './helpers/audio-card-checks.mjs';

checkAudioCard({ card: 'zagros camp', list: HUS_ZAGROS_AMBIENCE, keys: ['hus_zagros_camp_ambience'],
  loop: true, lufs: -16, tolerance: 1, peakMax: -1, playedRange: [-31, -26], maxSwing: 6 });
