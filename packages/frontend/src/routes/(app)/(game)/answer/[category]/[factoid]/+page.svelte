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
  const factoid = $derived(Number(params.factoid));
  const clue = $derived(activeClue.current);
  const phase = $derived(jeopardyEngine.state?.phase ?? null);
  const active = $derived(jeopardyEngine.state?.activeClue ?? null);
  const answeringId = $derived(active?.answeringPlayerId ?? null);

  let ready = $state(false);
  let leaving = false;

  onMount(() => {
    activeClue.openBuzzers(); // opens the buzzers (no-op if already open)
    ready = true;
  });

  // Timers: a buzz window while buzzers are open, an answer clock once someone buzzes.
  $effect(() => {
    if (!ready) return;
    if (phase === "buzzersOpen") {
      const t = setTimeout(activeClue.timeExpired, BUZZ_WINDOW_MS);
      return () => clearTimeout(t);
    }
    if (phase === "answering") {
      const t = setTimeout(activeClue.timeExpired, ANSWER_TIME_MS);
      return () => clearTimeout(t);
    }
  });

  // Clue finished (someone was right, both were wrong, or time ran out) -> Question screen.
  $effect(() => {
    if (!ready || leaving || !activeClue.current) return;
    if (
      phase !== "buzzersOpen" &&
      phase !== "answering" &&
      phase !== "reading"
    ) {
      leaving = true;
      goto(paths.question(category, factoid));
    }
  });

  onAnswerScreenIntents(
    () => {
      if (!clue || leaving || !ready) {
        return null;
      }

      switch (phase) {
        case "buzzersOpen":
          return { clue, phase: "buzzing" };

        case "answering":
        case "dailyDoubleAnswer":
          return { clue, phase: "answering" };

        default:
          return null;
      }
    },
    (intent) => {
      switch (intent.type) {
        case "correctAnswer":
        case "incorrectAnswer":
          if (answeringId === intent.voicePrintIdentifier) {
            activeClue.ruleAnswer(
              answeringId,
              intent.type === "correctAnswer",
              intent.text,
            );
          }

          break;

        case "wantsToBuzz":
          if (activeClue.canBuzz(intent.voicePrintIdentifier)) {
            activeClue.buzz(intent.voicePrintIdentifier);
          }

          break;

        case "wantsToPass":
          activeClue.pass(intent.voicePrintIdentifier);
          break;
      }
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
