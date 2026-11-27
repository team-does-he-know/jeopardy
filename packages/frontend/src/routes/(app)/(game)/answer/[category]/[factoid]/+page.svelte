<script lang="ts">
  import { onMount } from "svelte";

  import type { PageProps } from "./$types";

  import { goto } from "$app/navigation";

  import { getCSSDuration } from "@jeopardy/util";

  import { activeClue } from "#lib/game/clue.svelte.ts";
  import { onAnswerScreenIntents } from "#lib/game/intents.ts";
  import { paths } from "#lib/game/paths.ts";

  import { onViewTransitionStart } from "#lib/hooks/view-transition.ts";

  import { audio } from "#lib/services/audio.ts";
  import { jeopardyEngine } from "#lib/services/jeopardy-engine.svelte.ts";

  import CategoryTextBox from "#lib/components/CategoryTextBox.svelte";
  import ClueTimer from "#lib/components/ClueTimer.svelte";

  let { params }: PageProps = $props();

  let isLeaving = false;

  const category = $derived(Number(params.category));

  const clue = $derived(activeClue.current);

  const factoid = $derived(Number(params.factoid));

  const phase = $derived(jeopardyEngine.state?.phase ?? null);

  function expireClue(): void {
    audio.timesUp.play();
    activeClue.timeExpired();
    navigateIfResolved();
  }

  function navigateIfResolved(): void {
    if (activeClue.isResolved) {
      goto(paths.question(category, factoid));
    }
  }

  onMount(() => {
    activeClue.openBuzzers();

    return () => {
      if (!isLeaving) {
        isLeaving = true;
        audio.thinking.stop();
      }
    };
  });

  onViewTransitionStart(() => {
    isLeaving = true;

    audio.thinking.stop(getCSSDuration("--duration-slow-1"));
  });

  $effect(() => {
    switch (phase) {
      case "answering":
        audio.thinking.pause();

        break;

      case "buzzersOpen": {
        const subscription = audio.thinking.EVENT_STOP.subscribe(() => {
          if (!isLeaving) {
            expireClue();
          }
        });

        audio.thinking.play();

        return () => subscription[Symbol.dispose]();
      }
    }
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
          if (
            activeClue.ruleAnswer(
              intent.voicePrintIdentifier,
              true,
              intent.text,
            )
          ) {
            audio.answerCorrect.play();
          }

          break;

        case "incorrectAnswer":
          if (
            activeClue.ruleAnswer(
              intent.voicePrintIdentifier,
              false,
              intent.text,
            )
          ) {
            audio.answerIncorrect.play();
          }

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

  <ClueTimer active={phase === "answering"} onExpire={expireClue} animate />
</div>

<style>
  .answer-screen {
    display: grid;
    position: relative;

    height: 100%;
  }
</style>
