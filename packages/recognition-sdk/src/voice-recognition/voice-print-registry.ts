import type {
  InMemoryDB,
  SpeakerIdentificationModule,
} from "@sherpaw/speaker-identification";
import {
  createInMemoryDB,
  initSpeakerIdentificationModule,
} from "@sherpaw/speaker-identification";

export type VoicePrintIdentifier = `vp_${string}`;

export interface VoicePrintRegistryOptions {
  readonly dimension: number;

  readonly module?: SpeakerIdentificationModule;
}

export interface VoicePrintRegistry {
  readonly identifiers: readonly VoicePrintIdentifier[];

  readonly isInitialized: boolean;

  [Symbol.dispose](): void;

  clear(): void;

  enroll(embeddings: readonly Float32Array[]): VoicePrintIdentifier;

  has(identifier: VoicePrintIdentifier): boolean;

  identify(
    embedding: Float32Array,
    threshold: number,
  ): VoicePrintIdentifier | null;

  initialize(options: VoicePrintRegistryOptions): Promise<void>;

  remove(identifier: VoicePrintIdentifier): boolean;
}

export function makeVoicePrintRegistry(): VoicePrintRegistry {
  let database: InMemoryDB | null = null;

  return {
    get identifiers() {
      return database ? (database.speakers as VoicePrintIdentifier[]) : [];
    },

    get isInitialized() {
      return database !== null;
    },

    [Symbol.dispose]() {
      database?.dispose();
      database = null;
    },

    clear() {
      if (!database) {
        throw new Error(
          "bad dispatch to 'VoicePrintRegistry.clear' (registry is not initialized)",
        );
      }

      for (const speaker of database.speakers) {
        database.remove(speaker);
      }
    },

    enroll(embeddings) {
      if (!database) {
        throw new Error(
          "bad dispatch to 'VoicePrintRegistry.enroll' (registry is not initialized)",
        );
      }

      const identifier: VoicePrintIdentifier = `vp_${crypto.randomUUID()}`;

      if (!database.enroll(identifier, embeddings)) {
        throw new Error(
          "bad dispatch to 'VoicePrintRegistry.enroll' (failed to enroll voiceprint)",
        );
      }

      return identifier;
    },

    has(identifier) {
      if (!database) {
        throw new Error(
          "bad dispatch to 'VoicePrintRegistry.has' (registry is not initialized)",
        );
      }

      return database.contains(identifier);
    },

    identify(embedding, threshold) {
      if (!database) {
        throw new Error(
          "bad dispatch to 'VoicePrintRegistry.identify' (registry is not initialized)",
        );
      }

      const match = database.identify(embedding, threshold);

      return match ? (match.name as VoicePrintIdentifier) : null;
    },

    async initialize(options) {
      if (database) {
        throw new Error(
          "bad dispatch to 'VoicePrintRegistry.initialize' (registry is already initialized)",
        );
      }

      const { dimension, module } = options;
      const sherpaModule = module ?? (await initSpeakerIdentificationModule());

      database = createInMemoryDB(sherpaModule, { dimension });
    },

    remove(identifier) {
      if (!database) {
        throw new Error(
          "bad dispatch to 'VoicePrintRegistry.remove' (registry is not initialized)",
        );
      }

      return database.remove(identifier);
    },
  };
}
