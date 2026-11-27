<script lang="ts">
  import { onDestroy } from "svelte";

  import { goto } from "$app/navigation";

  import { activeClue } from "#lib/game/clue.svelte.ts";
  import { onBoardScreenIntents } from "#lib/game/intents.ts";
  import { paths } from "#lib/game/paths.ts";
  import { gameSession } from "#lib/game/session.ts";

  import { audio } from "#lib/services/audio.ts";

  import { money } from "#lib/util/format.ts";

  import BoardScreenBackground from "#lib/components/BoardScreenBackground.svelte";
  import CategoryColumn from "#lib/components/CategoryColumn.svelte";
  import CategoryGrid from "#lib/components/CategoryGrid.svelte";
  import CategoryPrizeBox from "#lib/components/CategoryPrizeBox.svelte";
  import CategoryTitleBox from "#lib/components/CategoryTitleBox.svelte";

  const isGridAnimated = !gameSession.isStarted;

  const round = $derived(gameSession.currentRound);

  function handleIntroEnd(): void {
    audio.boardFill.play();
  }

  function handleSelectEnd(): void {
    const { current: clue } = activeClue;

    if (clue) {
      goto(paths.prize(clue.categoryIndex, clue.rowIndex));
    }
  }

  function startGame(): void {
    if (!gameSession.isStarted) {
      gameSession.start();
    }
  }

  onDestroy(() => {
    audio.boardFill.stop();
  });

  onBoardScreenIntents(
    () => (gameSession.isStarted && !activeClue.current ? round : null),
    (intent) => {
      switch (intent.type) {
        case "selectClue":
          if (gameSession.controlPlayerId === intent.voicePrintIdentifier) {
            activeClue.selectAt(intent.categoryIndex, intent.rowIndex);
          }

          break;
      }
    },
  );
</script>

{#if round}
  <div class="board-screen">
    <BoardScreenBackground animate />

    <CategoryGrid
      animate={isGridAnimated}
      onIntroEnd={handleIntroEnd}
      onPullBackEnd={startGame}
    >
      {#each round.categories as category (category.title)}
        <CategoryColumn>
          <CategoryTitleBox>{category.title}</CategoryTitleBox>

          {#each category.clues as clue (clue.id)}
            {@const isReturning = activeClue.lastId === clue.id}
            {@const isSelected = activeClue.current?.id === clue.id}

            <CategoryPrizeBox
              disabled={clue.used && !isSelected}
              onSelectEnd={handleSelectEnd}
              {isReturning}
              {isSelected}
              animate
            >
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
    position: relative;

    padding: 1.5cqh 1.5cqw 16.5cqh;

    height: 100%;

    & :global(.category-box.selected) {
      view-transition-name: selected-prize;
    }
  }

  :global(
    :root:active-view-transition-type(from-question):active-view-transition-type(
      to-board
    )
  ) {
    & :global(.category-box.returning) {
      view-transition-name: returning-question;
    }

    &::view-transition-group(returning-question) {
      animation-duration: var(--duration-deliberate-2);
      animation-timing-function: var(--ease-expo-out);
    }

    &::view-transition-old(returning-question) {
      display: none;
    }

    &::view-transition-new(returning-question) {
      animation: none;

      width: 100%;
      height: 100%;
    }

    &::view-transition-old(returning-question-text) {
      animation-duration: var(--duration-moderate-2);
      animation-timing-function: var(--ease-out-3);
    }
  }
</style>
