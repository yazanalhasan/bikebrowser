/**
 * Repair and build rigs: three hands-on stations per build.
 *
 * Source: DEMO-RIGS-SPEC-20261225.md (lead notes override the body).
 * Pure data, no imports. The rules that read it are in
 * systems/repairRigEngine.js; the scene that plays it is
 * scenes/RepairRigScene.js. How to add a build: docs/repair-rigs.md.
 *
 * A rig:
 *   { id, title, placeholder, tools[], grownUp?, steps[], failures[],
 *     concept, unlock, card: { animal, title, text } }
 * A step:
 *   { id, label, action: 'tap'|'drag'|'hold', tool, hint }
 *   `label` is what the child does. `hint` is shown when it is the step
 *   that should have come next.
 * A failure condition:
 *   { attempt, needs, message } — trying `attempt` before `needs` is done
 *   shows `message` instead of the plain hint.
 *
 * The order of `steps` is the one right order.
 */

const step = (id, action, label, tool, hint) => ({ id, action, label, tool, hint });
const fail = (attempt, needs, message) => ({ attempt, needs, message });

/** Unlock conditions (spec rule 3): own the build, first quest, region. */
const ownBuild = (build) => ({ kind: 'build_acquired', build });
const firstQuest = (build, questId) => ({ kind: 'quest_complete', build, questId });
const regionDone = (region) => ({ kind: 'region_complete', region });

const rigsFor = (build, region, questId, rigs) => rigs.map((rig, i) => ({
  ...rig,
  unlock: [ownBuild(build), firstQuest(build, questId), regionDone(region)][i],
}));

