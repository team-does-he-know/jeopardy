<script lang="ts">
  import type { PageProps } from "./$types";

  import { onMount } from "svelte";

  import { goto } from "$app/navigation";
  import { page } from "$app/state";

  import { fitText } from "#lib/fitText.ts";
  import { QUESTION_DISPLAY_MS } from "#lib/game/config.ts";
  import {
    game,
    guard,
    finishQuestion,
    paths,
    playerName,
  } from "#lib/game/state.svelte.ts";

  import { money } from "#lib/util/format.ts";

  let { params }: PageProps = $props();

  const category = $derived(Number(params.category));
  const factoid = $derived(Number(params.factoid));
  const clue = $derived(game.state?.rounds[0]?.categories[category]?.clues[factoid] ?? null);
  const attempts = $derived(game.attempts);

  let advanced = false;

  // After timeout -> back to the board.
  function next() {
    if (advanced) return;
    advanced = true;
    finishQuestion();
    goto(paths.board());
  }

  onMount(() => {
    if (!guard(page.url.pathname)) return;
    const timer = setTimeout(next, QUESTION_DISPLAY_MS);
    return () => clearTimeout(timer);
  });
</script>

<svelte:window onkeydown={(e) => (e.key === ' ' || e.key === 'Enter') && next()} />

<!-- Question Display Screen: the JSON already has the question pre-formatted. -->
<button class="screen" onclick={next} aria-label="Back to the board">
  {#if clue}
    <span class="question" use:fitText={{ text: clue.response, maxRatio: 0.2 }}>{clue.response}</span>
  {/if}
  <span class="results">
    {#each attempts as a, i (i)}
      <span class="delta shadowed" class:gain={a.correct} class:loss={!a.correct}>
        {a.correct ? '✓' : '✗'} {playerName(a.playerId)}
        {a.correct ? '+' : ''}{money(a.delta)}
        <small>{a.response ? `“${a.response}”` : 'out of time'}</small>
      </span>
    {:else}
      <span class="delta shadowed nobody">Nobody buzzed in</span>
    {/each}
  </span>
</button>

<style>
  .screen {
    width: 100%;
    height: 100%;
    padding: 10cqh 9cqw 6cqh;
    display: grid;
    grid-template-rows: 1fr auto;
    gap: 2cqh;
    background: none;
    border: none;
    cursor: default;
  }

  .question {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
    min-height: 0;
    overflow: hidden;
    text-align: center;
    line-height: 1.2;
    font-family: var(--clue);
    font-weight: 700;
    color: var(--white);
    text-shadow: 0.08em 0.08em 0 #000;
  }

  .results {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1cqh;
  }

  .delta small {
    font-family: var(--clue);
    font-size: 0.45em;
    opacity: 0.85;
    margin-left: 1cqw;
  }

  .nobody {
    opacity: 0.8;
  }

  .delta {
    justify-self: center;
    font-family: var(--display);
    font-size: 5cqh;
    animation: rise 500ms ease-out both;
  }

  .gain {
    color: var(--gold);
  }

  .loss {
    color: var(--wrong);
  }

  @keyframes rise {
    from {
      transform: translateY(3cqh);
      opacity: 0;
    }
    to {
      transform: none;
      opacity: 1;
    }
  }
</style>
