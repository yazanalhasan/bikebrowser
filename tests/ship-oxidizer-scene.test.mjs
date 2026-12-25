import { SHIP_OXIDIZER_TEXT } from '../src/renderer/game/data/shipText.js';
import { checkShipBench } from './helpers/shipBenchChecks.mjs';

checkShipBench({
  quest: 'oxidizer',
  sceneName: 'ShipOxidizerScene',
  slug: 'oxidizer',
  text: SHIP_OXIDIZER_TEXT,
  dialogue: [
    "We're in space. I'm hitting go. Why is nothing happening?",
    'A plane takes oxygen from the air. There is no air here.',
    'Zero push. Fuel alone just sits there.',
    'A weak push. It wants more.',
    "More was worse? Okay. There's a best mix.",
    'Strong push. Lock it in!',
    'A plane borrows air. A rocket brings its own. And the mix has to be right.',
    'Mix saved. The ship can push in space.',
  ],
});
