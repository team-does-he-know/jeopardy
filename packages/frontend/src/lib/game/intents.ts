import type { ChoiceAnswer, NoulAnswer } from "@jeopardy/recognition-sdk";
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

type IntentHandler<TIntent> = (intent: TIntent) => void | Promise<void>;

interface VoiceIntentBase<TType extends string> {
  readonly text: string;

  readonly type: TType;

  readonly voicePrintIdentifier: string;
}

export type TitleScreenIntent =
  | (VoiceIntentBase<"wantsToJoin"> & {
      readonly name: string;
    })
  | VoiceIntentBase<"wantsToLeave">
  | VoiceIntentBase<"wantsToStart">;

const titleScreenIntentQuery = makeIntentQuery(
  noul(
    "Is the speaker commanding to start or begin the game (ex. 'Let's play Jeopardy!', 'start the game') without introducing themselves?",
  ),
  choice(
    "What is the speaker expressing about participating? Ignore STT typos, capitalization, or stray articles.",
    {
      wantsToJoin:
        "Introduces themselves by name AND explicitly asks to join/play (ex. 'I'm in', 'count me in'). Both are required.",
      wantsToLeave:
        "Explicitly asks to leave, sit out, or be removed (ex. 'I'm out', 'count me out').",
    },
  ),
  noul(
    "Is this unrelated chatter, a third-person remark, or an incomplete request missing either a name or a clear desire to join or leave?",
  ),
);

function pickConfidentChoice<TKey extends string>(
  choiceAnswer: ChoiceAnswer<TKey>,
): TKey | null {
  if (choiceAnswer.confidence < INTENT_ACCEPTANCE_THRESHOLD) {
    return null;
  }

  return choiceAnswer.choice;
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
          type: "wantsToStart",
          voicePrintIdentifier,
        });
      }

      const pickedChoice = pickConfidentChoice(participationChoice, neither);

      switch (pickedChoice) {
        case "wantsToJoin": {
          const name = extractEntityName(text);

          if (!name) {
            return;
          }

          return onIntent({
            name,
            text,
            type: "wantsToJoin",
            voicePrintIdentifier,
          });
        }

        case "wantsToLeave":
          return onIntent({
            text,
            type: "wantsToLeave",
            voicePrintIdentifier,
          });
      }
    },
  );
}
