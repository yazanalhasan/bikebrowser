import { useEffect, useMemo, useState } from 'react';
import {
  getAct2BiologyLabActionForStep,
  getInitialWorkbenchSettings,
  getWorkbenchParameters,
  isAct2BiologyLabAvailable,
  runWorkbenchStepAndAdvance,
} from '../systems/biology/biologyWorkbench.js';
import { getCurrentStep } from '../systems/questSystem.js';
import QUESTS from '../data/quests.js';

/**
 * Biology Workbench panel (Act 2 biology quest chain).
 *
 * Mounted by GameContainer only once Act 2 is reached, so the Act 1 HUD is
 * unchanged. Shows the operation for the active biology lab step, its
 * adjustable parameters, and diagnostic feedback when a setting is outside
 * its working range. Text only: no pictographs.
 */
export default function BiologyWorkbenchModal({ state, onRun, onClose, onAdvanced }) {
  const action = getAct2BiologyLabActionForStep(state);
  const available = isAct2BiologyLabAvailable(state);
  const params = useMemo(() => (action ? getWorkbenchParameters(action.id) : []), [action?.id]);
  const [settings, setSettings] = useState(() => (action ? getInitialWorkbenchSettings(action.id) : {}));
  const [result, setResult] = useState(null);

  useEffect(() => {
    setSettings(action ? getInitialWorkbenchSettings(action.id) : {});
    setResult(null);
  }, [action?.id]);

  const step = getCurrentStep(state);
  const questTitle = state?.activeQuest?.id ? QUESTS[state.activeQuest.id]?.title : null;

  const setValue = (id, value) => {
    setSettings((prev) => ({ ...prev, [id]: value }));
    // Old feedback belongs to the previous settings.
    setResult((prev) => (prev && !prev.ok ? null : prev));
  };

  const run = () => {
    if (!action) return;
    const r = onRun(action.id, settings);
    setResult(r || null);
    // On success the quest moves on (often to a question dialog), so step
    // the workbench aside instead of covering the next step.
    if (r?.ok && r?.advanced && typeof onAdvanced === 'function') onAdvanced(r);
  };

  return (
    <div
      className="absolute inset-0 z-[45] bg-black/40 flex items-center justify-center p-2"
      data-testid="biology-workbench-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Biology Workbench"
    >
      <div
        data-testid="biology-workbench"
        className="bg-white rounded-xl shadow-xl w-full max-w-[34rem] max-h-[calc(100%-1rem)] flex flex-col overflow-hidden text-gray-800"
      >
        <div className="flex items-center justify-between px-3 py-2 border-b border-gray-200 bg-emerald-50">
          <div className="min-w-0">
            <div className="font-bold text-emerald-800 text-sm sm:text-base truncate">Biology Workbench</div>
            {questTitle && <div className="text-[11px] text-emerald-700 truncate">{questTitle}</div>}
          </div>
          <button
            type="button"
            onClick={onClose}
            data-testid="biology-workbench-close"
            aria-label="Close Biology Workbench"
            className="min-h-[44px] min-w-[44px] rounded-lg bg-white border border-gray-300 text-sm font-semibold text-gray-700 active:scale-95"
          >
            Close
          </button>
        </div>

        <div className="overflow-y-auto px-3 py-2 space-y-3 text-xs sm:text-sm">
          {!available && (
            <div data-testid="biology-workbench-locked">The Biology Workbench lab opens in Act 2.</div>
          )}

          {available && !action && (
            <div data-testid="biology-workbench-idle" className="space-y-1">
              <div className="font-semibold">No lab step is active right now.</div>
              <div className="text-gray-600">
                Start a biology quest from the Quest Board. When a step asks you to use the biology
                workbench, its controls will appear here.
              </div>
              {step?.text && <div className="text-amber-700">Current step: {step.text}</div>}
            </div>
          )}

          {available && action && (
            <>
              <div>
                <div className="font-semibold text-emerald-800" data-testid="biology-workbench-action">{action.label}</div>
                {step?.text && <div className="text-gray-600 mt-0.5">{step.text}</div>}
              </div>

              <div className="space-y-3">
                {params.map((p) => (
                  <div key={p.id} data-testid={`biology-param-${p.id}`}>
                    {p.kind === 'range' ? (
                      <>
                        <div className="flex justify-between gap-2">
                          <label htmlFor={`bw-${p.id}`} className="font-medium">{p.label}</label>
                          <span className="tabular-nums font-semibold" data-testid={`biology-param-value-${p.id}`}>
                            {settings[p.id]}{p.unit ? ` ${p.unit}` : ''}
                          </span>
                        </div>
                        <input
                          id={`bw-${p.id}`}
                          type="range"
                          min={p.min}
                          max={p.max}
                          step={p.step}
                          value={settings[p.id] ?? p.initial}
                          onChange={(e) => setValue(p.id, Number(e.target.value))}
                          className="w-full h-11 accent-emerald-600 cursor-pointer"
                        />
                      </>
                    ) : (
                      <>
                        <div className="font-medium mb-1">{p.label}</div>
                        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={p.label}>
                          {p.options.map((o) => {
                            const selected = settings[p.id] === o.value;
                            return (
                              <button
                                key={o.value}
                                type="button"
                                role="radio"
                                aria-checked={selected}
                                data-testid={`biology-choice-${p.id}-${o.value}`}
                                onClick={() => setValue(p.id, o.value)}
                                className={`min-h-[44px] rounded-lg border px-3 text-left ${selected
                                  ? 'bg-emerald-600 text-white border-emerald-700'
                                  : 'bg-white text-gray-700 border-gray-300'}`}
                              >
                                {o.label}
                              </button>
                            );
                          })}
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={run}
                data-testid="biology-workbench-run"
                className="w-full min-h-[44px] rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-3 active:scale-95"
              >
                Run: {action.label}
              </button>
            </>
          )}

          {result && (
            <div
              data-testid="biology-workbench-result"
              data-ok={result.ok ? 'true' : 'false'}
              role="status"
              className={`rounded-lg px-3 py-2 leading-snug ${result.ok
                ? 'bg-emerald-100 text-emerald-900'
                : 'bg-amber-100 text-amber-900'}`}
            >
              {result.ok ? result.message : (
                <ul className="list-disc pl-4 space-y-1">
                  {(result.issues && result.issues.length > 0
                    ? result.issues.map((i) => i.message)
                    : [result.message]).map((m, i) => <li key={i}>{m}</li>)}
                </ul>
              )}
              {result.ok && result.advanced && (
                <div className="mt-1 font-semibold">Quest step complete. The quest moved on.</div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
