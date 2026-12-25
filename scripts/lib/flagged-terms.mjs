/**
 * The place-name terms barred from our own text (rulings #391, #393), and what
 * counts as a quoted source. One list: the local-names lint (card #399) uses it,
 * and the #392 framing lint should import it instead of keeping its own copy.
 *
 * The rules and the content-lint markers are those of the framing lint on
 * docs/world-content-guidelines, plus the Hebrew-script bar already tested in
 * tests/local-names.test.mjs.
 */
export const PLACE_NAME_RULES = Object.freeze([
  ['israel-place-or-source', /\bisrael(i|is)?\b/i],
  ['holy-land-style-name', /\b(Holy Land|Judea and Samaria|Promised Land)\b/i],
  ['hebrew-place-name', /\bTel\s+[A-Z][a-z]+|\b(Be'?er[- ]?Sheva|Beersheba|Negev|Eilat|Ashkelon|Ashdod|Yerushalayim|Tzfat|Kiryat\s+[A-Z]\w+|Nahal\s+[A-Z]\w+)\b/],
  ['hebrew-script', /[\u0590-\u05FF]+/],
]);

/** The rules one string breaks, as `{ rule, term }`. No allowlist: use for our own words. */
export function flaggedIn(text) {
  const out = [];
  for (const [rule, re] of PLACE_NAME_RULES) {
    const m = String(text).match(re);
    if (m) out.push({ rule, term: m[0] });
  }
  return out;
}

/** The part of a line that is our own text: URLs, quoted sources and citations removed. */
function ownText(line, isMarkdown, state) {
  if (/<!--\s*content-lint:off\s*-->/.test(line)) { state.off = true; return ''; }
  if (/<!--\s*content-lint:on\s*-->/.test(line)) { state.off = false; return ''; }
  if (state.off || /content-lint:ok\b/.test(line)) return '';

  if (isMarkdown) {
    if (/^\s*>/.test(line)) return '';
    if (!/https?:\/\//.test(line)) return line;
    return line
      .replace(/\[[^\]]*\]\(https?:\/\/(?:[^()\s]|\([^()\s]*\))*\)/g, ' ') // [source title](url)
      .replace(/https?:\/\/\S+/g, ' ')
      .replace(/"[^"]*"|\u201c[^\u201d]*\u201d/g, ' ');
  }
  // In code, only a source(...) entry is a citation; any other string is our text.
  const code = /\bsource\(/.test(line) ? line.replace(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`[^`]*`/g, ' ') : line;
  return code.replace(/https?:\/\/[^\s'"`]+/g, ' ');
}

/** Problems in a whole file, as `path:line: rule: "term"`. */
export function flaggedProblems(text, path) {
  const out = [];
  const state = { off: false };
  const isMarkdown = path.endsWith('.md');
  text.split(/\r?\n/).forEach((line, i) => {
    for (const { rule, term } of flaggedIn(ownText(line, isMarkdown, state))) {
      out.push(`${path}:${i + 1}: ${rule}: "${term}"`);
    }
  });
  return out;
}
