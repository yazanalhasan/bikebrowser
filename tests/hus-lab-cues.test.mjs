// Breeding-bench cues (card #345): both formats on disk and credited, effects level
// (-14 LUFS), short, soft at the start, and no clash with an existing key.
import { HUS_LAB_SFX } from '../src/renderer/game/audio/husLabAudio.js';
import { checkAudioCard } from './helpers/audio-card-checks.mjs';

checkAudioCard({ card: 'husbandry lab', list: HUS_LAB_SFX,
  keys: ['hus_lab_predict', 'hus_lab_slide_tick', 'hus_lab_generation_advance', 'hus_lab_concept_named'],
  loop: false, lufs: -14, tolerance: 1, peakMax: -1, playedRange: [-28, -20] });
