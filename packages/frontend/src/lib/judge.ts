/**
 * Judges a typed response like "What is Paris?".
 *
 * 1. Quick local check: the response must be phrased as a question
 *    (who/what/where/when… is/are/was/were…) and match the correct response,
 *    allowing small typos (the engine's matcher).
 * 2. If that doesn't accept it, ask the Clef Flash Pollard model in LM Studio
 *    (through @jeopardy/recognition-sdk), which also accepts equivalent
 *    phrasings like "Who was …" or a different but correct wording.
 * 3. If LM Studio isn't running or takes too long, the local result stands.
 */
import { isCorrectResponse } from '@jeopardy/game-engine';
import {
  choice,
  makeIntentQuery,
  makeTypeSafeClient,
  type ChoiceAnswer,
  type TypeSafeClient,
} from '@jeopardy/recognition-sdk';

export interface Judgment {
  correct: boolean;
  /** Who decided: the local matcher or the model. */
  by: 'local' | 'model';
  /** Set when the response wasn't phrased as a question. */
  notAQuestion?: boolean;
}

export interface JudgeOptions {
  /** Ask the model when the local check rejects. Default true. */
  useModel?: boolean;
  client?: TypeSafeClient;
  /** Give up on the model after this long (ms). Default 6000. */
  timeoutMs?: number;
}

const QUESTION_FORM =
  /^\s*(who|what|where|when|which|why|how)\s*('s|\s+(is|are|was|were|am|be|'s)\b)/i;

/** True if the response starts like a Jeopardy! question ("What is", "Who's", …). */
export function isQuestionForm(response: string): boolean {
  return QUESTION_FORM.test(response);
}

export function judgeLocally(response: string, correctResponse: string, alternates: readonly string[] = []): Judgment {
  if (!isQuestionForm(response)) return { correct: false, by: 'local', notAQuestion: true };
  return { correct: isCorrectResponse(response, correctResponse, alternates), by: 'local' };
}

/** Same check as the team's recognition test page (makeAnswerQuery). */
function answerQuery(correctResponse: string) {
  return makeIntentQuery(
    choice(
      `Does the input ask "${correctResponse}" with a matching question word (who/what/where)? Ignore capitalization, punctuation.`,
      {
        correct: `Asks "${correctResponse}" or an equivalent question with any verb tense or connectives (is/was/are/were, a/the)`,
        incorrect: "Wrong entity, not a question, or wrong question word (like 'what' for a person)",
      },
    ),
  );
}

let defaultClient: TypeSafeClient | null = null;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Model judge timed out')), ms);
    promise.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      (e) => {
        clearTimeout(timer);
        reject(e);
      },
    );
  });
}

export async function judgeResponse(
  response: string,
  correctResponse: string,
  alternates: readonly string[] = [],
  opts: JudgeOptions = {},
): Promise<Judgment> {
  const local = judgeLocally(response, correctResponse, alternates);
  if (local.correct || !response.trim() || opts.useModel === false) return local;

  const client = opts.client ?? (defaultClient ??= makeTypeSafeClient());
  try {
    const [answer] = await withTimeout(
      client.systemOne(answerQuery(correctResponse)(response)),
      opts.timeoutMs ?? 6000,
    );
    const choiceAnswer = answer as ChoiceAnswer<'correct' | 'incorrect'> | undefined;
    if (choiceAnswer?.choice === 'correct' || choiceAnswer?.choice === 'incorrect') {
      return { correct: choiceAnswer.choice === 'correct', by: 'model' };
    }
  } catch {
    // LM Studio not running, CORS off, or too slow: fall back to the local result.
  }
  return local;
}
