<script lang="ts">
  import { goto } from "$app/navigation";

  import { getCSSDuration } from "@jeopardy/util";

  import { activeClue } from "#lib/game/clue.svelte.ts";
  import { paths } from "#lib/game/paths.ts";
  import { gameSession } from "#lib/game/session.ts";

  import { onViewTransitionEnd } from "#lib/hooks/view-transition.ts";

  import CategoryTextBox from "#lib/components/CategoryTextBox.svelte";

  const { current: clue } = activeClue;

  onViewTransitionEnd(() => {
    const timer = setTimeout(() => {
      activeClue.finish();
      goto(gameSession.isGameOver ? paths.gameOver() : paths.board());
    }, getCSSDuration("--duration-glacial-2"));

    return () => clearTimeout(timer);
  });
</script>

<div class="question-screen">
  {#if clue}
    <CategoryTextBox>{clue.response}</CategoryTextBox>
  {/if}
</div>

<style>
  .question-screen {
    display: grid;

    height: 100%;
  }

  :global(
    :root:active-view-transition-type(from-question):active-view-transition-type(
      to-board
    )
  ) {
    & .question-screen {
      view-transition-name: returning-question;
    }

    & :global(.category-text) {
      view-transition-name: returning-question-text;
    }
  }
</style>
