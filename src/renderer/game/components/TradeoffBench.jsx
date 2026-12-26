/**
 * TradeoffBench (HUS-D3, board card #299).
 *
 * One shared bench for ANY husbandry species: guess, move the slider, run
 * the generations, compare the bars, name the concept. All species words come
 * from data/husbandryProgress.js; the run is systems/husbandry/selectionSim.js;
 * the steps are systems/husbandry/benchModel.js. Nothing here names a species.
 *
 * Props
 *   speciesId   a husbandryProgress id
 *   onComplete  ({speciesId, conceptId, predictedCorrect}) when the child presses Finish
 *   art         optional {[slotId]: imageUrl}. Slots: bench_stage, population, name_badge.
 *               Art cards (#344) fill these; with no art a plain shape shows. Same
 *               idea as the hasArt/addArt manifests: the slot is always there.
 *   onClose     optional; shows a Close button when given
 *
 * Child-friendly rules: every control is a real <button> or <input>, >= 44px,
 * nothing needs hover, everything works with Tab / Enter / Space / arrow keys,
 * the step heading takes focus on each step so a keyboard or screen-reader
 * child is never left behind. Retry never restarts the page. Population is
 * shown as abstract bars and dots only.
 */
import { useEffect, useMemo, useReducer, useRef } from 'react';
import { getHusbandrySpecies, curveFraction, HUSBANDRY_SPECIES } from '../data/husbandryProgress.js';
import {
  PREDICTIONS, createBench, reduceBench, nameOptions, safeLines, actualOutcome,
  completionPayload, pushedTrait, isAltitude, altitudeFor,
} from '../systems/husbandry/benchModel.js';

const MIN_TARGET = 44;
const BTN = {
  minHeight: 48, minWidth: MIN_TARGET, padding: '10px 16px', borderRadius: 12, fontSize: 18,
  border: '2px solid #1e40af', background: '#fff', color: '#1e293b', cursor: 'pointer', textAlign: 'left',
};
const BTN_MAIN = { ...BTN, background: '#1d4ed8', color: '#fff', textAlign: 'center', fontWeight: 700 };

const CSS = `
.tob-range{width:100%;height:48px;background:transparent;-webkit-appearance:none;appearance:none;touch-action:pan-y}
.tob-range::-webkit-slider-runnable-track{height:14px;border-radius:7px;background:#93c5fd}
.tob-range::-moz-range-track{height:14px;border-radius:7px;background:#93c5fd}
.tob-range::-webkit-slider-thumb{-webkit-appearance:none;width:44px;height:44px;margin-top:-15px;border-radius:50%;background:#1d4ed8;border:3px solid #fff;box-shadow:0 0 0 2px #1e3a8a}
.tob-range::-moz-range-thumb{width:44px;height:44px;border-radius:50%;background:#1d4ed8;border:3px solid #fff;box-shadow:0 0 0 2px #1e3a8a}
.tob-range:focus-visible{outline:3px solid #f59e0b;outline-offset:4px}
.tob button:focus-visible{outline:3px solid #f59e0b;outline-offset:2px}
.tob [tabindex="-1"]:focus{outline:none}
`;

/** A named place the art cards can fill. Without art it shows the plain placeholder shape. */
function ArtSlot({ slot, art, label, children }) {
  const src = art && art[slot];
  return (
    <div data-art-slot={slot} data-art-filled={src ? 'true' : 'false'} style={{ display: 'flex', justifyContent: 'center' }}>
      {src ? <img src={src} alt={label || ''} style={{ maxWidth: '100%', maxHeight: 160 }} draggable={false} /> : children}
    </div>
  );
}

