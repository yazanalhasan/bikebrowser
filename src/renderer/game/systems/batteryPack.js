/**
 * Battery pack builder — the pure rules behind the "battery workshop"
 * (Act 2 Build 2, the lesson on joining cells in SERIES and in PARALLEL).
 *
 * No Phaser here. scenes/BatteryPackScene.js only draws what this module
 * computes and tests/battery-pack.test.mjs pins every formula, so the game
 * and the tests cannot drift apart.
 *
 * The child wires real cells (or finished modules) together. A wire joins two
 * terminals. From the wires we find which terminals share a node, treat each
 * cell as an edge between its "-" node and its "+" node, and reduce the
 * network to ONE edge between the pack's two leads:
 *
 *   series    (two edges meet at a node with nothing else on it)
 *               volts ADD, amp-hours stay the SAME (the smallest one), resistance adds
 *   parallel  (two edges join the same two nodes)
 *               volts stay the SAME, amp-hours ADD, resistance shrinks
 *
 * Anything that does not reduce honestly is reported, never hidden:
 *   - a cell wired backwards in a series string takes its voltage away
 *   - cells with different voltages in parallel push current round the loop
 *   - a cell whose own two ends are joined is shorted
 *   - dead-end cells are "loose" and do nothing
 *
 * Neutral engineering only. A real pack also needs a battery management
 * system (BMS) and an adult; the copy says so, gently.
 */

import { STAGES, STAGE_BY_ID, predictionFeedback } from '../data/batteryPackStages.js';
import { runMilestonePasses } from './ebikeBench.js';

// ── Cells ────────────────────────────────────────────────────────────────────

/** Same figures as the e-bike bench's CHEMISTRIES, so a built pack feeds it. */
export const CELL_TYPES = Object.freeze({
  nmc: Object.freeze({
    id: 'nmc', label: 'NMC cell', short: '3.7 V · 2.5 Ah',
    nominalV: 3.7, fullV: 4.2, ah: 2.5, ohm: 0.06, maxA: 5,
  }),
  lfp: Object.freeze({
    id: 'lfp', label: 'LFP cell', short: '3.2 V · 1.5 Ah',
    nominalV: 3.2, fullV: 3.65, ah: 1.5, ohm: 0.045, maxA: 3,
  }),
});

/** Cells that differ by more than this in parallel push current around the loop. */
export const PARALLEL_TOLERANCE_V = 0.25;

export const LEAD_POS = 'PACK:+';
export const LEAD_NEG = 'PACK:-';

/** The terminal names of a unit. */
export const termPos = (id) => `${id}:+`;
export const termNeg = (id) => `${id}:-`;

/** A unit is one cell, or a finished module (a pack you built earlier). */
export function makeCell(id, typeId = 'nmc') {
  const t = CELL_TYPES[typeId] || CELL_TYPES.nmc;
  return {
    id, kind: 'cell', type: t.id, v: t.nominalV, ah: t.ah, ohm: t.ohm, maxA: t.maxA, s: 1, p: 1, cells: 1,
  };
}

export function makeModule(id, spec) {
  return {
    id, kind: 'module', type: spec.type || 'nmc',
    v: spec.v, ah: spec.ah, ohm: spec.ohm, maxA: spec.maxA,
    s: spec.s, p: spec.p, cells: spec.s * spec.p,
  };
}

const r1 = (x) => Math.round(x * 10) / 10;
const r2 = (x) => Math.round(x * 100) / 100;

// ── Closed-form helpers (the formulas, stated once) ──────────────────────────

/** Series: voltages add, amp-hours do not. */
export function seriesOf(a, b) {
  return {
    v: a.v + b.v,
    ah: Math.min(a.ah, b.ah),
    ohm: a.ohm + b.ohm,
    maxA: Math.min(a.maxA, b.maxA),
  };
}

/** Parallel of two equal-voltage branches: voltage stays, amp-hours add. */
export function parallelOf(a, b) {
  const ga = 1 / a.ohm;
  const gb = 1 / b.ohm;
  return {
    v: (a.v * ga + b.v * gb) / (ga + gb), // equal voltages give back that voltage
    ah: a.ah + b.ah,
    ohm: 1 / (ga + gb),
    maxA: a.maxA + b.maxA,
  };
}

