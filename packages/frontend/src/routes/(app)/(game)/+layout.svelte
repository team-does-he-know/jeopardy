<script lang="ts">
  import type { LayoutProps } from "./$types";

  import JeopardyEngineGate from "#lib/components/JeopardyEngineGate.svelte";

  let { children }: LayoutProps = $props();
</script>

<JeopardyEngineGate>
  {@render children()}
</JeopardyEngineGate>
