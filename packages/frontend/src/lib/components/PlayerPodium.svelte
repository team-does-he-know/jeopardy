<script lang="ts">
  import type { Player } from "@jeopardy/game-engine";

  import { money } from "#lib/format.ts";
  import { game, isGameOver } from "#lib/game.svelte.ts";

  import PlayerPodiumPointer from "#lib/components/PlayerPodiumPointer.svelte";

  const PodiumState = {
    STATE_ACTIVE: "active",

    STATE_INACTIVE: "inactive",

    STATE_NEUTRAL: "neutral",
  } as const;

  type PodiumState = (typeof PodiumState)[keyof typeof PodiumState];

  interface Props {
    readonly player: Player;
  }

  let { player }: Props = $props();

  const state = $derived.by<PodiumState>(() => {
    const controlPlayerId = game.state?.controlPlayerId;

    if (isGameOver() || !controlPlayerId) {
      return PodiumState.STATE_NEUTRAL;
    }

    const hasAttempted = game.attempts.some(
      (attempt) => attempt.playerId === player.id,
    );

    return !hasAttempted && player.id === controlPlayerId
      ? PodiumState.STATE_ACTIVE
      : PodiumState.STATE_INACTIVE;
  });
</script>

<div class="podium" data-state={state}>
  <PlayerPodiumPointer active={state === PodiumState.STATE_ACTIVE} />

  <div class="light"></div>
  <div class="score">{money(player.score)}</div>
  <div class="name">{player.name}</div>
</div>

<style>
  .podium {
    --podium-duration: var(--duration-deliberate-1);
    --podium-ease: var(--ease-out-4);
    --podium-gap: calc(var(--size-fluid-1) * 0.25);

    display: flex;
    position: relative;

    container-type: size;
    flex-direction: column;

    gap: var(--podium-gap);
    padding: var(--podium-gap) calc(var(--size-fluid-1) * 0.5) 0;

    height: 90%;

    background-color: var(--gray-11);
    border: var(--border-size-2) var(--gray-9) solid;
    border-bottom: none;
    border-radius: var(--radius-2) var(--radius-2) 0 0;

    box-shadow: 0 calc(var(--size-fluid-1) * -0.5) var(--size-fluid-2)
      rgb(from var(--black) r g b / 85%);

    transform-origin: bottom center;
    transition:
      border-color var(--podium-duration) var(--ease-2),
      box-shadow var(--podium-duration) var(--ease-2),
      filter var(--podium-duration) var(--podium-ease),
      height var(--podium-duration) var(--podium-ease),
      opacity var(--podium-duration) var(--podium-ease),
      transform var(--podium-duration) var(--podium-ease);

    &[data-state="active"] {
      height: 100%;

      border-color: var(--amber-5);

      box-shadow: 0 calc(var(--size-fluid-1) * -0.5) var(--size-fluid-3)
        lch(from var(--amber-5) l c h / 25%);

      .light {
        background-color: var(--white);

        box-shadow:
          0 0 var(--size-fluid-1) var(--white),
          0 0 var(--size-fluid-2) var(--amber-5);
      }
    }

    &[data-state="inactive"] {
      height: 78%;

      opacity: 0.58;
      filter: brightness(0.78);

      transform: scale(0.95);
    }
  }

  .light {
    width: 100%;
    height: 4cqh;

    background-color: var(--gray-10);
    border-radius: var(--radius-1);

    transition:
      background-color var(--podium-duration) var(--ease-2),
      box-shadow var(--podium-duration) var(--ease-2);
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

    background-color: var(--cobalt-12);
    font-family: var(--font-oswald);
    font-size: 23cqh;

    text-shadow: var(--text-outline-shadow-1);
  }

  .name {
    flex: 1;

    background-color: var(--cobalt-10);
    border-bottom: none;
    font-family: var(--font-caveat);
    font-size: 36cqh;

    text-shadow: var(--text-drop-shadow-1);
  }
</style>
