import { test } from "node:test";
import assert from "node:assert/strict";
import {
  JeopardyEngine,
  GameError,
  createRng,
  isCorrectResponse,
  sampleGame,
  simulateGame,
  type GameData,
} from "../src/index.js";

const players = [
  { id: "a", name: "Alice" },
  { id: "b", name: "Bob" },
  { id: "c", name: "Carmen" },
];

/** Tiny 2x2 board with a fixed Daily Double for deterministic tests. */
const tiny: GameData = {
  rounds: [
    {
      categories: [
        { title: "Cat A", clues: [{ clue: "a1", response: "Apple" }, { clue: "a2", response: "Banana", dailyDouble: true }] },
        { title: "Cat B", clues: [{ clue: "b1", response: "Carrot" }, { clue: "b2", response: "Date" }] },
      ],
    },
  ],
  final: { category: "Fruit", clue: "Red fruit", response: "Cherry" },
};

function make(data = tiny) {
  let t = 0;
  const clock = { advance: (ms: number) => (t += ms) };
  const engine = new JeopardyEngine(data, players, { rng: createRng(7), now: () => t });
  return { engine, clock };
}

test("answer judging normalizes and tolerates typos", () => {
  assert.ok(isCorrectResponse("What is Paris?", "Paris"));
  assert.ok(isCorrectResponse("who is george washingtin", "George Washington"));
  assert.ok(isCorrectResponse("the Beatles", "Beatles"));
  assert.ok(isCorrectResponse("FDR", "Franklin D. Roosevelt", ["FDR"]));
  assert.ok(!isCorrectResponse("London", "Paris"));
  assert.ok(!isCorrectResponse("1777", "1776"));
  assert.ok(!isCorrectResponse("", "Paris"));
});

test("normal clue: buzz, wrong answer, rebound, correct answer, control passes", () => {
  const { engine, clock } = make();
  engine.selectClue("a", "r0c0q0");
  assert.equal(engine.phase, "reading");
  engine.openBuzzers();
  clock.advance(100);
  assert.equal(engine.buzz("b"), true);
  assert.equal(engine.buzz("c"), false, "only one player can hold the buzz");
  assert.equal(engine.submitAnswer("b", "What is Pear?"), false);
  assert.equal(engine.getPlayer("b").score, -200);
  assert.equal(engine.phase, "buzzersOpen");
  assert.equal(engine.buzz("b"), false, "cannot buzz twice on the same clue");
  assert.equal(engine.buzz("c"), true);
  assert.equal(engine.submitAnswer("c", "what is an apple"), true);
  assert.equal(engine.getPlayer("c").score, 200);
  assert.equal(engine.controlPlayerId, "c");
  assert.equal(engine.phase, "selecting");
});

test("only the controlling player may select", () => {
  const { engine } = make();
  assert.throws(() => engine.selectClue("b", "r0c0q0"), (e: unknown) => e instanceof GameError && e.code === "NOT_IN_CONTROL");
});

test("early buzz locks the player out", () => {
  const { engine, clock } = make();
  engine.selectClue("a", "r0c0q0");
  assert.equal(engine.buzz("a"), false);
  engine.openBuzzers();
  assert.equal(engine.buzz("a"), false, "still locked out");
  clock.advance(300);
  assert.equal(engine.buzz("a"), true);
});

test("nobody buzzes: clue ends, control stays", () => {
  const { engine } = make();
  engine.selectClue("a", "r0c0q0");
  engine.openBuzzers();
  engine.timeExpired();
  assert.equal(engine.phase, "selecting");
  assert.equal(engine.controlPlayerId, "a");
  assert.ok(engine.getClue("r0c0q0").used);
});

test("all players wrong ends the clue", () => {
  const { engine } = make();
  engine.selectClue("a", "r0c0q0");
  engine.openBuzzers();
  for (const id of ["a", "b", "c"]) {
    engine.buzz(id);
    engine.ruleAnswer(false);
  }
  assert.equal(engine.phase, "selecting");
  assert.deepEqual(engine.players.map((p) => p.score), [-200, -200, -200]);
});

