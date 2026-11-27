import type { Clue, Round } from "@jeopardy/game-engine";
import type { ChoiceAnswer, IntentQuery } from "@jeopardy/recognition-sdk";
import {
  choice,
  extractEntityName,
  makeIntentQuery,
  noul,
} from "@jeopardy/recognition-sdk";
import type { DeepReadonly } from "@jeopardy/util";

import {
  INTENT_ACCEPTANCE_THRESHOLD,
  INTENT_REJECTION_THRESHOLD,
} from "#lib/config.ts";

import type { IdentifiedUtteranceEvent } from "#lib/hooks/voice-intent.ts";
import { onVoiceIntent } from "#lib/hooks/voice-intent.ts";

type IntentHandler<TIntent> = (intent: TIntent) => void | Promise<void>;

interface VoiceIntentBase<TType extends string> {
  readonly text: string;

  readonly type: TType;

  readonly voicePrintIdentifier: string;
}

export interface AnswerScreenState {
  readonly clue: DeepReadonly<Clue>;

  readonly phase: "answering" | "buzzing";
}

export type AnswerScreenIntent =
  | VoiceIntentBase<"correctAnswer">
  | VoiceIntentBase<"incorrectAnswer">
  | VoiceIntentBase<"wantsToBuzz">
  | VoiceIntentBase<"wantsToPass">;

export type BoardScreenIntent = VoiceIntentBase<"selectClue"> & {
  readonly categoryIndex: number;

  readonly rowIndex: number;

  readonly value: number;
};

export type GameOverScreenIntent = VoiceIntentBase<"wantsToPlayAgain">;

export type PresentationScreenIntent =
  | VoiceIntentBase<"didDimitriIntroduceHimself">
  | VoiceIntentBase<"wasJeopardyCalledOut">;

export type TitleScreenIntent =
  | (VoiceIntentBase<"wantsToJoin"> & {
      readonly name: string;
    })
  | VoiceIntentBase<"wantsToLeave">
  | VoiceIntentBase<"wantsToStart">;

const buzzIntentQuery = makeIntentQuery(
  choice(
    "Is the speaker commanding to buzz in or give up on the clue? Ignore typos, capitalization, punctuation, and filler words.",
    {
      wantsToBuzz:
        "Explicitly claims the buzzer to answer (ex. 'buzz', 'buzz in', 'me', 'I know it', 'I'd like to answer').",
      wantsToPass:
        "Explicitly gives up or asks to skip the clue (ex. 'pass', 'I pass', 'skip', 'I don't know', 'no idea').",
    },
  ),
  noul(
    "Is the speaker making casual commentary about difficulty, thinking aloud, or saying a trivia answer instead of explicitly buzzing in or passing? Ignore capitalization and punctuation.",
  ),
);

const gameOverScreenIntentQuery = makeIntentQuery(
  noul(
    "Is the speaker explicitly asking to play again or start a new game (ex. 'Let's play again!', 'start a new game', 'another round', 'one more game', 'run it back', 'we're ready for another game')? Ignore typos, capitalization, and punctuation.",
  ),
  noul(
    "Is the speaker making casual chatter, celebrating, or declining instead of asking to play again or start another round? Ignore capitalization and punctuation.",
  ),
);

const presentationScreenIntentQuery = makeIntentQuery(
  noul(
    "Is the speaker introducing themselves as Dimitri, including alternate spellings or phonetic speech-to-text transcriptions of the name (ex. 'Hi, I'm Dimitri', 'My name is Dmitri', 'I'm Dmitry', 'Hello, I'm Demetri', 'I'm Demitri', 'I'm Dimitry', 'I'm Dimetri')? Ignore typos, capitalization, and punctuation.",
  ),
  noul(
    "Is the speaker announcing or introducing the show Jeopardy (ex. 'This is Jeopardy!', 'And this is Jeopardy.', 'And now, this is Jeopardy!', 'Welcome to Jeopardy!', 'It's time for Jeopardy!', 'Ladies and gentlemen, this is Jeopardy!')? Ignore typos, capitalization, and punctuation.",
  ),
  noul(
    "Is the speaker giving general presentation remarks, making casual chatter, talking in third person, or mentioning Jeopardy in passing instead of introducing themselves as Dimitri or saying 'This is Jeopardy!'? Ignore capitalization and punctuation.",
  ),
);

