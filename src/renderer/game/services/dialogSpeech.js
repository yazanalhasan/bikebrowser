/**
 * What a dialog box says aloud: any right/wrong feedback and hint, then the
 * line itself with its answer choices. Pure, so it can be tested without a
 * speech engine.
 */

function getChoiceLabel(choice) {
  if (typeof choice === 'string') return choice;
  return choice?.label || choice?.text || '';
}

export function buildQuestionSpeechText(stem, choices) {
  const cleanStem = (stem || '').trim();
  const optionText = (Array.isArray(choices) ? choices : [])
    .map(getChoiceLabel)
    .filter(Boolean)
    .map((label, i) => `Option ${i + 1}: ${label}`)
    .join('. ');

  if (!optionText) return cleanStem;
  if (!cleanStem) return `${optionText}.`;
  const separator = cleanStem && /[.!?]$/.test(cleanStem) ? ' ' : '. ';
  return `${cleanStem}${separator}${optionText}.`;
}

export function isQuestionDialog(dialog) {
  return dialog?.step?.type === 'quiz'
    || (Array.isArray(dialog?.choices) && dialog.choices.length > 0);
}

function joinSpeech(parts) {
  return parts
    .filter(Boolean)
    .map((part, i, all) => (i < all.length - 1 && !/[.!?]$/.test(part.trim())
      ? `${part.trim()}.`
      : part.trim()))
    .join(' ');
}

/**
 * The speech for a dialog that has just been shown.
 *
 * `previous` is what this returned for the box's last content (null when the
 * box was closed). Feedback is said once per answer; a retry repeats the
 * question on screen, which is not read again.
 *
 * @returns {null|{ key: string, line: string, text: string }} null when
 *   nothing changed; `text` is '' when there is nothing new to say.
 */
export function nextDialogSpeech(dialog, previous = null) {
  const stem = dialog.aiDialogue?.spokenLine || dialog.text;
  const line = (isQuestionDialog(dialog)
    ? buildQuestionSpeechText(stem, dialog.choices)
    : stem) || '';
  const feedback = [dialog.quizFeedback, dialog.quizHint].filter(Boolean);
  const key = JSON.stringify([line, feedback, dialog.quizAttempts ?? null]);
  if (key === previous?.key) return null;
  // A right answer with nothing after it shows the explanation twice.
  const fresh = line !== previous?.line && !feedback.some((f) => f.includes(line));
  return { key, line, text: joinSpeech([...feedback, fresh ? line : '']) };
}
