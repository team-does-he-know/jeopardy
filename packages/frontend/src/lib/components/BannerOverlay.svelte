<script lang="ts">
  interface Props {
    readonly animate?: boolean;

    readonly durationMilliseconds?: number | null;

    readonly onEnd?: () => void;

    readonly text: string;
  }

  let { animate = false, durationMilliseconds, onEnd, text }: Props = $props();

  function handleAnimationEnd(event: AnimationEvent): void {
    if (event.target === event.currentTarget && !event.pseudoElement) {
      onEnd?.();
    }
  }
</script>

<div
  class="banner-overlay"
  class:animate
  style:--banner-duration={durationMilliseconds != null
    ? `${durationMilliseconds}ms`
    : undefined}
  onanimationend={handleAnimationEnd}
>
  <p class="banner-text">{text}</p>
</div>

<style>
  .banner-overlay {
    --banner-duration: var(--duration-glacial-1);

    display: flex;
    position: absolute;

    flex-direction: column;
    align-items: flex-start;
    justify-content: center;

    gap: 3.5cqh;
    inset: 0;

    background-color: var(--black);
    background-image: radial-gradient(
      ellipse 75% 32% at 50% 50%,
      lch(from var(--cobalt-11) l c h / 45%) 0%,
      transparent 72%
    );

    overflow: hidden;

    z-index: var(--layer-important);

    &::before,
    &::after {
      content: "";

      width: 100%;
      height: 0.3cqh;

      background-image: linear-gradient(
        90deg,
        transparent 2%,
        var(--amber-5) 22%,
        var(--amber-2) 50%,
        var(--amber-5) 78%,
        transparent 98%
      );
      box-shadow: 0 0 1.4cqh lch(from var(--amber-4) l c h / 65%);
    }

    &.animate {
      animation: banner-backdrop var(--banner-duration) linear both;

      &::before,
      &::after {
        animation: banner-rule-reveal var(--banner-duration) linear both;
      }

      & .banner-text {
        animation: banner-sweep calc(var(--banner-duration) * 0.86)
          cubic-bezier(0.16, 0.28, 0.84, 0.72)
          calc(var(--banner-duration) * 0.05) both;
      }
    }
  }

  .banner-text {
    --text-drop-shadow-color: var(--cobalt-9);

    margin: 0;

    width: max-content;
    max-inline-size: none;

    color: var(--white);
    font-family: var(--font-anton);
    font-size: 20cqh;
    font-weight: var(--font-weight-4);
    letter-spacing: var(--font-letterspacing-2);
    line-height: 1.05;

    text-shadow:
      var(--text-drop-shadow-3),
      0 0 3.5cqh lch(from var(--cobalt-6) l c h / 50%);

    text-transform: uppercase;
    white-space: nowrap;
  }

  @keyframes banner-backdrop {
    0% {
      opacity: 0;

      animation-timing-function: var(--ease-out-3);
    }

    6% {
      opacity: 1;
    }

    91% {
      opacity: 1;

      animation-timing-function: var(--ease-in-out-2);
    }

    100% {
      opacity: 0;
    }
  }

  @keyframes banner-rule-reveal {
    0% {
      opacity: 0;
      transform: scaleX(0);

      animation-timing-function: var(--ease-expo-out);
    }

    10% {
      opacity: 1;
      transform: scaleX(1);
    }

    88% {
      opacity: 1;
      transform: scaleX(1);

      animation-timing-function: var(--ease-in-3);
    }

    96%,
    100% {
      opacity: 0;
      transform: scaleX(0);
    }
  }

  @keyframes banner-sweep {
    from {
      transform: translateX(100cqw);
    }

    to {
      transform: translateX(-100%);
    }
  }
</style>