/** The ideal SxP pack of identical cells (no wiring): used for targets and checks. */
export function idealPack(cell, series, parallel) {
  const v = cell.nominalV * series;
  const ah = cell.ah * parallel;
  return {
    config: `${series}S${parallel}P`,
    cells: series * parallel,
    v: r1(v), ah: r2(ah), wh: Math.round(v * ah),
    ohm: (cell.ohm * series) / parallel,
    maxA: cell.maxA * parallel,
  };
}

// ── Analysis ─────────────────────────────────────────────────────────────────

class Nets {
  constructor() { this.parent = new Map(); }

  add(t) { if (!this.parent.has(t)) this.parent.set(t, t); }

  find(t) {
    this.add(t);
    let r = t;
    while (this.parent.get(r) !== r) r = this.parent.get(r);
    let c = t;
    while (this.parent.get(c) !== r) { const n = this.parent.get(c); this.parent.set(c, r); c = n; }
    return r;
  }

  union(a, b) {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) this.parent.set(ra, rb);
  }
}

function flip(e) {
  return {
    ...e, from: e.to, to: e.from, v: -e.v,
    parts: e.parts.map((p) => ({ id: p.id, sign: -p.sign })),
  };
}

function mergeShape(a, b, mode) {
  if (!a.shape || !b.shape) return null;
  if (mode === 'series') {
    return a.shape.p === b.shape.p ? { s: a.shape.s + b.shape.s, p: a.shape.p } : null;
  }
  return a.shape.s === b.shape.s ? { s: a.shape.s, p: a.shape.p + b.shape.p } : null;
}

/**
 * Work out what the wiring makes.
 *
 * @param {{units: object[], links: Array<[string,string]>}} board
 * @returns {{
 *   status: 'empty'|'open'|'ok'|'short'|'tangled',
 *   voltage: number, ah: number, wh: number, maxA: number, ohm: number,
 *   config: string|null, cellsUsed: number, loose: string[], reversed: string[],
 *   issues: Array<{code: string, ids?: string[], deltaV?: number, equalizeA?: number}>
 * }}
 */
