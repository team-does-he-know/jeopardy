import type {
  Player,
  PlayerInput,
  Round,
  Standing,
} from "@jeopardy/game-engine";
import type { DeepReadonly } from "@jeopardy/util";
import { pickElement } from "@jeopardy/util";

import { jeopardyEngine } from "#lib/services/jeopardy-engine.svelte.ts";

import { pickRandomBoard } from "./board.ts";
import { activeClue } from "./clue.svelte.ts";

export const gameSession = {
  get controlPlayerId(): string | null {
    const { state } = jeopardyEngine;

    return state?.controlPlayerId ?? null;
  },

  get currentRound(): DeepReadonly<Round> | null {
    const { state } = jeopardyEngine;

    return state?.rounds[state.roundIndex] ?? null;
  },

  get isGameOver(): boolean {
    const { state } = jeopardyEngine;

    return state?.phase === "gameOver" && activeClue.current === null;
  },

  get isStarted(): boolean {
    const { state } = jeopardyEngine;

    return state !== null && state.phase !== "lobby";
  },

  addPlayer(player: Readonly<PlayerInput>): Readonly<Player> {
    const { instance: engine } = jeopardyEngine;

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
    const { state } = jeopardyEngine;

    if (!playerId) {
      return null;
    }

    return state?.players.find((player) => player.id === playerId) ?? null;
  },

  getStandings(): readonly Readonly<Standing>[] {
    const { instance: engine } = jeopardyEngine;
    const { state } = jeopardyEngine;

    if (!engine || !state) {
      return [];
    }

    return engine.getStandings();
  },

  removePlayer(playerId: string): void {
    const { instance: engine } = jeopardyEngine;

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
    const { instance: engine } = jeopardyEngine;
    const { state } = jeopardyEngine;

    if (!engine) {
      throw new Error(
        "bad dispatch to 'gameSession.start' (session is not initialized)",
      );
    }

    const players = state?.players ?? [];

    firstControlPlayerId =
      firstControlPlayerId ??
      (players.length > 0 ? pickElement(players).id : undefined);

    engine.start(firstControlPlayerId);
  },
} as const;

export function isChampion(standing: Readonly<Standing>): boolean {
  return standing.rank === 1 && standing.score > 0;
}
