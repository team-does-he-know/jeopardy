/**
 * Two-player game flow on top of the engine.
 * Framework-free so it can be unit tested without Svelte.
 *
 *   /board ──pick──▶ /prize/:c/:f ──timeout──▶ /answer/:c/:f ──buzz + typed answer──▶ /question/:c/:f ──timeout──▶ /board
 *
 * On the Answer screen the buzzers open. The first player to buzz types a
 * response ("What is …?"). A right answer ends the clue and gives that player
 * control of the board. A wrong answer loses the clue value and the other
 * player may buzz. The clue ends when someone is right, both players are
 * wrong, or nobody buzzes in time.
 */
import { JeopardyEngine, type Clue, type GameState, type Phase } from '@jeopardy/game-engine';
import { pickRandomBoard, type FactoidFile } from '#lib/game/factoids.ts';

export const PLAYER_IDS = ['p1', 'p2'] as const;
export type PlayerId = (typeof PLAYER_IDS)[number];

/** Position of a clue on the board: category column and factoid row. */
export interface CluePos {
  category: number;
  factoid: number;
}

/** One player's try at the current clue. */
export interface Attempt {
  playerId: string;
  /** What they typed, or null if they ran out of time. */
  response: string | null;
  correct: boolean;
  delta: number;
}

export type ScreenTarget =
  | { name: 'board' }
  | { name: 'prize' | 'answer' | 'question'; pos: CluePos };

interface SavedSession {
  v: 2;
  state: GameState;
  pending: CluePos | null;
  attempts: Attempt[];
}

export class GameSession {
  private constructor(
    readonly engine: JeopardyEngine,
    /** Clue currently being played (from pick until the Question screen ends). */
    public pending: CluePos | null = null,
    /** Tries on the current clue, in order (shown on the Question screen). */
    public attempts: Attempt[] = [],
  ) {}

  static start(
    file: FactoidFile,
    opts: { rng?: () => number; names?: readonly string[] } = {},
  ): GameSession {
    const data = pickRandomBoard(file, opts.rng);
    const players = PLAYER_IDS.map((id, i) => ({
      id,
      name: opts.names?.[i]?.trim() || `Player ${i + 1}`,
    }));
    const engine = new JeopardyEngine(data, players, opts.rng ? { rng: opts.rng } : {});
    return new GameSession(engine);
  }

  static restore(json: string): GameSession | null {
    try {
      const saved = JSON.parse(json) as SavedSession;
      if (saved?.v !== 2 || !saved.state) return null;
      return new GameSession(JeopardyEngine.fromState(saved.state), saved.pending, saved.attempts ?? []);
    } catch {
      return null;
    }
  }

  serialize(): string {
    const saved: SavedSession = {
      v: 2,
      state: this.engine.getState(),
      pending: this.pending,
      attempts: this.attempts,
    };
    return JSON.stringify(saved);
  }

  get phase(): Phase {
    return this.engine.phase;
  }

  /** Player who picks the next clue. */
  get controlPlayerId(): string {
    return this.engine.controlPlayerId;
  }

  /** Player who buzzed in and must type a response, if any. */
  get answeringPlayerId(): string | null {
    return this.engine.answeringPlayerId;
  }

  score(playerId: string): number {
    return this.engine.getPlayer(playerId).score;
  }

  clueAt(category: number, factoid: number): Clue | null {
    return this.engine.getState().rounds[0]?.categories[category]?.clues[factoid] ?? null;
  }

  /** The clue in play (or just played), if any. */
  currentClue(): Clue | null {
    return this.pending ? this.clueAt(this.pending.category, this.pending.factoid) : null;
  }

  /** The player in control selects a clue on the board. */
  pick(category: number, factoid: number): Clue {
    const clue = this.engine.selectClueAt(this.controlPlayerId, category, factoid);
    this.pending = { category, factoid };
    this.attempts = [];
    return clue;
  }

  /** Prize interlude is over: show the clue and open the buzzers. */
  reveal(): void {
    if (this.engine.phase === 'reading') this.engine.openBuzzers();
  }

  /** Returns true if this player won the buzz. */
  buzz(playerId: string): boolean {
    this.reveal();
    return this.engine.buzz(playerId);
  }

  /** Players who can still buzz on this clue. */
  canBuzz(playerId: string): boolean {
    return this.engine.phase === 'buzzersOpen' && this.engine.canBuzz(playerId);
  }

  /**
   * Record the answering player's typed response, already judged.
   * Applies the score change and returns it.
   */
  answer(playerId: string, response: string | null, correct: boolean): number {
    if (this.engine.answeringPlayerId !== playerId) {
      throw new Error(`${playerId} is not the player answering.`);
    }
    const before = this.score(playerId);
    this.engine.ruleAnswer(correct, response);
    const delta = this.score(playerId) - before;
    this.attempts.push({ playerId, response, correct, delta });
    return delta;
  }

  /** Answering player ran out of time: counts as a wrong answer. */
  answerTimedOut(): void {
    const id = this.engine.answeringPlayerId;
    if (id) this.answer(id, null, false);
  }

  /** Nobody (else) buzzed in time: the clue ends. */
  buzzWindowClosed(): void {
    if (this.engine.phase === 'reading' || this.engine.phase === 'buzzersOpen') {
      this.engine.timeExpired();
    }
  }

  /** Question screen finished; back to the board. */
  finishQuestion(): void {
    this.pending = null;
    this.attempts = [];
  }

  isOver(): boolean {
    return this.engine.isGameOver() && this.pending === null;
  }

  /** Which screen the players should be on for the current state. */
  screen(): ScreenTarget {
    const p = this.pending;
    if (!p) return { name: 'board' };
    switch (this.engine.phase) {
      case 'reading':
        return { name: 'prize', pos: p };
      case 'buzzersOpen':
      case 'answering':
        return { name: 'answer', pos: p };
      default:
        return { name: 'question', pos: p };
    }
  }

  /** The screen as a URL path (without any base path). */
  routeFor(): string {
    const s = this.screen();
    return s.name === 'board' ? '/board' : `/${s.name}/${s.pos.category}/${s.pos.factoid}`;
  }
}
