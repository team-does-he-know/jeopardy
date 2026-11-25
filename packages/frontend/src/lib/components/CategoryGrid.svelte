<script module lang="ts">
  import { createContext } from "svelte";

  export const [getGridContext, setGridContext, hasGridContext] =
    createContext<() => number>();
</script>

<script lang="ts">
  import type { Snippet } from "svelte";

  interface Props {
    readonly animate?: boolean;

    readonly children?: Snippet;

    readonly onPullBackEnd?: () => void;
  }

  const { animate = true, children, onPullBackEnd }: Props = $props();

  let columnIndex = 0;

  setGridContext(() => columnIndex++);

  function handleAnimationEnd(event: AnimationEvent): void {
    if (animate && event.target === event.currentTarget) {
      onPullBackEnd?.();
    }
  }
</script>

<div class="category-grid">
  <div
    class="category-grid-inner-wrapper"
    class:animate
    onanimationend={handleAnimationEnd}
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
    --columns: 6;
    --intro-delay: 500ms;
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

    &.animate {
      animation: pull-back var(--duration-deliberate-2) var(--ease-expo-out)
        calc(var(--intro-delay) + var(--pull-back-delay)) both;
    }
  }

  @keyframes pull-back {
    from {
      transform: scale(var(--zoom-scale-x), var(--zoom-scale-y));
    }

    to {
      transform: scale(1);
    }
  }
</style>
