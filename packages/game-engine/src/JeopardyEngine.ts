import { isCorrectResponse } from "./answerJudge.js";
import { buildBoard } from "./board.js";
import { GameError } from "./errors.js";
import { TypedEmitter } from "./events.js";
import type {
  ActiveClue,
  Clue,
  ClueResolution,
  EngineEvents,
  EngineOptions,
  FinalEntry,
  GameData,
  GameState,
  Phase,
  Player,
  PlayerInput,
  Round,
  Standing,
} from "./types.js";

type ResolvedOptions = Required<Omit<EngineOptions, "firstControlPlayerId">> &
  Pick<EngineOptions, "firstControlPlayerId">;

/**
 * Headless Jeopardy! game engine.
 *
 * It owns the rules and the state; it knows nothing about rendering, input
 * devices or networking. A UI (or a server) calls the action methods and
 * listens to events.
 *
 * Typical flow for a normal clue:
 *   selectClue -> openBuzzers -> buzz -> submitAnswer / ruleAnswer -> ...
 * Daily Double:
 *   selectClue -> placeDailyDoubleWager -> submitAnswer / ruleAnswer
 * Final Jeopardy:
 *   submitFinalWager (each) -> submitFinalAnswer (each) -> resolveFinal
 */
export class JeopardyEngine extends TypedEmitter<EngineEvents> {
  private state: GameState;
  private readonly opts: ResolvedOptions;

  constructor(data: GameData, players: PlayerInput[] = [], options: EngineOptions = {}) {
    super();
    this.opts = resolveOptions(options);
    if (!Array.isArray(players)) {
      throw new GameError("INVALID_PLAYERS", "Players must be an array.");
    }

    const { rounds, final } = buildBoard(data, this.opts.rng);

    this.state = {
      phase: "lobby",
      roundIndex: 0,
      rounds,
      final,
      players: [],
      controlPlayerId: null,
      activeClue: null,
      finalEntries: [],
      history: [],
    };

    if (players.length > 0) {
      this.state.players = players.map(createPlayer);
      this.start();
    }
  }

  /** Restore an engine from a previously saved getState() snapshot. */
  static fromState(state: GameState, options: EngineOptions = {}): JeopardyEngine {
    const engine = Object.create(JeopardyEngine.prototype) as JeopardyEngine;
    (engine as unknown as { listeners: object }).listeners = {};
    (engine as unknown as { opts: ResolvedOptions }).opts = resolveOptions(options);
    engine.state = structuredClone(state);
    return engine;
  }

  // =========================================================================
  // Queries
  // =========================================================================

  /** Deep copy of the full state (safe to serialize or hand to a UI). */
  getState(): GameState {
    return structuredClone(this.state);
  }

  get phase(): Phase {
    return this.state.phase;
  }

  get roundIndex(): number {
    return this.state.roundIndex;
  }

  get currentRound(): Readonly<Round> | null {
    return this.state.rounds[this.state.roundIndex] ?? null;
  }

  get players(): readonly Readonly<Player>[] {
    return this.state.players;
  }

  get controlPlayerId(): string | null {
    return this.state.controlPlayerId;
  }

  getPlayer(playerId: string): Readonly<Player> {
    return this.player(playerId);
  }

  /** The clue currently in play, if any. */
  getActiveClue(): Readonly<Clue> | null {
    return this.state.activeClue ? this.findClue(this.state.activeClue.clueId) : null;
  }

  /** Player currently required to respond, if any. */
  get answeringPlayerId(): string | null {
    return this.state.activeClue?.answeringPlayerId ?? null;
  }

  getAvailableClues(): Readonly<Clue>[] {
    const round = this.currentRound;
    if (!round || this.isFinalPhase()) return [];
    return round.categories.flatMap((c) => c.clues.filter((cl) => !cl.used));
  }

  getClue(clueId: string): Readonly<Clue> {
    return this.findClue(clueId);
  }

  /** Legal wager range for a Daily Double for this player in the current round. */
  getDailyDoubleLimits(playerId: string): { min: number; max: number } {
    const p = this.player(playerId);
    const round = this.currentRound;
    const roundMax = round ? round.maxValue : 0;
    return { min: this.opts.minDailyDoubleWager, max: Math.max(p.score, roundMax) };
  }

