import type { InitializeVoicePrintRegistryOptions } from "@jeopardy/recognition-sdk";
import { makeVoicePrintRegistry } from "@jeopardy/recognition-sdk";

import {
  VOICE_PRINT_REGISTRY_DIMENSION,
  VOICE_PRINT_REGISTRY_STORAGE_KEY,
} from "#lib/config.ts";

export function loadVoicePrintRegistry(): void {
  const text = localStorage.getItem(VOICE_PRINT_REGISTRY_STORAGE_KEY);

  if (!text) {
    return;
  }

  const serialized = JSON.parse(text);

  voicePrintRegistry.deserialize(serialized);
}

export function saveVoicePrintRegistry(): void {
  const serialized = voicePrintRegistry.serialize();

  localStorage.setItem(
    VOICE_PRINT_REGISTRY_STORAGE_KEY,
    JSON.stringify(serialized),
  );
}

export const voicePrintRegistryOptions = {
  dimension: VOICE_PRINT_REGISTRY_DIMENSION,
} as const satisfies InitializeVoicePrintRegistryOptions;

export const voicePrintRegistry = makeVoicePrintRegistry();

voicePrintRegistry.EVENT_CLEAR.subscribe(saveVoicePrintRegistry);
voicePrintRegistry.EVENT_DESERIALIZE.subscribe(saveVoicePrintRegistry);
voicePrintRegistry.EVENT_ENROLL.subscribe(saveVoicePrintRegistry);
voicePrintRegistry.EVENT_REMOVE.subscribe(saveVoicePrintRegistry);
