<script lang="ts">
  import type { PageProps } from "./$types";

  import { onMount, tick } from "svelte";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";

  import { fitText } from "#lib/fitText.ts";
  import {
    ANSWER_TIME_MS,
    BUZZ_KEYS,
    BUZZ_WINDOW_MS,
  } from "#lib/game/config.ts";
  import { PLAYER_IDS } from "#lib/game/session.ts";
  import {
    answerTimedOut,
    buzz,
    buzzWindowClosed,
    canBuzz,
    game,
    guard,
    paths,
    playerName,
    players,
    revealClue,
    submitAnswer,
  } from "#lib/game/state.svelte.ts";

  import { money } from "#lib/util/format.ts";

  import PlayerPodium from "#lib/components/PlayerPodium.svelte";

  let { params }: PageProps = $props();

  const category = $derived(Number(params.category));
  const factoid = $derived(Number(params.factoid));
  const clue = $derived(
    game.state?.rounds[0]?.categories[category]?.clues[factoid] ?? null,
  );
  const phase = $derived(game.state?.phase ?? null);
  const active = $derived(game.state?.activeClue ?? null);
  const answeringId = $derived(active?.answeringPlayerId ?? null);
  const feedback = $derived(game.lastJudgment);

  let ready = $state(false);
  let leaving = false;
  let response = $state("");
  let input = $state<HTMLInputElement | null>(null);

  onMount(() => {
    if (!guard(page.url.pathname)) return;
    revealClue(); // opens the buzzers (no-op after a refresh)
    ready = true;
  });

  // Timers: a buzz window while buzzers are open, an answer clock once someone buzzes.
  $effect(() => {
    if (!ready || game.judging) return;
    if (phase === "buzzersOpen") {
      const t = setTimeout(buzzWindowClosed, BUZZ_WINDOW_MS);
      return () => clearTimeout(t);
    }
    if (phase === "answering") {
      const t = setTimeout(answerTimedOut, ANSWER_TIME_MS);
      return () => clearTimeout(t);
    }
  });

  // Clue finished (someone was right, both were wrong, or time ran out) -> Question screen.
  $effect(() => {
    if (!ready || leaving || !game.pending) return;
    if (
      phase !== "buzzersOpen" &&
      phase !== "answering" &&
      phase !== "reading"
    ) {
      leaving = true;
      goto(paths.question({ category, factoid }));
    }
  });

  // Put the cursor in the answer box for whoever buzzed in.
  $effect(() => {
    if (answeringId) {
      response = "";
      tick().then(() => input?.focus());
    }
  });

  function onKey(e: KeyboardEvent) {
    if (e.target instanceof HTMLInputElement || e.repeat) return;
    const i = BUZZ_KEYS.indexOf(
      e.key.toLowerCase() as (typeof BUZZ_KEYS)[number],
    );
    if (i < 0) return;
    const id = PLAYER_IDS[i];
    if (id && canBuzz(id)) {
      e.preventDefault(); // don't type the buzz key into the answer box
      buzz(id);
    }
  }

  async function submit(e: SubmitEvent) {
    e.preventDefault();
    if (!answeringId || !response.trim() || game.judging) return;
    await submitAnswer(answeringId, response.trim());
  }

  function statusFor(id: string): string {
    if (answeringId === id) return "Answering…";
    if (active?.attemptedBy.includes(id)) return "Already tried";
    const i = PLAYER_IDS.indexOf(id as (typeof PLAYER_IDS)[number]);
    return phase === "buzzersOpen"
      ? `Buzz: ${BUZZ_KEYS[i]?.toUpperCase()}`
      : "";
  }
</script>

<svelte:window onkeydown={onKey} />

