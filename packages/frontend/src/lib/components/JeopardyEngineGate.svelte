<script lang="ts">
  import type { Snippet } from "svelte";

  import { goto } from "$app/navigation";

  import { paths } from "#lib/game/paths.ts";
  import { gameSession } from "#lib/game/session.ts";

  interface Props {
    readonly children?: Snippet;
  }

  let { children }: Props = $props();

  $effect(() => {
    if (!gameSession.isStarted) {
      goto(paths.start(), { replaceState: true });
    }
  });
</script>

{#if gameSession.isStarted}
  {@render children?.()}
{/if}
