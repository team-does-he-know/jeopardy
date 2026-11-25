import type { Round } from "@jeopardy/game-engine";
import type { ChoiceAnswer } from "@jeopardy/recognition-sdk";
import {
  choice,
  extractEntityName,
  makeIntentQuery,
  noul,
} from "@jeopardy/recognition-sdk";

import {
  INTENT_ACCEPTANCE_THRESHOLD,
  INTENT_REJECTION_THRESHOLD,
} from "#lib/config.ts";

import { onVoiceIntent } from "#lib/hooks/voice-intent.ts";

import type { DeepReadonly } from "#lib/util/types.ts";

type IntentHandler<TIntent> = (intent: TIntent) => void | Promise<void>;

interface VoiceIntentBase<TType extends string> {
  readonly text: string;

  readonly type: TType;

  readonly voicePrintIdentifier: string;
}

export type BoardScreenIntent = VoiceIntentBase<"selectClue"> & {
  readonly categoryIndex: number;

  readonly rowIndex: number;

  readonly value: number;
};

export type TitleScreenIntent =
  | (VoiceIntentBase<"wantsToJoin"> & {
      readonly name: string;
    })
  | VoiceIntentBase<"wantsToLeave">
  | VoiceIntentBase<"wantsToStart">;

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
