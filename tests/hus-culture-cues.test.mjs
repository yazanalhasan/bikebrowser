// Soft animal cues for the culture cards (card #346): both formats on disk and credited,
// effects level (-14 LUFS), under 2 s, soft at the start, quiet in play, no key clash.
import { HUS_CULTURE_SFX } from '../src/renderer/game/audio/husCultureAudio.js';
import { checkAudioCard } from './helpers/audio-card-checks.mjs';

checkAudioCard({ card: 'husbandry culture', list: HUS_CULTURE_SFX,
  keys: ['hus_culture_dog', 'hus_culture_cat', 'hus_culture_horse', 'hus_culture_cattle', 'hus_culture_fox'],
  loop: false, lufs: -14, tolerance: 1, peakMax: -1, playedRange: [-30, -22] });
