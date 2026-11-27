<script lang="ts">
  import { onMount } from "svelte";

  import { goto } from "$app/navigation";

  import { getCSSDuration } from "@jeopardy/util";

  import { onTitleScreenIntents } from "#lib/game/intents.ts";
  import { paths } from "#lib/game/paths.ts";
  import { gameSession } from "#lib/game/session.ts";

  import { onViewTransitionStart } from "#lib/hooks/view-transition.ts";

  import { audio } from "#lib/services/audio.ts";
  import { jeopardyEngine } from "#lib/services/jeopardy-engine.svelte.ts";

  import Headline from "#lib/components/Headline.svelte";
  import HeadlineExclamation from "#lib/components/HeadlineExclamation.svelte";
  import PromptText from "#lib/components/PromptText.svelte";
  import TitleScreenBackground from "#lib/components/TitleScreenBackground.svelte";

  let isFadingOut = false;

  gameSession.reset();

  onMount(() => {
    audio.theme.play();

    return () => {
      if (!isFadingOut) {
        audio.theme.stop();
      }
    };
  });

  onViewTransitionStart(() => {
    isFadingOut = true;

    audio.theme.stop(getCSSDuration("--duration-slow-1"));
  });

  onTitleScreenIntents((intent) => {
    switch (intent.type) {
      case "wantsToJoin":
        if (!gameSession.getPlayer(intent.voicePrintIdentifier)) {
          gameSession.addPlayer({
            id: intent.voicePrintIdentifier,
            name: intent.name,
          });

          audio.playerJoin.play();
        }

        break;

      case "wantsToLeave":
        if (gameSession.getPlayer(intent.voicePrintIdentifier)) {
          gameSession.removePlayer(intent.voicePrintIdentifier);

          audio.playerLeave.play();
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

    gap: 7.5cqh;

    height: 100%;
  }
</style>
