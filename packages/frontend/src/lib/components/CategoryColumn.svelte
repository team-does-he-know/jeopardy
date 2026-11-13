<script module lang="ts">
  import { createContext } from "svelte";

  export const [getColumnContext, setColumnContext, hasColumnContext] =
    createContext<() => number>();
</script>

<script lang="ts">
  import type { Snippet } from "svelte";

  import {
    getGridContext,
    hasGridContext,
  } from "#lib/components/CategoryGrid.svelte";

  interface Props {
    readonly children?: Snippet;
  }

  let { children }: Props = $props();
  let rowIndex = 0;

  const columnIndex = hasGridContext() ? getGridContext()() : 0;

  setColumnContext(() => rowIndex++);
</script>

<div class="category-column" style:--column={columnIndex}>
  {@render children?.()}
</div>

<style>
  .category-column {
    display: grid;

    grid-auto-rows: 1fr;

    gap: var(--board-gap);

    min-height: 0;
    min-width: 0;
  }
</style>
