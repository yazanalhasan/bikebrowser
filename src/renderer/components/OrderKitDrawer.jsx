import { useEffect, useMemo, useRef, useState } from 'react';
import {
  formatBomCsv,
  formatBomMarkdown,
  formatBomPlain,
  kitIdFromSlots,
  loadOrderedMap,
  nextUnorderedItem,
  saveOrderedMap,
  shareKitUrl,
  summarizeOrder,
} from '../../services/orderKitLogic.js';

function money(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return 'Price unknown';
  return `$${amount.toFixed(2)}`;
}

function statusTone(status) {
  if (status === 'live') return 'bg-emerald-100 text-emerald-950 border-emerald-300';
  if (status === 'stale') return 'bg-amber-100 text-amber-950 border-amber-300';
  return 'bg-slate-200 text-slate-950 border-slate-400';
}

function statusLabel(status) {
  if (status === 'live') return 'Live';
  if (status === 'stale') return 'Stale';
  return 'Estimated';
}

async function copyText(text) {
  if (navigator?.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const area = document.createElement('textarea');
  area.value = text;
  document.body.appendChild(area);
  area.select();
  document.execCommand('copy');
  area.remove();
}

function downloadFile(filename, text, type) {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export default function OrderKitDrawer({
  open,
  onClose,
  items = [],
  slots = {},
  kitId,
  goal = '',
  category = '',
  donorId = '',
  compatibility = null,
}) {
  const resolvedKitId = kitId || kitIdFromSlots(slots);
  const [ordered, setOrdered] = useState({});
  const [notice, setNotice] = useState('');
  const listRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setOrdered(loadOrderedMap(resolvedKitId));
    setNotice('');
    if (listRef.current) listRef.current.scrollTop = 0;
  }, [open, resolvedKitId]);

  const rows = useMemo(() => items.map((item) => ({
    ...item,
    ordered: Boolean(ordered[item.id]),
  })), [items, ordered]);

  const summary = useMemo(() => summarizeOrder(rows, ordered), [rows, ordered]);
  const findings = compatibility?.findings || [];
  const problems = findings.filter((finding) => finding.severity === 'incompatible').length;
  const warnings = findings.filter((finding) => finding.severity === 'warning').length;

  function toggleOrdered(id) {
    setOrdered((current) => {
      const next = { ...current, [id]: !current[id] };
      saveOrderedMap(resolvedKitId, next);
      return next;
    });
  }

  function openNext() {
    const next = nextUnorderedItem(rows, ordered);
    if (!next?.buyUrl) {
      setNotice('Every remaining part is missing a buy link.');
      return;
    }
    window.open(next.buyUrl, '_blank', 'noopener,noreferrer');
  }

  async function copyBom(kind) {
    const text = kind === 'plain' ? formatBomPlain(rows, summary) : formatBomMarkdown(rows, summary);
    await copyText(text);
    setNotice(kind === 'plain' ? 'Copied the plain-text bill of materials.' : 'Copied the Markdown bill of materials.');
  }

  function exportCsv() {
    downloadFile('bike-kit-bom.csv', formatBomCsv(rows), 'text/csv;charset=utf-8');
    setNotice('Downloaded the CSV bill of materials.');
  }

  function printBom() {
    window.print();
  }

  async function copyShare() {
    const url = shareKitUrl(window.location.origin, '/builder', {
      slots,
      goal,
      category,
      donorId,
    });
    await copyText(url);
    setNotice('Copied a shareable kit link.');
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center overflow-hidden bg-slate-950/50 p-0 sm:items-center sm:p-4" data-testid="order-kit-drawer">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-kit-title"
        className="flex h-[100dvh] w-full max-w-3xl flex-col overflow-hidden rounded-none bg-white shadow-xl sm:rounded-2xl"
      >
        <header className="flex items-start justify-between gap-3 border-b border-slate-200 p-3 sm:p-4 [@media(max-height:500px)]:p-2">
          <div className="min-w-0">
            <h2 id="order-kit-title" className="text-2xl font-bold text-slate-950">Order Kit</h2>
            <p className="mt-1 text-sm text-slate-700 [@media(max-height:500px)]:hidden">
              Direct merchant links for each part. Estimated prices stay labeled Estimated.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 min-w-11 rounded-xl border border-slate-400 px-3 font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
          >
            Close
          </button>
        </header>

        <div className="border-b border-slate-200 bg-sky-50 p-3 sm:p-4 [@media(max-height:500px)]:p-2" data-testid="order-kit-summary">
          <p className="hidden text-sm font-semibold text-slate-900 [@media(max-height:500px)]:block">
            Total {money(summary.total)} · Already ordered {money(summary.orderedTotal)} · Remaining {money(summary.remainingTotal)} · {problems ? `${problems} problems` : (warnings ? `${warnings} warnings` : 'Checked')}
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 [@media(max-height:500px)]:hidden">
            <SummaryStat label="Total kit" value={money(summary.total)} detail={`${summary.itemCount} parts`} />
            <SummaryStat label="Already ordered" value={money(summary.orderedTotal)} detail={`${summary.orderedCount} parts`} />
            <SummaryStat label="Remaining" value={money(summary.remainingTotal)} detail={`${summary.remainingCount} parts`} />
            <SummaryStat
              label="Fit check"
              value={problems ? `${problems} problems` : (warnings ? `${warnings} warnings` : 'Checked')}
              detail={compatibility?.verdict || 'See Bike Builder'}
            />
          </div>
        </div>

        <div ref={listRef} className="min-h-[10rem] flex-1 overflow-y-auto p-3 sm:p-4 [@media(max-height:500px)]:min-h-[7rem] [@media(max-height:500px)]:p-2" data-testid="order-kit-list">
          <ul className="space-y-3">
            {rows.map((item) => (
              <li key={`${item.slot || item.category}-${item.id}`} className="rounded-2xl border border-slate-200 p-3 [@media(max-height:500px)]:p-2" data-testid={`order-kit-row-${item.id}`}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">{item.slot || item.category}</p>
                    <p className="text-base font-bold text-slate-950">{item.name}</p>
                    <p className="text-sm text-slate-700 [@media(max-height:500px)]:hidden">{item.merchantName || 'Catalog baseline'}</p>
                  </div>
                  <p className="text-lg font-bold text-slate-950">{money(item.price)}</p>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className={`rounded-full border px-2 py-1 text-xs font-bold ${statusTone(item.status)}`}>
                    {statusLabel(item.status)}
                  </span>
                  <span className="rounded-full border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-800">
                    {item.inStock == null ? 'Stock unknown' : (item.inStock ? 'In stock' : 'Out of stock')}
                  </span>
                  {item.buyUrl ? (
                    <a
                      href={item.buyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center rounded-xl bg-sky-800 px-4 py-2 font-semibold text-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                    >
                      Buy this part
                    </a>
                  ) : (
                    <span className="text-sm text-slate-700">No buy link recorded.</span>
                  )}
                  <label className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 px-3 font-semibold text-slate-900">
                    <input
                      type="checkbox"
                      className="h-5 w-5"
                      checked={Boolean(ordered[item.id])}
                      onChange={() => toggleOrdered(item.id)}
                      data-testid={`ordered-${item.id}`}
                    />
                    Ordered
                  </label>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <footer className="border-t border-slate-200 p-3 sm:p-4 [@media(max-height:500px)]:p-2">
          <div className="flex flex-wrap gap-2 [@media(max-height:500px)]:flex-nowrap [@media(max-height:500px)]:overflow-x-auto">
            <button type="button" data-testid="open-next-unordered" onClick={openNext} className="min-h-11 rounded-xl bg-slate-900 px-4 py-2 font-semibold text-white focus:outline-none focus:ring-2 focus:ring-slate-900">
              Open Next Unordered Link
            </button>
            <button type="button" data-testid="copy-bom-markdown" onClick={() => copyBom('markdown')} className="min-h-11 rounded-xl border border-slate-400 bg-white px-4 py-2 font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900">
              Copy BOM (Markdown)
            </button>
            <button type="button" data-testid="export-csv" onClick={exportCsv} className="min-h-11 rounded-xl border border-slate-400 bg-white px-4 py-2 font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900">
              Export CSV
            </button>
            <button type="button" data-testid="print-bom" onClick={printBom} className="min-h-11 rounded-xl border border-slate-400 bg-white px-4 py-2 font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900">
              Print BOM
            </button>
            <button type="button" data-testid="copy-share-link" onClick={copyShare} className="min-h-11 rounded-xl border border-slate-400 bg-white px-4 py-2 font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900">
              Copy Shareable Kit Link
            </button>
          </div>
          {notice && <p className="mt-3 text-sm text-slate-800" role="status">{notice}</p>}
        </footer>
      </div>
    </div>
  );
}

function SummaryStat({ label, value, detail }) {
  return (
    <div className="min-w-0 rounded-xl bg-white p-3 [@media(max-height:500px)]:p-2">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">{label}</p>
      <p className="truncate text-lg font-bold text-slate-950">{value}</p>
      <p className="text-xs text-slate-700">{detail}</p>
    </div>
  );
}
