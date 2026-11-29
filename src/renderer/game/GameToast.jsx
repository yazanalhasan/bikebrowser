import { useEffect, useState } from 'react';

import { TOAST_FADE_MS, TOAST_LIFE_MS, toastStyle } from './ui/toastStyle.js';

/**
 * One toast card: whole until the last moment, then a short fade out.
 *
 * The life is a timer here, not a CSS animation and not a class the
 * parent flips. The parent only re-renders on a once-a-second sweep,
 * which is how the old card came to sit half-faded for a second and a
 * half; and `.bb-reduced-motion *` forces every animation to finish in
 * a thousandth of a millisecond, so an animated life showed the toast
 * for no time at all. A transition survives that rule (it is shortened
 * to 120ms, which is still an exit).
 */
export default function GameToast({ toast, icon }) {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const age = Date.now() - toast.shownAt;
    const timer = setTimeout(
      () => setLeaving(true),
      Math.max(0, TOAST_LIFE_MS - TOAST_FADE_MS - age),
    );
    return () => clearTimeout(timer);
  }, [toast.shownAt]);

  return (
    <div
      data-toast={toast.severity || 'info'}
      style={{ ...toastStyle(toast.severity), opacity: leaving ? 0 : 1 }}
      className="game-toast rounded-xl px-4 py-2.5 shadow-lg text-sm leading-snug"
    >
      <span className="mr-1.5">{icon}</span>
      {toast.message}
    </div>
  );
}
