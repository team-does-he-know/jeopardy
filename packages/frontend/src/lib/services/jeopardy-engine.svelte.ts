import type {
  EngineOptions,
  GameData,
  GameState,
  PlayerInput,
} from "@jeopardy/game-engine";
import { JeopardyEngine } from "@jeopardy/game-engine";

let instance = $state.raw<JeopardyEngine | null>(null);

let state = $state.raw<GameState | null>(null);

let unsubscribe: (() => void) | null = null;

export const jeopardyEngine = {
  get instance() {
    return instance;
  },

  get isInitialized() {
    return instance !== null;
  },

  get state() {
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
    players: PlayerInput[],
    options?: EngineOptions,
  ): JeopardyEngine {
    const engine = new JeopardyEngine(data, players, options);

    this.dispose();

    instance = engine;
    state = engine.getState();

    unsubscribe = engine.onAny(() => {
      state = instance ? instance.getState() : null;
    });

    return engine;
  },
} as const;
