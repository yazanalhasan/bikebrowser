/**
 * Repair and build rigs: three hands-on stations per build.
 *
 * Source: DEMO-RIGS-SPEC-20261225.md (lead notes override the body).
 * Pure data, no imports. The rules that read it are in
 * systems/repairRigEngine.js; the scene that plays it is
 * scenes/RepairRigScene.js. How to add a build: docs/repair-rigs.md.
 *
 * All child-facing text (goal, step labels, hints, concept, card) is the
 * fact-checked text in docs/demo-rigs/TEXT.md, word for word; a test
 * compares them. Change the doc first.
 *
 * A rig:
 *   { id, title, placeholder, tools[], note, goal, steps[],
 *     concept, unlock, card: { animal, title, text } }
 * A step:
 *   { id, label, action: 'tap'|'drag'|'hold', tool, hint }
 *   `label` is what the child does. `hint` is shown when it is the step
 *   that should have come next.
 * A step tried early shows the hint of the first missing step.
 *
 * The order of `steps` is the one right order.
 */

const step = (id, action, label, tool, hint) => ({ id, action, label, tool, hint });

/** Shown on every rig: the made-up ones, and the rest. */
export const GAME_NOTE = 'Make-believe parts. Not for real machines.';
export const REAL_NOTE = 'Real machines need a grown-up.';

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
        note: REAL_NOTE,
        goal: 'Fix the flat so the bike can roll again.',
        steps: [
          step('remove_wheel', 'drag', 'Take the wheel off the bike.', 'wrench', 'The wheel is still on the bike. Take it off first.'),
          step('deflate', 'hold', 'Let all the air out of the tube.', 'hands', 'There is still air inside. Press the valve and let it out.'),
          step('lift_tire', 'drag', 'Lift one side of the tire off the rim with a tire lever.', 'tire levers', 'The tire is still holding the tube in. Lift one edge first.'),
          step('pull_tube', 'drag', 'Pull the tube out. Start across from the valve.', 'hands', 'The tube is still hiding in the tire. Pull it out.'),
          step('find_hole', 'tap', 'Pump a little air into the tube. Find the hole.', 'pump', 'You cannot patch a hole you have not found. Listen for the hiss.'),
          step('clear_tire', 'tap', 'Look inside the tire. Take out the thorn or glass.', 'hands', 'Something sharp may still be in the tire. It would poke a new hole!'),
          step('rough_clean', 'hold', 'Rub the spot gently to make it rough. Wipe it clean and let it dry.', 'patch kit', 'The patch will not stick to a dirty, shiny spot.'),
          step('glue', 'hold', 'Spread a thin layer of glue. Wait until it is not wet.', 'patch kit', 'Glue first, then wait. Wet glue lets the patch slide.'),
          step('patch', 'drag', 'Put the patch over the hole and press hard.', 'patch kit', 'The hole is still open. Patch it.'),
          step('refit_tire', 'drag', 'Put one side of the tire on the rim, tuck in the tube, then put on the other side.', 'hands', 'The tube is still outside. Tuck it back in the tire.'),
          step('inflate', 'hold', 'Pump up the tire. Check that it sits evenly all around.', 'pump', 'No air yet! A flat tire cannot roll.'),
          step('refit_wheel', 'drag', 'Put the wheel back on the bike.', 'wrench', 'The bike needs its wheel back.'),
        ],
        concept: 'Find the cause before you fix the hole.',
        card: {
          animal: 'Dog',
          title: 'Paws need checking too',
          text: 'A dog walks on soft pads. A thorn or glass can cut one. Jamilla looks at each paw after a walk. A cut needs a grown-up, and maybe a vet. Same idea: Check the tire and check the paw: find what hurt it.',
        },
      },
      {
        id: 'brakes',
        title: 'Adjust the brakes',
        placeholder: 'brake',
        tools: ['hex key', 'screwdriver'],
        note: REAL_NOTE,
        goal: 'Make both brake pads squeeze the rim the same way.',
        steps: [
          step('check_wheel', 'tap', 'Check that the wheel sits straight in the frame.', 'hands', 'A crooked wheel makes good brakes look bad. Check the wheel first.'),
          step('aim_pads', 'drag', 'Aim each pad at the rim, not at the tire.', 'hex key', 'A pad that rubs the tire can wear a hole in it.'),
          step('tighten_cable', 'hold', 'Pull the cable snug and tighten the small bolt that holds it.', 'hex key', 'The cable is loose, so the lever has nothing to pull.'),
          step('center_pads', 'hold', 'Turn the little screws until both pads sit the same distance from the rim.', 'screwdriver', 'One pad is closer than the other. Even them up.'),
          step('test_lever', 'hold', 'Squeeze the lever hard. Check that the wheel stops and then spins free.', 'hands', 'Do not ride until you have tested the brake.'),
        ],
        concept: 'Even on both sides means a fair squeeze.',
        card: {
          animal: 'Roadrunner',
          title: 'A tail that steers',
          text: 'A roadrunner is a fast desert bird. Its long tail works like a rudder while it runs. Jamilla says a fast body needs good control. Same idea: Speed is only safe when you can control it.',
        },
      },
      {
        id: 'true_wheel',
        title: 'True a wheel',
        placeholder: 'spokes',
        tools: ['wheel stand', 'marker', 'spoke wrench'],
        note: REAL_NOTE,
        goal: 'Make the wobbly wheel spin straight.',
        steps: [
          step('spin', 'drag', 'Put the wheel in the stand and give it a spin.', 'wheel stand', 'Watch it spin first. You need to see the wobble.'),
          step('mark', 'drag', 'Move the marker close until the rim just touches it. That is the worst bump.', 'marker', 'Find the bump before you turn anything.'),
          step('find_spoke', 'tap', 'Pick the spoke at the bump that pulls toward the other side.', 'hands', 'That spoke pulls the wrong way. Choose one from the other side.'),
          step('turn_nipple', 'hold', 'Tighten it a quarter turn.', 'spoke wrench', 'Small turns! A big turn makes a new wobble.'),
          step('spin_again', 'tap', 'Spin again and check. Repeat until the wheel runs straight.', 'hands', 'Check your work. Spin the wheel.'),
        ],
        concept: 'Small changes, then check again.',
        card: {
          animal: 'Horse',
          title: 'Level hooves',
          text: 'Horse hooves keep growing. A farrier trims them a little at a time so the horse stands balanced. Jamilla watches the farrier check, trim a bit, and check again. Same idea: Wheel or hoof: a little change, then look again.',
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
        placeholder: 'cradle',
        tools: ['pack key'],
        note: REAL_NOTE,
        goal: 'Put a charged battery in the bike.',
        steps: [
          step('switch_off', 'tap', 'Turn the bike off. Ask a grown-up to help.', 'hands', 'Power is still on! Switch off first.'),
          step('unplug', 'drag', 'Unplug the battery wires.', 'hands', 'The wires still hold the battery. Unplug them.'),
          step('remove_pack', 'drag', 'Unlock the old battery and slide it out.', 'pack key', 'The old battery is still in the cradle.'),
          step('check_new', 'tap', 'Check the new battery. It must be the right kind, with no cracks or dents.', 'hands', 'Look before you load. A hurt battery goes to a grown-up.'),
          step('seat_pack', 'drag', 'Slide the new battery in until it clicks. Lock it and give it a tug.', 'pack key', 'Not locked in! A loose battery can fall out.'),
          step('plug_in', 'drag', 'Plug the wires back: plus to plus, minus to minus.', 'hands', 'Match the signs. Plus goes to plus, minus goes to minus.'),
          step('test', 'tap', 'Turn the bike on and check the battery light.', 'hands', 'Test it before you ride.'),
        ],
        concept: 'Power off first. Match the plugs. Make sure it is seated.',
        card: {
          animal: 'Guinea pig',
          title: 'Fresh food every day',
          text: 'Guinea pigs live with many families in the Andes. They cannot make their own vitamin C. Jamilla gives them fresh food with vitamin C every day. Same idea: Some things must be topped up. A battery needs a charge, and a guinea pig needs fresh food.',
        },
      },
      {
        id: 'cargo_rack',
        title: 'Install a cargo rack',
        placeholder: 'rack',
        tools: ['hex key', 'test bag'],
        note: REAL_NOTE,
        goal: 'Add a rack so the bike can carry things.',
        steps: [
          step('align', 'drag', 'Hold the rack over the holes on the frame. Line them up.', 'hands', 'The bolts have nowhere to go. Line up the holes.'),
          step('start_bolts', 'drag', 'Start every bolt by hand. Leave them all loose.', 'hands', 'Do not tighten yet. Get all the bolts started first.'),
          step('level', 'tap', 'Make the top of the rack flat.', 'hands', 'A tilted rack lets bags slide. Level it now, while bolts are loose.'),
          step('tighten', 'hold', 'Tighten the bolts in the order 1, 2, 3, 4 on the rig card. Snug, not too hard.', 'hex key', 'Follow the numbers. A loose bolt can shake out.'),
          step('load_check', 'drag', 'Put a test bag on. Stay under the weight on the rack label.', 'test bag', 'Check the load label before you carry things.'),
          step('wiggle', 'hold', 'Wiggle the rack. Check every bolt again.', 'hex key', 'Test it. Nothing should rattle.'),
        ],
        concept: 'Line up, start all bolts, tighten, then test the load.',
        card: {
          animal: 'Llama',
          title: 'The llama\'s load',
          text: 'A llama can carry about a quarter to a third of its own weight on a short walk. Jamilla checks the load before the llama sets off. Same idea: A rack and a llama both have a limit.',
        },
      },
      {
        id: 'brake_cable',
        title: 'Replace the brake cable',
        placeholder: 'cable_board',
        tools: ['hex key', 'cable cutter'],
        note: REAL_NOTE,
        goal: 'Swap the worn cable for a new one.',
        steps: [
          step('loosen', 'hold', 'Turn the bike off. Loosen the bolt that holds the old cable.', 'hex key', 'The old cable is still clamped. Loosen the bolt.'),
          step('remove_old', 'drag', 'Pull the old cable out. Check the outer tube for cracks.', 'hands', 'Take the old cable out first.'),
          step('thread_new', 'drag', 'Push the new cable through the tube.', 'hands', 'The tube is empty. Thread the new cable.'),
          step('hook_lever', 'tap', 'Hook the cable end into the brake lever.', 'hands', 'The cable end is not in the lever, so it cannot be pulled.'),
          step('clamp', 'hold', 'Pull the other end snug and tighten the bolt.', 'hex key', 'A loose end will slip when you brake.'),
          step('squeeze', 'hold', 'Squeeze the lever hard a few times. Fix the slack if it moved.', 'hands', 'Test the grip before you trust it.'),
          step('trim', 'tap', 'Trim the extra wire and put a cap on the end. Test with a grown-up.', 'cable cutter', 'Cap the end so it does not fray or poke you.'),
        ],
        concept: 'A worn part can be replaced. Always test a brake.',
        card: {
          animal: 'Vicuña',
          title: 'Teeth that keep growing',
          text: 'A vicuña is a wild Andean cousin of the alpaca. It uses its front teeth to eat. Its bottom front teeth keep growing all its life. Same idea: Parts that get used a lot can wear. You swap the cable, and the vicuña\'s tooth keeps growing.',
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
        title: 'Clean or swap the air filter',
        placeholder: 'airbox',
        tools: ['screwdriver'],
        note: REAL_NOTE,
        goal: 'Let the engine breathe clean air.',
        steps: [
          step('engine_off', 'tap', 'Turn the engine off and let it cool.', 'hands', 'Never work on a running or hot engine.'),
          step('open_cover', 'drag', 'Take off the screws and open the air box cover.', 'screwdriver', 'The filter is shut inside the box.'),
          step('remove_filter', 'drag', 'Take out the old filter.', 'hands', 'The old filter is still in there.'),
          step('check_filter', 'tap', 'Hold it to the light. Dirty or torn paper filters get swapped.', 'hands', 'Look at it first. Then choose: keep or swap.'),
          step('seat_filter', 'drag', 'Put in the clean or new filter. Make sure the soft edge sits flat.', 'hands', 'A gap lets dirt sneak past the filter.'),
          step('close_cover', 'drag', 'Close the cover and tighten the screws.', 'screwdriver', 'An open box lets in dust.'),
        ],
        concept: 'Engines need air, and the air must be clean. The seal matters.',
        card: {
          animal: 'Horse',
          title: 'A nose that filters',
          text: 'A horse breathes through its nose. Hairs inside the nose help catch dust before it goes deeper. Jamilla keeps the stable from getting too dusty. Same idea: Horse or motorcycle: clean air in.',
        },
      },
      {
        id: 'chain_tension',
        title: 'Adjust the chain',
        placeholder: 'chain',
        tools: ['rear stand', 'axle wrench', 'ruler'],
        note: REAL_NOTE,
        goal: 'Make the chain not too loose and not too tight.',
        steps: [
          step('stand', 'drag', 'Turn the engine off. Put the bike on its stand in neutral.', 'rear stand', 'The wheel must be free and the engine off.'),
          step('measure', 'tap', 'Turn the wheel to the tightest spot and measure the droop.', 'ruler', 'Measure first. You need to know what to fix.'),
          step('loosen', 'hold', 'Loosen the big axle nut and the lock nuts.', 'axle wrench', 'The wheel is still clamped tight. Loosen the nuts.'),
          step('adjust', 'hold', 'Turn both adjusters by the same amount.', 'axle wrench', 'Both sides must move the same, or the wheel goes crooked.'),
          step('check_marks', 'tap', 'Check that the marks on both sides match.', 'hands', 'Look at the marks before you lock the wheel.'),
          step('tighten', 'hold', 'Tighten the lock nuts and axle nut. A grown-up checks them.', 'axle wrench', 'A loose wheel is very unsafe. Tighten it.'),
          step('check_slack', 'tap', 'Measure the droop again.', 'ruler', 'Check your work.'),
        ],
        concept: 'Just right: not too tight, not too loose.',
        card: {
          animal: 'Horse',
          title: 'A strap that is just right',
          text: 'A horse strap called a girth holds the saddle. Too tight or too loose can make sore spots. Jamilla checks it before a ride. Same idea: Chain or girth: find the just-right fit.',
        },
      },
      {
        id: 'bleed_brakes',
        title: 'Bleed the brakes',
        placeholder: 'reservoir',
        tools: ['brake fluid', 'clear tube', 'small wrench'],
        note: REAL_NOTE,
        goal: 'Get the air bubbles out so the brake feels firm.',
        steps: [
          step('prepare', 'tap', 'Ask a grown-up. Cover the paint and wear eye covers. Brake fluid is not for skin or eyes.', 'hands', 'Safety first: grown-up, eye covers, cloth.'),
          step('fill', 'drag', 'Open the fluid cup and fill it to the line.', 'brake fluid', 'If the cup runs dry, more air gets in.'),
          step('fit_tube', 'drag', 'Put a clear tube on the bleeder and into a jar.', 'clear tube', 'The old fluid needs somewhere to go.'),
          step('hold_lever', 'hold', 'Squeeze the brake lever and HOLD it.', 'hands', 'Squeeze and hold before you open the bleeder.'),
          step('open_bleeder', 'tap', 'Open the bleeder a little. Watch the bubbles.', 'small wrench', 'The bleeder is shut, so the air cannot get out.'),
          step('close_bleeder', 'tap', 'Close the bleeder.', 'small wrench', 'Close it now! Letting go while it is open pulls air back in.'),
          step('release_lever', 'tap', 'Let go of the lever.', 'hands', 'Let go only after the bleeder is closed.'),
          step('repeat', 'hold', 'Top up the cup. Do steps 4 to 7 until no bubbles come out.', 'brake fluid', 'Keep the cup full and keep going while you see bubbles.'),
          step('test', 'hold', 'Close the cup. Squeeze: the lever should feel firm.', 'hands', 'Test the brake before anyone rides.'),
        ],
        concept: 'Air squishes. Fluid pushes. No bubbles means a firm brake.',
        card: {
          animal: 'Sheep and goats',
          title: 'Trapped gas in a tummy',
          text: 'Sheep and goats make gas in a big stomach part, and they burp it out. If the gas gets stuck, it is called bloat. It is an emergency: Jamilla calls a grown-up and a vet fast. Same idea: Gas in the wrong place causes trouble in a brake and in a goat.',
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
        title: 'Fill and bleed the cooling system',
        placeholder: 'radiator',
        tools: ['coolant', 'small wrench'],
        note: REAL_NOTE,
        goal: 'Fill the radiator and let the air out.',
        steps: [
          step('wait_cool', 'hold', 'Wait until the engine is cool. Ask a grown-up.', 'hands', 'STOP! A hot radiator can spray and burn you.'),
          step('open_cap', 'drag', 'A grown-up opens the cap slowly.', 'hands', 'The cap is still on. Nothing can go in.'),
          step('pour', 'hold', 'Pour coolant in slowly up to the line. Coolant is not for drinking.', 'coolant', 'The radiator is not full yet.'),
          step('bleed', 'tap', 'Open the bleed screw. Close it when the bubbles stop.', 'small wrench', 'Air is trapped inside. Let it out.'),
          step('warm_up', 'hold', 'A grown-up runs the engine outdoors with the heater on.', 'hands', 'Warm it up so hidden bubbles can move.'),
          step('top_up', 'tap', 'Watch the level and top it up.', 'coolant', 'The level can drop when bubbles come out. Check it.'),
          step('cool_check', 'hold', 'Turn off, let it cool, and check the cap and level once more.', 'hands', 'Finish with the engine off and the cap tight.'),
        ],
        concept: 'Trapped air can make an engine overheat.',
        card: {
          animal: 'Goat',
          title: 'Panting goats',
          text: 'Goats can get too hot. Hard panting with an open mouth is a danger sign. Jamilla gives shade and clean water and tells a grown-up. Same idea: Engines and goats both need help to stay cool.',
        },
      },
      {
        id: 'brake_pads',
        title: 'Replace the brake pads',
        placeholder: 'caliper',
        tools: ['wheel chocks', 'jack and stands', 'lug wrench', 'socket wrench', 'piston tool'],
        note: REAL_NOTE,
        goal: 'Swap thin brake pads for new ones.',
        steps: [
          step('secure', 'drag', 'Ask a grown-up. Park flat and block the wheels so the car cannot roll.', 'wheel chocks', 'The car could roll. Block the wheels first.'),
          step('lift', 'hold', 'A grown-up lifts the car and sets it on stands.', 'jack and stands', 'Never work under or beside a car held only by a jack.'),
          step('wheel_off', 'drag', 'Take off the wheel.', 'lug wrench', 'The wheel hides the brake.'),
          step('caliper_off', 'drag', 'Take out the bolts and lift off the caliper. Hang it up.', 'socket wrench', 'Do not let the caliper dangle by its hose.'),
          step('old_pads', 'drag', 'Slide out the old pads.', 'hands', 'The thin old pads are still there.'),
          step('compress', 'hold', 'Push the piston back in.', 'piston tool', 'The new thick pads will not fit until the piston is back.'),
          step('new_pads', 'drag', 'Put in the new pads.', 'hands', 'No pads means no brakes.'),
          step('caliper_on', 'hold', 'Put the caliper back and tighten its bolts.', 'socket wrench', 'The caliper must be bolted on tight.'),
          step('wheel_on', 'hold', 'Put the wheel on, lower the car and tighten the wheel nuts.', 'lug wrench', 'Put the wheel back and make the nuts tight.'),
          step('pump', 'hold', 'Pump the brake pedal until it feels firm. Then a grown-up tests slowly.', 'hands', 'Pump first! The first push can go right to the floor.'),
        ],
        concept: 'Brakes wear out by rubbing. New pads must be pumped into place.',
        card: {
          animal: 'Goat',
          title: 'Rocks wear hooves',
          text: 'Goat hooves keep growing. Wild goats walk on rocks, which wear the hooves down. Farm goats may need a trim, so Jamilla checks their feet with a grown-up. Same idea: Rubbing wears things down, brake pads and hooves too.',
        },
      },
      {
        id: 'ev_conversion',
        title: 'Install the electric conversion kit',
        placeholder: 'ev_bay',
        tools: ['socket wrench', 'straps', 'cable clips'],
        note: GAME_NOTE,
        goal: 'Turn the car into an electric car with a game kit.',
        steps: [
          step('switch_off', 'tap', 'Ask a grown-up. Switch off and take out the key.', 'hands', 'Power must be off before any kit work.'),
          step('pull_plug', 'drag', 'Keep the big safety plug pulled out. The grown-up keeps it.', 'hands', 'While the plug is in, the wires could have power.'),
          step('mount_tray', 'drag', 'Bolt the battery tray into the car.', 'socket wrench', 'The battery needs a strong home first.'),
          step('seat_battery', 'drag', 'Put the battery box on the tray and strap it down.', 'straps', 'A loose box could slide. Strap it in.'),
          step('mount_controller', 'drag', 'Mount the controller box.', 'socket wrench', 'The wires need somewhere to plug in.'),
          step('route', 'drag', 'Route the orange game cables away from sharp edges and hot parts.', 'cable clips', 'A rubbed cable can break.'),
          step('plug_cables', 'drag', 'Plug the cables into the motor and controller. Match shapes and colors.', 'hands', 'Each plug has one matching home.'),
          step('safety_plug', 'drag', 'The grown-up puts in the safety plug LAST.', 'hands', 'Connect the power last, after everything else is checked.'),
          step('test', 'hold', 'Lift the drive wheels on stands. Switch on and test.', 'hands', 'Test with the wheels off the ground.'),
        ],
        concept: 'To change how a machine runs, build the new system and connect power last.',
        card: {
          animal: 'Lamb',
          title: 'A tummy that changes',
          text: 'A lamb is born with a rumen, a big stomach part, that is not ready yet. As the lamb starts eating solid food, the rumen grows and gets to work. Jamilla adds solid food with help from a grown-up. Same idea: The lamb changes how it gets energy, and so does the car.',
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
        tools: ['scraper', 'brush', 'cotton', 'caulking iron', 'seam putty'],
        note: REAL_NOTE,
        goal: 'Fill the gap between two planks so water stays out.',
        steps: [
          step('scrape', 'hold', 'Scrape the old filling out of the seam. Do not cut the wood.', 'scraper', 'Old crumbly filling is in the way.'),
          step('brush', 'hold', 'Brush the seam clean and let it dry.', 'brush', 'Dirt and damp stop a good seal.'),
          step('cotton', 'hold', 'Tap cotton into the seam until it fills about half.', 'caulking iron', 'The gap is open. Cotton goes in first.'),
          step('putty', 'drag', 'Fill the rest with seam putty.', 'seam putty', 'The cotton needs a cover to hold it in.'),
          step('smooth', 'drag', 'Smooth the top flat with the wood.', 'hands', 'Smooth the putty while it is soft.'),
          step('cure', 'hold', 'Wait for it to set before the boat goes in the water.', 'hands', 'Too soon! Wet putty can wash out.'),
        ],
        concept: 'Water finds every gap.',
        card: {
          animal: 'Camel',
          title: 'A nose that closes',
          text: 'A camel can shut its nostrils to keep sand out. Its long lashes help keep sand from its eyes too. Jamilla watches it on windy days. Same idea: A good seal keeps out what you do not want.',
        },
      },
      {
        id: 'sail',
        title: 'Rig the sail',
        placeholder: 'mast',
        tools: ['lashing cord', 'halyard', 'sheet rope'],
        note: REAL_NOTE,
        goal: 'Put up the big triangle sail and set it to catch the wind.',
        steps: [
          step('lay_out', 'drag', 'Lay the sail beside the long pole called the yard.', 'hands', 'Get the sail and yard side by side first.'),
          step('lash', 'hold', 'Tie the long edge of the sail to the yard.', 'lashing cord', 'The sail is not tied on. It would blow away.'),
          step('tie_halyard', 'drag', 'Tie the lifting rope, the halyard, to the yard.', 'halyard', 'Nothing can lift the yard yet.'),
          step('hoist', 'hold', 'Pull the halyard to lift the yard up the mast. Tie it off.', 'halyard', 'The sail is still on the deck.'),
          step('tack', 'drag', 'Tie down the front bottom corner, called the tack.', 'lashing cord', 'The front corner is flapping free.'),
          step('tie_sheet', 'drag', 'Tie a rope called the sheet to the back corner.', 'sheet rope', 'You cannot steer the sail without the sheet.'),
          step('trim', 'hold', 'Pull the sheet until the sail fills and stops flapping.', 'sheet rope', 'Trim last, when the sail is up.'),
        ],
        concept: 'A sail works when it is tight in the right places and lined up with the wind.',
        card: {
          animal: 'Camel',
          title: 'Wide feet on soft sand',
          text: 'A camel has two wide toes on each foot. The wide shape spreads its weight so it does not sink so easily. Jamilla compares its footprint with hers. Same idea: Shape matters: a wide sail catches wind, and a wide foot holds up on sand.',
        },
      },
      {
        id: 'hull_patch',
        title: 'Patch a hole in the hull',
        placeholder: 'hull_patch',
        tools: ['sandpaper', 'cloth', 'gloves and epoxy', 'board and clamps', 'bucket'],
        note: REAL_NOTE,
        goal: 'Close a hole so the boat stays dry.',
        steps: [
          step('haul_out', 'drag', 'Pull the boat onto land. Ask a grown-up.', 'hands', 'The hole is still under water. Get the boat out first.'),
          step('sand', 'hold', 'Sand around the hole until the paint is gone.', 'sandpaper', 'A patch cannot grip dirty paint.'),
          step('wipe', 'hold', 'Wipe off the dust and let the wood dry.', 'cloth', 'Wet, dusty wood will not stick well.'),
          step('wet_patch', 'drag', 'A grown-up wets the patch with glue called epoxy. Wear gloves.', 'gloves and epoxy', 'A dry patch will not stick.'),
          step('press', 'hold', 'Press the patch on from the middle out to the edges.', 'hands', 'The hole is still open.'),
          step('clamp', 'drag', 'Clamp a flat board over it.', 'board and clamps', 'The patch could slide or lift.'),
          step('cure', 'hold', 'Wait for the glue to set. Then take off the clamp.', 'hands', 'Too soon! Soft glue cannot hold.'),
          step('water_test', 'tap', 'Pour water on the patch and look inside for drips.', 'bucket', 'Test before you sail.'),
        ],
        concept: 'Clean, stick, press, wait, test.',
        card: {
          animal: 'Donkey',
          title: 'Mend the saddle',
          text: 'A pack donkey carries loads on a saddle. A broken saddle with a bump can press on one spot and make a sore. Jamilla checks the saddle and asks for it to be mended. Same idea: Fix a damaged spot before it causes more harm.',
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
        placeholder: 'outboard',
        tools: ['clamp screws', 'safety cable', 'fuel line'],
        note: REAL_NOTE,
        goal: 'Fix the motor to the back of the boat.',
        steps: [
          step('engine_off', 'tap', 'Engine off, no flames. A grown-up lifts the motor.', 'hands', 'Motors are heavy, and fuel can burn.'),
          step('seat_motor', 'drag', 'Set it in the middle of the back board, the transom.', 'hands', 'Off-center weight tips the boat to one side.'),
          step('clamp', 'hold', 'Tighten both clamp screws evenly.', 'clamp screws', 'A loose motor can fall off.'),
          step('safety_line', 'drag', 'Hook on the safety cable.', 'safety cable', 'Add the backup in case a clamp slips.'),
          step('fuel_line', 'drag', 'Plug in the fuel line. The arrow on the squeeze bulb points to the motor.', 'fuel line', 'The motor has no fuel line yet. Check the arrow.'),
          step('leak_check', 'hold', 'Squeeze the bulb until firm. Look for leaks.', 'hands', 'Check for drips before you start.'),
          step('test', 'hold', 'With the propeller in the water, a grown-up tests the motor.', 'hands', 'Test last, and never with anyone near the propeller.'),
        ],
        concept: 'Where you put weight matters, and clamps must be tight.',
        card: {
          animal: 'Donkey',
          title: 'A balanced load',
          text: 'A donkey\'s pack should sit evenly on both sides of its back. Jamilla checks both sides before the walk. Same idea: Boats and donkeys carry weight best when it is balanced.',
        },
      },
      {
        id: 'propeller',
        title: 'Replace the propeller',
        placeholder: 'propeller',
        tools: ['pliers', 'wood block', 'prop wrench', 'grease', 'new cotter pin'],
        note: REAL_NOTE,
        cardNumber: 7,
        goal: 'Take off the bent propeller and fit a good one.',
        steps: [
          step('engine_safe', 'tap', 'Engine off. Put it in neutral and take out the key.', 'hands', 'The propeller could spin. Make the engine safe first.'),
          step('pull_pin', 'drag', 'Straighten the cotter pin and pull it out.', 'pliers', 'The pin locks the nut. It comes out first.'),
          step('remove_nut', 'hold', 'Wedge a wood block by the blades. Unscrew the nut.', 'wood block', 'Use the block, not your hand, to stop the spin.'),
          step('old_off', 'drag', 'Slide off the old propeller.', 'hands', 'The old one is still on the shaft.'),
          step('grease', 'hold', 'Grease the shaft.', 'grease', 'A dry shaft can stick.'),
          step('washer', 'drag', 'Put on the thrust washer first.', 'hands', 'The washer goes on before the propeller.'),
          step('new_on', 'drag', 'Slide on a new propeller of the right size and pitch.', 'hands', 'Check the label. The wrong pitch makes the engine work badly.'),
          step('nut_on', 'hold', 'Add the washer and nut. Tighten to the card\'s number.', 'prop wrench', 'A loose nut lets the propeller come off.'),
          step('new_pin', 'drag', 'Put in a NEW cotter pin and bend its ends.', 'new cotter pin', 'Without the pin the nut can back off.'),
        ],
        concept: 'Pitch is how steeply the blades are tilted. Lock the nut.',
        card: {
          animal: 'Duck',
          title: 'Paddle feet',
          text: 'A duck has skin between its toes. It pushes its webbed feet back through the water, and that moves it forward. Same idea: Propeller and duck both push water back to go forward.',
        },
      },
      {
        id: 'fuel_service',
        title: 'Service the fuel system',
        placeholder: 'fuel_filter',
        tools: ['hose clamps', 'rag', 'new fuel filter'],
        note: REAL_NOTE,
        goal: 'Put in a clean fuel filter with no leaks.',
        steps: [
          step('engine_off', 'tap', 'Engine off. No flames or sparks. Fresh air. Ask a grown-up.', 'hands', 'Fuel can catch fire. Make it safe first.'),
          step('clamp_hose', 'drag', 'Clamp the fuel hose on both sides of the filter.', 'hose clamps', 'Without clamps, fuel will pour out.'),
          step('old_filter', 'drag', 'Put a rag under it and take off the old filter.', 'rag', 'The dirty filter is still in place.'),
          step('new_filter', 'drag', 'Fit the new filter with its arrow toward the fuel pump.', 'new fuel filter', 'Backward filters can block the fuel.'),
          step('rejoin', 'drag', 'Put the hoses back on and remove the clamps.', 'hose clamps', 'The hoses are not joined up yet.'),
          step('prime', 'hold', 'Squeeze the bulb to fill the line. Look at every joint for drips.', 'hands', 'Prime and check before you start.'),
          step('wipe_test', 'hold', 'Wipe up spills. A grown-up starts the motor to test.', 'rag', 'Clean up first, then test.'),
        ],
        concept: 'Clean fuel, joints that do not leak.',
        card: {
          animal: 'Donkey',
          title: 'Clean water for donkeys',
          text: 'Donkeys are fussy about water. They may refuse dirty water even when thirsty. Jamilla scrubs the trough and fills it fresh. Same idea: Engines and donkeys both need clean drink.',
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
        title: 'Change a tire and check the brake',
        placeholder: 'landing_gear',
        tools: ['chocks', 'jack', 'valve tool', 'wrench', 'support block', 'torque wrench', 'safety wire'],
        note: REAL_NOTE,
        cardNumber: 5,
        goal: 'Swap a worn tire on the plane safely.',
        steps: [
          step('chock', 'drag', 'Ask a grown-up. Put blocks, called chocks, around the other wheels.', 'chocks', 'The plane could roll. Chock the other wheels first.'),
          step('jack', 'hold', 'A grown-up jacks up this wheel.', 'jack', 'The tire still holds the plane\'s weight.'),
          step('deflate', 'hold', 'Let ALL the air out of the tire.', 'valve tool', 'STOP! Air must come out before the big nut comes off.'),
          step('check_brake', 'tap', 'Unbolt the brake pad and look at its groove.', 'wrench', 'Check the brake while you can reach it.'),
          step('wheel_off', 'drag', 'Pull the cotter pin, unscrew the axle nut and slide the wheel off.', 'wrench', 'The wheel is still pinned on.'),
          step('support', 'drag', 'Rest the leg on a block, just in case the jack slips.', 'support block', 'Add a backup support.'),
          step('new_tire', 'drag', 'The grown-up fits the new tire and pumps it up. Slide the wheel on.', 'hands', 'No wheel, no landing!'),
          step('torque_axle', 'hold', 'Tighten the axle nut to the card\'s number and add a new cotter pin.', 'torque wrench', 'A loose wheel is very unsafe.'),
          step('brake_back', 'drag', 'Put the brake back, tighten it and add the safety wire.', 'safety wire', 'The plane needs its brake.'),
          step('spin', 'tap', 'Spin the wheel. Listen: no scraping.', 'hands', 'Spin it and listen before lowering.'),
          step('lower', 'drag', 'Lower the jack and take away the chocks.', 'jack', 'Chocks come out last.'),
        ],
        concept: 'Block it, lift it, let the air out, then unbolt.',
        card: {
          animal: 'Elephant',
          title: 'Elephant feet',
          text: 'Elephant keepers look for stones and cracks in elephant feet. Jamilla watches the keepers check. Same idea: Feet and tires carry big weight, so check them often.',
        },
      },
      {
        id: 'wing_patch',
        title: 'Patch the wing fabric',
        placeholder: 'wing',
        tools: ['tape measure', 'sandpaper', 'zigzag scissors', 'glue', 'iron', 'fabric tape', 'paint brush'],
        note: REAL_NOTE,
        goal: 'Mend a small tear so the wing is tight again.',
        steps: [
          step('find', 'tap', 'Find the tear and measure it.', 'tape measure', 'Find the tear first. How big is it?'),
          step('sand', 'hold', 'Sand or scrape the paint off around the tear.', 'sandpaper', 'Glue cannot grip well over the top paint.'),
          step('cut_patch', 'drag', 'Cut a patch bigger than the tear with zigzag scissors.', 'zigzag scissors', 'You need a patch that reaches past the tear.'),
          step('glue', 'hold', 'Glue the edges of the patch down. Let it dry.', 'glue', 'No glue, no patch.'),
          step('shrink', 'drag', 'A grown-up warms the middle with an iron to pull it tight. Keep off the glued edge.', 'iron', 'The fabric is still loose. Shrink it, but not on the glue.'),
          step('tape', 'drag', 'Stick tape over the edges.', 'fabric tape', 'The edges need covering.'),
          step('paint', 'hold', 'Brush on the coats of paint and let each one dry.', 'paint brush', 'Bare cloth needs its coats back.'),
          step('tap_check', 'tap', 'Tap the patch. It should feel as tight as the rest.', 'hands', 'Check the tension before you fly.'),
        ],
        concept: 'A patch must overlap, stick and stay tight.',
        card: {
          animal: 'Hawk',
          title: 'Feather mending',
          text: 'People who care for hawks can mend a broken feather. They join a matching feather onto the old stub. It is called imping, and only an expert does it. Same idea: A wing can be patched, on a plane or on a bird.',
        },
      },
      {
        id: 'oil_change',
        title: 'Change the engine oil and filter',
        placeholder: 'engine',
        tools: ['screwdriver', 'drain pan', 'wrench', 'safety wire', 'oil'],
        note: REAL_NOTE,
        goal: 'Give the engine fresh oil.',
        steps: [
          step('warm', 'hold', 'A grown-up runs the engine a little, then switches everything off.', 'hands', 'Warm oil flows better. Then make sure the engine is OFF.'),
          step('open_cowl', 'drag', 'Open the engine cover, called the cowling.', 'screwdriver', 'The engine is still closed up.'),
          step('drain', 'drag', 'Put a pan under the drain and let the old oil out.', 'drain pan', 'Catch the old oil. Drain before you fill.'),
          step('old_filter', 'drag', 'Take off the old filter. Look for bits of metal.', 'wrench', 'Metal bits are a clue that something is wearing.'),
          step('new_filter', 'drag', 'Put on the new filter and its safety wire.', 'safety wire', 'Without a filter the oil cannot be cleaned.'),
          step('refill', 'hold', 'Close the drain and pour in new oil.', 'oil', 'Close the drain first, or the oil runs out!'),
          step('run', 'hold', 'A grown-up runs the engine. Stay away from the propeller.', 'hands', 'Test run to push oil around.'),
          step('check', 'drag', 'Turn off. Look for leaks, check the oil level and close the cowling.', 'screwdriver', 'Check for drips and the level.'),
        ],
        concept: 'Old fluid out, new fluid in, then check for leaks.',
        card: {
          animal: 'Water buffalo',
          title: 'Mud bath',
          text: 'Water buffalo have few sweat glands, so heat is hard on them. They roll in mud to cool off, and the mud helps block biting flies. Jamilla makes sure there is water and mud. Same idea: Machines and buffalo both need regular care to keep working.',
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
        tools: ['brush', 'star-glue', 'gap gauge'],
        note: GAME_NOTE,
        goal: 'Seat a game tile so hot air cannot sneak in.',
        steps: [
          step('inspect', 'tap', 'Check the tile for chips.', 'hands', 'A cracked tile cannot protect the ship.'),
          step('clean_slot', 'hold', 'Brush the empty spot clean.', 'brush', 'Dust stops the glue from holding.'),
          step('glue', 'drag', 'Spread star-glue on the spot.', 'star-glue', 'No glue, the tile would fall off.'),
          step('seat', 'drag', 'Press the tile into place.', 'hands', 'The spot is still bare.'),
          step('gap', 'drag', 'Slide the gap gauge around all four sides.', 'gap gauge', 'Check the gap. Too wide or too tight is a problem.'),
          step('hold_green', 'hold', 'Hold until the glue light turns green.', 'hands', 'Wait for green before moving on.'),
        ],
        concept: 'Every tile matters, and the gap must be just right.',
        card: {
          animal: 'Zebrafish',
          title: 'A fin that grows back',
          text: 'A zebrafish can grow back a cut fin in about three weeks. A heat tile cannot grow back. Jamilla says a ship needs someone to check it. Same idea: Living things can repair themselves. Ships need you.',
        },
      },
      {
        id: 'propellant_line',
        title: 'Connect a propellant line',
        placeholder: 'fitting',
        tools: ['click wrench', 'bubble-beam tester'],
        note: GAME_NOTE,
        goal: 'Join a game pipe with no leaks.',
        steps: [
          step('valve_red', 'tap', 'Check that the tank valve light is red (closed).', 'hands', 'Valve must be closed first.'),
          step('inspect', 'tap', 'Look inside the fitting for dirt or scratches.', 'hands', 'A dirty joint can leak.'),
          step('align', 'drag', 'Line the pipe up straight with the fitting.', 'hands', 'A crooked join will jam.'),
          step('thread', 'hold', 'Twist the collar by hand until it stops.', 'hands', 'Start it by hand so it does not jam.'),
          step('torque', 'hold', 'Tighten with the click wrench until it clicks once.', 'click wrench', 'Not tight yet. Stop at the click.'),
          step('leak_check', 'drag', 'Run the bubble-beam leak test.', 'bubble-beam tester', 'Never open the valve before a leak test.'),
          step('open', 'tap', 'If the light is green, open the valve.', 'hands', 'Test first, then open.'),
        ],
        concept: 'Tight enough, not too tight, and always leak-test.',
        card: {
          animal: 'Zebrafish',
          title: 'See-through babies',
          text: 'Baby zebrafish are almost see-through. That helps scientists look at their hearts and blood tubes growing. Jamilla likes checking without cutting anything open. Same idea: A leak test also finds problems you cannot see by guessing.',
        },
      },
      {
        id: 'life_support',
        title: 'Assemble a life-support cartridge',
        placeholder: 'cartridge',
        tools: ['microbe pod', 'ring seal'],
        note: GAME_NOTE,
        goal: 'Build a game cartridge that cleans the air.',
        steps: [
          step('check_case', 'tap', 'Check the empty cartridge case for cracks.', 'hands', 'A cracked case would leak air.'),
          step('filter', 'drag', 'Slide in the filter with the arrow pointing the way air flows.', 'hands', 'Check the arrow. Air has to go the right way.'),
          step('microbes', 'drag', 'Add the pod of helper microbes.', 'microbe pod', 'The helpers are not in yet.'),
          step('seal_ring', 'drag', 'Fit the soft ring seal.', 'ring seal', 'Without a seal, air sneaks around the filter.'),
          step('close', 'hold', 'Close the lid until it latches.', 'hands', 'The lid is open.'),
          step('connect', 'drag', 'Plug the cartridge into the ship.', 'hands', 'It cannot clean air it cannot reach.'),
          step('test', 'hold', 'Turn on the fan and watch for the green air light.', 'hands', 'Test it before anyone relies on it.'),
        ],
        concept: 'Living helpers and a sealed filter can work together.',
        card: {
          animal: 'Fish',
          title: 'Tiny cleaners in a fish tank',
          text: 'Fish make a waste called ammonia. Good bacteria in the tank filter change it into something much less harmful. Jamilla keeps those helpers alive, ready for her space garden. Same idea: A ship and a fish tank both need tiny helpers and a working filter.',
        },
      },
    ]),
  },
};

export const REPAIR_BUILD_IDS = Object.keys(REPAIR_BUILDS);

export default REPAIR_BUILDS;