const titleScreenIntentQuery = makeIntentQuery(
  noul(
    "Is the speaker commanding to start or begin the game without introducing themselves (ex. 'Let's play Jeopardy!', 'start the game')? Ignore typos, capitalization, and punctuation.",
  ),
  choice(
    "What is the speaker expressing about participating? Ignore typos, capitalization, punctuation, and stray articles.",
    {
      wantsToJoin:
        "Introduces themselves by name and explicitly asks to join or play (ex. 'I'm in', 'count me in'). Both are required.",
      wantsToLeave:
        "Explicitly asks to leave, sit out, or be removed (ex. 'I'm out', 'count me out').",
    },
  ),
  noul(
    "Is the speaker chatting, making a third-person remark, or missing a name instead of joining with a name, leaving, or starting the game? Ignore capitalization and punctuation.",
  ),
);

function makeAnswerIntentQuery(clue: DeepReadonly<Clue>) {
  const acceptedResponses = [clue.response, ...clue.alternates]
    .map((entry) => `"${entry}"`)
    .join(" or ");

  return makeIntentQuery(
    noul(
      "Is the speaker asking to pass, skip, or saying they don't know (ex. 'pass', 'I pass', 'skip', 'I don't know', 'no idea')? Ignore typos, capitalization, and punctuation.",
    ),
    choice(
      `Is the speaker's trivia guess ${acceptedResponses} with a matching question word (who/what/where)? Ignore spelling, verb tense, capitalization, and punctuation.`,
      {
        correctAnswer: `Correctly asks ${acceptedResponses} or a spoken homophone or alternate spelling with any verb tense or connectives (is/was/are/were, a/the).`,
        incorrectAnswer:
          "Wrong answer, different entity, incomplete name (missing part of the name), missing question word, or wrong question word (like 'what' for a person).",
      },
    ),
    noul(
      "Is the speaker making casual chatter or thinking aloud instead of giving a trivia guess or passing (ex. 'hold on', 'let me think', 'I know this', 'I forgot', 'what was the clue')? Ignore capitalization and punctuation.",
    ),
  );
}

function makeBoardScreenIntentQuery(round: DeepReadonly<Round> | null) {
  if (!round) {
    return null;
  }

  const categoryCriteria: Record<string, string> = {};
  const prizeCriteria: Record<string, string> = {};

  for (const category of round.categories) {
    for (const clue of category.clues) {
      if (clue.used) {
        continue;
      }

      categoryCriteria[category.title] ??= category.title;
      prizeCriteria[clue.value] ??= `${clue.value} dollars`;
    }
  }

  if (Object.keys(categoryCriteria).length === 0) {
    return null;
  }

  return makeIntentQuery(
    choice(
      "Which category is the speaker mentioning? Ignore capitalization, punctuation, filler words, and dollar amounts, and match multi-word titles directly.",
      categoryCriteria,
    ),
    choice(
      "Which clue dollar amount is the speaker requesting? Ignore capitalization, punctuation, and currency words.",
      prizeCriteria,
    ),
    noul(
      "Is the speaker chatting or asking a question instead of picking a category and dollar amount? Ignore capitalization and punctuation.",
    ),
  );
}

function pickConfidentChoice<TKey extends string>(
  choiceAnswer: ChoiceAnswer<TKey>,
): TKey | null {
  if (choiceAnswer.confidence < INTENT_ACCEPTANCE_THRESHOLD) {
    return null;
  }

  return choiceAnswer.choice;
}

function onCluePhaseIntent<TItems extends unknown[]>(
  getState: () => AnswerScreenState | null,
  phase: AnswerScreenState["phase"],
  getQuery: (clue: DeepReadonly<Clue>) => IntentQuery<TItems>,
  onAnswers: (
    answers: TItems,
    utterance: IdentifiedUtteranceEvent,
  ) => void | Promise<void>,
): void {
  onVoiceIntent(
    (inputState, model) => {
      const state = getState();

      return state?.phase === phase
        ? getQuery(state.clue)(inputState, model)
        : null;
    },
    (answers, utterance) => {
      if (getState()?.phase === phase) {
        return onAnswers(answers, utterance);
      }
    },
  );
}

