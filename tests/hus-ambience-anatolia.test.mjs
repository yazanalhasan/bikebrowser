// Anatolian pasture ambience (card #348): both formats on disk and credited, ambient level
// (-16 LUFS), seamless loop point, nothing that startles, no key clash.
import { HUS_ANATOLIA_AMBIENCE } from '../src/renderer/game/audio/husAnatoliaAudio.js';
import { checkAudioCard } from './helpers/audio-card-checks.mjs';

checkAudioCard({ card: 'anatolia pasture', list: HUS_ANATOLIA_AMBIENCE, keys: ['hus_anatolia_pasture_ambience'],
  loop: true, lufs: -16, tolerance: 1, peakMax: -1, playedRange: [-31, -26], maxSwing: 6 });
