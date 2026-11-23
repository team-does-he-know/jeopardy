import { makeResourceLoader } from "@jeopardy/recognition-sdk";

const MODELS_BASE_URL = "/models";

export const MOONSHINE_RESOURCE_PREFIX =
  "medium-streaming-en/quantized_26_07_30";

export const SHERPA_MODEL_RESOURCE =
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

const PRELOAD_RESOURCES = [
  SHERPA_MODEL_RESOURCE,
  ...MOONSHINE_STREAMING_FILES.map(
    (name) => `${MOONSHINE_RESOURCE_PREFIX}/${name}`,
  ),
] as const;

export async function preloadResources(): Promise<void> {
  await Promise.all(
    PRELOAD_RESOURCES.map((resource) => resourceLoader.preload(resource)),
  );
}

export const resourceLoader = makeResourceLoader({
  baseURL: MODELS_BASE_URL,
});
