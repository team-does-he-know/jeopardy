<script lang="ts">
  import type { Snippet } from "svelte";

  import {
    getColumnContext,
    hasColumnContext,
  } from "#lib/components/CategoryColumn.svelte";

  interface Props {
    readonly children?: Snippet;
  }

  let { children }: Props = $props();

  const rowIndex = hasColumnContext() ? getColumnContext()() : 0;
</script>

<div class="category-box" style:--row={rowIndex}>
  <span class="box-content">
    {@render children?.()}
  </span>
</div>

<style>
  .category-box {
    --manhattan-distance: calc(var(--columns) - 1 - var(--column) + var(--row));
    --reveal-delay: calc(
      var(--reveal-base-delay) + min(1, var(--manhattan-distance)) *
        var(--pull-back-delay, 0s) + var(--manhattan-distance) *
        var(--reveal-stagger)
    );

    display: flex;
    container-type: size;

    align-items: center;
    justify-content: center;

    min-height: 0;
    min-width: 0;
    padding: var(--size-fluid-1);

    background-color: var(--cobalt-10);

    text-align: center;
  }

  .box-content {
    display: flex;

    align-items: center;
    justify-content: center;

    width: 100%;
    height: 100%;

    opacity: var(--cell-opacity, 1);

    transform: scale(var(--cell-scale, 1));
    transition:
      opacity var(--duration-slow-1) var(--ease-out-3) var(--reveal-delay),
      transform var(--duration-slow-1) var(--ease-spring-3) var(--reveal-delay);
  }
</style>
