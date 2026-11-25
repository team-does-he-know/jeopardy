<script lang="ts">
  import type { PageProps } from "./$types";

  import { onMount } from "svelte";
  import { goto } from "$app/navigation";

  import { PRIZE_INTERLUDE_MS } from "#lib/config.ts";

  import { activeClue } from "#lib/game/clue.svelte.ts";
  import { paths } from "#lib/game/paths.ts";

  import { money } from "#lib/util/format.ts";

  import CategoryPrizeBox from "#lib/components/CategoryPrizeBox.svelte";

  let { params }: PageProps = $props();

  const category = $derived(Number(params.category));
  const factoid = $derived(Number(params.factoid));

  const clue = $derived(activeClue.current);

  onMount(() => {
    // const timer = setTimeout(() => {
    // activeClue.openBuzzers();
    // goto(paths.answer(category, factoid));
    // }, PRIZE_INTERLUDE_MS);
    //
    // return () => clearTimeout(timer);
  });
</script>

<div class="prize-screen">
  {#if clue}
    <CategoryPrizeBox isSelected>{money(clue.value)}</CategoryPrizeBox>
  {/if}
</div>

<style>
  .prize-screen {
    display: grid;

    height: 100%;
  }

  :global(:root:active-view-transition-type(to-prize)) .prize-screen {
    view-transition-name: selected-prize;
  }

  :global(
    :root:active-view-transition-type(to-prize)::view-transition-group(
      selected-prize
    )
  ) {
    animation-duration: var(--duration-deliberate-2);
    animation-timing-function: var(--ease-expo-out);
  }

  :global(
    :root:active-view-transition-type(to-prize)::view-transition-old(
      selected-prize
    )
  ) {
    display: none;
  }

  :global(
    :root:active-view-transition-type(to-prize)::view-transition-new(
      selected-prize
    )
  ) {
    animation: none;

    width: 100%;
    height: 100%;
  }
</style>
