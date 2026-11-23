<script lang="ts">
  import type { Snippet } from "svelte";
  import { onMount } from "svelte";

  import { preloadResources, resourceLoader } from "#lib/services/resources.ts";

  interface Props {
    readonly children?: Snippet;
  }

  let { children }: Props = $props();

  const loading = preloadResources();

  let status = $state("Preloading speech and speaker models...");

  onMount(() => {
    const progressSubscription = resourceLoader.EVENT_PROGRESS.subscribe(
      (progress) => {
        status = `Preloading models (${progress.completedCount} / ${progress.totalCount}): ${progress.resource}...`;
      },
    );

    loading.finally(() => {
      progressSubscription[Symbol.dispose]();
    });

    return () => {
      progressSubscription[Symbol.dispose]();
    };
  });
</script>

{#await loading}
  <p>{status}</p>
{:then}
  {@render children?.()}
{:catch caughtError}
  <p role="alert">
    <strong>Failed to load models:</strong>
    {caughtError instanceof Error ? caughtError.message : String(caughtError)}
  </p>
{/await}
