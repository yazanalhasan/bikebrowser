/**
 * A card that opens by itself must not take a tap already on its way as
 * the child's answer (playtest 2026-12-24, finding 6).
 *
 * Put `ref` on the card (keyed by its question), `disabled` on its buttons,
 * `onPointerDown` on each of them, and only act when `accepts(event)`.
 */
import { useCallback, useRef, useState } from 'react';

export const TAP_GUARD_MS = 700;

export default function useTapGuard() {
  const [armed, setArmed] = useState(false);
  const armedRef = useRef(false);
  const pressedArmed = useRef(false);
  const timer = useRef(null);

  // Runs each time the card appears or goes away, so the wait starts again
  // when it comes back from behind a dialogue or a panel.
  const ref = useCallback((node) => {
    clearTimeout(timer.current);
    armedRef.current = false;
    pressedArmed.current = false;
    setArmed(false);
    if (node) {
      timer.current = setTimeout(() => {
        armedRef.current = true;
        setArmed(true);
      }, TAP_GUARD_MS);
    }
  }, []);

  const onPointerDown = useCallback(() => { pressedArmed.current = armedRef.current; }, []);

  // A keyboard click has detail 0 and no pointer press; a tap or mouse
  // click must also have started on the card after it was ready.
  const accepts = useCallback((event) => armedRef.current
    && (event.detail === 0 || pressedArmed.current), []);

  return { ref, armed, onPointerDown, accepts };
}
