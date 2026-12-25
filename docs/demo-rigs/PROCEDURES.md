# Demo rigs: procedures (card #608, RIG-F)

Checked 2026-12-25. Docs only. Step text, hints and notebook cards are in [TEXT.md](TEXT.md); step numbers match.

## How to read this

- A link name after a step: that opened page supports the step (or the key part of it). It is not a sign-off of the whole child-friendly wording.
- **UNVERIFIED**: common practice or game design that no page opened in this pass supports.
- **GAME**: invented for the game; not a real-world procedure.
- Pages were read through a fetch tool that returns a summary of the page (PDFs were text-extracted locally where needed). "CHECKED" means checked that way, not read line by line by a mechanic.
- ManualsLib links are third-party copies of one model's manual. Real steps, torques and limits differ by model.
- No torque values, slack figures or fluid types are given. Rigs use game zones and "the card's number".

## Rig rules

- A later step tried early shows the hint of the **first missing step**.
- Steps marked "a grown-up" stay marked on screen (lead note 3).

## Status at a glance

| Rig id | Rig | Status |
|---|---|---|
| `bicycle.flat` | Patch a flat tire | CHECKED |
| `bicycle.brakes` | Adjust the brakes | CHECKED (rim brakes, V type); wheel-check and pad-aim steps from both sources together |
| `bicycle.true` | True a wheel | CHECKED (side-to-side truing) |
| `ebike.battery` | Swap the battery pack | PARTLY CHECKED (off, unlock, slide out, slide in until it catches, pull to check). Loose wire plugs are a game feature. |
| `ebike.rack` | Install a cargo rack | PARTLY CHECKED (bolts loose first, then tighten; stay under the load limit). The order of final tightening differs between racks. |
| `ebike.cable` | Replace the brake cable | PARTLY CHECKED (seat at lever, clamp at anchor bolt, squeeze hard to test). Removal and trimming steps are common practice. |
| `motorcycle.air` | Clean or swap the air filter | PARTLY CHECKED (remove cover, remove element, fit new, refit in reverse). Washing a foam filter is not checked. |
| `motorcycle.chain` | Adjust the chain | CHECKED |
| `motorcycle.bleed` | Bleed the brakes | CHECKED (lead note 1 order) |
| `car.coolant` | Fill and bleed the cooling system | PARTLY CHECKED (cool first, fill, bleed bubbles, run with heater, top up). Cap handling differs between cars. |
| `car.pads` | Replace the brake pads | CHECKED (lead note 2 adds the pedal pumping) |
| `car.ev` | Install the electric conversion kit | GAME PROCEDURE, UNVERIFIED. Only "power off and disconnected while working" is supported by a source. Kit parts are invented. |
| `dhow.caulk` | Caulk the hull seams | CHECKED (rake, drive cotton to half depth, stopping compound). Drying and cure steps are unverified. |
| `dhow.sail` | Rig the sail | PARTLY CHECKED (parts and their jobs). The step order is a game order, UNVERIFIED for real dhows. |
| `dhow.patch` | Patch a hole in the hull | PARTLY CHECKED (sand, resin and cloth patch, smooth on) from a fiberglass repair. Wooden-hull order, clamping and cure are unverified. |
| `motorboat.mount` | Mount the outboard motor | CHECKED (center, clamp, safety cable, fuel line arrow). Water test is unverified. |
| `motorboat.prop` | Replace the propeller | CHECKED (pin, nut, prop, grease, thrust washer, torque, new pin). Safety steps are common practice. |
| `motorboat.fuel` | Service the fuel system | CHECKED (clamp hoses, swap filter with arrow, reconnect, prime, leak check) |
| `airplane.tire` | Change a tire and check the brake | CHECKED (chock, jack, deflate before the axle nut, pad check, torque, spin). The grown-up splits the wheel and moves the new tire onto it. |
| `airplane.wing` | Patch the wing fabric | CHECKED (dope off, cut, glue, shrink with iron, tape, paint) for small damage. Steps for finding and testing are unverified. |
| `airplane.oil` | Change the engine oil and filter | CHECKED (warm, drain, filter, safety wire, refill, run, leak check) |
| `spaceship.tile` | Install a heat shield tile | GAME PROCEDURE, made-up parts (lead note 4). Not real handling instructions. |
| `spaceship.line` | Connect a propellant line | GAME PROCEDURE, made-up parts (lead note 4). Not real handling instructions. |
| `spaceship.cartridge` | Assemble a life-support cartridge | GAME PROCEDURE, made-up parts. Not a real life-support design. |

## Choices that differ from the spec text

- Bicycle flat: more steps than the spec line (deflate, remove the sharp object, glue drying).
- Brake bleeding, brake pads, coolant, battery, fuel and landing gear follow the lead notes.
- E-bike battery: real rack batteries have built-in contacts. The wire unplug and plug steps are a game feature so the spec's "disconnects ... reconnects" stays.
- Air filter: the rig swaps a paper filter. Washing foam filters is not checked, so it is not a step.

## Bicycle

### 1. Patch a flat tire (`bicycle.flat`)

Status: CHECKED

