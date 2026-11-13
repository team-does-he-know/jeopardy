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

    readonly pullBack?: boolean;
  }

  let { animate = true, children, pullBack = false }: Props = $props();
  let columnIndex = 0;

  setGridContext(() => columnIndex++);
</script>

<div class="category-grid" class:pull-back={pullBack} class:animate>
  {@render children?.()}
</div>

<style>
  .category-grid {
    --board-gap-cqw: 0.75;
    --board-gap: calc(var(--board-gap-cqw) * 1cqw);
    --cell-opacity: 1;
    --cell-scale: 1;
    --columns: 6;
    --pull-back-delay: var(--duration-slow-1);
    --rows: 6;
    --reveal-base-delay: var(--duration-quick-2);
    --reveal-stagger: var(--duration-rapid-2);

    --cell-height-cqw: calc(
      (56.25 - (var(--rows) + 1) * var(--board-gap-cqw)) / var(--rows)
    );
    --zoom-scale: calc(56.25 / var(--cell-height-cqw));
    --zoom-inset: calc(
      var(--board-gap) * var(--zoom-scale) / (var(--zoom-scale) - 1)
    );

    display: grid;

    grid-auto-columns: 1fr;
    grid-auto-flow: column;

    gap: var(--board-gap);
    padding: var(--board-gap);

    width: 100%;
    height: 100%;

    transform-origin: calc(100% - var(--zoom-inset)) var(--zoom-inset);

    &.animate:not(.pull-back) {
      --cell-opacity: 0;
      --cell-scale: 0.75;

      transform: scale(var(--zoom-scale));
    }

    &.pull-back {
      transform: scale(1);

      transition: transform var(--duration-deliberate-2) var(--ease-expo-out)
        var(--pull-back-delay);
    }
  }
</style>