export function analyzePack(board) {
  const units = board?.units || [];
  const links = board?.links || [];
  const byId = new Map(units.map((u) => [u.id, u]));
  const issues = [];
  const empty = (status) => ({
    status, voltage: 0, ah: 0, wh: 0, maxA: 0, ohm: 0, config: null,
    cellsUsed: 0, loose: [], reversed: [], issues, fightingA: 0, output: null,
  });

  if (links.length === 0) return empty('empty');

  const nets = new Nets();
  units.forEach((u) => { nets.add(termPos(u.id)); nets.add(termNeg(u.id)); });
  nets.add(LEAD_POS); nets.add(LEAD_NEG);
  const known = (t) => {
    if (t === LEAD_POS || t === LEAD_NEG) return true;
    const m = /^(.+):([+-])$/.exec(String(t));
    return Boolean(m) && byId.has(m[1]);
  };
  links.forEach(([a, b]) => { if (known(a) && known(b)) nets.union(a, b); });

  const P = nets.find(LEAD_POS);
  const N = nets.find(LEAD_NEG);
  if (P === N) {
    issues.push({ code: 'leads_touching' });
    return empty('short');
  }

  let edges = units.map((u) => ({
    from: nets.find(termNeg(u.id)), to: nets.find(termPos(u.id)),
    v: u.v, ah: u.ah, ohm: u.ohm, maxA: u.maxA, cells: u.cells,
    shape: { s: u.s, p: u.p },
    parts: [{ id: u.id, sign: 1 }],
  }));
  const loose = [];

  const dropLoops = () => {
    const keep = [];
    edges.forEach((e) => {
      if (e.from === e.to) {
        const ids = e.parts.map((p) => p.id);
        issues.push({ code: ids.length === 1 ? 'cell_shorted' : 'closed_loop', ids });
      } else keep.push(e);
    });
    edges = keep;
  };
  dropLoops();

  const degree = () => {
    const d = new Map();
    edges.forEach((e) => {
      d.set(e.from, (d.get(e.from) || 0) + 1);
      d.set(e.to, (d.get(e.to) || 0) + 1);
    });
    return d;
  };

  let changed = true;
  let guard = 0;
  while (changed && guard < 500) {
    changed = false;
    guard += 1;

    // dead ends: a unit hanging off one node does nothing
    const d = degree();
    const dead = edges.find((e) => (e.from !== P && e.from !== N && d.get(e.from) === 1)
      || (e.to !== P && e.to !== N && d.get(e.to) === 1));
    if (dead) {
      edges = edges.filter((e) => e !== dead);
      loose.push(...dead.parts.map((p) => p.id));
      changed = true;
      continue;
    }

    // parallel: two edges across the same pair of nodes
    let merged = false;
    for (let i = 0; i < edges.length && !merged; i += 1) {
      for (let j = i + 1; j < edges.length && !merged; j += 1) {
        const a = edges[i];
        let b = edges[j];
        const same = (a.from === b.from && a.to === b.to) || (a.from === b.to && a.to === b.from);
        if (!same) continue;
        if (a.from !== b.from) b = flip(b);
        const dv = Math.abs(a.v - b.v);
        const fight = dv > PARALLEL_TOLERANCE_V;
        if (fight) {
          issues.push({
            code: a.v * b.v < 0 ? 'parallel_reversed' : 'parallel_mismatch',
            ids: [...a.parts, ...b.parts].map((p) => p.id),
            deltaV: r2(dv),
            equalizeA: r1(dv / (a.ohm + b.ohm)),
          });
        }
        const p = parallelOf(a, b);
        const joined = {
          from: a.from, to: a.to, v: p.v, ah: p.ah, ohm: p.ohm, maxA: p.maxA,
          cells: a.cells + b.cells, shape: mergeShape(a, b, 'parallel'),
          parts: [...a.parts, ...b.parts],
        };
        edges = edges.filter((e, k) => k !== i && k !== j);
        edges.push(joined);
        merged = true;
      }
    }
    if (merged) { changed = true; dropLoops(); continue; }

    // series: a node with exactly two edges and nothing else on it
    const d2 = degree();
    for (const node of d2.keys()) {
      if (node === P || node === N || d2.get(node) !== 2) continue;
      const touching = edges.filter((e) => e.from === node || e.to === node);
      let [a, b] = touching;
      if (a.to !== node) a = flip(a); // a: x -> node
      if (b.from !== node) b = flip(b); // b: node -> y
      const s = seriesOf(a, b);
      const joined = {
        from: a.from, to: b.to, v: s.v, ah: s.ah, ohm: s.ohm, maxA: s.maxA,
        cells: a.cells + b.cells, shape: mergeShape(a, b, 'series'),
        parts: [...a.parts, ...b.parts],
      };
      edges = edges.filter((e) => e !== touching[0] && e !== touching[1]);
      edges.push(joined);
      changed = true;
      break;
    }
    if (changed) dropLoops();
  }

  if (loose.length) issues.push({ code: 'loose', ids: loose });
  const base = empty('open');
  base.loose = loose;
  base.issues = issues;

  if (edges.length === 0) return base;
  if (edges.length > 1) {
    const reachesLeads = edges.some((e) => [e.from, e.to].includes(P)) && edges.some((e) => [e.from, e.to].includes(N));
    if (!reachesLeads) return base;
    issues.push({ code: 'tangled' });
    base.status = 'tangled';
    return base;
  }

  const e = edges[0];
  const joinsLeads = (e.from === N && e.to === P) || (e.from === P && e.to === N);
  if (!joinsLeads) return base;
  const final = e.from === N ? e : flip(e); // oriented N -> P: positive is the right way round
  const volts = final.v;

  const negParts = final.parts.filter((p) => p.sign < 0).map((p) => p.id);
  const reversed = [];
  if (negParts.length === final.parts.length) {
    issues.push({ code: 'leads_swapped' });
  } else if (negParts.length) {
    reversed.push(...negParts);
    issues.push({ code: 'reversed', ids: negParts });
  }

  const usable = Math.max(0, volts);
  const shapeOk = final.shape && final.shape.s * final.shape.p === final.cells;
  // Branches that start at different voltages push current into each other: that is a fault, not a pack.
  const fightingA = issues.reduce((m, i) => (i.code === 'parallel_mismatch' || i.code === 'parallel_reversed' ? Math.max(m, i.equalizeA || 0.1) : m), 0);
  const output = fightingA > 0 ? null : { voltage: r1(volts), ah: r2(final.ah), wh: Math.round(usable * final.ah), maxA: r1(final.maxA) };
  return {
    status: 'ok',
    fightingA,
    output,
    voltage: r1(volts),
    ah: r2(final.ah),
    wh: Math.round(usable * final.ah),
    maxA: r1(final.maxA),
    ohm: Math.round(final.ohm * 1000) / 1000,
    config: shapeOk && !reversed.length ? `${final.shape.s}S${final.shape.p}P` : null,
    cellsUsed: final.cells,
    loose,
    reversed,
    issues,
    shape: shapeOk ? { ...final.shape } : null,
  };
}

