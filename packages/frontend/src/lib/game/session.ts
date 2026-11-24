import type { Player, PlayerInput, Standing } from "@jeopardy/game-engine";

import { jeopardyEngine } from "#lib/services/jeopardy-engine.svelte.ts";

import { pickRandomBoard } from "./board.ts";
import { activeClue } from "./clue.svelte.ts";

export const gameSession = {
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

  start(players: readonly Readonly<PlayerInput>[]): void {
    jeopardyEngine.initialize(pickRandomBoard(), players);
    activeClue.finish();
  },
} as const;
