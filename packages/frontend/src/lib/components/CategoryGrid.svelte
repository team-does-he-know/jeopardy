<script module lang="ts">
  import { createContext } from "svelte";

  export const [getGridContext, setGridContext, hasGridContext] =
    createContext<() => number>();
</script>

<script lang="ts">
  import type { Snippet } from "svelte";

  interface Props {
    readonly animate?: boolean;

    readonly children?: Snippet;

    readonly onIntroEnd?: () => void;

    readonly onPullBackEnd?: () => void;
  }

  const {
    animate = true,
    children,
    onIntroEnd,
    onPullBackEnd,
  }: Props = $props();

  let columnIndex = 0;
  let hasIntroEnded = false;

  setGridContext(() => columnIndex++);

  function handleAnimationEnd(event: AnimationEvent): void {
    if (!animate) {
      return;
    }

    if (event.target === event.currentTarget) {
      onPullBackEnd?.();
    } else if (!hasIntroEnded) {
      hasIntroEnded = true;
      onIntroEnd?.();
    }
  }
</script>

<div class="category-grid">
  <div
    class="category-grid-inner-wrapper"
    class:animate
    onanimationend={handleAnimationEnd}
  >
    {@render children?.()}
  </div>
</div>

<style>
  .category-grid {
    position: relative;

    container-type: size;
    flex: 1;

    width: 100%;
    height: 100%;
    min-height: 0;

    z-index: 1;
  }

  .category-grid-inner-wrapper {
    --board-gap: 0.75cqw;
    --columns: 6;
    --intro-delay: 500ms;
    --pull-back-delay: var(--duration-deliberate-1);
    --rows: 6;
    --reveal-base-delay: var(--duration-quick-2);
    --reveal-stagger: var(--duration-rapid-2);

    --cell-width: calc(
      (100cqw - (var(--columns) + 1) * var(--board-gap)) / var(--columns)
    );
    --cell-height: calc(
      (100cqh - (var(--rows) + 1) * var(--board-gap)) / var(--rows)
    );

    --zoom-scale-x: calc(100.5cqw / var(--cell-width));
    --zoom-scale-y: calc(56.75cqw / var(--cell-height));

    --zoom-inset-x: calc(
      var(--board-gap) * var(--zoom-scale-x) / (var(--zoom-scale-x) - 1)
    );
    --zoom-inset-y: calc(
      var(--board-gap) * var(--zoom-scale-y) / (var(--zoom-scale-y) - 1)
    );

    display: grid;
    position: relative;

    grid-auto-columns: 1fr;
    grid-auto-flow: column;

    gap: var(--board-gap);
    padding: var(--board-gap);

    width: 100%;
    height: 100%;

    background-color: lch(from var(--cobalt-14) l c h / 82%);
    border-radius: var(--radius-2);

    transform-origin: calc(100% - var(--zoom-inset-x)) var(--zoom-inset-y);

    &::before {
      --bezel-amber: lch(from var(--amber-4) l c h / 55%);
      --bezel-cobalt: lch(from var(--cobalt-4) l c h / 65%);
      --bezel-spread: ellipse 68% 72%;

      content: "";
      position: absolute;

      inset: 0;
      padding: var(--border-size-2);

      background-color: lch(from var(--cobalt-7) l c h / 24%);
      background-image: radial-gradient(
          var(--bezel-spread) at 100% 0%,
          var(--bezel-amber),
          transparent
        ),
        radial-gradient(
          var(--bezel-spread) at 0% 100%,
          var(--bezel-amber),
          transparent
        ),
        radial-gradient(
          var(--bezel-spread) at 0% 0%,
          var(--bezel-cobalt),
          transparent
        ),
        radial-gradient(
          var(--bezel-spread) at 100% 100%,
          var(--bezel-cobalt),
          transparent
        );
      border-radius: inherit;

      mask:
        linear-gradient(#000 0 0) content-box,
        linear-gradient(#000 0 0);
      mask-composite: exclude;
    }

    &.animate {
      animation: pull-back var(--duration-deliberate-2) var(--ease-expo-out)
        calc(var(--intro-delay) + var(--pull-back-delay)) both;
    }
  }

  @keyframes pull-back {
    from {
      transform: scale(var(--zoom-scale-x), var(--zoom-scale-y));
    }

    to {
      transform: scale(1);
    }
  }
</style>
