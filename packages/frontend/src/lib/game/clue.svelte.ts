import type { Clue, JeopardyEngine } from "@jeopardy/game-engine";

import { jeopardyEngine } from "#lib/services/jeopardy-engine.svelte.ts";

import type { DeepReadonly } from "#lib/util/types.ts";

export interface Attempt {
  readonly correct: boolean;

  readonly delta: number;

  readonly playerId: string;

  readonly response: string | null;
}

let attempts = $state.raw<readonly Attempt[]>([]);

let current = $state.raw<DeepReadonly<Clue> | null>(null);

function applyAnswer(
  engine: JeopardyEngine,
  playerId: string,
  response: string | null,
  correct: boolean,
): void {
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
}

export const activeClue = {
  get attempts(): readonly Attempt[] {
    return attempts;
  },

  get current(): DeepReadonly<Clue> | null {
    return current;
  },

  buzz(playerId: string): boolean {
    const { instance: engine } = jeopardyEngine;

    if (!engine) {
      return false;
    }

    if (engine.phase === "reading") {
      engine.openBuzzers();
    }

    return engine.buzz(playerId);
  },

  canBuzz(playerId: string): boolean {
    const { instance: engine, state } = jeopardyEngine;

    if (state?.phase !== "buzzersOpen") {
      return false;
    }

    return engine?.canBuzz(playerId) ?? false;
  },

  finish(): void {
    attempts = [];
    current = null;
  },

  openBuzzers(): void {
    const { instance: engine } = jeopardyEngine;

    if (engine?.phase === "reading") {
      engine.openBuzzers();
    }
  },

  ruleAnswer(
    playerId: string,
    correct: boolean,
    response: string | null = null,
  ): void {
    const { instance: engine } = jeopardyEngine;

    if (!engine || engine.answeringPlayerId !== playerId) {
      return;
    }

    applyAnswer(engine, playerId, response, correct);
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

    attempts = [];
    current = { ...selectedClue };
  },

  timeExpired(): void {
    const { instance: engine } = jeopardyEngine;

    if (!engine) {
      return;
    }

    switch (engine.phase) {
      case "answering":
      case "dailyDoubleAnswer": {
        const answeringPlayerId = engine.answeringPlayerId;

        if (answeringPlayerId) {
          applyAnswer(engine, answeringPlayerId, null, false);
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
