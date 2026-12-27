/**
 * Boat / dhow bench words for a nine-year-old. Game units only.
 */

export const BOAT_TEXT = Object.freeze({
  hull: Object.freeze({
    title: 'Hull and balance',
    story: 'A dhow has to stay up in choppy water. Change how wide the hull is, then see what happens.',
    slider: 'Hull width',
    predictions: Object.freeze({
      wider_steadier: 'A wider hull will sit steadier.',
      wider_faster: 'A wider hull will go faster.',
      width_same: 'Width will not change anything.',
    }),
    names: Object.freeze({
      steady_slower: 'A wider hull is steadier, and a bit slower.',
      always_faster: 'Wider is always better.',
      no_change: 'The hull shape does not matter.',
    }),
    outcomes: Object.freeze({
      tips: 'The narrow hull tips when the water pushes.',
      steady: 'This width sits steady.',
      slow: 'The wide hull is steady, but it pushes a lot of water and slows down.',
    }),
  }),
  sail: Object.freeze({
    title: 'Sail and push',
    story: 'The sail catches wind. A bigger sail pulls harder, until a gust is too much.',
    slider: 'Sail size',
    predictions: Object.freeze({
      bigger_always: 'A bigger sail is always better.',
      bigger_until_gust: 'A bigger sail is faster until a gust tips the boat.',
      smaller_faster: 'A smaller sail is faster.',
    }),
    names: Object.freeze({
      tradeoff: 'Sail size is a tradeoff: pull against tipping.',
      biggest_best: 'The biggest sail is always best.',
      no_wind: 'The sail does not matter.',
    }),
    outcomes: Object.freeze({
      slow: 'The small sail barely moves the boat.',
      good_pull: 'This sail pulls well and the boat stays up.',
      gust_tip: 'The big sail catches a gust and the boat leans too far.',
    }),
  }),
  cargo: Object.freeze({
    title: 'Cargo and range',
    story: 'A dhow carries goods along the coast. Load more, and the hull sits lower.',
    slider: 'Cargo',
    predictions: Object.freeze({
      more_always: 'More cargo is always better.',
      enough_then_low: 'Enough cargo makes the trip useful. Too much sits too low.',
      empty_best: 'An empty boat is best.',
    }),
    names: Object.freeze({
      load_tradeoff: 'Cargo buys range, until the hull sits too low.',
      fill_it: 'Fill the boat as full as it will go.',
      carry_nothing: 'Carry nothing, so the boat stays light.',
    }),
    outcomes: Object.freeze({
      light: 'The boat is light, but it is not carrying enough to be worth the trip.',
      useful: 'This load is useful, and the hull still sits clear of the water.',
      too_low: 'The heavy load sits the hull too low. Waves come over the side.',
    }),
  }),
  navigate: Object.freeze({
    title: 'Currents and heading',
    story: 'The water is moving. If you point straight at the dock, the current carries you past it.',
    slider: 'Heading',
    predictions: Object.freeze({
      aim_dock: 'Point straight at the dock.',
      aim_upstream: 'Aim a little upstream, so the current brings you in.',
      current_helps: 'The current always helps, so heading does not matter.',
    }),
    names: Object.freeze({
      lead_the_current: 'Aim upstream of the landing. The current does the rest.',
      point_at_dock: 'Always point at the dock.',
      ignore_water: 'The water does not push the boat.',
    }),
    outcomes: Object.freeze({
      downstream: 'The current carried the boat past the dock.',
      lands: 'The heading and the current met at the dock.',
      upstream: 'The boat arrived above the dock, still fighting the current.',
    }),
  }),
});

export const BOAT_UI = Object.freeze({
  close: 'Back',
  test: 'Try this',
  next: 'Next',
  tryAgain: 'Not that one. Try again.',
  locked: 'Finish the car first. Then the boat bench opens.',
});
