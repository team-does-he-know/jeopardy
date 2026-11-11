import type { TranscriptLine } from "@moonshine-ai/moonshine-wasm";
import {
  MicTranscriber,
  ModelArch,
  Transcriber,
} from "@moonshine-ai/moonshine-wasm";

import type { Event, EventCallback } from "../util/event";
import { makeEvent } from "../util/event";

const DEFAULT_MOONSHINE_MODEL_BASE_URL =
  "/models/medium-streaming-en/quantized_26_07_30";

const MOONSHINE_STREAMING_FILES = [
  "adapter.ort",
  "cross_kv.ort",
  "decoder_kv.ort",
  "encoder.ort",
  "frontend.ort",
  "streaming_config.json",
  "tokenizer.bin",
] as const;

function buildMoonshineStreamingURLs(baseURL: string): Record<string, string> {
  const normalizedBaseURL = baseURL.replace(/\/+$/, "");

  return Object.fromEntries(
    MOONSHINE_STREAMING_FILES.map((name) => [
      name,
      `${normalizedBaseURL}/${name}`,
    ]),
  );
}

export type UtteranceCallback = EventCallback<UtteranceEvent>;

export interface UtteranceEvent {
  readonly latencyMilliseconds: number;

  readonly text: string;
}

export interface VoiceTrackerOptions {
  readonly moonshineArch?: ModelArch;

  readonly moonshineModelBaseURL?: string;
}

export interface VoiceTracker {
  readonly EVENT_UTTERANCE: Event<UtteranceEvent>;

  [Symbol.asyncDispose](): Promise<void>;

  start(options?: VoiceTrackerOptions): Promise<void>;

  stop(): Promise<void>;
}

export function makeVoiceTracker(): VoiceTracker {
  const EVENT_UTTERANCE = makeEvent<UtteranceEvent>();

  let isRunning = false;
  let transcriber: MicTranscriber | null = null;

  function handleCompletedLine(line: TranscriptLine): void {
    if (!isRunning) {
      return;
    }

    const text = line.text.trim();

    if (!text) {
      return;
    }

    EVENT_UTTERANCE.dispatch({
      latencyMilliseconds: line.lastTranscriptionLatencyMs,
      text,
    });
  }

  async function ensureModelsLoaded(
    moonshineModelBaseURL: string,
    moonshineArch: ModelArch,
  ): Promise<void> {
    if (transcriber) {
      return;
    }

    const nextTranscriber = new MicTranscriber()
      .modelArch(moonshineArch)
      .onLine(handleCompletedLine);

    const loadedTranscriber = await Transcriber.loadFromUrls(
      buildMoonshineStreamingURLs(moonshineModelBaseURL),
      { modelArch: moonshineArch },
    );

    nextTranscriber.useTranscriber(loadedTranscriber);
    transcriber = nextTranscriber;
  }

  async function stop(): Promise<void> {
    if (!isRunning) {
      return;
    }

    isRunning = false;

    await transcriber?.stop?.();
  }

  return {
    EVENT_UTTERANCE,
    stop,

    async [Symbol.asyncDispose]() {
      await stop();
      transcriber = null;
    },

    async start(options: VoiceTrackerOptions = {}): Promise<void> {
      if (isRunning) {
        return;
      }

      const {
        moonshineArch = ModelArch.MediumStreaming,
        moonshineModelBaseURL = DEFAULT_MOONSHINE_MODEL_BASE_URL,
      } = options;

      await ensureModelsLoaded(moonshineModelBaseURL, moonshineArch);

      await transcriber?.start();
      isRunning = true;
    },
  };
}
