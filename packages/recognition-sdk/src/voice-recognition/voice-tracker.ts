import type {
  Event,
  EventCallback,
  EventSubscription,
  ResourceLoader,
} from "@jeopardy/util";
import { makeEvent } from "@jeopardy/util";
import type { Stream, TranscriptLine } from "@moonshine-ai/moonshine-wasm";
import { ModelArch, Transcriber } from "@moonshine-ai/moonshine-wasm";
import { loadVirtualData } from "@sherpaw/preloader";
import type {
  Extractor,
  SpeakerIdentificationModule,
} from "@sherpaw/speaker-identification";
import {
  createExtractor,
  initSpeakerIdentificationModule,
} from "@sherpaw/speaker-identification";

import type { AudioRingBuffer } from "../util/audio-ring-buffer";
import { makeAudioRingBuffer } from "../util/audio-ring-buffer";
import type { MicrophoneAudioCapture } from "../util/microphone-audio-capture";
import { makeMicrophoneAudioCapture } from "../util/microphone-audio-capture";

import type {
  VoiceEnrollmentSession,
  VoiceEnrollmentSessionController,
  VoiceEnrollmentSessionOptions,
} from "./voice-enrollment-session";
import { makeVoiceEnrollmentSession } from "./voice-enrollment-session";
import type {
  VoicePrintIdentifier,
  VoicePrintRegistry,
} from "./voice-print-registry";

const DEFAULT_MINIMUM_SPEAKER_DURATION_MILLISECONDS = 1000;

const DEFAULT_SPEAKER_MATCH_THRESHOLD = 0.55;

const LIVE_BUFFER_RETENTION_SECONDS = 60;

const SAMPLE_RATE = 16000;

const SHERPA_VIRTUAL_MODEL_NAME = "speaker.onnx";

export const MOONSHINE_STREAMING_FILES = [
  "adapter.ort",
  "cross_kv.ort",
  "decoder_kv.ort",
  "encoder.ort",
  "frontend.ort",
  "streaming_config.json",
  "tokenizer.bin",
] as const;

async function loadMoonshineTranscriber(
  resourceLoader: ResourceLoader,
  modelArch: ModelArch,
  resourcePrefix?: string,
): Promise<Transcriber> {
  const entries = await Promise.all(
    MOONSHINE_STREAMING_FILES.map(async (name) => {
      const resource = resourcePrefix ? `${resourcePrefix}/${name}` : name;

      return [name, await resourceLoader.load(resource)];
    }),
  );

  return Transcriber.load({
    files: Object.fromEntries(entries),
    modelArch,
  });
}

async function loadSherpaExtractor(
  resourceLoader: ResourceLoader,
  sherpaModelResource: string,
  minimumDurationSeconds: number,
): Promise<{
  readonly extractor: Extractor;
  readonly module: SpeakerIdentificationModule;
}> {
  const [module, modelBytes] = await Promise.all([
    initSpeakerIdentificationModule(),
    resourceLoader.load(sherpaModelResource),
  ]);

  loadVirtualData({
    module,
    virtualData: { [SHERPA_VIRTUAL_MODEL_NAME]: modelBytes },
  });

  const extractor = createExtractor(module, {
    model: SHERPA_VIRTUAL_MODEL_NAME,
    minDurationSeconds: minimumDurationSeconds,
  });

  return { extractor, module };
}

export type SpeechEndCallback = EventCallback<void>;

export type SpeechStartCallback = EventCallback<void>;

export type UtteranceCallback = EventCallback<UtteranceEvent>;

export interface UtteranceEvent {
  readonly latencyMilliseconds: number;

  readonly text: string;

  readonly voicePrintIdentifier: VoicePrintIdentifier | null;
}

export type VoiceEnrollmentOptions = Pick<
  VoiceEnrollmentSessionOptions,
  "generatePassage" | "generateSeed" | "totalSteps"
>;

export interface VoiceTrackerOptions {
  readonly minimumSpeakerDurationMilliseconds?: number;

  readonly moonshineArch?: ModelArch;

  readonly moonshineResourcePrefix?: string;

  readonly resourceLoader: ResourceLoader;

  readonly sherpaModelResource?: string;

  readonly speakerMatchThreshold?: number;

  readonly voicePrintRegistry?: VoicePrintRegistry;
}

export interface VoiceTracker {
  readonly EVENT_SPEECH_END: Event<void>;