export const REPAIR_BUILDS = {
  bicycle: {
    id: 'bicycle',
    name: 'Bicycle',
    sceneName: 'Bike Practice Corner',
    region: 'home',
    // Every child starts with the bicycle.
    alwaysOwned: true,
    rigs: rigsFor('bicycle', 'home', 'flat_tire_repair', [
      {
        id: 'flat_tire',
        title: 'Patch a flat tire',
        placeholder: 'wheel',
        tools: ['wrench', 'tire levers', 'patch kit', 'pump'],
        steps: [
          step('remove_wheel', 'drag', 'Take the wheel off the bike', 'wrench', 'The wheel has to come off the bike first.'),
          step('remove_tire', 'drag', 'Lift off the tire and pull out the tube', 'tire levers', 'Get the tube out with the tire levers.'),
          step('find_hole', 'tap', 'Find the puncture', 'pump', 'Put a little air in and feel or listen for the leak.'),
          step('clean', 'hold', 'Clean and roughen the spot', 'patch kit', 'Glue will not stick to a dirty tube. Clean the spot.'),
          step('patch', 'drag', 'Glue on the patch and press it', 'patch kit', 'The spot is clean. Now the patch.'),
          step('reinstall', 'drag', 'Refit tube, tire and wheel', 'wrench', 'Put the tube, the tire and the wheel back.'),
          step('inflate', 'hold', 'Pump up the tire', 'pump', 'Last job: air. Pump it up.'),
        ],
        failures: [
          fail('patch', 'clean', 'The patch would peel off a dirty tube. Clean and roughen the spot first.'),
          fail('inflate', 'patch', 'The air would rush straight out. Patch the hole first.'),
        ],
        concept: 'A tube holds air under pressure. A patch bonds to clean, roughened rubber and closes the path the air was using.',
        card: {
          animal: 'Dog',
          title: 'A cracked paw pad',
          text: 'A dog with a sore paw gets it rinsed and dried before anything covers it. Clean first, then cover, just like the tube. A grown-up or a vet looks at cuts.',
        },
      },
      {
        id: 'brakes',
        title: 'Adjust the brakes',
        placeholder: 'brake',
        tools: ['hex key'],
        grownUp: 'Ask a grown-up to check the brakes before you ride.',
        steps: [
          step('check_wheel', 'tap', 'Check the wheel sits straight', 'hands', 'First see that the wheel is seated straight in the frame.'),
          step('loosen_bolt', 'hold', 'Loosen the cable pinch bolt', 'hex key', 'The cable cannot move while the pinch bolt is tight.'),
          step('set_pads', 'drag', 'Line the pads up with the rim', 'hex key', 'The pads must meet the rim, not the tire.'),
          step('pull_cable', 'drag', 'Pull the slack out of the cable', 'hands', 'Take up the slack so the lever does not travel too far.'),
          step('tighten_bolt', 'hold', 'Tighten the pinch bolt', 'hex key', 'Lock the cable where you set it.'),
          step('test_lever', 'hold', 'Squeeze the lever hard', 'hands', 'Squeeze hard and see that the cable does not slip.'),
          step('spin_test', 'tap', 'Spin the wheel and listen for rubbing', 'hands', 'Spin it: the pads should not rub when the lever is open.'),
        ],
        failures: [
          fail('pull_cable', 'loosen_bolt', 'The cable is still clamped. Loosen the pinch bolt first.'),
          fail('test_lever', 'tighten_bolt', 'The cable is loose and would slip. Tighten the pinch bolt first.'),
        ],
        concept: 'A brake is friction: the cable pulls the pads onto the rim, and rubbing turns motion into heat. Less slack means the pads arrive sooner.',
        card: {
          animal: 'Horse',
          title: 'A halter that fits',
          text: 'A halter strap that is too loose does nothing, and one that is too tight rubs. Riders adjust it a little and check again, the way you set cable slack.',
        },
      },
      {
        id: 'true_wheel',
        title: 'True a wheel',
        placeholder: 'spokes',
        tools: ['wheel stand', 'spoke wrench', 'chalk'],
        steps: [
          step('mount_wheel', 'drag', 'Set the wheel in the stand', 'wheel stand', 'The wheel needs to spin freely in the stand.'),
          step('spin', 'tap', 'Spin it and watch the rim', 'hands', 'Spin the wheel and watch for a side to side wobble.'),
          step('mark', 'tap', 'Chalk the spot that wobbles', 'chalk', 'Mark where the rim wanders so you can find it again.'),
          step('find_spoke', 'tap', 'Find the spokes on the other side', 'hands', 'At the mark, pick the spokes that pull away from the wobble.'),
          step('turn_nipple', 'hold', 'Tighten a quarter turn', 'spoke wrench', 'A quarter turn pulls the rim back toward that side.'),
          step('spin_again', 'tap', 'Spin again and check', 'hands', 'Spin it again to see whether the wobble shrank.'),
        ],
        failures: [
          fail('turn_nipple', 'mark', 'Which spoke? Find and mark the wobble before turning anything.'),
          fail('turn_nipple', 'find_spoke', 'Pick the right spoke first: the one that pulls the rim the other way.'),
        ],
        concept: 'Every spoke pulls the rim toward its own side of the hub. A wheel is true when those pulls balance.',
        card: {
          animal: 'Goat',
          title: 'Level hooves',
          text: 'A goat with overgrown hooves stands crooked. A herder trims a little, looks again, and trims a little more. Small changes and checking is the same as truing.',
        },
      },
    ]),
  },

  ebike: {
    id: 'ebike',
    name: 'E-bike',
    sceneName: 'Andes Workshop',
    region: 'andes',
    rigs: rigsFor('ebike', 'andes', null, [
      {
        id: 'battery_swap',
        title: 'Swap the battery pack',
        placeholder: 'box',
        tools: ['pack key'],
        grownUp: 'Do this with a grown-up. Battery packs are heavy and can burn if damaged.',
        steps: [
          step('switch_off', 'tap', 'Switch the bike off', 'hands', 'Always switch off before touching the battery.'),
          step('disconnect', 'drag', 'Unplug the old pack', 'hands', 'Unplug it before you lift it.'),
          step('remove_pack', 'drag', 'Unlock and lift out the old pack', 'pack key', 'Now the unplugged pack can come out.'),
          step('check_new', 'tap', 'Check the new pack and match plus to plus, minus to minus', 'hands', 'Look before you plug: no damage, and the marks match.'),
          step('seat_pack', 'drag', 'Slide the new pack into the cradle', 'pack key', 'Seat the new pack in the cradle.'),
          step('check_seat', 'hold', 'Push and check it is locked', 'hands', 'A loose pack rattles and can lose contact. Check it.'),
          step('reconnect', 'drag', 'Plug in: plus to plus, minus to minus', 'hands', 'The pack is locked. Now connect it.'),
          step('test', 'tap', 'Switch on and check the display', 'hands', 'Switch on to see that it wakes up.'),
        ],
        failures: [
          fail('disconnect', 'switch_off', 'The power is still on. Switch off first.'),
          fail('remove_pack', 'disconnect', 'It is still plugged in. Disconnect before you lift.'),
          fail('reconnect', 'check_seat', 'Lock the pack in first, then connect.'),
        ],
        concept: 'Disconnect before you work, match the connectors, and check the pack is seated. Those three habits keep electricity where it belongs.',
        card: {
          animal: 'Llama',
          title: 'Changing a pack saddle',
          text: 'Before a llama gets a new load, the herder takes the old one off, checks the straps, and makes sure the new one sits firmly on both sides.',
        },
      },
      {
        id: 'cargo_rack',
        title: 'Install a cargo rack',
        placeholder: 'frame',
        tools: ['hex key', 'test weight'],
        steps: [
          step('check_mounts', 'tap', 'Find the mounting holes on the frame', 'hands', 'See where the rack can bolt on.'),
          step('align', 'drag', 'Hold the rack up to the holes', 'hands', 'Line the rack up before any bolt goes in.'),
          step('start_bolts', 'drag', 'Start every bolt by hand', 'hands', 'Turn each bolt in by hand so none goes in crooked.'),
          step('square', 'tap', 'Check the rack is level', 'hands', 'Level it while the bolts can still move.'),
          step('tighten', 'hold', 'Tighten the bolts in turn, a little each', 'hex key', 'Go round the bolts, a little each time.'),
          step('load_check', 'hold', 'Press down on the rack to check it', 'test weight', 'Test it with a push before it carries anything.'),
        ],
        failures: [
          fail('tighten', 'start_bolts', 'Start every bolt by hand first, or the rack ends up crooked.'),
          fail('load_check', 'tighten', 'Loose bolts would let the rack fall. Tighten first.'),
        ],
        concept: 'Line up, start every bolt, then tighten a little at a time. The load spreads evenly across all the bolts.',
        card: {
          animal: 'Llama',
          title: 'Balancing the load',
          text: 'A llama carries bags tied evenly on both sides. The herder tightens each strap a little in turn and tugs the load to test it.',
        },
      },
      {
        id: 'brake_cable',
        title: 'Replace a brake cable',
        placeholder: 'brake',
        tools: ['hex key', 'cable cutter'],
        grownUp: 'A grown-up does the cutting and checks the brake before a ride.',
        steps: [
          step('power_off', 'tap', 'Switch the e-bike off', 'hands', 'Switch off so the motor cannot start while you work.'),
          step('remove_old', 'drag', 'Unclamp and pull out the old cable', 'hex key', 'Take the worn cable out.'),
          step('check_housing', 'tap', 'Look for kinks in the housing', 'hands', 'A kinked housing would catch the new cable.'),
          step('thread_new', 'drag', 'Thread the new cable through', 'hands', 'Feed the new cable from the lever to the brake.'),
          step('seat_end', 'tap', 'Seat the cable end in the lever', 'hands', 'The little metal end must sit in its notch.'),
          step('set_tension', 'hold', 'Pull tight and clamp the bolt', 'hex key', 'Set the tension and clamp it.'),
          step('trim', 'tap', 'Trim the extra and cap the end', 'cable cutter', 'Cut the tail and cap it so it cannot fray.'),
          step('test', 'hold', 'Squeeze the lever hard', 'hands', 'Test the brake with a hard squeeze.'),
        ],
        failures: [
          fail('thread_new', 'remove_old', 'The old cable is still in the way. Take it out first.'),
          fail('trim', 'set_tension', 'Do not cut yet: clamp the cable at the right tension first.'),
        ],
        concept: 'A cable carries your squeeze to the brake. Replace it when it frays, set the tension, and always test.',
        card: {
          animal: 'Alpaca',
          title: 'A worn lead rope',
          text: 'Herders look along a lead rope for frayed spots and swap it before it snaps, then give it a good tug to be sure.',
        },
      },
    ]),
  },

  motorcycle: {
    id: 'motorcycle',
    name: 'Motorcycle',
    sceneName: 'Steppe Workshop',
    region: 'anatolia',
    rigs: rigsFor('motorcycle', 'anatolia', null, [
      {
        id: 'air_filter',
        title: 'Clean the air filter',
        placeholder: 'box',
        tools: ['screwdriver', 'soap and water', 'filter oil', 'rag'],
        grownUp: 'A grown-up helps: the engine gets hot and filter oil is not for skin or mouths.',
        steps: [
          step('engine_off', 'tap', 'Engine off and cool', 'hands', 'Never open it up while the engine runs or is hot.'),
          step('open_cover', 'drag', 'Open the airbox cover', 'screwdriver', 'Open the cover to reach the filter.'),
          step('remove_filter', 'drag', 'Lift the filter out', 'hands', 'Take the filter out.'),
          step('clean_filter', 'hold', 'Wash, dry and oil the foam filter', 'soap and water', 'Clean the filter, or swap in a new one.'),
          step('wipe_box', 'hold', 'Wipe out the airbox', 'rag', 'Wipe the box so old dirt does not reach the engine.'),
          step('seat_filter', 'drag', 'Seat the filter with its seal flat', 'hands', 'The seal must touch all the way round.'),
          step('close_cover', 'drag', 'Close the cover', 'screwdriver', 'Close it up.'),
        ],
        failures: [
          fail('open_cover', 'engine_off', 'Stop the engine and let it cool first.'),
          fail('close_cover', 'seat_filter', 'The filter is not in. Dirt would go straight into the engine.'),
        ],
        concept: 'An engine breathes. A clean filter lets air in, and a good seal makes sure all of that air goes through the filter.',
        card: {
          animal: 'Horse',
          title: 'Dusty hay',
          text: 'Horse keepers shake out or damp down dusty hay, because a horse needs clean air to work hard, just as an engine does.',
        },
      },
      {
        id: 'chain_tension',
        title: 'Adjust the chain tension',
        placeholder: 'chain',
        tools: ['rear stand', 'axle wrench', 'ruler'],
        grownUp: 'A grown-up lifts the bike and checks the axle nut.',
        steps: [
          step('engine_off', 'tap', 'Engine off and key out', 'hands', 'A moving chain can take a finger. Engine off, key out.'),
          step('lift', 'drag', 'Put the bike on the rear stand', 'rear stand', 'Lift the back wheel so it can turn by hand.'),
          step('measure', 'tap', 'Measure the slack', 'ruler', 'See how much the chain moves before you change it.'),
          step('loosen_axle', 'hold', 'Loosen the axle nut', 'axle wrench', 'The wheel cannot slide while the axle is tight.'),
          step('turn_adjusters', 'hold', 'Turn both adjusters the same amount', 'axle wrench', 'Move both sides equally so the wheel stays straight.'),
          step('tighten_axle', 'hold', 'Tighten the axle nut', 'axle wrench', 'Lock the wheel in place.'),
          step('check_slack', 'tap', 'Turn the wheel and check the slack again', 'ruler', 'Measure once more against the manual.'),
        ],
        failures: [
          fail('loosen_axle', 'engine_off', 'Engine off and key out before your hands go near the chain.'),
          fail('turn_adjusters', 'loosen_axle', 'The axle is still tight. Loosen it first.'),
          fail('check_slack', 'tighten_axle', 'Tighten the axle first: tightening can change the slack.'),
        ],
        concept: 'A chain needs a little slack to move with the suspension. Too tight wears it out; too loose lets it jump off.',
        card: {
          animal: 'Sheep',
          title: 'A collar with room',
          text: 'A shepherd sets a bell collar so two fingers slide under it: not tight, not so loose it slips off. Then they check it again later.',
        },
      },
      {
        id: 'bleed_brakes',
        title: 'Bleed the brakes',
        placeholder: 'reservoir',
        tools: ['brake fluid', 'clear tube', 'small wrench'],
        grownUp: 'Grown-up job with you helping: brake fluid is poisonous and harms paint.',
        steps: [
          step('prepare', 'tap', 'Engine off, bike steady, gloves on', 'hands', 'Make it safe and put gloves on first.'),
          step('fill', 'drag', 'Open the reservoir and top it up', 'brake fluid', 'The reservoir must not run dry while you bleed.'),
          step('fit_tube', 'drag', 'Fit the clear tube to the bleeder', 'clear tube', 'The tube catches the old fluid and shows the bubbles.'),
          step('hold_lever', 'hold', 'Squeeze the lever and keep holding', 'hands', 'Squeeze and hold the lever before opening anything.'),
          step('open_bleeder', 'tap', 'Open the bleeder', 'small wrench', 'With the lever held, open the bleeder.'),
          step('close_bleeder', 'tap', 'Close the bleeder', 'small wrench', 'Close the bleeder while you still hold the lever.'),
          step('release_lever', 'tap', 'Let go of the lever', 'hands', 'Now that it is closed, let go.'),
          step('repeat', 'hold', 'Repeat until no bubbles come out', 'clear tube', 'Do it again: squeeze, open, close, release.'),
          step('close_up', 'drag', 'Top up and close the reservoir', 'brake fluid', 'Fill to the line and put the cap on.'),
          step('test', 'hold', 'Check the lever feels firm', 'hands', 'A firm lever means the air is out.'),
        ],
        failures: [
          fail('open_bleeder', 'hold_lever', 'Squeeze and hold the lever first.'),
          fail('release_lever', 'close_bleeder', 'Close the bleeder first. Letting go while it is open pulls air back in.'),
          fail('release_lever', 'hold_lever', 'Squeeze and hold the lever before anything else at the bleeder.'),
        ],
        concept: 'Fluid does not squash, air does. Air in the line means a soft lever and weak braking, so we push it out.',
        card: {
          animal: 'Goat',
          title: 'Letting the air out of a water skin',
          text: 'Herders press the air out of a water skin and tie it off before letting go, so air does not slip back in.',
        },
      },
    ]),
  },

  car: {
    id: 'car',
    name: 'Car',
    sceneName: 'Salt-flat Garage',
    region: 'zagros',
    rigs: rigsFor('car', 'zagros', null, [
      {
        id: 'coolant',
        title: 'Refill and bleed the cooling system',
        placeholder: 'reservoir',
        tools: ['cloth', 'funnel', 'coolant'],
        grownUp: 'A grown-up opens the cap. Hot coolant burns, and coolant is poisonous.',
        steps: [
          step('wait_cool', 'hold', 'Wait until the engine is cool', 'hands', 'Wait until the engine is cool before touching the cap.'),
          step('open_cap', 'drag', 'Grown-up opens the cap with a cloth', 'cloth', 'Open the radiator cap.'),
          step('open_bleed', 'tap', 'Open the bleed screw', 'hands', 'Give the trapped air a way out.'),
          step('pour', 'hold', 'Pour in coolant slowly', 'funnel', 'Fill slowly so air can escape.'),
          step('close_bleed', 'tap', 'Close the screw when no bubbles come', 'hands', 'When it flows smoothly, close the bleed screw.'),
          step('warm_up', 'hold', 'Grown-up runs the engine with the heater on', 'hands', 'Run it to move the coolant round.'),
          step('cool_check', 'hold', 'Cool down and check the level', 'coolant', 'Let it cool, then look at the level.'),
          step('cap_on', 'drag', 'Put the cap back on tight', 'cloth', 'Finish by closing the cap.'),
        ],
        failures: [
          fail('open_cap', 'wait_cool', 'Stop: a hot radiator can spray boiling water. Wait until the engine is cool.'),
          fail('close_bleed', 'pour', 'There is nothing in it yet. Pour the coolant first.'),
        ],
        concept: 'Coolant carries heat from the engine to the radiator. An air pocket carries very little, so the engine overheats there.',
        card: {
          animal: 'Camel',
          title: 'Keeping cool',
          text: 'Camel keepers water their animals and rest them in the cool hours. Water carries heat away from a body as coolant does from an engine.',
        },
      },
      {
        id: 'brake_pads',
        title: 'Replace the brake pads',
        placeholder: 'wheel',
        tools: ['wheel chocks', 'jack and stand', 'lug wrench', 'socket wrench', 'piston tool'],
        grownUp: 'Grown-up job with you helping: a car must never rest on a jack alone.',
        steps: [
          step('secure', 'drag', 'Park brake on and chock the wheels', 'wheel chocks', 'The car must not be able to roll.'),
          step('jack', 'hold', 'Loosen the nuts, jack up, set the stand', 'jack and stand', 'Lift the car and rest it on a stand.'),
          step('wheel_off', 'drag', 'Take the wheel off', 'lug wrench', 'The wheel hides the brake.'),
          step('caliper_off', 'drag', 'Unbolt the caliper and hang it up', 'socket wrench', 'Unbolt the caliper; do not let it hang by its hose.'),
          step('old_pads', 'drag', 'Slide out the old pads', 'hands', 'Take the worn pads out.'),
          step('compress', 'hold', 'Press the piston back in', 'piston tool', 'New pads are thicker. Make room first.'),
          step('new_pads', 'drag', 'Slide in the new pads', 'hands', 'Fit the new pads.'),
          step('reassemble', 'hold', 'Refit caliper and wheel, tighten, lower', 'lug wrench', 'Put it all back and lower the car.'),
          step('pump', 'hold', 'Pump the pedal until firm', 'hands', 'Pump the pedal before any test drive.'),
        ],
        failures: [
          fail('jack', 'secure', 'The car could roll off the jack. Park brake and chocks first.'),
          fail('wheel_off', 'jack', 'The car is not safely on a stand yet.'),
          fail('new_pads', 'compress', 'The new pads are thicker. Press the piston back first.'),
        ],
        concept: 'Pads are made to wear away so the disc does not. After fitting them, pumping the pedal brings the piston back to the pads before you need to stop.',
        card: {
          animal: 'Donkey',
          title: 'New shoes, then a short walk',
          text: 'After a donkey gets new shoes, the keeper walks it gently to check them before loading it. New brake pads get checked before a drive too.',
        },
      },
      {
        id: 'ev_conversion',
        title: 'Install the electric conversion kit',
        placeholder: 'frame',
        tools: ['socket wrench', 'cable clips', 'fuse'],
        grownUp: 'Trained grown-ups only for a real car: these voltages can kill. This is a practice rig.',
        steps: [
          step('isolate', 'tap', 'Main switch off and battery disconnected', 'hands', 'Nothing may be live while you build.'),
          step('mount_tray', 'drag', 'Bolt the battery tray in', 'socket wrench', 'The tray holds the weight, so it goes in first.'),
          step('mount_controller', 'drag', 'Mount the controller', 'socket wrench', 'Give the controller its place.'),
          step('route', 'drag', 'Route cables away from heat and sharp edges', 'cable clips', 'Plan the cable path before connecting.'),
          step('seat_battery', 'drag', 'Set the battery in the tray and clamp it', 'socket wrench', 'Now the battery can go in.'),
          step('connect', 'drag', 'Connect plus to plus, minus to minus', 'socket wrench', 'Match the connectors.'),
          step('fuse', 'tap', 'Fit the main fuse last', 'fuse', 'The fuse goes in last, to make the circuit live.'),
          step('test', 'hold', 'Test with the drive wheels off the ground', 'hands', 'Test with the wheels in the air.'),
        ],
        failures: [
          fail('connect', 'route', 'Route and clip the cables safely before connecting them.'),
          fail('fuse', 'connect', 'The fuse goes in last, after every connection.'),
        ],
        concept: 'A conversion swaps the fuel system for a battery, a controller and a motor. Building it dead and making it live last keeps the builder safe.',
        card: {
          animal: 'Camel',
          title: 'A new harness',
          text: 'Fitting a camel to a new cart, the keeper sets the frame first, then lays each strap where it will not rub, and tries a few slow steps.',
        },
      },
    ]),
  },

  dhow: {
    id: 'dhow',
    name: 'Dhow',
    sceneName: 'Coastal Boatyard',
    region: 'arabia',
    rigs: rigsFor('dhow', 'arabia', null, [
      {
        id: 'caulk',
        title: 'Caulk the hull seams',
        placeholder: 'plank',
        tools: ['scraper', 'cotton cord', 'caulking iron', 'sealant', 'bucket'],
        grownUp: 'A grown-up handles the sharp tools and the sealant.',
        steps: [
          step('clean_seam', 'hold', 'Scrape the seam clean and dry', 'scraper', 'Old muck stops a new seal. Clean it first.'),
          step('pack_cotton', 'drag', 'Lay oiled cotton into the seam', 'cotton cord', 'Cotton fills the gap between the planks.'),
          step('tap_in', 'hold', 'Tap the cotton in firmly', 'caulking iron', 'Drive the cotton in so it stays.'),
          step('apply', 'drag', 'Spread sealant over the cotton', 'sealant', 'Cover the cotton.'),
          step('smooth', 'drag', 'Smooth the seam', 'scraper', 'Leave it smooth and flush.'),
          step('cure', 'hold', 'Wait for it to cure', 'hands', 'Give it time to set.'),
          step('water_test', 'tap', 'Splash water and look inside', 'bucket', 'Water will show you any gap that is left.'),
        ],
        failures: [
          fail('apply', 'pack_cotton', 'Pack the seam with cotton before you cover it.'),
          fail('water_test', 'cure', 'The sealant is still wet. Let it cure.'),
        ],
        concept: 'Water finds every gap. Cotton swells when wet and the sealant keeps water out of the seam.',
        card: {
          animal: 'Goat',
          title: 'A leaking water skin',
          text: 'Keepers check a goat-hide water skin along its stitched seams, work oil or wax into them, and test with water before a journey.',
        },
      },
      {
        id: 'sail',
        title: 'Rig the sail',
        placeholder: 'mast',
        tools: ['lashing cord', 'halyard', 'sheet rope'],
        grownUp: 'A grown-up helps lift the yard. It is long and heavy.',
        steps: [
          step('lay_out', 'drag', 'Lay the sail out along the yard', 'hands', 'Spread the sail along the long spar first.'),
          step('lash', 'hold', 'Lash the sail to the yard', 'lashing cord', 'Tie the sail on while the yard is down.'),
          step('tie_halyard', 'drag', 'Tie the halyard to the yard', 'halyard', 'The halyard is the rope that lifts it.'),
          step('hoist', 'hold', 'Hoist the yard up the mast', 'halyard', 'Now pull it up.'),
          step('make_fast', 'tap', 'Tie off the halyard', 'halyard', 'Fix the rope so the yard stays up.'),
          step('sheet', 'hold', 'Set the tension on the sheet', 'sheet rope', 'The sheet controls the bottom corner of the sail.'),
          step('trim', 'tap', 'Check the sail shape in the wind', 'hands', 'Look up: a full, smooth sail is trimmed right.'),
        ],
        failures: [
          fail('hoist', 'lash', 'The sail would blow away. Lash it to the yard first.'),
          fail('hoist', 'tie_halyard', 'There is no rope to lift it with yet. Tie the halyard.'),
        ],
        concept: 'A lateen sail hangs from a slanted yard. Tension and alignment give it a curved shape that pulls the boat.',
        card: {
          animal: 'Camel',
          title: 'Loading a camel tent',
          text: 'Herding families lay a tent cloth out, tie it to its poles, then raise it and pull each rope until the cloth sits tight and even.',
        },
      },
      {
        id: 'hull_patch',
        title: 'Patch a hull puncture',
        placeholder: 'plank',
        tools: ['sandpaper', 'saw', 'glue', 'clamps', 'bucket'],
        grownUp: 'A grown-up does the sawing and the gluing.',
        steps: [
          step('haul_out', 'drag', 'Haul the boat out and dry the spot', 'hands', 'You cannot glue a wet hull that is still afloat.'),
          step('clean', 'hold', 'Sand the damage clean', 'sandpaper', 'Cut back to sound, clean wood.'),
          step('cut_patch', 'drag', 'Cut a patch a little bigger than the hole', 'saw', 'The patch must overlap good wood.'),
          step('glue', 'drag', 'Glue the patch over the hole', 'glue', 'Fix the patch in place.'),
          step('clamp', 'hold', 'Clamp it and wait', 'clamps', 'Clamps hold it tight while the glue sets.'),
          step('seal_check', 'tap', 'Unclamp and check the seal with water', 'bucket', 'Test it before the boat goes back.'),
        ],
        failures: [
          fail('glue', 'clean', 'Glue will not hold to a dirty hull. Sand it clean first.'),
          fail('seal_check', 'clamp', 'Clamp it and let the glue set before testing.'),
        ],
        concept: 'A patch must be bigger than the hole and bonded to clean, sound material. The same rule patches a tire tube.',
        card: {
          animal: 'Camel',
          title: 'Patching a camel saddle',
          text: 'A torn saddle pad is cleaned and patched with a piece bigger than the tear, stitched tight, and checked so nothing rubs the camel.',
        },
      },
    ]),
  },

  motorboat: {
    id: 'motorboat',
    name: 'Motorized boat',
    sceneName: 'Reef-side Dock',
    region: 'swahili_coast',
    rigs: rigsFor('motorboat', 'swahili_coast', null, [
      {
        id: 'outboard',
        title: 'Mount the outboard motor',
        placeholder: 'frame',
        tools: ['clamp screws', 'safety rope', 'fuel line'],
        grownUp: 'Grown-ups lift the motor. It is heavy and the fuel burns.',
        steps: [
          step('fuel_off', 'tap', 'Engine off and no flames nearby', 'hands', 'Engine off and nothing burning before fuel work.'),
          step('seat_motor', 'drag', 'Set the motor on the middle of the transom', 'hands', 'Centre the weight on the back board.'),
          step('clamp', 'hold', 'Tighten both clamp screws', 'clamp screws', 'Clamp it firmly, both sides.'),
          step('safety_line', 'drag', 'Tie the safety rope', 'safety rope', 'A spare rope catches the motor if a clamp slips.'),
          step('fuel_line', 'drag', 'Connect the fuel line', 'fuel line', 'Now the fuel can be joined.'),
          step('leak_check', 'tap', 'Squeeze the bulb and look for leaks', 'hands', 'Look for drips before starting.'),
          step('test', 'hold', 'Test with the propeller in the water', 'hands', 'An outboard needs water to cool it. Test it in the water.'),
        ],
        failures: [
          fail('fuel_line', 'clamp', 'The motor could shift and pull the line. Clamp it first.'),
          fail('test', 'leak_check', 'Check for fuel leaks before you start it.'),
        ],
        concept: 'Where weight sits changes how a boat floats. Centre the motor, clamp it tight, and keep a safety rope on.',
        card: {
          animal: 'Cattle',
          title: 'Fitting a yoke',
          text: 'A farmer sets a yoke square across an ox and fastens both sides, so the pull is even and nothing slides off.',
        },
      },
      {
        id: 'propeller',
        title: 'Replace the propeller',
        placeholder: 'wheel',
        tools: ['pliers', 'wood block', 'prop wrench', 'new cotter pin', 'grease'],
        grownUp: 'A grown-up takes out the engine key first. Blades are sharp.',
        steps: [
          step('key_out', 'tap', 'Engine off and safety key out', 'hands', 'The engine must not be able to start.'),
          step('pull_pin', 'drag', 'Pull out the cotter pin', 'pliers', 'The pin locks the nut. It comes out first.'),
          step('remove_nut', 'hold', 'Block the blade and undo the nut', 'prop wrench', 'Hold the prop still and take the nut off.'),
          step('old_off', 'drag', 'Slide off the old propeller', 'hands', 'Take the damaged prop off.'),
          step('grease', 'hold', 'Grease the shaft', 'grease', 'Grease stops the new prop from sticking.'),
          step('new_on', 'drag', 'Fit the new propeller with the right pitch', 'hands', 'Slide on the matching prop.'),
          step('torque_nut', 'hold', 'Tighten the nut to the right torque', 'prop wrench', 'Tight, to the figure in the manual.'),
          step('new_pin', 'drag', 'Fit a new cotter pin and bend it', 'new cotter pin', 'Lock the nut with a new pin.'),
        ],
        failures: [
          fail('remove_nut', 'pull_pin', 'The cotter pin still locks the nut. Pull the pin first.'),
          fail('pull_pin', 'key_out', 'Key out first, so the blades cannot turn.'),
          fail('new_pin', 'torque_nut', 'Tighten the nut before you pin it.'),
        ],
        concept: 'The pitch is how far a propeller screws forward in one turn. The nut holds it on, and the pin holds the nut.',
        card: {
          animal: 'Duck',
          title: 'Paddle feet',
          text: 'Duck keepers check webbed feet for cuts, because a duck pushes on the water with them as a propeller does.',
        },
      },
      {
        id: 'fuel_service',
        title: 'Service the fuel system',
        placeholder: 'box',
        tools: ['rag and tray', 'wrench', 'new fuel filter'],
        grownUp: 'Grown-up job with you helping: fuel burns and its fumes are harmful.',
        steps: [
          step('engine_off', 'tap', 'Engine off, no flame, air flowing', 'hands', 'Engine off and no flame before any fuel work.'),
          step('close_fuel', 'tap', 'Close the fuel tap', 'hands', 'Stop the fuel before opening the line.'),
          step('tray', 'drag', 'Put a tray and rag under the filter', 'rag and tray', 'Catch drips before they happen.'),
          step('old_filter', 'drag', 'Remove the old filter', 'wrench', 'Take the dirty filter out.'),
          step('new_filter', 'drag', 'Fit the new filter the right way round', 'new fuel filter', 'The arrow on the filter points toward the engine.'),
          step('leak_check', 'tap', 'Open the tap and check for leaks', 'rag and tray', 'Open the fuel and look at every joint.'),
          step('prime', 'hold', 'Squeeze the primer bulb until firm', 'hands', 'Fill the filter with fuel.'),
          step('test', 'hold', 'Start and test in the water', 'hands', 'Run it and watch once more.'),
        ],
        failures: [
          fail('old_filter', 'close_fuel', 'Fuel would pour out. Close the tap first.'),
          fail('test', 'leak_check', 'Never start an engine with an unchecked fuel joint.'),
        ],
        concept: 'A filter catches dirt and water before they reach the engine. Every joint you open has to be checked for leaks.',
        card: {
          animal: 'Cattle',
          title: 'A clean water trough',
          text: 'Keepers scrub the trough and strain out dirt, because what goes into an animal matters as much as what goes into an engine.',
        },
      },
    ]),
  },

  airplane: {
    id: 'airplane',
    name: 'Airplane',
    sceneName: 'Highland Hangar',
    region: 'yunnan',
    rigs: rigsFor('airplane', 'yunnan', null, [
      {
        id: 'tire_brake',
        title: 'Replace a tire and check the brake',
        placeholder: 'wheel',
        tools: ['chocks', 'jack', 'valve tool', 'torque wrench', 'air pump'],
        grownUp: 'A licensed mechanic does this on a real airplane. Grown-ups work the jack.',
        steps: [
          step('chock', 'drag', 'Chock the other wheels', 'chocks', 'Stop the airplane rolling before you lift it.'),
          step('jack', 'hold', 'Jack up the gear', 'jack', 'Raise the wheel off the floor.'),
          step('deflate', 'hold', 'Let all the air out of the old tire', 'valve tool', 'Empty the tire before you undo the wheel.'),
          step('wheel_off', 'drag', 'Undo the axle nut and pull the wheel', 'torque wrench', 'Take the wheel off.'),
          step('check_brake', 'tap', 'Check the brake pad', 'hands', 'With the wheel off you can see the brake.'),
          step('new_tire', 'drag', 'Fit the wheel with its new tire', 'hands', 'Put the new tire on.'),
          step('torque_axle', 'hold', 'Torque the axle nut and lock it', 'torque wrench', 'Tighten it to the figure in the manual.'),
          step('inflate', 'hold', 'Inflate to the marked pressure', 'air pump', 'Fill the tire.'),
          step('lower', 'drag', 'Lower the jack and remove chocks', 'jack', 'Down she comes, then the chocks.'),
        ],
        failures: [
          fail('jack', 'chock', 'The airplane could roll off the jack. Chock the other wheels first.'),
          fail('wheel_off', 'deflate', 'A full tire can burst apart. Let the air out first.'),
          fail('lower', 'torque_axle', 'The axle nut is not tight yet.'),
        ],
        concept: 'Safety is a sequence: chock, jack, empty the tire, then work. Torque means a nut is tight enough and no tighter.',
        card: {
          animal: 'Yak',
          title: 'Checking a hoof',
          text: 'Before lifting a yak hoof to look at it, the herder ties and steadies the animal. Make it safe first, then look closely.',
        },
      },
      {
        id: 'wing_patch',
        title: 'Inspect and patch the wing fabric',
        placeholder: 'wing',
        tools: ['soft brush', 'cleaner', 'fabric patch', 'fabric cement', 'iron'],
        grownUp: 'A licensed mechanic signs off real aircraft repairs. A grown-up uses the iron.',
        steps: [
          step('inspect', 'tap', 'Find the tear', 'hands', 'Look the whole panel over.'),
          step('clean', 'hold', 'Clean around the tear', 'cleaner', 'Cement needs clean fabric.'),
          step('cut_patch', 'drag', 'Cut a patch with rounded corners', 'fabric patch', 'Make it overlap the tear all round.'),
          step('cement', 'drag', 'Brush on cement and lay the patch', 'fabric cement', 'Stick the patch down.'),
          step('smooth', 'hold', 'Smooth out the bubbles', 'soft brush', 'Press from the middle outward.'),
          step('shrink', 'drag', 'Warm it so it pulls tight', 'iron', 'Gentle heat tightens the fabric.'),
          step('tension', 'tap', 'Tap the panel to check it', 'hands', 'It should feel as tight as the fabric around it.'),
        ],
        failures: [
          fail('cement', 'clean', 'Clean the fabric first or the patch will lift in flight.'),
          fail('shrink', 'cement', 'There is no patch on it yet.'),
        ],
        concept: 'Wing fabric carries the air load while it is tight. A patch must overlap, bond and match that tension, much like the dhow hull patch.',
        card: {
          animal: 'Water buffalo',
          title: 'Mending a shade cloth',
          text: 'Farmers patch a torn shelter cloth with a piece bigger than the hole and pull it tight, so wind cannot catch an edge.',
        },
      },
      {
        id: 'oil_change',
        title: 'Change the engine oil and filter',
        placeholder: 'reservoir',
        tools: ['screwdriver', 'drain pan', 'wrench', 'new filter', 'oil'],
        grownUp: 'A grown-up mechanic leads. Warm oil burns, and used oil is not for skin.',
        steps: [
          step('off_cool', 'hold', 'Switches off and engine cooled', 'hands', 'Make sure the engine cannot start and is not hot.'),
          step('open_cowl', 'drag', 'Open the cowling', 'screwdriver', 'Open the engine cover.'),
          step('drain', 'drag', 'Set the pan and open the drain', 'drain pan', 'Let the old oil out into the pan.'),
          step('close_drain', 'tap', 'Close and tighten the drain', 'wrench', 'Close the drain before anything goes in.'),
          step('swap_filter', 'drag', 'Change the oil filter', 'new filter', 'Old filter off, new one on.'),
          step('refill', 'hold', 'Pour in fresh oil', 'oil', 'Fill it with the right oil.'),
          step('check_level', 'tap', 'Check the level on the dipstick', 'hands', 'Measure, do not guess.'),
          step('close_cowl', 'drag', 'Check for drips and close the cowling', 'screwdriver', 'Look for leaks and close up.'),
        ],
        failures: [
          fail('open_cowl', 'off_cool', 'Switches off and let it cool first.'),
          fail('refill', 'close_drain', 'The drain is open: the new oil would run straight out.'),
        ],
        concept: 'Oil keeps metal parts from rubbing and the filter holds the bits they shed. Drain, replace, refill, check.',
        card: {
          animal: 'Pig',
          title: 'Fresh bedding',
          text: 'Keepers clear out all the old bedding before laying new, then look the pen over. Old out first, fresh in, then check.',
        },
      },
    ]),
  },

  spaceship: {
    id: 'spaceship',
    name: 'Spaceship',
    sceneName: 'Launch-pad Assembly Bay',
    region: 'space',
    rigs: rigsFor('spaceship', 'space', null, [
      {
        id: 'heat_tile',
        title: 'Install a heat shield tile',
        placeholder: 'tile',
        tools: ['tile scanner', 'brush', 'star-glue (game part)', 'gap gauge'],
        steps: [
          step('inspect', 'tap', 'Scan the game tile for cracks', 'tile scanner', 'A cracked tile is no shield. Check it first.'),
          step('clean_slot', 'hold', 'Brush the empty slot', 'brush', 'The slot must be clean for the glue.'),
          step('glue', 'drag', 'Spread star-glue in the slot', 'star-glue (game part)', 'Put the glue in before the tile.'),
          step('seat', 'drag', 'Seat the tile in the slot', 'hands', 'Set the tile in.'),
          step('press', 'hold', 'Press and hold it', 'hands', 'Hold it while the glue grabs.'),
          step('gap', 'tap', 'Measure the gap all round', 'gap gauge', 'The gap must be just right on every side.'),
        ],
        failures: [
          fail('seat', 'inspect', 'Check the tile for cracks before you fit it.'),
          fail('seat', 'glue', 'No glue yet: the tile would fall off.'),
        ],
        concept: 'A heat shield is only as good as its weakest tile. These tiles and the star-glue are made-up game parts, not real handling instructions.',
        card: {
          animal: 'Bees',
          title: 'Every cell matters',
          text: 'A beekeeper checks comb cell by cell, because one gap lets in cold. A shield is checked tile by tile.',
        },
      },
      {
        id: 'propellant_line',
        title: 'Connect a propellant line',
        placeholder: 'chain',
        tools: ['game scanner', 'click wrench', 'leak sniffer'],
        steps: [
          step('tank_locked', 'tap', 'Lock the tank valve', 'hands', 'Lock the game tank before touching the line.'),
          step('inspect', 'tap', 'Inspect the glow-fitting', 'game scanner', 'Look for dirt or scratches on the fitting.'),
          step('align', 'drag', 'Line up the glow-line with the port', 'hands', 'Line it up straight.'),
          step('thread', 'drag', 'Turn the nut on by hand', 'hands', 'Start it by hand so it does not cross-thread.'),
          step('torque', 'hold', 'Tighten until the wrench clicks', 'click wrench', 'Tighten to the click and stop.'),
          step('leak_check', 'hold', 'Sniff for leaks', 'leak sniffer', 'Check before anything flows.'),
          step('open', 'tap', 'Unlock the tank valve', 'hands', 'Only now may it flow.'),
        ],
        failures: [
          fail('torque', 'thread', 'Start the nut by hand before using the wrench.'),
          fail('open', 'leak_check', 'Never let it flow before the leak check.'),
        ],
        concept: 'Right torque, then a leak check, then flow. This line and fitting are made-up game parts, not real handling instructions.',
        card: {
          animal: 'Goat',
          title: 'A kid and its bottle',
          text: 'Before feeding, a keeper screws the teat on and tips the bottle to look for drips. Fit, check, then let it flow.',
        },
      },
      {
        id: 'life_support',
        title: 'Assemble a life-support cartridge',
        placeholder: 'box',
        tools: ['gloves', 'bubble filter (game part)', 'seal ring'],
        steps: [
          step('gloves', 'tap', 'Put on clean gloves', 'gloves', 'Clean hands for air that people breathe.'),
          step('check_housing', 'tap', 'Look inside the empty housing', 'hands', 'Make sure nothing is inside.'),
          step('filter', 'drag', 'Slide in the bubble filter', 'bubble filter (game part)', 'The filter goes inside first.'),
          step('seal_ring', 'drag', 'Lay the seal ring flat', 'seal ring', 'The ring stops air sneaking round the filter.'),
          step('close', 'hold', 'Twist the lid closed', 'hands', 'Close it over the seal.'),
          step('connect', 'drag', 'Plug the cartridge into the air loop', 'hands', 'Join it to the ship.'),
          step('test', 'hold', 'Run the fan and read the light', 'hands', 'Test that clean air comes through.'),
        ],
        failures: [
          fail('close', 'seal_ring', 'Fit the seal ring first or air will leak past.'),
          fail('test', 'connect', 'It is not plugged into the air loop yet.'),
        ],
        concept: 'A filter only cleans the air that is forced through it, so the seal matters as much as the filter. These are made-up game parts.',
        card: {
          animal: 'Cow',
          title: 'Tiny helpers in the gut',
          text: 'A cow keeps helpful microbes in its stomach and keepers change its food slowly to look after them. Jamilla studies tiny helpers like these.',
        },
      },
    ]),
  },
};

export const REPAIR_BUILD_IDS = Object.keys(REPAIR_BUILDS);

export default REPAIR_BUILDS;
