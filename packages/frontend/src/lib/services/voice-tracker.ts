import type { VoiceTrackerOptions } from "@jeopardy/recognition-sdk";
import { makeVoiceTracker } from "@jeopardy/recognition-sdk";

import {
  MOONSHINE_ARCH,
  MOONSHINE_RESOURCE_PREFIX,
  SHERPA_MODEL_RESOURCE,
  VOICE_TRACKER_MINIMUM_SPEAKER_DURATION_MS,
  VOICE_TRACKER_SPEAKER_MATCH_THRESHOLD,
} from "#lib/config.ts";

import { resourceLoader } from "#lib/services/resources.ts";
import { voicePrintRegistry } from "#lib/services/voice-print-registry.ts";

const MOONSHINE_STREAMING_FILES = [
  "adapter.ort",
  "cross_kv.ort",
  "decoder_kv.ort",
  "encoder.ort",
  "frontend.ort",
  "streaming_config.json",
  "tokenizer.bin",
] as const;

export const VOICE_TRACKER_RESOURCES = [
  SHERPA_MODEL_RESOURCE,
  ...MOONSHINE_STREAMING_FILES.map(
    (name) => `${MOONSHINE_RESOURCE_PREFIX}/${name}`,
  ),
] as const;

const voiceTrackerOptions = {
  minimumSpeakerDurationMilliseconds: VOICE_TRACKER_MINIMUM_SPEAKER_DURATION_MS,
  moonshineArch: MOONSHINE_ARCH,
  moonshineResourcePrefix: MOONSHINE_RESOURCE_PREFIX,
  resourceLoader,
  sherpaModelResource: SHERPA_MODEL_RESOURCE,
  speakerMatchThreshold: VOICE_TRACKER_SPEAKER_MATCH_THRESHOLD,
  voicePrintRegistry,
} as const satisfies VoiceTrackerOptions;

export const voiceTracker = makeVoiceTracker(voiceTrackerOptions);
