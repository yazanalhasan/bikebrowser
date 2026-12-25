# Car build dialogue: Zagros and the Iranian Plateau (card #511, car part)

Owner of this file: `bikebrowser-npc-story`. Docs only; nothing here is wired into the game.
Source spec: `C:\dev\bikebrowser-handoff\CAR-BUILD-SPEC-20261225.md`. Its lead notes override the text above them.
Claims are checked in [FACTS.md](FACTS.md). Voice rules follow `docs/DIALOGUE.md` (branch `docs/dialogue-characters`).

## How to read this

- **Speakers:** `Zuzu`, `Zuzu (thinking)` for predictions, `Jamilla`, `Narrator`.
- **Zuzu** is practical and impatient. He says "let's test it" and asks "What's the failure point?" He names an idea only after the child has seen it happen.
- **Jamilla** asks "What's the starting point?" She shows the animal, says one thing, and lets him try.
- **Line ids** (`car.q1.offer`) are for the engine. Each line is one screen of speech.
- **One number on screen** changes at a time. Meters that are not numbers are pictures or colors.
- **Numbers marked (game)** are made up for play. They are not real measurements.
- A wrong prediction never blocks play. The child tests, sees what happens, and may answer again.
- Say each offer once. A repeat press uses the `again` line.

## Quest order

1. Too Hot, Too Cold (cooling)
2. The Downhill Stop (braking)
3. The Bumpy Road (suspension)
4. The Narrow Pass (body strength)
5. Electric Heart (battery voltage)

The buildable-or-ideal quest, **The Dream Frame**, comes after quest 3 and before quest 4, so the frame choice leads into the crash test.

---

## Quest 1: Too Hot, Too Cold

Scene: a long climb in hot, salty country. Camel nearby. One number: **engine temperature** (game).
Control: **cooling strength**, weak to strong (fan and water valve together). It is not the amount of coolant.

| Id | Speaker | Line |
|---|---|---|
| car.q1.offer | Zuzu | Look at that needle! The engine is too hot. What's the failure point? |
| car.q1.again | Zuzu | Still hot. Let's test it. |
| car.q1.safety | Narrator | Hot engine water can burn you. Never open a hot radiator cap. |
| car.q1.jamilla | Jamilla | What's the starting point? Look at the needle before we change anything. |

**Predict** (`car.q1.predict`, Zuzu (thinking)): Is more cooling always better?

| Choice | Feedback (Zuzu) |
|---|---|
| A. Yes. Colder is always better. | `car.q1.a` Let's test it. Push cooling all the way up and watch. |
| B. No. There is a best middle. **(right)** | `car.q1.b` Good guess. Now prove it. Where is the middle? |
| C. Cooling does not matter. | `car.q1.c` Hmm. Turn it way down and watch the needle. |

**Test lines**

| Id | When | Speaker | Line |
|---|---|---|---|
| car.q1.low | cooling weak, needle red | Zuzu | Too hot! Parts can get damaged. More cooling. |
| car.q1.high | cooling strong, needle low | Zuzu | Now it's too cold. Some fuel doesn't burn. It can wash into the oil. |
| car.q1.good | needle in the green band | Zuzu | There! The needle sits in the middle. The engine likes that. |
| car.q1.real | after good | Zuzu | A real car does this by itself. A part called a thermostat opens and closes. |

**Name it**

- `car.q1.name` (Zuzu): Cooling has a best window. Too cold is bad, and too hot is bad.
- `car.q1.parallel` (Jamilla): A camel has limits too. It can go a long time without water, but not forever.
- `car.q1.hump` (Jamilla): The hump is not a water tank. It is mostly fat.
- `car.q1.close` (Zuzu): So we both ask how much it can take. Engine fixed. Next!

---

## Quest 2: The Downhill Stop

Scene: a steep road down to a salt village. One number: **stopping distance** (game). Wheel lock shows as skid marks.
Control: **brake share**, more front to more back.

| Id | Speaker | Line |
|---|---|---|
| car.q2.offer | Zuzu | I braked and the back wheels skidded first. What's the failure point? |
| car.q2.again | Zuzu | Skid marks. Let's test the brakes. |
| car.q2.safety | Narrator | This is a closed test road. No people, no animals on it. |
| car.q2.jamilla | Jamilla | What's the starting point? Where is the weight before you brake? |

**Predict** (`car.q2.predict`, Zuzu (thinking)): When a car brakes, which end gets more weight?

| Choice | Feedback (Zuzu) |
|---|---|
| A. The front. **(right)** | `car.q2.a` Yes. Watch the nose dip. Now test the brakes. |
| B. The back. | `car.q2.b` Not quite. Watch the nose of the car when I brake. It dips. |
| C. Both stay the same. | `car.q2.c` Not quite. When you stop on a bike, you lean forward. So does the car's weight. |

**Test lines**

