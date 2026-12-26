/**
 * Husbandry Progress Data (HUS-D1, board card #297).
 *
 * One record per species for the husbandry arm: 4 lab-bench animals, 5
 * culture animals, 12 regional flagships. PURE DATA, no scene code, no real
 * measurements: every number a player sees is a "game unit".
 *
 * Sits beside biology.js and ecology.js and shares their property-based style.
 * #281 proposes a biologyProgress module: share ONE gene-module vocabulary
 * with it, do not duplicate it. `designLife` is RESERVED here (default null);
 * the stage-7 capstone (#281/#283) will fill it with trait knobs.
 *
 * Fields
 *   id, species        stable snake_case id and a kid-readable name
 *   layer              'science_bench' | 'culture' | 'flagship'
 *   regionId           a regions.js id (andes, turkish, persian, arabian,
 *                      swahili, chinese) or 'science_bench'. Lab AND culture
 *                      cards are not tied to one region, so they use
 *                      'science_bench'; flagships always have a real region.
 *   culturalAnchor     one line of setting. Real-world origin claims are NOT
 *                      written here; they wait for the fact cards.
 *   lesson, observable, concept, zuzuParallel   kid text (9-year-old reader)
 *   slider             {id, lowLabel, highLabel, min, max, unit:'game units'}
 *   meetingPoint       flagships: {zuzuSystem, curveId} naming ONE shared
 *                      curve the Zuzu-side system also reads; others null
 *   factKeys           stems of docs/husbandry/facts/<stem>.md fact cards
 *   verified           false until every real-world claim a record's text
 *                      leans on is cleared by its fact card (ruling #286)
 *   designLife         reserved, null
 *   kidSafeNote        what the art and text must not show
 *
 * Kid-safe (ruling #111 and card rules): humane framing, nothing hurt or
 * hunted, herd sizes as abstract bars, no real dosing, no politics, no real
 * people, herders are role signs (no drawn people).
 */

export const SCIENCE_BENCH = 'science_bench';
/**
 * Meeting-point curves (#303): ONE table that the husbandry bench and the Zuzu
 * side both read. Game figures, not measurements.
 *   andes_altitude_load: the share of full push left at a height. Nothing is
 *   lost up to baseM, then lossPerKm for each 1000 m, never below floor.
 *   Read by altiplanoRoute.riderPower (Zuzu's legs) and the llama bench.
 */
export const MEETING_CURVES = Object.freeze({
  andes_altitude_load: Object.freeze({ baseM: 1500, lossPerKm: 0.07, floor: 0.4 }),
});

export function curveFraction(curveId, altitudeM) {
  const c = MEETING_CURVES[curveId];
  if (!c) throw new RangeError(`unknown curve ${curveId}`);
  const above = Math.max(0, altitudeM - c.baseM) / 1000;
  return Math.max(c.floor, 1 - c.lossPerKm * above);
}

export const HUSBANDRY_LAYERS = Object.freeze(['science_bench', 'culture', 'flagship']);

function deepFreeze(o) {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.values(o).forEach(deepFreeze);
    Object.freeze(o);
  }
  return o;
}

