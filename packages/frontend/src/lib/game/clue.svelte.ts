import type { Clue, JeopardyEngine } from "@jeopardy/game-engine";
import type { DeepReadonly } from "@jeopardy/util";

import { SvelteSet } from "svelte/reactivity";

import { jeopardyEngine } from "#lib/services/jeopardy-engine.svelte.ts";

export interface Attempt {
  readonly correct: boolean;

  readonly delta: number;

  readonly playerId: string;

  readonly response: string | null;
}

let attempts = $state.raw<readonly Attempt[]>([]);

let current = $state.raw<DeepReadonly<Clue> | null>(null);

let lastId = $state.raw<string | null>(null);

const passedPlayerIds = new SvelteSet<string>();

function finishIfNoBuzzersLeft(engine: JeopardyEngine): void {
  const { activeClue } = jeopardyEngine.state ?? {};

  if (engine.phase !== "buzzersOpen" || !activeClue) {
    return;
  }

  const hasRemaining = engine.players.some(
    (player) => !hasTriedClue(player.id, activeClue.attemptedBy),
  );

  if (!hasRemaining) {
    engine.timeExpired();
  }
}

function hasTriedClue(
  playerId: string,
  attemptedBy: readonly string[],
): boolean {
  return attemptedBy.includes(playerId) || passedPlayerIds.has(playerId);
}

function resetClueState(nextClue: DeepReadonly<Clue> | null = null): void {
  attempts = [];
  lastId = nextClue ? null : (current?.id ?? null);
  current = nextClue ? { ...nextClue } : null;
  passedPlayerIds.clear();
}

export const activeClue = {
  get attempts(): readonly Attempt[] {
    return attempts;
  },

  get current(): DeepReadonly<Clue> | null {
    return current;
  },

  get isResolved(): boolean {
    return current !== null && !jeopardyEngine.state?.activeClue;
  },

  get lastId(): string | null {
    return lastId;
  },

  buzz(playerId: string): boolean {
    const { instance: engine } = jeopardyEngine;

    if (!engine || passedPlayerIds.has(playerId)) {
      return false;
    }

    if (engine.phase === "reading") {
      engine.openBuzzers();
    }

    return engine.buzz(playerId);
  },

  canBuzz(playerId: string): boolean {
    const { instance: engine, state } = jeopardyEngine;

    if (state?.phase !== "buzzersOpen" || passedPlayerIds.has(playerId)) {
      return false;
    }

    return engine?.canBuzz(playerId) ?? false;
  },

  finish(): void {
    resetClueState();
  },

  hasPassed(playerId: string): boolean {
    return passedPlayerIds.has(playerId);
  },

  openBuzzers(): void {
    const { instance: engine } = jeopardyEngine;

    if (engine?.phase === "reading") {
      engine.openBuzzers();
    }
  },

  pass(playerId: string): void {
    const { instance: engine, state } = jeopardyEngine;

    if (!engine) {
      return;
    }

    switch (engine.phase) {
      case "answering":
      case "dailyDoubleAnswer":
        activeClue.ruleAnswer(playerId, false);
        return;

      case "buzzersOpen": {
        const active = state?.activeClue;

        if (!active || hasTriedClue(playerId, active.attemptedBy)) {
          return;
        }

        passedPlayerIds.add(playerId);
        finishIfNoBuzzersLeft(engine);
        return;
      }
    }
  },

  ruleAnswer(
    playerId: string,
    correct: boolean,
    response: string | null = null,
  ): boolean {
    const { instance: engine } = jeopardyEngine;

    if (!engine || engine.answeringPlayerId !== playerId) {
      return false;
    }

    const previousScore = engine.getPlayer(playerId).score;

    engine.ruleAnswer(correct, response);

    const delta = engine.getPlayer(playerId).score - previousScore;

    attempts = [
      ...attempts,
      {
        correct,
        delta,
        playerId,
        response,
      },
    ];

    finishIfNoBuzzersLeft(engine);

    return true;
  },

  selectAt(categoryIndex: number, rowIndex: number): void {
    const { instance: engine } = jeopardyEngine;

    if (!engine || engine.phase !== "selecting" || !engine.controlPlayerId) {
      return;
    }

    const clue =
      engine.currentRound?.categories[categoryIndex]?.clues[rowIndex] ?? null;

    if (!clue || clue.used) {
      return;
    }

    const selectedClue = engine.selectClueAt(
      engine.controlPlayerId,
      categoryIndex,
      rowIndex,
    );

    resetClueState(selectedClue);
  },

  timeExpired(): void {
    const { instance: engine } = jeopardyEngine;

    if (!engine) {
      return;
    }

    switch (engine.phase) {
      case "answering":
      case "dailyDoubleAnswer": {
        const { answeringPlayerId } = engine;

        if (answeringPlayerId) {
          activeClue.ruleAnswer(answeringPlayerId, false);
        }

        return;
      }

      case "buzzersOpen":
      case "reading":
        engine.timeExpired();
        return;
    }
  },
} as const;
