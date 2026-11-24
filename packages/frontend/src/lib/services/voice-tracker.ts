import type { VoiceTrackerOptions } from "@jeopardy/recognition-sdk";
import { makeVoiceTracker, ModelArch } from "@jeopardy/recognition-sdk";

import { resourceLoader } from "#lib/services/resources.ts";
import { voicePrintRegistry } from "#lib/services/voice-print-registry.ts";

const MOONSHINE_RESOURCE_PREFIX = "medium-streaming-en/quantized_26_07_30";

const SHERPA_MODEL_RESOURCE =
  "3dspeaker_speech_campplus_sv_zh_en_16k-common_advanced.onnx";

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
  minimumSpeakerDurationMilliseconds: 1000,
  moonshineArch: ModelArch.MediumStreaming,
  moonshineResourcePrefix: MOONSHINE_RESOURCE_PREFIX,
  resourceLoader,
  sherpaModelResource: SHERPA_MODEL_RESOURCE,
  speakerMatchThreshold: 0.55,
  voicePrintRegistry,
} as const satisfies VoiceTrackerOptions;

export const voiceTracker = makeVoiceTracker(voiceTrackerOptions);
