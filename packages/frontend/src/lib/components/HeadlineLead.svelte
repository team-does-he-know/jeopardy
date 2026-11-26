<script lang="ts">
  import type { Snippet } from "svelte";

  interface Props {
    readonly animate?: boolean;

    readonly children?: Snippet;
  }

  let { animate = false, children }: Props = $props();
</script>

<p class="headline-lead" class:animate>
  {@render children?.()}
</p>

<style>
  .headline-lead {
    max-inline-size: none;

    color: var(--amber-4);
    font-family: var(--font-oswald);
    font-size: 2.6cqh;
    font-weight: var(--font-weight-6);
    letter-spacing: var(--font-letterspacing-4);

    text-transform: uppercase;

    &.animate {
      animation: rise-in var(--duration-slow-1) var(--ease-out-3) both;
    }
  }

  @keyframes rise-in {
    from {
      opacity: 0;

      transform: translateY(1.6cqh) scale(0.96);
    }
  }
</style>
