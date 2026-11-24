<script lang="ts">
  import type { Snippet } from "svelte";

  import { goto } from "$app/navigation";

  import { paths } from "#lib/game/paths.ts";

  import { jeopardyEngine } from "#lib/services/jeopardy-engine.svelte.ts";

  interface Props {
    readonly children?: Snippet;
  }

  let { children }: Props = $props();

  $effect(() => {
    if (!jeopardyEngine.isInitialized) {
      goto(paths.start(), { replaceState: true });
    }
  });
</script>

{#if jeopardyEngine.isInitialized}
  {@render children?.()}
{/if}
