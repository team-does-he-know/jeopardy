<script lang="ts">
  import { onTitleScreenIntents } from "#lib/game/intents.ts";

  import IdentificationText from "#lib/components/IdentificationText.svelte";
  import JeopardyLogo from "#lib/components/JeopardyLogo.svelte";
  import TitleBackground from "#lib/components/TitleBackground.svelte";

  onTitleScreenIntents((intent) => {
    switch (intent.type) {
      case "wantsToLeave":
        console.log(
          `Player ${intent.voicePrintIdentifier} no longer wants to play:`,
          intent.text,
        );

        break;

      case "wantsToJoin":
        console.log(
          `Player ${intent.name} (${intent.voicePrintIdentifier}) wants to join the game:`,
          intent.text,
        );

        break;
    }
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
