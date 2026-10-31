import type { QuestionDefinition } from "./question";

export type ChoiceDefinition<TChoice extends string> = QuestionDefinition<
  ChoiceAnswer<TChoice>
>;

export interface ChoiceAnswer<TKey extends string = string> {
  readonly choice: TKey;

  readonly confidence: number;

  readonly probabilities: Record<TKey, number>;

  readonly type: "choice";
}

export function choice<TChoice extends string>(
  instructions: string,
  criteria: Record<TChoice, string>,
): ChoiceDefinition<TChoice> {
  return {
    criteria,
    instructions,
    type: "choice",
  };
}
