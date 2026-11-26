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
    class="category-text"
    use:fitText={{ max: 5.5, min: 3, step: 0.5, unit: "cqw" }}
  >
    {@render children?.()}
  </span>
</CategoryBox>

<style>
  .category-text {
    max-width: 72cqw;

    color: var(--white);
    font-family: var(--font-fraunces);
    font-size: 5.5cqw;
    font-variation-settings:
      "SOFT" 100,
      "WONK" 1;
    font-weight: var(--font-weight-5);
    letter-spacing: var(--font-letterspacing-1);
    line-height: var(--font-lineheight-1);
    text-shadow: var(--text-drop-shadow-2);

    text-transform: uppercase;
    text-wrap: balance;
  }
</style>
