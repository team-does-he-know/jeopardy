<script lang="ts">
  interface Props {
    animate?: boolean;
  }

  let { animate = true }: Props = $props();
</script>

<h1 class="jeopardy-logo" class:animate>
  JEOPARDY<span class="exclamation-point">!</span>
</h1>

<style>
  .jeopardy-logo {
    --text-drop-shadow-color: var(--cobalt-10);

    margin: 0;

    color: var(--white);
    font-family: var(--font-anton);
    font-size: var(--size-fluid-7);
    letter-spacing: var(--font-letterspacing-2);
    line-height: 1;

    user-select: none;
    text-shadow: var(--text-drop-shadow-2);
  }

  .jeopardy-logo.animate {
    animation: logo-entrance var(--ease-expo-out) var(--duration-deliberate-1)
      both;
  }

  .jeopardy-logo .exclamation-point {
    display: inline-block;

    color: var(--amber);
  }

  .jeopardy-logo.animate .exclamation-point {
    animation: exclamation-point-pop var(--duration-slow-1) var(--ease-spring-3)
      var(--duration-gentle-1) both;
  }

  @keyframes logo-entrance {
    from {
      filter: blur(6px);
      opacity: 0;

      transform: translateY(calc(var(--size-fluid-2) * -1)) scale(0.9);
    }

    to {
      filter: blur(0);
      opacity: 1;

      transform: translateY(0) scale(1);
    }
  }

  @keyframes exclamation-point-pop {
    from {
      opacity: 0;

      transform: scale(0.25) rotate(-25deg);
    }

    to {
      opacity: 1;

      transform: scale(1) rotate(0deg);
    }
  }
</style>