/**
 * The wiring fault the why-card should name, or null. A cell shorted onto
 * itself is named at once; the other faults wait for a readable circuit.
 */
export function noteIssue(a) {
  const shorted = a.issues.find((i) => i.code === 'cell_shorted');
  if (shorted) return shorted;
  return (a.status === 'ok' && a.issues.find((i) => i.code !== 'loose')) || null;
}

/** The pack is clean: it reads right and nothing fights or sits loose. */
export function isHealthy(a) {
  return a.status === 'ok' && a.voltage > 0 && !a.issues.some((i) => i.code !== 'loose');
}

/** Cells in parallel that start at different voltages: a de-energized fault state (no output, no lamp, no log). */
export function isFighting(a) {
  return Boolean(a) && a.status === 'ok' && a.fightingA > 0;
}

// ── Load test (the lamp) ─────────────────────────────────────────────────────

/**
 * Put a lamp across the pack. brightness 1 = rated; runtimeH = how long the
 * amp-hours last at this draw. A lamp pushed far over its rating is shown
 * "glaring" (a real one would burn out; the lesson is the push, not the pop).
 */
export function loadTest(analysis, lamp) {
  const rOhm = (lamp.ratedV * lamp.ratedV) / lamp.ratedW;
  if (isFighting(analysis)) {
    // blocked: the lamp stays dark however many volts the numbers might add up to
    return { lit: false, brightness: 0, level: 'off', amps: 0, runtimeH: 0, lampV: 0, overload: false, blocked: true, rOhm: r2(rOhm) };
  }
  if (!analysis || analysis.status !== 'ok' || analysis.voltage <= 0) {
    return { lit: false, brightness: 0, level: 'off', amps: 0, runtimeH: 0, lampV: 0, overload: false, rOhm: r2(rOhm) };
  }
  const amps = analysis.voltage / (rOhm + analysis.ohm);
  const lampV = amps * rOhm;
  const watts = lampV * amps;
  const brightness = watts / lamp.ratedW;
  const overload = analysis.voltage > lamp.ratedV * 1.3;
  const level = brightness < 0.04 ? 'off'
    : brightness < 0.35 ? 'dim'
      : brightness < 0.8 ? 'half'
        : brightness <= 1.3 ? 'bright' : 'glare';
  return {
    lit: brightness >= 0.04,
    brightness: r2(brightness),
    level,
    amps: r2(amps),
    lampV: r2(lampV),
    runtimeH: r1(analysis.ah / amps),
    overload,
    overCurrent: amps > analysis.maxA,
    rOhm: r2(rOhm),
  };
}

// ── Lessons / targets ────────────────────────────────────────────────────────

/** Does the analysis meet a stage target? (voltage window and capacity floor) */
export function meetsTarget(analysis, target) {
  if (!analysis || analysis.status !== 'ok' || !isHealthy(analysis)) return false;
  const vOk = Math.abs(analysis.voltage - target.v) <= (target.vTol ?? 0.15);
  const ahOk = analysis.ah + 1e-9 >= target.ah - (target.ahTol ?? 0.01)
    && analysis.ah <= target.ah + (target.ahTol ?? 0.01) + 1e-9;
  if (!vOk || !ahOk) return false;
  if (target.cells != null && analysis.cellsUsed !== target.cells) return false;
  return true;
}

// ── Save-state helpers ───────────────────────────────────────────────────────

