import { GameError } from "./errors.js";
import type { Clue, FinalClue, GameData, Round, RoundInput } from "./types.js";

const BASE_VALUES = [200, 400, 600, 800, 1000];

export function defaultValues(roundIndex: number, rows: number): number[] {
  const multiplier = roundIndex + 1;
  return Array.from({ length: rows }, (_, r) =>
    (BASE_VALUES[r] ?? BASE_VALUES[BASE_VALUES.length - 1]! + 200 * (r - 4)) * multiplier,
  );
}

/** Validates input data and throws a descriptive GameError if anything is wrong. */
export function validateGameData(data: GameData): void {
  if (!data || !Array.isArray(data.rounds) || data.rounds.length === 0) {
    throw new GameError("INVALID_BOARD", "Game data must contain at least one round.");
  }
  data.rounds.forEach((round, ri) => {
    if (!round.categories?.length) {
      throw new GameError("INVALID_BOARD", `Round ${ri + 1} has no categories.`);
    }
    const rows = round.categories[0]!.clues.length;
    if (rows === 0) throw new GameError("INVALID_BOARD", `Round ${ri + 1} has empty categories.`);
    round.categories.forEach((cat, ci) => {
      if (!cat.title?.trim()) {
        throw new GameError("INVALID_BOARD", `Round ${ri + 1}, category ${ci + 1} has no title.`);
      }
      if (cat.clues.length !== rows) {
        throw new GameError(
          "INVALID_BOARD",
          `Round ${ri + 1}: category "${cat.title}" has ${cat.clues.length} clues, expected ${rows}.`,
        );
      }
      cat.clues.forEach((c, r) => {
        if (!c.clue?.trim() || !c.response?.trim()) {
          throw new GameError(
            "INVALID_BOARD",
            `Round ${ri + 1}, "${cat.title}" row ${r + 1} needs both clue and response text.`,
          );
        }
      });
    });
    if (round.values && round.values.length !== rows) {
      throw new GameError("INVALID_BOARD", `Round ${ri + 1}: values length must equal ${rows}.`);
    }
    const total = rows * round.categories.length;
    const dd = round.dailyDoubles ?? (ri === 0 ? 1 : 2);
    if (dd < 0 || dd > total) {
      throw new GameError("INVALID_BOARD", `Round ${ri + 1}: invalid dailyDoubles count ${dd}.`);
    }
  });
  if (data.final) {
    const f = data.final;
    if (!f.category?.trim() || !f.clue?.trim() || !f.response?.trim()) {
      throw new GameError("INVALID_BOARD", "Final Jeopardy needs category, clue and response.");
    }
  }
}

function buildRound(input: RoundInput, roundIndex: number, rng: () => number): Round {
  const rows = input.categories[0]!.clues.length;
  const values = input.values ?? defaultValues(roundIndex, rows);
  const manualDD = input.categories.some((c) => c.clues.some((cl) => cl.dailyDouble));

  const categories = input.categories.map((cat, ci) => ({
    title: cat.title,
    clues: cat.clues.map<Clue>((c, ri) => ({
      id: `r${roundIndex}c${ci}q${ri}`,
      roundIndex,
      categoryIndex: ci,
      rowIndex: ri,
      value: c.value ?? values[ri]!,
      clue: c.clue,
      response: c.response,
      alternates: c.alternates ?? [],
      dailyDouble: !!c.dailyDouble,
      ...(c.media !== undefined ? { media: c.media } : {}),
      used: false,
    })),
  }));

  if (!manualDD) {
    placeDailyDoubles(categories, input.dailyDoubles ?? (roundIndex === 0 ? 1 : 2), rng);
  }

  const maxValue = Math.max(...categories.flatMap((c) => c.clues.map((cl) => cl.value)));
  return { name: input.name ?? defaultRoundName(roundIndex), categories, maxValue };
}

/**
 * Places Daily Doubles like the show does: never in the top row (when possible),
 * weighted toward lower rows, and at most one per category (when possible).
 */
function placeDailyDoubles(categories: { clues: Clue[] }[], count: number, rng: () => number) {
  const all = categories.flatMap((c) => c.clues);
  const preferred = all.filter((c) => c.rowIndex > 0);
  const usedCategories = new Set<number>();

  for (let n = 0; n < count; n++) {
    let pool = (preferred.length >= count ? preferred : all).filter(
      (c) => !c.dailyDouble && !usedCategories.has(c.categoryIndex),
    );
    if (pool.length === 0) pool = all.filter((c) => !c.dailyDouble);
    // Weight by row (deeper rows are more likely).
    const weights = pool.map((c) => c.rowIndex + 1);
    const total = weights.reduce((a, b) => a + b, 0);
    let pick = rng() * total;
    let chosen = pool[pool.length - 1]!;
    for (let i = 0; i < pool.length; i++) {
      pick -= weights[i]!;
      if (pick < 0) {
        chosen = pool[i]!;
        break;
      }
    }
    chosen.dailyDouble = true;
    usedCategories.add(chosen.categoryIndex);
  }
}

function defaultRoundName(i: number): string {
  if (i === 0) return "Jeopardy!";
  if (i === 1) return "Double Jeopardy!";
  return `Round ${i + 1}`;
}

export function buildBoard(data: GameData, rng: () => number): { rounds: Round[]; final: FinalClue | null } {
  validateGameData(data);
  const rounds = data.rounds.map((r, i) => buildRound(r, i, rng));
  const final = data.final
    ? {
        category: data.final.category,
        clue: data.final.clue,
        response: data.final.response,
        alternates: data.final.alternates ?? [],
        ...(data.final.media !== undefined ? { media: data.final.media } : {}),
      }
    : null;
  return { rounds, final };
}
