const DEFAULT_BASE_URL = "http://localhost:1234";

const DEFAULT_MODEL = "clef-flash-pollard";

export type StateInput = string | Record<string, unknown>;

export interface SystemOneRequest<TItems extends unknown[] = unknown[]> {
  readonly model?: string;

  readonly questions: Record<number, unknown>;

  readonly state: StateInput;

  readonly __types?: TItems;
}

export interface TypeSafeClient {
  systemOne<TItems extends unknown[]>(
    payload: SystemOneRequest<TItems>,
  ): Promise<TItems>;
}

export function makeTypeSafeClient(
  baseUrl = DEFAULT_BASE_URL,
  defaultModel = DEFAULT_MODEL,
): TypeSafeClient {
  return {
    async systemOne<TItems extends unknown[]>(
      payload: SystemOneRequest<TItems>,
    ) {
      const { model = defaultModel, state, questions } = payload;

      const response = await fetch(`${baseUrl}/v1/systemone`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model, state, questions }),
      });

      if (!response.ok) {
        throw new Error(
          `bad dispatch to 'TypeSafeClient.systemOne' (received status '${response.status}')\n ${response.statusText}`,
        );
      }

      const { answers } = await response.json();

      return Object.keys(questions).map((key) => answers[key]) as TItems;
    },
  };
}
