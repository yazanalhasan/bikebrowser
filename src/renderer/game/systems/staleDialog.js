/**
 * A scene that has just started owns the dialog box.
 *
 * `dialogEvent` lives in the game registry, which outlives every scene, and the React layer shows
 * whatever is in it. A purely informational line (no choices, no quest step) that one scene wrote
 * was therefore still on the screen after the child walked out of it: Zuzu's garage welcome
 * ("Head outside through the door at the bottom...") appeared on top of the Altiplano, and
 * would on top of any other scene reached before it was closed.
 *
 * Informational lines never carry over a scene start. Dialogs with choices or a quest step are
 * left alone: those are the offers and steps other systems queue deliberately before a transition.
 * So is a line marked `keepAcrossScenes`: news said once (the end of Act 1) that must not be lost if a
 * scene happens to start before the child has read it.
 */
export function isStaleInformationalDialog(dialog) {
  if (!dialog || typeof dialog !== 'object') return false;
  const hasChoices = Array.isArray(dialog.choices) && dialog.choices.length > 0;
  return !hasChoices && !dialog.step && !dialog.keepAcrossScenes;
}
