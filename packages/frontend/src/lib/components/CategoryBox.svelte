<script lang="ts">
  import type { Snippet } from "svelte";

  import {
    getColumnContext,
    hasColumnContext,
  } from "#lib/components/CategoryColumn.svelte";

  interface Props {
    readonly animate?: boolean;

    readonly children?: Snippet;

    readonly isReturning?: boolean;

    readonly isSelected?: boolean;

    readonly onSelectEnd?: () => void;
  }

  let {
    animate = false,
    children,
    isReturning = false,
    isSelected = false,
    onSelectEnd,
  }: Props = $props();

  const rowIndex = hasColumnContext() ? getColumnContext()() : null;

  function handleAnimationEnd(event: AnimationEvent): void {
    if (
      isSelected &&
      event.target === event.currentTarget &&
      event.pseudoElement === "::after"
    ) {
      onSelectEnd?.();
    }
  }
</script>

<div
  class="category-box"
  class:animate
  class:returning={isReturning}
  class:selected={isSelected}
  data-row={rowIndex ?? undefined}
  style:--row={rowIndex ?? 0}
  onanimationend={handleAnimationEnd}
>
  <span class="box-content">
    {@render children?.()}
  </span>
</div>

<style>
  .category-box {
    --manhattan-distance: calc(var(--columns) - 1 - var(--column) + var(--row));
    --reveal-delay: calc(
      var(--intro-delay, 0s) + var(--reveal-base-delay) +
        min(1, var(--manhattan-distance)) * var(--pull-back-delay, 0s) +
        var(--manhattan-distance) * var(--reveal-stagger)
    );

    display: flex;
    position: relative;
    container-type: size;

    align-items: center;
    justify-content: center;

    min-height: 0;
    min-width: 0;
    padding: var(--size-fluid-1);

    background-image: linear-gradient(
      145deg,
      lch(from var(--cobalt-10) calc(l + 4) c h) 0%,
      var(--cobalt-10) 50%,
      lch(from var(--cobalt-10) calc(l - 6) c h) 100%
    );

    text-align: center;

    &[data-row="0"] {
      background-image: linear-gradient(
        180deg,
        var(--cobalt-10) 0%,
        lch(from var(--cobalt-10) calc(l - 5) c h) 60%,
        lch(from var(--cobalt-10) calc(l - 10) c h) 100%
      );
    }

    &::after {
      content: "";
      position: absolute;

      inset: 0;

      pointer-events: none;

      box-shadow:
        inset 0 0 0 3.5cqh var(--white),
        inset 0 0 12cqh rgb(from var(--white) r g b / 25%);
      opacity: 0;
    }

    &.selected::after {
      opacity: 1;
    }

    &.animate.selected::after {
      animation: select-reveal var(--duration-slow-2) var(--ease-out-3) both;
    }
  }

  .box-content {
    display: flex;

    align-items: center;
    justify-content: center;

    width: 100%;
    height: 100%;
  }

  :global(.category-grid-inner-wrapper.animate) .box-content {
    animation:
      reveal-opacity var(--duration-slow-1) var(--ease-out-3)
        var(--reveal-delay) both,
      reveal-scale var(--duration-slow-1) var(--ease-spring-3)
        var(--reveal-delay) both;
  }

  @keyframes reveal-opacity {
    from {
      opacity: 0;
    }

    to {
      opacity: 1;
    }
  }

  @keyframes reveal-scale {
    from {
      transform: scale(0.75);
    }

    to {
      transform: scale(1);
    }
  }

  @keyframes select-reveal {
    0% {
      opacity: 0;
    }

    40%,
    100% {
      opacity: 1;
    }
  }
</style>
