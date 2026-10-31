export interface QuestionDefinition<TAnswer = unknown> {
  readonly criteria?: Record<string, string>;

  readonly instructions: string;

  readonly type: "noul" | "choice";

  readonly __answer?: TAnswer;
}
