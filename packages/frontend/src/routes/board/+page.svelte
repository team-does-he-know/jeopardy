<script lang="ts">
  import { onMount } from "svelte";

  import { goto } from "$app/navigation";
  import { page } from "$app/state";

  import { money } from "#lib/format.ts";
  import {
    game,
    guard,
    paths,
    pickClue,
    players,
    playerName,
    isGameOver,
    winners,
    quitGame,
  } from "#lib/game.svelte.ts";

  import PlayerPodium from "#lib/components/PlayerPodium.svelte";

  // Look up the board and the players from state.
  const round = $derived(game.state?.rounds[0] ?? null);
  const controlId = $derived(game.state?.controlPlayerId ?? null);
  const over = $derived(isGameOver());
  const champions = $derived(over ? winners() : []);

  onMount(() => {
    guard(page.url.pathname);
  });

  function select(category: number, factoid: number) {
    pickClue(category, factoid);
    goto(paths.prize({ category, factoid }));
  }

  function playAgain() {
    quitGame();
    goto(paths.start());
  }
</script>

{#if round}
  <section class="screen">
    <div
      class="board"
      style="--cols: {round.categories.length}; --rows: {round.categories[0]
        ?.clues.length ?? 5}"
    >
      {#each round.categories as category, c (c)}
        <div
          class="cell category shadowed"
          style="grid-column: {c + 1}; grid-row: 1"
        >
          <span
            class="fit"
            use:fitText={{ text: category.title, maxRatio: 0.34 }}
            >{category.title}</span
          >
        </div>
        {#each category.clues as clue, r (clue.id)}
          <button
            class="cell value shadowed"
            style="grid-column: {c + 1}; grid-row: {r + 2}"
            disabled={clue.used || over}
            aria-label={clue.used
              ? `${category.title}, played`
              : `${category.title} for ${money(clue.value)}`}
            onclick={() => select(c, r)}
          >
            {#if !clue.used}
              <span
                class="fit"
                use:fitText={{ text: clue.value, maxRatio: 0.7 }}
                >{money(clue.value)}</span
              >
            {/if}
          </button>
        {/each}
      {/each}
    </div>

    <div class="podium-row">
      {#each players() as p (p.id)}
        <PlayerPodium
          name={p.name}
          score={p.score}
          lit={!over && p.id === controlId}
          label={!over && p.id === controlId ? "Your pick" : ""}
        />
      {/each}
    </div>

    {#if over}
      <div class="game-over" role="dialog" aria-label="Game over">
        <h2 class="shadowed">
          {champions.length === 1
            ? `${champions[0]?.name} wins!`
            : "It's a tie!"}
        </h2>
        <div class="finals">
          {#each players() as p (p.id)}
            <div class="final-row">
              <span class="final-name shadowed">{p.name}</span>
              <span class="final shadowed" class:negative={p.score < 0}
                >{money(p.score)}</span
              >
            </div>
          {/each}
        </div>
        <button onclick={playAgain}>Play again</button>
      </div>
    {:else if controlId}
      <p class="turn shadowed">{playerName(controlId)}, pick a clue</p>
    {/if}
  </section>
{/if}

<style>
  .screen {
    position: relative;
    height: 100%;
    display: grid;
    grid-template-rows: 1fr 17cqh;
    padding: 1.5cqh 1.5cqw 0;
    gap: 1.5cqh;
  }

  .board {
    display: grid;
    grid-template-columns: repeat(var(--cols), 1fr);
    grid-template-rows: 1.25fr repeat(var(--rows), 1fr);
    gap: 0.6cqh;
    padding: 0.6cqh;
    background: #000;
    min-height: 0;
  }

  .cell {
    position: relative;
    min-width: 0;
    min-height: 0;
    padding: 0.8cqh 0.6cqw;
    background: var(--jeopardy-blue);
    border: none;
    display: grid;
    place-items: center;
  }

  .fit {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
    text-align: center;
    line-height: 1.05;
    overflow: hidden;
    /* Never split a word; fitText shrinks the font until long words fit. */
    overflow-wrap: normal;
    word-break: normal;
    hyphens: none;
  }

  .category {
    color: var(--white);
    text-transform: uppercase;
    letter-spacing: 0.02em;
  }

  .category .fit {
    font-family: var(--display);
  }

  .value {
    color: var(--gold-deep);
    font-family: var(--display);
    transition: background 80ms ease;
  }

  .value .fit {
    white-space: nowrap;
  }

  .value:hover:not(:disabled),
  .value:focus-visible {
    background: #2a30ff;
    outline: none;
  }

  .value:disabled {
    cursor: default;
  }

  .podium-row {
    display: flex;
    justify-content: center;
    gap: 6cqw;
    align-items: flex-end;
    min-height: 0;
  }

  .game-over {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3cqh;
    background: rgb(0 5 105 / 0.88);
  }

  .game-over h2 {
    margin: 0;
    font-weight: 400;
    font-size: 8cqh;
    letter-spacing: 0.04em;
  }

  .finals {
    display: flex;
    gap: 8cqw;
  }

  .final-row {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1cqh;
  }

  .final-name {
    font-family: var(--clue);
    font-size: 4cqh;
  }

  .final {
    margin: 0;
    font-size: 12cqh;
    color: var(--gold);
  }

  .turn {
    position: absolute;
    left: 2cqw;
    bottom: 2cqh;
    margin: 0;
    font-family: var(--clue);
    font-size: 2.6cqh;
    color: var(--gold);
  }

  .final.negative {
    color: var(--wrong);
  }

  .game-over button {
    padding: 1.6cqh 5cqw;
    font-size: 4.5cqh;
    letter-spacing: 0.08em;
    color: var(--jeopardy-navy);
    background: var(--gold);
    border: 0.5cqh solid #000;
    box-shadow: 0.6cqh 0.6cqh 0 #000;
  }
</style>
