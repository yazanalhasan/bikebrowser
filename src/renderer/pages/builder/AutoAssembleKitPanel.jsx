import { useMemo, useState } from 'react';
import {
  ASSEMBLER_CATEGORIES,
  GOAL_TIERS,
  assembleKit,
  compatibleAlternatives,
  shouldOpenOrderKit,
  swapKitPart,
} from '../../../services/kitAssembler.js';

export default function AutoAssembleKitPanel({
  catalog,
  rules,
  kits,
  donors,
  assembled,
  onAssembled,
  onLoadBuild,
  onOrderKit,
}) {
  const [category, setCategory] = useState('e-bike');
  const [goal, setGoal] = useState('budget_hub');
  const [donorId, setDonorId] = useState('hub-motor-48');
  const [frameId, setFrameId] = useState('');
  const [swapSlot, setSwapSlot] = useState(null);

  const frames = useMemo(
    () => (catalog.parts || []).filter((part) => part.category === 'frame' && part.specs?.rearAxle),
    [catalog],
  );

  const donor = useMemo(() => {
    if (frameId) return frameId;
    return donors.find((item) => item.id === donorId) || null;
  }, [donors, donorId, frameId]);

  const alternatives = useMemo(() => {
    if (!swapSlot || !assembled?.build) return [];
    return compatibleAlternatives(swapSlot, assembled.build, catalog, rules);
  }, [swapSlot, assembled, catalog, rules]);

  function runAssemble() {
    const result = assembleKit({
      catalog,
      rules,
      donor,
      category,
      goal,
      kits,
    });
    onAssembled(result);
    if (result.build) onLoadBuild(result.build, result);
    if (shouldOpenOrderKit(result)) onOrderKit();
  }

  function swapPart(partId) {
    if (!assembled || !swapSlot) return;
    const next = swapKitPart(assembled, swapSlot, partId, catalog, rules);
    onAssembled(next);
    if (next.build) onLoadBuild(next.build, next);
    setSwapSlot(null);
  }

  return (
    <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm" data-testid="auto-assemble-panel">
      <h2 className="text-2xl font-bold">Auto-Assemble Kit</h2>
      <p className="mt-2 text-base text-slate-800">
        Pick a donor bike or category and a goal. The assembler checks axle, bottom bracket, voltage, wheel size, and brakes before it adds a part.
      </p>

      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Kit category">
        {ASSEMBLER_CATEGORIES.map((item) => (
          <button
            key={item.id}
            type="button"
            data-testid={`assemble-category-${item.id.replaceAll(' ', '-')}`}
            aria-pressed={category === item.id}
            onClick={() => setCategory(item.id)}
            className={`min-h-11 rounded-xl px-4 py-2 font-semibold focus:outline-none focus:ring-2 focus:ring-slate-900 ${
              category === item.id ? 'bg-sky-800 text-white' : 'border border-slate-400 bg-white text-slate-900'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Donor bike">
        {donors.map((item) => (
          <button
            key={item.id}
            type="button"
            data-testid={`assemble-donor-${item.id}`}
            aria-pressed={!frameId && donorId === item.id}
            onClick={() => {
              setDonorId(item.id);
              setFrameId('');
            }}
            className={`min-h-11 rounded-xl px-4 py-2 font-semibold focus:outline-none focus:ring-2 focus:ring-slate-900 ${
              !frameId && donorId === item.id ? 'bg-amber-400 text-slate-950' : 'border border-slate-400 bg-white text-slate-900'
            }`}
          >
            {item.name}
          </button>
        ))}
      </div>

      <label className="mt-3 block text-sm font-semibold text-slate-800">
        Or start from a catalog frame
        <select
          data-testid="assemble-frame"
          className="mt-1 min-h-11 w-full rounded-xl border border-slate-400 bg-white px-3"
          value={frameId}
          onChange={(event) => setFrameId(event.target.value)}
        >
          <option value="">Use the donor bike</option>
          {frames.map((frame) => (
            <option key={frame.id} value={frame.id}>
              {frame.brand} {frame.model} · {frame.specs.rearAxle}
            </option>
          ))}
        </select>
      </label>

      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Goal tier">
        {GOAL_TIERS.map((item) => (
          <button
            key={item.id}
            type="button"
            data-testid={`assemble-goal-${item.id}`}
            aria-pressed={goal === item.id}
            onClick={() => setGoal(item.id)}
            className={`min-h-11 rounded-xl px-4 py-2 font-semibold focus:outline-none focus:ring-2 focus:ring-slate-900 ${
              goal === item.id ? 'bg-sky-800 text-white' : 'border border-slate-400 bg-white text-slate-900'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          data-testid="assemble-kit"
          onClick={runAssemble}
          className="min-h-11 rounded-xl bg-slate-900 px-4 py-2 font-semibold text-white focus:outline-none focus:ring-2 focus:ring-slate-900"
        >
          Assemble & Order Kit
        </button>
        {assembled?.parts?.length > 0 && (
          <button
            type="button"
            data-testid="order-assembled-kit"
            onClick={onOrderKit}
            className="min-h-11 rounded-xl bg-amber-400 px-4 py-2 font-bold text-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-900"
          >
            Order This Kit
          </button>
        )}
      </div>

      {assembled && (
        <article className="mt-4 min-w-0 rounded-2xl border border-slate-200 bg-slate-50 p-4" data-testid="assemble-result">
          <h3 className="text-xl font-bold">Assembled kit</h3>
          <p className="mt-1 text-sm font-semibold text-slate-800" data-testid="assemble-verdict">
            Verdict: {assembled.verdict || 'not checked'}
          </p>
          {assembled.error && <p className="mt-2 text-sm text-rose-900">{assembled.error}</p>}
          <ul className="mt-3 space-y-2">
            {(assembled.notes || []).map((note) => (
              <li key={note} className="text-sm text-slate-800">{note}</li>
            ))}
            {(assembled.warnings || []).slice(0, 8).map((note) => (
              <li key={note} className="text-sm text-amber-950">{note}</li>
            ))}
          </ul>
          <ul className="mt-3 space-y-2">
            {(assembled.parts || []).map((part) => (
              <li key={`${part.slot}-${part.id}`} className="rounded-xl bg-white p-3" data-testid={`assemble-part-${part.slot}`}>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">{part.slot}</p>
                <p className="font-bold text-slate-950">{part.brand} {part.model}</p>
                <p className="text-sm text-slate-700">{part.reasoning || assembled.reasoning?.find((item) => item.partId === part.id)?.explanation}</p>
                <button
                  type="button"
                  className="mt-2 min-h-11 rounded-xl border border-slate-400 px-3 font-semibold text-slate-900"
                  onClick={() => setSwapSlot(part.slot)}
                >
                  Swap compatible part
                </button>
              </li>
            ))}
          </ul>
          {(assembled.rejected || []).length > 0 && (
            <div className="mt-3" data-testid="assemble-rejected">
              <h4 className="font-bold">Rejected parts</h4>
              <ul className="mt-1 list-disc pl-5">
                {assembled.rejected.map((item) => (
                  <li key={`${item.partId}-${item.reason}`}>{item.reason}</li>
                ))}
              </ul>
            </div>
          )}
        </article>
      )}

      {swapSlot && (
        <div className="mt-4 rounded-2xl border border-sky-200 bg-sky-50 p-3" data-testid="assemble-swap">
          <h4 className="font-bold">Compatible alternatives for {swapSlot}</h4>
          <ul className="mt-2 max-h-56 space-y-2 overflow-y-auto">
            {alternatives.map((part) => (
              <li key={part.id}>
                <button
                  type="button"
                  className="min-h-11 w-full rounded-xl bg-white px-3 text-left font-semibold"
                  onClick={() => swapPart(part.id)}
                >
                  {part.brand} {part.model}
                </button>
              </li>
            ))}
            {alternatives.length === 0 && <li className="text-sm text-slate-700">No fully checked alternatives yet.</li>}
          </ul>
        </div>
      )}
    </section>
  );
}
