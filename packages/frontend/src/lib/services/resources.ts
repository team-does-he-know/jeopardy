import { makeResourceLoader } from "@jeopardy/recognition-sdk";

import { MODELS_BASE_URL } from "#lib/config.ts";

export async function preloadResources(
  resources: readonly string[],
): Promise<void> {
  await Promise.all(
    resources.map((resource) => resourceLoader.preload(resource)),
  );
}

export const resourceLoader = makeResourceLoader({
  baseURL: MODELS_BASE_URL,
});
