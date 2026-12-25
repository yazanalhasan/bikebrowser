/**
 * DesignLifeBench (CAP-B1, board card #378): read an invented world, guess,
 * pick gene modules, run generations, read the score, name the idea.
 *
 * Steps live in systems/capstone/benchModel.js, words in
 * data/capstoneBenchText.js. State is in memory only: this preview writes no
 * save, and nothing here makes a sound.
 *
 * Every control is a real <button> at least 44px; the step heading takes focus
 * on each step for keyboard and screen-reader children. Art slots are plain
 * placeholder shapes until the art cards (#381, #382) fill them.
 */
import { useEffect, useReducer, useRef } from 'react';
import { listTargetWorlds, getTargetWorld, CONDITION_IDS } from '../data/targetWorlds.js';
import { listGeneModules } from '../data/geneModules.js';
import { TEXT, REAL, MODULE_REAL, CONDITION_WORDS } from '../data/capstoneBenchText.js';
import {
  CHASSIS, KNOB_CHOICES, NAME_OPTIONS, createBench, reduceBench, slotsFor, levelOf,
  guessVerdict, benchScore,
} from '../systems/capstone/benchModel.js';
import { PART_MAX } from '../systems/capstone/capstoneScore.js';

const BTN = {
  minHeight: 48, minWidth: 44, padding: '10px 16px', borderRadius: 12, fontSize: 17,
  border: '2px solid #1e40af', background: '#fff', color: '#1e293b', cursor: 'pointer', textAlign: 'left',
};
const BTN_ON = { ...BTN, background: '#1d4ed8', color: '#fff', boxShadow: 'inset 0 0 0 3px #fff' };
const GRID = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 230px), 1fr))', gap: 10 };
const ROW = { display: 'flex', flexWrap: 'wrap', gap: 8 };
const CARD = { background: '#fff', borderRadius: 16, padding: 14, margin: '12px 0', border: '2px solid #cbd5e1' };
const CSS = `
.dlb{max-width:960px;margin:0 auto;color:#1e293b;font-size:17px}
.dlb h1{font-size:26px;font-weight:800;margin:4px 0}
.dlb h2{font-size:20px;font-weight:700;margin:6px 0 10px}
.dlb h3{font-size:17px;font-weight:700;margin:10px 0 6px}
.dlb button:focus-visible{outline:3px solid #f59e0b;outline-offset:2px}
.dlb button:disabled{opacity:.45;cursor:default}
.dlb [tabindex="-1"]:focus{outline:none}
`;

const Real = ({ id }) => (
  <p data-real={id} style={{ fontSize: 15, margin: '6px 0', color: '#14532d' }}>
    <strong>{TEXT.realTag}</strong> {REAL[id]}
  </p>
);

/** Round counters drawn with CSS; the words beside them carry the meaning. */
const Dots = ({ filled, total }) => (
  <span aria-hidden="true" style={{ marginRight: 8 }}>
    {Array.from({ length: total }, (_, i) => (
      <span
        key={i}
        style={{
          display: 'inline-block', width: 14, height: 14, marginRight: 4, borderRadius: 7,
          border: '2px solid #1e293b', background: i < filled ? '#1e293b' : 'transparent',
        }}
      />
    ))}
  </span>
);

/** A named place the art cards can fill. */
const ArtSlot = ({ slot }) => (
  <div
    data-art-slot={slot}
    data-art-filled="false"
    aria-hidden="true"
    style={{ height: 40, borderRadius: 10, border: '2px dashed #94a3b8', background: '#f1f5f9', marginBottom: 6 }}
  />
);

export function Choice({ on, children, ...rest }) {
  return (
    <button type="button" aria-pressed={on} style={on ? BTN_ON : BTN} {...rest}>
      {children}
    </button>
  );
}

