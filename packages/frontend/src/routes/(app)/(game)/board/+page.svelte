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

  // Look up the board from state.
  const round = $derived(jeopardyEngine.state?.rounds[0] ?? null);

  const isGridAnimated = !gameSession.isStarted;
  let isGridPulledBack = $state(false);

  function select(category: number, factoid: number) {
    activeClue.selectAt(category, factoid);
    goto(paths.prize(category, factoid));
  }

  $effect(() => {
    if (gameSession.isGameOver) {
      goto(paths.gameOver(), { replaceState: true });
    }
  });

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
  </div>
{/if}

<style>
  .board-screen {
    display: grid;
    position: relative;

    grid-template-rows: 1fr 15cqh;

    gap: 1.5cqh;
    padding: 1.5cqh 1.5cqw 0;

    height: 100%;
  }
</style>
