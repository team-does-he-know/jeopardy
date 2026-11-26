import type { Event, EventCallback } from "@jeopardy/util";
import { makeEvent } from "@jeopardy/util";
import type {
  InMemoryDB,
  SpeakerIdentificationModule,
} from "@sherpaw/speaker-identification";
import {
  createInMemoryDB,
  initSpeakerIdentificationModule,
} from "@sherpaw/speaker-identification";

export type VoicePrintClearCallback = EventCallback<void>;

export type VoicePrintDeserializeCallback = EventCallback<void>;

export type VoicePrintEnrollCallback = EventCallback<VoicePrintIdentifier>;

export type VoicePrintIdentifier = `vp_${string}`;

export type VoicePrintRemoveCallback = EventCallback<VoicePrintIdentifier>;

export interface SerializedVoicePrint {
  readonly embeddings: readonly (readonly number[])[];

  readonly identifier: VoicePrintIdentifier;
}

export interface SerializedVoicePrintRegistry {
  readonly dimension: number;

  readonly voicePrints: readonly SerializedVoicePrint[];
}

export interface InitializeVoicePrintRegistryOptions {
  readonly dimension: number;

  readonly module?: SpeakerIdentificationModule;
}

export interface VoicePrintRegistry {
  readonly EVENT_CLEAR: Event<void>;

  readonly EVENT_DESERIALIZE: Event<void>;

  readonly EVENT_ENROLL: Event<VoicePrintIdentifier>;

  readonly EVENT_REMOVE: Event<VoicePrintIdentifier>;

  readonly identifiers: readonly VoicePrintIdentifier[];

  readonly isInitialized: boolean;

  [Symbol.dispose](): void;

  clear(): void;

  deserialize(serialized: SerializedVoicePrintRegistry): void;

  enroll(embeddings: readonly Float32Array[]): VoicePrintIdentifier;

  has(identifier: VoicePrintIdentifier): boolean;

  identify(
    embedding: Float32Array,
    threshold: number,
  ): VoicePrintIdentifier | null;

  initialize(options: InitializeVoicePrintRegistryOptions): Promise<void>;

  remove(identifier: VoicePrintIdentifier): boolean;

  serialize(): SerializedVoicePrintRegistry;
}

type VoicePrintMap = Map<VoicePrintIdentifier, readonly Float32Array[]>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isVoicePrintIdentifier(value: unknown): value is VoicePrintIdentifier {
  return (
    typeof value === "string" && value.startsWith("vp_") && value.length > 3
  );
}

function parseSerializedEmbedding(
  embedding: unknown,
  expectedDimension: number,
): Float32Array {
  if (!Array.isArray(embedding) || embedding.length !== expectedDimension) {
    throw new Error(
      `bad argument #0 to 'parseSerializedEmbedding' (expected an array of length ${expectedDimension})`,
    );
  }

  if (
    !embedding.every(
      (value) => typeof value === "number" && Number.isFinite(value),
    )
  ) {
    throw new TypeError(
      "bad argument #0 to 'parseSerializedEmbedding' (expected only finite numbers)",
    );
  }

  return new Float32Array(embedding);
}

function parseSerializedVoicePrint(
  entry: unknown,
  expectedDimension: number,
): readonly [VoicePrintIdentifier, readonly Float32Array[]] {
  if (!isRecord(entry)) {
    throw new TypeError(
      "bad argument #0 to 'parseSerializedVoicePrint' (expected a serialized voiceprint object)",
    );
  }

  const { embeddings, identifier } = entry;

  if (!isVoicePrintIdentifier(identifier)) {
    throw new TypeError(
      "bad argument #0 to 'parseSerializedVoicePrint' (expected 'identifier' to be a valid VoicePrintIdentifier)",
    );
  }

  if (!Array.isArray(embeddings) || embeddings.length === 0) {
    throw new TypeError(
      "bad argument #0 to 'parseSerializedVoicePrint' (expected 'embeddings' to be a non-empty array)",
    );
  }

  const parsedEmbeddings = embeddings.map((embedding) =>
    parseSerializedEmbedding(embedding, expectedDimension),
  );

  return [identifier, parsedEmbeddings];
}

