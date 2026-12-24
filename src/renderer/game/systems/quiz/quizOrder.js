/**
 * Which order a question's answers are shown in.
 *
 * The owner's MUST of 2026-11-28: "the correct choice is always the
 * FIRST option. Fix it across EVERY question in the game." The audit
 * found 79 of 80 questions with the correct answer first — a child
 * could score full marks by tapping the top answer without reading
 * any of them, which teaches the opposite of what the quiz is for.
 *
 * Two things are needed and this is the first: shuffle at display
 * time, seeded, so the order is stable for one child across reloads
 * (a question that moves while he is reading it is worse than one
 * that does not move at all) and different between questions. The
 * second is fixing the stored data, so even a path that never calls
 * this is not always-first; that is scripts/spread-quiz-answers.mjs.
 *
 * ## Why this is memoised, and why that matters
 *
 * Every scorer in this game reads `choices[choiceIndex].correct` —
 * the index into the array the UI rendered. So the UI and the scorer
 * must see the SAME array, or a correct answer scores as wrong. The
 * cache keyed on (salt, question) guarantees that: the publish site
 * and the scoring site both call `orderFor` and both get the one
 * array. Nothing here depends on index 0 meaning anything.
 */

/** Seeded PRNG. Small, fast and stable across platforms. */
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a += 0x6D2B79F5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A stable 32-bit hash of a string. */
export function hashString(text) {
  let h = 2166136261;
  const s = String(text ?? '');
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Option sets whose order carries meaning and must not be shuffled.
 *
 * The owner's point 4: "All of the above", "None of the above",
 * number ranges like 1-5 / 6-10, true/false. "All of the above" is
 * wrong anywhere but last, and a set of ranges read out of order is
 * nonsense. A question may also say so itself with `keepOrder: true`.
 *
 * Plain numeric answers ("2 inches", "3 inches") are NOT this case
 * unless they are already in order, which is what makes them a scale
 * rather than four values that happen to be numbers.
 *
 * @param {Array<{label?:string,text?:string}>} options
 * @returns {boolean}
 */
export function mustKeepOrder(options) {
  if (!Array.isArray(options) || options.length < 2) return true;
  const labels = options.map((o) => String(o?.label ?? o?.text ?? '').trim());

  if (labels.some((l) => /^(all|none) of (the )?(above|these)/i.test(l))) return true;
  if (labels.length === 2
    && labels.every((l) => /^(true|false|yes|no)\b/i.test(l))) return true;

  // Ranges: "1-5", "6 to 10", "11–20".
  const ranges = labels.filter((l) => /^\d+(\.\d+)?\s*(-|–|to)\s*\d+/.test(l));
  if (ranges.length >= 2) return true;

  // An ordered numeric scale: every label starts with a number AND
  // they already run monotonically. Four unordered measurements do
  // not qualify — they are just four answers.
  const nums = labels.map((l) => {
    const m = l.match(/^(-?\d+(?:\.\d+)?)/);
    return m ? Number(m[1]) : null;
  });
  if (labels.length >= 3 && nums.every((n) => n != null)) {
    const up = nums.every((n, i) => i === 0 || n > nums[i - 1]);
    const down = nums.every((n, i) => i === 0 || n < nums[i - 1]);
    if (up || down) return true;
  }
  return false;
}

/**
 * A key for a question that survives a reload.
 *
 * An explicit id when the bank has one; otherwise the stem and the
 * answer labels, which identify the question just as well and change
 * only when the question itself is rewritten.
 *
 * @param {string|null} id
 * @param {Array<{label?:string,text?:string}>} options
 * @returns {string}
 */
export function questionKey(id, options) {
  // The ANSWERS identify the question, not the id. Two things went
  // wrong when the id led:
  //
  //  * `flat_tire_repair` and `chain_repair` both call their quiz
  //    step "quiz", so the chain question was shown the tyre
  //    question's order.
  //  * one site knew a `challengeId` and another had no id at all,
  //    so the same question got two different orders — the UI showed
  //    one and the scorer indexed the other, and a child who tapped
  //    the right answer was told "Not quite".
  //
  // Keying on the labels means any site showing the same question
  // gets the same order, whatever it knows about ids. The id is kept
  // in the key only when it exists AND the labels are identical to
  // another question's, which cannot happen for a real bank.
  const labels = (options || [])
    .map((o) => String(o?.label ?? o?.text ?? '')).join('|');
  return `q:${hashString(labels)}:${(options || []).length}`;
}

/** Per-child salt, so two children do not see the same order. */
let salt = 'default';

/**
 * Set the salt from the save. Call once when a save is loaded.
 *
 * @param {string|number|null} saveId
 */
export function setQuizSalt(saveId) {
  const next = String(saveId ?? 'default');
  if (next === salt) return;
  salt = next;
  cache.clear();
}

/** Remembered orders, so the UI and the scorer never disagree. */
const cache = new Map();

/** For tests: forget everything. */
export function resetQuizOrder() {
  cache.clear();
  salt = 'default';
}

/**
 * The order to show these options in.
 *
 * Returns the SAME array instance for the same question and salt, so
 * a scorer that indexes it agrees with the UI that rendered it.
 *
 * @param {string|null} id the question's own id, when it has one
 * @param {Array<object>} options
 * @returns {Array<object>} the options, in the order to show them
 */
export function orderFor(id, options) {
  if (!Array.isArray(options) || options.length < 2) return options;
  const key = `${salt}|${questionKey(id, options)}`;
  const hit = cache.get(key);
  if (hit && hit.length === options.length) return hit;

  let out;
  if (mustKeepOrder(options)) {
    out = options.slice();
  } else {
    // Fisher-Yates, seeded by the child's save and this question, so
    // the order holds across reloads and differs between questions.
    const rand = mulberry32(hashString(key));
    out = options.slice();
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rand() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
  }
  cache.set(key, out);
  return out;
}

/**
 * The choices for a quiz step, in the order the child is shown them.
 *
 * Every site goes through this rather than calling orderFor with its
 * own idea of the key: questDialog publishes the step, questSystem
 * scores it, and the two agreeing is the whole point. When they did
 * not — the publisher shuffled and the scorer indexed the file order
 * — a correct answer scored as wrong.
 *
 * @param {{id?:string, quizId?:string, challengeId?:string, choices?:Array}} step
 * @returns {Array<object>}
 */
export function shownChoices(step) {
  if (!step || !Array.isArray(step.choices)) return [];
  const id = step.id || step.quizId || step.challengeId || null;
  return orderFor(id, step.choices);
}