1. Take the wheel off the bike. — [Park Tool, tire and tube removal and installation](https://www.parktool.com/en-us/blog/repair-help/tire-and-tube-removal-and-installation)
2. Let all the air out of the tube. — [Park Tool, tire and tube removal and installation](https://www.parktool.com/en-us/blog/repair-help/tire-and-tube-removal-and-installation)
3. Lift one side of the tire off the rim with a tire lever. — [Park Tool, tire and tube removal and installation](https://www.parktool.com/en-us/blog/repair-help/tire-and-tube-removal-and-installation)
4. Pull the tube out. Start across from the valve. — [Park Tool, tire and tube removal and installation](https://www.parktool.com/en-us/blog/repair-help/tire-and-tube-removal-and-installation)
5. Pump a little air into the tube. Find the hole. — [Park Tool, inner tube repair](https://www.parktool.com/en-us/blog/repair-help/inner-tube-repair)
6. Look inside the tire. Take out the thorn or glass. — [Sheldon Brown, flat tires](https://www.sheldonbrown.com/flats.html)
7. Rub the spot gently to make it rough. Wipe it clean and let it dry. — [Park Tool, inner tube repair](https://www.parktool.com/en-us/blog/repair-help/inner-tube-repair)
8. Spread a thin layer of glue. Wait until it is not wet. — [Park Tool, inner tube repair](https://www.parktool.com/en-us/blog/repair-help/inner-tube-repair)
9. Put the patch over the hole and press hard. — [Park Tool, inner tube repair](https://www.parktool.com/en-us/blog/repair-help/inner-tube-repair)
10. Put one side of the tire on the rim, tuck in the tube, then put on the other side. — [Park Tool, tire and tube removal and installation](https://www.parktool.com/en-us/blog/repair-help/tire-and-tube-removal-and-installation)
11. Pump up the tire. Check that it sits evenly all around. — [Park Tool, tire and tube removal and installation](https://www.parktool.com/en-us/blog/repair-help/tire-and-tube-removal-and-installation)
12. Put the wheel back on the bike. — [Park Tool, tire and tube removal and installation](https://www.parktool.com/en-us/blog/repair-help/tire-and-tube-removal-and-installation)

Note: Glued patch shown. A glueless patch skips the glue step. Do not test a patch with the tube outside the tire (Park Tool); the leak hunt in step 5 is before patching.

### 2. Adjust the brakes (`bicycle.brakes`)

Status: CHECKED (rim brakes, V type); wheel-check and pad-aim steps from both sources together

1. Check that the wheel sits straight in the frame. — [Sheldon Brown, direct-pull cantilevers](https://www.sheldonbrown.com/canti-direct.html)
2. Aim each pad at the rim, not at the tire. — [Park Tool, linear pull brake service](https://www.parktool.com/en-us/blog/repair-help/linear-pull-brake-service)
3. Pull the cable snug and tighten the small bolt that holds it. — [Park Tool, linear pull brake service](https://www.parktool.com/en-us/blog/repair-help/linear-pull-brake-service)
4. Turn the little screws until both pads sit the same distance from the rim. — [Park Tool, linear pull brake service](https://www.parktool.com/en-us/blog/repair-help/linear-pull-brake-service); [Sheldon Brown, direct-pull cantilevers](https://www.sheldonbrown.com/canti-direct.html)
5. Squeeze the lever hard. Check that the wheel stops and then spins free. — [Sheldon Brown, cable installation](https://www.sheldonbrown.com/cable-installation.html)

Note: Ask a grown-up to test the brakes before riding. The source says the tail is a rudder; it does not say it is a brake, so the card must not say "brake".

### 3. True a wheel (`bicycle.true`)

Status: CHECKED (side-to-side truing)

1. Put the wheel in the stand and give it a spin. — [Park Tool, wheel and rim truing](https://www.parktool.com/en-us/blog/repair-help/wheel-and-rim-truing)
2. Move the marker close until the rim just touches it. That is the worst bump. — [Park Tool, wheel and rim truing](https://www.parktool.com/en-us/blog/repair-help/wheel-and-rim-truing)
3. Pick the spoke at the bump that pulls toward the other side. — [Park Tool, wheel and rim truing](https://www.parktool.com/en-us/blog/repair-help/wheel-and-rim-truing)
4. Tighten it a quarter turn. — [Park Tool, wheel and rim truing](https://www.parktool.com/en-us/blog/repair-help/wheel-and-rim-truing)
5. Spin again and check. Repeat until the wheel runs straight. — [Park Tool, wheel and rim truing](https://www.parktool.com/en-us/blog/repair-help/wheel-and-rim-truing)

Note: From inside the hub a spoke nipple seems to turn the opposite way; the rig should show a "tighter" arrow, not say clockwise.

## E-bike

### 1. Swap the battery pack (`ebike.battery`)

Status: PARTLY CHECKED (off, unlock, slide out, slide in until it catches, pull to check). Loose wire plugs are a game feature.

1. Turn the bike off. Ask a grown-up to help. — [Bosch eBike manual, rack battery, p.39 (ManualsLib copy)](https://www.manualslib.com/manual/1860755/Bosch-Bdu280p.html?page=39)
2. Unplug the battery wires. — GAME
3. Unlock the old battery and slide it out. — [Bosch eBike manual, rack battery, p.39 (ManualsLib copy)](https://www.manualslib.com/manual/1860755/Bosch-Bdu280p.html?page=39)
4. Check the new battery. It must be the right kind, with no cracks or dents. — UNVERIFIED
5. Slide the new battery in until it clicks. Lock it and give it a tug. — [Bosch eBike manual, rack battery, p.39 (ManualsLib copy)](https://www.manualslib.com/manual/1860755/Bosch-Bdu280p.html?page=39)
6. Plug the wires back: plus to plus, minus to minus. — UNVERIFIED
7. Turn the bike on and check the battery light. — UNVERIFIED

Note: Real rack batteries connect through built-in contacts, with no loose wires. Never open a battery pack. Source for "many Andean households raise guinea pigs": card #302 fact check (bb-hus-andes, docs/husbandry/facts/andes-llama.md, claim 9).

### 2. Install a cargo rack (`ebike.rack`)

Status: PARTLY CHECKED (bolts loose first, then tighten; stay under the load limit). The order of final tightening differs between racks.

1. Hold the rack over the holes on the frame. Line them up. — [Surly Skid Loader rear rack instructions](https://surlybikes.com/cdn/shop/files/85-001466_INST.pdf)
2. Start every bolt by hand. Leave them all loose. — [Surly Skid Loader rear rack instructions](https://surlybikes.com/cdn/shop/files/85-001466_INST.pdf)
3. Make the top of the rack flat. — UNVERIFIED
4. Tighten the bolts in the order 1, 2, 3, 4 on the rig card. Snug, not too hard. — [Surly Skid Loader rear rack instructions](https://surlybikes.com/cdn/shop/files/85-001466_INST.pdf)
5. Put a test bag on. Stay under the weight on the rack label. — [Surly Skid Loader rear rack instructions](https://surlybikes.com/cdn/shop/files/85-001466_INST.pdf)
6. Wiggle the rack. Check every bolt again. — [Surly Skid Loader rear rack instructions](https://surlybikes.com/cdn/shop/files/85-001466_INST.pdf)

Note: Numbers 1-4 are the game's order. A real rack follows its own instructions.

### 3. Replace the brake cable (`ebike.cable`)

Status: PARTLY CHECKED (seat at lever, clamp at anchor bolt, squeeze hard to test). Removal and trimming steps are common practice.

1. Turn the bike off. Loosen the bolt that holds the old cable. — UNVERIFIED
2. Pull the old cable out. Check the outer tube for cracks. — UNVERIFIED
3. Push the new cable through the tube. — [Sheldon Brown, cable installation](https://www.sheldonbrown.com/cable-installation.html)
4. Hook the cable end into the brake lever. — [Park Tool, brake housing and cable, upright bars](https://www.parktool.com/en-us/blog/repair-help/brake-housing-cable-installation-upright-bars)
5. Pull the other end snug and tighten the bolt. — [Sheldon Brown, cable installation](https://www.sheldonbrown.com/cable-installation.html)
6. Squeeze the lever hard a few times. Fix the slack if it moved. — [Sheldon Brown, cable installation](https://www.sheldonbrown.com/cable-installation.html)
7. Trim the extra wire and put a cap on the end. Test with a grown-up. — UNVERIFIED

Note: The zoo page supports the growth only, so the card says nothing about what wears the teeth.

## Motorcycle

### 1. Clean or swap the air filter (`motorcycle.air`)

Status: PARTLY CHECKED (remove cover, remove element, fit new, refit in reverse). Washing a foam filter is not checked.

1. Turn the engine off and let it cool. — UNVERIFIED
2. Take off the screws and open the air box cover. — [Honda CB500X owner manual, air cleaner, p.69 (ManualsLib copy)](https://www.manualslib.com/manual/3104596/Honda-Cb500x.html?page=69)
3. Take out the old filter. — [Honda CB500X owner manual, air cleaner, p.69 (ManualsLib copy)](https://www.manualslib.com/manual/3104596/Honda-Cb500x.html?page=69)
4. Hold it to the light. Dirty or torn paper filters get swapped. — UNVERIFIED
5. Put in the clean or new filter. Make sure the soft edge sits flat. — [Honda CB500X owner manual, air cleaner, p.69 (ManualsLib copy)](https://www.manualslib.com/manual/3104596/Honda-Cb500x.html?page=69)
6. Close the cover and tighten the screws. — [Honda CB500X owner manual, air cleaner, p.69 (ManualsLib copy)](https://www.manualslib.com/manual/3104596/Honda-Cb500x.html?page=69)

Note: A foam filter may be washed and re-oiled only if the maker says so.

### 2. Adjust the chain (`motorcycle.chain`)

Status: CHECKED

1. Turn the engine off. Put the bike on its stand in neutral. — [Yamaha YBR250 manual, drive chain slack, p.52 (ManualsLib copy)](https://www.manualslib.com/manual/612293/Yamaha-Ybr250.html?page=52)
2. Turn the wheel to the tightest spot and measure the droop. — [Yamaha YBR250 manual, drive chain slack, p.52 (ManualsLib copy)](https://www.manualslib.com/manual/612293/Yamaha-Ybr250.html?page=52)
3. Loosen the big axle nut and the lock nuts. — [Yamaha YBR250 manual, drive chain slack, p.52 (ManualsLib copy)](https://www.manualslib.com/manual/612293/Yamaha-Ybr250.html?page=52)
4. Turn both adjusters by the same amount. — [Yamaha YBR250 manual, drive chain slack, p.52 (ManualsLib copy)](https://www.manualslib.com/manual/612293/Yamaha-Ybr250.html?page=52)
5. Check that the marks on both sides match. — [Yamaha YBR250 manual, drive chain slack, p.52 (ManualsLib copy)](https://www.manualslib.com/manual/612293/Yamaha-Ybr250.html?page=52)
6. Tighten the lock nuts and axle nut. A grown-up checks them. — [Yamaha YBR250 manual, drive chain slack, p.52 (ManualsLib copy)](https://www.manualslib.com/manual/612293/Yamaha-Ybr250.html?page=52)
7. Measure the droop again. — UNVERIFIED

Note: The manual also loosens the brake pedal adjuster on that model; left out of the game. Slack numbers are model-specific, so the rig shows a green game zone.

### 3. Bleed the brakes (`motorcycle.bleed`)

Status: CHECKED (lead note 1 order)

1. Ask a grown-up. Cover the paint and wear eye covers. Brake fluid is not for skin or eyes. — UNVERIFIED
2. Open the fluid cup and fill it to the line. — [MotoSport, bleeding CBR1000RR brakes](https://www.motosport.com/blog/how-to-bleed-2022-honda-cbr1000rr-motorcycle-brakes)
3. Put a clear tube on the bleeder and into a jar. — UNVERIFIED
4. Squeeze the brake lever and HOLD it. — [Motorcyclist, how to bleed brakes](https://www.motorcyclistonline.com/how-to-bleed-brakes-mc-garage-tech-tips); [MotoSport, bleeding CBR1000RR brakes](https://www.motosport.com/blog/how-to-bleed-2022-honda-cbr1000rr-motorcycle-brakes)
5. Open the bleeder a little. Watch the bubbles. — [Motorcyclist, how to bleed brakes](https://www.motorcyclistonline.com/how-to-bleed-brakes-mc-garage-tech-tips); [MotoSport, bleeding CBR1000RR brakes](https://www.motosport.com/blog/how-to-bleed-2022-honda-cbr1000rr-motorcycle-brakes)
6. Close the bleeder. — [Motorcyclist, how to bleed brakes](https://www.motorcyclistonline.com/how-to-bleed-brakes-mc-garage-tech-tips); [MotoSport, bleeding CBR1000RR brakes](https://www.motosport.com/blog/how-to-bleed-2022-honda-cbr1000rr-motorcycle-brakes)
7. Let go of the lever. — [Motorcyclist, how to bleed brakes](https://www.motorcyclistonline.com/how-to-bleed-brakes-mc-garage-tech-tips); [MotoSport, bleeding CBR1000RR brakes](https://www.motosport.com/blog/how-to-bleed-2022-honda-cbr1000rr-motorcycle-brakes)
8. Top up the cup. Do steps 4 to 7 until no bubbles come out. — [MotoSport, bleeding CBR1000RR brakes](https://www.motosport.com/blog/how-to-bleed-2022-honda-cbr1000rr-motorcycle-brakes); [Motorcyclist, how to bleed brakes](https://www.motorcyclistonline.com/how-to-bleed-brakes-mc-garage-tech-tips)
9. Close the cup. Squeeze: the lever should feel firm. — [Motorcyclist, how to bleed brakes](https://www.motorcyclistonline.com/how-to-bleed-brakes-mc-garage-tech-tips)

Note: The card gives no home treatment on purpose.

## Car

### 1. Fill and bleed the cooling system (`car.coolant`)

Status: PARTLY CHECKED (cool first, fill, bleed bubbles, run with heater, top up). Cap handling differs between cars.

1. Wait until the engine is cool. Ask a grown-up. — [Haynes, coolant replacement (safety line only)](https://us.haynes.com/blogs/tips-tutorials/coolant-replacement)
2. A grown-up opens the cap slowly. — UNVERIFIED
3. Pour coolant in slowly up to the line. Coolant is not for drinking. — [The Drive, flush and bleed coolant](https://thedrive.com/guides-and-gear/how-to-flush-and-bleed-coolant)
4. Open the bleed screw. Close it when the bubbles stop. — [The Drive, flush and bleed coolant](https://thedrive.com/guides-and-gear/how-to-flush-and-bleed-coolant)
5. A grown-up runs the engine outdoors with the heater on. — [The Drive, flush and bleed coolant](https://thedrive.com/guides-and-gear/how-to-flush-and-bleed-coolant); UNVERIFIED
6. Watch the level and top it up. — [The Drive, flush and bleed coolant](https://thedrive.com/guides-and-gear/how-to-flush-and-bleed-coolant)
7. Turn off, let it cool, and check the cap and level once more. — UNVERIFIED

Note: The engine must run outdoors (fumes). Real cars differ: follow the service manual.

### 2. Replace the brake pads (`car.pads`)

Status: CHECKED (lead note 2 adds the pedal pumping)

1. Ask a grown-up. Park flat and block the wheels so the car cannot roll. — [Kelley Blue Book, change brake pads and rotors](https://www.kbb.com/car-advice/how-to-change-brake-pads-and-rotors/)
2. A grown-up lifts the car and sets it on stands. — [Kelley Blue Book, change brake pads and rotors](https://www.kbb.com/car-advice/how-to-change-brake-pads-and-rotors/)
3. Take off the wheel. — [Kelley Blue Book, change brake pads and rotors](https://www.kbb.com/car-advice/how-to-change-brake-pads-and-rotors/)
4. Take out the bolts and lift off the caliper. Hang it up. — [Kelley Blue Book, change brake pads and rotors](https://www.kbb.com/car-advice/how-to-change-brake-pads-and-rotors/)
5. Slide out the old pads. — [Kelley Blue Book, change brake pads and rotors](https://www.kbb.com/car-advice/how-to-change-brake-pads-and-rotors/)
6. Push the piston back in. — [Kelley Blue Book, change brake pads and rotors](https://www.kbb.com/car-advice/how-to-change-brake-pads-and-rotors/)
7. Put in the new pads. — [Kelley Blue Book, change brake pads and rotors](https://www.kbb.com/car-advice/how-to-change-brake-pads-and-rotors/)
8. Put the caliper back and tighten its bolts. — [Kelley Blue Book, change brake pads and rotors](https://www.kbb.com/car-advice/how-to-change-brake-pads-and-rotors/)
9. Put the wheel on, lower the car and tighten the wheel nuts. — [Kelley Blue Book, change brake pads and rotors](https://www.kbb.com/car-advice/how-to-change-brake-pads-and-rotors/); UNVERIFIED
10. Pump the brake pedal until it feels firm. Then a grown-up tests slowly. — [YourMechanic, front brake pads](https://www.yourmechanic.com/article/how-to-change-front-brake-pads-by-mia-bevacqua)

Note: Watch the brake fluid cup while pushing the piston back (KBB).

### 3. Install the electric conversion kit (`car.ev`)

Status: GAME PROCEDURE, UNVERIFIED. Only "power off and disconnected while working" is supported by a source. Kit parts are invented.

1. Ask a grown-up. Switch off and take out the key. — [Midtronics, disconnecting high-voltage EV batteries](https://www.midtronics.com/blog/disconnect-high-voltage-ev-battery-systems/)
2. Keep the big safety plug pulled out. The grown-up keeps it. — [Midtronics, disconnecting high-voltage EV batteries](https://www.midtronics.com/blog/disconnect-high-voltage-ev-battery-systems/)
3. Bolt the battery tray into the car. — GAME
4. Put the battery box on the tray and strap it down. — GAME
5. Mount the controller box. — GAME
6. Route the orange game cables away from sharp edges and hot parts. — GAME
7. Plug the cables into the motor and controller. Match shapes and colors. — GAME
8. The grown-up puts in the safety plug LAST. — GAME
9. Lift the drive wheels on stands. Switch on and test. — GAME

Note: Real high-voltage work is for trained adults only. The rig must say "game parts" on screen.

## Dhow

### 1. Caulk the hull seams (`dhow.caulk`)

Status: CHECKED (rake, drive cotton to half depth, stopping compound). Drying and cure steps are unverified.

1. Scrape the old filling out of the seam. Do not cut the wood. — [Practical Boat Owner, how to caulk seams (PDF)](https://mediaserver.responsesource.com/fjd-profile/15020/Caulking+Seams+PBO.pdf)
2. Brush the seam clean and let it dry. — UNVERIFIED
3. Tap cotton into the seam until it fills about half. — [Practical Boat Owner, how to caulk seams (PDF)](https://mediaserver.responsesource.com/fjd-profile/15020/Caulking+Seams+PBO.pdf)
4. Fill the rest with seam putty. — [Practical Boat Owner, how to caulk seams (PDF)](https://mediaserver.responsesource.com/fjd-profile/15020/Caulking+Seams+PBO.pdf)
5. Smooth the top flat with the wood. — [Practical Boat Owner, how to caulk seams (PDF)](https://mediaserver.responsesource.com/fjd-profile/15020/Caulking+Seams+PBO.pdf)
6. Wait for it to set before the boat goes in the water. — UNVERIFIED

Note: The source method is for wooden planked boats. Dhow-building traditions vary; not checked.

### 2. Rig the sail (`dhow.sail`)

Status: PARTLY CHECKED (parts and their jobs). The step order is a game order, UNVERIFIED for real dhows.

1. Lay the sail beside the long pole called the yard. — [Wikipedia, Lateen](https://en.wikipedia.org/wiki/Lateen)
2. Tie the long edge of the sail to the yard. — [Wikipedia, Yard (sailing)](https://en.wikipedia.org/wiki/Yard_(sailing))
3. Tie the lifting rope, the halyard, to the yard. — [Wikipedia, Yard (sailing)](https://en.wikipedia.org/wiki/Yard_(sailing))
4. Pull the halyard to lift the yard up the mast. Tie it off. — [Wikipedia, Yard (sailing)](https://en.wikipedia.org/wiki/Yard_(sailing)); UNVERIFIED
5. Tie down the front bottom corner, called the tack. — [Wikipedia, Lateen](https://en.wikipedia.org/wiki/Lateen); UNVERIFIED
6. Tie a rope called the sheet to the back corner. — [Wikipedia, Lateen](https://en.wikipedia.org/wiki/Lateen); UNVERIFIED
7. Pull the sheet until the sail fills and stops flapping. — UNVERIFIED

Note: A native dhow sailor or maritime source should check the order before it is presented as how dhows are really rigged.

### 3. Patch a hole in the hull (`dhow.patch`)

Status: PARTLY CHECKED (sand, resin and cloth patch, smooth on) from a fiberglass repair. Wooden-hull order, clamping and cure are unverified.

1. Pull the boat onto land. Ask a grown-up. — UNVERIFIED
2. Sand around the hole until the paint is gone. — [Practical Sailor, underwater hull repairs (fiberglass)](https://www.practical-sailor.com/boat-maintenance/making-underwater-hull-repairs)
3. Wipe off the dust and let the wood dry. — UNVERIFIED
4. A grown-up wets the patch with glue called epoxy. Wear gloves. — [Practical Sailor, underwater hull repairs (fiberglass)](https://www.practical-sailor.com/boat-maintenance/making-underwater-hull-repairs)
5. Press the patch on from the middle out to the edges. — [Practical Sailor, underwater hull repairs (fiberglass)](https://www.practical-sailor.com/boat-maintenance/making-underwater-hull-repairs)
6. Clamp a flat board over it. — UNVERIFIED
7. Wait for the glue to set. Then take off the clamp. — UNVERIFIED
8. Pour water on the patch and look inside for drips. — UNVERIFIED

Note: Epoxy is for grown-ups.

## Motorized boat

### 1. Mount the outboard motor (`motorboat.mount`)

Status: CHECKED (center, clamp, safety cable, fuel line arrow). Water test is unverified.

1. Engine off, no flames. A grown-up lifts the motor. — UNVERIFIED
2. Set it in the middle of the back board, the transom. — [Yamaha F15 owner manual, mounting, p.46 (ManualsLib copy)](https://manualslib.com/manual/1161778/Yamaha-F15.html?page=46)
3. Tighten both clamp screws evenly. — [Yamaha F15 owner manual, mounting, p.46 (ManualsLib copy)](https://manualslib.com/manual/1161778/Yamaha-F15.html?page=46)
4. Hook on the safety cable. — [Yamaha F15 owner manual, mounting, p.46 (ManualsLib copy)](https://manualslib.com/manual/1161778/Yamaha-F15.html?page=46)
5. Plug in the fuel line. The arrow on the squeeze bulb points to the motor. — [Honda BF75D manual, fuel line connection, p.64 (ManualsLib copy)](https://www.manualslib.com/manual/1391272/Honda-Bf75d.html?page=64)
6. Squeeze the bulb until firm. Look for leaks. — [Honda BF75D manual, fuel line connection, p.64 (ManualsLib copy)](https://www.manualslib.com/manual/1391272/Honda-Bf75d.html?page=64); UNVERIFIED
7. With the propeller in the water, a grown-up tests the motor. — UNVERIFIED

### 2. Replace the propeller (`motorboat.prop`)

Status: CHECKED (pin, nut, prop, grease, thrust washer, torque, new pin). Safety steps are common practice.

1. Engine off. Put it in neutral and take out the key. — UNVERIFIED
2. Straighten the cotter pin and pull it out. — [Yamaha 115A owner manual, propeller, p.97 (ManualsLib copy)](https://www.manualslib.com/manual/659454/Yamaha-115a.html?page=97)
3. Wedge a wood block by the blades. Unscrew the nut. — [Yamaha 115A owner manual, propeller, p.97 (ManualsLib copy)](https://www.manualslib.com/manual/659454/Yamaha-115a.html?page=97); UNVERIFIED
4. Slide off the old propeller. — [Yamaha 115A owner manual, propeller, p.97 (ManualsLib copy)](https://www.manualslib.com/manual/659454/Yamaha-115a.html?page=97)
5. Grease the shaft. — [Yamaha 115A owner manual, propeller, p.97 (ManualsLib copy)](https://www.manualslib.com/manual/659454/Yamaha-115a.html?page=97)
6. Put on the thrust washer first. — [Yamaha 115A owner manual, propeller, p.97 (ManualsLib copy)](https://www.manualslib.com/manual/659454/Yamaha-115a.html?page=97)
7. Slide on a new propeller of the right size and pitch. — [Yamaha 115A owner manual, propeller, p.97 (ManualsLib copy)](https://www.manualslib.com/manual/659454/Yamaha-115a.html?page=97); UNVERIFIED
8. Add the washer and nut. Tighten to the card's number. — [Yamaha 115A owner manual, propeller, p.97 (ManualsLib copy)](https://www.manualslib.com/manual/659454/Yamaha-115a.html?page=97)
9. Put in a NEW cotter pin and bend its ends. — [Yamaha 115A owner manual, propeller, p.97 (ManualsLib copy)](https://www.manualslib.com/manual/659454/Yamaha-115a.html?page=97)

Note: Torque and washer order vary by model.

### 3. Service the fuel system (`motorboat.fuel`)

Status: CHECKED (clamp hoses, swap filter with arrow, reconnect, prime, leak check)

1. Engine off. No flames or sparks. Fresh air. Ask a grown-up. — [Honda BF15D manual, fuel filter, p.62 (ManualsLib copy)](https://www.manualslib.com/manual/3001245/Honda-Bf15d.html?page=62)
2. Clamp the fuel hose on both sides of the filter. — [Honda BF15D manual, fuel filter, p.62 (ManualsLib copy)](https://www.manualslib.com/manual/3001245/Honda-Bf15d.html?page=62)
3. Put a rag under it and take off the old filter. — [Honda BF15D manual, fuel filter, p.62 (ManualsLib copy)](https://www.manualslib.com/manual/3001245/Honda-Bf15d.html?page=62)
4. Fit the new filter with its arrow toward the fuel pump. — [Honda BF15D manual, fuel filter, p.62 (ManualsLib copy)](https://www.manualslib.com/manual/3001245/Honda-Bf15d.html?page=62)
5. Put the hoses back on and remove the clamps. — [Honda BF15D manual, fuel filter, p.62 (ManualsLib copy)](https://www.manualslib.com/manual/3001245/Honda-Bf15d.html?page=62)
6. Squeeze the bulb to fill the line. Look at every joint for drips. — [Honda BF15D manual, fuel filter, p.62 (ManualsLib copy)](https://www.manualslib.com/manual/3001245/Honda-Bf15d.html?page=62)
7. Wipe up spills. A grown-up starts the motor to test. — [Honda BF15D manual, fuel filter, p.62 (ManualsLib copy)](https://www.manualslib.com/manual/3001245/Honda-Bf15d.html?page=62); UNVERIFIED

Note: Fuel rags need safe disposal by a grown-up.

## Airplane

### 1. Change a tire and check the brake (`airplane.tire`)

Status: CHECKED (chock, jack, deflate before the axle nut, pad check, torque, spin). The grown-up splits the wheel and moves the new tire onto it.

1. Ask a grown-up. Put blocks, called chocks, around the other wheels. — [AOPA, time to change those tires](https://aopa.org/news-and-media/all-news/2013/april/19/time-to-change-those-tires); UNVERIFIED
2. A grown-up jacks up this wheel. — [FAA Safety Team, tire change booklet (PDF)](https://www.faasafety.gov/files/events/WP/WP21/2011/WP2139322/Tire_Change_Booklet.pdf)
3. Let ALL the air out of the tire. — [FAA Safety Team, tire change booklet (PDF)](https://www.faasafety.gov/files/events/WP/WP21/2011/WP2139322/Tire_Change_Booklet.pdf); [AOPA, time to change those tires](https://aopa.org/news-and-media/all-news/2013/april/19/time-to-change-those-tires)
4. Unbolt the brake pad and look at its groove. — [FAA Safety Team, tire change booklet (PDF)](https://www.faasafety.gov/files/events/WP/WP21/2011/WP2139322/Tire_Change_Booklet.pdf)
5. Pull the cotter pin, unscrew the axle nut and slide the wheel off. — [FAA Safety Team, tire change booklet (PDF)](https://www.faasafety.gov/files/events/WP/WP21/2011/WP2139322/Tire_Change_Booklet.pdf); [AOPA, time to change those tires](https://aopa.org/news-and-media/all-news/2013/april/19/time-to-change-those-tires)
6. Rest the leg on a block, just in case the jack slips. — [FAA Safety Team, tire change booklet (PDF)](https://www.faasafety.gov/files/events/WP/WP21/2011/WP2139322/Tire_Change_Booklet.pdf)
7. The grown-up fits the new tire and pumps it up. Slide the wheel on. — [FAA Safety Team, tire change booklet (PDF)](https://www.faasafety.gov/files/events/WP/WP21/2011/WP2139322/Tire_Change_Booklet.pdf); [AOPA, time to change those tires](https://aopa.org/news-and-media/all-news/2013/april/19/time-to-change-those-tires)
8. Tighten the axle nut to the card's number and add a new cotter pin. — [FAA Safety Team, tire change booklet (PDF)](https://www.faasafety.gov/files/events/WP/WP21/2011/WP2139322/Tire_Change_Booklet.pdf); UNVERIFIED
9. Put the brake back, tighten it and add the safety wire. — [FAA Safety Team, tire change booklet (PDF)](https://www.faasafety.gov/files/events/WP/WP21/2011/WP2139322/Tire_Change_Booklet.pdf)
10. Spin the wheel. Listen: no scraping. — [FAA Safety Team, tire change booklet (PDF)](https://www.faasafety.gov/files/events/WP/WP21/2011/WP2139322/Tire_Change_Booklet.pdf)
11. Lower the jack and take away the chocks. — [FAA Safety Team, tire change booklet (PDF)](https://www.faasafety.gov/files/events/WP/WP21/2011/WP2139322/Tire_Change_Booklet.pdf); UNVERIFIED

Note: Chocks come from lead note 3. An empty-groove pad needs replacing (FAA booklet). Brake pad order on real planes follows the maintenance manual.

### 2. Patch the wing fabric (`airplane.wing`)

Status: CHECKED (dope off, cut, glue, shrink with iron, tape, paint) for small damage. Steps for finding and testing are unverified.

1. Find the tear and measure it. — [EAA, repairing Ceconite fabric](https://eaa.org/eaa/aircraft-building/builderresources/while-youre-building/building-articles/fabric-covering/repairing-ceconite-fabric)
2. Sand or scrape the paint off around the tear. — [EAA, repairing Ceconite fabric](https://eaa.org/eaa/aircraft-building/builderresources/while-youre-building/building-articles/fabric-covering/repairing-ceconite-fabric)
3. Cut a patch bigger than the tear with zigzag scissors. — [EAA, repairing Ceconite fabric](https://eaa.org/eaa/aircraft-building/builderresources/while-youre-building/building-articles/fabric-covering/repairing-ceconite-fabric)
4. Glue the edges of the patch down. Let it dry. — [EAA, repairing Ceconite fabric](https://eaa.org/eaa/aircraft-building/builderresources/while-youre-building/building-articles/fabric-covering/repairing-ceconite-fabric)
5. A grown-up warms the middle with an iron to pull it tight. Keep off the glued edge. — [EAA, repairing Ceconite fabric](https://eaa.org/eaa/aircraft-building/builderresources/while-youre-building/building-articles/fabric-covering/repairing-ceconite-fabric)
6. Stick tape over the edges. — [EAA, repairing Ceconite fabric](https://eaa.org/eaa/aircraft-building/builderresources/while-youre-building/building-articles/fabric-covering/repairing-ceconite-fabric)
7. Brush on the coats of paint and let each one dry. — [EAA, repairing Ceconite fabric](https://eaa.org/eaa/aircraft-building/builderresources/while-youre-building/building-articles/fabric-covering/repairing-ceconite-fabric)
8. Tap the patch. It should feel as tight as the rest. — UNVERIFIED

Note: Large tears need a different, expert repair. Real aircraft work needs approved methods and a licensed person.

### 3. Change the engine oil and filter (`airplane.oil`)

Status: CHECKED (warm, drain, filter, safety wire, refill, run, leak check)

1. A grown-up runs the engine a little, then switches everything off. — [AOPA, DIY oil change](https://aopa.org/news-and-media/all-news/2026/march/flight-training/technique-diy-oil-change)
2. Open the engine cover, called the cowling. — UNVERIFIED
3. Put a pan under the drain and let the old oil out. — [AOPA, DIY oil change](https://aopa.org/news-and-media/all-news/2026/march/flight-training/technique-diy-oil-change)
4. Take off the old filter. Look for bits of metal. — [AOPA, DIY oil change](https://aopa.org/news-and-media/all-news/2026/march/flight-training/technique-diy-oil-change)
5. Put on the new filter and its safety wire. — [AOPA, DIY oil change](https://aopa.org/news-and-media/all-news/2026/march/flight-training/technique-diy-oil-change)
6. Close the drain and pour in new oil. — [AOPA, DIY oil change](https://aopa.org/news-and-media/all-news/2026/march/flight-training/technique-diy-oil-change); UNVERIFIED
7. A grown-up runs the engine. Stay away from the propeller. — [AOPA, DIY oil change](https://aopa.org/news-and-media/all-news/2026/march/flight-training/technique-diy-oil-change); UNVERIFIED
8. Turn off. Look for leaks, check the oil level and close the cowling. — [AOPA, DIY oil change](https://aopa.org/news-and-media/all-news/2026/march/flight-training/technique-diy-oil-change); UNVERIFIED

Note: Waste oil goes to a recycling place.

## Spaceship

### 1. Install a heat shield tile (`spaceship.tile`)

Status: GAME PROCEDURE, made-up parts (lead note 4). Not real handling instructions.

1. Check the tile for chips. — GAME
2. Brush the empty spot clean. — GAME
3. Spread star-glue on the spot. — GAME
4. Press the tile into place. — GAME
5. Slide the gap gauge around all four sides. — GAME
6. Hold until the glue light turns green. — GAME

Note: Real orbiters used tiles with glue and gaps; none of the steps above copy that process.

### 2. Connect a propellant line (`spaceship.line`)

Status: GAME PROCEDURE, made-up parts (lead note 4). Not real handling instructions.

1. Check that the tank valve light is red (closed). — GAME
2. Look inside the fitting for dirt or scratches. — GAME
3. Line the pipe up straight with the fitting. — GAME
4. Twist the collar by hand until it stops. — GAME
5. Tighten with the click wrench until it clicks once. — GAME
6. Run the bubble-beam leak test. — GAME
7. If the light is green, open the valve. — GAME

### 3. Assemble a life-support cartridge (`spaceship.cartridge`)

Status: GAME PROCEDURE, made-up parts. Not a real life-support design.

1. Check the empty cartridge case for cracks. — GAME
2. Slide in the filter with the arrow pointing the way air flows. — GAME
3. Add the pod of helper microbes. — GAME
4. Fit the soft ring seal. — GAME
5. Close the lid until it latches. — GAME
6. Plug the cartridge into the ship. — GAME
7. Turn on the fan and watch for the green air light. — GAME

Note: The microbes link to Jamilla's design-life task; the cartridge itself is invented.

## Notebook cards and regions

The spec asks for an animal from the same region. Some cards teach the repair idea well but the animal is not shown to be tied to that region: roadrunner is a desert bird (fits the neighborhood), but the duck (motorized boat), falconry imping (airplane) and camel feet (dhow sail) are chosen for the idea. No opened source places the duck or imping in that region. No local-language animal or place names are added (ruling #394); they need sources and a speaker's check.

## Sources tried and not used

These would not load or did not contain the step: Park Tool's older upright-bar URL (404), Haynes motorbike brake bleeding (no step order in the page), RevZilla bleeding page (nothing used), West Marine propeller page (404), BoatUS propeller page (body missing), O'Reilly brake page (403), Specialized rack PDF (403), TotalBoat and diy-wood-boat caulking pages (no steps), NHTSA brakes (403).

## Still to check before anyone calls these real-world correct

1. Dhow sail rigging order (needs a dhow or lateen rigging guide).
2. Wooden-hull patch: clamping, drying and cure (needs a wooden-boat repair manual).
3. EV conversion order (needs a conversion maker's manual); it stays labelled as a game kit until then.
4. Foam air filter washing, if the rig should offer it.
