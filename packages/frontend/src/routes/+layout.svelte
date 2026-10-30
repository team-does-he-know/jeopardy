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
    position: fixed;
    inset: 0;
    display: grid;
    place-items: center;
    background: #000;
  }

  .stage {
    position: relative;
    width: min(100vw, calc(100dvh * 16 / 9));
    aspect-ratio: 16 / 9;
    container-type: size;
    overflow: hidden;
    background: radial-gradient(
      ellipse at center,
      var(--jeopardy-blue) 0%,
      var(--jeopardy-blue-dark) 100%
    );
  }
</style>
