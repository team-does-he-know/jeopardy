/** How long the Prize Interlude Screen shows before the clue appears (ms). */
export const PRIZE_INTERLUDE_MS = 2000;

/** How long players have to buzz in once the clue is shown (ms). */
export const BUZZ_WINDOW_MS = 10000;

/** How long the player who buzzed has to type their response (ms). */
export const ANSWER_TIME_MS = 15000;

/** How long the Question Display Screen shows before returning to the board (ms). */
export const QUESTION_DISPLAY_MS = 5000;

/** Factoid JSON, relative to static/. */
export const FACTOIDS_FILE = 'data/factoids.json';

/** Default names on the start screen. */
export const DEFAULT_PLAYER_NAMES = ['Player 1', 'Player 2'] as const;

/** Buzzer keys for player 1 and player 2 (case-insensitive). */
export const BUZZ_KEYS = ['a', 'l'] as const;

/** Ask the Clef Flash Pollard model in LM Studio when the quick answer check says no. */
export const USE_MODEL_JUDGE = true;
