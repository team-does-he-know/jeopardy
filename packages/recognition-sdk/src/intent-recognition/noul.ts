import type { QuestionDefinition } from "./question";

export type NoulDefinition = QuestionDefinition<NoulAnswer>;

export interface NoulAnswer {
  readonly noul: number;

  readonly type: "noul";
}

export function noul(instructions: string): NoulDefinition {
  return {
    instructions,
    type: "noul",
  };
}
