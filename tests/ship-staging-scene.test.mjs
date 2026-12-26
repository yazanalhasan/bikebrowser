import { SHIP_STAGING_TEXT } from '../src/renderer/game/data/shipText.js';
import { checkShipBench } from './helpers/shipBenchChecks.mjs';

checkShipBench({
  quest: 'staging',
  sceneName: 'ShipStagingScene',
  slug: 'staging',
  text: SHIP_STAGING_TEXT,
  dialogue: [
    "One big tank, and we still fall short. Ugh. What's slowing us?",
    'Choose how many stages the ship has.',
    'One stage. Dragging that empty tank all the way. Not enough.',
    "Two stages made it. One drop, and we're up.",
    "Three made it too. But that's one more thing that can jam.",
    "Drop what's empty. It isn't waste. But every drop can go wrong.",
    'Stages saved.',
  ],
});
