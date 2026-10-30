/**
 * Automatic answer judging.
 *
 * Normalizes both sides (case, punctuation, accents, "What is"/"Who are"
 * prefixes, leading articles) and then allows a small edit distance so minor
 * typos are still accepted. A host can always override with ruleAnswer().
 */

const QUESTION_PREFIX =
  /^(what|who|where|when|which|why|how)\s+(is|are|was|were|am)\s+/;
const LEADING_ARTICLE = /^(the|a|an)\s+/;

export function normalizeResponse(input: string): string {
  let s = input
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // strip accents
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9\s]/g, " ") // drop punctuation
    .replace(/\s+/g, " ")
    .trim();
  s = s.replace(QUESTION_PREFIX, "");
  s = s.replace(LEADING_ARTICLE, "");
  return s.trim();
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const curr = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j]! + 1, curr[j - 1]! + 1, prev[j - 1]! + cost);
    }
    prev = curr;
  }
  return prev[b.length]!;
}

/**
 * Returns true if `given` matches `correct` or any alternate.
 * @param tolerance fraction of the expected length allowed as edits (0..1).
 */
export function isCorrectResponse(
  given: string,
  correct: string,
  alternates: readonly string[] = [],
  tolerance = 0.2,
): boolean {
  const g = normalizeResponse(given);
  if (!g) return false;
  for (const candidate of [correct, ...alternates]) {
    const c = normalizeResponse(candidate);
    if (!c) continue;
    if (g === c) return true;
    // Numbers must match exactly (no "1941" vs "1942" leniency).
    if (/\d/.test(c) || /\d/.test(g)) continue;
    const allowed = Math.floor(c.length * tolerance);
    if (allowed > 0 && levenshtein(g, c) <= allowed) return true;
  }
  return false;
}