test("Daily Double wager limits and scoring", () => {
  const { engine } = make();
  const dd: string[] = [];
  engine.on("dailyDouble", ({ clue }) => dd.push(clue.id));
  engine.selectClue("a", "r0c0q1");
  assert.deepEqual(dd, ["r0c0q1"]);
  assert.equal(engine.phase, "dailyDoubleWager");
  // Score 0 -> max is the top clue value on the board (400).
  assert.deepEqual(engine.getDailyDoubleLimits("a"), { min: 5, max: 400 });
  assert.throws(() => engine.placeDailyDoubleWager("a", 401), GameError);
  assert.throws(() => engine.placeDailyDoubleWager("b", 100), GameError);
  engine.placeDailyDoubleWager("a", 300);
  assert.equal(engine.buzz("b"), false, "no buzzing on a Daily Double");
  engine.submitAnswer("a", "banana");
  assert.equal(engine.getPlayer("a").score, 300);
});

test("full game through Final Jeopardy", () => {
  const { engine } = make();
  const events: string[] = [];
  engine.on("finalStarted", () => events.push("final"));
  engine.on("gameOver", ({ winners }) => events.push(`winner:${winners.join(",")}`));

  // a takes c0q0 (+200)
  engine.selectClue("a", "r0c0q0");
  engine.openBuzzers();
  engine.buzz("a");
  engine.ruleAnswer(true);
  // a takes the DD (+400)
  engine.selectClue("a", "r0c0q1");
  engine.wagerTrueDailyDouble("a");
  engine.ruleAnswer(true);
  // b takes c1q0 (+200)
  engine.selectClue("a", "r0c1q0");
  engine.openBuzzers();
  engine.buzz("b");
  engine.ruleAnswer(true);
  // nobody gets the last one
  engine.selectClue("b", "r0c1q1");
  engine.openBuzzers();
  engine.timeExpired();

  assert.equal(engine.phase, "finalWager");
  assert.deepEqual(engine.getFinalPlayerIds(), ["b", "a"], "c has $0 and sits out; lowest revealed first");
  assert.throws(() => engine.submitFinalWager("c", 0), (e: unknown) => e instanceof GameError && e.code === "NOT_ELIGIBLE");
  assert.throws(() => engine.submitFinalWager("b", 201), GameError);
  engine.submitFinalWager("a", 0);
  engine.submitFinalWager("b", 200);
  assert.equal(engine.phase, "finalAnswer");
  engine.submitFinalAnswer("b", "What is a cherry?");
  engine.submitFinalAnswer("a", "strawberry");
  assert.equal(engine.phase, "finalReveal");

  const standings = engine.resolveFinal();
  assert.equal(engine.phase, "gameOver");
  assert.deepEqual(
    standings.map((s) => [s.playerId, s.score]),
    [["a", 600], ["b", 400], ["c", 0]],
  );
  assert.deepEqual(events, ["final", "winner:a"]);
});

test("state round-trips through JSON", () => {
  const { engine } = make();
  engine.selectClue("a", "r0c0q0");
  const json = JSON.stringify(engine.getState());
  const restored = JeopardyEngine.fromState(JSON.parse(json));
  assert.equal(restored.phase, "reading");
  restored.openBuzzers();
  assert.equal(restored.buzz("b"), true);
  restored.ruleAnswer(true);
  assert.equal(restored.getPlayer("b").score, 200);
});

