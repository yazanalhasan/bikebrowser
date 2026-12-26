/**
 * The clean-room check (CAP-B2, board card #379): the s7 checklist for the
 * chosen world, asked before anything would launch. Rules are
 * checkProtection() in capstoneScore.js; choices live in benchModel.js. A
 * failed item says why and "Fix this" goes to its choice. Nothing is saved.
 */
import { useRef } from 'react';
import { getTargetWorld } from '../data/targetWorlds.js';
import { TEXT } from '../data/capstoneBenchText.js';
import { CHECK_FIELDS, protectionOptions, roomCheck } from '../systems/capstone/benchModel.js';
import { Real } from './RealLine.jsx';
import { BTN, BTN_ON, ROW, CARD, Choice } from './benchUi.jsx';

export default function ProtectionPanel({ state, dispatch }) {
  const world = getTargetWorld(state.worldId);
  const options = protectionOptions(world, state.protection);
  const check = roomCheck(state);
  const questions = useRef({});
  const chosen = (field, value) => (field === 'containment'
    ? state.protection.containment.includes(value) : state.protection[field] === value);
  const goTo = (id) => {
    const el = questions.current[id];
    el?.scrollIntoView({ block: 'center' });
    el?.querySelector('button')?.focus();
  };

  return (
    <section style={CARD} data-testid="protection-panel">
      <Real id="protect" />
      {!check.releaseAllowed && <p data-testid="sealed-only"><strong>{TEXT.sealedOnly}</strong></p>}
      {check.items.map((item) => {
        const field = CHECK_FIELDS[item.id];
        return (
          <div
            key={item.id}
            ref={(el) => { questions.current[item.id] = el; }}
            role="group"
            aria-label={TEXT.questions[item.id]}
            data-testid={`check-${item.id}`}
            data-ok={state.checked ? item.ok : undefined}
          >
            <h3>{state.checked ? `${item.ok ? TEXT.good : TEXT.toFix} ` : ''}{TEXT.questions[item.id]}</h3>
            {item.id === 'two_layers' && <p style={{ fontSize: 15 }}>{TEXT.dependencyNote}</p>}
            <div style={ROW}>
              {options[field].map((value) => (
                <Choice
                  key={value}
                  data-testid={`answer-${field}-${value}`}
                  on={chosen(field, value)}
                  onClick={() => dispatch({ type: 'answer', field, value })}
                >
                  {world.avoidZones.includes(value) ? `${TEXT.flagged}: ` : ''}{TEXT.answers[field][value]}
                </Choice>
              ))}
            </div>
            {state.checked && !item.ok && (
              <div style={{ background: '#fef3c7', borderRadius: 10, padding: 10, marginTop: 6 }}>
                <p data-testid="why" style={{ margin: '0 0 6px' }}>{item.hint}</p>
                <button type="button" data-testid={`fix-${item.id}`} style={BTN} onClick={() => goTo(item.id)}>{TEXT.fix}</button>
              </div>
            )}
          </div>
        );
      })}
      <div style={{ ...ROW, marginTop: 14 }}>
        <button type="button" data-testid="check-room" style={BTN_ON} onClick={() => dispatch({ type: 'check' })}>{TEXT.checkRoom}</button>
        <button type="button" data-testid="back-to-result" style={BTN} onClick={() => dispatch({ type: 'back' })}>{TEXT.backToResult}</button>
      </div>
      {state.checked && (
        <p role="status" data-testid="room-status" data-ok={check.ok}>{check.ok ? TEXT.passed : TEXT.notPassed}</p>
      )}
    </section>
  );
}
