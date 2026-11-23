<script lang="ts">
  import type { Snippet } from "svelte";
  import { onMount } from "svelte";

  import { preloadResources, resourceLoader } from "#lib/services/resources.ts";
  import { VOICE_TRACKER_RESOURCES } from "#lib/services/voice-tracker.ts";

  interface Props {
    readonly children?: Snippet;
  }

  let { children }: Props = $props();

  let disposed = false;

  let status = $state("Preloading speech and speaker models...");

  function dispose(): void {
    resourceLoader[Symbol.dispose]();
  }

  async function initialize(): Promise<void> {
    try {
      await preloadResources(VOICE_TRACKER_RESOURCES);
    } catch (caughtError) {
      console.error("Failed to load speech and speaker models:", caughtError);

      throw caughtError;
    } finally {
      if (disposed) {
        dispose();
      }
    }
  }

  const initialization = initialize();

  onMount(() => {
    const progressSubscription = resourceLoader.EVENT_PROGRESS.subscribe(
      (progress) => {
        status = `Preloading models (${progress.completedCount} / ${progress.totalCount}): ${progress.resource}...`;
      },
    );

    function disposeProgressSubscription(): void {
      progressSubscription[Symbol.dispose]();
    }

    initialization.then(
      disposeProgressSubscription,
      disposeProgressSubscription,
    );

    return () => {
      disposed = true;

      disposeProgressSubscription();
      dispose();
    };
  });
</script>

{#await initialization}
  <p>{status}</p>
{:then}
  {@render children?.()}
{:catch}
  <p role="alert">
    Failed to load speech and speaker models. Check the console for details.
  </p>
{/await}
