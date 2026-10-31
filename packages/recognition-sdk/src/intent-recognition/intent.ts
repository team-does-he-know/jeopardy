import type { QuestionDefinition } from "./question";
import type { StateInput, SystemOneRequest } from "./type-safe-client";

type InferAnswers<TDefinitions> = {
  [TKey in keyof TDefinitions]: TDefinitions[TKey] extends QuestionDefinition<
    infer TAnswer
  >
    ? TAnswer
    : never;
};

export type IntentQuery<TItems extends unknown[] = unknown[]> = (
  state: StateInput,
  model?: string,
) => SystemOneRequest<TItems>;

export function makeIntentQuery<T extends QuestionDefinition<any>[]>(
  ...definitions: T
): IntentQuery<InferAnswers<T>> {
  const questions = { ...definitions };

  return (state, model) => ({ model, state, questions });
}