test("Double Jeopardy starts with the lowest scorer, values are doubled, 2 Daily Doubles", () => {
  const engine = new JeopardyEngine(sampleGame, players, { rng: createRng(3) });
  const r1 = engine.currentRound!;
  assert.equal(r1.categories.flatMap((c) => c.clues).filter((c) => c.dailyDouble).length, 1);
  // Give b a lead, then end the round early.
  engine.selectClueAt("a", 0, 0);
  engine.openBuzzers();
  engine.buzz("b");
  engine.ruleAnswer(true);
  engine.endRound();
  const r2 = engine.currentRound!;
  assert.equal(r2.name, "Double Jeopardy!");
  assert.deepEqual(r2.categories[0]!.clues.map((c) => c.value), [400, 800, 1200, 1600, 2000]);
  assert.equal(r2.categories.flatMap((c) => c.clues).filter((c) => c.dailyDouble).length, 2);
  assert.equal(engine.controlPlayerId, "a", "a and c are tied at 0; earliest seat");
});

test("board validation rejects ragged categories", () => {
  assert.throws(
    () =>
      new JeopardyEngine(
        { rounds: [{ categories: [{ title: "X", clues: [{ clue: "q", response: "r" }] }, { title: "Y", clues: [] }] }] },
        players,
      ),
    (e: unknown) => e instanceof GameError && e.code === "INVALID_BOARD",
  );
});

test("simulated games always finish", () => {
  for (let seed = 1; seed <= 50; seed++) {
    const r = simulateGame(
      sampleGame,
      [
        { id: "a", name: "A", knowledge: 0.7, reactionMs: 180 },
        { id: "b", name: "B", knowledge: 0.6, reactionMs: 160, aggression: 0.3 },
        { id: "c", name: "C", knowledge: 0.5, reactionMs: 200 },
      ],
      { seed },
    );
    assert.equal(r.engine.phase, "gameOver");
  }
});

test("onAny receives all events and works on restored engines", () => {
  const engine = new JeopardyEngine(tiny, players);
  const seen: string[] = [];
  const off = engine.onAny((event) => seen.push(event));

  engine.selectClueAt("a", 0, 0);
  assert.ok(seen.includes("clueSelected"));
  assert.ok(seen.includes("phaseChanged"));

  const countBeforeOff = seen.length;
  off();
  engine.openBuzzers();
  assert.equal(seen.length, countBeforeOff);

  const restored = JeopardyEngine.fromState(engine.getState());
  const restoredSeen: string[] = [];
  restored.onAny((event) => restoredSeen.push(event));
  restored.buzz("b");
  assert.ok(restoredSeen.includes("buzzedIn"));
  assert.ok(restoredSeen.includes("phaseChanged"));
});