export function onAnswerScreenIntents(
  getState: () => AnswerScreenState | null,
  onIntent: IntentHandler<AnswerScreenIntent>,
): void {
  onCluePhaseIntent(
    getState,
    "buzzing",
    () => buzzIntentQuery,
    ([turnChoice, neither], { text, voicePrintIdentifier }) => {
      if (neither.noul >= INTENT_REJECTION_THRESHOLD) {
        return;
      }

      const pickedTurnChoice = pickConfidentChoice(turnChoice);

      if (pickedTurnChoice) {
        return onIntent({
          text,
          type: pickedTurnChoice,
          voicePrintIdentifier,
        });
      }
    },
  );

  onCluePhaseIntent(
    getState,
    "answering",
    makeAnswerIntentQuery,
    (
      [passCommand, answerChoice, neither],
      { text, voicePrintIdentifier },
    ) => {
      if (neither.noul >= INTENT_REJECTION_THRESHOLD) {
        return;
      }

      if (passCommand.noul >= INTENT_ACCEPTANCE_THRESHOLD) {
        return onIntent({
          text,
          type: "wantsToPass",
          voicePrintIdentifier,
        });
      }

      const requiredProbability =
        answerChoice.choice === "correctAnswer"
          ? INTENT_ACCEPTANCE_THRESHOLD
          : INTENT_REJECTION_THRESHOLD;

      if (
        answerChoice.probabilities[answerChoice.choice] >= requiredProbability
      ) {
        return onIntent({
          text,
          type: answerChoice.choice,
          voicePrintIdentifier,
        });
      }
    },
  );
}

export function onBoardScreenIntents(
  getRound: () => DeepReadonly<Round> | null,
  onIntent: IntentHandler<BoardScreenIntent>,
): void {
  onVoiceIntent(
    (state, model) =>
      makeBoardScreenIntentQuery(getRound())?.(state, model) ?? null,
    (
      [categoryChoice, prizeChoice, neither],
      { text, voicePrintIdentifier },
    ) => {
      const round = getRound();

      if (!round || neither.noul >= INTENT_REJECTION_THRESHOLD) {
        return;
      }

      const pickedCategory = pickConfidentChoice(categoryChoice);
      const pickedPrize = pickConfidentChoice(prizeChoice);

      if (!pickedCategory || !pickedPrize) {
        return;
      }

      const value = Number(pickedPrize);
      const clue = round.categories
        .find((category) => category.title === pickedCategory)
        ?.clues.find((entry) => !entry.used && entry.value === value);

      if (!clue) {
        return;
      }

      return onIntent({
        text,
        voicePrintIdentifier,
        categoryIndex: clue.categoryIndex,
        rowIndex: clue.rowIndex,
        type: "selectClue",
        value: clue.value,
      });
    },
  );
}

export function onGameOverScreenIntents(
  onIntent: IntentHandler<GameOverScreenIntent>,
): void {
  onVoiceIntent(
    gameOverScreenIntentQuery,
    ([playAgainCommand, neither], { text, voicePrintIdentifier }) => {
      if (neither.noul >= INTENT_REJECTION_THRESHOLD) {
        return;
      }

      if (playAgainCommand.noul >= INTENT_ACCEPTANCE_THRESHOLD) {
        return onIntent({
          text,
          voicePrintIdentifier,
          type: "wantsToPlayAgain",
        });
      }
    },
  );
}

export function onPresentationScreenIntents(
  onIntent: IntentHandler<PresentationScreenIntent>,
): void {
  onVoiceIntent(
    presentationScreenIntentQuery,
    (
      [dimitriIntroduction, jeopardyCallout, neither],
      { text, voicePrintIdentifier },
    ) => {
      if (neither.noul >= INTENT_REJECTION_THRESHOLD) {
        return;
      }

      if (
        dimitriIntroduction.noul >= INTENT_ACCEPTANCE_THRESHOLD &&
        dimitriIntroduction.noul >= jeopardyCallout.noul
      ) {
        return onIntent({
          text,
          type: "didDimitriIntroduceHimself",
          voicePrintIdentifier,
        });
      }

      if (jeopardyCallout.noul >= INTENT_ACCEPTANCE_THRESHOLD) {
        return onIntent({
          text,
          type: "wasJeopardyCalledOut",
          voicePrintIdentifier,
        });
      }
    },
  );
}

export function onTitleScreenIntents(
  onIntent: IntentHandler<TitleScreenIntent>,
): void {
  onVoiceIntent(
    titleScreenIntentQuery,
    (
      [startCommand, participationChoice, neither],
      { text, voicePrintIdentifier },
    ) => {
      if (neither.noul >= INTENT_REJECTION_THRESHOLD) {
        return;
      }

      if (startCommand.noul >= INTENT_ACCEPTANCE_THRESHOLD) {
        return onIntent({
          text,
          voicePrintIdentifier,
          type: "wantsToStart",
        });
      }

      const pickedChoice = pickConfidentChoice(participationChoice);

      switch (pickedChoice) {
        case "wantsToJoin": {
          const name = extractEntityName(text);

          if (!name) {
            return;
          }

          return onIntent({
            name,
            text,
            voicePrintIdentifier,
            type: "wantsToJoin",
          });
        }

        case "wantsToLeave":
          return onIntent({
            text,
            voicePrintIdentifier,
            type: "wantsToLeave",
          });
      }
    },
  );
}
