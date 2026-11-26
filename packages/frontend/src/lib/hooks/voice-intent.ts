import { onMount } from "svelte";

import type {
  StateInput,
  SystemOneRequest,
  UtteranceEvent,
} from "@jeopardy/recognition-sdk";
import { makeEvent } from "@jeopardy/util";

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

let hasCompletedIntent = false;

let pendingIntents = 0;

export const EVENT_INTENT_CANCEL = makeEvent<void>();

export const EVENT_INTENT_END = makeEvent<void>();

export const EVENT_INTENT_START = makeEvent<void>();

function endPendingIntents(count: number, completed = false): void {
  if (count <= 0) {
    return;
  }

  if (completed) {
    hasCompletedIntent = true;
  }

  pendingIntents -= count;

  if (pendingIntents === 0) {
    const didComplete = hasCompletedIntent;
    hasCompletedIntent = false;

    (didComplete ? EVENT_INTENT_END : EVENT_INTENT_CANCEL).dispatch();
  }
}

function startPendingIntent(): void {
  pendingIntents += 1;

  if (pendingIntents === 1) {
    EVENT_INTENT_START.dispatch();
  }
}

export function onVoiceIntent<TItems extends unknown[]>(
  query: VoiceIntentQuery<TItems>,
  onVoiceIntent: VoiceIntentCallback<TItems>,
): void {
  onMount(() => {
    let isDisposed = false;
    let pendingLocalIntents = 0;

    async function handleUtterance(utterance: UtteranceEvent): Promise<void> {
      const { text, voicePrintIdentifier } = utterance;

      if (!voicePrintIdentifier || !text.trim()) {
        return;
      }

      const request = query(text);

      if (!request) {
        return;
      }

      let completed = false;

      pendingLocalIntents += 1;
      startPendingIntent();

      try {
        const answers = await typeSafeClient.systemOne(request);

        if (isDisposed) {
          return;
        }

        await onVoiceIntent(answers, { ...utterance, voicePrintIdentifier });
        completed = true;
      } catch (caughtError) {
        if (!isDisposed) {
          console.error(
            "bad dispatch to 'onVoiceIntent' (failed to classify voice intent)",
            caughtError,
          );
        }
      } finally {
        if (!isDisposed) {
          pendingLocalIntents -= 1;
          endPendingIntents(1, completed);
        }
      }
    }

    const subscription =
      voiceTracker.EVENT_UTTERANCE.subscribe(handleUtterance);

    return () => {
      isDisposed = true;
      subscription[Symbol.dispose]();

      const remaining = pendingLocalIntents;

      pendingLocalIntents = 0;
      endPendingIntents(remaining);
    };
  });
}
