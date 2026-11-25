import type {
  EngineOptions,
  GameData,
  GameState,
  PlayerInput,
} from "@jeopardy/game-engine";
import { JeopardyEngine } from "@jeopardy/game-engine";

import type { DeepReadonly } from "#lib/util/types.ts";

export type ReadonlyGameState = DeepReadonly<GameState>;

let instance = $state.raw<JeopardyEngine | null>(null);

let state = $state.raw<ReadonlyGameState | null>(null);

let unsubscribe: (() => void) | null = null;

export const jeopardyEngine = {
  get instance(): JeopardyEngine | null {
    return instance;
  },

  get isInitialized(): boolean {
    return instance !== null;
  },

  get state(): ReadonlyGameState | null {
    return state;
  },

  dispose(): void {
    unsubscribe?.();

    instance = null;
    state = null;
    unsubscribe = null;
  },

  initialize(
    data: GameData,
    players: readonly Readonly<PlayerInput>[] = [],
    options?: Readonly<EngineOptions>,
  ): JeopardyEngine {
    const engine = new JeopardyEngine(data, [...players], options);

    this.dispose();

    instance = engine;
    state = engine.getState();

    unsubscribe = engine.onAny(() => {
      state = instance ? instance.getState() : null;
    });

    return engine;
  },
} as const;
