import type { Clue, JeopardyEngine } from "@jeopardy/game-engine";

import { jeopardyEngine } from "#lib/services/jeopardy-engine.svelte.ts";

import type { DeepReadonly } from "#lib/util/types.ts";

import type { Judgment } from "./judge.ts";
import { judgeResponse } from "./judge.ts";

export interface Attempt extends Judgment {
  readonly delta: number;

  readonly playerId: string;

  readonly response: string | null;
}

let attempts = $state.raw<readonly Attempt[]>([]);

let current = $state.raw<DeepReadonly<Clue> | null>(null);

let judging = $state(false);

function applyAnswer(
  engine: JeopardyEngine,
  playerId: string,
  response: string | null,
  judgment: Judgment,
): void {
  const previousScore = engine.getPlayer(playerId).score;

  engine.ruleAnswer(judgment.correct, response);

  const delta = engine.getPlayer(playerId).score - previousScore;

  attempts = [
    ...attempts,
    {
      ...judgment,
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

  get judging(): boolean {
    return judging;
  },

  buzz(playerId: string): boolean {
    const engine = jeopardyEngine.instance;

    if (!engine || judging) {
      return false;
    }

    if (engine.phase === "reading") {
      engine.openBuzzers();
    }

    return engine.buzz(playerId);
  },

  canBuzz(playerId: string): boolean {
    if (judging || jeopardyEngine.state?.phase !== "buzzersOpen") {
      return false;
    }

    return jeopardyEngine.instance?.canBuzz(playerId) ?? false;
  },

  finish(): void {
    attempts = [];
    current = null;
    judging = false;
  },

  openBuzzers(): void {
    const engine = jeopardyEngine.instance;

    if (engine?.phase === "reading") {
      engine.openBuzzers();
    }
  },

  selectAt(categoryIndex: number, rowIndex: number): void {
    const engine = jeopardyEngine.instance;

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

  async submitAnswer(
    playerId: string,
    response: string,
  ): Promise<Judgment | null> {
    const engine = jeopardyEngine.instance;

    if (!engine || judging || engine.answeringPlayerId !== playerId) {
      return null;
    }

    const targetClue = engine.getActiveClue();

    if (!targetClue) {
      return null;
    }

    judging = true;

    try {
      const judgment = await judgeResponse(
        response,
        targetClue.response,
        targetClue.alternates,
      );

      // The game may have moved on while the model was thinking.
      if (
        jeopardyEngine.instance !== engine ||
        engine.answeringPlayerId !== playerId
      ) {
        return null;
      }

      applyAnswer(engine, playerId, response, judgment);

      return judgment;
    } finally {
      judging = false;
    }
  },

  timeExpired(): void {
    const engine = jeopardyEngine.instance;

    if (!engine || judging) {
      return;
    }

    switch (engine.phase) {
      case "answering":
      case "dailyDoubleAnswer": {
        const answeringPlayerId = engine.answeringPlayerId;

        if (answeringPlayerId) {
          applyAnswer(engine, answeringPlayerId, null, { correct: false });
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
