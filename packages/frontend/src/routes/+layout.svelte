<script lang="ts">
  import "../app.css";
  import favicon from "#lib/assets/favicon.svg";
  import type { LayoutProps } from "./$types";

  let { children }: LayoutProps = $props();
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

    background: var(--black);
  }

  .stage {
    position: relative;
    container-type: size;

    aspect-ratio: 16 / 9;
    width: min(100vw, calc(100dvh * 16 / 9));

    overflow: hidden;
  }
</style>
