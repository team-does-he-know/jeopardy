<script lang="ts">
  import type { LayoutProps } from "./$types";

  import PlayerPodiums from "#lib/components/PlayerPodiums.svelte";
  import ResourceGate from "#lib/components/ResourceGate.svelte";
  import VoiceIndicator from "#lib/components/VoiceIndicator.svelte";
  import VoicePrintRegistryGate from "#lib/components/VoicePrintRegistryGate.svelte";
  import VoiceTrackerGate from "#lib/components/VoiceTrackerGate.svelte";

  let { children }: LayoutProps = $props();
</script>

<ResourceGate>
  <VoicePrintRegistryGate>
    <VoiceTrackerGate>
      {@render children()}

      <PlayerPodiums />
      <VoiceIndicator />
    </VoiceTrackerGate>
  </VoicePrintRegistryGate>
</ResourceGate>
