<script lang="ts">
  import { ANSWER_TIME_MILLISECONDS } from "#lib/config.ts";

  interface Props {
    readonly active?: boolean;

    readonly animate?: boolean;

    readonly onExpire?: () => void;
  }

  let { active = false, animate = false, onExpire }: Props = $props();

  let elapsedMilliseconds = $state(0);

  const remainingMilliseconds = $derived(
    ANSWER_TIME_MILLISECONDS - elapsedMilliseconds,
  );

  const progress = $derived(remainingMilliseconds / ANSWER_TIME_MILLISECONDS);

  const seconds = $derived(Math.ceil(remainingMilliseconds / 1000));

  const isExpired = $derived(progress <= 0);

  const isUrgent = $derived(!isExpired && seconds <= 3);

  $effect(() => {
    if (!active) {
      return;
    }

    elapsedMilliseconds = 0;

    let frameId = 0;
    let startTime: number | null = null;

    function tick(now: number): void {
      startTime ??= now;

      const elapsed = Math.min(ANSWER_TIME_MILLISECONDS, now - startTime);

      elapsedMilliseconds = elapsed;

      if (elapsed >= ANSWER_TIME_MILLISECONDS) {
        onExpire?.();
        return;
      }

      frameId = requestAnimationFrame(tick);
    }

    frameId = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(frameId);
  });
</script>

<div
  class="clue-timer"
  class:expired={isExpired}
  class:urgent={isUrgent}
  class:active
  class:animate
  style:--progress={progress}
>
  <div class="bar-track left" aria-hidden="true">
    <div class="bar-fill"></div>
  </div>

  <div class="readout">{seconds}</div>

  <div class="bar-track right" aria-hidden="true">
    <div class="bar-fill"></div>
  </div>
</div>

<style>
  @property --timer-accent {
    syntax: "<color>";
    inherits: true;
    initial-value: transparent;
  }

  @property --timer-core {
    syntax: "<color>";
    inherits: true;
    initial-value: transparent;
  }

  @property --timer-glow {
    syntax: "<color>";
    inherits: true;
    initial-value: transparent;
  }

  @property --timer-outline {
    syntax: "<color>";
    inherits: true;
    initial-value: transparent;
  }

  .clue-timer {
    --timer-accent: var(--amber-4);
    --timer-core: var(--amber-1);
    --timer-duration: var(--duration-gentle-1);
    --timer-ease: var(--ease-out-4);
    --timer-glow: lch(from var(--amber-5) l c h / 35%);
    --timer-outline: var(--amber-5);

    display: grid;
    position: absolute;

    grid-template-columns: 1fr auto 1fr;
    align-items: center;

    gap: 0.7cqw;
    padding: 0.65cqh 0.8cqw;

    width: 32cqw;
    height: 5.2cqh;

    inset-block-start: 2cqh;
    left: 50%;

    background-image: linear-gradient(
      180deg,
      var(--cobalt-12),
      var(--cobalt-14)
    );
    border: var(--border-size-2) solid var(--timer-outline);
    border-radius: var(--radius-2);

    box-shadow:
      0 0.4cqh 1.4cqh rgb(from var(--black) r g b / 80%),
      0 0 1.6cqh var(--timer-glow),
      inset 0 var(--border-size-1) 0 rgb(from var(--white) r g b / 14%);

    opacity: 0;
    transform: translateX(-50%) translateY(-1.2cqh) scale(0.95);

    transition:
      --timer-accent var(--timer-duration) var(--ease-2),
      --timer-core var(--timer-duration) var(--ease-2),
      --timer-glow var(--timer-duration) var(--ease-2),
      --timer-outline var(--timer-duration) var(--ease-2),
      opacity var(--timer-duration) var(--timer-ease),
      transform var(--timer-duration) var(--timer-ease);

    z-index: var(--layer-important);

    &.active {
      opacity: 1;
      transform: translateX(-50%) translateY(0) scale(1);
    }

    &.urgent {
      --timer-accent: var(--red-5);
      --timer-core: var(--red-1);
      --timer-glow: lch(from var(--red-6) l c h / 65%);
      --timer-outline: var(--red-6);

      & .readout {
        color: var(--red-1);
      }

      &.animate {
        animation: timer-urgent-pulse var(--duration-slow-1)
          var(--ease-in-out-2) infinite;
      }
    }

    &.expired {
      --timer-glow: transparent;
      --timer-outline: var(--gray-8);

      & .readout {
        color: var(--red-5);
      }
    }
  }

  .bar-track {
    position: relative;

    height: 1.5cqh;

    background-color: var(--cobalt-15);
    border: var(--border-size-1) solid var(--black);
    border-radius: var(--radius-1);

    box-shadow: inset 0 0.15cqh 0.4cqh rgb(from var(--black) r g b / 85%);

    overflow: hidden;

    &::after {
      content: "";
      position: absolute;

      inset: 0;

      background-image: repeating-linear-gradient(
        90deg,
        transparent 0 calc(20% - 0.12cqw),
        var(--cobalt-15) calc(20% - 0.12cqw) 20%
      );
    }

    &.left .bar-fill {
      transform-origin: right center;
    }

    &.right .bar-fill {
      transform-origin: left center;
    }
  }

  .bar-fill {
    width: 100%;
    height: 100%;

    background-image: linear-gradient(
      180deg,
      var(--timer-accent) 0%,
      var(--timer-core) 45%,
      var(--timer-accent) 100%
    );

    box-shadow: 0 0 0.9cqh var(--timer-glow);
    transform: scaleX(var(--progress));
  }

  .readout {
    display: flex;

    align-items: center;
    justify-content: center;

    padding: 0 0.6cqw;

    min-width: 3.4cqw;
    height: 100%;

    background-image: radial-gradient(
      ellipse at center,
      lch(from var(--cobalt-11) calc(l + 5) c h) 0%,
      var(--cobalt-12) 90%,
      lch(from var(--cobalt-11) calc(l - 5) c h) 100%
    );
    border: var(--border-size-1) solid var(--black);
    border-radius: var(--radius-1);
    color: var(--white);
    font-family: var(--font-oswald);
    font-size: 2.6cqh;
    font-weight: var(--font-weight-7);
    font-variant-numeric: tabular-nums;
    letter-spacing: var(--font-letterspacing-1);
    line-height: 1;

    text-shadow: var(--text-outline-shadow-1);
  }

  @keyframes timer-urgent-pulse {
    0%,
    100% {
      --timer-glow: lch(from var(--red-6) l c h / 50%);
    }

    50% {
      --timer-glow: lch(from var(--red-5) l c h / 90%);
    }
  }
</style>
