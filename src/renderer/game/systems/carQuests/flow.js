/**
 * How one car scene plays (board #474): the lines on screen, what can be
 * pressed, and what a press does. Pure: the scene only draws `view()` and
 * sends actions back to `act()`, so every quest can be played in node.
 *
 * A session is one visit. Lines are queued and shown one screen at a time;
 * while a line waits, the only control is "next". Saved progress stays in the
 * game state (systems/carModel.js); everything else is forgotten on leaving.
 */

import {
  PREDICTION_ANSWERS, getQuestRecord, predictCar, testCar, nameCar, isCarComplete,
} from '../carModel.js';
import { CAR_UI as U, CAR_DONE_LINES } from '../../data/carText.js';

export function createSession(def, state) {
  const values = {};
  for (const [key, slider] of Object.entries(def.sliders || {})) {
    values[key] = def.savedValue?.(state, key) ?? slider.start;
  }
  const session = { def, state, ui: { values }, queue: [] };
  session.queue.push(...def.intro(state));
  return session;
}

export function view(session) {
  const { def, state, ui, queue } = session;
  const line = queue[0] || null;
  const v = def.view({ state, ui, line });
  const out = {
    title: def.title,
    readout: null,
    art: null,
    captions: {},
    camel: null,
    checklist: null,
    ...v,
    speaker: line ? line.speaker : v.speaker || '',
    text: line ? line.text : v.text || '',
    lineId: line?.id || null,
    explain: line?.explain || '',
    next: Boolean(line),
    choices: line ? [] : v.choices || [],
    test: line ? null : v.test || null,
    done: !line && Boolean(v.done),
  };
  out.sliders = (line ? [] : v.sliders || []).map((key) => ({ key, ...def.sliders[key], value: ui.values[key] }));
  return out;
}

/** Apply one action. Returns the same session, changed. */
export function act(session, action) {
  const { def, ui, queue } = session;
  if (action.type === 'slide') {
    const shown = view(session).sliders.some((s) => s.key === action.key);
    if (shown) {
      ui.values[action.key] = Math.max(0, Math.min(100, Math.round(action.value)));
      def.slid?.(ui, action.key);
    }
    return session;
  }
  if (action.type === 'next') {
    queue.shift();
    return session;
  }
  if (queue.length) return session;
  const now = view(session);
  if (action.type === 'choose' && !now.choices.some((c) => c.id === action.id)) return session;
  if (action.type === 'test' && !now.test) return session;
  const result = def[action.type]?.({ state: session.state, ui, id: action.id }) || {};
  if (result.state) session.state = result.state;
  if (result.lines) queue.push(...result.lines.filter(Boolean));
  return session;
}

/**
 * The shape every one of the five quests shares: predict, test, name, then
 * Jamilla's parallel. A quest supplies its words, its controls, what a test
 * does, and how the readout and picture look.
 */
export function questDef({ id, text, sliders, savedValue, slid, test, testView, choose, readout, art, extra }) {
  const phaseOf = (state) => {
    const r = getQuestRecord(state, id);
    if (!r.prediction) return 'predict';
    if (r.setting === null) return 'test';
    return r.named ? 'done' : 'name';
  };
  const right = text.name.options.find((o) => o.id === 'right').label;

  return {
    id,
    title: text.title,
    sliders,
    savedValue: savedValue || ((state) => {
      const saved = getQuestRecord(state, id).setting;
      return typeof saved === 'number' ? saved : null;
    }),
    slid,
    phaseOf,

    intro(state) {
      const phase = phaseOf(state);
      if (phase === 'done') return [];
      // said once; a child who comes back hears the short one
      return phase === 'predict' ? [text.offer, text.safety, text.jamilla, text.power].filter(Boolean) : [text.again];
    },

    view(ctx) {
      const phase = phaseOf(ctx.state);
      const hidden = phase === 'predict';
      const base = {
        phase,
        readout: readout({ ...ctx, hidden, phase }),
        art: art({ ...ctx, hidden, phase }),
        ...extra?.({ ...ctx, phase }),
      };
      if (hidden) {
        return { ...base, speaker: U.thinking, text: text.predict.question, choices: text.predict.options };
      }
      if (phase === 'test') {
        const controls = testView(ctx);
        return { ...base, ...controls, sliders: [...(controls.sliders || []), ...(base.sliders || [])] };
      }
      if (phase === 'name') return { ...base, text: text.name.question, choices: text.name.options };
      const guessed = getQuestRecord(ctx.state, id).prediction === PREDICTION_ANSWERS[id];
      return { ...base, speaker: guessed ? U.guessRight : U.guessWrong, text: right, done: true };
    },

    choose({ state, ui, id: choice }) {
      const phase = phaseOf(state);
      if (phase === 'predict') {
        return { state: predictCar(state, id, choice), lines: [text.predict.feedback[choice]] };
      }
      if (phase === 'test') return choose?.({ state, ui, id: choice });
      const next = nameCar(state, id, choice);
      if (next === state) return { lines: [U.wrongName] };
      const complete = isCarComplete(next) && !isCarComplete(state);
      return { state: next, lines: [...text.parallel, text.close, ...(complete ? CAR_DONE_LINES : [])] };
    },

    /** A test that works returns `pass`, the setting to keep. */
    test({ state, ui }) {
      const { lines, pass } = test({ state, ui });
      return { lines, state: pass === undefined ? state : testCar(state, id, pass) };
    },
  };
}
