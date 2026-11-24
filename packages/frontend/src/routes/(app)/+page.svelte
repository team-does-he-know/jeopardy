<script lang="ts">
  import nlp from "compromise";
  import { onMount } from "svelte";

  import { choice, makeIntentQuery, noul } from "@jeopardy/recognition-sdk";

  import { INTENT_CONFIDENCE_THRESHOLD } from "#lib/config.ts";

  import { typeSafeClient } from "#lib/services/type-safe-client.ts";
  import { voiceTracker } from "#lib/services/voice-tracker.ts";

  import IdentificationText from "#lib/components/IdentificationText.svelte";
  import JeopardyLogo from "#lib/components/JeopardyLogo.svelte";
  import TitleBackground from "#lib/components/TitleBackground.svelte";

  const titleScreenIntentQuery = makeIntentQuery(
    choice(
      "What is the speaker expressing about participating? Ignore speech-to-text typos, capitalization, or stray articles before names.",
      {
        wantsToJoin:
          "The speaker BOTH introduces themselves in first person (such as 'I'm ...', 'my name is ...', 'this is ...', 'call me ...') AND expresses wanting or being ready to participate (such as asking to play or join, 'count me in', 'I'm in', or similar expressions).",
        wantsToLeave:
          "The speaker states they no longer want to participate, want to sit out, or ask to be removed (such as opting out, backing out, 'count me out', or asking to be taken out).",
      },
    ),
    noul(
      "Is the speaker saying casual chatter, unrelated speech, a third-person remark, etc.",
    ),
  );

  onMount(() => {
    let isDisposed = false;

    const subscription = voiceTracker.EVENT_UTTERANCE.subscribe(
      async ({ text, voicePrintIdentifier }) => {
        console.log({ voicePrintIdentifier, text });

        if (!voicePrintIdentifier) {
          return;
        }

        try {
          const [participationChoice] = await typeSafeClient.systemOne(
            titleScreenIntentQuery(text),
          );

          console.log({ participationChoice });

          const { wantsToJoin, wantsToLeave } =
            participationChoice.probabilities;

          if (wantsToJoin >= INTENT_CONFIDENCE_THRESHOLD) {
            const document = nlp(text);
            const name = document.people().out("text");

            console.log(
              `Player ${name} (${voicePrintIdentifier}) wants to join the game:`,
              text,
            );
          } else if (wantsToLeave >= INTENT_CONFIDENCE_THRESHOLD) {
            console.log(
              `Player ${voicePrintIdentifier} no longer wants to play:`,
              text,
            );
          }
        } catch (caughtError) {
          if (!isDisposed) {
            console.error("Failed to classify join intent:", caughtError);
          }
        }
      },
    );

    return () => {
      isDisposed = true;
      subscription[Symbol.dispose]();
    };
  });
</script>

<div class="title-screen">
  <TitleBackground />

  <JeopardyLogo />
  <IdentificationText />
</div>

<style>
  .title-screen {
    display: flex;

    flex-direction: column;
    align-items: center;
    justify-content: center;

    gap: var(--size-fluid-5);

    height: 100%;
  }
</style>
