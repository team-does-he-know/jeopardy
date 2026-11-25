/**
 * Core types for the Jeopardy game engine.
 *
 * Everything in GameState is plain, JSON-serializable data so a game can be
 * saved, sent over a network, or restored with JeopardyEngine.fromState().
 */

// ---------------------------------------------------------------------------
// Input data (what you feed the engine)
// ---------------------------------------------------------------------------

export interface ClueInput {
  /** The clue text shown to players (the "answer" in Jeopardy terms). */
  clue: string;
  /** The correct response, e.g. "George Washington" (phrasing like "Who is" is optional). */
  response: string;
  /** Other responses that should also be accepted. */
  alternates?: string[];
  /** Override the dollar value. Defaults to the round's value for this row. */
  value?: number;
  /** Force this clue to be a Daily Double (disables random placement for the round). */
  dailyDouble?: boolean;
  /** Optional media reference (image/audio/video URL) for the UI layer. */
  media?: string;
}

export interface CategoryInput {
  title: string;
  /** Clues ordered from lowest value (top row) to highest (bottom row). */
  clues: ClueInput[];
}

export interface RoundInput {
  /** Display name, e.g. "Jeopardy!" or "Double Jeopardy!". */
  name?: string;
  categories: CategoryInput[];
  /** Row values. Defaults to [200..1000] for round 1, [400..2000] for round 2, etc. */
  values?: number[];
  /** How many Daily Doubles to place randomly. Defaults to 1 in round 1, 2 afterwards. */
  dailyDoubles?: number;
}

export interface FinalInput {
  category: string;
  clue: string;
  response: string;
  alternates?: string[];
  media?: string;
}

export interface GameData {
  rounds: RoundInput[];
  final?: FinalInput;
}

export interface PlayerInput {
  id: string;
  name: string;
  /** Starting score, default 0. */
  score?: number;
}

export interface EngineOptions {
  /** Random source in [0, 1). Pass a seeded RNG (see createRng) for reproducible games. */
  rng?: () => number;
  /** Clock in ms. Injectable so buzzer timing can be tested/simulated. */
  now?: () => number;
  /** Lockout applied to a player who buzzes before buzzers open. Default 250ms. */
  earlyBuzzLockoutMs?: number;
  /** Minimum Daily Double wager. Default 5. */
  minDailyDoubleWager?: number;
  /**
   * Fuzzy-match tolerance for automatic answer judging, 0..1.
   * 0 = exact (after normalization). Default 0.2.
   */
  answerTolerance?: number;
  /** Which player starts with control. Defaults to the first player. */
  firstControlPlayerId?: string;
}

// ---------------------------------------------------------------------------
// Runtime state
// ---------------------------------------------------------------------------

export type Phase =
  /** Waiting for players to join before starting the game. */
  | "lobby"
  /** Controlling player picks a clue. */
  | "selecting"
  /** Clue is revealed and being read; buzzing now causes a lockout. */
  | "reading"
  /** Buzzers are open. */
  | "buzzersOpen"
  /** A player has buzzed in and must respond. */
  | "answering"
  /** Daily Double found; controlling player must wager. */
  | "dailyDoubleWager"
  /** Daily Double wager placed; controlling player must respond. */
  | "dailyDoubleAnswer"
  /** Final Jeopardy category revealed; eligible players submit wagers. */
  | "finalWager"
  /** Final Jeopardy clue revealed; eligible players submit responses. */
  | "finalAnswer"
  /** All Final responses in; waiting for resolveFinal(). */
  | "finalReveal"
  | "gameOver";

export interface Clue {
  id: string;
  roundIndex: number;
  categoryIndex: number;
  rowIndex: number;
  value: number;
  clue: string;
  response: string;
  alternates: string[];
  dailyDouble: boolean;
  media?: string;
  used: boolean;
}

export interface Category {
  title: string;
  clues: Clue[];
}

export interface Round {
  name: string;
  categories: Category[];
  /** Highest clue value on the board; used for Daily Double wager limits. */
  maxValue: number;
}

export interface FinalClue {
  category: string;
  clue: string;
  response: string;
  alternates: string[];
  media?: string;
}

export interface Player {
  id: string;
  name: string;
  score: number;
  /** Timestamp (ms) until which this player's buzzer is locked out. */
  lockedUntil: number;
  /** Stats */
  correct: number;
  incorrect: number;
}

export interface ActiveClue {
  clueId: string;
  /** Players who already attempted this clue (cannot buzz again). */
  attemptedBy: string[];
  /** Player currently answering, if any. */
  answeringPlayerId: string | null;
  /** Daily Double wager, if this is a Daily Double. */
  wager: number | null;
  /** When buzzers opened (ms). */
  buzzersOpenedAt: number | null;
  /** Judgments made on this clue so far. */
  outcomes: ClueOutcome[];
}

export interface FinalEntry {
  playerId: string;
  wager: number | null;
  response: string | null;
  correct: boolean | null;
  revealed: boolean;
}

export interface GameState {
  phase: Phase;
  roundIndex: number;
  rounds: Round[];
  final: FinalClue | null;
  players: Player[];
  controlPlayerId: string | null;
  activeClue: ActiveClue | null;
  finalEntries: FinalEntry[];
  history: HistoryEntry[];
}

// ---------------------------------------------------------------------------
// Results and events
// ---------------------------------------------------------------------------

export type ClueOutcome =
  | { kind: "correct"; playerId: string; delta: number }
  | { kind: "incorrect"; playerId: string; delta: number };

export interface HistoryEntry {
  type: string;
  at: number;
  detail: Record<string, unknown>;
}

export interface ClueResolution {
  clueId: string;
  response: string;
  outcomes: ClueOutcome[];
  /** Player who answered correctly, or null if nobody did. */
  winnerId: string | null;
}

export interface Standing {
  playerId: string;
  name: string;
  score: number;
  rank: number;
}

export interface EngineEvents {
  playerAdded: { player: Player };
  playerRemoved: { playerId: string };
  gameStarted: { players: string[]; controlPlayerId: string };
  phaseChanged: { from: Phase; to: Phase };
  clueSelected: { clue: Clue; playerId: string };
  dailyDouble: { clue: Clue; playerId: string; minWager: number; maxWager: number };
  wagerPlaced: { playerId: string; amount: number; final: boolean };
  buzzersOpened: { clueId: string };
  earlyBuzz: { playerId: string; lockedUntil: number };
  buzzedIn: { playerId: string; clueId: string; reactionMs: number | null };
  answerJudged: { playerId: string; response: string | null; correct: boolean; delta: number };
  scoreChanged: { playerId: string; score: number; delta: number };
  clueResolved: ClueResolution;
  controlChanged: { playerId: string };
  roundStarted: { roundIndex: number; round: Round };
  roundEnded: { roundIndex: number };
  finalStarted: { category: string; eligiblePlayerIds: string[] };
  finalClueRevealed: { clue: FinalClue };
  finalRevealed: { entry: FinalEntry; score: number };
  gameOver: { standings: Standing[]; winners: string[] };
}

export type EngineEventName = keyof EngineEvents;
