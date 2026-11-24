/**
 * Headless simulation: plays a full game with computer-controlled contestants.
 * Useful for testing the engine, balancing boards, or demoing without a UI.
 */
import { JeopardyEngine } from "./JeopardyEngine.js";
import { createRng } from "./rng.js";
import type { GameData, Standing } from "./types.js";

export interface BotProfile {
  id: string;
  name: string;
  /** Probability of knowing the correct response (0..1). */
  knowledge: number;
  /** Average buzzer reaction time in ms. */
  reactionMs: number;
  /** Probability of buzzing in on a clue they're unsure about (0..1). */
  aggression?: number;
}

export interface SimulationResult {
  standings: Standing[];
  winners: string[];
  log: string[];
  engine: JeopardyEngine;
}

export function simulateGame(
  data: GameData,
  bots: BotProfile[],
  options: { seed?: number } = {},
): SimulationResult {
  const rng = createRng(options.seed ?? 1);
  let clock = 0;
  const now = () => clock;
  const log: string[] = [];
  const engine = new JeopardyEngine(
    data,
    bots.map((b) => ({ id: b.id, name: b.name })),
    { rng, now },
  );
  const bot = (id: string) => bots.find((b) => b.id === id)!;
  const name = (id: string) => bot(id).name;

  engine.on("roundStarted", ({ round }) => log.push(`=== ${round.name} ===`));
  engine.on("dailyDouble", ({ playerId }) => log.push(`  DAILY DOUBLE for ${name(playerId)}!`));
  engine.on("answerJudged", ({ playerId, correct, delta }) =>
    log.push(`  ${name(playerId)} ${correct ? "correct" : "wrong"} (${delta >= 0 ? "+" : ""}${delta})`),
  );
  engine.on("finalStarted", ({ category }) => log.push(`=== Final Jeopardy: ${category} ===`));
  engine.on("finalRevealed", ({ entry, score }) =>
    log.push(
      `  ${name(entry.playerId)} wagered ${entry.wager}, ${entry.correct ? "correct" : "wrong"} -> ${score}`,
    ),
  );

  log.push(`=== ${engine.currentRound!.name} ===`);

  // Track who "knows" the current clue so wrong guesses are consistent.
  let knows = new Map<string, boolean>();

  while (!engine.isGameOver()) {
    clock += 1000;
    switch (engine.phase) {
      case "selecting": {
        const options = engine.getAvailableClues();
        // Bots work top-down through a random category.
        const cats = [...new Set(options.map((c) => c.categoryIndex))];
        const cat = cats[Math.floor(rng() * cats.length)]!;
        const pick = options.filter((c) => c.categoryIndex === cat).sort((a, b) => a.rowIndex - b.rowIndex)[0]!;
        const clue = engine.selectClue(engine.controlPlayerId!, pick.id);
        log.push(`${name(engine.controlPlayerId!)}: "${engine.currentRound!.categories[cat]!.title}" for ${clue.value}`);
        knows = new Map(bots.map((b) => [b.id, rng() < b.knowledge]));
        break;
      }
      case "dailyDoubleWager": {
        const id = engine.controlPlayerId!;
        const { min, max } = engine.getDailyDoubleLimits(id);
        const fraction = knows.get(id) ? 0.6 : 0.3;
        engine.placeDailyDoubleWager(id, clamp(Math.round((max * fraction) / 100) * 100, min, max));
        break;
      }
      case "dailyDoubleAnswer":
        engine.ruleAnswer(knows.get(engine.controlPlayerId!)!);
        break;
      case "reading":
        engine.openBuzzers();
        break;
      case "buzzersOpen": {
        // Each eligible bot decides to buzz and gets a reaction time; fastest wins.
        const attempts = bots
          .filter((b) => engine.canBuzz(b.id))
          .filter((b) => knows.get(b.id) || rng() < (b.aggression ?? 0.1))
          .map((b) => ({ id: b.id, t: b.reactionMs * (0.6 + rng() * 0.8) }))
          .sort((a, b) => a.t - b.t);
        if (attempts.length === 0) {
          log.push("  Nobody buzzed in.");
          engine.timeExpired();
        } else {
          clock += Math.round(attempts[0]!.t);
          engine.buzz(attempts[0]!.id);
        }
        break;
      }
      case "answering":
        engine.ruleAnswer(knows.get(engine.answeringPlayerId!)!);
        break;
      case "finalWager":
        for (const id of engine.getFinalPlayerIds()) {
          engine.submitFinalWager(id, finalWager(engine, id));
        }
        break;
      case "finalAnswer":
        for (const id of engine.getFinalPlayerIds()) {
          const b = bot(id);
          const f = engine.getState().final!;
          engine.submitFinalAnswer(id, rng() < b.knowledge ? f.response : "I don't know");
        }
        break;
      case "finalReveal":
        engine.resolveFinal();
        break;
    }
  }

  const standings = engine.getStandings();
  const winners = standings.filter((s) => s.rank === 1 && s.score > 0).map((s) => s.playerId);
  log.push(`=== Game over === ${standings.map((s) => `${s.name}: ${s.score}`).join(", ")}`);
  return { standings, winners, log, engine };
}

/** Classic wagering: leader covers 2x second place +1; others bet to catch up. */
function finalWager(engine: JeopardyEngine, playerId: string): number {
  const ids = engine.getFinalPlayerIds();
  const scores = ids.map((id) => engine.getPlayer(id).score).sort((a, b) => b - a);
  const mine = engine.getPlayer(playerId).score;
  const { max } = engine.getFinalWagerLimits(playerId);
  const leader = scores[0]!;
  const second = scores[1] ?? 0;
  if (mine === leader) return clamp(second * 2 - mine + 1, 0, max);
  return clamp(leader - mine + 1, 0, max);
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}
