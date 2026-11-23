<script lang="ts">
  import type { Snippet } from "svelte";
  import { onMount } from "svelte";

  import { voicePrintRegistry } from "#lib/services/voice-print-registry.ts";
  import { voiceTracker } from "#lib/services/voice-tracker.ts";

  interface Props {
    readonly children?: Snippet;
  }

  let { children }: Props = $props();

  let disposed = false;

  async function dispose(): Promise<void> {
    await voiceTracker[Symbol.asyncDispose]();
    voicePrintRegistry[Symbol.dispose]();
  }

  async function initialize(): Promise<void> {
    try {
      await voiceTracker.initialize();
    } catch (caughtError) {
      console.error("Failed to initialize voice tracker:", caughtError);

      throw caughtError;
    } finally {
      if (disposed) {
        await dispose();
      }
    }
  }

  const initialization = initialize();

  onMount(() => {
    return () => {
      disposed = true;

      dispose();
    };
  });
</script>

{#await initialization}
  <p>Initializing speech recognition and microphone...</p>
{:then}
  {@render children?.()}
{:catch}
  <p role="alert">
    Failed to initialize voice tracker. Check the console for details.
  </p>
{/await}
