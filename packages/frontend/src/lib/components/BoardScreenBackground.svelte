<script lang="ts">
  interface Props {
    readonly animate?: boolean;
  }

  let { animate = false }: Props = $props();
</script>

<div class="board-background" class:animate>
  <div class="floor-plane">
    <div class="floor-lines">
      <div class="pulse"></div>
    </div>

    <div class="floor-nodes">
      <div class="pulse"></div>
    </div>
  </div>
</div>

<style>
  .board-background {
    position: absolute;
    perspective: 44cqh;

    inset-inline: 0;
    bottom: 0;

    height: 16cqh;

    mask-image: linear-gradient(180deg, transparent, #000 32%);

    z-index: 0;
    overflow: hidden;

    &.animate .pulse {
      animation: floor-pulse-out var(--duration-ambient-2) var(--ease-out-3)
        infinite;
    }
  }

  .floor-plane {
    --cell-size: 4cqw 3cqh;

    position: absolute;

    inset-inline: -24cqw;
    bottom: 0;

    height: 28cqh;

    background-image: radial-gradient(
      ellipse 0.15cqw 0.2cqw at 50% 50%,
      rgb(from var(--white) r g b / 20%) 45%,
      transparent
    );
    background-size: var(--cell-size);

    mask-image: radial-gradient(
      ellipse 40% 88% at 50% 72%,
      #000 18%,
      transparent 94%
    );

    transform: rotateX(78deg);
    transform-origin: bottom center;

    overflow: hidden;
  }

  .floor-lines,
  .floor-nodes {
    position: absolute;

    inset: 0;

    mask-size: var(--cell-size);
  }

  .floor-lines {
    background-color: rgb(from var(--white) r g b / 16%);

    mask-composite: add;
    mask-image: linear-gradient(
        0deg,
        transparent calc(50% - 1px),
        #000 50%,
        transparent calc(50% + 1px)
      ),
      linear-gradient(
        90deg,
        transparent calc(50% - 1px),
        #000 50%,
        transparent calc(50% + 1px)
      );

    & .pulse {
      background-image: radial-gradient(
        ellipse 50% 100% at 50% 100%,
        transparent 42%,
        rgb(from var(--white) r g b / 14%) 62%,
        lch(from var(--amber-4) l c h / 24%) 74%,
        lch(from var(--cobalt-4) l c h / 30%) 86%,
        transparent
      );
    }
  }

  .floor-nodes {
    mask-image: radial-gradient(
      ellipse 0.35cqw 0.45cqw at 50% 50%,
      #000 45%,
      transparent
    );

    & .pulse {
      background-image: radial-gradient(
        ellipse 50% 100% at 50% 100%,
        transparent 42%,
        rgb(from var(--white) r g b / 35%) 64%,
        lch(from var(--amber-4) l c h / 30%) 76%,
        lch(from var(--cobalt-4) l c h / 22.5%) 88%,
        transparent
      );
    }
  }

  .pulse {
    position: absolute;

    margin-inline: auto;

    inset-inline: 0;
    bottom: 0;

    width: 85%;
    height: 100%;

    transform: scale(0.95);
    transform-origin: 50% 100%;

    opacity: 0.7;
  }

  @keyframes floor-pulse-out {
    0% {
      transform: scale(0.2);

      opacity: 0;
    }

    18% {
      opacity: 1;
    }

    75% {
      opacity: 0.45;
    }

    100% {
      transform: scale(2);

      opacity: 0;
    }
  }
</style>
