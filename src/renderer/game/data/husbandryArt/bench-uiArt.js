/**
 * Breeding-bench UI parts (card #344, Jamilla-side bench). Written by scripts/art/register_husbandry_bench_ui.py; do not edit by hand.
 * Texture keys are `husbandry.<slot>`; a slot that is not registered or not loaded is absent and the scene draws its procedural stand-in.
 * Hand-authored (Pillow, deterministic, no model). No text, letters or numbers inside any sprite; herd bars are abstract.
 */

export const GROUP = 'bench-ui';

export const SLOTS = Object.freeze([
  Object.freeze({ key: 'bench_trait_bar_frame', file: 'bench_trait_bar_frame.png', kind: 'prop', anchor: 'icon', maxPx: 128, description: "trait bar: empty steel trough with tick marks (the fill sprite sits inside it)" }),
  Object.freeze({ key: 'bench_trait_bar_fill', file: 'bench_trait_bar_fill.png', kind: 'prop', anchor: 'icon', maxPx: 128, description: "trait bar fill: green notched strip, crop it to the trait value" }),
  Object.freeze({ key: 'bench_slider_rail', file: 'bench_slider_rail.png', kind: 'prop', anchor: 'icon', maxPx: 128, description: "slider rail: steel groove with end ticks" }),
  Object.freeze({ key: 'bench_slider_knob', file: 'bench_slider_knob.png', kind: 'prop', anchor: 'icon', maxPx: 128, description: "slider knob: brass disc" }),
  Object.freeze({ key: 'bench_predict_card', file: 'bench_predict_card.png', kind: 'prop', anchor: 'icon', maxPx: 128, description: "predict card: blank cream card with a folded corner, ruled lines and an empty guess box" }),
  Object.freeze({ key: 'bench_herd_bar_frame', file: 'bench_herd_bar_frame.png', kind: 'prop', anchor: 'icon', maxPx: 128, description: "abstract herd bar: empty trough (no animal icons)" }),
  Object.freeze({ key: 'bench_herd_bar_fill_a', file: 'bench_herd_bar_fill_a.png', kind: 'prop', anchor: 'icon', maxPx: 128, description: "abstract herd bar fill, teal" }),
  Object.freeze({ key: 'bench_herd_bar_fill_b', file: 'bench_herd_bar_fill_b.png', kind: 'prop', anchor: 'icon', maxPx: 128, description: "abstract herd bar fill, amber" }),
  Object.freeze({ key: 'bench_gen_strip', file: 'bench_gen_strip.png', kind: 'prop', anchor: 'icon', maxPx: 128, description: "generation strip: five empty pods on a track" }),
  Object.freeze({ key: 'bench_gen_marker', file: 'bench_gen_marker.png', kind: 'prop', anchor: 'icon', maxPx: 128, description: "generation marker: red pointer for the current generation" }),
  Object.freeze({ key: 'bench_concept_stamp', file: 'bench_concept_stamp.png', kind: 'prop', anchor: 'icon', maxPx: 128, description: "concept stamp: round red seal with a star (no text)" }),
  Object.freeze({ key: 'bench_tick', file: 'bench_tick.png', kind: 'prop', anchor: 'icon', maxPx: 128, description: "prediction tick: green disc with a check" }),
  Object.freeze({ key: 'bench_cross', file: 'bench_cross.png', kind: 'prop', anchor: 'icon', maxPx: 128, description: "prediction cross: red disc with an X, for a wrong guess only (never drawn over an animal)" }),
  Object.freeze({ key: 'bench_dot_full', file: 'bench_dot_full.png', kind: 'prop', anchor: 'icon', maxPx: 128, description: "population dot, filled" }),
  Object.freeze({ key: 'bench_dot_empty', file: 'bench_dot_empty.png', kind: 'prop', anchor: 'icon', maxPx: 128, description: "population dot, empty" }),
]);