  /** Legal wager range for Final Jeopardy. */
  getFinalWagerLimits(playerId: string): { min: number; max: number } {
    const p = this.player(playerId);
    return { min: 0, max: Math.max(p.score, 0) };
  }

  /** Whether this player could buzz right now. */
  canBuzz(playerId: string): boolean {
    const p = this.player(playerId);
    const ac = this.state.activeClue;
    return (
      this.state.phase === "buzzersOpen" &&
      !!ac &&
      !ac.attemptedBy.includes(playerId) &&
      p.lockedUntil <= this.opts.now()
    );
  }

  getStandings(): Standing[] {
    const sorted = [...this.state.players].sort((a, b) => b.score - a.score);
    let lastScore = Number.NaN;
    let rank = 0;
    return sorted.map((p, i) => {
      if (p.score !== lastScore) rank = i + 1;
      lastScore = p.score;
      return { playerId: p.id, name: p.name, score: p.score, rank };
    });
  }

  isGameOver(): boolean {
    return this.state.phase === "gameOver";
  }

  // =========================================================================
  // Lobby
  // =========================================================================

  /** Register a player before the game starts. */
  addPlayer(input: Readonly<PlayerInput>): Readonly<Player> {
    this.requirePhase("lobby");
    assertValidPlayer(input, new Set(this.state.players.map((p) => p.id)));

    const player = createPlayer(input);
    this.state.players.push(player);
    this.record("playerAdded", { playerId: player.id, name: player.name });
    this.emit("playerAdded", { player: { ...player } });
    return { ...player };
  }

  /** Remove a player before the game starts. */
  removePlayer(playerId: string): void {
    this.requirePhase("lobby");
    const index = this.seat(playerId);
    if (index === -1) {
      throw new GameError("UNKNOWN_PLAYER", `Unknown player "${playerId}".`);
    }

    this.state.players.splice(index, 1);
    this.record("playerRemoved", { playerId });
    this.emit("playerRemoved", { playerId });
  }

  /** Lock in the roster and begin the first round from the lobby. */
  start(firstControlPlayerId?: string): void {
    this.requirePhase("lobby");
    validatePlayers(this.state.players);

    const control = resolveControlPlayerId(
      this.state.players,
      firstControlPlayerId ?? this.opts.firstControlPlayerId,
    );
    const playerIds = this.state.players.map((p) => p.id);

    this.state.controlPlayerId = control;
    this.record("gameStarted", { players: playerIds });
    this.setPhase("selecting");
    this.emit("controlChanged", { playerId: control });
    this.emit("gameStarted", { players: playerIds, controlPlayerId: control });
  }

  // =========================================================================
  // Board actions
  // =========================================================================

  /** Controlling player picks a clue from the board. */
  selectClue(playerId: string, clueId: string): Readonly<Clue> {
    this.requirePhase("selecting");
    this.player(playerId);
    if (playerId !== this.state.controlPlayerId) {
      throw new GameError("NOT_IN_CONTROL", `${playerId} does not have control of the board.`);
    }
    const clue = this.findClue(clueId);
    if (clue.roundIndex !== this.state.roundIndex) {
      throw new GameError("UNKNOWN_CLUE", `Clue ${clueId} is not in the current round.`);
    }
    if (clue.used) throw new GameError("CLUE_USED", `Clue ${clueId} has already been played.`);

    clue.used = true;
    this.state.activeClue = {
      clueId,
      attemptedBy: [],
      answeringPlayerId: null,
      wager: null,
      buzzersOpenedAt: null,
      outcomes: [],
    };
    this.record("clueSelected", { playerId, clueId, dailyDouble: clue.dailyDouble });
    this.emit("clueSelected", { clue: { ...clue }, playerId });

    if (clue.dailyDouble) {
      const { min, max } = this.getDailyDoubleLimits(playerId);
      this.setPhase("dailyDoubleWager");
      this.emit("dailyDouble", { clue: { ...clue }, playerId, minWager: min, maxWager: max });
    } else {
      this.setPhase("reading");
    }
    return clue;
  }

