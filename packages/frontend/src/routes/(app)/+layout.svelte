<script lang="ts">
  import type { LayoutProps } from "./$types";

  import ResourceGate from "#lib/components/ResourceGate.svelte";
  import VoicePrintRegistryGate from "#lib/components/VoicePrintRegistryGate.svelte";
  import VoiceTrackerGate from "#lib/components/VoiceTrackerGate.svelte";

  let { children }: LayoutProps = $props();
</script>

<ResourceGate>
  <VoicePrintRegistryGate>
    <VoiceTrackerGate>
      {@render children()}
    </VoiceTrackerGate>
  </VoicePrintRegistryGate>
</ResourceGate>
