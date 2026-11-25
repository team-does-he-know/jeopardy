import { onMount } from "svelte";

import type {
  StateInput,
  SystemOneRequest,
  UtteranceEvent,
} from "@jeopardy/recognition-sdk";

import { typeSafeClient } from "#lib/services/type-safe-client.ts";
import { voiceTracker } from "#lib/services/voice-tracker.ts";

export interface IdentifiedUtteranceEvent extends UtteranceEvent {
  readonly voicePrintIdentifier: NonNullable<
    UtteranceEvent["voicePrintIdentifier"]
  >;
}

export type VoiceIntentCallback<TItems extends unknown[]> = (
  answers: TItems,
  utterance: IdentifiedUtteranceEvent,
) => void | Promise<void>;

export type VoiceIntentQuery<TItems extends unknown[]> = (
  state: StateInput,
  model?: string,
) => SystemOneRequest<TItems> | null;

export function onVoiceIntent<TItems extends unknown[]>(
  query: VoiceIntentQuery<TItems>,
  onVoiceIntent: VoiceIntentCallback<TItems>,
): void {
  onMount(() => {
    let isDisposed = false;

    async function handleUtterance(utterance: UtteranceEvent): Promise<void> {
      const { text, voicePrintIdentifier } = utterance;

      if (!voicePrintIdentifier || !text.trim()) {
        return;
      }

      const request = query(text);

      if (!request) {
        return;
      }

      try {
        const answers = await typeSafeClient.systemOne(request);

        if (isDisposed) {
          return;
        }

        await onVoiceIntent(answers, { ...utterance, voicePrintIdentifier });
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