  /** Convenience: select by category and row index in the current round. */
  selectClueAt(playerId: string, categoryIndex: number, rowIndex: number): Readonly<Clue> {
    const clue = this.currentRound?.categories[categoryIndex]?.clues[rowIndex];
    if (!clue) {
      throw new GameError("UNKNOWN_CLUE", `No clue at category ${categoryIndex}, row ${rowIndex}.`);
    }
    return this.selectClue(playerId, clue.id);
  }

  // =========================================================================
  // Daily Double
  // =========================================================================

  placeDailyDoubleWager(playerId: string, amount: number): void {
    this.requirePhase("dailyDoubleWager");
    if (playerId !== this.state.controlPlayerId) {
      throw new GameError("NOT_IN_CONTROL", "Only the player who found the Daily Double may wager.");
    }
    const { min, max } = this.getDailyDoubleLimits(playerId);
    assertWager(amount, min, max);
    const ac = this.active();
    ac.wager = amount;
    ac.answeringPlayerId = playerId;
    this.record("wagerPlaced", { playerId, amount, final: false });
    this.emit("wagerPlaced", { playerId, amount, final: false });
    this.setPhase("dailyDoubleAnswer");
  }

  /** "True Daily Double!" — wager the maximum allowed. */
  wagerTrueDailyDouble(playerId: string): number {
    const { max } = this.getDailyDoubleLimits(playerId);
    this.placeDailyDoubleWager(playerId, max);
    return max;
  }

  // =========================================================================
  // Buzzers
  // =========================================================================

  /** Host finished reading the clue; buzzers become live. */
  openBuzzers(): void {
    this.requirePhase("reading");
    const ac = this.active();
    ac.buzzersOpenedAt = this.opts.now();
    this.setPhase("buzzersOpen");
    this.emit("buzzersOpened", { clueId: ac.clueId });
  }

  /**
   * A player presses their buzzer. Returns true if they won the buzz.
   * Buzzing while the clue is still being read applies a lockout, as on the show.
   * Buzzing at any other time is ignored (returns false).
   */
  buzz(playerId: string): boolean {
    const p = this.player(playerId);
    const now = this.opts.now();

    if (this.state.phase === "reading") {
      p.lockedUntil = now + this.opts.earlyBuzzLockoutMs;
      this.record("earlyBuzz", { playerId, lockedUntil: p.lockedUntil });
      this.emit("earlyBuzz", { playerId, lockedUntil: p.lockedUntil });
      return false;
    }
    if (!this.canBuzz(playerId)) return false;

    const ac = this.active();
    ac.answeringPlayerId = playerId;
    const reactionMs = ac.buzzersOpenedAt === null ? null : now - ac.buzzersOpenedAt;
    this.record("buzzedIn", { playerId, clueId: ac.clueId, reactionMs });
    this.emit("buzzedIn", { playerId, clueId: ac.clueId, reactionMs });
    this.setPhase("answering");
    return true;
  }

  // =========================================================================
  // Responding / judging
  // =========================================================================

  /**
   * The answering player gives a response; the engine judges it automatically.
   * Returns whether it was accepted.
   */
  submitAnswer(playerId: string, response: string): boolean {
    this.requirePhase("answering", "dailyDoubleAnswer");
    const ac = this.active();
    if (ac.answeringPlayerId !== playerId) {
      throw new GameError("WRONG_PHASE", `${playerId} is not the player answering.`);
    }
    const clue = this.findClue(ac.clueId);
    const correct = isCorrectResponse(response, clue.response, clue.alternates, this.opts.answerTolerance);
    this.judge(correct, response);
    return correct;
  }

  /** Host ruling for the current responder (use when responses are spoken aloud). */
  ruleAnswer(correct: boolean, response: string | null = null): void {
    this.requirePhase("answering", "dailyDoubleAnswer");
    this.judge(correct, response);
  }