function parseSerializedVoicePrintRegistry(
  serialized: unknown,
  expectedDimension: number,
): VoicePrintMap {
  if (!isRecord(serialized)) {
    throw new TypeError(
      "bad argument #0 to 'parseSerializedVoicePrintRegistry' (expected a serialized registry object)",
    );
  }

  const { dimension, voicePrints } = serialized;

  if (dimension !== expectedDimension) {
    throw new Error(
      `bad argument #0 to 'parseSerializedVoicePrintRegistry' (expected dimension ${expectedDimension}, received ${String(dimension)})`,
    );
  }

  if (!Array.isArray(voicePrints)) {
    throw new TypeError(
      "bad argument #0 to 'parseSerializedVoicePrintRegistry' (expected 'voicePrints' to be an array)",
    );
  }

  const parsedVoicePrints: VoicePrintMap = new Map();

  for (const entry of voicePrints) {
    const [identifier, embeddings] = parseSerializedVoicePrint(
      entry,
      expectedDimension,
    );

    if (parsedVoicePrints.has(identifier)) {
      throw new Error(
        `bad argument #0 to 'parseSerializedVoicePrintRegistry' (duplicate identifier '${identifier}')`,
      );
    }

    parsedVoicePrints.set(identifier, embeddings);
  }

  return parsedVoicePrints;
}

export function makeVoicePrintRegistry(): VoicePrintRegistry {
  const EVENT_CLEAR = makeEvent<void>();
  const EVENT_DESERIALIZE = makeEvent<void>();
  const EVENT_ENROLL = makeEvent<VoicePrintIdentifier>();
  const EVENT_REMOVE = makeEvent<VoicePrintIdentifier>();

  const voicePrints: VoicePrintMap = new Map();

  let database: InMemoryDB | null = null;

  function clearDatabase(targetDatabase: InMemoryDB): void {
    for (const identifier of voicePrints.keys()) {
      targetDatabase.remove(identifier);
    }

    voicePrints.clear();
  }

  function loadVoicePrints(
    targetDatabase: InMemoryDB,
    entries: VoicePrintMap,
  ): void {
    for (const [identifier, embeddings] of entries) {
      if (!targetDatabase.enroll(identifier, embeddings)) {
        throw new Error(
          `bad dispatch to 'loadVoicePrints' (failed to enroll voiceprint '${identifier}')`,
        );
      }

      voicePrints.set(identifier, embeddings);
    }
  }

  return {
    EVENT_CLEAR,
    EVENT_DESERIALIZE,
    EVENT_ENROLL,
    EVENT_REMOVE,

    get identifiers() {
      return Array.from(voicePrints.keys());
    },

    get isInitialized() {
      return database !== null;
    },

    [Symbol.dispose]() {
      voicePrints.clear();

      database?.dispose();
      database = null;
    },

    clear() {
      if (!database) {
        throw new Error(
          "bad dispatch to 'VoicePrintRegistry.clear' (registry is not initialized)",
        );
      }

      clearDatabase(database);
      EVENT_CLEAR.dispatch();
    },

    deserialize(serialized) {
      if (!database) {
        throw new Error(
          "bad dispatch to 'VoicePrintRegistry.deserialize' (registry is not initialized)",
        );
      }

      const nextVoicePrints = parseSerializedVoicePrintRegistry(
        serialized,
        database.dimension,
      );

      const previousVoicePrints: VoicePrintMap = new Map(voicePrints);

      clearDatabase(database);

      try {
        loadVoicePrints(database, nextVoicePrints);
      } catch (error) {
        clearDatabase(database);
        loadVoicePrints(database, previousVoicePrints);

        throw error;
      }

      EVENT_DESERIALIZE.dispatch();
    },

    enroll(embeddings) {
      if (!database) {
        throw new Error(
          "bad dispatch to 'VoicePrintRegistry.enroll' (registry is not initialized)",
        );
      }

      const identifier: VoicePrintIdentifier = `vp_${crypto.randomUUID()}`;
      const clonedEmbeddings = embeddings.map(
        (embedding) => new Float32Array(embedding),
      );

      if (!database.enroll(identifier, clonedEmbeddings)) {
        throw new Error(
          "bad dispatch to 'VoicePrintRegistry.enroll' (failed to enroll voiceprint)",
        );
      }

      voicePrints.set(identifier, clonedEmbeddings);
      EVENT_ENROLL.dispatch(identifier);

      return identifier;
    },

    has(identifier) {
      if (!database) {
        throw new Error(
          "bad dispatch to 'VoicePrintRegistry.has' (registry is not initialized)",
        );
      }

      return voicePrints.has(identifier);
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

      const removed = database.remove(identifier);

      if (removed) {
        voicePrints.delete(identifier);
        EVENT_REMOVE.dispatch(identifier);
      }

      return removed;
    },

    serialize() {
      if (!database) {
        throw new Error(
          "bad dispatch to 'VoicePrintRegistry.serialize' (registry is not initialized)",
        );
      }

      return {
        dimension: database.dimension,
        voicePrints: Array.from(voicePrints, ([identifier, embeddings]) => ({
          identifier,
          embeddings: embeddings.map((embedding) => Array.from(embedding)),
        })),
      };
    },
  };
}
