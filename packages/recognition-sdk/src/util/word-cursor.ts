const MAXIMUM_LOOKAHEAD_OFFSET = 2;

const MINIMUM_FUZZY_WORD_LENGTH = 4;

const MINIMUM_LOOKAHEAD_COMBINED_LENGTH = 7;

const MINIMUM_LOOKAHEAD_WORD_LENGTH = 4;

const MINIMUM_SPLIT_WORD_LENGTH = 6;

function normalizeWord(word: string): string {
  return word
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

function tokenizeSpokenText(spokenText: string): string[] {
  return spokenText
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function editDistanceWithinOne(first: string, second: string): boolean {
  if (first === second) {
    return true;
  }

  if (Math.abs(first.length - second.length) > 1) {
    return false;
  }

  let index = 0;

  while (
    index < first.length &&
    index < second.length &&
    first[index] === second[index]
  ) {
    index++;
  }

  if (first.length === second.length) {
    return first.slice(index + 1) === second.slice(index + 1);
  }

  return first.length < second.length
    ? first.slice(index) === second.slice(index + 1)
    : first.slice(index + 1) === second.slice(index);
}

function matchSingleWord(spokenWord: string, targetWord: string): boolean {
  return targetWord.length < MINIMUM_FUZZY_WORD_LENGTH
    ? spokenWord === targetWord
    : editDistanceWithinOne(spokenWord, targetWord);
}

function findStrictLookahead(
  targets: readonly string[],
  tokens: readonly string[],
  cursor: number,
  tokenIndex: number,
): number | null {
  if (tokenIndex + 1 >= tokens.length) {
    return null;
  }

  const firstSpoken = tokens[tokenIndex];
  const secondSpoken = tokens[tokenIndex + 1];
  const maximumOffset = Math.min(
    MAXIMUM_LOOKAHEAD_OFFSET,
    targets.length - cursor - 2,
  );

  for (let offset = 1; offset <= maximumOffset; offset++) {
    const firstTarget = targets[cursor + offset];
    const secondTarget = targets[cursor + offset + 1];

    if (!firstTarget || !secondTarget) {
      continue;
    }

    if (
      Math.max(firstTarget.length, secondTarget.length) <
        MINIMUM_LOOKAHEAD_WORD_LENGTH ||
      firstTarget.length + secondTarget.length <
        MINIMUM_LOOKAHEAD_COMBINED_LENGTH
    ) {
      continue;
    }

    if (firstSpoken === firstTarget && secondSpoken === secondTarget) {
      return offset;
    }
  }

  return null;
}

export function matchWordCursor(
  passageWords: readonly string[],
  spokenText: string,
): number {
  const targets = passageWords.map(normalizeWord);
  const tokens = tokenizeSpokenText(spokenText);

  let cursor = 0;

  for (
    let tokenIndex = 0;
    tokenIndex < tokens.length && cursor < targets.length;
    tokenIndex++
  ) {
    const targetWord = targets[cursor];
    const spokenWord = tokens[tokenIndex];

    if (!targetWord) {
      cursor++;
      continue;
    }

    if (matchSingleWord(spokenWord, targetWord)) {
      cursor++;
      continue;
    }

    if (
      tokenIndex + 1 < tokens.length &&
      targetWord.length >= MINIMUM_SPLIT_WORD_LENGTH &&
      editDistanceWithinOne(spokenWord + tokens[tokenIndex + 1], targetWord)
    ) {
      cursor++;
      tokenIndex++;
      continue;
    }

    const lookaheadOffset = findStrictLookahead(
      targets,
      tokens,
      cursor,
      tokenIndex,
    );

    if (lookaheadOffset !== null) {
      cursor += lookaheadOffset + 2;
      tokenIndex++;
    }
  }

  return cursor;
}
