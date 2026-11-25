<script lang="ts">
  import { goto } from "$app/navigation";

  import { paths } from "#lib/game/paths.ts";
  import { gameSession } from "#lib/game/session.ts";

  import { jeopardyEngine } from "#lib/services/jeopardy-engine.svelte.ts";

  import { money } from "#lib/util/format.ts";

  const champions = $derived(
    gameSession.isGameOver
      ? gameSession.getStandings().filter((standing) => standing.rank === 1)
      : [],
  );

  function playAgain() {
    gameSession.end();
    goto(paths.start());
  }

  $effect(() => {
    if (gameSession.isStarted && !gameSession.isGameOver) {
      goto(paths.board(), { replaceState: true });
    }
  });
</script>

{#if gameSession.isGameOver}
  <div class="game-over">
    <h2 class="shadowed">
      {champions.length === 1
        ? `${champions[0]?.name} wins!`
        : "It's a tie!"}
    </h2>

    <div class="finals">
      {#each jeopardyEngine.state?.players ?? [] as player (player.id)}
        <div class="final-row">
          <span class="final-name shadowed">{player.name}</span>
          <span class="final shadowed" class:negative={player.score < 0}>
            {money(player.score)}
          </span>
        </div>
      {/each}
    </div>

    <button onclick={playAgain}>Play again</button>
  </div>
{/if}

<style>
  .game-over {
    display: flex;

    flex-direction: column;
    align-items: center;
    justify-content: center;

    gap: 3cqh;

    height: 100%;
    padding-bottom: 12cqh;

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
