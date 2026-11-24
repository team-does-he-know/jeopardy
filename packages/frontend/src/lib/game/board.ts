import type {
  CategoryInput,
  ClueInput,
  GameData,
} from "@jeopardy/game-engine";

import boards from "#lib/game/boards.json";
import { shuffleElements } from "#lib/util/random.ts";

export interface Factoid {
  readonly answer: string;

  readonly question: string;

  readonly source?: string;
}

export interface FactoidCategory {
  readonly factoids: readonly Factoid[];

  readonly title: string;
}

export const BOARD_COLUMNS = 6;

export const BOARD_ROWS = 5;

export const ROW_VALUES = [200, 400, 600, 800, 1000] as const;

function toClueInput(factoid: Factoid): ClueInput {
  const clue: ClueInput = {
    clue: factoid.answer,
    response: factoid.question,
  };

  if (factoid.source !== undefined) {
    clue.media = factoid.source;
  }

  return clue;
}

function toCategoryInput(category: FactoidCategory): CategoryInput {
  const factoids = shuffleElements([...category.factoids]).slice(0, BOARD_ROWS);

  return {
    clues: factoids.map(toClueInput),
    title: category.title,
  };
}

export function pickRandomBoard(
  categories: readonly FactoidCategory[] = boards.categories,
): GameData {
  const eligibleCategories = categories.filter(
    (category) =>
      category.title.trim().length > 0 &&
      category.factoids.length >= BOARD_ROWS,
  );

  if (eligibleCategories.length < BOARD_COLUMNS) {
    throw new Error(
      `bad argument #0 to 'pickRandomBoard' (expected at least ${BOARD_COLUMNS} categories with ${BOARD_ROWS}+ factoids, got ${eligibleCategories.length})`,
    );
  }

  const selectedCategories = shuffleElements(eligibleCategories).slice(
    0,
    BOARD_COLUMNS,
  );

  return {
    rounds: [
      {
        categories: selectedCategories.map(toCategoryInput),
        dailyDoubles: 0,
        name: "Jeopardy!",
        values: [...ROW_VALUES],
      },
    ],
  };
}
