import { onMount } from "svelte";

import type { IntentQuery, UtteranceEvent } from "@jeopardy/recognition-sdk";

import { typeSafeClient } from "#lib/services/type-safe-client.ts";
import { voiceTracker } from "#lib/services/voice-tracker.ts";

export interface IdentifiedUtteranceEvent extends UtteranceEvent {
  readonly voicePrintIdentifier: NonNullable<
    UtteranceEvent["voicePrintIdentifier"]
  >;
}

export type VoiceIntentHandler<TItems extends unknown[]> = (
  answers: TItems,
  utterance: IdentifiedUtteranceEvent,
) => void | Promise<void>;

export function onVoiceIntent<TItems extends unknown[]>(
  query: IntentQuery<TItems>,
  onMatch: VoiceIntentHandler<TItems>,
): void {
  onMount(() => {
    let isDisposed = false;

    async function handleUtterance(utterance: UtteranceEvent): Promise<void> {
      const { text, voicePrintIdentifier } = utterance;

      if (!voicePrintIdentifier || !text.trim()) {
        return;
      }

      try {
        const answers = await typeSafeClient.systemOne(query(text));

        if (isDisposed) {
          return;
        }

        await onMatch(answers, { ...utterance, voicePrintIdentifier });
      } catch (caughtError) {
        if (!isDisposed) {
          console.error(
            "bad dispatch to 'onVoiceIntent' (failed to classify voice intent)",
            caughtError,
          );
        }
      }
    }

    const subscription =
      voiceTracker.EVENT_UTTERANCE.subscribe(handleUtterance);

    return () => {
      isDisposed = true;
      subscription[Symbol.dispose]();
    };
  });
}