  readonly EVENT_SPEECH_START: Event<void>;

  readonly EVENT_UTTERANCE: Event<UtteranceEvent>;

  [Symbol.asyncDispose](): Promise<void>;

  initialize(): Promise<void>;

  startEnrollment(options: VoiceEnrollmentOptions): VoiceEnrollmentSession;
}

export function makeVoiceTracker(options: VoiceTrackerOptions): VoiceTracker {
  const {
    minimumSpeakerDurationMilliseconds = DEFAULT_MINIMUM_SPEAKER_DURATION_MILLISECONDS,
    moonshineArch = ModelArch.MediumStreaming,
    moonshineResourcePrefix,
    resourceLoader,
    sherpaModelResource,
    speakerMatchThreshold = DEFAULT_SPEAKER_MATCH_THRESHOLD,
    voicePrintRegistry,
  } = options;

  const EVENT_SPEECH_END = makeEvent<void>();
  const EVENT_SPEECH_START = makeEvent<void>();
  const EVENT_UTTERANCE = makeEvent<UtteranceEvent>();

  const activeLineIdentifiers = new Set<string>();
  const minimumSpeakerDurationSeconds =
    minimumSpeakerDurationMilliseconds / 1000;
  const minimumSpeakerSamples = minimumSpeakerDurationSeconds * SAMPLE_RATE;

  const audioBuffer: AudioRingBuffer | null = voicePrintRegistry
    ? makeAudioRingBuffer({
        retentionSeconds: LIVE_BUFFER_RETENTION_SECONDS,
        sampleRate: SAMPLE_RATE,
      })
    : null;

  let activeEnrollment: VoiceEnrollmentSessionController | null = null;
  let chunkSubscription: EventSubscription<Float32Array> | null = null;
  let enrollmentResetSubscription: EventSubscription<void> | null = null;
  let extractor: Extractor | null = null;
  let isResettingStream = false;
  let microphoneAudioCapture: MicrophoneAudioCapture | null = null;
  let stream: Stream | null = null;
  let transcriber: Transcriber | null = null;

  function endActiveSpeech(lineId?: string): void {
    if (activeLineIdentifiers.size === 0) {
      return;
    }

    if (lineId === undefined) {
      activeLineIdentifiers.clear();
    } else if (!activeLineIdentifiers.delete(lineId)) {
      return;
    }

    if (activeLineIdentifiers.size === 0) {
      EVENT_SPEECH_END.dispatch();
    }
  }

  function resetStream(): void {
    if (!stream) {
      return;
    }

    isResettingStream = true;

    try {
      stream.stop();
    } finally {
      isResettingStream = false;

      endActiveSpeech();
    }

    stream.start();
    audioBuffer?.clear();
  }

  function identifySpeaker(line: TranscriptLine): VoicePrintIdentifier | null {
    if (!audioBuffer || !extractor || !voicePrintRegistry) {
      return null;
    }

    const speech = audioBuffer.slice(line.startTime, line.duration);

    if (!speech || speech.length < minimumSpeakerSamples) {
      return null;
    }

    try {
      const embedding = extractor.extract(speech, SAMPLE_RATE);

      return voicePrintRegistry.identify(embedding, speakerMatchThreshold);
    } catch {
      return null;
    }
  }

  function handleLineCompleted({
    line,
  }: {
    readonly line: TranscriptLine;
  }): void {
    if (isResettingStream) {
      return;
    }

    if (activeEnrollment) {
      const speech = audioBuffer?.slice(line.startTime, line.duration) ?? null;

      activeEnrollment.handleLineCompleted(line.text, speech);
      return;
    }

    const text = line.text.trim();

    try {
      if (text) {
        EVENT_UTTERANCE.dispatch({
          text,
          latencyMilliseconds: line.lastTranscriptionLatencyMs,
          voicePrintIdentifier: identifySpeaker(line),
        });
      }
    } finally {
      endActiveSpeech(line.id);
    }
  }

  function handleLineStarted({
    line,
  }: {
    readonly line: TranscriptLine;
  }): void {
    if (isResettingStream || activeEnrollment) {
      return;
    }

    const wasIdle = activeLineIdentifiers.size === 0;

    activeLineIdentifiers.add(line.id);

    if (wasIdle) {
      EVENT_SPEECH_START.dispatch();
    }
  }

  function handleLineTextChanged({
    line,
  }: {
    readonly line: TranscriptLine;
  }): void {
    if (isResettingStream) {
      return;
    }

    activeEnrollment?.handleLineTextChanged(line.text);
  }

  return {
    EVENT_SPEECH_END,
    EVENT_SPEECH_START,
    EVENT_UTTERANCE,

    async [Symbol.asyncDispose]() {
      const _activeEnrollment = activeEnrollment;
      const _chunkSubscription = chunkSubscription;
      const _enrollmentResetSubscription = enrollmentResetSubscription;
      const _extractor = extractor;
      const _microphoneAudioCapture = microphoneAudioCapture;
      const _stream = stream;
      const _transcriber = transcriber;

      activeEnrollment = null;
      chunkSubscription = null;
      enrollmentResetSubscription = null;
      extractor = null;
      microphoneAudioCapture = null;
      stream = null;
      transcriber = null;

      _enrollmentResetSubscription?.[Symbol.dispose]();
      await _activeEnrollment?.session[Symbol.asyncDispose]();

      _chunkSubscription?.[Symbol.dispose]();
      await _microphoneAudioCapture?.[Symbol.asyncDispose]();

      _stream?.close();
      _transcriber?.close();
      _extractor?.dispose();
      audioBuffer?.clear();

      endActiveSpeech();
    },

    async initialize() {
      if (transcriber) {
        throw new Error(
          "bad dispatch to 'VoiceTracker.initialize' (tracker is already initialized)",
        );
      }

      if (voicePrintRegistry && !sherpaModelResource) {
        throw new Error(
          "bad dispatch to 'VoiceTracker.initialize' (sherpaModelResource is required when voicePrintRegistry is provided)",
        );
      }

      try {
        transcriber = await loadMoonshineTranscriber(
          resourceLoader,
          moonshineArch,
          moonshineResourcePrefix,
        );

        if (voicePrintRegistry && sherpaModelResource) {
          const sherpaExtractor = await loadSherpaExtractor(
            resourceLoader,
            sherpaModelResource,
            minimumSpeakerDurationSeconds,
          );

          extractor = sherpaExtractor.extractor;

          if (!voicePrintRegistry.isInitialized) {
            await voicePrintRegistry.initialize({
              dimension: extractor.dimension,
              module: sherpaExtractor.module,
            });
          }
        }

        stream = transcriber.createStream();

        stream.addListener({
          onLineCompleted: handleLineCompleted,
          onLineStarted: handleLineStarted,
          onLineTextChanged: handleLineTextChanged,
        });

        stream.start();

        microphoneAudioCapture = makeMicrophoneAudioCapture({
          sampleRate: SAMPLE_RATE,
        });

        chunkSubscription = microphoneAudioCapture.EVENT_CHUNK.subscribe(
          (chunk) => {
            audioBuffer?.push(chunk);
            stream?.addAudio(chunk, SAMPLE_RATE);
            stream?.transcribe();
          },
        );

        await microphoneAudioCapture.initialize();
      } catch (error) {
        await this[Symbol.asyncDispose]();

        throw error;
      }
    },

    startEnrollment(enrollmentOptions) {
      if (!transcriber || !stream) {
        throw new Error(
          "bad dispatch to 'VoiceTracker.startEnrollment' (tracker is not initialized)",
        );
      }

      if (!audioBuffer || !extractor || !voicePrintRegistry) {
        throw new Error(
          "bad dispatch to 'VoiceTracker.startEnrollment' (speaker identification is not enabled)",
        );
      }

      if (activeEnrollment) {
        throw new Error(
          "bad dispatch to 'VoiceTracker.startEnrollment' (an enrollment session is already active)",
        );
      }

      const controller = makeVoiceEnrollmentSession({
        ...enrollmentOptions,
        extractor,
        minimumSpeakerSamples,
        sampleRate: SAMPLE_RATE,
        voicePrintRegistry,

        onFinish() {
          if (activeEnrollment !== controller) {
            return;
          }

          enrollmentResetSubscription?.[Symbol.dispose]();
          enrollmentResetSubscription = null;
          activeEnrollment = null;
          resetStream();
        },
      });

      resetStream();

      activeEnrollment = controller;
      enrollmentResetSubscription =
        controller.session.EVENT_READING_RESET.subscribe(resetStream);

      return controller.session;
    },
  };
}
