// Swahili coast herd ambience (card #351): both formats on disk and credited, ambient level
// (-16 LUFS), seamless loop point, nothing that startles, no key clash.
import { HUS_SWAHILI_AMBIENCE } from '../src/renderer/game/audio/husSwahiliAudio.js';
import { checkAudioCard } from './helpers/audio-card-checks.mjs';

checkAudioCard({ card: 'swahili coast herd', list: HUS_SWAHILI_AMBIENCE, keys: ['hus_swahili_herd_ambience'],
  loop: true, lufs: -16, tolerance: 1, peakMax: -1, playedRange: [-32, -27], maxSwing: 6 });