export const BATTERY_MILESTONE_ID = 'ms_battery_pack_built';
export const BATTERY_PROOF_BUILD_KEY = 'battery_pack_built';

export function defaultBatteryState() {
  return {
    stage: 0,           // 0-based index of the stage the child is on
    done: [],           // stage ids passed
    ledger: [],         // [{ stage, predicted, actual, correct, at }]
    pending: null,      // { stage, predicted: { v?, ah? }, at } locked BEFORE the meters show numbers
    bike: null,         // { series, parallel, chemistry, voltage, ah, wh, at } a pack the e-bike bench can use
  };
}

/** The battery slice of a save, with defaults for any missing key. Never throws. */
export function getBatteryState(gameState) {
  const base = defaultBatteryState();
  const s = gameState?.batteryPack;
  if (!s || typeof s !== 'object') return base;
  const bike = s.bike && typeof s.bike === 'object'
    && Number.isInteger(s.bike.series) && Number.isInteger(s.bike.parallel)
    && s.bike.series > 0 && s.bike.parallel > 0 && CELL_TYPES[s.bike.chemistry]
    ? { series: s.bike.series, parallel: s.bike.parallel, chemistry: s.bike.chemistry,
      voltage: Number(s.bike.voltage) || 0, ah: Number(s.bike.ah) || 0, wh: Number(s.bike.wh) || 0, at: s.bike.at ?? null }
    : null;
  return {
    stage: Number.isInteger(s.stage) && s.stage >= 0 ? s.stage : 0,
    done: Array.isArray(s.done) ? s.done.filter((x) => typeof x === 'string') : [],
    ledger: Array.isArray(s.ledger) ? s.ledger.filter((x) => x && typeof x === 'object').slice(-60) : [],
    pending: s.pending && typeof s.pending === 'object' && typeof s.pending.stage === 'string'
      && s.pending.predicted && typeof s.pending.predicted === 'object'
      ? { stage: s.pending.stage, predicted: { ...s.pending.predicted }, at: s.pending.at ?? null }
      : null,
    bike,
  };
}

export function withBatteryState(gameState, patch) {
  return { ...gameState, batteryPack: { ...getBatteryState(gameState), ...patch } };
}

// ── Predict, test, complete ──────────────────────────────────────────────────

/** Which stages the child may open: the first, then one more per stage passed in order. */
export function unlockedStageCount(gameState) {
  const { done } = getBatteryState(gameState);
  let n = 0;
  while (n < STAGES.length && (n === 0 || done.includes(STAGES[n - 1].id))) n += 1;
  return n;
}

/**
 * Lock in a prediction. Every question of the stage must be answered with one
 * of its offered options. Until this is saved the meters show no numbers.
 */
export function lockPrediction(gameState, stageId, predicted, now = Date.now()) {
  const stage = STAGE_BY_ID[stageId];
  if (!stage) return { ok: false, reason: 'unknown_stage', state: gameState };
  const idx = STAGES.indexOf(stage);
  if (idx >= unlockedStageCount(gameState)) return { ok: false, reason: 'locked', state: gameState };
  const clean = {};
  for (const q of stage.questions) {
    const val = predicted?.[q.metric];
    if (!q.options.includes(val)) return { ok: false, reason: 'incomplete', state: gameState };
    clean[q.metric] = val;
  }
  return { ok: true, reason: null, state: withBatteryState(gameState, { pending: { stage: stageId, predicted: clean, at: now } }) };
}

/** The unit list for a stage, as the analysis wants it. */
export function stageUnits(stage) {
  return stage.units.map((u) => (u.kind === 'module'
    ? makeModule(u.id, { type: u.type, v: u.v, ah: u.ah, ohm: u.ohm, maxA: u.maxA, s: u.s, p: u.p })
    : makeCell(u.id, u.type)));
}

/**
 * Finish a stage. Re-derived here from the wires, never taken on trust:
 *   1. the stage is unlocked,
 *   2. a prediction for THIS stage was locked first,
 *   3. the wiring meets the stage target and nothing fights or sits backwards.
 * Passing the "both" stage completes ms_battery_pack_built; passing the
 * "bike" stage also saves the pack for the e-bike bench.
 */
