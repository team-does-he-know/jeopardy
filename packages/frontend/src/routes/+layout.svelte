<script lang="ts">
  import "../app.css";

  import type { LayoutProps } from "./$types";

  import { onNavigate } from "$app/navigation";

  import favicon from "#lib/assets/favicon.svg";

  import JeopardyEngineGate from "#lib/components/JeopardyEngineGate.svelte";
  import ResourceGate from "#lib/components/ResourceGate.svelte";
  import VoicePrintRegistryGate from "#lib/components/VoicePrintRegistryGate.svelte";
  import VoiceTrackerGate from "#lib/components/VoiceTrackerGate.svelte";

  let { children }: LayoutProps = $props();

  function routeName(id: string): string {
    return id === "/" ? "root" : id.slice(1).replaceAll("/", "-");
  }

  onNavigate((navigation) => {
    const { from, to } = navigation;

    const { promise, resolve } = Promise.withResolvers<void>();
    const types: string[] = [];

    if (from?.route.id) {
      types.push(`from-${routeName(from.route.id)}`);
    }

    if (to?.route.id) {
      types.push(`to-${routeName(to.route.id)}`);
    }

    document.startViewTransition({
      types,

      async update() {
        resolve();

        await navigation.complete;
      },
    });

    return promise;
  });
</script>

<svelte:head>
  <link rel="icon" href={favicon} />
</svelte:head>

<!--
  Every screen is drawn on a fixed 16:9 stage that scales proportionally with
  the viewport (letterboxed). Inside the stage, sizes use container units
  (cqw / cqh), so the whole layout scales as one piece.
-->

<div class="viewport">
  <main class="stage">
    <ResourceGate>
      <VoicePrintRegistryGate>
        <VoiceTrackerGate>
          <JeopardyEngineGate>
            {@render children()}
          </JeopardyEngineGate>
        </VoiceTrackerGate>
      </VoicePrintRegistryGate>
    </ResourceGate>
  </main>
</div>

<style>
  .viewport {
    display: grid;
    position: fixed;

    place-items: center;

    inset: 0;
  }

  .stage {
    position: relative;
    container-type: size;

    aspect-ratio: 16 / 9;
    width: min(100vw, calc(100dvh * 16 / 9));

    overflow: hidden;
  }

  ::view-transition-new(root),
  ::view-transition-old(root) {
    animation-duration: var(--duration-slow-1);
  }
</style>
