/**
 * Single-player game flow from the whiteboard, on top of the engine.
 * Framework-free so it can be unit tested without Svelte.
 *
 *   /board ──pick──▶ /prize/:c/:f ──timeout──▶ /answer/:c/:f ──✓/✗──▶ /question/:c/:f ──timeout──▶ /board
 *
 * The prize delta is applied when the player affirms right or wrong on the
 * Answer Display Screen; the Question Display Screen just shows the result.
 */
import { JeopardyEngine, type Clue, type GameState, type Phase } from '@jeopardy/game-engine';
import { pickRandomBoard, type FactoidFile } from './data.ts';

export const PLAYER_ID = 'player';

/** Position of a clue on the board: category column and factoid row. */
export interface CluePos {
  category: number;
  factoid: number;
}

interface SavedSession {
  v: 1;
  state: GameState;
  pending: CluePos | null;
  lastDelta: number | null;
}

export class GameSession {
  private constructor(
    readonly engine: JeopardyEngine,
    /** Clue currently being played (from pick until the Question screen ends). */
    public pending: CluePos | null = null,
    /** Score change from the last judged clue (shown on the Question screen). */
    public lastDelta: number | null = null,
  ) {}

  static start(file: FactoidFile, opts: { rng?: () => number; playerName?: string } = {}): GameSession {
    const data = pickRandomBoard(file, opts.rng);
    const engine = new JeopardyEngine(
      data,
      [{ id: PLAYER_ID, name: opts.playerName ?? 'Player' }],
      opts.rng ? { rng: opts.rng } : {},
    );
    return new GameSession(engine);
  }

  static restore(json: string): GameSession | null {
    try {
      const saved = JSON.parse(json) as SavedSession;
      if (saved?.v !== 1 || !saved.state) return null;
      return new GameSession(JeopardyEngine.fromState(saved.state), saved.pending, saved.lastDelta);
    } catch {
      return null;
    }
  }

  serialize(): string {
    const saved: SavedSession = {
      v: 1,
      state: this.engine.getState(),
      pending: this.pending,
      lastDelta: this.lastDelta,
    };
    return JSON.stringify(saved);
  }

  get phase(): Phase {
    return this.engine.phase;
  }

  get score(): number {
    return this.engine.getPlayer(PLAYER_ID).score;
  }

  clueAt(category: number, factoid: number): Clue | null {
    return this.engine.getState().rounds[0]?.categories[category]?.clues[factoid] ?? null;
  }

  /** Player selects a clue on the board. */
  pick(category: number, factoid: number): Clue {
    const clue = this.engine.selectClueAt(PLAYER_ID, category, factoid);
    this.pending = { category, factoid };
    this.lastDelta = null;
    return clue;
  }

  /** Prize interlude is over: show the clue and let the player respond. */
  reveal(): void {
    if (this.engine.phase === 'reading') {
      this.engine.openBuzzers();
      this.engine.buzz(PLAYER_ID);
    }
  }

  /** Player affirms whether they got it right. Applies and returns the score change. */
  judge(correct: boolean): number {
    this.reveal();
    const before = this.score;
    this.engine.ruleAnswer(correct);
    this.lastDelta = this.score - before;
    return this.lastDelta;
  }

  /** Question screen finished; back to the board. */
  finishQuestion(): void {
    this.pending = null;
    this.lastDelta = null;
  }

  isOver(): boolean {
    return this.engine.isGameOver() && this.pending === null;
  }

  /** Which screen the player should be on for the current state. */
  screen(): ScreenTarget {
    const p = this.pending;
    switch (this.engine.phase) {
      case 'reading':
        if (p) return { name: 'prize', pos: p };
        break;
      case 'buzzersOpen':
      case 'answering':
        if (p) return { name: 'answer', pos: p };
        break;
      default:
        if (p) return { name: 'question', pos: p };
    }
    return { name: 'board' };
  }

  /** The screen as a URL path (without any base path). */
  routeFor(): string {
    const s = this.screen();
    return s.name === 'board' ? '/board' : `/${s.name}/${s.pos.category}/${s.pos.factoid}`;
  }
}

export type ScreenTarget =
  | { name: 'board' }
  | { name: 'prize' | 'answer' | 'question'; pos: CluePos };
