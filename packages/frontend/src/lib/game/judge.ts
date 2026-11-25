import { isCorrectResponse } from "@jeopardy/game-engine";
import {
  choice,
  makeIntentQuery,
  type ChoiceAnswer,
} from "@jeopardy/recognition-sdk";

import { USE_MODEL_JUDGE } from "#lib/config.ts";

import { typeSafeClient } from "#lib/services/type-safe-client.ts";

export interface Judgment {
  readonly correct: boolean;

  readonly notAQuestion?: boolean;
}

const MODEL_TIMEOUT_MS = 6000;

const QUESTION_FORM =
  /^\s*(who|what|where|when|which|why|how)\s*('s|\s+(is|are|was|were|am|be|'s)\b)/i;

export function isQuestionForm(response: string): boolean {
  return QUESTION_FORM.test(response);
}

export function judgeLocally(
  response: string,
  correctResponse: string,
  alternates: readonly string[] = [],
): Judgment {
  if (!isQuestionForm(response)) {
    return {
      correct: false,
      notAQuestion: true,
    };
  }

  return {
    correct: isCorrectResponse(response, correctResponse, alternates),
  };
}

function answerQuery(correctResponse: string) {
  return makeIntentQuery(
    choice(
      `Does the input ask "${correctResponse}" with a matching question word (who/what/where)? Ignore capitalization, punctuation.`,
      {
        correct: `Asks "${correctResponse}" or an equivalent question with any verb tense or connectives (is/was/are/were, a/the)`,
        incorrect:
          "Wrong entity, not a question, or wrong question word (like 'what' for a person)",
      },
    ),
  );
}

function withTimeout<T>(
  promise: Promise<T>,
  timeoutMilliseconds: number,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error("Model judge timed out")),
      timeoutMilliseconds,
    );

    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

export async function judgeResponse(
  response: string,
  correctResponse: string,
  alternates: readonly string[] = [],
): Promise<Judgment> {
  const local = judgeLocally(response, correctResponse, alternates);

  if (local.correct || !USE_MODEL_JUDGE || !response.trim()) {
    return local;
  }

  try {
    const [answer] = await withTimeout(
      typeSafeClient.systemOne(answerQuery(correctResponse)(response)),
      MODEL_TIMEOUT_MS,
    );

    const choiceAnswer = answer as
      | ChoiceAnswer<"correct" | "incorrect">
      | undefined;

    if (
      choiceAnswer?.choice === "correct" ||
      choiceAnswer?.choice === "incorrect"
    ) {
      return {
        correct: choiceAnswer.choice === "correct",
      };
    }
  } catch {
    // LM Studio unavailable or timed out: keep the local judgment.
  }

  return local;
}
