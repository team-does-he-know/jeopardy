import type { InitializeVoicePrintRegistryOptions } from "@jeopardy/recognition-sdk";
import { makeVoicePrintRegistry } from "@jeopardy/recognition-sdk";

const STORAGE_KEY = "jeopardy:voice-print-registry";

export function loadVoicePrintRegistry(): void {
  const text = localStorage.getItem(STORAGE_KEY);

  if (!text) {
    return;
  }

  const serialized = JSON.parse(text);

  voicePrintRegistry.deserialize(serialized);
}

export function saveVoicePrintRegistry(): void {
  const serialized = voicePrintRegistry.serialize();

  localStorage.setItem(STORAGE_KEY, JSON.stringify(serialized));
}

export const voicePrintRegistryOptions = {
  dimension: 192,
} as const satisfies InitializeVoicePrintRegistryOptions;

export const voicePrintRegistry = makeVoicePrintRegistry();

voicePrintRegistry.EVENT_CLEAR.subscribe(saveVoicePrintRegistry);
voicePrintRegistry.EVENT_DESERIALIZE.subscribe(saveVoicePrintRegistry);
voicePrintRegistry.EVENT_ENROLL.subscribe(saveVoicePrintRegistry);
voicePrintRegistry.EVENT_REMOVE.subscribe(saveVoicePrintRegistry);
