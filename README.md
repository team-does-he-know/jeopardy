# Jeopardy!

A Jeopardy!-style game built as an npm workspace monorepo. It contains a headless TypeScript game engine for rules and game state, plus a SvelteKit single-page web app for playing through a board.

## Contents

- [Project packages](#project-packages)
- [Requirements and setup](#requirements-and-setup)
- [Run the web app](#run-the-web-app)
- [Test and build](#test-and-build)
- [Web app guide](#web-app-guide)
- [Game engine guide](#game-engine-guide)
- [Project layout](#project-layout)

## Project packages

| Package                                          | Purpose                                                                                                    |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| `packages/game-engine` (`@jeopardy/game-engine`) | Headless TypeScript engine. Owns the game rules, state, scoring, events, and answer judging; it has no UI. |
| `packages/frontend` (`frontend`)                 | SvelteKit single-page app. Presents the game screens and uses the game engine for game behavior.           |

Both packages are npm workspaces. Install dependencies from the repository root so npm can link the local game engine package into the frontend.

## Requirements and setup

Install Node.js (including npm), then open a terminal in the repository root—the folder containing this README and the root `package.json`.

```bash
npm install
```

In PowerShell, if the `npm` command is blocked because script execution is disabled, use the Windows command wrapper instead:

```powershell
npm.cmd install
```

The same workaround applies to the other npm commands below. If `node` or `npm` is not recognized, install Node.js and reopen the terminal.

## Run the web app

From the repository root:

```bash
npm run dev
```

Open the local URL printed by Vite, usually [http://localhost:5173](http://localhost:5173). Keep the terminal running while you play; press **Ctrl+C** to stop the development server.

In PowerShell, use `npm.cmd run dev` if `npm` is blocked by the execution policy.

## Test and build

Run the combined game-engine and frontend tests:

```bash
npm test
```

Check the frontend's Svelte and TypeScript diagnostics:

```bash
npm run check
```

Type-check the game engine:

```bash
npm run check -w @jeopardy/game-engine
```

Build the frontend as a static site:

```bash
npm run build
```

The generated site is written to `packages/frontend/build/`.

Other useful package-specific commands:

```bash
npm test -w @jeopardy/game-engine
npm run demo -w @jeopardy/game-engine
npm test -w frontend
npm run check -w frontend
```

The engine demo runs a simulated game in the terminal. The frontend flow tests do not require a browser.

## LM Studio

> **IMPORTANT:** Get "LM Studio" and not "LM Studio Bionic." Bionic is their new agentic product and not what is needed by the web application.

LM Studio serves as the decision model backend for the web application's command recongition feature via the Recognition SDK. Get LM Studio from their [downloads page](https://lmstudio.ai/download).

### Downloading Clef Flash Pollard

> **NOTE:** The model is hosted on Hugging Face at: https://huggingface.co/PollardWeights/clef-flash-Pollard

> **IMPORTANT:** The model quantization used affects the probability outputs and performance of the model's evaluations.

> **NOTE:** The `IQ2_XXS` quantization, the smallest quantization, had good recognition results while testing.

In LM Studio's "Model Search" modal, search for the `PollardWeights/clef-flash-Pollard` Clef Flash model and download an appropriate model size that can fit in your VRAM / system RAM.

![](./.assets/lm-studio-clef-flash-pollard-model-card.webp)

### Enabling Model Server

In LM Studio's "Model Server" vertical tab, enable the server and then make sure that Cross-Origin Resource Sharing (CORS) is enabled in the server's settings.

![](./.assets/lm-studio-model-server-settings.webp)

### Loading Clef Flash Pollard

> **NOTE:** LM Studio's model loading API does **NOT** provide all the parameters we want to tune.

Run `./scripts/load-clef-flash-pollard.sh` in a terminal to get a mostly preconfigured Clef Flash Pollard loaded into LM Studio.

### Tuning Loaded Clef Flash Pollard

On the right sidebar of the "Model Server" vertical tab, ensure that the following settings are set:

- **CPU Thread Pool Size:** whatever matches the number of cores you have on your system.
- **Max Concurrent Predictions:** preferably 4 for throughput.

![](./.assets/lm-studio-clef-flash-pollard-settings.webp)

## Web app guide

The frontend is a client-rendered SvelteKit app in SPA mode (`ssr = false`) using `adapter-static` and a `200.html` fallback. Its screens provide the presentation and single-player flow; the shared game state and engine provide game behavior.

### Screen flow

| Screen          | Route                          | Behavior                                                                                  |
| --------------- | ------------------------------ | ----------------------------------------------------------------------------------------- |
| Start           | `/`                            | **START** loads `static/data/factoids.json` and selects a random board configuration.     |
| Board           | `/board`                       | Displays a 6-column by 5-row board. Choose a clue by selecting its value.                 |
| Prize interlude | `/prize/:category/:factoid`    | Shows the clue's prize value. Click or press **Space** to skip the timeout.               |
| Answer          | `/answer/:category/:factoid`   | Shows the clue. Mark it right or wrong using the buttons or **Y** / **N**.                |
| Question        | `/question/:category/:factoid` | Shows the formatted response and score change, then returns to the board after a timeout. |

The `:category` and `:factoid` route parameters are zero-based column and row indexes. When all clues have been played, the board shows the final score and a **Play again** button.

The board and player are held in shared state in `packages/frontend/src/lib/game.svelte.ts` and saved in `sessionStorage`. Refreshing or opening a game URL directly restores the current screen. If a URL does not match the saved game state—for example, after using the browser's Back button—the app redirects to the appropriate screen.

### Board data

The sample data is in `packages/frontend/static/data/factoids.json`. Replace it with your own clues. The app accepts either a category pool or a set of ready-made boards.

**Category pool:** the app chooses six categories and five factoids from each:

```json
{
  "categories": [
    {
      "title": "Video Game Pioneers",
      "factoids": [
        {
          "answer": "He invented Duck Hunt.",
          "question": "Who is Gunpei Yokoi?",
          "source": "https://en.wikipedia.org/wiki/Gunpei_Yokoi"
        }
      ]
    }
  ]
}
```

**Ready-made boards:** the app chooses one board and uses its categories and factoids in the supplied order:

```json
{
  "boards": [
    {
      "categories": [
        {
          "title": "Example Category",
          "factoids": [
            {
              "answer": "This is the clue text.",
              "question": "What is an example response?"
            }
          ]
        }
      ]
    }
  ]
}
```

Each factoid uses:

- `answer` — the clue shown on the Answer screen.
- `question` — the response shown on the Question screen, already formatted as a question.
- `source` and `id` — optional metadata.
- `value` — optional prize-value override. By default, the five rows are worth $200, $400, $600, $800, and $1,000.

Categories need at least five factoids to be eligible for a generated board. If your data uses different property names, update the mapping in `packages/frontend/src/lib/data.ts`.

### Display behavior

Every screen is drawn on a fixed 16:9 stage that scales to the viewport and letterboxes when needed. The layout is in `packages/frontend/src/routes/+layout.svelte`; stage dimensions use container query units. The `fitText` action in `packages/frontend/src/lib/fitText.ts` sizes category titles, board values, prizes, clues, and questions to fit their display boxes.

Screen durations, player name, and the data path are configured in `packages/frontend/src/lib/config.ts`.

## Game engine guide

The `@jeopardy/game-engine` package is a rules-and-state library with no rendering or input handling. A frontend, terminal program, server, or other client can call its methods and listen to its typed events. The workspace exports TypeScript source directly, so no separate engine build is needed for the frontend to import it.

### Game behavior

- **Rounds and boards:** Jeopardy! and Double Jeopardy! default clue values are $200–$1,000 and $400–$2,000. Boards can use any number of rounds and any board size.
- **Daily Doubles:** one is placed in the first round and two in later rounds by default. Placement is random, avoids the top row, favors lower rows, and places at most one in a category. The wager minimum is $5; the maximum is the greater of the player's score or the round's top clue value. A clue can be explicitly marked with `dailyDouble: true`.
- **Buzzers:** buzzing before the host opens the buzzers causes a 250 ms lockout. Only one player can hold the buzz at a time, and a player who answered incorrectly cannot buzz again on that clue.
- **Scoring and control:** correct responses add the clue value; incorrect responses subtract it. A correct responder gets control of the next clue. If no one answers correctly, control stays with the current player. The lowest scorer starts each new round.
- **Final Jeopardy:** only players with a score above $0 participate. Wagers range from $0 to the player's score. Responses are revealed from lowest score upward; tied winners are co-winners.
- **Answer judging:** automatic matching ignores case, punctuation, accents, common response prefixes such as “What is” and “Who are,” leading articles, and small typos. Numbers must match exactly. A host can override the automatic judgment.
- **Save and restore:** `getState()` returns plain JSON state, and `JeopardyEngine.fromState()` restores a game from it.
- **Deterministic games:** inject an `rng` (for example, `createRng(seed)`) and `now` function to make games and tests reproducible.

### Basic usage

```ts
import { JeopardyEngine, sampleGame } from "@jeopardy/game-engine";

const game = new JeopardyEngine(sampleGame, [
  { id: "p1", name: "Alice" },
  { id: "p2", name: "Bob" },
  { id: "p3", name: "Carmen" },
]);

game.on("scoreChanged", ({ playerId, score }) => {
  console.log(playerId, score);
});

game.on("dailyDouble", ({ playerId, maxWager }) => {
  console.log("Daily Double!", playerId, maxWager);
});

game.selectClueAt(game.controlPlayerId, 0, 0);
game.openBuzzers();
game.buzz("p2");
game.submitAnswer("p2", "Who is George Washington?");
```

For a normal clue, the host selects a clue, opens the buzzers after reading it, and accepts a buzz and answer. The engine can judge submitted text automatically, or the host can decide with `ruleAnswer(true)` / `ruleAnswer(false)`. Call `timeExpired()` when nobody buzzes or a response times out.

### Game phases

| Phase               | Available actions                                                                                  |
| ------------------- | -------------------------------------------------------------------------------------------------- |
| `selecting`         | `selectClue(playerId, clueId)`, `selectClueAt(playerId, categoryIndex, rowIndex)`, `endRound()`    |
| `reading`           | `openBuzzers()`, `timeExpired()`                                                                   |
| `buzzersOpen`       | `buzz(playerId)`, `timeExpired()`                                                                  |
| `answering`         | `submitAnswer(playerId, text)`, `ruleAnswer(correct)`, `timeExpired()`                             |
| `dailyDoubleWager`  | `placeDailyDoubleWager(playerId, amount)`, `wagerTrueDailyDouble(playerId)`                        |
| `dailyDoubleAnswer` | `submitAnswer(...)`, `ruleAnswer(...)`, `timeExpired()`                                            |
| `finalWager`        | `submitFinalWager(playerId, amount)` for each eligible player                                      |
| `finalAnswer`       | `submitFinalAnswer(playerId, text)` for each player, or `closeFinalAnswers()`                      |
| `finalReveal`       | Optionally call `ruleFinalAnswer(playerId, correct)`, then `revealNextFinal()` or `resolveFinal()` |
| `gameOver`          | Read final results with `getStandings()`                                                           |

Calling an action during the wrong phase throws a `GameError` with a code such as `WRONG_PHASE`, `NOT_IN_CONTROL`, `INVALID_WAGER`, or `CLUE_USED`. `buzz()` does not throw for timing conditions; it returns `false` when the buzz is rejected.

### Events

The engine emits typed events for game-state changes and actions, including:

`phaseChanged`, `clueSelected`, `dailyDouble`, `wagerPlaced`, `buzzersOpened`, `earlyBuzz`, `buzzedIn`, `answerJudged`, `scoreChanged`, `clueResolved`, `controlChanged`, `roundStarted`, `roundEnded`, `finalStarted`, `finalClueRevealed`, `finalRevealed`, and `gameOver`.

Register a handler with `game.on(eventName, handler)`. It returns an unsubscribe function.

### Engine board data

Pass `GameData` to `JeopardyEngine`. Round names, clue values, and the number of Daily Doubles are optional; clues may include alternate accepted responses.

```ts
const data: GameData = {
  rounds: [
    {
      name: "Jeopardy!",
      values: [200, 400, 600, 800, 1000],
      dailyDoubles: 1,
      categories: [
        {
          title: "Science",
          clues: [
            { clue: "H2O is the formula for this.", response: "Water" },
            {
              clue: "The Red Planet.",
              response: "Mars",
              alternates: ["Planet Mars"],
            },
          ],
        },
      ],
    },
  ],
  final: {
    category: "Scientists",
    clue: "This physicist developed the theory of relativity.",
    response: "Albert Einstein",
    alternates: ["Einstein"],
  },
};
```

Each category in a round must contain the same number of clues. The engine also includes `sampleGame` for quick experiments and `createRng(seed)` for seeded randomness.

## Project layout

```text
packages/
  game-engine/
    src/
      JeopardyEngine.ts   Game state machine and rules
      types.ts            Game input, state, and event types
      board.ts            Board validation and Daily Double placement
      answerJudge.ts      Response normalization and fuzzy matching
      events.ts           Typed event emitter
      errors.ts           GameError and error codes
      rng.ts              Seeded random number generator
      simulation.ts       Headless bot-player simulation
      sampleGame.ts       Sample board
      demo.ts             Terminal demo
      index.ts            Public exports
    test/                 Engine tests
  frontend/
    src/
      lib/
        data.ts           Factoid JSON format and random board picker
        flow.ts           Single-player screen flow on the engine
        game.svelte.ts    Shared reactive state, actions, and route guard
        fitText.ts        Text-fitting action
        Podium.svelte     Player podium
        config.ts         App configuration
      routes/              SvelteKit screens and layout
    static/data/
      factoids.json       Sample board data
    test/
      flow.test.ts        Frontend flow tests
```

## AI USAGE

AI was used to implement comments, the readme, and to generate the test data for this game until we use the WIKI DATA.
