import type { Event, EventCallback } from "@jeopardy/util";
import { makeEvent } from "@jeopardy/util";
import type { Extractor } from "@sherpaw/speaker-identification";

import { matchWordCursor } from "../util/word-cursor";

import type {
  VoicePrintIdentifier,
  VoicePrintRegistry,
} from "./voice-print-registry";

function generateDefaultSeed(): number {
  return (Date.now() ^ (Math.random() * 0x100000000)) >>> 0;
}

function concatSamples(chunks: readonly Float32Array[]): Float32Array {
  let totalLength = 0;

  for (const chunk of chunks) {
    totalLength += chunk.length;
  }

  const output = new Float32Array(totalLength);

  let offset = 0;

  for (const chunk of chunks) {
    output.set(chunk, offset);
    offset += chunk.length;
  }

  return output;
}

export type EnrollmentPassageGenerator = (seed: number) => Iterator<string>;

export type EnrollmentProgressCallback = EventCallback<EnrollmentProgressEvent>;

export type EnrollmentReadingResetCallback = EventCallback<void>;

export type EnrollmentSeedGenerator = () => number;

export interface EnrollmentProgressEvent {
  readonly stepIndex: number;

  readonly totalSteps: number;

  readonly wordCursor: number;

  readonly words: readonly string[];
}

export interface VoiceEnrollmentSessionOptions {
  readonly extractor: Extractor;

  readonly generatePassage: EnrollmentPassageGenerator;

  readonly generateSeed?: EnrollmentSeedGenerator;

  readonly minimumSpeakerSamples: number;

  readonly onFinish: () => void;

  readonly sampleRate: number;

  readonly totalSteps: number;

  readonly voicePrintRegistry: VoicePrintRegistry;
}

export interface VoiceEnrollmentSession {
  readonly EVENT_PROGRESS: Event<EnrollmentProgressEvent>;

  readonly EVENT_READING_RESET: Event<void>;

  readonly progress: EnrollmentProgressEvent;

  readonly result: Promise<VoicePrintIdentifier | null>;

  [Symbol.asyncDispose](): Promise<void>;

  skipPassage(): void;
}

export interface VoiceEnrollmentSessionController {
  readonly session: VoiceEnrollmentSession;

  handleLineCompleted(text: string, speech: Float32Array | null): void;

  handleLineTextChanged(text: string): void;
}

export function makeVoiceEnrollmentSession(
  options: VoiceEnrollmentSessionOptions,
): VoiceEnrollmentSessionController {
  const {
    extractor,
    generatePassage,
    generateSeed = generateDefaultSeed,
    minimumSpeakerSamples,
    onFinish,
    sampleRate,
    totalSteps,
    voicePrintRegistry,
  } = options;

  if (!Number.isInteger(totalSteps) || totalSteps < 1) {
    throw new Error(
      "bad dispatch to 'makeVoiceEnrollmentSession' (totalSteps must be a positive integer)",
    );
  }

  const EVENT_PROGRESS = makeEvent<EnrollmentProgressEvent>();
  const EVENT_READING_RESET = makeEvent<void>();

  const seed = generateSeed();
  const stepEmbeddings: Float32Array[] = [];

  const {
    promise: result,
    reject: rejectResult,
    resolve: resolveResult,
  } = Promise.withResolvers<VoicePrintIdentifier | null>();

  let finalizedLines: string[] = [];
  let finished = false;
  let passages = generatePassage(seed);
  let stepAudioChunks: Float32Array[] = [];
  let wordCursor = 0;
  let words: readonly string[];

  function nextPassageWords(): readonly string[] {
    let next = passages.next();

    if (next.done) {
      passages = generatePassage(seed);
      next = passages.next();
    }

    if (next.done) {
      throw new Error(
        "bad dispatch to 'VoiceEnrollmentSession' (passage generator produced no passages)",
      );
    }

    const trimmed = next.value.trim();

    if (!trimmed) {
      throw new Error(
        "bad dispatch to 'VoiceEnrollmentSession' (passage generator produced an empty passage)",
      );
    }

    return trimmed.split(/\s+/);
  }

  words = nextPassageWords();

  function getProgress(): EnrollmentProgressEvent {
    return {
      stepIndex: stepEmbeddings.length,
      totalSteps,
      wordCursor,
      words,
    };
  }

  function resetCurrentReading(): void {
    finalizedLines = [];
    stepAudioChunks = [];
    wordCursor = 0;
  }

  function finish(): void {
    finished = true;
    resetCurrentReading();
    onFinish();
  }

  function restartReading(advancePassage = false): void {
    resetCurrentReading();

    if (advancePassage) {
      words = nextPassageWords();
    }

    EVENT_READING_RESET.dispatch();
    EVENT_PROGRESS.dispatch(getProgress());
  }

  function advanceWordCursor(partialText = ""): void {
    const spoken = [...finalizedLines, partialText].filter(Boolean).join(" ");
    const nextCursor = Math.max(wordCursor, matchWordCursor(words, spoken));

    if (nextCursor !== wordCursor) {
      wordCursor = nextCursor;
      EVENT_PROGRESS.dispatch(getProgress());
    }
  }

  function commitStep(): void {
    const combinedSamples = concatSamples(stepAudioChunks);

    if (combinedSamples.length < minimumSpeakerSamples) {
      restartReading();
      return;
    }

    try {
      stepEmbeddings.push(extractor.extract(combinedSamples, sampleRate));

      if (stepEmbeddings.length >= totalSteps) {
        const identifier = voicePrintRegistry.enroll(stepEmbeddings);

        finish();
        resolveResult(identifier);
        return;
      }

      restartReading(true);
    } catch (error) {
      finish();
      rejectResult(error);
    }
  }

  const session: VoiceEnrollmentSession = {
    EVENT_PROGRESS,
    EVENT_READING_RESET,

    get progress() {
      return getProgress();
    },

    result,

    async [Symbol.asyncDispose]() {
      if (finished) {
        return;
      }

      finish();
      resolveResult(null);
    },

    skipPassage() {
      if (finished) {
        return;
      }

      restartReading(true);
    },
  };

  return {
    session,

    handleLineCompleted(text, speech) {
      if (finished) {
        return;
      }

      const trimmed = text.trim();

      if (trimmed) {
        finalizedLines.push(trimmed);
      }

      if (speech?.length) {
        stepAudioChunks.push(speech);
      }

      advanceWordCursor();

      if (wordCursor >= words.length) {
        commitStep();
      }
    },

    handleLineTextChanged(text) {
      if (finished) {
        return;
      }

      advanceWordCursor(text.trim());
    },
  };
}
