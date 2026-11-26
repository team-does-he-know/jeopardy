<script lang="ts">
  import { goto } from "$app/navigation";

  import { paths } from "#lib/game/paths.ts";
  import { gameSession, isChampion } from "#lib/game/session.ts";

  import Headline from "#lib/components/Headline.svelte";
  import HeadlineExclamation from "#lib/components/HeadlineExclamation.svelte";
  import HeadlineHero from "#lib/components/HeadlineHero.svelte";
  import HeadlineLead from "#lib/components/HeadlineLead.svelte";
  import PromptText from "#lib/components/PromptText.svelte";
  import Standing from "#lib/components/Standing.svelte";
  import Standings from "#lib/components/Standings.svelte";
  import TitleScreenBackground from "#lib/components/TitleScreenBackground.svelte";

  const standings = $derived(
    gameSession.isGameOver ? gameSession.getStandings() : [],
  );

  const headlineText = $derived.by(() => {
    const champions = standings.filter(isChampion);

    switch (champions.length) {
      case 0:
        return "No winner";

      case 1:
        return `${champions[0]?.name} wins`;

      default:
        return "It's a tie";
    }
  });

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
  <div class="game-over-screen">
    <TitleScreenBackground />

    <div class="summary">
      <HeadlineHero>
        <HeadlineLead animate>Game Over</HeadlineLead>

        <Headline animate>
          {headlineText}<HeadlineExclamation />
        </Headline>
      </HeadlineHero>

      <Standings>
        {#each standings as standing (standing.playerId)}
          <Standing {standing} />
        {/each}
      </Standings>
    </div>

    <PromptText text={"Ready for another game?"} />
  </div>
{/if}

<style>
  .game-over-screen {
    display: flex;
    position: relative;

    flex-direction: column;
    align-items: center;
    justify-content: center;

    gap: 7.5cqh;
    height: 100%;
    padding: 4cqh 6cqw 12cqh;

    & > :global(.prompt-text) {
      z-index: var(--layer-1);
    }
  }

  .summary {
    display: flex;

    flex-direction: column;
    align-items: center;

    gap: 3cqh;
    width: 100%;

    z-index: var(--layer-1);
  }
</style>
