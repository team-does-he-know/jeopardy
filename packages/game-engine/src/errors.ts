export type GameErrorCode =
  | "INVALID_BOARD"
  | "INVALID_PLAYERS"
  | "WRONG_PHASE"
  | "UNKNOWN_PLAYER"
  | "UNKNOWN_CLUE"
  | "CLUE_USED"
  | "NOT_IN_CONTROL"
  | "INVALID_WAGER"
  | "ALREADY_ATTEMPTED"
  | "LOCKED_OUT"
  | "NOT_ELIGIBLE"
  | "ALREADY_SUBMITTED";

/** Thrown whenever an action is not legal in the current game state. */
export class GameError extends Error {
  constructor(public readonly code: GameErrorCode, message: string) {
    super(message);
    this.name = "GameError";
  }
}
