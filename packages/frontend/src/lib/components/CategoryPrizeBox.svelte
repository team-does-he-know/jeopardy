<script lang="ts">
  import type { Snippet } from "svelte";

  import CategoryBox from "#lib/components/CategoryBox.svelte";

  interface Props {
    readonly animate?: boolean;

    readonly children?: Snippet;

    readonly disabled?: boolean;

    readonly isSelected?: boolean;

    readonly onSelectEnd?: () => void;
  }

  let {
    animate = false,
    children,
    disabled = false,
    isSelected = false,
    onSelectEnd,
  }: Props = $props();
</script>

<CategoryBox {animate} {isSelected} {onSelectEnd}>
  <span class="category-prize-box" class:disabled>
    {@render children?.()}
  </span>
</CategoryBox>

<style>
  .category-prize-box {
    color: var(--amber-4);
    font-family: var(--font-oswald);
    font-size: 55cqh;
    font-weight: var(--font-weight-7);
    letter-spacing: var(--font-letterspacing-1);

    text-shadow: var(--text-outline-shadow-2);

    transition: opacity var(--duration-gentle-1) var(--ease-out-3);

    &.disabled {
      opacity: 0;
    }
  }
</style>