| Id | When | Speaker | Line |
|---|---|---|---|
| car.q2.rear | too much back | Zuzu | Back wheels locked! The car wants to spin. Move some braking forward. |
| car.q2.front | too much front | Zuzu | Front wheels locked. It slides, and I can't steer. Give the back some work. |
| car.q2.good | in the window | Zuzu | Short stop, no skid. The front does more, and the back still helps. |
| car.q2.real | after good | Zuzu | Many real cars have a helper called ABS. It stops the wheels from locking. |

**Name it**

- `car.q2.name` (Zuzu): Weight shifts forward when you brake. The front brakes do more work, but not all of it.
- `car.q2.parallel` (Jamilla): Before we walk downhill, I check the camel's bags. I want both sides even.
- `car.q2.close` (Zuzu): So first we find where the weight goes. Stops great. Next!

---

## Quest 3: The Bumpy Road

Scene: a rippled gravel road, then a bend. Two picture meters, moved one at a time: **ride** (a cup that shakes) and **grip** (tires on the road). No numbers.
Control: **suspension**, soft to stiff.

| Id | Speaker | Line |
|---|---|---|
| car.q3.offer | Zuzu | This road is shaking my teeth loose! What's the failure point? |
| car.q3.again | Zuzu | Still shaking. Let's test it. |
| car.q3.jamilla | Jamilla | What's the starting point? Drive it once and watch the cup. |

**Predict** (`car.q3.predict`, Zuzu (thinking)): Can one spring setting be the softest ride and the best turning?

| Choice | Feedback (Zuzu) |
|---|---|
| A. Yes. Just find the magic setting. | `car.q3.a` I wish. Move the slider and watch both meters. |
| B. No. We have to trade. **(right)** | `car.q3.b` I think so too. Let's see how much we trade. |
| C. Only stiff matters. | `car.q3.c` Try full stiff on the bumps. Watch the tires. |

**Test lines**

| Id | When | Speaker | Line |
|---|---|---|---|
| car.q3.soft | full soft, straight road | Zuzu | Soft and comfy. The cup is calm. |
| car.q3.softturn | full soft, bend | Zuzu | Whoa, it leans way over in the turn. |
| car.q3.stiff | full stiff, bumps | Zuzu | Too stiff! The tires hop off the bumps. A tire in the air can't grip. |
| car.q3.good | middle band | Zuzu | A little shake, a little lean. Tires stay down. |

**Name it**

- `car.q3.name` (Zuzu): Comfort and handling pull different ways. Soft rides nice. Firm turns nice. Pick your fight.
- `car.q3.parallel` (Jamilla): What a sheep eats matters. Poor pasture, and even a good sheep grows less.
- `car.q3.close` (Zuzu): So the road and the grass both set limits. Good enough. Let's go!

---

## The Dream Frame (buildable or ideal)

Scene: the Zagros garage. Zuzu has drawn a super light frame. No number; a checklist of tools lights up.

| Id | Speaker | Line |
|---|---|---|
| car.dream.offer | Zuzu | Look at my drawing! The lightest frame ever. Let's build it! |
| car.dream.again | Zuzu | I still love that drawing. Which one can we build? |
| car.dream.jamilla | Jamilla | What's the starting point? What tools are on the wall? |
| car.dream.tools | Narrator | The dream frame needs a giant oven. The garage has a saw, a drill, bolts and a welder. |
| car.dream.failure | Zuzu | What's the failure point? ...Oh. We don't have the oven. |

**Predict** (`car.dream.predict`, Zuzu (thinking)): We leave in three days. Which frame gets us there?

| Choice | Feedback |
|---|---|
| A. The dream frame. It is the best design. | `car.dream.a` Zuzu: I tried. Without the oven, it stays a drawing. A drawing can't drive. |
| B. The steel tube frame we can make here. **(right)** | `car.dream.b` Zuzu: Yes. Heavier, but real. We can fix it here, too. |
| C. Wait until someone gives us an oven. | `car.dream.c` Jamilla: Three days go by, and we still have no car. |

**Name it**

- `car.dream.safety` (Narrator): A trained grown-up does the welding.
- `car.dream.name` (Zuzu): The best design is one we can really build, in time.
- `car.dream.keep` (Zuzu): I'm keeping the drawing. One day, with an oven.

---

## Quest 4: The Narrow Pass

Scene: a test track by a mountain pass, with a test dummy. **Two controls**, set one at a time:
**front zone** (soft to stiff) and **cabin** (soft to strong). Pictures show how hard the jolt is and how much the cabin bends. No torsion math.

| Id | Speaker | Line |
|---|---|---|
| car.q4.offer | Zuzu | Tight pass, big rocks. If we crash, what's the failure point? |
| car.q4.again | Zuzu | The dummy is ready. Let's test it. |
| car.q4.jamilla | Jamilla | What's the starting point? Where do the people sit? |
| car.q4.safety | Narrator | Only the dummy rides in crash tests. Real people wear seat belts on every trip. |

**Predict** (`car.q4.predict`, Zuzu (thinking)): How should we build the car?

