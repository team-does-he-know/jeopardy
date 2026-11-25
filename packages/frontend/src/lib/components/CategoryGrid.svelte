<script module lang="ts">
  import { createContext } from "svelte";

  export const [getGridContext, setGridContext, hasGridContext] =
    createContext<() => number>();
</script>

<script lang="ts">
  import type { Snippet } from "svelte";
  import { onMount } from "svelte";

  interface Props {
    readonly animate?: boolean;

    readonly children?: Snippet;

    readonly onPullBackEnd?: () => void;
  }

  let { animate = true, children, onPullBackEnd }: Props = $props();
  let columnIndex = 0;

  let pullBack = $state(false);

  setGridContext(() => columnIndex++);

  function handleTransitionEnd(event: TransitionEvent): void {
    if (
      pullBack &&
      event.target === event.currentTarget &&
      event.propertyName === "transform"
    ) {
      onPullBackEnd?.();
    }
  }

  onMount(() => {
    if (!animate) {
      return;
    }

    const timeout = setTimeout(() => {
      pullBack = true;
    }, 500);

    return () => clearTimeout(timeout);
  });
</script>

<div class="category-grid">
  <div
    class="category-grid-inner-wrapper"
    class:pull-back={pullBack}
    class:animate
    ontransitionend={handleTransitionEnd}
  >
    {@render children?.()}
  </div>
</div>

<style>
  .category-grid {
    position: relative;

    container-type: size;
    flex: 1;

    width: 100%;
    height: 100%;
    min-height: 0;

    z-index: 1;
  }

  .category-grid-inner-wrapper {
    --board-gap: 0.75cqw;
    --cell-opacity: 1;
    --cell-scale: 1;
    --columns: 6;
    --pull-back-delay: var(--duration-deliberate-1);
    --rows: 6;
    --reveal-base-delay: var(--duration-quick-2);
    --reveal-stagger: var(--duration-rapid-2);

    --cell-width: calc(
      (100cqw - (var(--columns) + 1) * var(--board-gap)) / var(--columns)
    );
    --cell-height: calc(
      (100cqh - (var(--rows) + 1) * var(--board-gap)) / var(--rows)
    );

    --zoom-scale-x: calc(100.5cqw / var(--cell-width));
    --zoom-scale-y: calc(56.75cqw / var(--cell-height));

    --zoom-inset-x: calc(
      var(--board-gap) * var(--zoom-scale-x) / (var(--zoom-scale-x) - 1)
    );
    --zoom-inset-y: calc(
      var(--board-gap) * var(--zoom-scale-y) / (var(--zoom-scale-y) - 1)
    );

    display: grid;

    grid-auto-columns: 1fr;
    grid-auto-flow: column;

    gap: var(--board-gap);
    padding: var(--board-gap);

    width: 100%;
    height: 100%;

    transform-origin: calc(100% - var(--zoom-inset-x)) var(--zoom-inset-y);

    &.animate:not(.pull-back) {
      --cell-opacity: 0;
      --cell-scale: 0.75;

      transform: scale(var(--zoom-scale-x), var(--zoom-scale-y));
    }

    &.pull-back {
      transform: scale(1);

      transition: transform var(--duration-deliberate-2) var(--ease-expo-out)
        var(--pull-back-delay);
    }
  }
</style>