  /**
   * Time ran out.
   *  - reading / buzzersOpen: nobody buzzed, clue ends with no change.
   *  - answering / dailyDoubleAnswer: responder failed to answer (counts as wrong).
   */
  timeExpired(): void {
    switch (this.state.phase) {
      case "reading":
      case "buzzersOpen":
        this.record("clueTimedOut", { clueId: this.active().clueId });
        this.finishClue(null);
        return;
      case "answering":
      case "dailyDoubleAnswer":
        this.judge(false, null);
        return;
      default:
        throw new GameError("WRONG_PHASE", `Nothing is timed in phase "${this.state.phase}".`);
    }
  }

  // =========================================================================
  // Rounds
  // =========================================================================

  /** End the current round early (e.g. the show ran out of time). */
  endRound(): void {
    this.requirePhase("selecting");
    this.advanceRound();
  }

  // =========================================================================
  // Final Jeopardy
  // =========================================================================

  /** Player IDs taking part in Final Jeopardy. */
  getFinalPlayerIds(): string[] {
    return this.state.finalEntries.map((e) => e.playerId);
  }

  submitFinalWager(playerId: string, amount: number): void {
    this.requirePhase("finalWager");
    const entry = this.finalEntry(playerId);
    if (entry.wager !== null) {
      throw new GameError("ALREADY_SUBMITTED", `${playerId} already wagered.`);
    }
    const { min, max } = this.getFinalWagerLimits(playerId);
    assertWager(amount, min, max);
    entry.wager = amount;
    this.record("wagerPlaced", { playerId, amount, final: true });
    this.emit("wagerPlaced", { playerId, amount, final: true });

    if (this.state.finalEntries.every((e) => e.wager !== null)) {
      this.setPhase("finalAnswer");
      this.emit("finalClueRevealed", { clue: { ...this.state.final! } });
    }
  }

  submitFinalAnswer(playerId: string, response: string): void {
    this.requirePhase("finalAnswer");
    const entry = this.finalEntry(playerId);
    if (entry.response !== null) {
      throw new GameError("ALREADY_SUBMITTED", `${playerId} already responded.`);
    }
    const f = this.state.final!;
    entry.response = response;
    entry.correct = isCorrectResponse(response, f.response, f.alternates, this.opts.answerTolerance);
    this.record("finalAnswer", { playerId });
    if (this.state.finalEntries.every((e) => e.response !== null)) {
      this.setPhase("finalReveal");
    }
  }

  /** The think music ended: anyone who hasn't responded gets a blank (wrong) response. */
  closeFinalAnswers(): void {
    this.requirePhase("finalAnswer");
    for (const e of this.state.finalEntries) {
      if (e.response === null) {
        e.response = "";
        e.correct = false;
      }
    }
    this.setPhase("finalReveal");
  }

  /** Host override of the automatic Final Jeopardy judgment, before it is revealed. */
  ruleFinalAnswer(playerId: string, correct: boolean): void {
    this.requirePhase("finalReveal");
    const entry = this.finalEntry(playerId);
    if (entry.revealed) throw new GameError("ALREADY_SUBMITTED", "That response was already revealed.");
    entry.correct = correct;
  }

  /**
   * Reveal the next Final Jeopardy response (lowest pre-Final score first, as on TV).
   * Returns the revealed entry, or null if all were revealed (game is then over).
   */
  revealNextFinal(): FinalEntry | null {
    this.requirePhase("finalReveal");
    const next = this.state.finalEntries.find((e) => !e.revealed);
    if (!next) return null;
    next.revealed = true;
    const delta = next.correct ? next.wager! : -next.wager!;
    const p = this.player(next.playerId);
    if (next.correct) p.correct++;
    else p.incorrect++;
    this.adjustScore(next.playerId, delta);
    this.record("finalRevealed", { playerId: next.playerId, correct: next.correct, wager: next.wager });
    this.emit("finalRevealed", { entry: { ...next }, score: p.score });

    if (this.state.finalEntries.every((e) => e.revealed)) this.finishGame();
    return { ...next };
  }

  /** Reveal all remaining Final responses and end the game. */
  resolveFinal(): Standing[] {
    this.requirePhase("finalReveal");
    while (this.state.phase === "finalReveal") this.revealNextFinal();
    return this.getStandings();
  }

  // =========================================================================
  // Internals
  // =========================================================================

