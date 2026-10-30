/**
 * Runs a full simulated game in the terminal: `npm run demo`
 * (No UI — just exercises the engine with bot players.)
 */
import { sampleGame } from "./sampleGame.js";
import { simulateGame } from "./simulation.js";

const seed = Number(process.argv[2] ?? Date.now() % 100000);
const result = simulateGame(
  sampleGame,
  [
    { id: "p1", name: "Alice", knowledge: 0.75, reactionMs: 180, aggression: 0.15 },
    { id: "p2", name: "Bob", knowledge: 0.65, reactionMs: 150, aggression: 0.25 },
    { id: "p3", name: "Carmen", knowledge: 0.7, reactionMs: 200, aggression: 0.1 },
  ],
  { seed },
);

console.log(result.log.join("\n"));
console.log(`\nSeed: ${seed}`);
