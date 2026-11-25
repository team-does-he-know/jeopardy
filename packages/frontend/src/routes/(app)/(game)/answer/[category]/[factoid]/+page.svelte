<script lang="ts">
  import type { PageProps } from "./$types";

  import { onMount } from "svelte";
  import { goto } from "$app/navigation";

  import { ANSWER_TIME_MS, BUZZ_WINDOW_MS } from "#lib/config.ts";

  import { activeClue } from "#lib/game/clue.svelte.ts";
  import { onAnswerScreenIntents } from "#lib/game/intents.ts";
  import { paths } from "#lib/game/paths.ts";

  import { jeopardyEngine } from "#lib/services/jeopardy-engine.svelte.ts";

  import CategoryTextBox from "#lib/components/CategoryTextBox.svelte";

  let { params }: PageProps = $props();

  const category = $derived(Number(params.category));

  const clue = $derived(activeClue.current);

  const factoid = $derived(Number(params.factoid));

  const phase = $derived(jeopardyEngine.state?.phase ?? null);

  function getPhaseDuration(): number | null {
    switch (phase) {
      case "answering":
        return ANSWER_TIME_MS;

      case "buzzersOpen":
        return BUZZ_WINDOW_MS;
    }

    return null;
  }

  function navigateIfResolved(): void {
    if (activeClue.isResolved) {
      goto(paths.question(category, factoid));
    }
  }

  onMount(() => {
    activeClue.openBuzzers();
  });

  $effect(() => {
    const duration = getPhaseDuration();

    if (duration === null) {
      return;
    }

    const timeout = setTimeout(() => {
      activeClue.timeExpired();
      navigateIfResolved();
    }, duration);

    return () => {
      clearTimeout(timeout);
    };
  });

  onAnswerScreenIntents(
    () => {
      if (!clue) {
        return null;
      }

      switch (phase) {
        case "buzzersOpen":
          return { clue, phase: "buzzing" };

        case "answering":
          return { clue, phase: "answering" };

        default:
          return null;
      }
    },
    (intent) => {
      switch (intent.type) {
        case "correctAnswer":
        case "incorrectAnswer":
          activeClue.ruleAnswer(
            intent.voicePrintIdentifier,
            intent.type === "correctAnswer",
            intent.text,
          );
          break;

        case "wantsToBuzz":
          activeClue.buzz(intent.voicePrintIdentifier);

          break;

        case "wantsToPass":
          activeClue.pass(intent.voicePrintIdentifier);

          break;
      }

      navigateIfResolved();
    },
  );
</script>

<div class="answer-screen">
  {#if clue}
    <CategoryTextBox>{clue.clue}</CategoryTextBox>
  {/if}
</div>

<style>
  .answer-screen {
    display: grid;

    height: 100%;
  }
</style>
