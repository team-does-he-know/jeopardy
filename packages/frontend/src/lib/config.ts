import { ModelArch, MOONSHINE_STREAMING_FILES } from "@jeopardy/recognition-sdk";

/** How long the player who buzzed has to type their response (ms). */
export const ANSWER_TIME_MS = 15000;

/** How long players have to buzz in once the clue is shown (ms). */
export const BUZZ_WINDOW_MS = 10000;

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
