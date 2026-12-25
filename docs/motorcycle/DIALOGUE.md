# Motorcycle dialogue (cards #586 MOTO-9, facts in `FACTS.md` for #578 MOTO-1)

Docs only. Nothing here is wired into the game. Facts behind every line are in `FACTS.md`.

## 1. How to use this file

- **Order:** steering (M1), clutch (M2), engine balance (M3), chain (M4), countersteering (M5). Jamilla's herd quest (J1) opens after M1 and sits in the same scene (cards #580-#585).
- **Loop:** need, predict, test, name. A right guess never skips the test. A wrong guess is never punished.
- **Speakers:** `Zuzu`, `Zuzu (thinking)` for guesses, `Jamilla`, `Notebook` (the code's narrator).
- **Voice:** Zuzu is practical and impatient: he wants to try it now. Jamilla slows him down with one question.
- **Once / again:** `intro` plays once per save. `again` plays on later presses.
- **Speech:** today the game does not read right/wrong feedback aloud (`docs/DIALOGUE.md` fault D3, card #531). The feedback lines here need that fix.
- **Names:** no new person is added. The flock owner is a board with a log, per card #226.
- **Numbers:** no angles, wheelbases or feed amounts are shown to the child.
- **Sliders:** all values are game values. Each slider has a middle zone (the "sweet spot") or a real cost.
- **Keys:** `moto.<quest>.<beat>`. They are proposals; no code uses them yet.

## 2. Arrival

| Key | Speaker | Line |
|---|---|---|
| `moto.open.intro1` | Zuzu | A motorcycle! Let's go. I want to ride it now. |
| `moto.open.intro2` | Jamilla | First we make it safe. Five things to set up. |
| `moto.open.intro3` | Zuzu | Five? Fine. Which one is first? |
| `moto.open.intro4` | Notebook | Start at the front fork. |
| `moto.open.again` | Jamilla | Pick a part. We test one thing at a time. |

## 3. M1: Steering (fork lean)

One slider: **Fork: upright ↔ leaned back**. Two meters: **Holds straight** and **Turns quick**.

| Key | Speaker | Line |
|---|---|---|
| `moto.steer.need1` | Zuzu | This bike wobbles on the long road. |
| `moto.steer.need2` | Zuzu | And it has to make the tight bends too. |
| `moto.steer.need3` | Jamilla | Look at the fork. It can lean back more or less. |
| `moto.steer.predict` | Zuzu (thinking) | I lean the fork back more. What happens? |
| `moto.steer.a` | choice | It holds straight better, but turns slower. ✔ |
| `moto.steer.b` | choice | It holds straight better and turns faster. |
| `moto.steer.c` | choice | Nothing changes. |
| `moto.steer.right` | Jamilla | Good guess. Now prove it on the road. |
| `moto.steer.wrong_b` | Jamilla | I wish! More steady means slower to turn. Test it and see. |
| `moto.steer.wrong_c` | Jamilla | It does change. Move the slider and watch both meters. |
| `moto.steer.hint` | Notebook | Move one slider. Watch two meters. |
| `moto.steer.test_upright` | Zuzu | Whoa, it turns fast. But it shakes on the straight! |
| `moto.steer.test_back` | Zuzu | Now it goes straight. But the bend takes forever. |
| `moto.steer.test_mid` | Zuzu | That works. Steady enough, and it still turns. |
| `moto.steer.name` | Notebook | This is steering shape. More steady means slower to turn. |
| `moto.steer.done` | Jamilla | You did not get the most of both. You picked a good mix. |
| `moto.steer.again` | Zuzu | A long road or a twisty one? I'd set it differently. |

## 4. M2: Clutch

One slider: **Clutch lever: pulled in ↔ let out**. Pulled in means no power. Two meters: **Power to wheel** and **Stall danger**. The engine gets a little gas, held the same.

| Key | Speaker | Line |
|---|---|---|
| `moto.clutch.need1` | Zuzu | Engine's on. In gear. Here we go! |
| `moto.clutch.need2` | Notebook | The engine stopped. |
| `moto.clutch.need3` | Zuzu | What? I only let go of the lever! |
| `moto.clutch.need4` | Jamilla | All at once. Let's think before round two. |
| `moto.clutch.predict` | Zuzu (thinking) | How do I start without stopping the engine? |
| `moto.clutch.a` | choice | Let the lever out slowly. ✔ |
| `moto.clutch.b` | choice | Let go of the lever fast. |
| `moto.clutch.c` | choice | Keep the lever pulled in the whole time. |
| `moto.clutch.right` | Jamilla | Yes. Now try it. Slow hand. |
| `moto.clutch.wrong_b` | Jamilla | That is what just happened. The wheel asked for too much, too soon. |
| `moto.clutch.wrong_c` | Jamilla | The engine stays on, but no power gets to the wheel. |
| `moto.clutch.hint` | Notebook | Find the spot where the bike starts to creep. |
| `moto.clutch.test_dump` | Zuzu | Stalled again. Okay, okay. Slower. |
| `moto.clutch.test_in` | Zuzu | It's running, but we're just sitting here. |
| `moto.clutch.test_ease` | Zuzu | It's creeping... it's moving! |
| `moto.clutch.name` | Notebook | This is the clutch. It lets the power through a little at a time. |
| `moto.clutch.how` | Jamilla | Inside are flat plates. Springs squeeze them together. |
| `moto.clutch.how2` | Jamilla | Pull the lever and the squeeze lets up. The plates can slip. |
| `moto.clutch.done` | Zuzu | Slow hand, then go. Got it. |
| `moto.clutch.again` | Zuzu | I can feel the spot now. |

## 5. M3: Engine balance

One slider: **Balance weight: light ↔ heavy**. Two meters: **Shake** and **Engine weight**. Shake is lowest at a matched weight and rises on both sides. Engine weight only goes up. (See `FACTS.md` B4: the spec's "heavier means less shake" is not right.)

| Key | Speaker | Line |
|---|---|---|
| `moto.bal.need1` | Zuzu | My hands are buzzing. The mirror is a blur. |
| `moto.bal.need2` | Jamilla | Parts inside move back and forth very fast. That shakes. |
| `moto.bal.need3` | Jamilla | A spinning weight can push back against the shake. |
| `moto.bal.predict` | Zuzu (thinking) | What if I use the biggest weight I can find? |
| `moto.bal.a` | choice | Too big can shake again, and the engine gets heavy. ✔ |
| `moto.bal.b` | choice | Bigger is always smoother. |
| `moto.bal.c` | choice | The engine gets lighter. |
| `moto.bal.right` | Jamilla | Good thinking. Now find the weight that fits. |
| `moto.bal.wrong_b` | Jamilla | A push back must be the right size. Try the biggest one. |
| `moto.bal.wrong_c` | Jamilla | You are adding metal. Watch the weight meter. |
| `moto.bal.hint` | Notebook | Go up slowly. Stop where the shake is smallest. |
| `moto.bal.test_light` | Zuzu | Still buzzing. My teeth are buzzing! |
| `moto.bal.test_heavy` | Zuzu | It's shaking again, and it's heavy. Too much. |
| `moto.bal.test_mid` | Zuzu | Smooth. I can see the mirror. |
| `moto.bal.name` | Notebook | This is balancing. It cuts the shake, but it adds weight. |
| `moto.bal.done` | Jamilla | Some shake is left. That is normal for an engine. |
| `moto.bal.again` | Zuzu | Smooth costs weight. I'll take a little of both. |

## 6. M4: Chain and back wheel

One slider: **Swingarm pivot: low ↔ high**. Two meters: **Back sinks** and **Rear grip**. The **swingarm** is the arm that holds the back wheel. The pivot is its hinge.

| Key | Speaker | Line |
|---|---|---|
| `moto.chain.need1` | Zuzu | I give it gas and the back end drops! |
| `moto.chain.need2` | Jamilla | Speeding up pushes weight onto the back wheel. |
| `moto.chain.need3` | Jamilla | The chain pulls too. It can help hold the back up. |
| `moto.chain.need4` | Jamilla | How much help depends on where this hinge sits. |
| `moto.chain.predict` | Zuzu (thinking) | So should I put the hinge as high as it goes? |
| `moto.chain.a` | choice | No. Somewhere in the middle works best. ✔ |
| `moto.chain.b` | choice | Yes. Higher is always better. |
| `moto.chain.c` | choice | The hinge makes no difference. |
| `moto.chain.right` | Jamilla | Yes. Now find that middle spot. |
| `moto.chain.wrong_b` | Jamilla | Too much help lifts the back and makes it stiff. Try it. |
| `moto.chain.wrong_c` | Jamilla | Move the hinge, then give it gas. Watch the back. |
| `moto.chain.hint` | Notebook | Change the hinge. Then press Go and watch. |
| `moto.chain.test_low` | Zuzu | The back sinks and the front feels floaty. |
| `moto.chain.test_high` | Zuzu | Now the back pops up and feels stiff. The tire slips! |
| `moto.chain.test_mid` | Zuzu | It stays put. The tire holds on. |
| `moto.chain.name` | Notebook | Sinking is called squat. The chain can fight squat. The hinge sets how much. |
| `moto.chain.done` | Zuzu | Not too low, not too high. Good. |
| `moto.chain.again` | Zuzu | Gas on, back steady. That's the one. |

## 7. M5: Countersteering challenge

No slider. Two buttons: **Push left grip** and **Push right grip**. The road bends left. The child sees the front wheel, the tires and the lean, in slow motion. It starts at riding speed.

| Key | Speaker | Line |
|---|---|---|
| `moto.counter.need1` | Zuzu | Left bend coming. Easy. I turn left. |
| `moto.counter.need2` | Jamilla | At speed there is a trick. Guess first. |
| `moto.counter.safety` | Jamilla | Try this in the game only, not on your real bike. |
| `moto.counter.predict` | Zuzu (thinking) | I want to go left. Which grip do I push forward? |
| `moto.counter.a` | choice | Push the left grip. ✔ |
| `moto.counter.b` | choice | Push the right grip. |
| `moto.counter.right` | Jamilla | Yes! Now watch the tires. |
| `moto.counter.wrong_b` | Jamilla | Most people guess that. Try it and watch. |
| `moto.counter.test_wrong` | Zuzu | Hey! I went right! |
| `moto.counter.hint` | Notebook | To go left, push left. |
| `moto.counter.step1` | Notebook | Push left. The front wheel points a tiny bit right. |
| `moto.counter.step2` | Notebook | The tires roll out to the right, from under you. |
| `moto.counter.step3` | Notebook | So the bike leans left. |
| `moto.counter.step4` | Notebook | Now it turns left. |
| `moto.counter.name` | Notebook | This is countersteering. Push left, lean left, go left. |
| `moto.counter.done` | Zuzu | Weird. But it works. Again! |
| `moto.counter.again` | Zuzu | Push left, go left. I've got it. |

For the second round the road bends right. Use `moto.counter.r2.predict` (Zuzu (thinking)): "Right bend now. Which grip?" Right: "Push right. You've got the pattern." Wrong: "Think of the tires. Which way must the bike lean?"

## 8. J1: Jamilla's flock (feed and milk)

Same scene, both sliders visible: Zuzu's fork slider and Jamilla's **Feed scoop: small ↔ large**. Two meters: **Milk** and **Belly comfort**. The animals are goats and sheep. The flock board shows the log. Feed changes over several game days, never all at once. Animals are never hurt or shown very ill.

| Key | Speaker | Line |
|---|---|---|
| `moto.herd.need1` | Jamilla | The flock needs a feeding plan. Come help. |
| `moto.herd.need2` | Zuzu | Easy. Give them a huge pile. More milk! |
| `moto.herd.need3` | Jamilla | Hmm. Guess first, then we test a small change. |
| `moto.herd.predict` | Zuzu (thinking) | We keep adding grain. What happens to the milk? |
| `moto.herd.a` | choice | It goes up, then stops rising. ✔ |
| `moto.herd.b` | choice | It keeps going up forever. |
| `moto.herd.c` | choice | Grain makes no difference. |
| `moto.herd.right` | Jamilla | Good. Each body has a limit. Let's find it. |
| `moto.herd.wrong_b` | Jamilla | A goat is not a bucket. Watch where the milk line stops. |
| `moto.herd.wrong_c` | Jamilla | Food does matter. Add a little and check the log. |
| `moto.herd.hint` | Notebook | Add a little. Wait some days. Read both meters. |
| `moto.herd.test_low` | Jamilla | They are hungry, and there is less milk. |
| `moto.herd.test_high` | Jamilla | Her belly is upset, and the milk did not grow. |
| `moto.herd.test_fast` | Jamilla | Too quick a change. Their bellies need time. |
| `moto.herd.test_mid` | Jamilla | Good milk and a happy belly. That is the plan. |
| `moto.herd.name` | Notebook | More feed helps only up to a point. This is the ceiling. |
| `moto.herd.safety` | Jamilla | With real animals, ask the keeper or a vet first. |
| `moto.herd.link` | Zuzu | Like my fork. One slider, two things to watch. |
| `moto.herd.done` | Jamilla | Exactly. More is not always better. |
| `moto.herd.again` | Jamilla | Check the log. Are they still comfy? |

## 9. All done

| Key | Speaker | Line |
|---|---|---|
| `moto.finish.1` | Notebook | All five parts are set up. |
| `moto.finish.2` | Zuzu | Now can we ride? Please? |
| `moto.finish.3` | Jamilla | Now we ride. You tested every part. |
| `moto.finish.again` | Zuzu | Steering, clutch, balance, chain, push. Ready. |

`moto.finish.1` needs all five motorcycle quests. The flock quest is separate and does not block it.

## 10. Notes for engine and audio

- Give choices in shuffled order. The ✔ marks the answer in this file only.
- A retry line must differ from the line before it, or the game will not read it again (`docs/DIALOGUE.md` section 1).
- "lean" in `moto.counter.step3` needs a picture. Words alone will not land.
- M3 and M4 need a model with a best middle value, not a straight line. See `FACTS.md` B4 and C3.
