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
      "/answer/[category]/[factoid]",
      formatClueParams(categoryIndex, rowIndex),
    ),
  board: () => resolve("/board"),
  prize: (categoryIndex: number, rowIndex: number) =>
    resolve(
      "/prize/[category]/[factoid]",
      formatClueParams(categoryIndex, rowIndex),
    ),
  question: (categoryIndex: number, rowIndex: number) =>
    resolve(
      "/question/[category]/[factoid]",
      formatClueParams(categoryIndex, rowIndex),
    ),
  start: () => resolve("/"),
} as const;
