<script lang="ts">
  import { onMount } from "svelte";

  import { goto } from "$app/navigation";

  import { QUESTION_DISPLAY_MS } from "#lib/config.ts";

  import { activeClue } from "#lib/game/clue.svelte.ts";
  import { paths } from "#lib/game/paths.ts";
  import { gameSession } from "#lib/game/session.ts";

  import CategoryTextBox from "#lib/components/CategoryTextBox.svelte";

  const clue = $derived(activeClue.current);
  const attempts = $derived(activeClue.attempts);

  let advanced = false;

  // After timeout -> back to the board, or game over if no clues remain.
  function next() {
    if (advanced) return;
    advanced = true;
    activeClue.finish();
    goto(gameSession.isGameOver ? paths.gameOver() : paths.board());
  }

  onMount(() => {
    const timer = setTimeout(next, QUESTION_DISPLAY_MS);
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
</style>
