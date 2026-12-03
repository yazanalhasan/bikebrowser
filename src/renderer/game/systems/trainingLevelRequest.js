/**
 * Which editor-built training level the address asks for, if any.
 *
 * `/play?training=TrainingGarage`, on the dev server only. Pure, and in a
 * file of its own so it can be tested without loading Phaser: the name
 * has to be one of the known levels, and a build is never asked.
 *
 * @param {string} search  `window.location.search`
 * @param {string[]} known the level keys
 * @param {boolean} dev    `import.meta.env.DEV`
 * @returns {string|null}
 */
export function requestedTrainingLevel(search, known, dev) {
  if (!dev) return null;
  const wanted = new URLSearchParams(search || '').get('training');
  return wanted && known.includes(wanted) ? wanted : null;
}