export function completeStage(gameState, stageId, links, now = Date.now()) {
  const stage = STAGE_BY_ID[stageId];
  if (!stage) return { ok: false, reason: 'unknown_stage', state: gameState, newlyCompleted: [] };
  const idx = STAGES.indexOf(stage);
  if (idx >= unlockedStageCount(gameState)) return { ok: false, reason: 'locked', state: gameState, newlyCompleted: [] };
  const cur = getBatteryState(gameState);
  if (!cur.pending || cur.pending.stage !== stageId) {
    return { ok: false, reason: 'predict_first', state: gameState, newlyCompleted: [] };
  }
  const units = stageUnits(stage);
  const analysis = analyzePack({ units, links });
  if (!meetsTarget(analysis, stage.target)) {
    return { ok: false, reason: 'target_not_met', state: gameState, newlyCompleted: [], analysis };
  }
  const actual = { v: analysis.voltage, ah: analysis.ah };
  const correct = {};
  stage.questions.forEach((q) => { correct[q.metric] = Math.abs(cur.pending.predicted[q.metric] - actual[q.metric]) < 0.05; });
  const correctAll = Object.values(correct).every(Boolean);
  const entry = {
    stage: stageId, predicted: cur.pending.predicted, actual, config: analysis.config,
    correct, wiring: links.length, at: now,
  };
  const already = cur.done.includes(stageId);
  const ledger = [...cur.ledger, entry].slice(-60);
  let next = withBatteryState(gameState, {
    done: already ? cur.done : [...cur.done, stageId],
    ledger,
    pending: null,
    stage: Math.min(STAGES.length - 1, idx + 1),
  });

  if (stageId === 'bike') {
    const types = new Set(units.map((u) => u.type));
    const chemistry = types.size === 1 ? [...types][0] : null;
    if (chemistry && analysis.shape) {
      next = withBatteryState(next, {
        bike: {
          series: analysis.shape.s, parallel: analysis.shape.p, chemistry,
          voltage: analysis.voltage, ah: analysis.ah, wh: analysis.wh, at: now,
        },
      });
    }
  }

  const line = `Battery workshop: ${stage.title}. Predicted ${stage.questions.map((q) => `${cur.pending.predicted[q.metric]} ${q.unit}`).join(' and ')}, the meter read ${stage.questions.map((q) => `${actual[q.metric]} ${q.unit}`).join(' and ')} (${analysis.config || 'wired'}).`;
  const journal = next.journal || [];
  if (!journal.includes(line)) next = { ...next, journal: [...journal, line] };

  let newlyCompleted = [];
  if (stageId === 'both') {
    next = {
      ...next,
      builds: {
        ...(next.builds || {}),
        [BATTERY_PROOF_BUILD_KEY]: {
          config: analysis.config, voltage: analysis.voltage, ah: analysis.ah, wh: analysis.wh, completedAt: now,
        },
      },
    };
    const r = runMilestonePasses(next);
    next = r.state;
    newlyCompleted = r.newlyCompleted;
  }
  return {
    ok: true, reason: already ? 'already_done' : null, state: next, newlyCompleted, analysis, entry,
    feedback: predictionFeedback(correctAll),
  };
}

// ── Show why: the arithmetic behind each meter ───────────────────────────────

/** "3.7 + 3.7 + 3.7 + 3.7 = 14.8" (or "3.7 stays 3.7" for one term). */
function sumLine(value, n, unit, stays) {
  const v = Number.isInteger(value) ? value : Math.round(value * 100) / 100;
  if (n <= 1) return `${stays} stays ${v} ${unit}`;
  return `${Array(n).fill(v).join(' + ')} = ${Math.round(v * n * 100) / 100} ${unit}`;
}

/** The plain-words name of a regular pack: "4 in series, 2 parallel branches". */
export function describeShape(shape) {
  if (!shape) return null;
  const branch = shape.p === 1 ? '1 parallel branch' : `${shape.p} parallel branches`;
  return `${shape.s} in series, ${branch}`;
}

/**
 * The lines shown beside the meters. Only for a clean, regular pack (every unit
 * the same); anything else returns [] and the note explains the wiring problem.
 * volts: series adds. capacity: parallel adds.
 */