function Conditions({ world }) {
  return (
    <ul data-testid="conditions" style={{ ...GRID, gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', listStyle: 'none', padding: 0 }}>
      {CONDITION_IDS.map((c) => {
        const level = levelOf(world.conditions[c]);
        return (
          <li key={c}>
            <strong>{CONDITION_WORDS[c]}</strong>: {TEXT.levels[level]}
            <div aria-hidden="true" style={{ height: 10, background: '#e2e8f0', borderRadius: 5 }}>
              <div style={{ width: `${world.conditions[c]}%`, height: '100%', background: '#b45309', borderRadius: 5 }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function WorldFacts({ world }) {
  return (
    <section style={CARD}>
      <ArtSlot slot={`world_${world.id}`} />
      <h2>{world.name}</h2>
      <p>{world.kidText}</p>
      {world.swing && <p>{TEXT.swing}</p>}
      <p data-testid="native-life">{TEXT.life[world.nativeLife]}</p>
      <Conditions world={world} />
    </section>
  );
}

function ModuleButton({ module, on, full, onToggle }) {
  const names = (sign) => Object.entries(module.gains)
    .filter(([, v]) => Math.sign(v) === sign).map(([c]) => CONDITION_WORDS[c].toLowerCase()).join(', ');
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      <button
        type="button"
        data-testid={`module-${module.id}`}
        aria-pressed={on}
        disabled={!on && full}
        onClick={onToggle}
        style={{ ...(on ? BTN_ON : BTN), width: '100%', flex: 1, display: 'flex', flexDirection: 'column' }}
      >
        <ArtSlot slot={`module_${module.id}`} />
        <strong>{module.name}</strong>
        <span style={{ display: 'block', fontSize: 15 }}>{module.kidText}</span>
        <span style={{ display: 'block', fontSize: 15 }}>{TEXT.helps}: {names(1)}.</span>
        {names(-1) && <span style={{ display: 'block', fontSize: 15 }}>{TEXT.hurts}: {names(-1)}.</span>}
        <span style={{ display: 'block', fontSize: 15 }}>{module.upkeep >= 8 ? TEXT.costs.high : TEXT.costs.low}</span>
      </button>
      {MODULE_REAL[module.id] && <Real id={MODULE_REAL[module.id]} />}
    </div>
  );
}

function Design({ state, dispatch }) {
  const slots = slotsFor(state.chassis);
  const modules = listGeneModules();
  const clash = modules.some((m) => state.modules.includes(m.id)
    && m.conflicts.some((c) => state.modules.includes(c)));
  return (
    <section style={CARD}>
      <h3>{TEXT.chassisHeading}</h3>
      <div style={ROW}>
        {CHASSIS.map((id) => (
          <Choice key={id} data-testid={`chassis-${id}`} on={state.chassis === id} onClick={() => dispatch({ type: 'chassis', value: id })}>
            {TEXT.chassis[id]}
          </Choice>
        ))}
      </div>
      <h3>{TEXT.modulesHeading}</h3>
      <p data-testid="slots" data-used={state.modules.length} data-slots={slots}>
        {TEXT.slots}: <Dots filled={state.modules.length} total={slots} />
      </p>
      {clash && <p role="status" data-testid="conflict"><strong>{TEXT.conflict}</strong></p>}
      <div style={GRID}>
        {modules.map((m) => (
          <ModuleButton
            key={m.id}
            module={m}
            on={state.modules.includes(m.id)}
            full={state.modules.length >= slots}
            onToggle={() => dispatch({ type: 'module', value: m.id })}
          />
        ))}
      </div>
      {Object.keys(KNOB_CHOICES).map((knob) => (
        <div key={knob} role="group" aria-label={TEXT.knobs[knob].label}>
          <h3>{TEXT.knobs[knob].label}</h3>
          <div style={ROW}>
            {Object.keys(KNOB_CHOICES[knob]).map((value) => (
              <Choice
                key={value}
                data-testid={`knob-${knob}-${value}`}
                on={state.knobs[knob] === value}
                onClick={() => dispatch({ type: 'knob', knob, value })}
              >
                {TEXT.knobs[knob].options[value]}
              </Choice>
            ))}
          </div>
        </div>
      ))}
      <p>
        <button type="button" data-testid="run" style={{ ...BTN_ON, marginTop: 14, fontWeight: 700 }} onClick={() => dispatch({ type: 'run' })}>
          {TEXT.run}
        </button>
      </p>
    </section>
  );
}

function Result({ state, dispatch }) {
  const score = benchScore(state);
  const verdict = guessVerdict(state);
  const { history, events, endState } = state.run;
  return (
    <section style={CARD}>
      <p data-testid="guess-verdict" data-right={verdict.right}>
        {!verdict.hardest ? TEXT.guessNone
          : verdict.right ? TEXT.guessRight : `${TEXT.guessWrong} ${CONDITION_WORDS[verdict.hardest]}.`}
      </p>
      <p data-testid="generations">{TEXT.generationsRun} {endState.generation}</p>
      <div
        role="img"
        aria-label={TEXT.strip}
        data-testid="strip"
        style={{ display: 'flex', alignItems: 'flex-end', gap: 1, height: 90, background: '#f1f5f9', borderRadius: 8, padding: 4 }}
      >
        {history.slice(1).map((h) => (
          <div key={h.generation} style={{ flex: 1, height: `${Math.max(3, h.meanFitness * 100)}%`, background: '#15803d' }} />
        ))}
      </div>
      {events.map((e, i) => <p key={`${e.type}-${i}`} data-event={e.type}>{TEXT.events[e.type]}</p>)}
      <Real id="generations" />

      <h3 data-testid="score">{score.total} {TEXT.points}</h3>
      <p data-testid="stars">
        <Dots filled={score.stars} total={3} />{TEXT.stars[score.stars]}
      </p>
      <ul style={{ listStyle: 'none', padding: 0 }}>
        {Object.keys(PART_MAX).map((part) => (
          <li key={part} data-testid={`part-${part}`} data-value={score.parts[part]} style={{ margin: '6px 0' }}>
            {TEXT.parts[part]}
            {part === 'stewardship' && <em> {TEXT.notChecked}</em>}
            <div aria-hidden="true" style={{ height: 12, background: '#e2e8f0', borderRadius: 6 }}>
              <div style={{ width: `${(100 * score.parts[part]) / PART_MAX[part]}%`, height: '100%', background: '#1d4ed8', borderRadius: 6 }} />
            </div>
          </li>
        ))}
      </ul>
      {score.hints.map((hint) => <p key={hint} data-testid="hint">{hint}</p>)}

      <h3>{TEXT.nameHeading}</h3>
      <div style={ROW}>
        {NAME_OPTIONS.map((id) => (
          <Choice key={id} data-testid={`name-${id}`} on={state.named === id} onClick={() => dispatch({ type: 'name', value: id })}>
            {TEXT.names[id]}
          </Choice>
        ))}
      </div>
      {state.named && (
        <p role="status" data-testid="name-feedback">{state.named === 'selection' ? TEXT.nameRight : TEXT.nameWrong}</p>
      )}

      <div style={{ ...ROW, marginTop: 14 }}>
        <button type="button" data-testid="redesign" style={BTN} onClick={() => dispatch({ type: 'redesign' })}>{TEXT.redesign}</button>
        <button type="button" data-testid="new-world" style={BTN} onClick={() => dispatch({ type: 'newWorld' })}>{TEXT.newWorld}</button>
      </div>
    </section>
  );
}

const HEADINGS = { world: 'worldHeading', predict: 'predictHeading', design: 'designHeading', result: 'resultHeading' };

export default function DesignLifeBench({ onClose }) {
  const [state, dispatch] = useReducer(reduceBench, undefined, createBench);
  const heading = useRef(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) first.current = false;
    else heading.current?.focus();
  }, [state.step]);
  const world = state.worldId ? getTargetWorld(state.worldId) : null;

  return (
    <div className="dlb" data-testid="design-life-bench" data-step={state.step}>
      <style>{CSS}</style>
      <div style={{ ...ROW, justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>{TEXT.title}</h1>
        {onClose && <button type="button" style={BTN} onClick={onClose}>{TEXT.close}</button>}
      </div>
      <p>{TEXT.preview}</p>
      <h2 ref={heading} tabIndex={-1} data-testid="step-heading">{TEXT[HEADINGS[state.step]]}</h2>

      {state.step === 'world' && (
        <div style={GRID}>
          {listTargetWorlds().map((w) => (
            <button key={w.id} type="button" data-testid={`world-${w.id}`} style={BTN} onClick={() => dispatch({ type: 'world', value: w.id })}>
              <ArtSlot slot={`world_${w.id}`} />
              <strong>{w.name}</strong>
              <span style={{ display: 'block', fontSize: 15 }}>{w.kidText}</span>
            </button>
          ))}
        </div>
      )}

      {world && state.step !== 'result' && <WorldFacts world={world} />}
      {state.step === 'predict' && (
        <div style={ROW}>
          {CONDITION_IDS.map((c) => (
            <button key={c} type="button" data-testid={`guess-${c}`} style={BTN} onClick={() => dispatch({ type: 'guess', value: c })}>
              {CONDITION_WORDS[c]}
            </button>
          ))}
        </div>
      )}
      {state.step === 'design' && <Design state={state} dispatch={dispatch} />}
      {state.step === 'result' && <Result state={state} dispatch={dispatch} />}
    </div>
  );
}
