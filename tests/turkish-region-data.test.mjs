/**
 * Anatolian Plateau spine data (board #247): spec card 3 as data.
 */
import { checkRegionData } from './region-data-checks.mjs';

checkRegionData('turkish', {
  sceneName: /turkish|anatolia/i,
  geography: {
    biome: 'steppe',
    features: ['canyons', 'salt_flats', 'ancient_ruins', 'bridge_roads', 'fairy_chimneys'],
    hazards: ['headwind', 'long_distances', 'dust_storms'],
    materials: ['iron', 'limestone', 'tuff', 'carpet_fiber'],
  },
  vehicle: {
    type: 'motorcycle',
    base: 'trail_motorcycle',
    upgrades: ['fuel_tank', 'knobby_tires', 'windshield', 'tool_roll'],
    unlocks: ['persian'],
  },
  phrases: {
    greeting_turkish: 'merhaba',
    thanks_turkish: 'teşekkürler',
    help_turkish: 'yardım edin',
    bike_turkish: 'bisiklet',
  },
  landmarks: [
    ['Cappadocia', 'sky_backdrop'],
    ['Pamukkale', 'rest_stop'],
    ['Göbekli Tepe', 'ruins_exploration'],
    ['Caravanserai Routes', 'resupply_and_repair'],
  ],
  guides: [
    { role: 'story_mentor', primary: true },
    { role: 'fable_guide' },
    { role: 'quiet_mentor' },
  ],
});
