/**
 * loadTest — what a bridge does when you put 100 kg on it.
 *
 * Review MUST 18: "give the test a real failure outcome". The Dry
 * Wash load test was an animation — a bike rolled across at a
 * constant height and the build completed, whatever the bridge was
 * made of. Nothing was measured and nothing could go wrong, which
 * makes it a cutscene wearing a test's clothes.
 *
 * Two things are measured, and they are the two the lab taught:
 *
 *   SAG. A simply-supported plank under a point load at midspan,
 *   plus its own weight along its length:
 *       δ = F·L³/(48·E·I)  +  5·w·L⁴/(384·E·I),   I = b·h³/12
 *   A deck that sags more than 1/60 of its span is not rideable.
 *
 *   WEIGHT. Working it through showed something worth keeping: at a
 *   plausible plank size, 100 kg does not break ANY of these three
 *   materials — a 45 mm copper plank carries a child and a load
 *   quite happily. What copper cannot do is be a plank: one comes
 *   out at 142 kg, and nobody is lifting that into a wash. Steel is
 *   124 kg. Mesquite is 11 kg.
 *
 * Which is exactly what the lab's own takeaway says — "Steel:
 * strongest, but heavy. Copper: stretches, but weak and heavy.
 * Mesquite: strong enough and light for the bridge." So the test
 * fails a material that is too heavy to build with, and the chapter
 * and the physics agree.
 *
 * Reachability, honestly: the only blueprint a child can build is
 * the mesquite one, and mesquite passes both checks. The failure
 * branch is real and unit-tested but not reachable in play until the
 * answer-branching dispatch lands — bridgeBlueprint.js has carried
 * that TODO since it was written, and it is not done here.
 */

import { MATERIALS } from '../materials/materialDatabase.js';

/** The load being carried: 100 kg, in newtons. */
export const LOAD_TEST_NEWTONS = 100 * 9.81;

/** A deck that sags more than this fraction of its span is not rideable. */
export const FAIL_SAG_RATIO = 1 / 60;

/** A plank heavier than this cannot be carried into a wash and placed. */
export const MAX_LIFTABLE_KG = 25;

/**
 * One plank of the Dry Wash deck, in millimetres.
 *
 * The blueprint's slots are 130x18 in scene units, which is a
 * drawing, not a measurement. These are the real dimensions the
 * drawing stands for: a 1.6 m span across the wash, a 220 mm board,
 * 45 mm thick.
 */
export const PLANK_MM = { span: 1600, width: 220, thickness: 45 };

/**
 * Young's modulus in MPa, and density in g/cm³.
 *
 * Stiffness is not something a child measures by pulling a sample
 * apart, so it is not in the lab's data; it lives here, with the test
 * that needs it, rather than being invented into the lab.
 */
const PROPERTIES = {
  mesquite_wood: { modulusMPa: 11_000, densityGcm3: 0.70 },
  structural_steel: { modulusMPa: 200_000, densityGcm3: 7.85 },
  copper: { modulusMPa: 117_000, densityGcm3: 8.96 },
};

/**
 * @param {object} opts
 * @param {string} opts.materialId
 * @param {number} [opts.spanMm]
 * @param {number} [opts.widthMm]
 * @param {number} [opts.thicknessMm]
 * @param {number} [opts.loadN]
 * @returns {{held:boolean, reason:string, deflectionMm:number,
 *            sagRatio:number, plankKg:number, stressMPa:number,
 *            strengthMPa:number, materialName:string}}
 */
export function runLoadTest(opts) {
  const {
    materialId,
    spanMm = PLANK_MM.span,
    widthMm = PLANK_MM.width,
    thicknessMm = PLANK_MM.thickness,
    loadN = LOAD_TEST_NEWTONS,
  } = opts;

  const material = MATERIALS[materialId];
  const props = PROPERTIES[materialId];
  if (!material || !props) {
    throw new Error(`loadTest: no stiffness or density recorded for "${materialId}"`);
  }

  const inertia = (widthMm * thicknessMm ** 3) / 12;          // mm⁴
  const volumeMm3 = spanMm * widthMm * thicknessMm;
  const plankKg = (volumeMm3 * props.densityGcm3) / 1e6;
  const selfWeightN = plankKg * 9.81;
  const udl = selfWeightN / spanMm;                            // N/mm

  const pointSag = (loadN * spanMm ** 3) / (48 * props.modulusMPa * inertia);
  const ownSag = (5 * udl * spanMm ** 4) / (384 * props.modulusMPa * inertia);
  const deflectionMm = pointSag + ownSag;
  const sagRatio = deflectionMm / spanMm;

  const moment = (loadN * spanMm) / 4 + (udl * spanMm ** 2) / 8;
  const stressMPa = (moment * (thicknessMm / 2)) / inertia;
  const strengthMPa = material.ultimateStrengthMPa;

  let reason = 'holds';
  if (plankKg > MAX_LIFTABLE_KG) reason = 'too heavy to build with';
  else if (stressMPa >= strengthMPa) reason = 'snaps';
  else if (sagRatio > FAIL_SAG_RATIO) reason = 'sags too far';

  return {
    held: reason === 'holds',
    reason,
    deflectionMm,
    sagRatio,
    plankKg,
    stressMPa,
    strengthMPa,
    materialName: material.name,
  };
}

/** One line a child can read, whichever way it went. */
export function describeLoadTest(result) {
  const sag = result.deflectionMm < 10
    ? `${result.deflectionMm.toFixed(1)} mm`
    : `${Math.round(result.deflectionMm)} mm`;

  switch (result.reason) {
    case 'holds':
      return `100 kg rides across. The deck sags ${sag} and springs back.`;
    case 'too heavy to build with':
      return `Each plank weighs ${Math.round(result.plankKg)} kg — nobody could `
        + 'carry one into the wash, let alone four.';
    case 'snaps':
      return `${Math.round(result.stressMPa)} MPa of bending against `
        + `${Math.round(result.strengthMPa)} MPa of strength: the deck snaps.`;
    default:
      return `The deck sags ${sag} under 100 kg — too far to ride across.`;
  }
}

/**
 * How far the drawn deck should dip, in scene units.
 *
 * The real sag is millimetres and the deck is 18 scene units thick:
 * drawn to scale it would be invisible. This exaggerates it to
 * something a child can see while keeping the ORDER right — a
 * stiffer deck still dips less — and caps it so a failure does not
 * drop the planks off the bottom of the scene.
 */
export function sagPixels(result, maxPx = 14) {
  const visible = Math.min(maxPx, result.deflectionMm * 1.2);
  return result.held ? visible : maxPx;
}

/**
 * Encouraging, kid-friendly retry dialog shown when a steel or copper
 * bridge fails the load test and collapses safely.
 *
 * @param {{held:boolean, reason:string, deflectionMm:number, plankKg:number, stressMPa:number, strengthMPa:number, materialName:string}} result
 * @returns {string}
 */
export function buildFailureRetryMessage(result) {
  return (
    `${describeLoadTest(result)}\n\n`
    + "Good thing we tested it! Heavy metal planks weigh the bridge down. "
    + "Let's clear the wash and try a lighter material — you've got this!"
  );
}
