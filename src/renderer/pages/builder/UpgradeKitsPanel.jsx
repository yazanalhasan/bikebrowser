import { validateUpgradeKit } from '../../../builder/kits.js';

const STATUS_TONE = {
  verified_compatible: 'bg-emerald-100 text-emerald-950 border-emerald-300',
  needs_verification: 'bg-slate-200 text-slate-950 border-slate-400',
  incompatible: 'bg-rose-100 text-rose-950 border-rose-300',
};

function money(item) {
  if (item?.estimatedPriceUsd == null) return 'Seed estimate missing';
  return `Seed estimate: ${item.estimatedPriceUsd} US dollars`;
}

export default function UpgradeKitsPanel({
  bikes,
  kits,
  partsById,
  rules,
  selectedBikeId,
  onSelectBike,
  selectedKitId,
  onSelectKit,
  onLoadKit,
  bucket,
}) {
  const bike = bikes.find((item) => item.id === selectedBikeId) || null;
  const visibleKits = kits.filter((kit) => {
    if (bucket !== 'all' && !(kit.seedBuckets || []).includes(bucket)) return false;
    if (!bike) return true;
    return (kit.baseBikeIds || []).includes(bike.id);
  });
  const selectedKit = visibleKits.find((kit) => kit.id === selectedKitId) || visibleKits[0] || null;
  const validation = selectedKit && bike
    ? validateUpgradeKit(selectedKit, bike, partsById, rules)
    : null;

  return (
    <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm" data-testid="upgrade-kits-panel">
      <h2 className="text-2xl font-bold">Upgrade Kits</h2>
      <p className="mt-2 text-base text-slate-800">
        Pick a bike, then open a kit. Seed prices are estimates, not live shop prices.
      </p>

      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Base bike">
        {bikes.map((item) => (
          <button
            key={item.id}
            type="button"
            data-testid={`base-bike-${item.id}`}
            aria-pressed={selectedBikeId === item.id}
            onClick={() => onSelectBike(item.id)}
            className={`min-h-11 rounded-xl px-4 py-2 font-semibold focus:outline-none focus:ring-2 focus:ring-slate-900 ${
              selectedBikeId === item.id ? 'bg-sky-800 text-white' : 'border border-slate-400 bg-white text-slate-900'
            }`}
          >
            {item.name}
          </button>
        ))}
      </div>

      {bike && (
        <p className="mt-3 text-sm text-slate-700" data-testid="selected-bike-note">
          {bike.note || bike.yearNotes || 'Draft base bike.'} {money(bike)}.
        </p>
      )}

      <ul className="mt-4 space-y-3">
        {visibleKits.map((kit) => (
          <li key={kit.id}>
            <button
              type="button"
              data-testid={`kit-card-${kit.id}`}
              onClick={() => onSelectKit(kit.id)}
              className={`min-h-11 w-full rounded-xl border px-4 py-3 text-left focus:outline-none focus:ring-2 focus:ring-slate-900 ${
                selectedKit?.id === kit.id ? 'border-sky-800 bg-sky-50' : 'border-slate-300 bg-white'
              }`}
            >
              <span className="block text-lg font-bold text-slate-950">{kit.name}</span>
              <span className="block text-sm text-slate-700">{kit.goal}</span>
              <span className="block text-sm font-semibold text-slate-800">{money(kit)}</span>
            </button>
          </li>
        ))}
      </ul>

      {visibleKits.length === 0 && (
        <p className="mt-4 text-base text-slate-800">No kits in this bucket for the selected bike.</p>
      )}

      {selectedKit && validation && (
        <article className={`mt-5 min-w-0 rounded-2xl border p-4 ${STATUS_TONE[validation.status]}`} data-testid="kit-detail">
          <h3 className="text-xl font-bold">{selectedKit.name}</h3>
          <p className="mt-2 text-lg font-semibold" data-testid="kit-status">{validation.label}</p>
          <p className="mt-2 text-sm">{selectedKit.yearNotes}</p>
          <p className="mt-2 text-sm font-semibold">{money(selectedKit)}. Price status: seed estimate.</p>
          <p className="mt-2 min-w-0 break-all text-sm [overflow-wrap:anywhere]" data-testid="kit-provenance">
            Confidence: {selectedKit.confidenceTier || 'draft'}.
            {selectedKit.checkedAt ? ` Checked ${selectedKit.checkedAt}.` : ''}
            {Array.isArray(selectedKit.sources) && selectedKit.sources.length > 0
              ? ` Sources: ${selectedKit.sources.join(' · ')}`
              : ''}
          </p>

          {selectedKit.requiredAdapters?.length > 0 && (
            <div className="mt-3">
              <h4 className="font-bold">Required adapters</h4>
              <ul className="mt-1 list-disc pl-5">
                {selectedKit.requiredAdapters.map((id) => (
                  <li key={id}>{partsById.get(id)?.model || id}</li>
                ))}
              </ul>
            </div>
          )}

          {selectedKit.modificationsRequired?.length > 0 && (
            <div className="mt-3">
              <h4 className="font-bold">Frame and workshop notes</h4>
              <ul className="mt-1 list-disc pl-5" data-testid="kit-mods">
                {selectedKit.modificationsRequired.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ul>
            </div>
          )}

          {validation.blockers.length > 0 && (
            <div className="mt-3">
              <h4 className="font-bold">Blockers</h4>
              <ul className="mt-1 list-disc pl-5" data-testid="kit-blockers">
                {validation.blockers.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {validation.reasons.length > 0 && (
            <div className="mt-3">
              <h4 className="font-bold">Needs verification</h4>
              <ul className="mt-1 list-disc space-y-1 pb-2 pl-5" data-testid="kit-reasons">
                {validation.reasons.slice(0, 12).map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          <button
            type="button"
            data-testid="load-kit-into-builder"
            onClick={() => onLoadKit(selectedKit, bike)}
            className="mt-4 min-h-11 rounded-xl bg-slate-900 px-4 py-2 font-semibold text-white focus:outline-none focus:ring-2 focus:ring-slate-900"
          >
            Load kit into Builder
          </button>
        </article>
      )}
    </section>
  );
}
