import { ModelArch } from "@jeopardy/recognition-sdk";

/** How long the player who buzzed has to type their response (ms). */
export const ANSWER_TIME_MS = 15000;

/** Buzzer keys for player 1 and player 2 (case-insensitive). */
export const BUZZ_KEYS = ["a", "l"] as const;

/** How long players have to buzz in once the clue is shown (ms). */
export const BUZZ_WINDOW_MS = 10000;

/** Minimum confidence required to act on a voice intent classification. */
export const INTENT_ACCEPTANCE_THRESHOLD = 0.8;

/** Minimum confidence required to reject an utterance as non-actionable. */
export const INTENT_REJECTION_THRESHOLD = 0.55;

/** Base URL where speech and speaker ONNX model assets are served. */
export const MODELS_BASE_URL = "/models";

/** Moonshine streaming model architecture used by the voice tracker. */
export const MOONSHINE_ARCH = ModelArch.MediumStreaming;

/** Subdirectory under `MODELS_BASE_URL` containing Moonshine model weights. */
export const MOONSHINE_RESOURCE_PREFIX =
  "medium-streaming-en/quantized_26_07_30";

/** How long the Prize Interlude Screen shows before the clue appears (ms). */
export const PRIZE_INTERLUDE_MS = 2000;

/** How long the Question Display Screen shows before returning to the board (ms). */
export const QUESTION_DISPLAY_MS = 5000;

/** ONNX speaker-embedding model filename under `MODELS_BASE_URL`. */
export const SHERPA_MODEL_RESOURCE =
  "3dspeaker_speech_campplus_sv_zh_en_16k-common_advanced.onnx";

/** Base URL of the local LM Studio inference server. */
export const TYPE_SAFE_CLIENT_BASE_URL = "http://localhost:1234";

/** Model identifier passed to LM Studio for SystemOne intent queries. */
export const TYPE_SAFE_CLIENT_MODEL = "clef-flash-pollard";

/** Ask the model judge in LM Studio when the quick local answer check says no. */
export const USE_MODEL_JUDGE = true;

/** Embedding vector dimension expected by the speaker voiceprint registry. */
export const VOICE_PRINT_REGISTRY_DIMENSION = 192;

/** `localStorage` key used to persist enrolled voiceprints across reloads. */
export const VOICE_PRINT_REGISTRY_STORAGE_KEY = "jeopardy:voice-print-registry";

/** Minimum speech duration required before extracting a speaker embedding (ms). */
export const VOICE_TRACKER_MINIMUM_SPEAKER_DURATION_MS = 1000;

/** Cosine similarity threshold required to match a speaker to a voiceprint. */
export const VOICE_TRACKER_SPEAKER_MATCH_THRESHOLD = 0.55;
