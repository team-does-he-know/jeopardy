<script lang="ts">
  interface Props {
    readonly animate?: boolean;

    readonly exiting?: boolean;
  }

  let { animate = true, exiting = false }: Props = $props();
</script>

<div class="title-background" class:animate class:exiting aria-hidden="true">
  {#each { length: 36 } as _, index (index)}
    <div class="background-tile" style:--index={index}></div>
  {/each}
</div>

<style>
  .title-background {
    /*
      Try to define when `JeopardyLogo` finishes and `IdentiticationText` finishes
      sliding and bouncing in, respectively.
    */

    --character-count: 27;
    --entrance-delay: calc(
      var(--duration-deliberate-1) + (var(--character-count) - 1) *
        var(--duration-rapid-1) + var(--duration-gentle-2)
    );

    display: grid;
    position: absolute;

    grid-template-columns: repeat(6, 1fr);
    grid-template-rows: repeat(6, 1fr);

    gap: var(--size-fluid-1);
    padding: var(--size-fluid-1);

    inset: -6%;

    mask-mode: luminance;
    mask-image: radial-gradient(
      circle at center,
      var(--gray-5) 0%,
      var(--gray-0) 100%
    );

    pointer-events: none;

    transition:
      opacity var(--duration-gentle-2) var(--ease-in-out-3),
      transform var(--duration-slow-1) var(--ease-in-out-3);

    z-index: 0;

    &.animate {
      animation:
        background-fade-in var(--duration-slow-1) var(--ease-out-3)
          var(--entrance-delay) backwards,
        background-drift 14s var(--ease-sine-in-out) infinite alternate;
    }

    &.exiting {
      opacity: 0;

      transform: scale(1.15);
    }
  }

  .background-tile {
    --drift-x: calc((mod(var(--index), 3) - 1) * 3px);
    --drift-y: calc((mod(var(--index) * 5, 3) - 1) * 3.5px);
    --max-opacity: calc(0.15 + mod(var(--index) * 3, 18) / 100);
    --pulse-duration: calc(4s + mod(var(--index) * 13, 5) * 1s);
    --pulse-delay: calc(-1s * mod(var(--index) * 1.7, 8));

    background-color: var(--cobalt-10);
    border: var(--border-size-1) rgb(from var(--white) r g b / 20%) solid;

    opacity: 0.06;

    &:nth-child(3n) {
      --drift-y: -3px;
    }

    &:nth-child(11n + 10) {
      --max-opacity: 0.18;

      background-color: var(--amber-4);
    }
  }

  .title-background.animate {
    & .background-tile {
      animation: tile-pulse var(--pulse-duration, 6s) var(--ease-sine-in-out)
        var(--pulse-delay, 0s) infinite;
    }
  }

  @keyframes background-fade-in {
    from {
      opacity: 0;
    }

    to {
      opacity: 1;
    }
  }

  @keyframes background-drift {
    from {
      transform: scale(1.01) translate(-0.8%, -1%);
    }

    to {
      transform: scale(1.05) translate(0.8%, 1%);
    }
  }

  @keyframes tile-pulse {
    0%,
    100% {
      opacity: 0.05;

      transform: translate3d(0, 0, 0) scale(0.98);
    }

    50% {
      opacity: var(--max-opacity);

      transform: translate3d(var(--drift-x), var(--drift-y), 0) scale(1.01);
    }
  }
</style>
