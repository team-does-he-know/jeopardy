export { ModelArch } from "@moonshine-ai/moonshine-wasm";
export type { SpeakerIdentificationModule } from "@sherpaw/speaker-identification";

export type {
  EnrollmentPassageGenerator,
  EnrollmentProgressCallback,
  EnrollmentProgressEvent,
  EnrollmentReadingResetCallback,
  EnrollmentSeedGenerator,
  VoiceEnrollmentSession,
} from "./voice-enrollment-session";

export type {
  SerializedVoicePrint,
  SerializedVoicePrintRegistry,
  VoicePrintClearCallback,
  VoicePrintDeserializeCallback,
  VoicePrintEnrollCallback,
  VoicePrintIdentifier,
  VoicePrintRegistry,
  InitializeVoicePrintRegistryOptions,
  VoicePrintRemoveCallback,
} from "./voice-print-registry";
export { makeVoicePrintRegistry } from "./voice-print-registry";

export type {
  SpeechEndCallback,
  SpeechStartCallback,
  UtteranceCallback,
  UtteranceEvent,
  VoiceEnrollmentOptions,
  VoiceTracker,
  VoiceTrackerOptions,
} from "./voice-tracker";
export { MOONSHINE_STREAMING_FILES, makeVoiceTracker } from "./voice-tracker";
