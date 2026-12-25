// Andes region cues (card #272): both formats on disk and credited, levels as built,
// short and soft, and nothing that clashes with an existing key.
import { ACT2_ANDES_SFX, ACT2_ANDES_STINGERS } from '../src/renderer/game/audio/act2AndesAudio.js';
import { checkAudioCard } from './helpers/audio-card-checks.mjs';

checkAudioCard({ card: 'andes effects', list: ACT2_ANDES_SFX, keys: ['andes_install_click', 'andes_number_match'],
  loop: false, lufs: -20, tolerance: 1, peakMax: -1, playedRange: [-30, -22] });
checkAudioCard({ card: 'andes stinger', list: ACT2_ANDES_STINGERS, keys: ['andes_region_complete'],
  loop: false, lufs: -16, tolerance: 1, peakMax: -1, playedRange: [-26, -18], maxSeconds: 2.6 });
