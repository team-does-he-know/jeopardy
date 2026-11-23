import type { TranscriptLine } from "@moonshine-ai/moonshine-wasm";
import {
  MicTranscriber,
  ModelArch,
  Transcriber,
} from "@moonshine-ai/moonshine-wasm";

import type { Event, EventCallback } from "../util/event";
import { makeEvent } from "../util/event";
import type { ResourceLoader } from "../util/resource-loader";

const MOONSHINE_STREAMING_FILES = [
  "adapter.ort",
  "cross_kv.ort",
  "decoder_kv.ort",
  "encoder.ort",
  "frontend.ort",
  "streaming_config.json",
  "tokenizer.bin",
] as const;

async function loadMoonshineStreamingFiles(
  resourceLoader: ResourceLoader,
): Promise<Record<string, Uint8Array>> {
  const entries = await Promise.all(
    MOONSHINE_STREAMING_FILES.map(
      async (name) => [name, await resourceLoader.load(name)] as const,
    ),
  );

  return Object.fromEntries(entries);
}

export type UtteranceCallback = EventCallback<UtteranceEvent>;

export interface UtteranceEvent {
  readonly latencyMilliseconds: number;

  readonly text: string;
}

export interface VoiceTrackerOptions {
  readonly moonshineArch?: ModelArch;

  readonly resourceLoader: ResourceLoader;
}

export interface VoiceTracker {
  readonly EVENT_UTTERANCE: Event<UtteranceEvent>;

  [Symbol.asyncDispose](): Promise<void>;

  start(options: VoiceTrackerOptions): Promise<void>;
}

export function makeVoiceTracker(): VoiceTracker {
  const EVENT_UTTERANCE = makeEvent<UtteranceEvent>();

  let transcriber: MicTranscriber | null = null;

  function handleCompletedLine(line: TranscriptLine): void {
    const text = line.text.trim();

    if (!text) {
      return;
    }

    EVENT_UTTERANCE.dispatch({
      latencyMilliseconds: line.lastTranscriptionLatencyMs,
      text,
    });
  }

  return {
    EVENT_UTTERANCE,

    async [Symbol.asyncDispose]() {
      const _transcriber = transcriber;
      transcriber = null;

      await _transcriber?.stop?.();
    },

    async start(options) {
      if (transcriber) {
        throw new Error(
          "bad dispatch to 'VoiceTracker.start' (tracker is already started)",
        );
      }

      const { moonshineArch = ModelArch.MediumStreaming, resourceLoader } =
        options;

      const nextTranscriber = new MicTranscriber()
        .modelArch(moonshineArch)
        .onLine(handleCompletedLine);

      const files = await loadMoonshineStreamingFiles(resourceLoader);
      const loadedTranscriber = await Transcriber.load({
        files,
        modelArch: moonshineArch,
      });

      nextTranscriber.useTranscriber(loadedTranscriber);
      await nextTranscriber.start();

      transcriber = nextTranscriber;
    },
  };
}
