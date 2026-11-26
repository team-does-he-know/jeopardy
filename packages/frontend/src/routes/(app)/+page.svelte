<script lang="ts">
  import { goto } from "$app/navigation";

  import { onTitleScreenIntents } from "#lib/game/intents.ts";
  import { paths } from "#lib/game/paths.ts";
  import { gameSession } from "#lib/game/session.ts";

  import { jeopardyEngine } from "#lib/services/jeopardy-engine.svelte.ts";

  import Headline from "#lib/components/Headline.svelte";
  import HeadlineExclamation from "#lib/components/HeadlineExclamation.svelte";
  import PromptText from "#lib/components/PromptText.svelte";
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

      case "wantsToStart":
        if (
          !gameSession.isStarted &&
          (jeopardyEngine.state?.players.length ?? 0) > 0
        ) {
          goto(paths.board());
        }

        break;
    }
  });
</script>

<div class="title-screen">
  <TitleScreenBackground />

  <Headline animate>
    JEOPARDY<HeadlineExclamation />
  </Headline>

  <PromptText text="Please identify all players." />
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