const RECORDS = [
  {
    "id": "fruit_fly",
    "species": "Fruit fly",
    "layer": "science_bench",
    "regionId": "science_bench",
    "culturalAnchor": "A lab-bench classic; origin story left out until its fact card clears it.",
    "lesson": "Warmth changes how fast a small animal grows up.",
    "slider": {
      "id": "fly_temperature",
      "lowLabel": "cool",
      "highLabel": "warm",
      "min": 0,
      "max": 10,
      "unit": "game units"
    },
    "observable": "A generation counter ticks up over a fixed stretch of time.",
    "concept": "Temperature sets the pace of development.",
    "zuzuParallel": null,
    "meetingPoint": null,
    "factKeys": [
      "lab-strains"
    ],
    "designLife": null,
    "kidSafeNote": "Lab animals are helpers in careful tests. Show friendly sprites and abstract dots only.",
    "verified": false
  },
  {
    "id": "zebrafish",
    "species": "Zebrafish",
    "layer": "science_bench",
    "regionId": "science_bench",
    "culturalAnchor": "A lab-bench classic; origin story left out until its fact card clears it.",
    "lesson": "Growing up has a window of time, not a single moment.",
    "slider": {
      "id": "fish_water_temperature",
      "lowLabel": "cool water",
      "highLabel": "warm water",
      "min": 0,
      "max": 10,
      "unit": "game units"
    },
    "observable": "A row of abstract stage dots lights up as the window opens and closes.",
    "concept": "A window of time, not a single moment.",
    "zuzuParallel": null,
    "meetingPoint": null,
    "factKeys": [
      "lab-strains"
    ],
    "designLife": null,
    "kidSafeNote": "Embryos are shown only as abstract stage dots, never as real images.",
    "verified": false
  },
  {
    "id": "lab_mouse",
    "species": "Lab mouse",
    "layer": "science_bench",
    "regionId": "science_bench",
    "culturalAnchor": "Strain history waits for its fact card; the game shows only an invented strain.",
    "lesson": "A uniform strain makes fair tests but loses variety.",
    "slider": {
      "id": "mouse_inbreeding_generations",
      "lowLabel": "few generations",
      "highLabel": "many generations",
      "min": 0,
      "max": 10,
      "unit": "game units"
    },
    "observable": "A uniformity bar rises while a variety bar falls.",
    "concept": "A uniform strain makes fair tests but loses variety.",
    "zuzuParallel": null,
    "meetingPoint": null,
    "factKeys": [
      "lab-strains"
    ],
    "designLife": null,
    "kidSafeNote": "Lab animals are helpers in careful tests. Show friendly sprites and abstract dots only.",
    "verified": false
  },
  {
    "id": "lab_rat",
    "species": "Lab rat",
    "layer": "science_bench",
    "regionId": "science_bench",
    "culturalAnchor": "Strain history waits for its fact card; the game shows only an invented strain.",
    "lesson": "A small starting group loses variety.",
    "slider": {
      "id": "rat_wild_founders",
      "lowLabel": "few founders",
      "highLabel": "many founders",
      "min": 0,
      "max": 10,
      "unit": "game units"
    },
    "observable": "A variety bar shows how much is kept from the starting group.",
    "concept": "A small starting group loses variety (the founder effect).",
    "zuzuParallel": null,
    "meetingPoint": null,
    "factKeys": [
      "lab-strains"
    ],
    "designLife": null,
    "kidSafeNote": "Lab animals are helpers in careful tests. Show friendly sprites and abstract dots only.",
    "verified": false
  },
  {
    "id": "dog",
    "species": "Dog",
    "layer": "culture",
    "regionId": "science_bench",
    "culturalAnchor": "Different cultures shaped different dogs; named breeds appear only as invented 'imagine a breed that...' examples.",
    "lesson": "Different jobs and places pull dogs toward different traits.",
    "slider": {
      "id": "dog_selection_pressure",
      "lowLabel": "light pressure",
      "highLabel": "strong pressure",
      "min": 0,
      "max": 10,
      "unit": "game units"
    },
    "observable": "A trait bar shifts a little more each generation.",
    "concept": "Selection pressure moves a trait over generations.",
    "zuzuParallel": null,
    "meetingPoint": null,
    "factKeys": [
      "dog-breeds"
    ],
    "designLife": null,
    "kidSafeNote": "Humane framing. Animals shown as friendly or wary sprites; nothing is hunted or hurt.",
    "verified": false
  },
  {
    "id": "silver_fox",
    "species": "Silver fox",
    "layer": "culture",
    "regionId": "science_bench",
    "culturalAnchor": "A famous long study of tameness; its starting stock is left out until the fact card clears it.",
    "lesson": "Choosing for one trait changes the whole group, and a control group shows what would have happened anyway.",
    "slider": {
      "id": "fox_selection_intensity",
      "lowLabel": "pick loosely",
      "highLabel": "pick strictly",
      "min": 0,
      "max": 10,
      "unit": "game units"
    },
    "observable": "A tameness bar for the chosen group sits beside a bar for the control group.",
    "concept": "Control and starting population.",
    "zuzuParallel": null,
    "meetingPoint": null,
    "factKeys": [
      "fox-tameness"
    ],
    "designLife": null,
    "kidSafeNote": "Foxes are friendly or wary sprites only.",
    "verified": false
  },
  {
    "id": "horse",
    "species": "Horse",
    "layer": "culture",
    "regionId": "science_bench",
    "culturalAnchor": "Horses sit on a continuum from wild to working; dates and places wait for the fact card.",
    "lesson": "One body cannot be best at every task.",
    "slider": {
      "id": "horse_build",
      "lowLabel": "light and fast",
      "highLabel": "heavy and strong",
      "min": 0,
      "max": 10,
      "unit": "game units"
    },
    "observable": "A speed bar and a pulling-strength bar trade places.",
    "concept": "One body cannot be best at every task.",
    "zuzuParallel": null,
    "meetingPoint": null,
    "factKeys": [
      "horse-domestication"
    ],
    "designLife": null,
    "kidSafeNote": "Humane framing. Animals shown as friendly or wary sprites; nothing is hunted or hurt.",
    "verified": false
  },
  {
    "id": "cattle",
    "species": "Cattle",
    "layer": "culture",
    "regionId": "science_bench",
    "culturalAnchor": "Cattle can be kept for pulling or for milk; origin claims wait for the fact card.",
    "lesson": "Choosing for one job costs a little of another.",
    "slider": {
      "id": "cattle_job_focus",
      "lowLabel": "pulling work",
      "highLabel": "milk",
      "min": 0,
      "max": 10,
      "unit": "game units"
    },
    "observable": "A pulling bar and a milk bar trade places.",
    "concept": "Selection for one job costs another.",
    "zuzuParallel": null,
    "meetingPoint": null,
    "factKeys": [
      "cattle-zebu"
    ],
    "designLife": null,
    "kidSafeNote": "Humane framing. Animals shown as friendly or wary sprites; nothing is hunted or hurt.",
    "verified": false
  },
  {
    "id": "cat",
    "species": "Cat",
    "layer": "culture",
    "regionId": "science_bench",
    "culturalAnchor": "Cats and grain stores: an invented story of two sides helping each other by accident.",
    "lesson": "More mice near the grain bring cats to stay, and the grain stays safe.",
    "slider": {
      "id": "cat_mouse_density",
      "lowLabel": "few mice",
      "highLabel": "many mice",
      "min": 0,
      "max": 10,
      "unit": "game units"
    },
    "observable": "A staying-time bar for cats rises and falls with mouse dots.",
    "concept": "Commensalism: both sides gain without anyone planning it.",
    "zuzuParallel": null,
    "meetingPoint": null,
    "factKeys": [
      "cat-history"
    ],
    "designLife": null,
    "kidSafeNote": "Mice are dots and nothing is hunted on screen.",
    "verified": false
  },
  {
    "id": "llama",
    "species": "Llama and alpaca",
    "layer": "flagship",
    "regionId": "andes",
    "culturalAnchor": "High Andes herders and their llamas and alpacas.",
    "lesson": "Up high, each breath holds less oxygen.",
    "slider": {
      "id": "altitude",
      "lowLabel": "low ground",
      "highLabel": "high ground",
      "min": 0,
      "max": 10,
      "unit": "game units"
    },
    "observable": "A load bar shrinks as the herd path climbs.",
    "concept": "Thin air gives a body less oxygen, so it has less push up high.",
    "zuzuParallel": "Up high Zuzu's legs push less too, so the e-bike motor has to do more.",
    "meetingPoint": {
      "zuzuSystem": "altiplanoRoute.riderPower",
      "curveId": "andes_altitude_load"
    },
    "factKeys": [
      "andes-llama"
    ],
    "designLife": null,
    "kidSafeNote": "Humane framing. Herd numbers are abstract bars; herders are role signs, no drawn people.",
    "bench": {
      "kind": "altitude",
      "baseM": 1500,
      "stepM": 300,
      "question": "Jamilla's herd walks up the mountain path. What happens to the load a llama can carry?",
      "sliderLabel": "How high is the path?",
      "loadLabel": "Llama's load",
      "zuzuLabel": "Zuzu's push on the pedals"
    },
    "verified": false
  },
  {
    "id": "guinea_pig",
    "species": "Guinea pig",
    "layer": "flagship",
    "regionId": "andes",
    "culturalAnchor": "Household animals of the Andes; household framing waits for the Andes fact card.",
    "lesson": "A space can only hold so many animals well.",
    "slider": {
      "id": "crowding",
      "lowLabel": "roomy",
      "highLabel": "crowded",
      "min": 0,
      "max": 10,
      "unit": "game units"
    },
    "observable": "A health bar falls as the pen fills.",
    "concept": "Carrying capacity.",
    "zuzuParallel": "The same altitude and battery curve on the same thin-air axis.",
    "meetingPoint": {
      "zuzuSystem": "ebikeSystem.computeRange",
      "curveId": "andes_altitude_load"
    },
    "factKeys": [
      "andes-llama"
    ],
    "designLife": null,
    "kidSafeNote": "Humane framing. Herd numbers are abstract bars; herders are role signs, no drawn people.",
    "verified": false
  },
  {
    "id": "anatolia_sheep_goat",
    "species": "Sheep and goats",
    "layer": "flagship",
    "regionId": "turkish",
    "culturalAnchor": "Highland pastures of Anatolia; early-herding claims wait for the fact cards.",
    "lesson": "More feed helps, until a ceiling.",
    "slider": {
      "id": "feed_input",
      "lowLabel": "little feed",
      "highLabel": "lots of feed",
      "min": 0,
      "max": 10,
      "unit": "game units"
    },
    "observable": "A herd-output bar climbs and then flattens at the ceiling.",
    "concept": "Input sets output, but there is a ceiling.",
    "zuzuParallel": "Air-filter cleanliness vs engine power.",
    "meetingPoint": {
      "zuzuSystem": "airFilterEnginePower",
      "curveId": "anatolia_input_ceiling"
    },
    "factKeys": [
      "anatolia-herding",
      "kulluoba"
    ],
    "designLife": null,
    "kidSafeNote": "Humane framing. Herd numbers are abstract bars; herders are role signs, no drawn people.",
    "verified": false
  },
  {
    "id": "anatolia_cattle",
    "species": "Cattle (Anatolia)",
    "layer": "flagship",
    "regionId": "turkish",
    "culturalAnchor": "Working cattle on the plateau; proposal slider, the builder may change it.",
    "lesson": "Work needs rest.",
    "slider": {
      "id": "workload",
      "lowLabel": "light work",
      "highLabel": "heavy work",
      "min": 0,
      "max": 10,
      "unit": "game units"
    },
    "observable": "A recovery bar drains as the workload rises.",
    "concept": "Duty cycle: work needs rest.",
    "zuzuParallel": "Engine overheating and oil.",
    "meetingPoint": {
      "zuzuSystem": "engineOverheatOil",
      "curveId": "anatolia_duty_cycle"
    },
    "factKeys": [
      "cattle-zebu",
      "kulluoba"
    ],
    "designLife": null,
    "kidSafeNote": "Humane framing. Herd numbers are abstract bars; herders are role signs, no drawn people.",
    "verified": false
  },
  {
    "id": "zagros_camel",
    "species": "Camel (Zagros)",
    "layer": "flagship",
    "regionId": "persian",
    "culturalAnchor": "Salt-flat caravans; endurance claims wait for the camel fact card.",
    "lesson": "Stored reserves set how far you can go.",
    "slider": {
      "id": "water_storage",
      "lowLabel": "small store",
      "highLabel": "big store",
      "min": 0,
      "max": 10,
      "unit": "game units"
    },
    "observable": "An endurance bar stretches with the store.",
    "concept": "Stored reserves set how far you can go.",
    "zuzuParallel": "Coolant level vs engine temperature in salt-flat heat.",
    "meetingPoint": {
      "zuzuSystem": "coolantEngineTemp",
      "curveId": "zagros_water_endurance"
    },
    "factKeys": [
      "camel-endurance",
      "anatolia-herding"
    ],
    "designLife": null,
    "kidSafeNote": "Humane framing. Herd numbers are abstract bars; herders are role signs, no drawn people.",
    "verified": false
  },
  {
    "id": "zagros_sheep",
    "species": "Sheep (Zagros)",
    "layer": "flagship",
    "regionId": "persian",
    "culturalAnchor": "Mountain grazing; proposal slider, the builder may change it.",
    "lesson": "Range is limited by the nearest reserve of water.",
    "slider": {
      "id": "distance_from_water",
      "lowLabel": "near water",
      "highLabel": "far from water",
      "min": 0,
      "max": 10,
      "unit": "game units"
    },
    "observable": "A grazing-range bar shrinks as the water gets farther away.",
    "concept": "Range is limited by the nearest reserve.",
    "zuzuParallel": "Coolant level vs engine temperature (the shared-reserve idea).",
    "meetingPoint": {
      "zuzuSystem": "coolantEngineTemp",
      "curveId": "zagros_water_endurance"
    },
    "factKeys": [
      "anatolia-herding"
    ],
    "designLife": null,
    "kidSafeNote": "Humane framing. Herd numbers are abstract bars; herders are role signs, no drawn people.",
    "verified": false
  },
  {
    "id": "arabia_camel",
    "species": "Camel (Arabia)",
    "layer": "flagship",
    "regionId": "arabian",
    "culturalAnchor": "Desert crossings; the long-names folk claim waits for the camel fact card.",
    "lesson": "More load means a shorter safe walk.",
    "slider": {
      "id": "load",
      "lowLabel": "light load",
      "highLabel": "heavy load",
      "min": 0,
      "max": 10,
      "unit": "game units"
    },
    "observable": "A safe-distance bar shortens as the load grows.",
    "concept": "More load means a shorter safe distance.",
    "zuzuParallel": "Dhow cargo weight vs waterline.",
    "meetingPoint": {
      "zuzuSystem": "dhowWaterline",
      "curveId": "arabia_load_range"
    },
    "factKeys": [
      "camel-endurance"
    ],
    "designLife": null,
    "kidSafeNote": "Humane framing. Herd numbers are abstract bars; herders are role signs, no drawn people.",
    "verified": false
  },
  {
    "id": "arabian_horse",
    "species": "Arabian horse",
    "layer": "flagship",
    "regionId": "arabian",
    "culturalAnchor": "Desert horses; the origin folk claim waits for the horse fact card.",
    "lesson": "Speed and stamina trade off. Proposal slider, the builder may change it.",
    "slider": {
      "id": "speed_vs_endurance",
      "lowLabel": "built for stamina",
      "highLabel": "built for speed",
      "min": 0,
      "max": 10,
      "unit": "game units"
    },
    "observable": "A speed bar rises while a stamina bar falls.",
    "concept": "Speed and stamina trade off.",
    "zuzuParallel": "Dhow cargo vs waterline: a lighter load goes farther.",
    "meetingPoint": {
      "zuzuSystem": "dhowWaterline",
      "curveId": "arabia_load_range"
    },
    "factKeys": [
      "horse-domestication"
    ],
    "designLife": null,
    "kidSafeNote": "Humane framing. Herd numbers are abstract bars; herders are role signs, no drawn people.",
    "verified": false
  },
  {
    "id": "swahili_herd",
    "species": "Cattle, sheep and goats (Swahili coast)",
    "layer": "flagship",
    "regionId": "swahili",
    "culturalAnchor": "Coastal herders and the trade winds; a trade-timing story told as invented.",
    "lesson": "The wind and the rains set the schedule.",
    "slider": {
      "id": "monsoon_timing",
      "lowLabel": "early",
      "highLabel": "late",
      "min": 0,
      "max": 10,
      "unit": "game units"
    },
    "observable": "A trade-window bar opens and closes with the timing.",
    "concept": "Timing: the wind and the rains set the schedule.",
    "zuzuParallel": "Sail angle and monsoon winds.",
    "meetingPoint": {
      "zuzuSystem": "sailMonsoon",
      "curveId": "swahili_monsoon_window"
    },
    "factKeys": [
      "swahili-herds"
    ],
    "designLife": null,
    "kidSafeNote": "Humane framing. Herd numbers are abstract bars; herders are role signs, no drawn people.",
    "verified": false
  },
  {
    "id": "swahili_dogs",
    "species": "Working dogs (Swahili coast)",
    "layer": "flagship",
    "regionId": "swahili",
    "culturalAnchor": "Guard dogs of the herd; red-dog claims wait for the dog fact card. Proposal slider.",
    "lesson": "One guard can only watch so much.",
    "slider": {
      "id": "guarding_range",
      "lowLabel": "short watch",
      "highLabel": "wide watch",
      "min": 0,
      "max": 10,
      "unit": "game units"
    },
    "observable": "A herd-safety bar thins as the guard's range stretches.",
    "concept": "Coverage: one guard can only watch so much.",
    "zuzuParallel": "Sail and monsoon timing, as a guard's watch window.",
    "meetingPoint": {
      "zuzuSystem": "sailMonsoon",
      "curveId": "swahili_monsoon_window"
    },
    "factKeys": [
      "dog-breeds",
      "swahili-herds"
    ],
    "designLife": null,
    "kidSafeNote": "Humane framing. Herd numbers are abstract bars; herders are role signs, no drawn people.",
    "verified": false
  },
  {
    "id": "asian_elephant",
    "species": "Asian elephant",
    "layer": "flagship",
    "regionId": "chinese",
    "culturalAnchor": "Heritage and conservation in southern Yunnan; the Dai story and Man Shu wait for the fact card.",
    "lesson": "Food in sets the work out.",
    "slider": {
      "id": "food_supply",
      "lowLabel": "little food",
      "highLabel": "plenty of food",
      "min": 0,
      "max": 10,
      "unit": "game units"
    },
    "observable": "A work-capacity bar rises with the food supply.",
    "concept": "Energy in, work out: supply sets capacity.",
    "zuzuParallel": "Control surfaces and thin-air lift.",
    "meetingPoint": {
      "zuzuSystem": "thinAirLift",
      "curveId": "yunnan_supply_capacity"
    },
    "factKeys": [
      "yunnan-elephant"
    ],
    "designLife": null,
    "kidSafeNote": "Humane framing. Herd numbers are abstract bars; herders are role signs, no drawn people.",
    "verified": false
  },
  {
    "id": "water_buffalo",
    "species": "Water buffalo",
    "layer": "flagship",
    "regionId": "chinese",
    "culturalAnchor": "Paddy-field helpers; the buffalo story waits for the fact card.",
    "lesson": "A small input can steer a big system.",
    "slider": {
      "id": "small_input",
      "lowLabel": "tiny nudge",
      "highLabel": "firm nudge",
      "min": 0,
      "max": 10,
      "unit": "game units"
    },
    "observable": "A big-control bar swings further than the nudge.",
    "concept": "A small input can steer a big system.",
    "zuzuParallel": "Control surfaces: a small flap turns a big plane.",
    "meetingPoint": {
      "zuzuSystem": "controlSurfaces",
      "curveId": "yunnan_control_point"
    },
    "factKeys": [
      "yunnan-elephant"
    ],
    "designLife": null,
    "kidSafeNote": "Humane framing. Herd numbers are abstract bars; herders are role signs, no drawn people.",
    "verified": false
  }
];

export const HUSBANDRY_SPECIES = deepFreeze(RECORDS);

const BY_ID = new Map(HUSBANDRY_SPECIES.map((r) => [r.id, r]));

/** Record for a species id, or null when unknown. */
export function getHusbandrySpecies(id) {
  return BY_ID.get(id) ?? null;
}

/** Fresh array of the records in one layer ([] for an unknown layer). */
export function listHusbandryByLayer(layer) {
  return HUSBANDRY_SPECIES.filter((r) => r.layer === layer);
}

/** Fresh array of the records for one region id ([] when none). */
export function listHusbandryByRegion(regionId) {
  return HUSBANDRY_SPECIES.filter((r) => r.regionId === regionId);
}

/** Reserved designLife payload for a species; null when unset or unknown. Never throws. */
export function getDesignLife(id) {
  return getHusbandrySpecies(id)?.designLife ?? null;
}

export default HUSBANDRY_SPECIES;