test("lobby phase: starts empty, manages players, and starts game", () => {
  const defaultEngine = new JeopardyEngine(tiny);
  assert.equal(defaultEngine.phase, "lobby");
  assert.equal(defaultEngine.players.length, 0);
  assert.equal(defaultEngine.controlPlayerId, null);

  const emptyEngine = new JeopardyEngine(tiny, [], { rng: createRng(7) });
  assert.equal(emptyEngine.phase, "lobby");
  assert.equal(emptyEngine.players.length, 0);
  assert.equal(emptyEngine.controlPlayerId, null);
  assert.throws(
    () => emptyEngine.start(),
    (e: unknown) => e instanceof GameError && e.code === "INVALID_PLAYERS",
  );
  assert.throws(
    () => emptyEngine.selectClue("a", "r0c0q0"),
    (e: unknown) => e instanceof GameError && e.code === "WRONG_PHASE",
  );

  const addedIds: string[] = [];
  const removedIds: string[] = [];
  const anyEvents: string[] = [];
  emptyEngine.on("playerAdded", ({ player }) => addedIds.push(player.id));
  emptyEngine.on("playerRemoved", ({ playerId }) => removedIds.push(playerId));
  emptyEngine.onAny((event) => anyEvents.push(event));

  assert.throws(
    () => emptyEngine.addPlayer({ id: "", name: "Alice" }),
    (e: unknown) => e instanceof GameError && e.code === "INVALID_PLAYERS",
  );
  assert.throws(
    () => emptyEngine.addPlayer({ id: "a", name: "" }),
    (e: unknown) => e instanceof GameError && e.code === "INVALID_PLAYERS",
  );

  const alice = emptyEngine.addPlayer({ id: "a", name: "Alice" });
  assert.equal(alice.id, "a");
  assert.equal(alice.score, 0);
  emptyEngine.addPlayer({ id: "b", name: "Bob", score: 100 });
  assert.throws(
    () => emptyEngine.addPlayer({ id: "a", name: "Duplicate" }),
    (e: unknown) => e instanceof GameError && e.code === "INVALID_PLAYERS",
  );
  assert.deepEqual(addedIds, ["a", "b"]);
  assert.deepEqual(
    emptyEngine.players.map((p) => p.id),
    ["a", "b"],
  );

  assert.throws(
    () => emptyEngine.removePlayer("missing"),
    (e: unknown) => e instanceof GameError && e.code === "UNKNOWN_PLAYER",
  );
  emptyEngine.removePlayer("a");
  assert.deepEqual(removedIds, ["a"]);
  assert.deepEqual(
    emptyEngine.players.map((p) => p.id),
    ["b"],
  );
  assert.ok(anyEvents.includes("playerAdded"));
  assert.ok(anyEvents.includes("playerRemoved"));

  emptyEngine.addPlayer({ id: "c", name: "Carmen" });

  assert.throws(
    () => emptyEngine.start("missing"),
    (e: unknown) => e instanceof GameError && e.code === "UNKNOWN_PLAYER",
  );

  const lifecycle: string[] = [];
  emptyEngine.on("phaseChanged", ({ from, to }) => lifecycle.push(`phase:${from}->${to}`));
  emptyEngine.on("controlChanged", ({ playerId }) => lifecycle.push(`control:${playerId}`));
  emptyEngine.on("gameStarted", ({ players: ids, controlPlayerId }) =>
    lifecycle.push(`started:${ids.join(",")}:${controlPlayerId}`),
  );

  emptyEngine.start("c");
  assert.equal(emptyEngine.phase, "selecting");
  assert.equal(emptyEngine.controlPlayerId, "c");
  assert.deepEqual(lifecycle, ["phase:lobby->selecting", "control:c", "started:b,c:c"]);

  assert.throws(
    () => emptyEngine.addPlayer({ id: "d", name: "Dan" }),
    (e: unknown) => e instanceof GameError && e.code === "WRONG_PHASE",
  );
  assert.throws(
    () => emptyEngine.removePlayer("b"),
    (e: unknown) => e instanceof GameError && e.code === "WRONG_PHASE",
  );
  assert.throws(
    () => emptyEngine.start(),
    (e: unknown) => e instanceof GameError && e.code === "WRONG_PHASE",
  );

  emptyEngine.selectClueAt("c", 0, 0);
  assert.equal(emptyEngine.phase, "reading");

  // Constructor options.firstControlPlayerId also applies when starting from lobby.
  const optedEngine = new JeopardyEngine(tiny, [], { firstControlPlayerId: "b" });
  optedEngine.addPlayer({ id: "a", name: "Alice" });
  optedEngine.addPlayer({ id: "b", name: "Bob" });
  optedEngine.start();
  assert.equal(optedEngine.controlPlayerId, "b");
});

test("lobby snapshot round-trips through JSON and can still add players and start", () => {
  const engine = new JeopardyEngine(tiny, [], { rng: createRng(7) });
  engine.addPlayer({ id: "a", name: "Alice" });

  const json = JSON.stringify(engine.getState());
  const restored = JeopardyEngine.fromState(JSON.parse(json));
  assert.equal(restored.phase, "lobby");
  assert.equal(restored.controlPlayerId, null);

  restored.addPlayer({ id: "b", name: "Bob" });
  restored.start();
  assert.equal(restored.phase, "selecting");
  assert.equal(restored.controlPlayerId, "a");
  restored.selectClueAt("a", 0, 0);
  assert.equal(restored.phase, "reading");
});
