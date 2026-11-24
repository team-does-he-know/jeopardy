import type { CategoryInput, ClueInput, GameData } from "@jeopardy/game-engine";

import boardData from "#lib/assets/boards.json";

import { pickElement } from "#lib/util/random.ts";

const ROW_VALUES = [200, 400, 600, 800, 1000] as const;

export interface Board {
  readonly categories: readonly FactoidCategory[];
}

export interface Factoid {
  readonly answer: string;

  readonly question: string;
}

export interface FactoidCategory {
  readonly factoids: readonly Factoid[];

  readonly title: string;
}

function toCategoryInput(category: FactoidCategory): CategoryInput {
  return {
    clues: category.factoids.map(toClueInput),
    title: category.title,
  };
}

function toClueInput(factoid: Factoid): ClueInput {
  return {
    clue: factoid.answer,
    response: factoid.question,
  };
}

export function pickRandomBoard(
  boards: readonly Board[] = boardData.boards,
): GameData {
  if (boards.length === 0) {
    throw new Error(
      "bad argument #0 to 'pickRandomBoard' (expected at least 1 board)",
    );
  }

  const board = pickElement(boards);

  return {
    rounds: [
      {
        categories: board.categories.map(toCategoryInput),
        dailyDoubles: 0,
        name: "Jeopardy!",
        values: [...ROW_VALUES],
      },
    ],
  };
}
