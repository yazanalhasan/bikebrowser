// Yunnan forest ambience (card #352): both formats on disk and credited, ambient level
// (-16 LUFS), seamless loop point, nothing that startles, no key clash.
import { HUS_YUNNAN_AMBIENCE } from '../src/renderer/game/audio/husYunnanAudio.js';
import { checkAudioCard } from './helpers/audio-card-checks.mjs';

checkAudioCard({ card: 'yunnan forest', list: HUS_YUNNAN_AMBIENCE, keys: ['hus_yunnan_forest_ambience'],
  loop: true, lufs: -16, tolerance: 1, peakMax: -1, playedRange: [-31, -26], maxSwing: 6 });
