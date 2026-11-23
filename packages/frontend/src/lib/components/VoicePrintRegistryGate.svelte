<script lang="ts">
  import type { Snippet } from "svelte";
  import { onMount } from "svelte";

  import {
    loadVoicePrintRegistry,
    voicePrintRegistry,
    voicePrintRegistryOptions,
  } from "#lib/services/voice-print-registry.ts";

  interface Props {
    readonly children?: Snippet;
  }

  let { children }: Props = $props();

  let disposed = false;

  function dispose(): void {
    voicePrintRegistry[Symbol.dispose]();
  }

  async function initialize(): Promise<void> {
    try {
      await voicePrintRegistry.initialize(voicePrintRegistryOptions);

      if (!disposed) {
        loadVoicePrintRegistry();
      }
    } catch (caughtError) {
      console.error("Failed to initialize voiceprint registry:", caughtError);

      throw caughtError;
    } finally {
      if (disposed) {
        dispose();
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
  <p>Initializing voiceprint registry...</p>
{:then}
  {@render children?.()}
{:catch}
  <p role="alert">
    Failed to initialize voiceprint registry. Check the console for details.
  </p>
{/await}
