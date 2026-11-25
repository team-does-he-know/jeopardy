import type {
  Player,
  PlayerInput,
  Round,
  Standing,
} from "@jeopardy/game-engine";

import { jeopardyEngine } from "#lib/services/jeopardy-engine.svelte.ts";

import { pickElement } from "#lib/util/random.ts";
import type { DeepReadonly } from "#lib/util/types.ts";

import { pickRandomBoard } from "./board.ts";
import { activeClue } from "./clue.svelte.ts";

export const gameSession = {
  get currentRound(): DeepReadonly<Round> | null {
    const state = jeopardyEngine.state;

    return state?.rounds[state.roundIndex] ?? null;
  },

  get isGameOver(): boolean {
    return (
      jeopardyEngine.state?.phase === "gameOver" && activeClue.current === null
    );
  },

  get isStarted(): boolean {
    return (
      jeopardyEngine.state !== null && jeopardyEngine.state.phase !== "lobby"
    );
  },

  addPlayer(player: Readonly<PlayerInput>): Readonly<Player> {
    const engine = jeopardyEngine.instance;

    if (!engine) {
      throw new Error(
        "bad dispatch to 'gameSession.addPlayer' (session is not initialized)",
      );
    }

    return engine.addPlayer(player);
  },

  end(): void {
    jeopardyEngine.dispose();
    activeClue.finish();
  },

  getPlayer(playerId?: string | null): Readonly<Player> | null {
    if (!playerId) {
      return null;
    }

    return (
      jeopardyEngine.state?.players.find((player) => player.id === playerId) ??
      null
    );
  },

  getStandings(): readonly Readonly<Standing>[] {
    if (!jeopardyEngine.state || !jeopardyEngine.instance) {
      return [];
    }

    return jeopardyEngine.instance.getStandings();
  },

  removePlayer(playerId: string): void {
    const engine = jeopardyEngine.instance;

    if (!engine) {
      throw new Error(
        "bad dispatch to 'gameSession.removePlayer' (session is not initialized)",
      );
    }

    engine.removePlayer(playerId);
  },

  reset(): void {
    jeopardyEngine.initialize(pickRandomBoard());
    activeClue.finish();
  },

  start(firstControlPlayerId?: string): void {
    const engine = jeopardyEngine.instance;

    if (!engine) {
      throw new Error(
        "bad dispatch to 'gameSession.start' (session is not initialized)",
      );
    }

    const players = jeopardyEngine.state?.players ?? [];

    firstControlPlayerId =
      firstControlPlayerId ??
      (players.length > 0 ? pickElement(players).id : undefined);

    engine.start(firstControlPlayerId);
  },
} as const;
