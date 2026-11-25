<script lang="ts">
  import { onTitleScreenIntents } from "#lib/game/intents.ts";
  import { gameSession } from "#lib/game/session.ts";

  import IdentificationText from "#lib/components/IdentificationText.svelte";
  import JeopardyLogo from "#lib/components/JeopardyLogo.svelte";
  import TitleScreenBackground from "#lib/components/TitleScreenBackground.svelte";

  gameSession.reset();

  onTitleScreenIntents((intent) => {
    switch (intent.type) {
      case "wantsToJoin":
        if (!gameSession.getPlayer(intent.voicePrintIdentifier)) {
          gameSession.addPlayer({
            id: intent.voicePrintIdentifier,
            name: intent.name,
          });
        }

        break;

      case "wantsToLeave":
        if (gameSession.getPlayer(intent.voicePrintIdentifier)) {
          gameSession.removePlayer(intent.voicePrintIdentifier);
        }

        break;
    }
  });
</script>

<div class="title-screen">
  <TitleScreenBackground />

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