  private judge(correct: boolean, response: string | null): void {
    const ac = this.active();
    const playerId = ac.answeringPlayerId!;
    const clue = this.findClue(ac.clueId);
    const isDD = this.state.phase === "dailyDoubleAnswer";
    const amount = isDD ? ac.wager! : clue.value;
    const delta = correct ? amount : -amount;

    const p = this.player(playerId);
    if (correct) p.correct++;
    else p.incorrect++;
    this.adjustScore(playerId, delta);
    ac.outcomes.push({ kind: correct ? "correct" : "incorrect", playerId, delta });
    ac.attemptedBy.push(playerId);
    ac.answeringPlayerId = null;

    this.record("answerJudged", { playerId, response, correct, delta });
    this.emit("answerJudged", { playerId, response, correct, delta });

    if (correct) {
      this.finishClue(playerId);
      return;
    }
    if (isDD) {
      this.finishClue(null);
      return;
    }
    // Wrong answer on a normal clue: others may try if anyone is left.
    const remaining = this.state.players.filter((pl) => !ac.attemptedBy.includes(pl.id));
    if (remaining.length === 0) {
      this.finishClue(null);
    } else {
      this.setPhase("buzzersOpen");
    }
  }

  private finishClue(winnerId: string | null): void {
    const ac = this.active();
    const clue = this.findClue(ac.clueId);
    const resolution: ClueResolution = {
      clueId: clue.id,
      response: clue.response,
      outcomes: [...ac.outcomes],
      winnerId,
    };
    this.state.activeClue = null;

    if (winnerId && winnerId !== this.state.controlPlayerId) {
      this.state.controlPlayerId = winnerId;
      this.emit("controlChanged", { playerId: winnerId });
    }
    this.record("clueResolved", { clueId: clue.id, winnerId });
    this.emit("clueResolved", resolution);

    if (this.getAvailableClues().length === 0) {
      this.advanceRound();
    } else {
      this.setPhase("selecting");
    }
  }

  private advanceRound(): void {
    const ended = this.state.roundIndex;
    // Mark anything left as used so the board reads as cleared.
    this.currentRound?.categories.forEach((c) => c.clues.forEach((cl) => (cl.used = true)));
    this.record("roundEnded", { roundIndex: ended });
    this.emit("roundEnded", { roundIndex: ended });

    if (ended + 1 < this.state.rounds.length) {
      this.state.roundIndex = ended + 1;
      // Player in last place starts the next round (ties: earliest seat).
      const lowest = this.state.players.reduce((lo, p) => (p.score < lo.score ? p : lo));
      if (lowest.id !== this.state.controlPlayerId) {
        this.state.controlPlayerId = lowest.id;
        this.emit("controlChanged", { playerId: lowest.id });
      }
      this.setPhase("selecting");
      const round = this.state.rounds[this.state.roundIndex]!;
      this.record("roundStarted", { roundIndex: this.state.roundIndex });
      this.emit("roundStarted", { roundIndex: this.state.roundIndex, round: structuredClone(round) });
      return;
    }
    this.startFinal();
  }

  private startFinal(): void {
    this.state.roundIndex = this.state.rounds.length;
    const eligible = this.state.players.filter((p) => p.score > 0);
    if (!this.state.final || eligible.length === 0) {
      this.finishGame();
      return;
    }
    // Reveal order: lowest score first.
    const ordered = [...eligible].sort(
      (a, b) => a.score - b.score || this.seat(a.id) - this.seat(b.id),
    );
    this.state.finalEntries = ordered.map((p) => ({
      playerId: p.id,
      wager: null,
      response: null,
      correct: null,
      revealed: false,
    }));
    this.setPhase("finalWager");
    this.record("finalStarted", { eligible: ordered.map((p) => p.id) });
    this.emit("finalStarted", {
      category: this.state.final.category,
      eligiblePlayerIds: ordered.map((p) => p.id),
    });
  }

  private finishGame(): void {
    this.setPhase("gameOver");
    const standings = this.getStandings();
    const winners = standings.filter((s) => s.rank === 1 && s.score > 0).map((s) => s.playerId);
    this.record("gameOver", { winners });
    this.emit("gameOver", { standings, winners });
  }

