<script lang="ts">
  import { onMount } from "svelte";

  import { goto } from "$app/navigation";

  import type { AudioTrack } from "@jeopardy/util";
  import { getCSSDuration } from "@jeopardy/util";

  import { AUDIO_DUCK_VOLUME } from "#lib/config.ts";

  import { onTitleScreenIntents } from "#lib/game/intents.ts";
  import { paths } from "#lib/game/paths.ts";
  import { gameSession } from "#lib/game/session.ts";

  import { onViewTransitionStart } from "#lib/hooks/view-transition.ts";

  import { audio } from "#lib/services/audio.ts";
  import { jeopardyEngine } from "#lib/services/jeopardy-engine.svelte.ts";

  import BannerOverlay from "#lib/components/BannerOverlay.svelte";
  import Headline from "#lib/components/Headline.svelte";
  import HeadlineExclamation from "#lib/components/HeadlineExclamation.svelte";
  import PromptText from "#lib/components/PromptText.svelte";
  import TitleScreenBackground from "#lib/components/TitleScreenBackground.svelte";

  interface WelcomeCallout {
    readonly text: string;

    readonly track: AudioTrack;
  }

  const WELCOME_CALLOUTS: Readonly<Record<string, WelcomeCallout>> = {
    hunter: {
      text: "Welcome, Hunter! The AI Search Developer!",
      track: audio.welcomeHunter,
    },

    oz: {
      text: "Welcome, Oz! The Frontend Developer!",
      track: audio.welcomeOz,
    },
  };

  let activeCallout = $state<WelcomeCallout | null>(null);

  let isFadingOut = false;

  gameSession.reset();

  function handleBannerEnd(): void {
    activeCallout = null;

    audio.theme.setVolume(1, getCSSDuration("--duration-slow-1"));
  }

  onMount(() => {
    audio.theme.setVolume(1);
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

  onTitleScreenIntents(async (intent) => {
    switch (intent.type) {
      case "wantsToJoin":
        if (!gameSession.getPlayer(intent.voicePrintIdentifier)) {
          gameSession.addPlayer({
            id: intent.voicePrintIdentifier,
            name: intent.name,
          });

          const callout = WELCOME_CALLOUTS[intent.name.toLowerCase()];

          if (callout) {
            audio.theme.setVolume(
              AUDIO_DUCK_VOLUME,
              getCSSDuration("--duration-gentle-1"),
            );

            await callout.track.play();

            activeCallout = callout;
          } else {
            audio.playerJoin.play();
          }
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

  {#if activeCallout}
    <BannerOverlay
      durationMilliseconds={activeCallout.track.durationMilliseconds}
      text={activeCallout.text}
      onEnd={handleBannerEnd}
      animate
    />
  {/if}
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