| Choice | Feedback (Zuzu) |
|---|---|
| A. Stiff everywhere. | `car.q4.a` Test it. The cabin holds, but watch how hard the dummy jolts. |
| B. Soft everywhere. | `car.q4.b` Test it. The jolt is gentle at first, then the cabin crushes. |
| C. Soft front, strong cabin. **(right)** | `car.q4.c` Smart. Let's crash it and check. |

**Test lines**

| Id | When | Speaker | Line |
|---|---|---|---|
| car.q4.allstiff | stiff front, strong cabin | Zuzu | It stopped all at once. That's a big jolt for the dummy. |
| car.q4.allsoft | soft front, soft cabin | Zuzu | The cabin folded! There's no room left for the dummy. |
| car.q4.backward | stiff front, soft cabin | Zuzu | Worst one. A hard jolt and a bent cabin. |
| car.q4.good | soft front, strong cabin | Zuzu | The front squished. The cabin kept its shape. The stop took longer. |

**Name it**

- `car.q4.name` (Zuzu): Soft parts soak up the hit. Strong parts protect. One car needs both.
- `car.q4.parallel` (Jamilla): A camel has parts with different jobs, too. Strong legs carry. The hump saves food for later.
- `car.q4.close` (Zuzu): Front squishy, middle tough. Done!

---

## Quest 5: Electric Heart

Scene: the garage. The old engine is out. One number at a time: **wire heat** (game), then **price** (game).
Control: **battery voltage**, 400 or 800. The charging power stays the same in the main test.

| Id | Speaker | Line |
|---|---|---|
| car.q5.offer | Zuzu | This old engine wastes so much. Let's make the car electric! |
| car.q5.again | Zuzu | Two battery packs on the bench. Let's test them. |
| car.q5.safety | Narrator | Car batteries can give a deadly shock. Only a trained adult touches them. You test on the screen. |
| car.q5.jamilla | Jamilla | What's the starting point? Where do you drive, and how often? |
| car.q5.power | Zuzu | Volts are the push. Amps are the flow. Push times flow is power. |

**Predict** (`car.q5.predict`, Zuzu (thinking)): Same charging power, double the voltage. What happens to the heat in the wire?

| Choice | Feedback (Zuzu) |
|---|---|
| A. It doubles. | `car.q5.a` Not quite. Look at the flow. Double the push means half the flow. |
| B. It stays the same. | `car.q5.b` Not quite. The flow drops by half, so the heat drops too. |
| C. It drops to one quarter. **(right)** | `car.q5.c` Yes! Half the flow, and only a quarter of the heat. |

**Test lines**

| Id | When | Speaker | Line |
|---|---|---|---|
| car.q5.v400 | 400, same power | Zuzu | Wire heat: 100. That's our 400 pack. |
| car.q5.v800 | 800, same power | Zuzu | Wire heat: 25! Same power, half the flow. |
| car.q5.cost | show price | Zuzu | Wait. The 800 pack costs more. Its parts are harder to find. |
| car.q5.cells | show cells | Zuzu | It has more cells in a row. Each one has to be good. |
| car.q5.sameflow | optional: same flow | Zuzu | Same flow, double push: double the power. The wire heat stays the same. |
| car.q5.goal1 | goal: village trips | Jamilla | Short trips, and we charge all night. Do we need the costly one? |
| car.q5.goal2 | goal: long road | Jamilla | A long road, with fast stops to charge. What matters now? |

**Choose** (`car.q5.choose`, Zuzu (thinking)): Pick a pack for the goal on the card. Both can be right.

| Goal and choice | Feedback (Zuzu) |
|---|---|
| Village, 400 | `car.q5.g1.400` Good fit. Cheaper, easy parts, and all night to charge. |
| Village, 800 | `car.q5.g1.800` It works. But we paid for speed we don't use. |
| Long road, 800 | `car.q5.g2.800` Good fit, if the charger can do it. Less heat on fast stops. |
| Long road, 400 | `car.q5.g2.400` It works. But fast charging needs a big flow, so more heat. |

**Name it**

- `car.q5.name` (Zuzu): Same power, double the voltage, one quarter the wire heat. But it costs more.
- `car.q5.parallel` (Jamilla): A bigger animal may carry more, but you must care for more. Ask what the trip needs.
- `car.q5.space` (Zuzu): One day I'll need this for something that flies really high.

---

## All five done

| Id | Speaker | Line |
|---|---|---|
| car.done.zuzu | Zuzu | It runs! Cool, stops, rides, protects and charges. |
| car.done.jamilla | Jamilla | And what's the starting point next time? |
| car.done.lesson | Zuzu | What we need the car to do. There's no best car, only the best fit. |
| car.done.note | Narrator | Car build complete: five tests, five trade-offs. |

The region finishes only when these and Jamilla's Zagros husbandry quest are both done. That quest is not written here.

## Notes for engine and audio

- Predictions reuse the quiz box. Feedback is not read aloud today (card #531); these lines need that fix to be heard.
- A retry with the same text is not read again today (same card).
- No Persian or Kurdish words are used here. The repo marks its greetings for native review.
