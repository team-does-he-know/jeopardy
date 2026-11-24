/** How long the player who buzzed has to type their response (ms). */
export const ANSWER_TIME_MS = 15000;

/** Buzzer keys for player 1 and player 2 (case-insensitive). */
export const BUZZ_KEYS = ['a', 'l'] as const;

/** How long players have to buzz in once the clue is shown (ms). */
export const BUZZ_WINDOW_MS = 10000;

/** Minimum confidence required to act on a voice intent classification. */
export const INTENT_CONFIDENCE_THRESHOLD = 0.8;

/** How long the Prize Interlude Screen shows before the clue appears (ms). */
export const PRIZE_INTERLUDE_MS = 2000;

/** How long the Question Display Screen shows before returning to the board (ms). */
export const QUESTION_DISPLAY_MS = 5000;

/** Ask the Clef Flash Pollard model in LM Studio when the quick answer check says no. */
export const USE_MODEL_JUDGE = true;
