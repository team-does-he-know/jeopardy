import {
  ModelArch,
  MOONSHINE_STREAMING_FILES,
} from "@jeopardy/recognition-sdk";

/** How long the player who buzzed has to type their response. */
export const ANSWER_TIME_MILLISECONDS = 10000;

/** Master volume multiplier applied while voice input is active. */
export const AUDIO_DUCK_VOLUME = 0.5;

/** Default master output volume for the audio player. */
export const AUDIO_MASTER_VOLUME = 1.0;

/** Static audio resource paths used by the audio player service. */
export const AUDIO_RESOURCES = {
  answerCorrect: "audio/answer-correct.mp3",

  answerIncorrect: "audio/answer-incorrect.mp3",

  boardFill: "audio/board-fill.mp3",

  commercialSting: "audio/commercial-sting.mp3",

  dailyDouble: "audio/daily-double.mp3",

  playerJoin: "audio/player-join.mp3",

  playerLeave: "audio/player-leave.mp3",

  theme: "audio/theme.mp3",

  thinking: "audio/thinking.mp3",

  thinkingFinalJeopardy: "audio/thinking-final-jeopardy.mp3",

  timesUp: "audio/times-up.mp3",

  welcomeDimitri: "audio/welcome-dimitri.mp3",

  welcomeHunter: "audio/welcome-hunter.mp3",

  welcomeOz: "audio/welcome-oz.mp3",
} as const;

/** Minimum confidence required to act on a voice intent classification. */
export const INTENT_ACCEPTANCE_THRESHOLD = 0.8;

/** Minimum confidence required to reject an utterance as non-actionable. */
export const INTENT_REJECTION_THRESHOLD = 0.55;

/** Moonshine streaming model architecture used by the voice tracker. */
export const MOONSHINE_ARCH = ModelArch.MediumStreaming;

/** Static resource path prefix containing Moonshine model weights. */
export const MOONSHINE_RESOURCE_PREFIX =
  "models/medium-streaming-en/quantized_26_07_30";

/** Static resource path for the ONNX speaker-embedding model. */
export const SHERPA_MODEL_RESOURCE =
  "models/3dspeaker_speech_campplus_sv_zh_en_16k-common_advanced.onnx";

/** Static resource paths preloaded on startup. */
export const PRELOAD_RESOURCES: readonly string[] = [
  SHERPA_MODEL_RESOURCE,
  ...MOONSHINE_STREAMING_FILES.map(
    (name) => `${MOONSHINE_RESOURCE_PREFIX}/${name}`,
  ),
  ...Object.values(AUDIO_RESOURCES),
];

/** Base URL of the local LM Studio inference server. */
export const TYPE_SAFE_CLIENT_BASE_URL = "http://localhost:1234";

/** Model identifier passed to LM Studio for SystemOne intent queries. */
export const TYPE_SAFE_CLIENT_MODEL = "clef-flash-pollard";

/** Embedding vector dimension expected by the speaker voiceprint registry. */
export const VOICE_PRINT_REGISTRY_DIMENSION = 192;

/** `localStorage` key used to persist enrolled voiceprints across reloads. */
export const VOICE_PRINT_REGISTRY_STORAGE_KEY = "jeopardy:voice-print-registry";

/** Minimum speech duration required before extracting a speaker embedding (ms). */
export const VOICE_TRACKER_MINIMUM_SPEAKER_DURATION_MS = 1000;

/** Cosine similarity threshold required to match a speaker to a voiceprint. */
export const VOICE_TRACKER_SPEAKER_MATCH_THRESHOLD = 0.55;
