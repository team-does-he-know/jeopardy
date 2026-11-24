/**
 * Reactive game store shared by every route.
 *
 * Pages read `game` (reactive snapshot of the engine state) and call the
 * action functions below. The session is mirrored to sessionStorage so a
 * refresh or a direct URL load lands the players back where they were.
 */
import { goto } from '$app/navigation';
import { asset, resolve } from '$app/paths';
import type { GameState, Player } from '@jeopardy/game-engine';
import type { FactoidFile } from '#lib/game/factoids.ts';
import { GameSession, type Attempt, type CluePos } from '#lib/game/session.ts';
import { judgeResponse, type Judgment } from '#lib/game/judge.ts';
import { FACTOIDS_FILE, USE_MODEL_JUDGE } from '#lib/game/config.ts';

const STORAGE_KEY = 'jeopardy:session';
const inBrowser = typeof window !== 'undefined';

let session: GameSession | null = null;
let loaded = false;

export const game = $state<{
  state: GameState | null;
  pending: CluePos | null;
  attempts: Attempt[];
  /** True while a typed response is being judged. */
  judging: boolean;
  /** Result of the most recent judgment, for on-screen feedback. */
  lastJudgment: (Judgment & { playerId: string; response: string }) | null;
}>({ state: null, pending: null, attempts: [], judging: false, lastJudgment: null });

function sync(): void {
  game.state = session ? session.engine.getState() : null;
  game.pending = session?.pending ?? null;
  game.attempts = session ? [...session.attempts] : [];
  if (!inBrowser) return;
  try {
    if (session) sessionStorage.setItem(STORAGE_KEY, session.serialize());
    else sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage unavailable (private mode etc.) — the game still works until refresh.
  }
}

function load(): void {
  if (loaded || !inBrowser) return;
  loaded = true;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (raw) session = GameSession.restore(raw);
  } catch {
    session = null;
  }
  sync();
}

load();

// ---------------------------------------------------------------------------
// Paths
// ---------------------------------------------------------------------------

function params(pos: CluePos) {
  return { category: String(pos.category), factoid: String(pos.factoid) };
}

export const paths = {
  start: () => resolve('/'),
  board: () => resolve('/board'),
  prize: (pos: CluePos) => resolve('/prize/[category]/[factoid]', params(pos)),
  answer: (pos: CluePos) => resolve('/answer/[category]/[factoid]', params(pos)),
  question: (pos: CluePos) => resolve('/question/[category]/[factoid]', params(pos)),
};

/** Full path the players should be on right now. */
export function expectedPath(): string {
  load();
  if (!session) return paths.start();
  const s = session.screen();
  return s.name === 'board' ? paths.board() : paths[s.name](s.pos);
}

/**
 * Route guard for pages: if the URL doesn't match the game state (refresh,
 * back button, hand-typed URL), redirect to where the game actually is.
 * Returns true if the current page is correct.
 */
export function guard(currentPath: string): boolean {
  const target = expectedPath();
  if (target !== currentPath) {
    goto(target, { replaceState: true });
    return false;
  }
  return true;
}

// ---------------------------------------------------------------------------
// Queries
// ---------------------------------------------------------------------------

export function players(): Player[] {
  return game.state?.players ?? [];
}

export function playerName(playerId: string | null | undefined): string {
  return players().find((p) => p.id === playerId)?.name ?? '';
}

export function isGameOver(): boolean {
  return game.state?.phase === 'gameOver' && game.pending === null;
}

/** Highest scorer(s) once the game is over. */
export function winners(): Player[] {
  const ps = players();
  const top = Math.max(...ps.map((p) => p.score));
  return ps.filter((p) => p.score === top);
}

/** Whether this player may buzz right now. */
export function canBuzz(playerId: string): boolean {
  return !!session && !game.judging && session.canBuzz(playerId);
}

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------

/** Start screen: load the JSON and pick a random board config. */
export async function newGame(names: readonly string[]): Promise<void> {
  const res = await fetch(asset(FACTOIDS_FILE));
  if (!res.ok) throw new Error(`Could not load factoids (${res.status}).`);
  const file = (await res.json()) as FactoidFile;
  session = GameSession.start(file, { names });
  loaded = true;
  game.lastJudgment = null;
  sync();
}

export function pickClue(category: number, factoid: number): void {
  if (!session || session.phase !== 'selecting') return;
  if (session.clueAt(category, factoid)?.used !== false) return;
  session.pick(category, factoid);
  game.lastJudgment = null;
  sync();
}

export function revealClue(): void {
  session?.reveal();
  sync();
}

/** A player presses their buzzer. Returns true if they won the buzz. */
export function buzz(playerId: string): boolean {
  if (!session || game.judging) return false;
  const won = session.buzz(playerId);
  if (won) game.lastJudgment = null;
  sync();
  return won;
}

/** The buzzed-in player submits a typed response. Judges it, then scores it. */
export async function submitAnswer(playerId: string, response: string): Promise<Judgment | null> {
  const s = session;
  if (!s || game.judging || s.answeringPlayerId !== playerId) return null;
  const clue = s.currentClue();
  if (!clue) return null;

  game.judging = true;
  try {
    const judgment = await judgeResponse(response, clue.response, clue.alternates, {
      useModel: USE_MODEL_JUDGE,
    });
    // The game may have moved on while the model was thinking.
    if (session !== s || s.answeringPlayerId !== playerId) return null;
    s.answer(playerId, response, judgment.correct);
    game.lastJudgment = { ...judgment, playerId, response };
    sync();
    return judgment;
  } finally {
    game.judging = false;
  }
}

/** The answering player ran out of time. */
export function answerTimedOut(): void {
  if (!session || game.judging) return;
  const id = session.answeringPlayerId;
  session.answerTimedOut();
  if (id) game.lastJudgment = { correct: false, by: 'local', playerId: id, response: '' };
  sync();
}

/** Nobody (else) buzzed in time. */
export function buzzWindowClosed(): void {
  session?.buzzWindowClosed();
  sync();
}

export function finishQuestion(): void {
  session?.finishQuestion();
  game.lastJudgment = null;
  sync();
}

export function quitGame(): void {
  session = null;
  game.lastJudgment = null;
  sync();
}
