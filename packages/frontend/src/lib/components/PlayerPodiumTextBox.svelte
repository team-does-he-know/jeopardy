<script lang="ts">
  import type { Snippet } from "svelte";

  interface Props {
    readonly children?: Snippet;
  }

  let { children }: Props = $props();
</script>

<div class="player-podium-textbox">
  <span class="content">
    {@render children?.()}
  </span>
</div>

<style>
  .player-podium-textbox {
    --textbox-bg: var(--gray-10);
    --textbox-border: var(--border-size-2) solid
      lch(from var(--podium-outline, var(--amber-5)) max(l, 38) c h);
    --textbox-tail: 14cqh;

    position: absolute;

    bottom: calc(
      100% + var(--textbox-tail) * cos(45deg) + var(--size-fluid-1) * 0.35
    );
    left: 50%;

    width: max-content;
    min-width: 55cqw;
    max-width: 135cqw;

    padding: 11cqh 10cqw;

    background-image: linear-gradient(
      180deg,
      var(--gray-9),
      var(--textbox-bg) 55%
    );
    border: var(--textbox-border);
    border-radius: var(--radius-2);

    box-shadow: inset 0 var(--border-size-1) 0
      rgb(from var(--white) r g b / 12%);
    filter: drop-shadow(0 6cqh 12cqh rgb(from var(--black) r g b / 85%))
      drop-shadow(
        0 0 var(--size-fluid-1) lch(from var(--podium-glow) l c h / 65%)
      );

    pointer-events: none;
    transform: translateX(-50%);

    &::after {
      content: "";
      position: absolute;

      bottom: calc(
        var(--textbox-tail) * -0.5 - var(--border-size-2) * cos(45deg)
      );
      left: 50%;

      width: var(--textbox-tail);
      height: var(--textbox-tail);

      background-color: var(--textbox-bg);
      border-right: var(--textbox-border);
      border-bottom: var(--textbox-border);

      transform: translateX(-50%) rotate(45deg);
    }
  }

  .content {
    display: -webkit-box;
    position: relative;

    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
    line-clamp: 3;

    color: var(--white);
    font-family: var(--font-oswald);
    font-size: 24cqh;
    font-weight: var(--font-weight-7);
    letter-spacing: var(--font-letterspacing-1);
    line-height: var(--font-lineheight-1);
    text-align: center;
    text-shadow: var(--text-drop-shadow-1);
    text-wrap: balance;

    overflow: hidden;
    overflow-wrap: anywhere;

    text-transform: uppercase;

    z-index: 1;
  }
</style>
