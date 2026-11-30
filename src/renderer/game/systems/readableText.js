/**
 * The text floors, and the factory that enforces them.
 *
 * Split out of phoneReadable.js so it can be tested without Phaser.
 * The rule that matters here — the STRICTEST zoom wins, whoever
 * installs it and in whatever order — could not be tested through the
 * game: today the lab rig happens to install before LocalSceneBase,
 * so making it first-install-wins changed nothing observable and the
 * review's mutation passed 160 of 160 tests. A rule that no test can
 * see is a rule that will be broken later.
 */
/** The plan's floors, in CSS pixels. */
export const MIN_LABEL_PX = 10;
export const MIN_BODY_PX = 12;
export const MIN_TAP_PX = 44;

/** A sentence, rather than a label. */
// Three words, not four. "Structural Steel (A36-like)" and "Slow
// replay: OFF" are three words each and both are things a child reads
// to decide something, not chrome — at the label floor they shipped at
// 10.7 CSS px on a 390px phone. Four was a guess; this is the line the
// owner's standard draws (body >= 12, labels >= 10).
const BODY_WORDS = 3;

/** The floor for a given string. */
export function floorFor(text) {
  const words = String(text ?? '').trim().split(/\s+/).filter(Boolean).length;
  // An empty string at creation is a readout waiting to be filled —
  // the Force/Strain/Stress line and the teaching callout are both
  // created blank and set later, and judging them as "no words" left
  // them at the label floor while they went on to hold a sentence.
  if (words === 0) return MIN_BODY_PX;
  return words >= BODY_WORDS ? MIN_BODY_PX : MIN_LABEL_PX;
}

/**
 * Raise this scene's text floor for as long as it lives.
 *
 * Patches the scene's own GameObjectFactory, which Phaser creates per
 * scene, so nothing outside this scene is affected. The station
 * modules call `scene.add.text` too, which is the point — they are
 * covered without having to know about any of this.
 *
 * @param {Phaser.Scene} scene
 * @param {number} zoom the camera zoom the design space is fitted at
 */
export function enforceReadableText(scene, zoom) {
  if (!scene?.add?.text) return;
  if (!zoom || zoom <= 0) return;

  // The STRICTEST zoom wins, whenever it arrives. Two callers install
  // this: LocalSceneBase at the top of create(), where the camera has
  // not been fitted yet and still reports zoom 1, and a lab rig a
  // moment later with its design zoom of 0.975. First-install-wins
  // let the rig's stricter figure be ignored and shipped 11.7 CSS px
  // text on a 390px phone. The factory reads this at call time.
  scene._readableZoom = Math.min(scene._readableZoom ?? Infinity, zoom);
  if (scene._readableTextInstalled) return;
  scene._readableTextInstalled = true;

  const original = scene.add.text.bind(scene.add);
  scene.add.text = (x, y, text, style, ...rest) => {
    const next = { ...(style || {}) };
    const current = parseFloat(next.fontSize ?? '12');
    if (Number.isFinite(current)) {
      const z = scene._readableZoom || 1;
      const needed = Math.ceil(floorFor(text) / z);
      if (current < needed) next.fontSize = `${needed}px`;
    }
    return original(x, y, text, next, ...rest);
  };
}
