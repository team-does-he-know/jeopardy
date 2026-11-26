<script lang="ts">
  import type { Snippet } from "svelte";

  interface Props {
    readonly children?: Snippet;
  }

  let { children }: Props = $props();
</script>

<header class="headline-hero">
  {@render children?.()}
</header>

<style>
  .headline-hero {
    display: flex;

    flex-direction: column;
    align-items: center;

    gap: 0.8cqh;
    text-align: center;

    & :global(.headline) {
      font-size: 8.5cqh;
    }
  }
</style>
