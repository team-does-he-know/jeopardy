<script lang="ts">
  import type { Player } from "@jeopardy/game-engine";

  import { page } from "$app/state";

  import { fitText } from "#lib/actions/fit-text.ts";

  import { activeClue } from "#lib/game/clue.svelte.ts";

  import { jeopardyEngine } from "#lib/services/jeopardy-engine.svelte.ts";

  import { money } from "#lib/util/format.ts";

  import PlayerPodiumPointer from "#lib/components/PlayerPodiumPointer.svelte";
  import PlayerPodiumTextBox from "#lib/components/PlayerPodiumTextBox.svelte";

  const PodiumState = {
    STATE_ACTIVE: "active",

    STATE_INACTIVE: "inactive",

    STATE_NEUTRAL: "neutral",
  } as const;

  type PodiumState = (typeof PodiumState)[keyof typeof PodiumState];

  interface Props {
    readonly leading?: boolean;

    readonly player: Player;

    readonly state?: PodiumState;

    readonly text?: string | null;
  }

  let { leading = false, player, state, text = null }: Props = $props();

  const attempt = $derived(
    activeClue.attempts.find((entry) => entry.playerId === player.id) ?? null,
  );

  const hasTried = $derived(
    attempt !== null || activeClue.hasPassed(player.id),
  );

  const trimmedText = $derived(text?.trim() ?? "");

  const podiumState = $derived.by<PodiumState>(() => {
    if (state) {
      return state;
    }

    const { state: engineState } = jeopardyEngine;

    if (page.route.id === "/(app)") {
      return PodiumState.STATE_NEUTRAL;
    }

    if (!engineState?.controlPlayerId) {
      return PodiumState.STATE_INACTIVE;
    }

    switch (engineState.phase) {
      case "answering":
        return player.id === engineState.activeClue?.answeringPlayerId
          ? PodiumState.STATE_ACTIVE
          : PodiumState.STATE_INACTIVE;

      case "buzzersOpen":
        return hasTried
          ? PodiumState.STATE_INACTIVE
          : PodiumState.STATE_NEUTRAL;

      case "gameOver":
        return activeClue.current
          ? PodiumState.STATE_INACTIVE
          : PodiumState.STATE_NEUTRAL;

      case "selecting":
        return !activeClue.current && player.id === engineState.controlPlayerId
          ? PodiumState.STATE_ACTIVE
          : PodiumState.STATE_INACTIVE;

      default:
        return PodiumState.STATE_INACTIVE;
    }
  });
</script>

<div
  class="podium"
  class:blink-correct={attempt?.correct}
  class:blink-incorrect={attempt?.correct === false}
  data-state={podiumState}