function Bar({ label, value, start, color, testId }) {
  const pct = Math.round(value * 100);
  const startPct = Math.round(start * 100);
  return (
    <div style={{ margin: '10px 0' }}>
      <div style={{ fontSize: 16, fontWeight: 700, color: '#1e293b' }}>{label}</div>
      <div
        role="img"
        aria-label={`${label}: ${pct} out of 100 game units. It started at ${startPct}.`}
        data-testid={testId}
        data-value={pct}
        style={{ position: 'relative', height: 28, background: '#e2e8f0', borderRadius: 14, overflow: 'hidden', border: '2px solid #334155' }}
      >
        <div style={{ width: `${pct}%`, height: '100%', background: color, transition: 'width .4s' }} />
        <div style={{ position: 'absolute', left: `${startPct}%`, top: 0, bottom: 0, width: 4, background: '#0f172a' }} />
      </div>
    </div>
  );
}

function DotRow({ value, color }) {
  const n = 10;
  const on = Math.round(value * n);
  return (
    <div aria-hidden="true" style={{ display: 'flex', gap: 6, justifyContent: 'center', margin: '6px 0' }}>
      {Array.from({ length: n }, (_, i) => (
        <span key={i} style={{ width: 16, height: 16, borderRadius: '50%', background: i < on ? color : '#cbd5e1' }} />
      ))}
    </div>
  );
}

const COL_A = '#16a34a';
const COL_B = '#d97706';

export default function TradeoffBench({ speciesId, onComplete, art = null, onClose = null }) {
  const record = getHusbandrySpecies(speciesId);
  if (!record) {
    return (
      <div className="tob" data-testid="tradeoff-bench" data-state="unknown-species" style={{ padding: 16, fontSize: 18 }}>
        This bench does not know that animal yet.
        {onClose ? <button type="button" style={BTN} onClick={onClose}>Close</button> : null}
      </div>
    );
  }
  return <Bench key={record.id} record={record} onComplete={onComplete} art={art} onClose={onClose} />;
}

