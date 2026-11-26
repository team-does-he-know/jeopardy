<script module lang="ts">
  import { createContext } from "svelte";

  export const [getStandingsContext, setStandingsContext, hasStandingsContext] =
    createContext<() => number>();
</script>

<script lang="ts">
  import type { Snippet } from "svelte";

  interface Props {
    readonly animate?: boolean;

    readonly children?: Snippet;
  }

  let { animate = true, children }: Props = $props();
  let rowIndex = 0;

  setStandingsContext(() => rowIndex++);
</script>

<ol class="standings" class:animate>
  {@render children?.()}
</ol>

<style>
  .standings {
    display: flex;

    flex-direction: column;

    gap: 1.4cqh;
    padding: 0;
    width: min(52cqw, 100%);

    list-style: none;
  }
</style>
