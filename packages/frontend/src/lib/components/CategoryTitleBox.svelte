<script lang="ts">
  import type { Snippet } from "svelte";

  import { fitText } from "#lib/actions/fit-text.ts";
  import CategoryBox from "#lib/components/CategoryBox.svelte";

  interface Props {
    readonly children?: Snippet;
  }

  let { children }: Props = $props();
</script>

<CategoryBox>
  <span
    class="category-title"
    use:fitText={{ max: 15, min: 4, step: 0.5, unit: "cqw" }}
  >
    {@render children?.()}
  </span>
</CategoryBox>

<style>
  .category-title {
    color: var(--white);
    font-family: var(--font-oswald);
    font-size: 15cqw;
    font-weight: var(--font-weight-7);
    letter-spacing: var(--font-letterspacing-1);
    line-height: var(--font-lineheight-0);
    text-shadow: var(--text-drop-shadow-1);

    text-transform: uppercase;
    text-wrap: balance;
  }
</style>
