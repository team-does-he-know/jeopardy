<script lang="ts">
  import type { Snippet } from "svelte";

  interface Props {
    readonly animate?: boolean;

    readonly children?: Snippet;
  }

  let { animate = false, children }: Props = $props();
</script>

<h1 class="headline" class:animate>
  {@render children?.()}
</h1>

<style>
  .headline {
    --text-drop-shadow-color: var(--cobalt-10);

    max-inline-size: none;

    color: var(--white);
    font-family: var(--font-anton);
    font-size: 14cqh;
    font-weight: var(--font-weight-4);
    letter-spacing: var(--font-letterspacing-2);
    line-height: 1;
    text-transform: uppercase;

    text-shadow: var(--text-drop-shadow-2);

    &.animate {
      animation: headline-entrance var(--duration-deliberate-1)
        var(--ease-expo-out) both;
    }
  }

  @keyframes headline-entrance {
    from {
      filter: blur(0.05em);
      opacity: 0;

      transform: translateY(-0.2em) scale(0.9);
    }
  }
</style>
