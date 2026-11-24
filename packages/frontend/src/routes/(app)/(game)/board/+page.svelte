<script lang="ts">
  import { goto } from "$app/navigation";

  import { activeClue } from "#lib/game/clue.svelte.ts";
  import { paths } from "#lib/game/paths.ts";
  import { gameSession } from "#lib/game/session.ts";

  import { jeopardyEngine } from "#lib/services/jeopardy-engine.svelte.ts";

  import { money } from "#lib/util/format.ts";

  import CategoryColumn from "#lib/components/CategoryColumn.svelte";
  import CategoryGrid from "#lib/components/CategoryGrid.svelte";
  import CategoryPrizeBox from "#lib/components/CategoryPrizeBox.svelte";
  import CategoryTitleBox from "#lib/components/CategoryTitleBox.svelte";
  import PlayerPodiums from "#lib/components/PlayerPodiums.svelte";

  // Look up the board and the players from state.
  const round = $derived(jeopardyEngine.state?.rounds[0] ?? null);
  const over = $derived(gameSession.isGameOver());
  const champions = $derived(
    over
      ? gameSession.getStandings().filter((standing) => standing.rank === 1)
      : [],
  );

  let isGridAnimated = $state(true);
  let isGridPulledBack = $state(false);

  function playAgain() {
    gameSession.end();
    goto(paths.start());
  }

  function select(category: number, factoid: number) {
    activeClue.selectAt(category, factoid);
    goto(paths.prize(category, factoid));
  }

  $effect(() => {
    if (!isGridAnimated || isGridPulledBack) {
      return;
    }

    const timeout = setTimeout(() => {
      isGridPulledBack = true;
    }, 500);

    return () => clearTimeout(timeout);
  });
</script>

{#if round}
  <div class="board-screen">
    <CategoryGrid animate={isGridAnimated} pullBack={isGridPulledBack}>
      {#each round.categories as category (category.title)}
        <CategoryColumn>
          <CategoryTitleBox>{category.title}</CategoryTitleBox>

          {#each category.clues as clue (clue.id)}
            <CategoryPrizeBox disabled={clue.used}>
              {money(clue.value)}
            </CategoryPrizeBox>
          {/each}
        </CategoryColumn>
      {/each}
    </CategoryGrid>

    {#if over}
      <div class="game-over" role="dialog" aria-label="Game over">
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
  </div>
{/if}

<PlayerPodiums />

<style>
  .board-screen {
    display: grid;
    position: relative;

    grid-template-rows: 1fr 15cqh;

    gap: 1.5cqh;
    padding: 1.5cqh 1.5cqw 0;

    height: 100%;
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
