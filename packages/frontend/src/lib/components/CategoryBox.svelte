<script lang="ts">
  import type { Snippet } from "svelte";

  import {
    getColumnContext,
    hasColumnContext,
  } from "#lib/components/CategoryColumn.svelte";

  interface Props {
    readonly children?: Snippet;

    readonly isSelected?: boolean;
  }

  let { children, isSelected = false }: Props = $props();

  const rowIndex = hasColumnContext() ? getColumnContext()() : null;
</script>

<div
  class="category-box"
  class:selected={isSelected}
  data-row={rowIndex ?? undefined}
  style:--row={rowIndex ?? 0}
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
      reveal-opacity var(--duration-slow-1) var(--ease-out-3) var(--reveal-delay)
        both,
      reveal-scale var(--duration-slow-1) var(--ease-spring-3) var(--reveal-delay)
        both;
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
</style>