<!-- Answer Display Screen -->
<section class="screen">
  {#if clue}
    <div
      class="clue shadowed"
      use:fitText={{ text: clue.clue, maxRatio: 0.15 }}
    >
      {clue.clue}
    </div>
  {/if}

  <div class="middle">
    {#if answeringId}
      <form class="answer" onsubmit={submit}>
        <label for="response" class="who shadowed"
          >{playerName(answeringId)}, your response:</label
        >
        <div class="row">
          <input
            id="response"
            bind:this={input}
            bind:value={response}
            disabled={game.judging}
            autocomplete="off"
            spellcheck="false"
            placeholder="What is …?"
          />
          <button type="submit" disabled={game.judging || !response.trim()}>
            {game.judging ? "Judging…" : "Answer"}
          </button>
        </div>
        {#key answeringId}
          <div
            class="clock"
            style="animation-duration: {ANSWER_TIME_MS}ms"
            class:paused={game.judging}
          ></div>
        {/key}
      </form>
    {:else if phase === "buzzersOpen"}
      <div class="open">
        {#if feedback && !feedback.correct}
          <p class="feedback wrong shadowed">
            ✗ {playerName(feedback.playerId)}: {feedback.response
              ? `“${feedback.response}”`
              : "out of time"}
            {#if feedback.notAQuestion}<small>(phrase it as a question!)</small
              >{/if}
            · −{money(clue?.value)}
          </p>
        {/if}
        <p class="hint shadowed">
          Buzz in! {BUZZ_KEYS.map((k) => k.toUpperCase()).join(" / ")}
        </p>
        {#key active?.attemptedBy.length}
          <div
            class="clock"
            style="animation-duration: {BUZZ_WINDOW_MS}ms"
          ></div>
        {/key}
      </div>
    {/if}
  </div>

  <div class="podiums">
    {#each players() as p, i (p.id)}
      {@const tried = !!active?.attemptedBy.includes(p.id)}
      <div class="slot">
        <PlayerPodium
          name={p.name}
          score={p.score}
          lit={answeringId === p.id}
          dimmed={tried}
          label={statusFor(p.id)}
        />
        <button
          class="buzz"
          disabled={!canBuzz(p.id)}
          onclick={() => buzz(p.id)}
          aria-label="Buzz in for {p.name} (key {BUZZ_KEYS[i]?.toUpperCase()})"
        >
          BUZZ
        </button>
      </div>
    {/each}
  </div>
</section>

<style>
  .screen {
    height: 100%;
    display: grid;
    grid-template-rows: 1fr auto 21cqh;
    padding: 5cqh 7cqw 2cqh;
    gap: 2cqh;
  }

  .clue {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
    min-height: 0;
    overflow: hidden;
    text-align: center;
    text-transform: uppercase;
    line-height: 1.3;
    font-family: var(--clue);
    font-weight: 700;
    color: var(--white);
    text-shadow: 0.08em 0.08em 0 #000;
  }

  .middle {
    min-height: 13cqh;
    display: grid;
    align-items: center;
  }

  .answer,
  .open {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1.2cqh;
  }

  .who {
    font-family: var(--clue);
    font-size: 2.8cqh;
    color: var(--gold);
  }

  .row {
    display: flex;
    gap: 1cqw;
  }

  .row input {
    width: 52cqw;
    padding: 1.2cqh 1.4cqw;
    font-family: var(--clue);
    font-size: 3.4cqh;
    color: var(--white);
    background: var(--jeopardy-navy);
    border: 0.4cqh solid var(--gold);
    outline: none;
  }

  .row button,
  .buzz {
    padding: 0 2.4cqw;
    font-family: var(--display);
    font-size: 3.2cqh;
    letter-spacing: 0.06em;
    color: var(--jeopardy-navy);
    background: var(--gold);
    border: 0.4cqh solid #000;
    box-shadow: 0.4cqh 0.4cqh 0 #000;
  }

  .row button:disabled,
  .buzz:disabled {
    opacity: 0.45;
    cursor: default;
  }

  .hint {
    margin: 0;
    font-family: var(--display);
    font-size: 4.4cqh;
    letter-spacing: 0.05em;
    color: var(--gold);
  }

  .feedback {
    margin: 0;
    font-family: var(--clue);
    font-size: 2.6cqh;
  }

  .feedback small {
    font-size: 0.85em;
    opacity: 0.85;
  }

  .wrong {
    color: #ffb4b4;
  }

  .clock {
    width: 52cqw;
    height: 0.8cqh;
    background: var(--gold);
    transform-origin: left;
    animation-name: countdown;
    animation-timing-function: linear;
    animation-fill-mode: forwards;
  }

  .clock.paused {
    animation-play-state: paused;
  }

  @keyframes countdown {
    from {
      transform: scaleX(1);
    }
    to {
      transform: scaleX(0);
    }
  }

  .podiums {
    display: flex;
    justify-content: center;
    gap: 14cqw;
    min-height: 0;
  }

  .slot {
    display: grid;
    grid-template-columns: auto auto;
    align-items: center;
    gap: 1.2cqw;
    min-height: 0;
  }

  .buzz {
    height: 7cqh;
  }
</style>
