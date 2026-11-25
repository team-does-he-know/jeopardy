import { resolve } from "$app/paths";

function formatClueParams(
  categoryIndex: number,
  rowIndex: number,
): {
  readonly category: string;
  readonly factoid: string;
} {
  return {
    category: String(categoryIndex),
    factoid: String(rowIndex),
  };
}

export const paths = {
  answer: (categoryIndex: number, rowIndex: number) =>
    resolve(
      "/(app)/(game)/answer/[category]/[factoid]",
      formatClueParams(categoryIndex, rowIndex),
    ),
  board: () => resolve("/(app)/(game)/board"),
  gameOver: () => resolve("/(app)/(game)/game-over"),
  prize: (categoryIndex: number, rowIndex: number) =>
    resolve(
      "/(app)/(game)/prize/[category]/[factoid]",
      formatClueParams(categoryIndex, rowIndex),
    ),
  question: (categoryIndex: number, rowIndex: number) =>
    resolve(
      "/(app)/(game)/question/[category]/[factoid]",
      formatClueParams(categoryIndex, rowIndex),
    ),
  start: () => resolve("/(app)"),
} as const;
