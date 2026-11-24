/**
 * Factoid JSON format and random board selection.
 *
 * The JSON (static/data/factoids.json) can take any of these shapes:
 *
 *   1. A pool of categories — a random board is assembled from it:
 *        { "categories": [ { "title": "...", "factoids": [ ... ] }, ... ] }
 *   2. Ready-made board configs — one is picked at random:
 *        { "boards": [ { "categories": [ ... ] }, ... ] }
 *   3. A bare array of categories (same as 1).
 *
 * A factoid uses Jeopardy! wording: `answer` is the clue shown on the Answer
 * Display Screen, `question` is the pre-formatted response shown on the
 * Question Display Screen ("Who is Gunpei Yokoi?").
 */
import type { GameData } from '@jeopardy/game-engine';

export interface Factoid {
  answer: string;
  question: string;
  id?: string;
  /** e.g. the Wikipedia article it came from */
  source?: string;
  /** Optional fixed prize value; otherwise the row value is used. */
  value?: number;
}

export interface FactoidCategory {
  title: string;
  factoids: Factoid[];
}

export interface BoardConfig {
  categories: FactoidCategory[];
}

export type FactoidFile =
  | { categories?: FactoidCategory[]; boards?: BoardConfig[] }
  | FactoidCategory[];

export const BOARD_COLUMNS = 6;
export const BOARD_ROWS = 5;
export const ROW_VALUES = [200, 400, 600, 800, 1000];

function isValidFactoid(f: Factoid | null | undefined): f is Factoid {
  return !!f && typeof f.answer === 'string' && !!f.answer.trim() &&
    typeof f.question === 'string' && !!f.question.trim();
}

function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/** Picks a random board from the JSON and converts it to engine GameData. */
export function pickRandomBoard(file: FactoidFile, rng: () => number = Math.random): GameData {
  const boards = Array.isArray(file) ? undefined : file.boards;
  const pool = Array.isArray(file) ? file : (file.categories ?? []);

  let categories: FactoidCategory[];
  if (boards && boards.length > 0) {
    categories = boards[Math.floor(rng() * boards.length)]!.categories;
  } else {
    const eligible = pool.filter(
      (c) => c?.title?.trim() && (c.factoids ?? []).filter(isValidFactoid).length >= BOARD_ROWS,
    );
    if (eligible.length < BOARD_COLUMNS) {
      throw new Error(
        `Need at least ${BOARD_COLUMNS} categories with ${BOARD_ROWS}+ factoids each; found ${eligible.length}.`,
      );
    }
    categories = shuffle(eligible, rng)
      .slice(0, BOARD_COLUMNS)
      .map((c) => ({
        title: c.title,
        factoids: shuffle(c.factoids.filter(isValidFactoid), rng).slice(0, BOARD_ROWS),
      }));
  }
  return toGameData(categories);
}

export function toGameData(categories: FactoidCategory[]): GameData {
  const rows = categories[0]?.factoids.length ?? 0;
  return {
    rounds: [
      {
        name: 'Jeopardy!',
        ...(rows === ROW_VALUES.length ? { values: ROW_VALUES } : {}),
        dailyDoubles: 0,
        categories: categories.map((c) => ({
          title: c.title,
          clues: c.factoids.map((f) => ({
            clue: f.answer,
            response: f.question,
            ...(f.value !== undefined ? { value: f.value } : {}),
            ...(f.source !== undefined ? { media: f.source } : {}),
          })),
        })),
      },
    ],
  };
}
