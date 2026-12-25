import { SHIP_LAUNCH_WINDOW_TEXT } from '../src/renderer/game/data/shipText.js';
import { checkShipBench } from './helpers/shipBenchChecks.mjs';

checkShipBench({
  quest: 'launchWindow',
  sceneName: 'ShipLaunchWindowScene',
  slug: 'launchwindow',
  text: SHIP_LAUNCH_WINDOW_TEXT,
  dialogue: [
    "Ship's ready. I'm ready. Go!",
    'Mars is moving. So is Earth. Pick your launch day.',
    "Too soon. We get there and Mars isn't there.",
    'Too late. Mars has moved on.',
    'The paths meet! Go, go, go!',
    'You aim where Mars will be. Miss the day, and you wait.',
    'Launch day saved.',
  ],
});