>
  {#if trimmedText}
    <PlayerPodiumTextBox>{trimmedText}</PlayerPodiumTextBox>
  {:else}
    <PlayerPodiumPointer active={podiumState === PodiumState.STATE_ACTIVE} />
  {/if}

  <div class="light"></div>
  <div class="score" class:leading class:negative={player.score < 0}>
    <span use:fitText={{ max: 23, min: 8, step: 0.5, unit: "cqh" }}>
      {money(player.score)}
    </span>
  </div>
  <div class="name">
    <span use:fitText={{ max: 36, min: 8, step: 0.5, unit: "cqh" }}>
      {player.name}
    </span>
  </div>
</div>

<style>
  @property --podium-glow {
    syntax: "<color>";
    inherits: true;
    initial-value: transparent;
  }

  @property --podium-outline {
    syntax: "<color>";
    inherits: true;
    initial-value: transparent;
  }

  .podium {
    --podium-blink-duration: var(--duration-deliberate-2);
    --podium-delay: 0s;
    --podium-duration: var(--duration-deliberate-1);
    --podium-ease: var(--ease-out-4);
    --podium-gap: calc(var(--size-fluid-1) * 0.25);
    --podium-glow: rgb(from var(--black) r g b / 85%);
    --podium-outline: var(--gray-9);

    display: flex;
    position: relative;

    container-type: size;
    flex-direction: column;

    gap: var(--podium-gap);
    padding: var(--podium-gap) calc(var(--size-fluid-1) * 0.5) 0;

    height: 90%;

    background-color: var(--gray-11);
    border: var(--border-size-2) var(--podium-outline) solid;
    border-bottom: none;
    border-radius: var(--radius-2) var(--radius-2) 0 0;

    box-shadow: 0 calc(var(--size-fluid-1) * -0.5) var(--size-fluid-2)
      var(--podium-glow);

    transform: scale(1);
    transform-origin: bottom center;
    transition:
      --podium-glow var(--podium-duration) var(--ease-2) var(--podium-delay),
      --podium-outline var(--podium-duration) var(--ease-2) var(--podium-delay),
      filter var(--podium-duration) var(--podium-ease) var(--podium-delay),
      opacity var(--podium-duration) var(--podium-ease) var(--podium-delay),
      transform var(--podium-duration) var(--podium-ease) var(--podium-delay);

    &[data-state="active"] {
      --podium-glow: lch(from var(--amber-5) l c h / 25%);
      --podium-outline: var(--amber-5);

      box-shadow: 0 calc(var(--size-fluid-1) * -0.5) var(--size-fluid-3)
        var(--podium-glow);

      transform: scale(1.11);

      .light {
        background-color: var(--white);

        box-shadow:
          0 0 var(--size-fluid-1) var(--white),
          0 0 var(--size-fluid-2) var(--amber-5);
      }
    }

    &[data-state="inactive"] {
      opacity: 0.58;
      filter: brightness(0.78);

      transform: scale(0.82);
    }

    &.blink-correct,
    &.blink-incorrect {
      --podium-delay: calc(
        var(--podium-blink-duration) + var(--duration-gentle-1)
      );
    }

    &.blink-correct {
      animation: podium-blink-correct var(--podium-blink-duration)
        var(--ease-in-out-2);
    }

    &.blink-incorrect {
      animation: podium-blink-incorrect var(--podium-blink-duration)
        var(--ease-in-out-2);
    }
  }

  .light {
    flex: 0 0 6%;

    width: 100%;

    background-color: var(--gray-10);
    border-radius: var(--radius-1);

    transition:
      background-color var(--podium-duration) var(--ease-2) var(--podium-delay),
      box-shadow var(--podium-duration) var(--ease-2) var(--podium-delay);
  }

  .score,
  .name {
    display: flex;

    align-items: center;
    justify-content: center;

    border: var(--border-size-1) solid var(--black);
    color: var(--white);
    font-weight: var(--font-weight-7);
    letter-spacing: var(--font-letterspacing-1);
  }

  .score {
    flex: 0 0 35%;

    background-image: radial-gradient(
      ellipse at center,
      lch(from var(--cobalt-11) calc(l + 5) c h) 0%,
      var(--cobalt-12) 90%,
      lch(from var(--cobalt-11) calc(l - 5) c h) 100%
    );

    &.leading {
      color: var(--amber-4);
    }

    &.negative {
      color: var(--red-5);
    }

    span {
      font-family: var(--font-oswald);
      font-size: 23cqh;
      white-space: nowrap;

      text-shadow: var(--text-outline-shadow-1);
    }
  }

  .name {
    flex: 1;

    min-height: 0;

    background-image: linear-gradient(
      180deg,
      lch(from var(--cobalt-10) calc(l + 5) c h) 0%,
      var(--cobalt-11) 50%,
      lch(from var(--cobalt-12) calc(l - 10) c h) 100%
    );
    border-bottom: none;

    span {
      font-family: var(--font-caveat);
      font-size: 36cqh;
      line-height: 1;
      white-space: nowrap;

      text-shadow: var(--text-drop-shadow-1);
    }
  }

  @keyframes podium-blink-correct {
    0%,
    100% {
      --podium-glow: lch(from var(--amber-5) l c h / 25%);
      --podium-outline: var(--amber-5);
    }

    22%,
    68% {
      --podium-glow: lch(from var(--green-6) l c h / 65%);
      --podium-outline: var(--green-6);
    }

    45% {
      --podium-glow: lch(from var(--green-6) l c h / 20%);
      --podium-outline: var(--green-9);
    }
  }

  @keyframes podium-blink-incorrect {
    0%,
    100% {
      --podium-glow: lch(from var(--amber-5) l c h / 25%);
      --podium-outline: var(--amber-5);
    }

    22%,
    68% {
      --podium-glow: lch(from var(--red-6) l c h / 65%);
      --podium-outline: var(--red-6);
    }

    45% {
      --podium-glow: lch(from var(--red-6) l c h / 20%);
      --podium-outline: var(--red-9);
    }
  }
</style>
