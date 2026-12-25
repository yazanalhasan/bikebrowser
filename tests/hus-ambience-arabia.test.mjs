// Arabian coast ambience (card #350): both formats on disk and credited, ambient level
// (-16 LUFS), seamless loop point, nothing that startles, no key clash.
import { HUS_ARABIA_AMBIENCE } from '../src/renderer/game/audio/husArabiaAudio.js';
import { checkAudioCard } from './helpers/audio-card-checks.mjs';

checkAudioCard({ card: 'arabia coast', list: HUS_ARABIA_AMBIENCE, keys: ['hus_arabia_coast_ambience'],
  loop: true, lufs: -16, tolerance: 1, peakMax: -1, playedRange: [-31, -26], maxSwing: 6 });
