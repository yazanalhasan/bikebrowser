# Spaceship: six quests and Jamilla's parallels (card SHIP-1, #597)

Docs only. Writing for engine and audio; nothing here is wired into the game.
Follows `SPACESHIP-SPEC-20261225.md` with its lead notes, and the character sheets in `docs/DIALOGUE.md`. Science behind each line: `FACTS.md`.

## Writing rules used

- **Zuzu:** practical and impatient. He wants to try it now. He names the idea only after he has seen it.
- **Jamilla:** bright big sister. Shows the living thing first, says one thing, lets him try. English only here.
- **Narrator** (`NARRATOR`, Zuzu's notebook): instructions and readouts.
- Age 9: short sentences, one idea per line, no formulas, no real-world numbers.
- A welcome plays once. A repeat press gets the short line.
- Every prediction is a free guess. A wrong guess is never punished. Feedback plays **after** the test, so he sees it first.
- No new people. No real launch site is claimed.
- Line IDs: `Q1.open` and so on. `{braces}` are values from the game.

## Voice and engine notes

- Wrong-answer feedback, hints and "Correct!" are not read aloud today (card #531). These lines need that fix to be heard.
- The same text twice in a row is not spoken again, so retry lines differ from first lines.
- Car, plane, motorcycle, boat and Jamilla results are **inputs** (lead note 7). Each "carry-over" line has a fallback for a save without that result.

---

## Quest 1: Heavy or fast?

One slider: **Fuel** (a little to a lot). Two readouts, always both: **Start push** and **Top speed**. Past the limit the ship does not lift.

| ID | Speaker | Line |
|---|---|---|
| Q1.open | Zuzu | A real ship on a real pad. Can we launch it now? |
| Q1.task | Narrator | Not yet. Pick how much fuel to load. |
| Q1.carry | Zuzu | My plane test showed how hard we can push. I'm using that. |
| Q1.carry_none | Zuzu | We have a basic engine. Fine. Let's test it. |
| Q1.repeat | Zuzu | Fuel first. Then we fly. |
| Q1.predict | Zuzu (thinking) | If I add more fuel, what happens? |

| Choice | Result | Feedback after the test (Zuzu) |
|---|---|---|
| A. Slow start, but faster at the end | right | Yes! It crawled off the pad. Then it got really fast. |
| B. Fast start and fast at the end | wrong | Nope. All that fuel was heavy. Slow start. But look at the top speed. |
| C. Slower the whole way | wrong | Only at the start. Fuel burns off, the ship gets lighter, and off it goes. |

| ID | Speaker | Line |
|---|---|---|
| Q1.low | Zuzu | Quick off the pad. Then the tank is empty. Too soon! |
| Q1.over | Zuzu | It's just sitting there. Too heavy to lift! |
| Q1.good | Zuzu | It lifts, and it keeps going. That's the one. |
| Q1.name | Zuzu | More fuel means a slower start and a faster finish. Up to a point. |
| Q1.done | Narrator | Fuel amount saved. Next: what does fuel burn with? |

**Jamilla**

| ID | Line |
|---|---|
| J1.open | Look at this elephant. See how much is in the food pile? |
| J1.one | A big body needs a lot of food. Every single day. |
| J1.try | You set the food. Watch if the elephant can keep working. |
| J1.link | Your ship is like that. Big things need big supplies. |

---

## Quest 2: Bring your own

One slider: **Oxidizer** (none to too much). Readout: **Push**. Push is zero with none, best in the middle, lower again with too much. Start the slider at none.

| ID | Speaker | Line |
|---|---|---|
| Q2.open | Zuzu | We're in space. I'm hitting go. Why is nothing happening? |
| Q2.task | Narrator | A plane takes oxygen from the air. There is no air here. |
| Q2.repeat | Zuzu | Come on, engine. You need something to burn with. |
| Q2.predict | Zuzu (thinking) | With no air outside, can a rocket still burn fuel? |

| Choice | Result | Feedback after the test (Zuzu) |
|---|---|---|
| A. Yes, if it brings its own oxidizer | right | Got it. It brought what it needed, and it's burning. |
| B. No, nothing burns in space | wrong | Watch. I put oxidizer in the tank, and it burns. No outside air needed. |
| C. Yes, it pulls in air from space | wrong | There's no air out there to pull. It has to come from our own tank. |

| ID | Speaker | Line |
|---|---|---|
| Q2.none | Zuzu | Zero push. Fuel alone just sits there. |
| Q2.low | Zuzu | A weak push. It wants more. |
| Q2.over | Zuzu | More was worse? Okay. There's a best mix. |
| Q2.good | Zuzu | Strong push. Lock it in! |
| Q2.name | Zuzu | A plane borrows air. A rocket brings its own. And the mix has to be right. |
| Q2.done | Narrator | Mix saved. The ship can push in space. |

**Jamilla**

| ID | Line |
|---|---|
| J2.open | Look where this water buffalo works. What does this field not give it? |
| J2.one | If a place does not have what you need, you bring it. |
| J2.try | Pack what the buffalo needs for a day out here. |
| J2.link | Space gives your rocket no air. So you pack it. |

*Replaces the spec's nose-ring line (lead note 2).*

---

## Quest 3: Drop the empty tank

One slider: **Stages** (1, 2, 3). Readouts: **Speed reached** and **Things that can break**. One stage falls short. Two and three can both make it; three is not automatically best.

| ID | Speaker | Line |
|---|---|---|
| Q3.open | Zuzu | One big tank, and we still fall short. Ugh. What's slowing us? |
| Q3.task | Narrator | Choose how many stages the ship has. |
| Q3.repeat | Zuzu | That empty tank is just dead weight. |
| Q3.predict | Zuzu (thinking) | If the ship drops an empty tank, what happens? |

| Choice | Result | Feedback after the test (Zuzu) |
|---|---|---|
| A. It gets lighter and speeds up easier | right | Yep. Bye, empty tank! The rest of us zoomed. |
| B. It gets heavier | wrong | Other way. That tank is gone, so there's less to push. |
| C. Nothing changes, it was empty | wrong | Empty still weighs something. Drop it and see us jump. |

| ID | Speaker | Line |
|---|---|---|
| Q3.one | Zuzu | One stage. Dragging that empty tank all the way. Not enough. |
| Q3.two | Zuzu | Two stages made it. One drop, and we're up. |
| Q3.three | Zuzu | Three made it too. But that's one more thing that can jam. |
| Q3.name | Zuzu | Drop what's empty. It isn't waste. But every drop can go wrong. |
| Q3.done | Narrator | Stages saved. |

**Jamilla**

| ID | Line |
|---|---|
| J3.open | Remember the camels? Look how this one stands with a heavy load. |
| J3.open_none | Look at this camel. See how it stands with a heavy load? |
| J3.one | Every back has a limit. |
| J3.try | Take bags off until the camel walks easily. |
| J3.link | Your ship takes its own bags off while it flies. |

---

## Quest 4: The hot way home

One slider: **Shield** (thin to thick). Readouts: **Heat inside** and **Launch weight**. The game's shield is the wearing-away kind; the art should show it charred and thinner afterwards.

| ID | Speaker | Line |
|---|---|---|
| Q4.open | Zuzu | Heading home! Wait. Why is the front glowing? |
| Q4.task | Narrator | The ship hits the air very fast. Choose a heat shield. |
| Q4.repeat | Zuzu | Pick a shield. I don't want toast. |
| Q4.predict | Zuzu (thinking) | A thicker shield is safer. What else does it do? |

| Choice | Result | Feedback after the test (Zuzu) |
|---|---|---|
| A. Makes the ship heavier, so launch needs more fuel | right | Right. Safe coming home, but we paid for it going up. |
| B. Makes the ship lighter | wrong | Nope. Thicker means more stuff. More stuff weighs more. |
| C. Nothing, it only matters coming home | wrong | We carry it the whole trip. Check the launch weight. |

| ID | Speaker | Line |
|---|---|---|
| Q4.thin | Zuzu | Too thin! It wore right through. Run it again. |
| Q4.thick | Zuzu | Super safe. And super heavy. We can barely lift off. |
| Q4.good | Zuzu | A bit of shield left over, and still light enough. Nice. |
| Q4.name | Zuzu | This shield wears away so the ship doesn't. |
| Q4.more | Narrator | Not all shields do this. The Space Shuttle's tiles were made to be used again. |
| Q4.done | Narrator | Shield saved. |

**Jamilla**

| ID | Line |
|---|---|
| J4.open | Look at the tree bark. See the rough outer layer? |
| J4.one | The outside can take the damage so the inside stays safe. |
| J4.try | Pick how thick a cover this young tree needs. |
| J4.link | Your ship needs a tough coat too. Just not too heavy. |

*The spec repeats the elephant here. Bark fits "outer layer protects the core" better; the lead may keep the elephant instead.*

---

## Quest 5: A tiny Earth

One slider: **Recycling** (none to a lot; never 100%). Readouts: **Air, water and food left**, **Machine weight**, **Power used**.

| ID | Speaker | Line |
|---|---|---|
| Q5.open | Zuzu | That's all our water? Who's bringing more? |
| Q5.task | Narrator | Nobody can bring more on this trip. Choose how much to reuse. |
| Q5.repeat | Zuzu | Check the tanks again. They're going down. |
| Q5.predict | Zuzu (thinking) | If we reuse water and air, what happens? |

| Choice | Result | Feedback after the test (Zuzu) |
|---|---|---|
| A. Supplies last longer, but the machines cost weight and power | right | Yes. Less runs out. But those machines are hungry and heavy. |
| B. Supplies last forever for free | wrong | I wish. A little still gets lost. And the machines need power. |
| C. Supplies run out faster | wrong | Look, the tanks drop slower now. Reusing helps. |

| ID | Speaker | Line |
|---|---|---|
| Q5.open_loop | Zuzu | Use it once and toss it? We run dry way too fast. |
| Q5.heavy | Zuzu | Great recycling. Now the ship's too heavy and short on power. |
| Q5.good | Zuzu | We last the trip, and we can still fly. |
| Q5.name | Zuzu | The ship is a tiny Earth. Reuse a lot. Pack some extra. |
| Q5.done | Narrator | Life support saved. Jamilla has been waiting for this. |

**Jamilla** (same scene: he builds the ship, she designs the life inside it)

| ID | Line |
|---|---|
| J5.open | Look in this jar. Tiny living things, all helping each other. |
| J5.one | Imagine one makes what another one needs. |
| J5.try | You keep the air moving. I'll pick the team of microbes. |
| J5.carry | Every place we visited taught me something. I'm using all of it. |
| J5.carry_none | We know a few tricks. Let's see what they can do. |
| J5.link | Your machines and my microbes do the same job. They give things back. |
| J5.safe | Before we let anything out, we ask: could it hurt that world? |

| ID | Speaker | Line |
|---|---|---|
| Q5.zuzu_reply | Zuzu | Fine, fine. Check first. Then go. |

---

## Quest 6: Wait for Mars

One slider: **Launch day** (early to late). A moving picture shows Earth, Mars and the ship's path. Readout: **Can we reach Mars?** No month or year numbers on screen.

| ID | Speaker | Line |
|---|---|---|
| Q6.open | Zuzu | Ship's ready. I'm ready. Go! |
| Q6.task | Narrator | Mars is moving. So is Earth. Pick your launch day. |
| Q6.repeat | Zuzu | Still waiting on a planet. Unbelievable. |
| Q6.predict | Zuzu (thinking) | If we miss the good time, what then? |

| Choice | Result | Feedback after the test (Zuzu) |
|---|---|---|
| A. We wait a long time for the next one | right | Yeah. A really long wait. So let's not miss it. |
| B. We can just go tomorrow | wrong | Tomorrow is still the wrong spot. Watch where Mars ends up. |
| C. We fly a bit faster and catch up | wrong | With what fuel? This ship can't. We wait for the next window. |

| ID | Speaker | Line |
|---|---|---|
| Q6.early | Zuzu | Too soon. We get there and Mars isn't there. |
| Q6.late | Zuzu | Too late. Mars has moved on. |
| Q6.good | Zuzu | The paths meet! Go, go, go! |
| Q6.name | Zuzu | You aim where Mars will be. Miss the day, and you wait. |
| Q6.done | Narrator | Launch day saved. |

*Optional, needs the lead's yes (FACTS.md M1):* `Q6.fact` Narrator: "A good time for Mars comes about every 26 months."

**Jamilla**

| ID | Line |
|---|---|
| J6.open | Remember the boats waiting for the wind? |
| J6.open_none | Sailors watch for the wind to turn. |
| J6.one | Some things you can't hurry. You get ready, and you wait. |
| J6.try | Pick the day to send the trading boat across. |
| J6.link | The sailors waited for wind. You wait for Mars. |

---

## Ending: arrival and staying

| ID | Speaker | Line |
|---|---|---|
| END.1 | Zuzu | Ship checks out. It can get there. |
| END.2 | Jamilla | My microbes pass the tests. They can live there. |
| END.3 | Zuzu | So mine gets us there. |
| END.4 | Jamilla | And mine helps us stay. |
| END.5 | Narrator | All tests done. This mission runs in the lab first. |

`END.2` plays only if her test passed. Otherwise: `END.2b` Jamilla: "Not yet. Let me change the team and try again."

## Open

- **Lead:** J4 uses bark instead of the elephant. J6 says only "trading boat"; name the Swahili quest's real cargo once built.
- **Lead:** turn on `Q6.fact`?
- **Engine:** carry-over flags for plane thrust, Jamilla's stage results and her Arabia and Swahili quests; spoken feedback (#531).