function Bench({ record, onComplete, art, onClose }) {
  const [state, dispatch] = useReducer((s, a) => reduceBench(s, a, record), record, createBench);
  const lines = useMemo(() => safeLines(record), [record]);
  const options = useMemo(() => nameOptions(record, HUSBANDRY_SPECIES), [record]);
  const headingRef = useRef(null);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (headingRef.current) headingRef.current.focus();
  }, [state.step, state.attempts]);

  const { step } = state;
  const climb = isAltitude(record);
  const metres = climb ? `${altitudeFor(record, state.sliderValue).toLocaleString('en-US')} m` : '';
  const curveNow = climb ? curveFraction(record.meetingPoint.curveId, altitudeFor(record, state.sliderValue)) : 0;
  const flat = climb && state.result && state.result.shift.a >= 0;
  const pressure = (state.sliderValue - record.slider.min) / (record.slider.max - record.slider.min);
  const pushed = pushedTrait(state.sliderValue, record);
  const last = state.result ? state.result.history[state.result.history.length - 1] : null;
  const first0 = state.result ? state.result.history[0] : null;
  const outcome = state.result ? actualOutcome(state.result, state.sliderValue, record) : null;
  const sideWord = (k) => (k === 'a' ? lines.highLabel : lines.lowLabel);
  const heading = {
    predict: `Make a guess, then test it`,
    adjust: `Set the slider`,
    compare: `What happened?`,
    name: `Name what you found`,
    done: `You found it!`,
  }[step];

  return (
    <section className="tob" data-testid="tradeoff-bench" data-species={record.id} data-step={step} aria-label={`${lines.species} bench`}
      style={{ maxWidth: 640, margin: '0 auto', padding: 16, boxSizing: 'border-box', color: '#1e293b', background: '#f8fafc', fontFamily: 'system-ui, sans-serif', lineHeight: 1.4 }}>
      <style>{CSS}</style>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: '#475569' }}>
          {lines.species} bench · Step {Math.min(['predict', 'adjust', 'compare', 'name', 'done'].indexOf(step) + 1, 4)} of 4
        </div>
        {onClose ? <button type="button" style={BTN} onClick={onClose}>Close</button> : null}
      </header>

      <ArtSlot slot="bench_stage" art={art} label="">
        <svg width="160" height="60" viewBox="0 0 160 60" role="presentation" aria-hidden="true" data-placeholder="bench_stage">
          <rect x="6" y="30" width="148" height="22" rx="8" fill="#cbd5e1" /><circle cx="50" cy="22" r="14" fill="#93c5fd" /><rect x="86" y="10" width="34" height="22" rx="6" fill="#fcd34d" />
        </svg>
      </ArtSlot>

      <h2 ref={headingRef} tabIndex={-1} data-testid="bench-heading" style={{ fontSize: 24, margin: '8px 0' }}>{heading}</h2>
      <p style={{ fontSize: 18, margin: '4px 0 12px' }}>{lines.lesson}</p>
      {lines.anchor ? <p style={{ fontSize: 16, color: '#475569' }}>{lines.anchor}</p> : null}
      <p style={{ fontSize: 14, color: '#475569', margin: '0 0 12px' }}>
        Everything here is a game. The numbers are game units, not real measurements.
      </p>

      {step === 'predict' && (
        <div role="group" aria-labelledby="tob-q">
          <p id="tob-q" style={{ fontSize: 20, fontWeight: 700 }}>
            {climb ? record.bench.question : (
              <>
                When you push toward one side, what happens to the other side? The two sides are
                “{lines.lowLabel}” and “{lines.highLabel}”.
              </>
            )}
          </p>
          <div style={{ display: 'grid', gap: 10 }}>
            {PREDICTIONS.map((p) => (
              <button key={p.id} type="button" style={BTN} data-testid={`guess-${p.id}`}
                aria-pressed={state.prediction === p.id}
                onClick={() => dispatch({ type: 'predict', choice: p.id })}>{p.label}</button>
            ))}
          </div>
        </div>
      )}

      {step === 'adjust' && (
        <div>
          <p style={{ fontSize: 16 }}>Your guess: <strong>{PREDICTIONS.find((p) => p.id === state.prediction).label}</strong>.{' '}
            <button type="button" style={{ ...BTN, minHeight: 44, fontSize: 16 }} data-testid="change-guess" onClick={() => dispatch({ type: 'changeGuess' })}>Change my guess</button>
          </p>
          <label htmlFor="tob-slider" style={{ display: 'block', fontSize: 20, fontWeight: 700, marginTop: 8 }}>
            {climb ? record.bench.sliderLabel : 'Which side do you pick parents from?'}
          </label>
          <input id="tob-slider" className="tob-range" type="range" data-testid="bench-slider"
            min={record.slider.min} max={record.slider.max} step={1} value={state.sliderValue}
            aria-valuetext={climb ? metres : `${state.sliderValue} ${lines.unit}${pushed ? `, toward ${sideWord(pushed)}` : ', no push'}`}
            onChange={(e) => dispatch({ type: 'setSlider', value: Number(e.target.value) })} />
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16, fontWeight: 700 }}>
            <span>{lines.lowLabel}</span><span data-testid="slider-readout">{climb ? metres : `${state.sliderValue} ${lines.unit}`}</span><span>{lines.highLabel}</span>
          </div>
          <ArtSlot slot="population" art={art} label="">
            <div data-placeholder="population">
              <DotRow value={climb ? curveNow : pressure} color={COL_A} />
            </div>
          </ArtSlot>
          <p style={{ fontSize: 16 }}>{lines.observable}</p>
          <button type="button" style={{ ...BTN_MAIN, width: '100%' }} data-testid="run-test" onClick={() => dispatch({ type: 'run' })}>Run the test</button>
        </div>
      )}

      {(step === 'compare' || step === 'name' || step === 'done') && state.result && (
        <div>
          <div aria-live="polite" data-testid="bench-result">
            <p style={{ fontSize: 18 }}>
              {climb ? `At ${metres}:` : (
                <>
                  After {state.result.history.length - 1} generations, picking parents toward{' '}
                  <strong>{pushed ? sideWord(pushed) : 'neither side'}</strong>:
                </>
              )}
            </p>
            <Bar testId="bar-a" label={climb ? record.bench.loadLabel : `${lines.highLabel} side`} start={first0.a} value={last.a} color={COL_A} />
            <Bar testId="bar-b" label={climb ? record.bench.zuzuLabel : `${lines.lowLabel} side`} start={first0.b} value={last.b} color={COL_B} />
            <p style={{ fontSize: 14, color: '#475569' }}>The dark line marks where each bar started.</p>
            <ArtSlot slot="population" art={art} label="">
              <div data-placeholder="population">
                <DotRow value={last.a} color={COL_A} />
                <DotRow value={last.b} color={COL_B} />
              </div>
            </ArtSlot>
            <p data-testid="guess-verdict" data-correct={state.predictedCorrect ? 'true' : 'false'} style={{ fontSize: 18, fontWeight: 700 }}>
              {flat ? 'The path stayed low, so nothing changed. Climb higher and test again.' : climb
                ? `${state.predictedCorrect ? 'Your guess was right!' : 'Not this time. That is how we learn.'} Higher up, both bars go down.`
                : state.predictedCorrect
                ? `Your guess was right! The other side ${PREDICTIONS.find((p) => p.id === outcome).label.toLowerCase().replace('it ', '')}.`
                : `Not this time. The other side ${PREDICTIONS.find((p) => p.id === outcome).label.toLowerCase().replace('it ', '')}. That is how we learn.`}
            </p>
          </div>

          {step === 'compare' && (
            <div style={{ display: 'grid', gap: 10 }}>
              {!flat && <button type="button" style={BTN_MAIN} data-testid="to-name" onClick={() => dispatch({ type: 'toName' })}>Name what I found</button>}
              <button type="button" style={BTN} data-testid="retry" onClick={() => dispatch({ type: 'retry' })}>Try a different slider</button>
            </div>
          )}

          {step === 'name' && (
            <div role="group" aria-labelledby="tob-n">
              <p id="tob-n" style={{ fontSize: 20, fontWeight: 700 }}>Which sentence says what you found?</p>
              <div style={{ display: 'grid', gap: 10 }}>
                {options.map((o, i) => (
                  <button key={o} type="button" style={BTN} data-testid={`name-${i}`} data-concept={o === record.concept ? 'right' : 'other'}
                    onClick={() => dispatch({ type: 'name', choice: o })}>{o}</button>
                ))}
              </div>
              {state.wrongNames > 0 && <p role="status" data-testid="name-hint" style={{ fontSize: 16 }}>Not quite. Look at the two bars again and try another.</p>}
              <button type="button" style={{ ...BTN, marginTop: 10 }} data-testid="retry" onClick={() => dispatch({ type: 'retry' })}>Try a different slider</button>
            </div>
          )}

          {step === 'done' && (
            <div>
              <ArtSlot slot="name_badge" art={art} label="">
                <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true" role="presentation" data-placeholder="name_badge">
                  <circle cx="32" cy="32" r="28" fill="#fcd34d" stroke="#92400e" strokeWidth="3" /><path d="M20 34l8 8 16-18" fill="none" stroke="#92400e" strokeWidth="6" />
                </svg>
              </ArtSlot>
              <p data-testid="concept-named" style={{ fontSize: 20, fontWeight: 700 }}>{lines.concept}</p>
              <div style={{ display: 'grid', gap: 10 }}>
                <button type="button" style={BTN_MAIN} data-testid="finish"
                  onClick={() => { const p = completionPayload(state, record); if (p && onComplete) onComplete(p); }}>Finish</button>
                <button type="button" style={BTN} data-testid="retry" onClick={() => dispatch({ type: 'retry' })}>Try again</button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