  private adjustScore(playerId: string, delta: number): void {
    const p = this.player(playerId);
    p.score += delta;
    this.emit("scoreChanged", { playerId, score: p.score, delta });
  }

  private setPhase(to: Phase): void {
    const from = this.state.phase;
    if (from === to) return;
    this.state.phase = to;
    this.emit("phaseChanged", { from, to });
  }

  private requirePhase(...phases: Phase[]): void {
    if (!phases.includes(this.state.phase)) {
      throw new GameError(
        "WRONG_PHASE",
        `Action requires phase ${phases.map((p) => `"${p}"`).join(" or ")}, but game is in "${this.state.phase}".`,
      );
    }
  }

  private isFinalPhase(): boolean {
    return this.state.roundIndex >= this.state.rounds.length;
  }

  private active(): ActiveClue {
    if (!this.state.activeClue) throw new GameError("WRONG_PHASE", "No clue is in play.");
    return this.state.activeClue;
  }

  private player(playerId: string): Player {
    const p = this.state.players.find((pl) => pl.id === playerId);
    if (!p) throw new GameError("UNKNOWN_PLAYER", `Unknown player "${playerId}".`);
    return p;
  }

  private seat(playerId: string): number {
    return this.state.players.findIndex((p) => p.id === playerId);
  }

  private finalEntry(playerId: string): FinalEntry {
    this.player(playerId);
    const e = this.state.finalEntries.find((fe) => fe.playerId === playerId);
    if (!e) throw new GameError("NOT_ELIGIBLE", `${playerId} is not playing Final Jeopardy.`);
    return e;
  }

  private findClue(clueId: string): Clue {
    for (const r of this.state.rounds) {
      for (const c of r.categories) {
        const clue = c.clues.find((cl) => cl.id === clueId);
        if (clue) return clue;
      }
    }
    throw new GameError("UNKNOWN_CLUE", `Unknown clue "${clueId}".`);
  }

  private record(type: string, detail: Record<string, unknown>): void {
    this.state.history.push({ type, at: this.opts.now(), detail });
  }
}

// ---------------------------------------------------------------------------

function resolveOptions(o: EngineOptions): ResolvedOptions {
  return {
    rng: o.rng ?? Math.random,
    now: o.now ?? Date.now,
    earlyBuzzLockoutMs: o.earlyBuzzLockoutMs ?? 250,
    minDailyDoubleWager: o.minDailyDoubleWager ?? 5,
    answerTolerance: o.answerTolerance ?? 0.2,
    firstControlPlayerId: o.firstControlPlayerId,
  };
}

function createPlayer(p: Readonly<PlayerInput>): Player {
  return {
    id: p.id,
    name: p.name,
    score: p.score ?? 0,
    lockedUntil: 0,
    correct: 0,
    incorrect: 0,
  };
}

function assertValidPlayer(player: Readonly<PlayerInput>, seenIds: ReadonlySet<string>): void {
  if (!player.id || !player.name) {
    throw new GameError("INVALID_PLAYERS", "Every player needs an id and a name.");
  }
  if (seenIds.has(player.id)) {
    throw new GameError("INVALID_PLAYERS", `Duplicate player id "${player.id}".`);
  }
}

function resolveControlPlayerId(
  players: readonly { id: string }[],
  preferredId?: string,
): string {
  const control = preferredId ?? players[0]!.id;
  if (!players.some((p) => p.id === control)) {
    throw new GameError("UNKNOWN_PLAYER", `firstControlPlayerId "${control}" is not a player.`);
  }
  return control;
}

function validatePlayers(players: readonly Readonly<PlayerInput>[]): void {
  if (!Array.isArray(players) || players.length < 1) {
    throw new GameError("INVALID_PLAYERS", "At least one player is required.");
  }
  const ids = new Set<string>();
  for (const p of players) {
    assertValidPlayer(p, ids);
    ids.add(p.id);
  }
}

function assertWager(amount: number, min: number, max: number): void {
  if (!Number.isInteger(amount) || amount < min || amount > max) {
    throw new GameError("INVALID_WAGER", `Wager must be a whole number from ${min} to ${max}.`);
  }
}
