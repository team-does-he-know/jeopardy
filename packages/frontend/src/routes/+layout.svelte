<script lang="ts">
  import "../app.css";

  import type { LayoutProps } from "./$types";

  import { onNavigate } from "$app/navigation";

  import { trackViewTransition } from "#lib/hooks/view-transition.ts";

  import favicon from "#lib/assets/favicon.svg";

  let { children }: LayoutProps = $props();

  function routeName(id: string): string {
    const stripped =
      id.replace(/\/\([^)]+\)/g, "").replace(/\/\[[^\]]+\]/g, "") || "/";

    return stripped === "/" ? "root" : stripped.slice(1).replaceAll("/", "-");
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

    const transition = document.startViewTransition({
      types,

      async update() {
        resolve();

        await navigation.complete;
      },
    });

    trackViewTransition(transition);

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

  ::view-transition-new(root),
  ::view-transition-old(root) {
    animation-duration: var(--duration-slow-1);
  }
</style>
