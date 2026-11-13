<script lang="ts">
  import "../app.css";

  import { onNavigate } from "$app/navigation";

  import type { LayoutProps } from "./$types";

  import favicon from "#lib/assets/favicon.svg";

  let { children }: LayoutProps = $props();

  onNavigate((navigation) => {
    const { promise, resolve } = Promise.withResolvers<void>();

    document.startViewTransition(async () => {
      resolve();

      await navigation.complete;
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
    {@render children()}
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
</style>
