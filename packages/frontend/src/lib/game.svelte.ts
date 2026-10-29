/**
 * Reactive game store shared by every route.
 *
 * Pages read `game` (reactive snapshot of the engine state) and call the
 * action functions below. The session is mirrored to sessionStorage so a
 * refresh or a direct URL load lands the player back where they were.
 */
import { goto } from '$app/navigation';
import { asset, resolve } from '$app/paths';
import type { GameState } from '@jeopardy/game-engine';
import type { FactoidFile } from './data.ts';
import { GameSession, PLAYER_ID, type CluePos } from './flow.ts';
import { FACTOIDS_FILE, PLAYER_NAME } from './config.ts';

const STORAGE_KEY = 'jeopardy:session';
const inBrowser = typeof window !== 'undefined';

let session: GameSession | null = null;
let loaded = false;

export const game = $state<{
  state: GameState | null;
  pending: CluePos | null;
  lastDelta: number | null;
}>({ state: null, pending: null, lastDelta: null });

function sync(): void {
  game.state = session ? session.engine.getState() : null;
  game.pending = session?.pending ?? null;
  game.lastDelta = session?.lastDelta ?? null;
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

/** Full path the player should be on right now. */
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

export function currentScore(): number {
  const p = game.state?.players.find((pl) => pl.id === PLAYER_ID);
  return p?.score ?? 0;
}

export function isGameOver(): boolean {
  return game.state?.phase === 'gameOver' && game.pending === null;
}

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------

/** Start screen: load the JSON and pick a random board config. */
export async function newGame(): Promise<void> {
  const res = await fetch(asset(FACTOIDS_FILE));
  if (!res.ok) throw new Error(`Could not load factoids (${res.status}).`);
  const file = (await res.json()) as FactoidFile;
  session = GameSession.start(file, { playerName: PLAYER_NAME });
  loaded = true;
  sync();
}

export function pickClue(category: number, factoid: number): void {
  if (!session || session.phase !== 'selecting') return;
  if (session.clueAt(category, factoid)?.used !== false) return;
  session.pick(category, factoid);
  sync();
}

export function revealClue(): void {
  session?.reveal();
  sync();
}

export function judgeAnswer(correct: boolean): void {
  // Ignore stray clicks/keys if the clue was already judged (e.g. back button).
  if (!session || !['reading', 'buzzersOpen', 'answering'].includes(session.phase)) return;
  session.judge(correct);
  sync();
}

export function finishQuestion(): void {
  session?.finishQuestion();
  sync();
}

export function quitGame(): void {
  session = null;
  sync();
}
