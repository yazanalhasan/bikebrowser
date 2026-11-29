/**
 * How a lab rig's readout fields are laid out inside its panel.
 *
 * One row if it fits; otherwise two rows, split at whichever point makes
 * the wider row narrowest; otherwise one field per line.
 *
 * The two-row split used to be "first half, second half". For the
 * Thermal Rig's three fields that put "Temperature" and "Length" on one
 * row (39 characters) and "ΔL" alone on the other. At 375x667 the font
 * is 16px, and that row is 344px in this machine's monospace font and
 * 376px in a Linux one, against a 356px limit (review of 4e4fdf6, MUST
 * 1). On the wider font it fell through to three lines, the panel grew
 * to 116 and covered the sample cards that start at 104. Splitting
 * after "Temperature" instead gives 31 characters, which fits in both.
 *
 * Pure: `widthOf` is whatever measures a string (the scene passes its
 * own Text object), so the choice can be tested without a browser.
 *
 * @param {string[]} parts   one "Label: value" string per field
 * @param {(text: string) => number} widthOf
 * @param {number} maxW      widest a row may be
 * @returns {string} the text to show, rows separated by "\n"
 */
export function layoutReadout(parts, widthOf, maxW) {
  if (!parts.length) return '';
  for (const gap of ['    ', '  ']) {
    const oneRow = parts.join(gap);
    if (widthOf(oneRow) <= maxW) return oneRow;
  }

  let best = null;
  for (let k = 1; k < parts.length; k += 1) {
    const rows = [parts.slice(0, k).join('  '), parts.slice(k).join('  ')];
    const widest = Math.max(widthOf(rows[0]), widthOf(rows[1]));
    if (widest <= maxW && (!best || widest < best.widest)) {
      best = { widest, text: rows.join('\n') };
    }
  }
  if (best) return best.text;

  // One field per line always fits: a single field is shorter than any
  // panel the rigs draw.
  return parts.join('\n');
}

/** How many rows a laid-out readout has. */
export function readoutRowCount(text) {
  return text ? text.split('\n').length : 0;
}