export function explainPack(analysis, units) {
  if (!analysis || analysis.status !== 'ok' || !isHealthy(analysis) || !analysis.shape) return [];
  const used = (units || []).filter((u) => !analysis.loose.includes(u.id));
  if (!used.length) return [];
  const first = used[0];
  if (used.some((u) => u.v !== first.v || u.ah !== first.ah)) return [];
  // count UNITS (a module is already 4S2P inside), not the cells inside them
  const s = analysis.shape.s / (first.s || 1);
  const p = analysis.shape.p / (first.p || 1);
  const unitV = first.v;
  const unitAh = first.ah;
  const perUnit = first.kind === 'module' ? 'module' : 'cell';
  const out = [];
  out.push(`Pack: ${describeShape(analysis.shape)}${analysis.config ? ` (${analysis.config})` : ''}`);
  out.push(`Volts add in series: ${sumLine(unitV, s, 'V', `each ${perUnit}`)}`);
  out.push(`Amp-hours add in parallel: ${sumLine(unitAh, p, 'Ah', `each ${perUnit}`)}`);
  return out;
}

/**
 * The same four cells, wired two ways, on one shared lamp. Pure, so the
 * comparison card shows the real numbers and not a picture of them.
 */
export const COMPARE_LAMP = Object.freeze({ ratedV: 14.8, ratedW: 3, label: '14.8 V lamp' });

export function comparePacks(typeId = 'nmc', n = 4) {
  const cells = Array.from({ length: n }, (_, i) => makeCell(`c${i + 1}`, typeId));
  const chain = [];
  for (let i = 0; i < n - 1; i += 1) chain.push([termPos(cells[i].id), termNeg(cells[i + 1].id)]);
  chain.push([LEAD_NEG, termNeg(cells[0].id)], [LEAD_POS, termPos(cells[n - 1].id)]);
  const side = [];
  for (let i = 0; i < n - 1; i += 1) side.push([termPos(cells[i].id), termPos(cells[i + 1].id)], [termNeg(cells[i].id), termNeg(cells[i + 1].id)]);
  side.push([LEAD_NEG, termNeg(cells[0].id)], [LEAD_POS, termPos(cells[0].id)]);
  const mk = (id, links, effect) => {
    const analysis = analyzePack({ units: cells, links });
    return { id, analysis, lamp: loadTest(analysis, COMPARE_LAMP), effect };
  };
  return {
    cells: n,
    series: mk('series', chain, 'brighter'),
    parallel: mk('parallel', side, 'lasts longer'),
  };
}

/**
 * Short pieces for the meters: the sum that makes each number.
 * { vSum: '3.7 + 3.7 + 3.7 + 3.7', vTotal: '14.8 V', ahSum: 'stays 2.5', ahTotal: '2.5 Ah' }
 */
export function explainParts(analysis, units) {
  const lines = explainPack(analysis, units);
  if (!lines.length) return null;
  const used = (units || []).filter((u) => !analysis.loose.includes(u.id));
  const first = used[0];
  const s = analysis.shape.s / (first.s || 1);
  const p = analysis.shape.p / (first.p || 1);
  const fv = (n) => (Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100));
  const vTotal = `${fv(analysis.voltage)} V`;
  const ahTotal = `${fv(analysis.ah)} Ah`;
  return {
    shapeWords: describeShape(analysis.shape),
    vSum: s > 1 ? Array(s).fill(fv(first.v)).join(' + ') : `${fv(first.v)} stays`,
    ahSum: p > 1 ? Array(p).fill(fv(first.ah)).join(' + ') : `${fv(first.ah)} stays`,
    // the sentence shown under each meter: the sum, or "stays" when that side adds nothing
    vLine: s > 1 ? `${Array(s).fill(fv(first.v)).join(' + ')} = ${vTotal}` : `stays ${vTotal} (volts only add in series)`,
    ahLine: p > 1 ? `${Array(p).fill(fv(first.ah)).join(' + ')} = ${ahTotal}` : `stays ${ahTotal} (Ah only add in parallel)`,
    vShort: s > 1 ? Array(s).fill(fv(first.v)).join('+') : `stays ${vTotal}`,
    ahShort: p > 1 ? Array(p).fill(fv(first.ah)).join('+') : `stays ${ahTotal}`,
    vTotal,
    ahTotal,
    lines,
  };
}
