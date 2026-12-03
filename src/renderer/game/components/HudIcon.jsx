import { HUD_ICON_PX, resolveHudIcon } from '../ui/hudIcons.js';

/**
 * A test build may put a known picture in a slot, to prove the hookup
 * draws it. Same switch as the game's other test handles; a shipped
 * build never reads it.
 */
const TEST_ART = import.meta.env.DEV || import.meta.env.VITE_E2E_HANDLE === 'true';

/**
 * One HUD or inventory icon.
 *
 * Draws the painted icon for `slot` when the switch is on and the slot
 * has approved art (ui/hudIcons.js). Otherwise it renders `glyph`, the
 * emoji that was there before, as a bare text node, so the markup is
 * the same as it was.
 */
export default function HudIcon({ slot, glyph, size = HUD_ICON_PX, label = '' }) {
  const extraArt = TEST_ART && typeof window !== 'undefined' ? window.__bbHudIconArt : null;
  const icon = resolveHudIcon(slot, glyph, { extraArt });
  if (!icon.src) return icon.glyph;
  return (
    <img
      src={icon.src}
      alt={label}
      width={size}
      height={size}
      draggable={false}
      data-hud-icon={slot}
      style={{
        width: size, height: size, imageRendering: 'pixelated', display: 'inline-block', verticalAlign: 'middle',
      }}
    />
  );
}
