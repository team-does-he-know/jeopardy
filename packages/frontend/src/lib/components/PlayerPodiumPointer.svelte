<script lang="ts">
  interface Props {
    readonly active?: boolean;
  }

  let { active = false }: Props = $props();
</script>

<svg class="player-podium-pointer" class:active viewBox="0 0 22 16">
  <polygon class="shadow" points="1,2.5 21,2.5 11,15.5" />
  <polygon class="frame" points="1,1 21,1 11,14" />
  <polygon class="well" points="3.6,2.5 18.4,2.5 11,11.8" />
  <polygon class="facet-left" points="4.8,3.2 11,3.2 11,10.6" />
  <polygon class="facet-right" points="11,3.2 17.2,3.2 11,10.6" />
</svg>

<style>
  .player-podium-pointer {
    position: absolute;

    top: calc(var(--size-fluid-2) * -1);
    left: 50%;

    width: calc(var(--size-fluid-2) * 1.25);
    height: var(--size-fluid-2);

    filter: drop-shadow(
      0 0 var(--size-fluid-1) lch(from var(--podium-glow) l c h / 65%)
    );

    opacity: 0;
    transform: translate(-50%, calc(var(--size-fluid-1) * -1));

    transition:
      opacity var(--duration-slow-2) var(--ease-2) var(--podium-delay, 0s),
      transform var(--duration-deliberate-1) var(--ease-out-4)
        var(--podium-delay, 0s);

    &.active {
      opacity: 1;

      animation: pointer-float var(--duration-extended-1) var(--ease-in-out-2)
        infinite;
      transform: translate(-50%, 0);
    }
  }

  .shadow,
  .well {
    fill: var(--black);
  }

  .frame {
    fill: var(--podium-outline, var(--amber-5));
    stroke: var(--black);
    stroke-width: 0.9;
  }

  .facet-left {
    fill: var(--white);
  }

  .facet-right {
    fill: var(--gray-5);
  }

  @keyframes pointer-float {
    0%,
    100% {
      transform: translate(-50%, 0);
    }

    50% {
      transform: translate(-50%, calc(var(--size-fluid-1) * -0.5));
    }
  }
</style>
