<script lang="ts">
  import { onDestroy } from "svelte";

  import { goto } from "$app/navigation";

  import type { Player } from "@jeopardy/game-engine";

  import { onPresentationScreenIntents } from "#lib/game/intents.ts";
  import { paths } from "#lib/game/paths.ts";

  import { audio } from "#lib/services/audio.ts";

  import BannerOverlay from "#lib/components/BannerOverlay.svelte";
  import PlayerPodium from "#lib/components/PlayerPodium.svelte";

  type PresentationPhase = "idle" | "loading" | "presented" | "welcoming";

  const DIMITRI_PLAYER: Player = {
    correct: 0,
    id: "dimitri",
    incorrect: 0,
    lockedUntil: 0,
    name: "Dimitri",
    score: 0,
  };

  let isDisposed = false;

  let phase = $state<PresentationPhase>("idle");

  function handleBannerEnd(): void {
    phase = "presented";
  }

  async function triggerDimitriBanner(): Promise<void> {
    if (phase !== "idle") {
      return;
    }

    phase = "loading";

    await audio.welcomeDimitri.play();

    if (!isDisposed) {
      phase = "welcoming";
    }
  }

  onDestroy(() => {
    isDisposed = true;
    audio.welcomeDimitri.stop();
  });

  onPresentationScreenIntents((intent) => {
    switch (intent.type) {
      case "didDimitriIntroduceHimself":
        void triggerDimitriBanner();

        break;

      case "wasJeopardyCalledOut":
        goto(paths.start());

        break;
    }
  });
</script>

<div class="presentation-screen">
  {#if phase === "presented"}
    <div class="podium-slot">
      <PlayerPodium player={DIMITRI_PLAYER} state="neutral" />
    </div>
  {:else if phase === "welcoming"}
    <BannerOverlay
      durationMilliseconds={audio.welcomeDimitri.durationMilliseconds}
      text="Welcome, Dimitri! The Technical Lead!"
      onEnd={handleBannerEnd}
      animate
    />
  {/if}
</div>

<style>
  .presentation-screen {
    display: grid;
    position: relative;

    place-items: center;

    height: 100%;
  }

  .podium-slot {
    display: grid;

    align-items: center;

    width: 24cqw;
    height: 18cqh;

    animation: podium-enter var(--duration-slow-1) var(--ease-out-4) both;
  }

  @keyframes podium-enter {
    from {
      opacity: 0;

      transform: translateY(2cqh) scale(0.94);
    }
  }
</style>
